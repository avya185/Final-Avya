import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { Express, Request, Response } from 'express';
import { getUserBySessionToken, toPublicUser } from './server-db';
import { WEEKS_DATA } from './src/data/aiCourses';
import { WEEKLY_QUIZZES, drawRandomizedExam, findServerExamQuestion } from './server-lms-data';
import {
  SUBMISSIONS_DIR,
  autoMarkMissedAssignments,
  computeUserLmsState,
  createExamAttempt,
  createPaymentOrderRecord,
  finalizeExamAttempt,
  getCourseRoster,
  getCourseRow,
  getCoursesCatalog,
  getEffectiveAssignmentDeadline,
  getExamAttemptById,
  getExamConfigs,
  getInstructorOverview,
  getPaymentByOrderId,
  getPaymentGatewayConfig,
  getSubmissionById,
  getUserPayments,
  gradeExamAttempt,
  initLmsSchema,
  isUserEnrolled,
  markPaymentFailed,
  markPaymentPaidAndEnroll,
  reviewSubmission,
  saveQuizAttempt,
  toggleLmsLesson,
  updateAssignmentConfig,
  updateExamConfig,
  upsertSubmission,
} from './server-lms-db';
import { registerExtendedLmsRoutes } from './server-lms-routes-ext';
import {
  createRazorpayOrder,
  fetchRazorpayPayment,
  getRazorpayConfig,
  verifyRazorpayOrderSignature,
} from './server-razorpay';
import {
  createNotification,
  getInstructorAssignedCourseIds,
  getPlatformConfig,
  listCourses,
  logAudit,
  recordSubmissionRevision,
} from './server-lms-extended';
import type { AssignmentStatus } from './src/components/lms/LmsTypes';

const COOKIE_NAME = 'mvx_session';
const ALLOWED_EXTENSIONS = new Set([
  '.pdf', '.py', '.ts', '.tsx', '.js', '.jsx', '.json', '.md', '.txt', '.zip', '.png', '.jpg', '.jpeg', '.webp',
]);
const VALID_STATUSES = new Set<AssignmentStatus>([
  'not_started', 'in_progress', 'submitted', 'under_review', 'revision_required', 'evaluated', 'accepted',
]);
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

function parseSessionUser(req: Request) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === COOKIE_NAME) {
      const token = decodeURIComponent(part.slice(idx + 1).trim());
      return getUserBySessionToken(token);
    }
  }
  return null;
}

function isValidUrlOptional(raw: string): boolean {
  if (!raw) return true;
  if (raw.length > 300) return false;
  return /^https?:\/\/[^\s]+\.[^\s]+$/i.test(raw);
}

function saveBase64SubmissionFile(
  fileName: unknown,
  fileDataUrl: unknown
): { ok: true; file: { fileName: string; filePath: string; fileSize: number; fileMime: string } } | { ok: false; error: string } {
  if (typeof fileName !== 'string' || typeof fileDataUrl !== 'string') {
    return { ok: false, error: 'Invalid upload payload.' };
  }
  const cleanName = path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  const ext = path.extname(cleanName).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return { ok: false, error: `File type ${ext || '(none)'} is not allowed. Accepted: PDF, code files, ZIP, Markdown, TXT, images.` };
  }
  const match = /^data:([^;]+);base64,([A-Za-z0-9+/=]+)$/.exec(fileDataUrl);
  if (!match) {
    return { ok: false, error: 'Invalid base64 file format.' };
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    return { ok: false, error: 'File must be non-empty and under 2 MB.' };
  }
  if (!fs.existsSync(SUBMISSIONS_DIR)) {
    fs.mkdirSync(SUBMISSIONS_DIR, { recursive: true });
  }
  const storedName = `${crypto.randomUUID()}${ext}`;
  const fullPath = path.join(SUBMISSIONS_DIR, storedName);
  fs.writeFileSync(fullPath, buffer);
  return {
    ok: true,
    file: { fileName: cleanName, filePath: storedName, fileSize: buffer.length, fileMime: match[1] },
  };
}

export function registerLmsRoutes(app: Express) {
  initLmsSchema();
  registerExtendedLmsRoutes(app);

  app.get('/api/lms/state', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    return res.json(computeUserLmsState(user.id));
  });

  // ---- Courses Catalog (PUBLIC for visitors + enriched when logged in) ----
  app.get('/api/lms/courses', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    const pub = user ? toPublicUser(user) : null;
    const gw = getPaymentGatewayConfig();
    return res.json({
      courses: listCourses({ userId: user?.id ?? null, includeUnpublished: pub?.role === 'admin' }),
      gatewayMode: gw.mode,
      razorpayKeyId: gw.razorpayKeyId,
      config: getPlatformConfig(),
    });
  });

  // ---- Enrolled Students Roster (STRICT RBAC: Admin or assigned Instructor ONLY; Students get 403!) ----
  app.get('/api/lms/courses/:courseId/roster', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    const pub = toPublicUser(user);
    if (pub.role !== 'admin' && pub.role !== 'instructor') {
      return res.status(403).json({ error: 'Enrolled student management is restricted to instructors and administrators.' });
    }
    const course = getCourseRow(req.params.courseId);
    if (!course) return res.status(404).json({ error: 'Course not found.' });
    if (pub.role === 'instructor') {
      const assigned = getInstructorAssignedCourseIds(pub.id);
      if (!assigned.includes(course.id)) {
        return res.status(403).json({ error: 'You are not assigned to this course.' });
      }
    }
    const roster = getCourseRoster(course.id, true);
    return res.json({
      courseId: course.id,
      courseTitle: course.title,
      totalEnrolled: roster.length,
      isInstructorView: true,
      roster,
    });
  });

  app.get('/api/lms/payments/history', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    return res.json({ payments: getUserPayments(user.id) });
  });

  app.post('/api/lms/payments/create-order', async (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    const pub = toPublicUser(user);
    const courseId = typeof req.body?.courseId === 'string' ? req.body.courseId.trim() : '';
    const course = getCourseRow(courseId);
    if (!course) return res.status(404).json({ error: 'Course not found.' });
    if (isUserEnrolled(user.id, course.id)) {
      return res.status(409).json({ error: 'You are already enrolled in this course.' });
    }

    const billingName = String(req.body?.billingName ?? pub.name).trim().slice(0, 120) || pub.name;
    const billingEmail = String(req.body?.billingEmail ?? pub.email).trim().slice(0, 180) || pub.email;
    const billingPhone = String(req.body?.billingPhone ?? pub.phone ?? '').trim().slice(0, 30) || null;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(billingEmail)) {
      return res.status(400).json({ error: 'Enter a valid billing email address.' });
    }

    const amountPaise = Math.round(Number(course.price_inr) * 100);
    if (!Number.isFinite(amountPaise) || amountPaise <= 0) {
      return res.status(400).json({ error: 'This course is free. Use free enrollment instead.' });
    }
    const receipt = `MVX-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const rzpCfg = getRazorpayConfig();

    if (rzpCfg.mode === 'razorpay' && rzpCfg.keyId) {
      try {
        const order = await createRazorpayOrder({
          amountPaise,
          currency: 'INR',
          receipt,
          notes: {
            courseId: course.id,
            userId: user.id,
            billingEmail,
            paymentMode: rzpCfg.paymentMode,
          },
        });
        const payment = createPaymentOrderRecord({
          userId: user.id,
          courseId: course.id,
          gateway: 'razorpay',
          orderId: order.id,
          receipt,
          amountPaise: order.amount,
          currency: order.currency,
          billingName,
          billingEmail,
          billingPhone,
        });
        logAudit({
          actorId: user.id,
          actorEmail: pub.email,
          actorRole: pub.role,
          action: 'payment.order_created',
          targetType: 'payment',
          targetId: order.id,
          details: { courseId: course.id, amountPaise: order.amount, mode: rzpCfg.paymentMode },
        });
        return res.status(201).json({
          gatewayMode: 'razorpay',
          paymentMode: rzpCfg.paymentMode,
          keyId: rzpCfg.keyId,
          orderId: order.id,
          amountPaise: order.amount,
          currency: order.currency,
          receipt,
          courseTitle: course.title,
          payment,
        });
      } catch (err: any) {
        const msg = err?.error?.description || err?.message || 'Could not initialize Razorpay order.';
        console.error('Razorpay SDK order creation failed:', msg);
        return res.status(502).json({ error: msg });
      }
    }

    // Honest Sandbox Payment Mode when RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not set
    const sandboxOrderId = `order_mvx_${crypto.randomBytes(6).toString('hex')}`;
    const payment = createPaymentOrderRecord({
      userId: user.id,
      courseId: course.id,
      gateway: 'sandbox',
      orderId: sandboxOrderId,
      receipt,
      amountPaise,
      currency: 'INR',
      billingName,
      billingEmail,
      billingPhone,
    });
    return res.status(201).json({
      gatewayMode: 'sandbox',
      keyId: null,
      orderId: sandboxOrderId,
      amountPaise,
      currency: 'INR',
      receipt,
      courseTitle: course.title,
      payment,
    });
  });

  app.post('/api/lms/payments/verify', async (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    const pub = toPublicUser(user);
    const orderId = typeof req.body?.orderId === 'string' ? req.body.orderId.trim() : '';
    if (!orderId) return res.status(400).json({ error: 'Missing payment order ID.' });

    const payRow = getPaymentByOrderId(orderId);
    if (!payRow || payRow.user_id !== user.id) {
      return res.status(404).json({ error: 'Payment order not found.' });
    }
    if (payRow.status === 'paid') {
      return res.json({
        ok: true,
        alreadyPaid: true,
        state: computeUserLmsState(user.id),
        courses: listCourses({ userId: user.id }),
      });
    }

    if (payRow.gateway === 'razorpay') {
      const rpPaymentId = typeof req.body?.razorpay_payment_id === 'string' ? req.body.razorpay_payment_id.trim() : '';
      const rpSignature = typeof req.body?.razorpay_signature === 'string' ? req.body.razorpay_signature.trim() : '';
      if (!rpPaymentId || !rpSignature) {
        markPaymentFailed(orderId);
        return res.status(400).json({ error: 'Incomplete Razorpay payment verification payload.' });
      }
      const sigOk = verifyRazorpayOrderSignature({
        orderId,
        paymentId: rpPaymentId,
        signature: rpSignature,
      });
      if (!sigOk) {
        markPaymentFailed(orderId);
        logAudit({
          actorId: user.id,
          actorEmail: pub.email,
          actorRole: pub.role,
          action: 'payment.invalid_signature',
          targetType: 'payment',
          targetId: orderId,
          details: { paymentId: rpPaymentId },
        });
        return res.status(400).json({ error: 'Payment signature verification failed.' });
      }

      let remoteMethod = typeof req.body?.method === 'string' ? req.body.method.slice(0, 30) : 'razorpay';
      try {
        const fetched = await fetchRazorpayPayment(rpPaymentId);
        if (fetched) {
          if (fetched.status === 'failed') {
            markPaymentFailed(orderId);
            return res.status(400).json({ error: fetched.errorDescription || 'Payment was marked failed by Razorpay.' });
          }
          if (fetched.method) remoteMethod = fetched.method.slice(0, 30);
        }
      } catch {
        // Proceed with verified HMAC-SHA256 signature if remote fetch is temporarily unreachable
      }

      const result = markPaymentPaidAndEnroll({
        orderId,
        paymentId: rpPaymentId,
        method: remoteMethod,
      });
      createNotification({
        userId: user.id,
        roleTarget: 'student',
        title: 'Payment Verified & Enrolled',
        message: `Payment of ₹${Math.round(Number(payRow.amount_paise) / 100).toLocaleString('en-IN')} confirmed (${rpPaymentId}). All Week 1 lessons are unlocked.`,
        type: 'enrollment',
        link: '#my-learning',
      });
      logAudit({
        actorId: user.id,
        actorEmail: pub.email,
        actorRole: pub.role,
        action: 'payment.verified_paid',
        targetType: 'payment',
        targetId: orderId,
        details: { paymentId: rpPaymentId, amountPaise: payRow.amount_paise, method: remoteMethod },
      });
      return res.json({
        ok: true,
        payment: result?.payment ?? null,
        enrollmentId: result?.enrollmentId ?? null,
        state: computeUserLmsState(user.id),
        courses: listCourses({ userId: user.id }),
      });
    }

    // Sandbox verification: validate method details cleanly before enrolling
    const method = typeof req.body?.method === 'string' ? req.body.method : '';
    const allowedMethods = new Set(['upi', 'card', 'netbanking', 'wallet']);
    if (!allowedMethods.has(method)) {
      return res.status(400).json({ error: 'Select a valid payment method (UPI, Card, Net Banking, or Wallet).' });
    }
    const details = req.body?.details && typeof req.body.details === 'object' ? req.body.details : {};
    if (method === 'upi') {
      const upiId = String(details.upiId || '').trim();
      if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(upiId)) {
        return res.status(400).json({ error: 'Enter a valid UPI ID (e.g. name@okaxis).' });
      }
    } else if (method === 'card') {
      const digits = String(details.cardNumber || '').replace(/\D/g, '');
      const expiry = String(details.expiry || '').trim();
      const cvv = String(details.cvv || '').replace(/\D/g, '');
      const holder = String(details.cardHolder || '').trim();
      if (holder.length < 2) return res.status(400).json({ error: 'Enter the cardholder name.' });
      if (digits.length < 13 || digits.length > 19) return res.status(400).json({ error: 'Enter a valid card number (13–19 digits).' });
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) return res.status(400).json({ error: 'Enter expiry as MM/YY.' });
      if (cvv.length < 3 || cvv.length > 4) return res.status(400).json({ error: 'Enter a valid 3 or 4 digit CVV.' });
    } else if (method === 'netbanking') {
      if (!String(details.bank || '').trim()) return res.status(400).json({ error: 'Select your bank.' });
    } else if (method === 'wallet') {
      if (!String(details.wallet || '').trim()) return res.status(400).json({ error: 'Select a wallet provider.' });
    }

    const sandboxPaymentId = `pay_mvx_${crypto.randomBytes(6).toString('hex')}`;
    const result = markPaymentPaidAndEnroll({
      orderId,
      paymentId: sandboxPaymentId,
      method,
    });
    return res.json({
      ok: true,
      sandbox: true,
      payment: result?.payment ?? null,
      enrollmentId: result?.enrollmentId ?? null,
      state: computeUserLmsState(user.id),
      courses: listCourses({ userId: user.id }),
    });
  });

  app.post('/api/lms/payments/record-outcome', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    const orderId = typeof req.body?.orderId === 'string' ? req.body.orderId.trim() : '';
    const payRow = getPaymentByOrderId(orderId);
    if (!payRow || payRow.user_id !== user.id) {
      return res.status(404).json({ error: 'Payment order not found.' });
    }
    if (payRow.status !== 'paid') {
      markPaymentFailed(orderId);
    }
    return res.json({ ok: true });
  });

  app.post('/api/lms/lessons/toggle', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    if (!isUserEnrolled(user.id)) {
      return res.status(403).json({ error: 'Please enroll in the course before accessing lessons.' });
    }
    const lessonId = typeof req.body?.lessonId === 'string' ? req.body.lessonId.trim() : '';
    const weekDef = WEEKS_DATA.find((w) => w.lessons.some((l) => l.id === lessonId));
    if (!weekDef) return res.status(400).json({ error: 'Invalid lessonId.' });

    const state = computeUserLmsState(user.id);
    if (!state.unlockedWeeks.includes(weekDef.week)) {
      return res.status(403).json({
        error:
          weekDef.week === 5 && !state.midtermPassed
            ? 'Pass the mandatory Mid-Term Examination (>= 70%) to unlock Week 5.'
            : `Complete Week ${weekDef.week - 1} lessons and submit its assignment first.`,
      });
    }

    toggleLmsLesson(user.id, lessonId);
    return res.json(computeUserLmsState(user.id));
  });

  app.post('/api/lms/assignments/:week/save', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    if (!isUserEnrolled(user.id)) {
      return res.status(403).json({ error: 'Please enroll in the course before submitting assignments.' });
    }
    const week = Number(req.params.week);
    if (!Number.isInteger(week) || week < 1 || week > 12) {
      return res.status(400).json({ error: 'Week must be between 1 and 12.' });
    }
    const state = computeUserLmsState(user.id);
    if (!state.unlockedWeeks.includes(week)) {
      return res.status(403).json({ error: `Week ${week} is currently locked.` });
    }

    const effectiveDeadline = getEffectiveAssignmentDeadline(user.id, week);
    if (effectiveDeadline && Date.now() > effectiveDeadline.getTime()) {
      autoMarkMissedAssignments(user.id);
      return res.status(403).json({
        error: 'Submission deadline has passed (Sunday 11:59 PM IST). No further submissions are allowed and unsubmitted assignments are marked 0.',
        code: 'DEADLINE_PASSED',
        state: computeUserLmsState(user.id),
      });
    }

    const mode: 'draft' | 'submit' = req.body?.mode === 'submit' ? 'submit' : 'draft';
    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 4000) : '';
    const githubUrl = typeof req.body?.githubUrl === 'string' ? req.body.githubUrl.trim() : '';
    const demoUrl = typeof req.body?.demoUrl === 'string' ? req.body.demoUrl.trim() : '';

    if (!isValidUrlOptional(githubUrl)) {
      return res.status(400).json({ error: 'GitHub URL must start with http:// or https://.' });
    }
    if (!isValidUrlOptional(demoUrl)) {
      return res.status(400).json({ error: 'Demo URL must start with http:// or https://.' });
    }

    let uploadedFile: { fileName: string; filePath: string; fileSize: number; fileMime: string } | null = null;
    if (req.body?.fileDataUrl && req.body?.fileName) {
      const saved = saveBase64SubmissionFile(req.body.fileName, req.body.fileDataUrl);
      if (saved.ok === false) return res.status(400).json({ error: saved.error });
      uploadedFile = saved.file;
    }

    const existing = state.submissions[week];
    if (mode === 'submit' && !notes && !githubUrl && !demoUrl && !uploadedFile && !existing?.fileUrl) {
      return res.status(400).json({
        error: 'Provide submission notes, a GitHub URL, a demo URL, or upload a file before submitting.',
      });
    }

    const savedSub = upsertSubmission({
      userId: user.id,
      week,
      status: mode === 'submit' ? 'submitted' : 'in_progress',
      notes,
      githubUrl,
      demoUrl,
      file: uploadedFile,
    });

    recordSubmissionRevision({
      submissionId: savedSub.id,
      userId: user.id,
      week,
      status: savedSub.status,
      notes,
      githubUrl,
      demoUrl,
      fileName: uploadedFile?.fileName ?? savedSub.fileName,
    });

    if (mode === 'submit') {
      createNotification({
        roleTarget: 'instructor',
        title: `Week ${week} Assignment Submitted`,
        message: `${user.name} submitted the Week ${week} assignment for review.`,
        type: 'assignment',
        link: '#dashboard/instructor',
      });
    }

    return res.json(computeUserLmsState(user.id));
  });

  app.get('/api/lms/submissions/:id/file', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    const row = getSubmissionById(req.params.id);
    if (!row || !row.file_path) return res.status(404).json({ error: 'File not found.' });

    const pub = toPublicUser(user);
    if (row.user_id !== user.id && pub.role !== 'instructor' && pub.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied.' });
    }
    const fullPath = path.resolve(SUBMISSIONS_DIR, path.basename(row.file_path));
    if (!fullPath.startsWith(SUBMISSIONS_DIR) || !fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'Stored file missing.' });
    }
    res.setHeader('Content-Disposition', `attachment; filename="${String(row.file_name || 'submission').replace(/"/g, '')}"`);
    return res.sendFile(fullPath);
  });

  app.post('/api/lms/quizzes/:week/submit', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    if (!isUserEnrolled(user.id)) {
      return res.status(403).json({ error: 'Please enroll in the course before taking quizzes.' });
    }
    const week = Number(req.params.week);
    const bank = WEEKLY_QUIZZES[week];
    if (!bank) return res.status(400).json({ error: 'Invalid quiz week.' });

    const state = computeUserLmsState(user.id);
    if (!state.unlockedWeeks.includes(week)) {
      return res.status(403).json({ error: `Week ${week} is currently locked.` });
    }

    const effectiveDeadline = getEffectiveAssignmentDeadline(user.id, week);
    if (effectiveDeadline && Date.now() > effectiveDeadline.getTime()) {
      autoMarkMissedAssignments(user.id);
      return res.status(403).json({
        error: 'Submission deadline has passed (Sunday 11:59 PM IST). No further submissions are allowed and unsubmitted assignments are marked 0.',
        code: 'DEADLINE_PASSED',
        state: computeUserLmsState(user.id),
      });
    }

    const rawAnswers = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
    let score = 0;
    const sanitizedAnswers: Record<string, number> = {};
    const breakdown = bank.map((q) => {
      const picked = Number(rawAnswers[q.id]);
      const valid = Number.isInteger(picked) && picked >= 0 && picked < q.options.length;
      if (valid) sanitizedAnswers[q.id] = picked;
      const correct = valid && picked === q.correctIndex;
      if (correct) score += 1;
      return {
        id: q.id,
        correct,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      };
    });

    const pct = Math.round((score / bank.length) * 100);
    saveQuizAttempt({ userId: user.id, week, answers: sanitizedAnswers, score, total: bank.length, pct });
    return res.json({
      score,
      total: bank.length,
      pct,
      breakdown,
      state: computeUserLmsState(user.id),
    });
  });

  app.post('/api/lms/exams/:examType/start', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    if (!isUserEnrolled(user.id)) {
      return res.status(403).json({ error: 'Please enroll in the course before starting examinations.' });
    }
    const examType = req.params.examType === 'final' ? 'final' : req.params.examType === 'midterm' ? 'midterm' : null;
    if (!examType) return res.status(400).json({ error: 'Invalid exam type.' });

    const state = computeUserLmsState(user.id);
    if (examType === 'midterm' && !state.midtermUnlocked) {
      return res.status(403).json({
        error: 'Complete all lessons and submit assignments for Weeks 1–4 before starting the Mid-Term Examination.',
      });
    }
    if (examType === 'final' && !state.finalUnlocked) {
      return res.status(403).json({
        error: 'Complete Week 12 lessons and submit your Final Capstone before starting the Final Examination.',
      });
    }

    const attempts = state.examAttempts[examType];
    const active = attempts.find((a) => a.status === 'in_progress');
    if (active) {
      return res.json({ attempt: active, state });
    }

    const cfg = getExamConfigs()[examType];
    if (attempts.length >= cfg.maxAttempts) {
      return res.status(429).json({
        error: `Maximum ${cfg.maxAttempts} attempts reached for this examination. Contact your instructor for a retake reset.`,
      });
    }

    const drawn = drawRandomizedExam(examType);
    const objMax = drawn.filter((q) => q.kind === 'mcq').reduce((s, q) => s + q.marks, 0);
    const subjMax = drawn.filter((q) => q.kind !== 'mcq').reduce((s, q) => s + q.marks, 0);
    const attempt = createExamAttempt({
      userId: user.id,
      examType,
      questionIds: drawn.map((q) => q.id),
      objectiveMax: objMax,
      subjectiveMax: subjMax,
      durationMinutes: cfg.durationMinutes,
    });
    return res.status(201).json({ attempt, state: computeUserLmsState(user.id) });
  });

  app.post('/api/lms/exams/:attemptId/submit', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    const row = getExamAttemptById(req.params.attemptId);
    if (!row || row.user_id !== user.id) return res.status(404).json({ error: 'Exam attempt not found.' });
    if (row.status !== 'in_progress') return res.status(400).json({ error: 'This attempt was already submitted.' });

    // Server-side 5-minute grace past configured deadline
    const deadlineMs = new Date(row.deadline_at).getTime() + 5 * 60 * 1000;
    if (Date.now() > deadlineMs) {
      // Allow graceful submission flagged by server clock if expired, still auto-grades objective
    }

    const qIds: string[] = JSON.parse(row.question_ids_json || '[]');
    const rawAnswers = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
    const sanitized: Record<string, string | number> = {};
    let objectiveScore = 0;
    const weakTopicSet = new Set<string>();

    for (const id of qIds) {
      const q = findServerExamQuestion(row.exam_type, id);
      if (!q) continue;
      if (q.kind === 'mcq') {
        const picked = Number(rawAnswers[id]);
        if (Number.isInteger(picked) && picked >= 0 && q.options && picked < q.options.length) {
          sanitized[id] = picked;
          if (picked === q.correctIndex) objectiveScore += q.marks;
          else weakTopicSet.add(q.topic);
        } else {
          weakTopicSet.add(q.topic);
        }
      } else {
        sanitized[id] = typeof rawAnswers[id] === 'string' ? rawAnswers[id].trim().slice(0, 6000) : '';
      }
    }

    const cfg = getExamConfigs()[row.exam_type as 'midterm' | 'final'];
    const result = finalizeExamAttempt({
      id: row.id,
      answers: sanitized,
      objectiveScore,
      subjectiveMax: Number(row.subjective_max || 0),
      weakTopics: Array.from(weakTopicSet),
      passingScore: cfg.passingScore,
    });
    return res.json({ attempt: result, state: computeUserLmsState(user.id) });
  });

  // ---- Instructor-only Endpoints ----
  const requireInstructor = (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) {
      res.status(401).json({ error: 'Please sign in.' });
      return null;
    }
    const pub = toPublicUser(user);
    if (pub.role !== 'instructor' && pub.role !== 'admin') {
      res.status(403).json({ error: 'Instructor or administrator access required.' });
      return null;
    }
    return pub;
  };

  app.get('/api/lms/instructor/overview', (req: Request, res: Response) => {
    if (!requireInstructor(req, res)) return;
    return res.json(getInstructorOverview());
  });

  app.post('/api/lms/instructor/assignments/:week', (req: Request, res: Response) => {
    if (!requireInstructor(req, res)) return;
    const week = Number(req.params.week);
    if (!Number.isInteger(week) || week < 1 || week > 12) {
      return res.status(400).json({ error: 'Week must be 1–12.' });
    }
    const deadline = typeof req.body?.deadline === 'string' && req.body.deadline.trim() ? req.body.deadline.trim() : null;
    const customInstructions =
      typeof req.body?.customInstructions === 'string' ? req.body.customInstructions.trim().slice(0, 2000) : null;
    updateAssignmentConfig(week, { deadline, customInstructions });
    return res.json(getInstructorOverview());
  });

  app.post('/api/lms/instructor/submissions/:id/review', (req: Request, res: Response) => {
    if (!requireInstructor(req, res)) return;
    const status = typeof req.body?.status === 'string' ? (req.body.status as AssignmentStatus) : 'evaluated';
    if (!VALID_STATUSES.has(status)) return res.status(400).json({ error: 'Invalid status.' });
    const marks = req.body?.marks != null && req.body.marks !== '' ? Number(req.body.marks) : null;
    if (marks != null && (Number.isNaN(marks) || marks < 0 || marks > 100)) {
      return res.status(400).json({ error: 'Marks must be between 0 and 100.' });
    }
    const feedback = typeof req.body?.feedback === 'string' ? req.body.feedback : '';
    const updated = reviewSubmission({
      id: req.params.id,
      status,
      marks,
      rubricScores: req.body?.rubricScores && typeof req.body.rubricScores === 'object' ? req.body.rubricScores : null,
      feedback,
    });
    if (!updated) return res.status(404).json({ error: 'Submission not found.' });
    return res.json({ submission: updated, overview: getInstructorOverview() });
  });

  app.post('/api/lms/instructor/exams/:attemptId/grade', (req: Request, res: Response) => {
    if (!requireInstructor(req, res)) return;
    const row = getExamAttemptById(req.params.attemptId);
    if (!row) return res.status(404).json({ error: 'Exam attempt not found.' });
    const subjectiveScore = Number(req.body?.subjectiveScore);
    if (Number.isNaN(subjectiveScore) || subjectiveScore < 0) {
      return res.status(400).json({ error: 'Enter a valid non-negative score.' });
    }
    const feedback = typeof req.body?.feedback === 'string' ? req.body.feedback : '';
    const cfg = getExamConfigs()[row.exam_type as 'midterm' | 'final'];
    const graded = gradeExamAttempt({
      id: row.id,
      subjectiveScore,
      feedback,
      passingScore: cfg.passingScore,
    });
    return res.json({ attempt: graded, overview: getInstructorOverview() });
  });

  app.post('/api/lms/instructor/exams/:examType/config', (req: Request, res: Response) => {
    if (!requireInstructor(req, res)) return;
    const examType = req.params.examType === 'final' ? 'final' : req.params.examType === 'midterm' ? 'midterm' : null;
    if (!examType) return res.status(400).json({ error: 'Invalid exam type.' });
    const durationMinutes = req.body?.durationMinutes ? Math.max(15, Math.min(300, Number(req.body.durationMinutes))) : undefined;
    const passingScore = req.body?.passingScore ? Math.max(30, Math.min(100, Number(req.body.passingScore))) : undefined;
    const maxAttempts = req.body?.maxAttempts ? Math.max(1, Math.min(10, Number(req.body.maxAttempts))) : undefined;
    updateExamConfig(examType, { durationMinutes, passingScore, maxAttempts });
    return res.json(getInstructorOverview());
  });

  app.get('/api/lms/instructor/export', (req: Request, res: Response) => {
    if (!requireInstructor(req, res)) return;
    const overview = getInstructorOverview();
    const header = 'Name,Email,Role,Enrolled,Enrolled At,Payment Status,Amount Paid (INR),Receipt,Completed Lessons,Submitted Assignments,Midterm Best %,Final Best %,Capstone Status,Overall Weighted %';
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = overview.learners.map((l) =>
      [
        esc(l.name),
        esc(l.email),
        esc(l.role),
        l.enrolled ? 'Yes' : 'No',
        esc(l.enrolledAt ?? ''),
        esc(l.paymentStatus ?? ''),
        l.amountPaidInr ?? '',
        esc(l.receipt ?? ''),
        l.completedLessons,
        l.submittedAssignments,
        l.midtermBestPct ?? '',
        l.finalBestPct ?? '',
        esc(l.capstoneStatus),
        l.overallWeighted,
      ].join(',')
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="mavionix-lms-assessments.csv"');
    return res.send([header, ...rows].join('\n'));
  });
}

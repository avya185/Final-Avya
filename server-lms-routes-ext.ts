import crypto from 'crypto';
import type { Express, Request, Response } from 'express';
import {
  countActiveSessions,
  deleteOtherSessions,
  getUserBySessionToken,
  toPublicUser,
  updateUserRole,
} from './server-db';
import { FLAGSHIP_COURSE } from './src/data/aiCourses';
import {
  addCourseLesson,
  addCourseModule,
  assignInstructorToCourse,
  createOrUpdateCourse,
  createNotification,
  createTestTransactionRecord,
  enrollUserForFree,
  getAdminOverview,
  getCourseModulesWithLessons,
  getInstructorAssignedCourseIds,
  getNotificationsForUser,
  getPaymentAdminOverview,
  getPlatformConfig,
  getStudentEnrollmentsAndPayments,
  getTestTransactionByOrderId,
  initExtendedLmsSchema,
  issueCertificateIfEligible,
  listCourses,
  logAudit,
  markAllNotificationsRead,
  markNotificationRead,
  recordWebhookEventIfNew,
  removeInstructorAssignment,
  revokeCertificate,
  setEnrollmentSuspended,
  updateLastLesson,
  updatePlatformSetting,
  updateTestTransactionStatus,
  verifyCertificatePublic,
} from './server-lms-extended';
import {
  computeUserLmsState,
  getCourseRoster,
  getCourseRow,
  getPaymentByOrderId,
  markPaymentFailed,
  markPaymentPaidAndEnroll,
} from './server-lms-db';
import {
  createRazorpayOrder,
  fetchRazorpayPayment,
  getRazorpayConfig,
  verifyRazorpayOrderSignature,
  verifyRazorpayWebhookSignature,
} from './server-razorpay';
import type { CourseStatus, UserRole } from './src/components/lms/LmsTypes';

const COOKIE_NAME = 'mvx_session';

function parseCookieToken(req: Request): string {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === COOKIE_NAME) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return '';
}

function getAuthUser(req: Request) {
  const token = parseCookieToken(req);
  if (!token) return null;
  const row = getUserBySessionToken(token);
  return row ? toPublicUser(row) : null;
}

function requireAuth(req: Request, res: Response) {
  const u = getAuthUser(req);
  if (!u) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return null;
  }
  return u;
}

function requireAdmin(req: Request, res: Response) {
  const u = requireAuth(req, res);
  if (!u) return null;
  if (u.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access required.' });
    return null;
  }
  return u;
}

function requireInstructorOrAdmin(req: Request, res: Response) {
  const u = requireAuth(req, res);
  if (!u) return null;
  if (u.role !== 'instructor' && u.role !== 'admin') {
    res.status(403).json({ error: 'Instructor or administrator access required.' });
    return null;
  }
  return u;
}

export function registerExtendedLmsRoutes(app: Express) {
  initExtendedLmsSchema();

  // ---- Public Platform Config (NO secrets!) ----
  app.get('/api/lms/config', (_req: Request, res: Response) => {
    return res.json(getPlatformConfig());
  });

  // ---- Public & Authenticated Course Details / Modules ----
  app.get('/api/lms/courses/:courseId/details', (req: Request, res: Response) => {
    const user = getAuthUser(req);
    const all = listCourses({ userId: user?.id ?? null, includeUnpublished: user?.role === 'admin' });
    const found = all.find((c) => c.id === req.params.courseId);
    if (!found) return res.status(404).json({ error: 'Course not found.' });
    const customModules = getCourseModulesWithLessons(found.id);
    return res.json({
      course: found,
      customModules,
      isFlagship: found.id === FLAGSHIP_COURSE.id,
      config: getPlatformConfig(),
    });
  });

  // ---- Free Course Enrollment (₹0 — NO Razorpay, NO fake payment!) ----
  app.post('/api/lms/courses/:courseId/enroll-free', (req: Request, res: Response) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const result = enrollUserForFree({
      userId: user.id,
      userEmail: user.email,
      courseId: req.params.courseId,
    });
    if (result.ok === false) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.status(result.alreadyEnrolled ? 200 : 201).json({
      ok: true,
      alreadyEnrolled: result.alreadyEnrolled,
      enrollment: result.enrollment,
      state: computeUserLmsState(user.id),
      courses: listCourses({ userId: user.id }),
    });
  });

  // ---- Resume Learning: persist last accessed lesson ----
  app.post('/api/lms/lessons/track-access', (req: Request, res: Response) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const courseId = typeof req.body?.courseId === 'string' && req.body.courseId.trim() ? req.body.courseId.trim() : FLAGSHIP_COURSE.id;
    const lessonId = typeof req.body?.lessonId === 'string' ? req.body.lessonId.trim() : '';
    if (!lessonId) return res.status(400).json({ error: 'Missing lessonId.' });
    updateLastLesson(user.id, courseId, lessonId);
    return res.json({ ok: true, lastLessonId: lessonId });
  });

  // ---- Student Personal Enrollments & Payments (NO other students' records!) ----
  app.get('/api/lms/payments/my', (req: Request, res: Response) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const data = getStudentEnrollmentsAndPayments(user.id);
    return res.json({
      freeEnrollments: data.freeEnrollments,
      legacyPayments: data.legacyPayments,
      summary: {
        freeEnrollments: data.freeEnrollments.filter((e) => e.enrollmentType === 'free').length,
        totalRecords: data.freeEnrollments.length + data.legacyPayments.length,
        amountPaidInr: data.legacyPayments
          .filter((p) => p.status === 'paid')
          .reduce((s, p) => s + p.amountInr, 0),
      },
      config: getPlatformConfig(),
    });
  });

  // ---- Admin-Only Razorpay Test Mode Gateway (₹1.00 = 100 paise) ----
  app.post('/api/lms/payments/test/create-order', async (req: Request, res: Response) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const cfg = getPlatformConfig();
    if (cfg.paymentMode !== 'test' || cfg.livePaymentsEnabled) {
      return res.status(403).json({
        error: 'Sandbox test orders are only permitted while PAYMENT_MODE=test and LIVE_PAYMENTS_ENABLED=false.',
      });
    }
    const rzpCfg = getRazorpayConfig();
    if (!rzpCfg.configured || !rzpCfg.keyId || !rzpCfg.keySecret) {
      return res.status(503).json({
        error:
          'Razorpay Test Mode credentials are not configured. Set RAZORPAY_KEY_ID (rzp_test_...) and RAZORPAY_KEY_SECRET in .env and restart the server.',
        configured: false,
      });
    }
    if (!rzpCfg.keyId.startsWith('rzp_test_')) {
      return res.status(400).json({
        error: 'Only Razorpay TEST MODE keys (starting with rzp_test_) are allowed for the ₹1 gateway test.',
      });
    }

    const amountPaise = cfg.paymentTestAmountPaise; // Strictly server-enforced 100 paise (₹1.00)
    const idempotencyKey = `test-${admin.id}-${crypto.randomUUID()}`;
    const receipt = `MVX-TST-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    try {
      const order = await createRazorpayOrder({
        amountPaise,
        currency: 'INR',
        receipt,
        notes: {
          product: 'MaVionix Payment Gateway Test',
          mode: 'test',
          actorEmail: admin.email,
        },
      });

      const tx = createTestTransactionRecord({
        userId: admin.id,
        orderId: order.id,
        amountPaise: order.amount,
        currency: order.currency,
        idempotencyKey,
      });

      logAudit({
        actorId: admin.id,
        actorEmail: admin.email,
        actorRole: admin.role,
        action: 'payment_test.order_created',
        targetType: 'payment_test',
        targetId: order.id,
        details: { amountPaise: order.amount, mode: 'test' },
      });

      return res.status(201).json({
        keyId: rzpCfg.keyId,
        orderId: order.id,
        amountPaise: order.amount,
        currency: order.currency,
        productName: 'MaVionix Payment Gateway Test',
        mode: 'test',
        transaction: tx,
      });
    } catch (err: any) {
      const msg = err?.error?.description || err?.message || 'Razorpay rejected the test order request.';
      logAudit({
        actorId: admin.id,
        actorEmail: admin.email,
        actorRole: admin.role,
        action: 'payment_test.order_failed',
        targetType: 'payment_test',
        details: { error: msg },
      });
      return res.status(502).json({ error: msg });
    }
  });

  app.post('/api/lms/payments/test/verify', async (req: Request, res: Response) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const orderId = typeof req.body?.orderId === 'string' ? req.body.orderId.trim() : '';
    const paymentId = typeof req.body?.razorpay_payment_id === 'string' ? req.body.razorpay_payment_id.trim() : '';
    const signature = typeof req.body?.razorpay_signature === 'string' ? req.body.razorpay_signature.trim() : '';
    if (!orderId || !paymentId || !signature) {
      return res.status(400).json({ error: 'Missing orderId, razorpay_payment_id, or razorpay_signature.' });
    }

    const row = getTestTransactionByOrderId(orderId);
    if (!row) return res.status(404).json({ error: 'Test order not found.' });
    if (row.status === 'success') {
      return res.json({ ok: true, duplicate: true, transaction: updateTestTransactionStatus({ orderId, status: 'success' }) });
    }

    const rzpCfg = getRazorpayConfig();
    if (!rzpCfg.keySecret) {
      return res.status(503).json({ error: 'RAZORPAY_KEY_SECRET is not configured.' });
    }

    if (!verifyRazorpayOrderSignature({ orderId, paymentId, signature })) {
      const failed = updateTestTransactionStatus({
        orderId,
        status: 'failed',
        paymentId,
        failureReason: 'Invalid Razorpay signature — verification rejected.',
      });
      createNotification({
        roleTarget: 'admin',
        title: 'Gateway Test Signature Rejected',
        message: `Test order ${orderId} failed signature verification.`,
        type: 'payment',
        link: '#admin',
      });
      logAudit({
        actorId: admin.id,
        actorEmail: admin.email,
        actorRole: admin.role,
        action: 'payment_test.invalid_signature',
        targetType: 'payment_test',
        targetId: orderId,
      });
      return res.status(400).json({ error: 'Invalid payment signature. Transaction rejected.', transaction: failed });
    }

    // Double-check live status from Razorpay SDK when possible
    let remoteStatus = 'authorized_or_captured';
    try {
      const pJson = await fetchRazorpayPayment(paymentId);
      if (pJson) {
        remoteStatus = pJson.status;
        if (remoteStatus === 'failed') {
          const failedTx = updateTestTransactionStatus({
            orderId,
            status: 'failed',
            paymentId,
            rawStatus: remoteStatus,
            failureReason: pJson.errorDescription || 'Payment marked failed by Razorpay.',
          });
          return res.status(400).json({ error: 'Payment status is failed at Razorpay.', transaction: failedTx });
        }
      }
    } catch {
      // Proceed using verified HMAC signature
    }

    const updated = updateTestTransactionStatus({
      orderId,
      status: 'success',
      paymentId,
      signatureVerified: true,
      rawStatus: remoteStatus,
    });
    logAudit({
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: 'payment_test.verified_success',
      targetType: 'payment_test',
      targetId: orderId,
      details: { paymentId, amountPaise: row.amount_paise, mode: 'test', remoteStatus },
    });
    return res.json({ ok: true, transaction: updated });
  });

  app.post('/api/lms/payments/test/record-outcome', (req: Request, res: Response) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const orderId = typeof req.body?.orderId === 'string' ? req.body.orderId.trim() : '';
    const outcome = req.body?.outcome === 'cancelled' ? 'cancelled' : 'failed';
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 300) : outcome === 'cancelled' ? 'Checkout dismissed by user.' : 'Payment failed.';
    const row = getTestTransactionByOrderId(orderId);
    if (!row) return res.status(404).json({ error: 'Test order not found.' });
    if (row.status === 'success') return res.json({ ok: true, transaction: updateTestTransactionStatus({ orderId, status: 'success' }) });
    const updated = updateTestTransactionStatus({
      orderId,
      status: outcome,
      failureReason: reason,
    });
    logAudit({
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: `payment_test.${outcome}`,
      targetType: 'payment_test',
      targetId: orderId,
      details: { reason },
    });
    return res.json({ ok: true, transaction: updated });
  });

  app.get('/api/lms/payments/test/:orderId/status', (req: Request, res: Response) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const row = getTestTransactionByOrderId(req.params.orderId);
    if (!row) return res.status(404).json({ error: 'Test transaction not found.' });
    return res.json({
      transaction: {
        id: row.id,
        orderId: row.order_id,
        paymentId: row.payment_id,
        status: row.status,
        signatureVerified: Boolean(row.signature_verified),
        amountInr: Number(row.amount_paise) / 100,
        failureReason: row.failure_reason,
        mode: row.mode,
        updatedAt: row.updated_at,
      },
    });
  });

  // ---- Idempotent Razorpay Webhook Handler (raw body HMAC-SHA256) ----
  app.post('/api/lms/payments/webhook', (req: Request, res: Response) => {
    const rzpCfg = getRazorpayConfig();
    const sig = String(req.headers['x-razorpay-signature'] || '');
    const rawBody: string = (req as any).rawBody || JSON.stringify(req.body || {});
    if (!rzpCfg.webhookConfigured || !rzpCfg.webhookSecret) {
      return res.status(503).json({ error: 'RAZORPAY_WEBHOOK_SECRET is not configured.' });
    }
    if (!sig) return res.status(400).json({ error: 'Missing x-razorpay-signature header.' });

    if (!verifyRazorpayWebhookSignature({ rawBody, signature: sig, webhookSecret: rzpCfg.webhookSecret })) {
      return res.status(400).json({ error: 'Invalid webhook signature.' });
    }

    const eventType = String(req.body?.event || 'unknown');
    const entity = req.body?.payload?.payment?.entity || req.body?.payload?.order?.entity || {};
    const orderId = entity.order_id || (eventType.startsWith('order.') ? entity.id : undefined);
    const paymentId = eventType.startsWith('payment.') ? entity.id : undefined;
    const eventId = String(req.headers['x-razorpay-event-id'] || `${eventType}:${orderId || ''}:${paymentId || ''}`);

    const isNew = recordWebhookEventIfNew(eventId, eventType, orderId, paymentId);
    if (!isNew) {
      return res.json({ ok: true, duplicate: true });
    }

    if (orderId && getTestTransactionByOrderId(orderId)) {
      const nextStatus =
        eventType === 'payment.captured' || eventType === 'order.paid'
          ? 'success'
          : eventType === 'payment.failed'
          ? 'failed'
          : 'pending';
      updateTestTransactionStatus({
        orderId,
        status: nextStatus,
        paymentId,
        signatureVerified: nextStatus === 'success',
        rawStatus: eventType,
        incrementWebhook: true,
        failureReason: nextStatus === 'failed' ? entity.error_description || 'Webhook reported failure.' : null,
      });
    } else if (orderId && getPaymentByOrderId(orderId)) {
      const coursePay = getPaymentByOrderId(orderId);
      if (eventType === 'payment.captured' || eventType === 'order.paid') {
        if (coursePay.status !== 'paid' && paymentId) {
          markPaymentPaidAndEnroll({
            orderId,
            paymentId,
            method: String(entity.method || 'razorpay').slice(0, 30),
          });
        }
      } else if (eventType === 'payment.failed' && coursePay.status === 'created') {
        markPaymentFailed(orderId);
      }
    }
    return res.json({ ok: true, processed: true, eventType });
  });

  // ---- Admin Payment Portal & CSV Export ----
  app.get('/api/lms/payments/admin/overview', (req: Request, res: Response) => {
    if (!requireAdmin(req, res)) return;
    return res.json(getPaymentAdminOverview());
  });

  app.get('/api/lms/payments/admin/export', (req: Request, res: Response) => {
    if (!requireAdmin(req, res)) return;
    const data = getPaymentAdminOverview();
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = 'Transaction ID,Student,Email,Type,Course/Product,Order ID,Payment ID,Amount (INR),Currency,Mode,Status,Signature Verified,Date';
    const rows = data.ledger.map((r) =>
      [
        esc(r.transactionId),
        esc(r.studentName),
        esc(r.studentEmail),
        esc(r.transactionType),
        esc(r.itemTitle),
        esc(r.orderId ?? ''),
        esc(r.paymentId ?? ''),
        r.amountInr,
        esc(r.currency),
        esc(r.mode),
        esc(r.status),
        r.signatureVerified == null ? '' : r.signatureVerified ? 'Yes' : 'No',
        esc(r.createdAt),
      ].join(',')
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="mavionix-payments-ledger.csv"');
    return res.send([header, ...rows].join('\n'));
  });

  // ---- Certificates & Public Verification ----
  app.post('/api/lms/certificates/issue', (req: Request, res: Response) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const courseId = typeof req.body?.courseId === 'string' ? req.body.courseId.trim() : FLAGSHIP_COURSE.id;
    const result = issueCertificateIfEligible({
      userId: user.id,
      courseId,
      forceByAdmin: false,
      actorEmail: user.email,
      actorRole: user.role,
    });
    if (result.ok === false) return res.status(400).json({ error: result.error });
    return res.json({ ok: true, certificate: result.certificate, state: computeUserLmsState(user.id) });
  });

  app.get('/api/lms/certificates/verify/:certId', (req: Request, res: Response) => {
    return res.json(verifyCertificatePublic(req.params.certId));
  });

  // ---- Role-Aware Notifications ----
  app.get('/api/lms/notifications', (req: Request, res: Response) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const items = getNotificationsForUser(user.id, user.role);
    return res.json({
      notifications: items,
      unreadCount: items.filter((n) => !n.isRead).length,
    });
  });

  app.post('/api/lms/notifications/:id/read', (req: Request, res: Response) => {
    const user = requireAuth(req, res);
    if (!user) return;
    markNotificationRead(req.params.id, user.id);
    return res.json({ ok: true });
  });

  app.post('/api/lms/notifications/read-all', (req: Request, res: Response) => {
    const user = requireAuth(req, res);
    if (!user) return;
    markAllNotificationsRead(user.id, user.role);
    return res.json({ ok: true });
  });

  // ---- Account Session Management ----
  app.get('/api/auth/sessions/count', (req: Request, res: Response) => {
    const user = requireAuth(req, res);
    if (!user) return;
    return res.json({ activeSessions: countActiveSessions(user.id) });
  });

  app.post('/api/auth/logout-other-sessions', (req: Request, res: Response) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const keepToken = parseCookieToken(req);
    deleteOtherSessions(user.id, keepToken);
    logAudit({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'security.logout_other_sessions',
      targetType: 'user',
      targetId: user.id,
    });
    return res.json({ ok: true, activeSessions: countActiveSessions(user.id) });
  });

  // ---- Instructor Authorized Courses ----
  app.get('/api/lms/instructor/assigned-courses', (req: Request, res: Response) => {
    const user = requireInstructorOrAdmin(req, res);
    if (!user) return;
    const all = listCourses({ userId: user.id, includeUnpublished: user.role === 'admin' });
    if (user.role === 'admin') return res.json({ courses: all });
    const assigned = new Set(getInstructorAssignedCourseIds(user.id));
    return res.json({ courses: all.filter((c) => assigned.has(c.id)) });
  });

  // ---- Complete Administrator Portal APIs ----
  app.get('/api/lms/admin/overview', (req: Request, res: Response) => {
    if (!requireAdmin(req, res)) return;
    return res.json(getAdminOverview());
  });

  app.post('/api/lms/admin/courses', (req: Request, res: Response) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const title = String(req.body?.title || '').trim();
    const category = String(req.body?.category || 'AI Application Development').trim();
    const statusRaw = String(req.body?.status || 'published');
    const status: CourseStatus =
      statusRaw === 'unpublished' || statusRaw === 'archived' ? statusRaw : 'published';
    const description = String(req.body?.description || '').trim();
    if (title.length < 3) return res.status(400).json({ error: 'Course title must be at least 3 characters.' });
    if (description.length < 10) return res.status(400).json({ error: 'Course description must be at least 10 characters.' });

    const course = createOrUpdateCourse({
      id: typeof req.body?.id === 'string' && req.body.id.trim() ? req.body.id.trim() : undefined,
      title,
      category,
      status,
      description,
      coverImage: typeof req.body?.coverImage === 'string' && req.body.coverImage.trim() ? req.body.coverImage.trim() : undefined,
      duration: String(req.body?.duration || '8 Weeks').trim(),
      weeklyCommitment: String(req.body?.weeklyCommitment || '6–8 hours / week').trim(),
      totalHours: String(req.body?.totalHours || '48–64 hours').trim(),
      level: String(req.body?.level || 'Beginner to Intermediate').trim(),
      instructorName: String(req.body?.instructorName || 'MaVionix Engineering Team').trim(),
      instructorBio: String(req.body?.instructorBio || '').trim() || undefined,
      outcomes: Array.isArray(req.body?.outcomes) ? req.body.outcomes.map(String).filter(Boolean) : undefined,
      requirements: Array.isArray(req.body?.requirements) ? req.body.requirements.map(String).filter(Boolean) : undefined,
      priceInr: req.body?.priceInr != null ? Number(req.body.priceInr) : undefined,
      mrpInr: req.body?.mrpInr != null ? Number(req.body.mrpInr) : undefined,
    });

    if (!req.body?.id && status === 'published') {
      createNotification({
        roleTarget: 'student',
        title: 'New Course Published',
        message:
          course.priceInr > 0
            ? `${course.title} is now available for enrollment (₹${course.priceInr.toLocaleString('en-IN')}${course.mrpInr > course.priceInr ? `, MRP ₹${course.mrpInr.toLocaleString('en-IN')}` : ''}).`
            : `${course.title} is now available for FREE enrollment.`,
        type: 'course',
        link: '#courses',
      });
    }

    logAudit({
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: req.body?.id ? 'course.update' : 'course.create',
      targetType: 'course',
      targetId: course.id,
      details: { title: course.title, status: course.status, priceInr: course.priceInr },
    });

    return res.status(req.body?.id ? 200 : 201).json({ course, overview: getAdminOverview() });
  });

  app.post('/api/lms/admin/courses/:courseId/modules', (req: Request, res: Response) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const course = getCourseRow(req.params.courseId);
    if (!course) return res.status(404).json({ error: 'Course not found.' });
    const title = String(req.body?.title || '').trim();
    if (title.length < 2) return res.status(400).json({ error: 'Module title required.' });
    const mod = addCourseModule(course.id, title);
    logAudit({
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: 'module.create',
      targetType: 'module',
      targetId: mod.id,
      details: { courseId: course.id, title },
    });
    return res.status(201).json({ module: mod, modules: getCourseModulesWithLessons(course.id) });
  });

  app.post('/api/lms/admin/courses/:courseId/modules/:moduleId/lessons', (req: Request, res: Response) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const title = String(req.body?.title || '').trim();
    if (title.length < 2) return res.status(400).json({ error: 'Lesson title required.' });
    const lesson = addCourseLesson({
      courseId: req.params.courseId,
      moduleId: req.params.moduleId,
      title,
      duration: String(req.body?.duration || '25 min'),
      summary: String(req.body?.summary || ''),
      videoUrl: typeof req.body?.videoUrl === 'string' && req.body.videoUrl.trim() ? req.body.videoUrl.trim() : null,
      resourceUrl: typeof req.body?.resourceUrl === 'string' && req.body.resourceUrl.trim() ? req.body.resourceUrl.trim() : null,
      codeSnippet: typeof req.body?.codeSnippet === 'string' && req.body.codeSnippet.trim() ? req.body.codeSnippet.trim() : null,
    });
    logAudit({
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: 'lesson.create',
      targetType: 'lesson',
      targetId: lesson.id,
      details: { courseId: req.params.courseId, title },
    });
    return res.status(201).json({ lesson, modules: getCourseModulesWithLessons(req.params.courseId) });
  });

  app.post('/api/lms/admin/users/:userId/role', (req: Request, res: Response) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const role = String(req.body?.role || '') as UserRole;
    if (role !== 'student' && role !== 'instructor' && role !== 'admin') {
      return res.status(400).json({ error: 'Invalid role.' });
    }
    updateUserRole(req.params.userId, role);
    logAudit({
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: 'user.role_change',
      targetType: 'user',
      targetId: req.params.userId,
      details: { role },
    });
    return res.json(getAdminOverview());
  });

  app.post('/api/lms/admin/enrollments/access', (req: Request, res: Response) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const userId = String(req.body?.userId || '').trim();
    const courseId = String(req.body?.courseId || FLAGSHIP_COURSE.id).trim();
    const suspended = Boolean(req.body?.suspended);
    if (!userId) return res.status(400).json({ error: 'Missing userId.' });
    setEnrollmentSuspended(userId, courseId, suspended);
    logAudit({
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: suspended ? 'enrollment.suspend' : 'enrollment.restore',
      targetType: 'enrollment',
      targetId: `${userId}:${courseId}`,
    });
    return res.json(getAdminOverview());
  });

  app.post('/api/lms/admin/instructors/assign', (req: Request, res: Response) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const instructorId = String(req.body?.instructorId || '').trim();
    const courseId = String(req.body?.courseId || '').trim();
    if (!instructorId || !courseId) return res.status(400).json({ error: 'instructorId and courseId required.' });
    assignInstructorToCourse(instructorId, courseId);
    logAudit({
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: 'instructor.assign',
      targetType: 'course',
      targetId: courseId,
      details: { instructorId },
    });
    return res.json(getAdminOverview());
  });

  app.delete('/api/lms/admin/instructors/assign', (req: Request, res: Response) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const instructorId = String(req.body?.instructorId || '').trim();
    const courseId = String(req.body?.courseId || '').trim();
    if (!instructorId || !courseId) return res.status(400).json({ error: 'instructorId and courseId required.' });
    removeInstructorAssignment(instructorId, courseId);
    logAudit({
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: 'instructor.unassign',
      targetType: 'course',
      targetId: courseId,
      details: { instructorId },
    });
    return res.json(getAdminOverview());
  });

  app.post('/api/lms/admin/certificates/issue', (req: Request, res: Response) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const userId = String(req.body?.userId || '').trim();
    const courseId = String(req.body?.courseId || FLAGSHIP_COURSE.id).trim();
    if (!userId) return res.status(400).json({ error: 'Missing userId.' });
    const result = issueCertificateIfEligible({
      userId,
      courseId,
      forceByAdmin: true,
      actorEmail: admin.email,
      actorRole: admin.role,
    });
    if (result.ok === false) return res.status(400).json({ error: result.error });
    return res.json({ certificate: result.certificate, overview: getAdminOverview() });
  });

  app.post('/api/lms/admin/certificates/:certId/revoke', (req: Request, res: Response) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const cert = revokeCertificate(req.params.certId, String(req.body?.reason || ''));
    if (!cert) return res.status(404).json({ error: 'Certificate not found.' });
    logAudit({
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: 'certificate.revoke',
      targetType: 'certificate',
      targetId: req.params.certId,
    });
    return res.json({ certificate: cert, overview: getAdminOverview() });
  });

  app.post('/api/lms/admin/settings', (req: Request, res: Response) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const updates = req.body?.settings && typeof req.body.settings === 'object' ? req.body.settings : {};
    try {
      for (const [k, v] of Object.entries(updates)) {
        if (typeof v === 'string' && /^[a-z_]{2,40}$/.test(k)) {
          updatePlatformSetting(k, v.slice(0, 200));
        }
      }
    } catch (err: any) {
      return res.status(403).json({ error: err?.message || 'Setting locked at deployment level.' });
    }
    logAudit({
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: 'settings.update',
      targetType: 'settings',
      details: updates,
    });
    return res.json(getAdminOverview());
  });

  app.get('/api/lms/admin/roster/:courseId', (req: Request, res: Response) => {
    if (!requireAdmin(req, res)) return;
    return res.json({ roster: getCourseRoster(req.params.courseId, true) });
  });
}

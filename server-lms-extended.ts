import crypto from 'crypto';
import { getDb, saveCourseProgress, toPublicUser, type UserRow } from './server-db';
import { getRazorpayConfig } from './server-razorpay';
import { FLAGSHIP_COURSE, getAllCourseLessons } from './src/data/aiCourses';
import { computeUserLmsState, getCourseEnrolledCount } from './server-lms-db';
import type {
  AdminOverviewPayload,
  AuditLogEntry,
  CertificateRecord,
  CourseLessonRow,
  CourseModuleRow,
  CourseStatus,
  FreeEnrollmentRecord,
  InstructorAssignmentInfo,
  InstructorLearnerRow,
  LmsCourseSummary,
  NotificationItem,
  PaymentAdminOverview,
  PaymentLedgerRow,
  PaymentTestTransaction,
  PlatformConfigInfo,
  UserRole,
} from './src/components/lms/LmsTypes';

const FLAGSHIP_ID = FLAGSHIP_COURSE.id;

export function getPlatformConfig(): PlatformConfigInfo {
  const pricingEnv = (process.env.COURSE_PRICING_MODE || 'paid').trim().toLowerCase();
  const rzp = getRazorpayConfig();
  const rawPrice = process.env.DEFAULT_COURSE_PRICE;
  const rawMrp = process.env.DEFAULT_COURSE_MRP;
  const defaultCoursePrice = Math.max(
    0,
    rawPrice != null && rawPrice !== '' ? Number(rawPrice) : pricingEnv === 'free' ? 0 : 9999
  );
  const defaultCourseMrp = Math.max(
    defaultCoursePrice,
    rawMrp != null && rawMrp !== '' ? Number(rawMrp) : pricingEnv === 'free' ? 0 : 14999
  );
  const testAmt = Number(process.env.PAYMENT_TEST_AMOUNT || 100);
  return {
    coursePricingMode: pricingEnv === 'free' ? 'free' : 'paid',
    defaultCoursePrice,
    defaultCourseMrp,
    currency: (process.env.CURRENCY || 'INR').trim().toUpperCase() || 'INR',
    paymentMode: rzp.paymentMode,
    paymentTestAmountPaise: Number.isInteger(testAmt) && testAmt > 0 ? testAmt : 100,
    livePaymentsEnabled: rzp.livePaymentsEnabled,
    razorpayConfigured: rzp.configured,
    webhookConfigured: rzp.webhookConfigured,
  };
}

function ensureColumn(db: ReturnType<typeof getDb>, table: string, col: string, def: string) {
  const cols = new Set(
    (db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>).map((c) => c.name)
  );
  if (!cols.has(col)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def};`);
  }
}

export function initExtendedLmsSchema() {
  const db = getDb();

  // Additive non-destructive columns on existing lms_courses
  ensureColumn(db, 'lms_courses', 'category', "TEXT NOT NULL DEFAULT 'AI Application Development'");
  ensureColumn(db, 'lms_courses', 'status', "TEXT NOT NULL DEFAULT 'published'");
  ensureColumn(db, 'lms_courses', 'instructor_name', "TEXT NOT NULL DEFAULT 'MaVionix Engineering Team'");
  ensureColumn(db, 'lms_courses', 'instructor_bio', "TEXT NOT NULL DEFAULT 'Applied AI engineers and full-stack architects at MaVionix India Private Limited.'");
  ensureColumn(db, 'lms_courses', 'outcomes_json', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn(db, 'lms_courses', 'requirements_json', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn(db, 'lms_courses', 'is_free', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn(db, 'lms_courses', 'updated_at', 'TEXT');

  // Additive non-destructive columns on existing lms_enrollments
  ensureColumn(db, 'lms_enrollments', 'enrollment_ref', 'TEXT');
  ensureColumn(db, 'lms_enrollments', 'enrollment_type', "TEXT NOT NULL DEFAULT 'free'");
  ensureColumn(db, 'lms_enrollments', 'last_lesson_id', 'TEXT');
  ensureColumn(db, 'lms_enrollments', 'suspended', 'INTEGER NOT NULL DEFAULT 0');

  // New tables — preserves all existing rows!
  db.exec(`
    CREATE TABLE IF NOT EXISTS lms_course_modules (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      title TEXT NOT NULL,
      order_index INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (course_id) REFERENCES lms_courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lms_course_lessons (
      id TEXT PRIMARY KEY,
      module_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      title TEXT NOT NULL,
      duration TEXT NOT NULL DEFAULT '25 min',
      summary TEXT NOT NULL DEFAULT '',
      video_url TEXT,
      resource_url TEXT,
      code_snippet TEXT,
      order_index INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (module_id) REFERENCES lms_course_modules(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES lms_courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lms_payment_test_transactions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      amount_paise INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      gateway TEXT NOT NULL DEFAULT 'razorpay',
      mode TEXT NOT NULL DEFAULT 'test' CHECK (mode = 'test'),
      order_id TEXT NOT NULL UNIQUE,
      payment_id TEXT,
      signature_verified INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'pending', 'success', 'failed', 'cancelled')),
      failure_reason TEXT,
      idempotency_key TEXT UNIQUE,
      webhook_count INTEGER NOT NULL DEFAULT 0,
      raw_status TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lms_webhook_events (
      event_id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      order_id TEXT,
      payment_id TEXT,
      processed_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lms_certificates (
      id TEXT PRIMARY KEY,
      cert_id TEXT NOT NULL UNIQUE,
      user_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      student_name TEXT NOT NULL,
      course_title TEXT NOT NULL,
      issued_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'valid' CHECK (status IN ('valid', 'revoked')),
      revoked_reason TEXT,
      overall_score REAL NOT NULL DEFAULT 0,
      UNIQUE(user_id, course_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES lms_courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lms_notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      role_target TEXT NOT NULL DEFAULT 'student',
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'system',
      link TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lms_instructor_assignments (
      id TEXT PRIMARY KEY,
      instructor_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      assigned_at TEXT NOT NULL,
      UNIQUE(instructor_id, course_id),
      FOREIGN KEY (instructor_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES lms_courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lms_submission_revisions (
      id TEXT PRIMARY KEY,
      submission_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      week INTEGER NOT NULL,
      status TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      github_url TEXT NOT NULL DEFAULT '',
      demo_url TEXT NOT NULL DEFAULT '',
      file_name TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lms_audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT,
      actor_email TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT,
      details_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lms_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_lms_test_pay_user ON lms_payment_test_transactions(user_id);
    CREATE INDEX IF NOT EXISTS idx_lms_test_pay_status ON lms_payment_test_transactions(status);
    CREATE INDEX IF NOT EXISTS idx_lms_certs_cert_id ON lms_certificates(cert_id);
    CREATE INDEX IF NOT EXISTS idx_lms_notif_user ON lms_notifications(user_id, role_target);
    CREATE INDEX IF NOT EXISTS idx_lms_audit_created ON lms_audit_logs(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_lms_inst_assign ON lms_instructor_assignments(instructor_id);
  `);

  const now = new Date().toISOString();

  const cfg = getPlatformConfig();
  // One-time non-destructive pricing migration: ₹14,999 MRP -> ₹9,999 discounted payable
  // Preserves all existing enrollments and payment history!
  const migratedRow = db
    .prepare("SELECT value FROM lms_settings WHERE key = 'pricing_migration_v2_9999'")
    .get() as { value: string } | undefined;
  if (!migratedRow && cfg.coursePricingMode === 'paid') {
    db.prepare(`
      UPDATE lms_courses
      SET mrp_inr = ?, price_inr = ?, is_free = 0, updated_at = ?
      WHERE id = ?
    `).run(cfg.defaultCourseMrp ?? 14999, cfg.defaultCoursePrice, now, FLAGSHIP_ID);
    db.prepare(`
      INSERT INTO lms_settings (key, value, updated_at) VALUES ('pricing_migration_v2_9999', '1', ?)
      ON CONFLICT(key) DO UPDATE SET value = '1', updated_at = excluded.updated_at
    `).run(now);
  } else if (cfg.coursePricingMode === 'free') {
    db.prepare(`
      UPDATE lms_courses
      SET price_inr = 0, mrp_inr = 0, is_free = 1, updated_at = COALESCE(updated_at, ?)
      WHERE price_inr != 0 OR is_free != 1
    `).run(now);
  }

  // Enrich flagship course metadata (without deleting or duplicating)
  const flagshipOutcomes = [
    'Design production AI application architectures with clean frontend, backend, and database layers.',
    'Build REST APIs with FastAPI, Pydantic validation, and async LLM integrations (OpenAI & Gemini).',
    'Develop full-stack React AI chatbots with streaming responses and conversation persistence.',
    'Implement RAG pipelines with embeddings, vector search, metadata filtering, and source citations.',
    'Harden AI applications against prompt injection, validate outputs, and deploy with Docker.',
    'Ship and present a live, instructor-approved capstone AI application.',
  ];
  const flagshipReqs = [
    'Basic computer literacy and curiosity to build real AI-powered applications.',
    'A laptop/desktop with Node.js, Python 3.10+, and VS Code installed (setup covered in Week 2).',
    '8–10 hours per week for lessons, hands-on labs, and weekly assignments.',
  ];

  db.prepare(`
    UPDATE lms_courses
    SET category = 'AI Application Development',
        status = 'published',
        instructor_name = ?,
        instructor_bio = ?,
        outcomes_json = CASE WHEN outcomes_json = '[]' OR outcomes_json IS NULL THEN ? ELSE outcomes_json END,
        requirements_json = CASE WHEN requirements_json = '[]' OR requirements_json IS NULL THEN ? ELSE requirements_json END,
        updated_at = COALESCE(updated_at, ?)
    WHERE id = ?
  `).run(
    'Maanya Tyagi & MaVionix Engineering Team',
    'Founder and applied AI engineering leadership at MaVionix India Private Limited, building practical AI systems, healthcare tech, and intelligent software.',
    JSON.stringify(flagshipOutcomes),
    JSON.stringify(flagshipReqs),
    now,
    FLAGSHIP_ID
  );

  // Backfill enrollment_ref and legacy enrollment_type on any existing enrollment rows
  const missingRefs = db
    .prepare("SELECT id, payment_id FROM lms_enrollments WHERE enrollment_ref IS NULL OR enrollment_ref = ''")
    .all() as Array<{ id: string; payment_id: string | null }>;
  const updRef = db.prepare('UPDATE lms_enrollments SET enrollment_ref = ?, enrollment_type = ? WHERE id = ?');
  for (const row of missingRefs) {
    const ref = `MVX-ENR-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    updRef.run(ref, row.payment_id ? 'legacy' : 'free', row.id);
  }

  // Seed default server-side settings
  const defaultSettings: Array<[string, string]> = [
    ['course_pricing_mode', 'paid'],
    ['default_course_mrp', '14999'],
    ['default_course_price', '9999'],
    ['currency', 'INR'],
    ['passing_score', '70'],
    ['certificate_enabled', 'true'],
    ['platform_name', 'MaVionix India Private Limited'],
    ['support_email', 'contactmavionix@gmail.com'],
  ];
  const insSetting = db.prepare('INSERT OR IGNORE INTO lms_settings (key, value, updated_at) VALUES (?, ?, ?)');
  for (const [k, v] of defaultSettings) {
    insSetting.run(k, v, now);
  }
  db.prepare(`
    UPDATE lms_settings SET value = 'paid', updated_at = ? WHERE key = 'course_pricing_mode' AND value = 'free'
  `).run(now);
  db.prepare(`
    UPDATE lms_settings SET value = '9999', updated_at = ? WHERE key = 'default_course_price' AND value = '0'
  `).run(now);
}

function safeJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function logAudit(params: {
  actorId?: string | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  details?: Record<string, unknown>;
}) {
  try {
    getDb()
      .prepare(`
        INSERT INTO lms_audit_logs (id, actor_id, actor_email, actor_role, action, target_type, target_id, details_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        crypto.randomUUID(),
        params.actorId ?? null,
        params.actorEmail,
        params.actorRole,
        params.action,
        params.targetType,
        params.targetId ?? null,
        JSON.stringify(params.details ?? {}),
        new Date().toISOString()
      );
  } catch {
    // Non-blocking audit logging
  }
}

export function createNotification(params: {
  userId?: string | null;
  roleTarget: 'student' | 'instructor' | 'admin' | 'all';
  title: string;
  message: string;
  type: NotificationItem['type'];
  link?: string | null;
}) {
  try {
    getDb()
      .prepare(`
        INSERT INTO lms_notifications (id, user_id, role_target, title, message, type, link, is_read, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
      `)
      .run(
        crypto.randomUUID(),
        params.userId ?? null,
        params.roleTarget,
        params.title.slice(0, 140),
        params.message.slice(0, 600),
        params.type,
        params.link ?? null,
        new Date().toISOString()
      );
  } catch {
    // Non-blocking notifications
  }
}

export function getNotificationsForUser(userId: string, role: UserRole): NotificationItem[] {
  const rows = getDb()
    .prepare(`
      SELECT * FROM lms_notifications
      WHERE user_id = ?
         OR (user_id IS NULL AND (role_target = 'all' OR role_target = ?))
      ORDER BY created_at DESC
      LIMIT 60
    `)
    .all(userId, role) as any[];
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id ?? null,
    roleTarget: r.role_target,
    title: r.title,
    message: r.message,
    type: r.type,
    link: r.link ?? null,
    isRead: Boolean(r.is_read),
    createdAt: r.created_at,
  }));
}

export function markNotificationRead(id: string, userId: string) {
  getDb()
    .prepare('UPDATE lms_notifications SET is_read = 1 WHERE id = ? AND (user_id = ? OR user_id IS NULL)')
    .run(id, userId);
}

export function markAllNotificationsRead(userId: string, role: UserRole) {
  getDb()
    .prepare(`
      UPDATE lms_notifications
      SET is_read = 1
      WHERE user_id = ? OR (user_id IS NULL AND (role_target = 'all' OR role_target = ?))
    `)
    .run(userId, role);
}

export function recordSubmissionRevision(params: {
  submissionId: string;
  userId: string;
  week: number;
  status: string;
  notes: string;
  githubUrl: string;
  demoUrl: string;
  fileName?: string | null;
}) {
  try {
    getDb()
      .prepare(`
        INSERT INTO lms_submission_revisions (id, submission_id, user_id, week, status, notes, github_url, demo_url, file_name, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        crypto.randomUUID(),
        params.submissionId,
        params.userId,
        params.week,
        params.status,
        params.notes.slice(0, 2000),
        params.githubUrl,
        params.demoUrl,
        params.fileName ?? null,
        new Date().toISOString()
      );
  } catch {
    // Non-blocking
  }
}

export function mapCourseSummary(r: any, userId: string | null): LmsCourseSummary {
  const db = getDb();
  const enroll = userId
    ? (db
        .prepare(`
          SELECT e.*, p.receipt
          FROM lms_enrollments e
          LEFT JOIN lms_payments p ON p.id = e.payment_id
          WHERE e.user_id = ? AND e.course_id = ?
        `)
        .get(userId, r.id) as any)
    : null;
  const activeEnroll = Boolean(enroll && enroll.status === 'active' && !enroll.suspended);
  let completedLessons = 0;
  let totalLessons = Number(r.lessons_count || 0);
  if (r.id === FLAGSHIP_ID) {
    totalLessons = getAllCourseLessons(FLAGSHIP_COURSE).length;
    if (userId && activeEnroll) {
      const prog = db
        .prepare('SELECT completed_lessons_json FROM course_progress WHERE user_id = ? AND course_id = ?')
        .get(userId, r.id) as { completed_lessons_json: string } | undefined;
      completedLessons = safeJson<string[]>(prog?.completed_lessons_json, []).length;
    }
  } else if (userId && activeEnroll) {
    const prog = db
      .prepare('SELECT completed_lessons_json FROM course_progress WHERE user_id = ? AND course_id = ?')
      .get(userId, r.id) as { completed_lessons_json: string } | undefined;
    completedLessons = safeJson<string[]>(prog?.completed_lessons_json, []).length;
  }

  const priceInr = Number(r.price_inr || 0);
  const cfg = getPlatformConfig();
  const isFree = cfg.coursePricingMode === 'free' || priceInr <= 0;
  const effectivePrice = isFree ? 0 : priceInr;
  const effectiveMrp = isFree ? 0 : Math.max(effectivePrice, Number(r.mrp_inr || effectivePrice));

  return {
    id: r.id,
    title: r.title,
    provider: r.provider || 'MaVionix India Private Limited',
    category: r.category || 'AI Application Development',
    status: (r.status || 'published') as CourseStatus,
    description: r.description || '',
    coverImage: r.cover_image || FLAGSHIP_COURSE.coverImage,
    duration: r.duration || '12 Weeks',
    weeklyCommitment: r.weekly_commitment || '8–10 hours / week',
    totalHours: r.total_hours || '96–120 hours',
    level: r.level || 'Beginner to Advanced',
    format: r.format || 'Instructor-guided / Self-paced',
    instructorName: r.instructor_name || 'MaVionix Engineering Team',
    instructorBio: r.instructor_bio || 'Applied AI engineers and web architects at MaVionix India Private Limited.',
    outcomes: safeJson<string[]>(r.outcomes_json, []),
    requirements: safeJson<string[]>(r.requirements_json, []),
    modulesCount: Number(r.modules_count || 0),
    lessonsCount: totalLessons,
    projectsCount: Number(r.projects_count || 0),
    priceInr: effectivePrice,
    mrpInr: effectiveMrp,
    isFree,
    currency: r.currency || 'INR',
    rating: Number(r.rating || 4.8),
    enrolledCount: getCourseEnrolledCount(r.id),
    isEnrolled: activeEnroll,
    enrolledAt: enroll ? enroll.enrolled_at : null,
    enrollmentId: enroll ? enroll.id : null,
    enrollmentRef: enroll ? enroll.enrollment_ref ?? null : null,
    enrollmentType: enroll ? (enroll.enrollment_type || 'free') : null,
    paymentReceipt: enroll ? enroll.receipt ?? null : null,
    completedLessons,
    progressPct: totalLessons > 0 ? Math.min(100, Math.round((completedLessons / totalLessons) * 100)) : 0,
    lastLessonId: enroll?.last_lesson_id ?? null,
    suspended: Boolean(enroll?.suspended),
  };
}

export function listCourses(params: { userId: string | null; includeUnpublished?: boolean }): LmsCourseSummary[] {
  const db = getDb();
  const rows = params.includeUnpublished
    ? (db.prepare('SELECT * FROM lms_courses ORDER BY created_at ASC').all() as any[])
    : (db.prepare("SELECT * FROM lms_courses WHERE active = 1 AND status = 'published' ORDER BY created_at ASC").all() as any[]);
  return rows.map((r) => mapCourseSummary(r, params.userId));
}

export function getCourseModulesWithLessons(courseId: string): CourseModuleRow[] {
  const db = getDb();
  const mods = db
    .prepare('SELECT * FROM lms_course_modules WHERE course_id = ? ORDER BY order_index ASC, created_at ASC')
    .all(courseId) as any[];
  const lessons = db
    .prepare('SELECT * FROM lms_course_lessons WHERE course_id = ? ORDER BY order_index ASC, created_at ASC')
    .all(courseId) as any[];
  return mods.map((m) => ({
    id: m.id,
    courseId: m.course_id,
    title: m.title,
    orderIndex: Number(m.order_index),
    lessons: lessons
      .filter((l) => l.module_id === m.id)
      .map((l): CourseLessonRow => ({
        id: l.id,
        moduleId: l.module_id,
        courseId: l.course_id,
        title: l.title,
        duration: l.duration,
        summary: l.summary,
        videoUrl: l.video_url ?? null,
        resourceUrl: l.resource_url ?? null,
        codeSnippet: l.code_snippet ?? null,
        orderIndex: Number(l.order_index),
      })),
  }));
}

export function enrollUserForFree(params: { userId: string; userEmail: string; courseId: string }): {
  ok: true;
  alreadyEnrolled: boolean;
  enrollment: FreeEnrollmentRecord;
} | { ok: false; error: string; status: number } {
  const db = getDb();
  const course = db.prepare('SELECT * FROM lms_courses WHERE id = ?').get(params.courseId) as any;
  if (!course || !course.active || course.status !== 'published') {
    return { ok: false, error: 'Course is not currently available for enrollment.', status: 404 };
  }
  const cfg = getPlatformConfig();
  const price = cfg.coursePricingMode === 'free' || course.is_free ? 0 : Number(course.price_inr || 0);
  if (price > 0) {
    return { ok: false, error: 'This course requires checkout payment.', status: 402 };
  }

  const existing = db
    .prepare('SELECT * FROM lms_enrollments WHERE user_id = ? AND course_id = ?')
    .get(params.userId, params.courseId) as any;
  if (existing && existing.status === 'active' && !existing.suspended) {
    return {
      ok: true,
      alreadyEnrolled: true,
      enrollment: {
        id: existing.id,
        enrollmentRef: existing.enrollment_ref || `MVX-ENR-${existing.id.slice(0, 8).toUpperCase()}`,
        courseId: existing.course_id,
        courseTitle: course.title,
        enrollmentType: existing.enrollment_type || 'free',
        amountInr: 0,
        currency: 'INR',
        status: existing.status,
        enrolledAt: existing.enrolled_at,
        label: 'FREE ENROLLMENT – NO PAYMENT REQUIRED',
        paymentReceipt: null,
      },
    };
  }
  if (existing && existing.suspended) {
    return { ok: false, error: 'Your enrollment for this course is currently suspended. Contact MaVionix support.', status: 403 };
  }

  const id = existing?.id || crypto.randomUUID();
  const ref = existing?.enrollment_ref || `MVX-ENR-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const now = new Date().toISOString();

  db.exec('BEGIN');
  try {
    if (existing) {
      db.prepare(`
        UPDATE lms_enrollments
        SET status = 'active', enrollment_ref = ?, enrollment_type = 'free', enrolled_at = ?, suspended = 0
        WHERE id = ?
      `).run(ref, now, id);
    } else {
      db.prepare(`
        INSERT INTO lms_enrollments (id, user_id, course_id, payment_id, status, enrolled_at, enrollment_ref, enrollment_type, suspended)
        VALUES (?, ?, ?, NULL, 'active', ?, ?, 'free', 0)
      `).run(id, params.userId, params.courseId, now, ref);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  saveCourseProgress({ userId: params.userId, courseId: params.courseId, action: 'enroll' });

  createNotification({
    userId: params.userId,
    roleTarget: 'student',
    title: 'Enrollment Confirmed',
    message: `You are enrolled for FREE in ${course.title}. Reference: ${ref}.`,
    type: 'enrollment',
    link: '#my-learning',
  });

  logAudit({
    actorId: params.userId,
    actorEmail: params.userEmail,
    actorRole: 'student',
    action: 'course.enroll_free',
    targetType: 'course',
    targetId: params.courseId,
    details: { enrollmentRef: ref, amountInr: 0 },
  });

  return {
    ok: true,
    alreadyEnrolled: false,
    enrollment: {
      id,
      enrollmentRef: ref,
      courseId: params.courseId,
      courseTitle: course.title,
      enrollmentType: 'free',
      amountInr: 0,
      currency: 'INR',
      status: 'active',
      enrolledAt: now,
      label: 'FREE ENROLLMENT – NO PAYMENT REQUIRED',
      paymentReceipt: null,
    },
  };
}

export function getStudentEnrollmentsAndPayments(userId: string): {
  freeEnrollments: FreeEnrollmentRecord[];
  legacyPayments: Array<{
    id: string;
    courseTitle: string;
    receipt: string;
    orderId: string;
    paymentId: string | null;
    amountInr: number;
    currency: string;
    method: string | null;
    status: string;
    createdAt: string;
  }>;
} {
  const db = getDb();
  const rows = db
    .prepare(`
      SELECT e.*, c.title as course_title, p.receipt as payment_receipt, p.amount_paise
      FROM lms_enrollments e
      JOIN lms_courses c ON c.id = e.course_id
      LEFT JOIN lms_payments p ON p.id = e.payment_id
      WHERE e.user_id = ?
      ORDER BY e.enrolled_at DESC
    `)
    .all(userId) as any[];

  const freeEnrollments: FreeEnrollmentRecord[] = rows.map((r) => ({
    id: r.id,
    enrollmentRef: r.enrollment_ref || `MVX-ENR-${String(r.id).slice(0, 8).toUpperCase()}`,
    courseId: r.course_id,
    courseTitle: r.course_title,
    enrollmentType: r.payment_id ? (r.enrollment_type || 'legacy') : 'free',
    amountInr: r.payment_id && r.amount_paise != null ? Math.round(Number(r.amount_paise) / 100) : 0,
    currency: 'INR',
    status: r.status,
    enrolledAt: r.enrolled_at,
    label: r.payment_id
      ? 'Prior Enrollment Record'
      : 'FREE ENROLLMENT – NO PAYMENT REQUIRED',
    paymentReceipt: r.payment_receipt ?? null,
  }));

  const legacyRows = db
    .prepare(`
      SELECT p.*, c.title as course_title
      FROM lms_payments p
      LEFT JOIN lms_courses c ON c.id = p.course_id
      WHERE p.user_id = ?
      ORDER BY p.created_at DESC
    `)
    .all(userId) as any[];

  const legacyPayments = legacyRows.map((p) => ({
    id: p.id,
    courseTitle: p.course_title || FLAGSHIP_COURSE.title,
    receipt: p.receipt,
    orderId: p.order_id,
    paymentId: p.payment_id ?? null,
    amountInr: Math.round(Number(p.amount_paise || 0) / 100),
    currency: p.currency || 'INR',
    method: p.method ?? null,
    status: p.status,
    createdAt: p.paid_at || p.created_at,
  }));

  return { freeEnrollments, legacyPayments };
}

export function updateLastLesson(userId: string, courseId: string, lessonId: string) {
  getDb()
    .prepare('UPDATE lms_enrollments SET last_lesson_id = ? WHERE user_id = ? AND course_id = ?')
    .run(lessonId, userId, courseId);
}

// ---- Razorpay Test Mode Gateway (₹1.00 = 100 paise, Admin Testing Only) ----
function mapTestTx(r: any): PaymentTestTransaction {
  return {
    id: r.id,
    userId: r.user_id,
    userName: r.user_name,
    userEmail: r.user_email,
    productName: r.product_name,
    amountPaise: Number(r.amount_paise),
    amountInr: Number(r.amount_paise) / 100,
    currency: r.currency || 'INR',
    gateway: r.gateway || 'razorpay',
    mode: 'test',
    orderId: r.order_id,
    paymentId: r.payment_id ?? null,
    signatureVerified: Boolean(r.signature_verified),
    status: r.status,
    failureReason: r.failure_reason ?? null,
    webhookCount: Number(r.webhook_count || 0),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function createTestTransactionRecord(params: {
  userId: string;
  orderId: string;
  amountPaise: number;
  currency: string;
  idempotencyKey?: string | null;
}): PaymentTestTransaction {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO lms_payment_test_transactions (
      id, user_id, product_name, amount_paise, currency, gateway, mode,
      order_id, payment_id, signature_verified, status, failure_reason,
      idempotency_key, webhook_count, created_at, updated_at
    ) VALUES (?, ?, 'MaVionix Payment Gateway Test', ?, ?, 'razorpay', 'test', ?, NULL, 0, 'created', NULL, ?, 0, ?, ?)
  `).run(id, params.userId, params.amountPaise, params.currency, params.orderId, params.idempotencyKey ?? null, now, now);
  return mapTestTx(db.prepare('SELECT * FROM lms_payment_test_transactions WHERE id = ?').get(id));
}

export function getTestTransactionByOrderId(orderId: string): any | null {
  return getDb().prepare('SELECT * FROM lms_payment_test_transactions WHERE order_id = ?').get(orderId) ?? null;
}

export function updateTestTransactionStatus(params: {
  orderId: string;
  status: PaymentTestTransaction['status'];
  paymentId?: string | null;
  signatureVerified?: boolean;
  failureReason?: string | null;
  rawStatus?: string | null;
  incrementWebhook?: boolean;
}): PaymentTestTransaction | null {
  const db = getDb();
  const row = getTestTransactionByOrderId(params.orderId);
  if (!row) return null;
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE lms_payment_test_transactions
    SET status = ?,
        payment_id = COALESCE(?, payment_id),
        signature_verified = CASE WHEN ? = 1 THEN 1 ELSE signature_verified END,
        failure_reason = COALESCE(?, failure_reason),
        raw_status = COALESCE(?, raw_status),
        webhook_count = webhook_count + ?,
        updated_at = ?
    WHERE order_id = ?
  `).run(
    params.status,
    params.paymentId ?? null,
    params.signatureVerified ? 1 : 0,
    params.failureReason ?? null,
    params.rawStatus ?? null,
    params.incrementWebhook ? 1 : 0,
    now,
    params.orderId
  );
  return mapTestTx(db.prepare('SELECT * FROM lms_payment_test_transactions WHERE order_id = ?').get(params.orderId));
}

export function recordWebhookEventIfNew(eventId: string, eventType: string, orderId?: string, paymentId?: string): boolean {
  const db = getDb();
  const existing = db.prepare('SELECT event_id FROM lms_webhook_events WHERE event_id = ?').get(eventId);
  if (existing) return false;
  db.prepare(`
    INSERT INTO lms_webhook_events (event_id, event_type, order_id, payment_id, processed_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(eventId, eventType, orderId ?? null, paymentId ?? null, new Date().toISOString());
  return true;
}

export function getPaymentAdminOverview(): PaymentAdminOverview {
  const db = getDb();
  const cfg = getPlatformConfig();

  const freeRows = db
    .prepare(`
      SELECT e.*, u.name as student_name, u.email as student_email, c.title as course_title
      FROM lms_enrollments e
      JOIN users u ON u.id = e.user_id
      JOIN lms_courses c ON c.id = e.course_id
      WHERE e.payment_id IS NULL
      ORDER BY e.enrolled_at DESC
    `)
    .all() as any[];

  const testRows = db
    .prepare(`
      SELECT t.*, u.name as user_name, u.email as user_email
      FROM lms_payment_test_transactions t
      JOIN users u ON u.id = t.user_id
      ORDER BY t.created_at DESC
    `)
    .all() as any[];

  const legacyRows = db
    .prepare(`
      SELECT p.*, u.name as student_name, u.email as student_email, c.title as course_title
      FROM lms_payments p
      JOIN users u ON u.id = p.user_id
      LEFT JOIN lms_courses c ON c.id = p.course_id
      ORDER BY p.created_at DESC
    `)
    .all() as any[];

  const ledger: PaymentLedgerRow[] = [
    ...testRows.map((t): PaymentLedgerRow => ({
      id: t.id,
      transactionId: `TST-${String(t.id).slice(0, 8).toUpperCase()}`,
      studentName: t.user_name,
      studentEmail: t.user_email,
      transactionType: 'test_payment',
      itemTitle: t.product_name,
      orderId: t.order_id,
      paymentId: t.payment_id ?? null,
      amountInr: Number(t.amount_paise) / 100,
      currency: t.currency || 'INR',
      mode: 'Test',
      status: t.status,
      signatureVerified: Boolean(t.signature_verified),
      createdAt: t.created_at,
    })),
    ...freeRows.map((e): PaymentLedgerRow => ({
      id: e.id,
      transactionId: e.enrollment_ref || `ENR-${String(e.id).slice(0, 8).toUpperCase()}`,
      studentName: e.student_name,
      studentEmail: e.student_email,
      transactionType: 'free_enrollment',
      itemTitle: e.course_title,
      orderId: null,
      paymentId: null,
      amountInr: 0,
      currency: 'INR',
      mode: 'Free',
      status: 'free_enrolled',
      signatureVerified: null,
      createdAt: e.enrolled_at,
    })),
    ...legacyRows.map((p): PaymentLedgerRow => ({
      id: p.id,
      transactionId: p.receipt,
      studentName: p.student_name,
      studentEmail: p.student_email,
      transactionType: 'legacy_payment',
      itemTitle: p.course_title || FLAGSHIP_COURSE.title,
      orderId: p.order_id,
      paymentId: p.payment_id ?? null,
      amountInr: Math.round(Number(p.amount_paise || 0) / 100),
      currency: p.currency || 'INR',
      mode: 'Legacy',
      status: p.status,
      signatureVerified: null,
      createdAt: p.paid_at || p.created_at,
    })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return {
    summary: {
      totalTransactions: ledger.length,
      successfulTestTransactions: testRows.filter((t) => t.status === 'success').length,
      failedTransactions: testRows.filter((t) => t.status === 'failed').length,
      cancelledTransactions: testRows.filter((t) => t.status === 'cancelled').length,
      freeEnrollments: freeRows.length,
      // Verified Razorpay course payments (never count sandbox or ₹1 test transactions as live revenue!)
      totalLiveCollectionsInr: legacyRows
        .filter((p) => p.gateway === 'razorpay' && p.status === 'paid')
        .reduce((sum, p) => sum + Math.round(Number(p.amount_paise || 0) / 100), 0),
    },
    config: cfg,
    ledger,
    testTransactions: testRows.map(mapTestTx),
  };
}

// ---- Certificates & Public Verification ----
function mapCert(r: any): CertificateRecord {
  return {
    id: r.id,
    certId: r.cert_id,
    userId: r.user_id,
    courseId: r.course_id,
    studentName: r.student_name,
    studentEmail: r.student_email,
    courseTitle: r.course_title,
    issuedAt: r.issued_at,
    status: r.status,
    revokedReason: r.revoked_reason ?? null,
    overallScore: Number(r.overall_score || 0),
    verifyUrl: `/#verify-certificate?id=${encodeURIComponent(r.cert_id)}`,
  };
}

export function getUserCertificate(userId: string, courseId = FLAGSHIP_ID): CertificateRecord | null {
  const row = getDb()
    .prepare('SELECT * FROM lms_certificates WHERE user_id = ? AND course_id = ?')
    .get(userId, courseId) as any;
  return row ? mapCert(row) : null;
}

export function issueCertificateIfEligible(params: {
  userId: string;
  courseId?: string;
  forceByAdmin?: boolean;
  actorEmail?: string;
  actorRole?: string;
}): { ok: true; certificate: CertificateRecord } | { ok: false; error: string } {
  const courseId = params.courseId || FLAGSHIP_ID;
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(params.userId) as unknown as UserRow | undefined;
  const course = db.prepare('SELECT * FROM lms_courses WHERE id = ?').get(courseId) as any;
  if (!user || !course) return { ok: false, error: 'User or course not found.' };

  const existing = db
    .prepare('SELECT * FROM lms_certificates WHERE user_id = ? AND course_id = ?')
    .get(params.userId, courseId) as any;
  if (existing && existing.status === 'valid') return { ok: true, certificate: mapCert(existing) };

  const state = computeUserLmsState(params.userId);
  if (!params.forceByAdmin && !state.certificate.eligible) {
    return {
      ok: false,
      error: 'Certificate eligibility requirements are not yet complete (lessons, assignments, Mid-Term, Final Exam, Capstone approval, and >=70% overall score).',
    };
  }

  const certId = existing?.cert_id || `MVX-CERT-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const id = existing?.id || crypto.randomUUID();
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO lms_certificates (id, cert_id, user_id, course_id, student_name, course_title, issued_at, status, revoked_reason, overall_score)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'valid', NULL, ?)
    ON CONFLICT(user_id, course_id) DO UPDATE SET
      status = 'valid',
      revoked_reason = NULL,
      overall_score = excluded.overall_score,
      issued_at = excluded.issued_at
  `).run(id, certId, user.id, course.id, user.name, course.title, now, state.gradebook.overallWeighted);

  createNotification({
    userId: user.id,
    roleTarget: 'student',
    title: 'Certificate Issued',
    message: `Your verified certificate (${certId}) for ${course.title} is now available!`,
    type: 'certificate',
    link: '#dashboard/certificates',
  });

  if (params.actorEmail) {
    logAudit({
      actorEmail: params.actorEmail,
      actorRole: params.actorRole || 'admin',
      action: 'certificate.issue',
      targetType: 'certificate',
      targetId: certId,
      details: { userId: user.id, courseId: course.id },
    });
  }

  return { ok: true, certificate: mapCert(db.prepare('SELECT * FROM lms_certificates WHERE id = ?').get(id)) };
}

export function verifyCertificatePublic(certId: string): {
  found: boolean;
  status: 'valid' | 'revoked' | 'not_found';
  certificate?: {
    certId: string;
    studentName: string;
    courseTitle: string;
    issuedAt: string;
    overallScore: number;
    revokedReason: string | null;
    issuer: string;
  };
} {
  const clean = certId.trim().toUpperCase();
  if (!clean) return { found: false, status: 'not_found' };
  const row = getDb().prepare('SELECT * FROM lms_certificates WHERE UPPER(cert_id) = ?').get(clean) as any;
  if (!row) return { found: false, status: 'not_found' };
  return {
    found: true,
    status: row.status === 'revoked' ? 'revoked' : 'valid',
    certificate: {
      certId: row.cert_id,
      studentName: row.student_name,
      courseTitle: row.course_title,
      issuedAt: row.issued_at,
      overallScore: Number(row.overall_score || 0),
      revokedReason: row.revoked_reason ?? null,
      issuer: 'MaVionix India Private Limited',
    },
  };
}

export function revokeCertificate(certId: string, reason: string): CertificateRecord | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM lms_certificates WHERE cert_id = ?').get(certId) as any;
  if (!row) return null;
  db.prepare("UPDATE lms_certificates SET status = 'revoked', revoked_reason = ? WHERE cert_id = ?").run(
    reason.trim().slice(0, 300) || 'Revoked by administrator',
    certId
  );
  return mapCert(db.prepare('SELECT * FROM lms_certificates WHERE cert_id = ?').get(certId));
}

// ---- Instructor Assignments ----
export function getInstructorAssignedCourseIds(instructorId: string): string[] {
  const rows = getDb()
    .prepare('SELECT course_id FROM lms_instructor_assignments WHERE instructor_id = ?')
    .all(instructorId) as Array<{ course_id: string }>;
  // If an instructor hasn't been explicitly assigned yet, fall back to none (strict RBAC) unless admin assigns!
  return rows.map((r) => r.course_id);
}

export function listInstructorAssignments(): InstructorAssignmentInfo[] {
  const rows = getDb()
    .prepare(`
      SELECT ia.*, u.name as instructor_name, u.email as instructor_email, c.title as course_title
      FROM lms_instructor_assignments ia
      JOIN users u ON u.id = ia.instructor_id
      JOIN lms_courses c ON c.id = ia.course_id
      ORDER BY ia.assigned_at DESC
    `)
    .all() as any[];
  return rows.map((r) => ({
    id: r.id,
    instructorId: r.instructor_id,
    instructorName: r.instructor_name,
    instructorEmail: r.instructor_email,
    courseId: r.course_id,
    courseTitle: r.course_title,
    assignedAt: r.assigned_at,
  }));
}

export function assignInstructorToCourse(instructorId: string, courseId: string) {
  getDb()
    .prepare(`
      INSERT OR IGNORE INTO lms_instructor_assignments (id, instructor_id, course_id, assigned_at)
      VALUES (?, ?, ?, ?)
    `)
    .run(crypto.randomUUID(), instructorId, courseId, new Date().toISOString());
}

export function removeInstructorAssignment(instructorId: string, courseId: string) {
  getDb()
    .prepare('DELETE FROM lms_instructor_assignments WHERE instructor_id = ? AND course_id = ?')
    .run(instructorId, courseId);
}

// ---- Admin Overview ----
export function getAdminOverview(): AdminOverviewPayload {
  const db = getDb();
  const users = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all() as unknown as UserRow[];
  const courses = listCourses({ userId: null, includeUnpublished: true });

  const students: InstructorLearnerRow[] = users.map((u) => {
    const pub = toPublicUser(u);
    const state = computeUserLmsState(u.id);
    const enroll = db
      .prepare(`
        SELECT e.*, p.receipt, p.status as payment_status, p.amount_paise
        FROM lms_enrollments e
        LEFT JOIN lms_payments p ON p.id = e.payment_id
        WHERE e.user_id = ? AND e.course_id = ?
      `)
      .get(u.id, FLAGSHIP_ID) as any;
    const mtScored = state.examAttempts.midterm.filter((a) => a.pct != null).map((a) => a.pct as number);
    const fnScored = state.examAttempts.final.filter((a) => a.pct != null).map((a) => a.pct as number);
    const submittedAssignments = Object.values(state.submissions).filter((s) =>
      ['submitted', 'under_review', 'resubmitted', 'evaluated', 'accepted'].includes(s.status as string)
    ).length;
    return {
      id: pub.id,
      name: pub.name,
      email: pub.email,
      role: pub.role,
      enrolled: Boolean(enroll && enroll.status === 'active' && !enroll.suspended),
      enrolledAt: enroll?.enrolled_at ?? null,
      enrollmentRef: enroll?.enrollment_ref ?? null,
      enrollmentType: enroll?.enrollment_type ?? null,
      suspended: Boolean(enroll?.suspended),
      paymentStatus: enroll?.payment_status ?? null,
      amountPaidInr: enroll?.amount_paise != null ? Math.round(Number(enroll.amount_paise) / 100) : null,
      receipt: enroll?.receipt ?? null,
      completedLessons: state.completedLessonIds.length,
      submittedAssignments,
      midtermBestPct: mtScored.length ? Math.max(...mtScored) : null,
      finalBestPct: fnScored.length ? Math.max(...fnScored) : null,
      capstoneStatus: state.submissions[12]?.status ?? 'not_started',
      overallWeighted: state.gradebook.overallWeighted,
    };
  });

  const assignmentsAwaitingReview = (
    db
      .prepare("SELECT COUNT(*) as c FROM lms_assignment_submissions WHERE status IN ('submitted', 'under_review')")
      .get() as { c: number }
  ).c;
  const examsCompleted = (
    db
      .prepare("SELECT COUNT(*) as c FROM lms_exam_attempts WHERE status IN ('submitted', 'evaluated')")
      .get() as { c: number }
  ).c;
  const certsRows = db
    .prepare(`
      SELECT cert.*, u.email as student_email
      FROM lms_certificates cert
      LEFT JOIN users u ON u.id = cert.user_id
      ORDER BY cert.issued_at DESC
    `)
    .all() as any[];
  const sandboxTestPayments = (
    db.prepare('SELECT COUNT(*) as c FROM lms_payment_test_transactions').get() as { c: number }
  ).c;
  const totalEnrollments = (
    db.prepare("SELECT COUNT(*) as c FROM lms_enrollments WHERE status = 'active'").get() as { c: number }
  ).c;

  const auditRows = db
    .prepare('SELECT * FROM lms_audit_logs ORDER BY created_at DESC LIMIT 100')
    .all() as any[];
  const auditLogs: AuditLogEntry[] = auditRows.map((r) => ({
    id: r.id,
    actorId: r.actor_id ?? null,
    actorEmail: r.actor_email,
    actorRole: r.actor_role,
    action: r.action,
    targetType: r.target_type,
    targetId: r.target_id ?? null,
    details: safeJson(r.details_json, {}),
    createdAt: r.created_at,
  }));

  const instructorAssignments = listInstructorAssignments();
  const instructors = users
    .map((u) => toPublicUser(u))
    .filter((u) => u.role === 'instructor' || u.role === 'admin')
    .map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      assignedCourses: instructorAssignments
        .filter((ia) => ia.instructorId === u.id)
        .map((ia) => ia.courseId),
      createdAt: u.createdAt,
    }));

  const settingRows = db.prepare('SELECT key, value FROM lms_settings').all() as Array<{ key: string; value: string }>;
  const settings: Record<string, string> = {};
  for (const s of settingRows) settings[s.key] = s.value;

  const liveCollectionsRow = db
    .prepare("SELECT COALESCE(SUM(amount_paise), 0) as s FROM lms_payments WHERE gateway = 'razorpay' AND status = 'paid'")
    .get() as { s: number };

  return {
    kpis: {
      totalStudents: students.filter((s) => s.role === 'student').length,
      activeLearners: students.filter((s) => s.enrolled && (s.completedLessons > 0 || s.submittedAssignments > 0)).length,
      totalCourses: courses.length,
      publishedCourses: courses.filter((c) => c.status === 'published').length,
      totalEnrollments,
      assignmentsAwaitingReview: Number(assignmentsAwaitingReview),
      examsCompleted: Number(examsCompleted),
      certificatesIssued: certsRows.filter((c) => c.status === 'valid').length,
      liveCollectionsInr: Math.round(Number(liveCollectionsRow?.s || 0) / 100),
      sandboxTestPayments: Number(sandboxTestPayments),
    },
    courses,
    students,
    instructors,
    instructorAssignments,
    certificates: certsRows.map(mapCert),
    auditLogs,
    settings,
    config: getPlatformConfig(),
  };
}

export function createOrUpdateCourse(params: {
  id?: string;
  title: string;
  category: string;
  status: CourseStatus;
  description: string;
  coverImage?: string;
  duration: string;
  weeklyCommitment?: string;
  totalHours: string;
  level: string;
  format?: string;
  instructorName?: string;
  instructorBio?: string;
  outcomes?: string[];
  requirements?: string[];
  priceInr?: number;
  mrpInr?: number;
  modulesCount?: number;
  lessonsCount?: number;
  projectsCount?: number;
}): LmsCourseSummary {
  const db = getDb();
  const cfg = getPlatformConfig();
  const id =
    params.id?.trim() ||
    params.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) +
      '-' +
      crypto.randomBytes(2).toString('hex');
  const now = new Date().toISOString();
  const existing = db.prepare('SELECT * FROM lms_courses WHERE id = ?').get(id) as any;
  const price =
    cfg.coursePricingMode === 'free'
      ? 0
      : Math.max(0, Number(params.priceInr ?? cfg.defaultCoursePrice ?? 9999));
  const mrp =
    price === 0
      ? 0
      : Math.max(price, Number(params.mrpInr ?? cfg.defaultCourseMrp ?? Math.max(price, 14999)));
  const active = params.status === 'archived' ? 0 : 1;

  if (existing) {
    db.prepare(`
      UPDATE lms_courses
      SET title = ?, category = ?, status = ?, description = ?, cover_image = ?,
          duration = ?, weekly_commitment = ?, total_hours = ?, level = ?, format = ?,
          instructor_name = ?, instructor_bio = ?, outcomes_json = ?, requirements_json = ?,
          price_inr = ?, mrp_inr = ?, is_free = ?, active = ?, updated_at = ?
      WHERE id = ?
    `).run(
      params.title,
      params.category,
      params.status,
      params.description,
      params.coverImage || existing.cover_image,
      params.duration,
      params.weeklyCommitment || existing.weekly_commitment,
      params.totalHours,
      params.level,
      params.format || existing.format,
      params.instructorName || existing.instructor_name,
      params.instructorBio || existing.instructor_bio,
      params.outcomes ? JSON.stringify(params.outcomes) : existing.outcomes_json,
      params.requirements ? JSON.stringify(params.requirements) : existing.requirements_json,
      price,
      mrp,
      price === 0 ? 1 : 0,
      active,
      now,
      id
    );
  } else {
    db.prepare(`
      INSERT INTO lms_courses (
        id, title, provider, category, status, description, cover_image, duration,
        weekly_commitment, total_hours, level, format, instructor_name, instructor_bio,
        outcomes_json, requirements_json, modules_count, lessons_count, projects_count,
        price_inr, mrp_inr, is_free, currency, rating, active, created_at, updated_at
      ) VALUES (?, ?, 'MaVionix India Private Limited', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INR', 4.8, ?, ?, ?)
    `).run(
      id,
      params.title,
      params.category,
      params.status,
      params.description,
      params.coverImage || FLAGSHIP_COURSE.coverImage,
      params.duration,
      params.weeklyCommitment || '6–8 hours / week',
      params.totalHours,
      params.level,
      params.format || 'Instructor-guided / Self-paced',
      params.instructorName || 'MaVionix Engineering Team',
      params.instructorBio || 'Applied AI and software engineers at MaVionix India Private Limited.',
      JSON.stringify(params.outcomes || []),
      JSON.stringify(params.requirements || []),
      Number(params.modulesCount || 0),
      Number(params.lessonsCount || 0),
      Number(params.projectsCount || 0),
      price,
      mrp,
      price === 0 ? 1 : 0,
      active,
      now,
      now
    );
  }
  return mapCourseSummary(db.prepare('SELECT * FROM lms_courses WHERE id = ?').get(id), null);
}

export function addCourseModule(courseId: string, title: string): CourseModuleRow {
  const db = getDb();
  const cnt = (
    db.prepare('SELECT COUNT(*) as c FROM lms_course_modules WHERE course_id = ?').get(courseId) as { c: number }
  ).c;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO lms_course_modules (id, course_id, title, order_index, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, courseId, title.trim(), cnt, now);
  db.prepare('UPDATE lms_courses SET modules_count = ?, updated_at = ? WHERE id = ?').run(cnt + 1, now, courseId);
  return { id, courseId, title: title.trim(), orderIndex: cnt, lessons: [] };
}

export function addCourseLesson(params: {
  moduleId: string;
  courseId: string;
  title: string;
  duration?: string;
  summary?: string;
  videoUrl?: string | null;
  resourceUrl?: string | null;
  codeSnippet?: string | null;
}): CourseLessonRow {
  const db = getDb();
  const cnt = (
    db.prepare('SELECT COUNT(*) as c FROM lms_course_lessons WHERE module_id = ?').get(params.moduleId) as { c: number }
  ).c;
  const totalLessons = (
    db.prepare('SELECT COUNT(*) as c FROM lms_course_lessons WHERE course_id = ?').get(params.courseId) as { c: number }
  ).c;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO lms_course_lessons (id, module_id, course_id, title, duration, summary, video_url, resource_url, code_snippet, order_index, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    params.moduleId,
    params.courseId,
    params.title.trim(),
    params.duration || '25 min',
    params.summary || '',
    params.videoUrl ?? null,
    params.resourceUrl ?? null,
    params.codeSnippet ?? null,
    cnt,
    now
  );
  db.prepare('UPDATE lms_courses SET lessons_count = ?, updated_at = ? WHERE id = ?').run(totalLessons + 1, now, params.courseId);
  return {
    id,
    moduleId: params.moduleId,
    courseId: params.courseId,
    title: params.title.trim(),
    duration: params.duration || '25 min',
    summary: params.summary || '',
    videoUrl: params.videoUrl ?? null,
    resourceUrl: params.resourceUrl ?? null,
    codeSnippet: params.codeSnippet ?? null,
    orderIndex: cnt,
  };
}

export function setEnrollmentSuspended(userId: string, courseId: string, suspended: boolean) {
  getDb()
    .prepare('UPDATE lms_enrollments SET suspended = ? WHERE user_id = ? AND course_id = ?')
    .run(suspended ? 1 : 0, userId, courseId);
}

export function updatePlatformSetting(key: string, value: string) {
  // Deployment-level security lock: never allow UI to enable live payments or paid mode when env blocks it
  if ((key === 'payment_mode' && value === 'live') || (key === 'live_payments_enabled' && value === 'true')) {
    if (!getPlatformConfig().livePaymentsEnabled) {
      throw new Error('Live payments are locked at deployment level (LIVE_PAYMENTS_ENABLED=false).');
    }
  }
  getDb()
    .prepare(`
      INSERT INTO lms_settings (key, value, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
    `)
    .run(key, value, new Date().toISOString());
}

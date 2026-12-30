import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { getDb, getUserProgress, saveCourseProgress, toPublicUser, type UserRow } from './server-db';
import { FLAGSHIP_COURSE, WEEKS_DATA, getAllCourseLessons } from './src/data/aiCourses';
import { getCourseSchedule } from './src/utils/lmsSchedule';
import { DEFAULT_RUBRIC, WEEKLY_QUIZZES, findServerExamQuestion } from './server-lms-data';
import { getRazorpayConfig } from './server-razorpay';
import type {
  AssignmentConfig,
  AssignmentStatus,
  CertificateEligibility,
  EnrollmentRosterEntry,
  ExamAttemptSummary,
  ExamConfig,
  ExamQuestionClient,
  GradeBreakdown,
  InstructorExamAttemptRow,
  InstructorLearnerRow,
  InstructorSubmissionRow,
  LmsCourseSummary,
  LmsStatePayload,
  PaymentRecord,
  QuizAttemptSummary,
  RubricCriterion,
  SubmissionRecord,
} from './src/components/lms/LmsTypes';

export const SUBMISSIONS_DIR = path.resolve(process.cwd(), 'data', 'submissions');
const COURSE_ID = FLAGSHIP_COURSE.id;
const MILESTONE_WEEKS = [3, 5, 6, 8, 9, 12];

export function initLmsSchema() {
  if (!fs.existsSync(SUBMISSIONS_DIR)) {
    fs.mkdirSync(SUBMISSIONS_DIR, { recursive: true });
  }
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS lms_assignment_configs (
      week INTEGER PRIMARY KEY,
      deadline TEXT,
      custom_instructions TEXT,
      rubric_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lms_assignment_submissions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      week INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'not_started' CHECK (
        status IN ('not_started', 'in_progress', 'submitted', 'under_review', 'revision_required', 'evaluated', 'accepted')
      ),
      notes TEXT NOT NULL DEFAULT '',
      github_url TEXT NOT NULL DEFAULT '',
      demo_url TEXT NOT NULL DEFAULT '',
      file_name TEXT,
      file_path TEXT,
      file_size INTEGER,
      file_mime TEXT,
      marks REAL,
      max_marks REAL NOT NULL DEFAULT 100,
      rubric_scores_json TEXT,
      feedback TEXT,
      submitted_at TEXT,
      evaluated_at TEXT,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, week),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lms_quiz_attempts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      week INTEGER NOT NULL,
      answers_json TEXT NOT NULL,
      score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      pct REAL NOT NULL,
      submitted_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lms_exam_configs (
      exam_type TEXT PRIMARY KEY CHECK (exam_type IN ('midterm', 'final')),
      title TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 120,
      passing_score REAL NOT NULL DEFAULT 70,
      max_attempts INTEGER NOT NULL DEFAULT 3,
      total_marks REAL NOT NULL DEFAULT 100,
      objective_marks REAL NOT NULL,
      subjective_marks REAL NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lms_exam_attempts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      exam_type TEXT NOT NULL CHECK (exam_type IN ('midterm', 'final')),
      attempt_number INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('in_progress', 'submitted', 'evaluated')),
      question_ids_json TEXT NOT NULL,
      answers_json TEXT NOT NULL DEFAULT '{}',
      started_at TEXT NOT NULL,
      deadline_at TEXT NOT NULL,
      submitted_at TEXT,
      objective_score REAL NOT NULL DEFAULT 0,
      objective_max REAL NOT NULL,
      subjective_score REAL,
      subjective_max REAL NOT NULL,
      total_score REAL,
      total_max REAL NOT NULL DEFAULT 100,
      pct REAL,
      passed INTEGER,
      feedback TEXT,
      weak_topics_json TEXT NOT NULL DEFAULT '[]',
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_lms_sub_user ON lms_assignment_submissions(user_id);
    CREATE INDEX IF NOT EXISTS idx_lms_sub_week ON lms_assignment_submissions(week);
    CREATE INDEX IF NOT EXISTS idx_lms_quiz_user_week ON lms_quiz_attempts(user_id, week);
    CREATE INDEX IF NOT EXISTS idx_lms_exam_user ON lms_exam_attempts(user_id, exam_type);

    CREATE TABLE IF NOT EXISTS lms_courses (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      provider TEXT NOT NULL,
      description TEXT NOT NULL,
      cover_image TEXT NOT NULL,
      duration TEXT NOT NULL,
      weekly_commitment TEXT NOT NULL,
      total_hours TEXT NOT NULL,
      level TEXT NOT NULL,
      format TEXT NOT NULL,
      modules_count INTEGER NOT NULL,
      lessons_count INTEGER NOT NULL,
      projects_count INTEGER NOT NULL,
      price_inr INTEGER NOT NULL,
      mrp_inr INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      rating REAL NOT NULL DEFAULT 4.8,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lms_payments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      gateway TEXT NOT NULL CHECK (gateway IN ('razorpay', 'sandbox')),
      order_id TEXT NOT NULL UNIQUE,
      payment_id TEXT,
      receipt TEXT NOT NULL UNIQUE,
      amount_paise INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      method TEXT,
      status TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'paid', 'failed')),
      billing_name TEXT NOT NULL,
      billing_email TEXT NOT NULL,
      billing_phone TEXT,
      created_at TEXT NOT NULL,
      paid_at TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES lms_courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lms_enrollments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      payment_id TEXT,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'refunded')),
      enrolled_at TEXT NOT NULL,
      UNIQUE(user_id, course_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES lms_courses(id) ON DELETE CASCADE,
      FOREIGN KEY (payment_id) REFERENCES lms_payments(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_lms_enroll_course ON lms_enrollments(course_id);
    CREATE INDEX IF NOT EXISTS idx_lms_enroll_user ON lms_enrollments(user_id);
    CREATE INDEX IF NOT EXISTS idx_lms_pay_user ON lms_payments(user_id);
    CREATE INDEX IF NOT EXISTS idx_lms_pay_course ON lms_payments(course_id);
  `);

  const now = new Date().toISOString();
  const totalLessons = getAllCourseLessons(FLAGSHIP_COURSE).length;
  const defaultPrice = Math.max(0, Number(process.env.DEFAULT_COURSE_PRICE ?? 9999));
  const defaultMrp = Math.max(defaultPrice, Number(process.env.DEFAULT_COURSE_MRP ?? 14999));
  db.prepare(`
    INSERT INTO lms_courses (
      id, title, provider, description, cover_image, duration, weekly_commitment, total_hours,
      level, format, modules_count, lessons_count, projects_count, price_inr, mrp_inr,
      currency, rating, active, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INR', ?, 1, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      provider = excluded.provider,
      description = excluded.description,
      cover_image = excluded.cover_image,
      duration = excluded.duration,
      weekly_commitment = excluded.weekly_commitment,
      total_hours = excluded.total_hours,
      level = excluded.level,
      format = excluded.format,
      modules_count = excluded.modules_count,
      lessons_count = excluded.lessons_count,
      projects_count = excluded.projects_count
  `).run(
    FLAGSHIP_COURSE.id,
    FLAGSHIP_COURSE.title,
    FLAGSHIP_COURSE.provider,
    FLAGSHIP_COURSE.description,
    FLAGSHIP_COURSE.coverImage,
    FLAGSHIP_COURSE.duration,
    FLAGSHIP_COURSE.weeklyCommitment,
    FLAGSHIP_COURSE.totalHours,
    FLAGSHIP_COURSE.level,
    FLAGSHIP_COURSE.format,
    FLAGSHIP_COURSE.totalModules,
    totalLessons,
    FLAGSHIP_COURSE.milestones.length,
    defaultPrice,
    defaultMrp,
    FLAGSHIP_COURSE.rating,
    now
  );
  const upsertExam = db.prepare(`
    INSERT OR IGNORE INTO lms_exam_configs (
      exam_type, title, duration_minutes, passing_score, max_attempts, total_marks, objective_marks, subjective_marks, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  upsertExam.run(
    'midterm',
    'Mid-Term Examination – AI Application Development Fundamentals',
    120,
    70,
    3,
    100,
    20,
    80,
    now
  );
  upsertExam.run(
    'final',
    'Final Examination – AI-Powered Application Development',
    120,
    70,
    3,
    100,
    90,
    10,
    now
  );

  const upsertCfg = db.prepare(`
    INSERT OR IGNORE INTO lms_assignment_configs (week, deadline, custom_instructions, rubric_json, updated_at)
    VALUES (?, NULL, NULL, ?, ?)
  `);
  for (const w of WEEKS_DATA) {
    upsertCfg.run(w.week, JSON.stringify(DEFAULT_RUBRIC), now);
  }
}

function safeJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapSubmission(r: any): SubmissionRecord {
  return {
    id: r.id,
    userId: r.user_id,
    week: Number(r.week),
    status: r.status as AssignmentStatus,
    notes: r.notes || '',
    githubUrl: r.github_url || '',
    demoUrl: r.demo_url || '',
    fileName: r.file_name ?? null,
    fileSize: r.file_size != null ? Number(r.file_size) : null,
    fileUrl: r.file_path ? `/api/lms/submissions/${r.id}/file` : null,
    marks: r.marks != null ? Number(r.marks) : null,
    maxMarks: Number(r.max_marks || 100),
    rubricScores: r.rubric_scores_json ? safeJson(r.rubric_scores_json, null) : null,
    feedback: r.feedback ?? null,
    submittedAt: r.submitted_at ?? null,
    evaluatedAt: r.evaluated_at ?? null,
    updatedAt: r.updated_at,
  };
}

export function getAssignmentConfigs(): Record<number, AssignmentConfig> {
  const rows = getDb().prepare('SELECT * FROM lms_assignment_configs ORDER BY week ASC').all() as any[];
  const out: Record<number, AssignmentConfig> = {};
  for (const r of rows) {
    out[Number(r.week)] = {
      week: Number(r.week),
      deadline: r.deadline ?? null,
      customInstructions: r.custom_instructions ?? null,
      rubricCriteria: safeJson<RubricCriterion[]>(r.rubric_json, DEFAULT_RUBRIC),
    };
  }
  return out;
}

export function updateAssignmentConfig(
  week: number,
  params: { deadline?: string | null; customInstructions?: string | null; rubricCriteria?: RubricCriterion[] }
) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM lms_assignment_configs WHERE week = ?').get(week) as any;
  const deadline = params.deadline !== undefined ? params.deadline : existing?.deadline ?? null;
  const customInstructions =
    params.customInstructions !== undefined ? params.customInstructions : existing?.custom_instructions ?? null;
  const rubricJson = params.rubricCriteria
    ? JSON.stringify(params.rubricCriteria)
    : existing?.rubric_json || JSON.stringify(DEFAULT_RUBRIC);
  db.prepare(`
    INSERT INTO lms_assignment_configs (week, deadline, custom_instructions, rubric_json, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(week) DO UPDATE SET
      deadline = excluded.deadline,
      custom_instructions = excluded.custom_instructions,
      rubric_json = excluded.rubric_json,
      updated_at = excluded.updated_at
  `).run(week, deadline, customInstructions, rubricJson, new Date().toISOString());
}

export function getExamConfigs(): Record<'midterm' | 'final', ExamConfig> {
  const rows = getDb().prepare('SELECT * FROM lms_exam_configs').all() as any[];
  const out: Record<'midterm' | 'final', ExamConfig> = {} as any;
  for (const r of rows) {
    out[r.exam_type as 'midterm' | 'final'] = {
      examType: r.exam_type,
      title: r.title,
      durationMinutes: Number(r.duration_minutes),
      passingScore: Number(r.passing_score),
      maxAttempts: Number(r.max_attempts),
      totalMarks: Number(r.total_marks),
      objectiveMarks: Number(r.objective_marks),
      subjectiveMarks: Number(r.subjective_marks),
    };
  }
  return out;
}

export function updateExamConfig(
  examType: 'midterm' | 'final',
  params: { durationMinutes?: number; passingScore?: number; maxAttempts?: number }
) {
  const existing = getExamConfigs()[examType];
  getDb()
    .prepare(`
      UPDATE lms_exam_configs
      SET duration_minutes = ?, passing_score = ?, max_attempts = ?, updated_at = ?
      WHERE exam_type = ?
    `)
    .run(
      params.durationMinutes ?? existing.durationMinutes,
      params.passingScore ?? existing.passingScore,
      params.maxAttempts ?? existing.maxAttempts,
      new Date().toISOString(),
      examType
    );
}

function mapExamAttempt(r: any, includeQuestions = false): ExamAttemptSummary {
  const qIds = safeJson<string[]>(r.question_ids_json, []);
  const questions: ExamQuestionClient[] | undefined = includeQuestions
    ? qIds
        .map((id) => findServerExamQuestion(r.exam_type, id))
        .filter((q): q is NonNullable<typeof q> => Boolean(q))
        .map((q) => ({
          id: q.id,
          kind: q.kind,
          section: q.section,
          marks: q.marks,
          prompt: q.prompt,
          ...(q.codeSnippet ? { codeSnippet: q.codeSnippet } : {}),
          ...(q.options ? { options: q.options } : {}),
          topic: q.topic,
        }))
    : undefined;

  return {
    id: r.id,
    examType: r.exam_type,
    attemptNumber: Number(r.attempt_number),
    status: r.status,
    startedAt: r.started_at,
    deadlineAt: r.deadline_at,
    submittedAt: r.submitted_at ?? null,
    objectiveScore: Number(r.objective_score || 0),
    objectiveMax: Number(r.objective_max || 0),
    subjectiveScore: r.subjective_score != null ? Number(r.subjective_score) : null,
    subjectiveMax: Number(r.subjective_max || 0),
    totalScore: r.total_score != null ? Number(r.total_score) : null,
    totalMax: Number(r.total_max || 100),
    pct: r.pct != null ? Number(r.pct) : null,
    passed: r.passed != null ? Boolean(r.passed) : null,
    feedback: r.feedback ?? null,
    weakTopics: safeJson<string[]>(r.weak_topics_json, []),
    ...(includeQuestions ? { questions, answers: safeJson(r.answers_json, {}) } : {}),
  };
}

export function getUserSubmissionsMap(userId: string): Record<number, SubmissionRecord> {
  const rows = getDb()
    .prepare('SELECT * FROM lms_assignment_submissions WHERE user_id = ?')
    .all(userId) as any[];
  const out: Record<number, SubmissionRecord> = {};
  for (const r of rows) out[Number(r.week)] = mapSubmission(r);
  return out;
}

export function getUserQuizSummaries(userId: string): Record<number, QuizAttemptSummary> {
  const rows = getDb()
    .prepare('SELECT * FROM lms_quiz_attempts WHERE user_id = ? ORDER BY submitted_at ASC')
    .all(userId) as any[];
  const out: Record<number, QuizAttemptSummary> = {};
  for (const r of rows) {
    const w = Number(r.week);
    const pct = Number(r.pct);
    const prev = out[w];
    out[w] = {
      week: w,
      bestScorePct: prev ? Math.max(prev.bestScorePct, pct) : pct,
      attemptsCount: prev ? prev.attemptsCount + 1 : 1,
      lastScorePct: pct,
      lastSubmittedAt: r.submitted_at,
    };
  }
  return out;
}

export function getUserExamAttempts(userId: string, examType: 'midterm' | 'final'): ExamAttemptSummary[] {
  const rows = getDb()
    .prepare('SELECT * FROM lms_exam_attempts WHERE user_id = ? AND exam_type = ? ORDER BY attempt_number DESC')
    .all(userId, examType) as any[];
  return rows.map((r) => mapExamAttempt(r, r.status === 'in_progress'));
}

const AUTO_ZERO_FEEDBACK = 'Submission deadline passed (Sunday 11:59 PM IST). Automatically marked 0.';

export function getEffectiveAssignmentDeadline(userId: string, week: number, nowMs = Date.now()): Date | null {
  const configs = getAssignmentConfigs();
  const custom = configs[week]?.deadline;
  if (custom) {
    const parsed = new Date(custom);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  const enrollment = getUserEnrollment(userId, COURSE_ID);
  if (!enrollment || enrollment.status !== 'active' || enrollment.suspended) return null;
  const schedule = getCourseSchedule(enrollment.enrolled_at, nowMs, 12);
  const slot = schedule.weeks.find((w) => w.week === week);
  return slot?.deadlineAt ?? null;
}

export function autoMarkMissedAssignments(userId: string, nowMs = Date.now()): number {
  const enrollment = getUserEnrollment(userId, COURSE_ID);
  if (!enrollment || enrollment.status !== 'active' || enrollment.suspended) return 0;

  const db = getDb();
  const configs = getAssignmentConfigs();
  const schedule = getCourseSchedule(enrollment.enrolled_at, nowMs, 12);
  const nowIso = new Date(nowMs).toISOString();
  let updated = 0;

  for (const slot of schedule.weeks) {
    const custom = configs[slot.week]?.deadline;
    const deadline = custom && !Number.isNaN(new Date(custom).getTime())
      ? new Date(custom)
      : slot.deadlineAt;
    if (nowMs <= deadline.getTime()) continue;

    const existing = db
      .prepare('SELECT id, status FROM lms_assignment_submissions WHERE user_id = ? AND week = ?')
      .get(userId, slot.week) as { id: string; status: AssignmentStatus } | undefined;

    if (!existing) {
      db.prepare(`
        INSERT INTO lms_assignment_submissions (
          id, user_id, week, status, notes, github_url, demo_url,
          marks, max_marks, rubric_scores_json, feedback, submitted_at, evaluated_at, updated_at
        ) VALUES (?, ?, ?, 'evaluated', '', '', '', 0, 100, NULL, ?, NULL, ?, ?)
      `).run(crypto.randomUUID(), userId, slot.week, AUTO_ZERO_FEEDBACK, nowIso, nowIso);
      updated += 1;
    } else if (existing.status === 'not_started' || existing.status === 'in_progress') {
      db.prepare(`
        UPDATE lms_assignment_submissions
        SET status = 'evaluated',
            marks = 0,
            max_marks = 100,
            feedback = ?,
            evaluated_at = ?,
            updated_at = ?
        WHERE id = ?
      `).run(AUTO_ZERO_FEEDBACK, nowIso, nowIso, existing.id);
      updated += 1;
    }
  }
  return updated;
}

export function computeUserLmsState(userId: string): LmsStatePayload {
  autoMarkMissedAssignments(userId);
  const progMap = getUserProgress(userId);
  const completedLessonIds = (progMap[COURSE_ID]?.completedLessons || []).filter((id) =>
    getAllCourseLessons(FLAGSHIP_COURSE).some((l) => l.id === id)
  );
  const completedSet = new Set(completedLessonIds);

  const submissions = getUserSubmissionsMap(userId);
  const assignmentConfigs = getAssignmentConfigs();
  const quizSummaries = getUserQuizSummaries(userId);
  const examConfigs = getExamConfigs();
  const midtermAttempts = getUserExamAttempts(userId, 'midterm');
  const finalAttempts = getUserExamAttempts(userId, 'final');

  const isSubmittedLike = (status?: AssignmentStatus) =>
    status === 'submitted' ||
    status === 'under_review' ||
    status === 'evaluated' ||
    status === 'accepted';

  const bestExamPct = (attempts: ExamAttemptSummary[]): number | null => {
    const scored = attempts.filter((a) => a.pct != null).map((a) => a.pct as number);
    return scored.length ? Math.max(...scored) : null;
  };

  const midtermBest = bestExamPct(midtermAttempts);
  const finalBest = bestExamPct(finalAttempts);
  const midtermPassed = Boolean(midtermAttempts.some((a) => a.passed === true));
  const finalPassed = Boolean(finalAttempts.some((a) => a.passed === true));

  // Sequential week unlock gating (mandatory Mid-Term passed before Week 5!)
  const unlockedWeeks: number[] = [1];
  let midtermUnlocked = false;

  for (let w = 1; w <= 12; w++) {
    const weekDef = WEEKS_DATA[w - 1];
    const allWeekLessonsDone = weekDef.lessons.every((l) => completedSet.has(l.id));
    const weekSubDone = isSubmittedLike(submissions[w]?.status);
    const weekDone = allWeekLessonsDone && weekSubDone;

    if (w === 4 && weekDone) {
      midtermUnlocked = true;
    }

    if (w < 12 && weekDone) {
      if (w === 4) {
        if (midtermPassed) unlockedWeeks.push(5);
      } else {
        if (unlockedWeeks.includes(w)) unlockedWeeks.push(w + 1);
      }
    }
  }

  // Also unlock Week 5 immediately if midtermPassed somehow holds
  if (midtermPassed && !unlockedWeeks.includes(5)) {
    unlockedWeeks.push(5);
  }
  const uniqueUnlocked = Array.from(new Set(unlockedWeeks)).sort((a, b) => a - b);
  const currentWeek = uniqueUnlocked[uniqueUnlocked.length - 1] || 1;

  // Final exam unlocks once Week 12 lessons completed & capstone submitted
  const w12Def = WEEKS_DATA[11];
  const w12LessonsDone = w12Def.lessons.every((l) => completedSet.has(l.id));
  const finalUnlocked = w12LessonsDone && isSubmittedLike(submissions[12]?.status);

  // Weighted Gradebook (Part 5 exact weights: 20 + 5 + 15 + 10 + 20 + 30 = 100%)
  const assignmentPctArr = WEEKS_DATA.map((w) => {
    const s = submissions[w.week];
    if (s?.marks != null && s.maxMarks > 0) return Math.min(100, (s.marks / s.maxMarks) * 100);
    return 0;
  });
  const assignmentsPct = assignmentPctArr.reduce((a, b) => a + b, 0) / 12;

  const quizPctArr = WEEKS_DATA.map((w) => quizSummaries[w.week]?.bestScorePct ?? 0);
  const quizzesPct = quizPctArr.reduce((a, b) => a + b, 0) / 12;

  const milestonePctArr = MILESTONE_WEEKS.map((w) => {
    const s = submissions[w];
    if (s?.marks != null && s.maxMarks > 0) return Math.min(100, (s.marks / s.maxMarks) * 100);
    return 0;
  });
  const milestonesPct = milestonePctArr.reduce((a, b) => a + b, 0) / MILESTONE_WEEKS.length;

  const midtermPct = midtermBest ?? 0;
  const finalPct = finalBest ?? 0;
  const capstoneSub = submissions[12];
  const capstonePct =
    capstoneSub?.marks != null && capstoneSub.maxMarks > 0
      ? Math.min(100, (capstoneSub.marks / capstoneSub.maxMarks) * 100)
      : 0;

  const assignmentsWeighted = round1(assignmentsPct * 0.2);
  const quizzesWeighted = round1(quizzesPct * 0.05);
  const midtermWeighted = round1(midtermPct * 0.15);
  const milestonesWeighted = round1(milestonesPct * 0.1);
  const finalWeighted = round1(finalPct * 0.2);
  const capstoneWeighted = round1(capstonePct * 0.3);
  const overallWeighted = round1(
    assignmentsWeighted +
      quizzesWeighted +
      midtermWeighted +
      milestonesWeighted +
      finalWeighted +
      capstoneWeighted
  );
  const passingThreshold = FLAGSHIP_COURSE.passingScore;
  const passedOverall = overallWeighted >= passingThreshold;

  const allLessons = getAllCourseLessons(FLAGSHIP_COURSE);
  const allLessonsDone = allLessons.every((l) => completedSet.has(l.id));
  const allAssignmentsSubmitted = WEEKS_DATA.every((w) => isSubmittedLike(submissions[w.week]?.status));
  const capstoneApproved = capstoneSub?.status === 'accepted';

  const gradebook: GradeBreakdown = {
    assignmentsPct: round1(assignmentsPct),
    assignmentsWeighted,
    quizzesPct: round1(quizzesPct),
    quizzesWeighted,
    midtermPct: round1(midtermPct),
    midtermWeighted,
    milestonesPct: round1(milestonesPct),
    milestonesWeighted,
    finalPct: round1(finalPct),
    finalWeighted,
    capstonePct: round1(capstonePct),
    capstoneWeighted,
    overallWeighted,
    passingThreshold,
    passedOverall,
  };

  const certificate: CertificateEligibility = {
    allLessonsDone,
    allAssignmentsSubmitted,
    midtermPassed,
    finalPassed,
    capstoneApproved,
    overallPassed: passedOverall,
    eligible:
      allLessonsDone &&
      allAssignmentsSubmitted &&
      midtermPassed &&
      finalPassed &&
      capstoneApproved &&
      passedOverall,
  };

  // Strip correct answers before sending quizzes to client
  const quizzes: LmsStatePayload['quizzes'] = {};
  for (const w of WEEKS_DATA) {
    quizzes[w.week] = (WEEKLY_QUIZZES[w.week] || []).map((q) => ({
      id: q.id,
      prompt: q.prompt,
      options: q.options,
      topic: q.topic,
    }));
  }

  const enrollment = getUserEnrollment(userId, COURSE_ID);
  const enrolledCount = getCourseEnrolledCount(COURSE_ID);
  const certRow = getDb()
    .prepare('SELECT * FROM lms_certificates WHERE user_id = ? AND course_id = ?')
    .get(userId, COURSE_ID) as any;

  return {
    isEnrolled: Boolean(enrollment && enrollment.status === 'active' && !enrollment.suspended),
    enrollment: enrollment
      ? {
          id: enrollment.id,
          courseId: enrollment.course_id,
          enrollmentRef: enrollment.enrollment_ref ?? null,
          enrollmentType: enrollment.enrollment_type ?? (enrollment.payment_id ? 'legacy' : 'free'),
          enrolledAt: enrollment.enrolled_at,
          status: enrollment.status,
          receipt: enrollment.receipt ?? null,
          lastLessonId: enrollment.last_lesson_id ?? null,
        }
      : null,
    enrolledCount,
    completedLessonIds,
    unlockedWeeks: uniqueUnlocked,
    currentWeek,
    midtermUnlocked,
    midtermPassed,
    finalUnlocked,
    finalPassed,
    submissions,
    assignmentConfigs,
    quizzes,
    quizSummaries,
    examConfigs,
    examAttempts: {
      midterm: midtermAttempts,
      final: finalAttempts,
    },
    gradebook,
    certificate,
    issuedCertificate: certRow
      ? {
          id: certRow.id,
          certId: certRow.cert_id,
          userId: certRow.user_id,
          courseId: certRow.course_id,
          studentName: certRow.student_name,
          courseTitle: certRow.course_title,
          issuedAt: certRow.issued_at,
          status: certRow.status,
          revokedReason: certRow.revoked_reason ?? null,
          overallScore: Number(certRow.overall_score || 0),
          verifyUrl: `/#verify-certificate?id=${encodeURIComponent(certRow.cert_id)}`,
        }
      : null,
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function upsertSubmission(params: {
  userId: string;
  week: number;
  status: AssignmentStatus;
  notes: string;
  githubUrl: string;
  demoUrl: string;
  file?: { fileName: string; filePath: string; fileSize: number; fileMime: string } | null;
}): SubmissionRecord {
  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM lms_assignment_submissions WHERE user_id = ? AND week = ?')
    .get(params.userId, params.week) as any;
  const now = new Date().toISOString();
  const submittedAt =
    params.status === 'submitted' ? now : existing?.submitted_at ?? null;
  const id = existing?.id || crypto.randomUUID();

  db.prepare(`
    INSERT INTO lms_assignment_submissions (
      id, user_id, week, status, notes, github_url, demo_url, file_name, file_path, file_size, file_mime,
      marks, max_marks, rubric_scores_json, feedback, submitted_at, evaluated_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 100, NULL, NULL, ?, NULL, ?)
    ON CONFLICT(user_id, week) DO UPDATE SET
      status = excluded.status,
      notes = excluded.notes,
      github_url = excluded.github_url,
      demo_url = excluded.demo_url,
      file_name = COALESCE(excluded.file_name, lms_assignment_submissions.file_name),
      file_path = COALESCE(excluded.file_path, lms_assignment_submissions.file_path),
      file_size = COALESCE(excluded.file_size, lms_assignment_submissions.file_size),
      file_mime = COALESCE(excluded.file_mime, lms_assignment_submissions.file_mime),
      submitted_at = COALESCE(excluded.submitted_at, lms_assignment_submissions.submitted_at),
      updated_at = excluded.updated_at
  `).run(
    id,
    params.userId,
    params.week,
    params.status,
    params.notes,
    params.githubUrl,
    params.demoUrl,
    params.file?.fileName ?? null,
    params.file?.filePath ?? null,
    params.file?.fileSize ?? null,
    params.file?.fileMime ?? null,
    submittedAt,
    now
  );

  const row = db
    .prepare('SELECT * FROM lms_assignment_submissions WHERE user_id = ? AND week = ?')
    .get(params.userId, params.week);
  return mapSubmission(row);
}

export function getSubmissionById(id: string): any | null {
  return getDb().prepare('SELECT * FROM lms_assignment_submissions WHERE id = ?').get(id) ?? null;
}

export function saveQuizAttempt(params: {
  userId: string;
  week: number;
  answers: Record<string, number>;
  score: number;
  total: number;
  pct: number;
}) {
  getDb()
    .prepare(`
      INSERT INTO lms_quiz_attempts (id, user_id, week, answers_json, score, total, pct, submitted_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      crypto.randomUUID(),
      params.userId,
      params.week,
      JSON.stringify(params.answers),
      params.score,
      params.total,
      params.pct,
      new Date().toISOString()
    );
}

export function createExamAttempt(params: {
  userId: string;
  examType: 'midterm' | 'final';
  questionIds: string[];
  objectiveMax: number;
  subjectiveMax: number;
  durationMinutes: number;
}): ExamAttemptSummary {
  const db = getDb();
  const prevCount = (
    db
      .prepare('SELECT COUNT(*) as c FROM lms_exam_attempts WHERE user_id = ? AND exam_type = ?')
      .get(params.userId, params.examType) as { c: number }
  ).c;
  const now = Date.now();
  const deadlineAt = new Date(now + params.durationMinutes * 60 * 1000).toISOString();
  const id = crypto.randomUUID();
  db.prepare(`
    INSERT INTO lms_exam_attempts (
      id, user_id, exam_type, attempt_number, status, question_ids_json, answers_json,
      started_at, deadline_at, objective_score, objective_max, subjective_max, total_max
    ) VALUES (?, ?, ?, ?, 'in_progress', ?, '{}', ?, ?, 0, ?, ?, 100)
  `).run(
    id,
    params.userId,
    params.examType,
    prevCount + 1,
    JSON.stringify(params.questionIds),
    new Date(now).toISOString(),
    deadlineAt,
    params.objectiveMax,
    params.subjectiveMax
  );
  const row = db.prepare('SELECT * FROM lms_exam_attempts WHERE id = ?').get(id);
  return mapExamAttempt(row, true);
}

export function getExamAttemptById(id: string): any | null {
  return getDb().prepare('SELECT * FROM lms_exam_attempts WHERE id = ?').get(id) ?? null;
}

export function finalizeExamAttempt(params: {
  id: string;
  answers: Record<string, string | number>;
  objectiveScore: number;
  subjectiveMax: number;
  weakTopics: string[];
  passingScore: number;
}): ExamAttemptSummary {
  const db = getDb();
  const hasSubjective = params.subjectiveMax > 0;
  // Auto-finalize fully objective exams; keep exams with coding/written items pending instructor review
  const status = hasSubjective ? 'submitted' : 'evaluated';
  const totalScore = hasSubjective ? null : params.objectiveScore;
  const pct = hasSubjective ? null : params.objectiveScore;
  const passed = hasSubjective ? null : params.objectiveScore >= params.passingScore ? 1 : 0;

  db.prepare(`
    UPDATE lms_exam_attempts
    SET answers_json = ?,
        submitted_at = ?,
        status = ?,
        objective_score = ?,
        total_score = ?,
        pct = ?,
        passed = ?,
        weak_topics_json = ?
    WHERE id = ?
  `).run(
    JSON.stringify(params.answers),
    new Date().toISOString(),
    status,
    params.objectiveScore,
    totalScore,
    pct,
    passed,
    JSON.stringify(params.weakTopics),
    params.id
  );
  return mapExamAttempt(db.prepare('SELECT * FROM lms_exam_attempts WHERE id = ?').get(params.id), false);
}

export function gradeExamAttempt(params: {
  id: string;
  subjectiveScore: number;
  feedback: string;
  passingScore: number;
}): ExamAttemptSummary | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM lms_exam_attempts WHERE id = ?').get(params.id) as any;
  if (!row) return null;
  const subj = Math.max(0, Math.min(Number(row.subjective_max), params.subjectiveScore));
  const total = round1(Number(row.objective_score || 0) + subj);
  const pct = round1((total / Number(row.total_max || 100)) * 100);
  const passed = pct >= params.passingScore ? 1 : 0;

  db.prepare(`
    UPDATE lms_exam_attempts
    SET subjective_score = ?,
        total_score = ?,
        pct = ?,
        passed = ?,
        status = 'evaluated',
        feedback = ?
    WHERE id = ?
  `).run(subj, total, pct, passed, params.feedback.trim().slice(0, 1500), params.id);
  return mapExamAttempt(db.prepare('SELECT * FROM lms_exam_attempts WHERE id = ?').get(params.id), false);
}

export function reviewSubmission(params: {
  id: string;
  status: AssignmentStatus;
  marks: number | null;
  rubricScores: Record<string, number> | null;
  feedback: string;
}): SubmissionRecord | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM lms_assignment_submissions WHERE id = ?').get(params.id) as any;
  if (!row) return null;
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE lms_assignment_submissions
    SET status = ?,
        marks = ?,
        rubric_scores_json = ?,
        feedback = ?,
        evaluated_at = ?,
        updated_at = ?
    WHERE id = ?
  `).run(
    params.status,
    params.marks != null ? Math.max(0, Math.min(100, params.marks)) : row.marks,
    params.rubricScores ? JSON.stringify(params.rubricScores) : row.rubric_scores_json,
    params.feedback.trim().slice(0, 2000),
    now,
    now,
    params.id
  );
  return mapSubmission(db.prepare('SELECT * FROM lms_assignment_submissions WHERE id = ?').get(params.id));
}

export function getInstructorOverview(): {
  learners: InstructorLearnerRow[];
  submissions: InstructorSubmissionRow[];
  examAttempts: InstructorExamAttemptRow[];
  payments: PaymentRecord[];
  assignmentConfigs: Record<number, AssignmentConfig>;
  examConfigs: Record<'midterm' | 'final', ExamConfig>;
} {
  const db = getDb();
  const users = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all() as unknown as UserRow[];
  const learners: InstructorLearnerRow[] = users.map((u) => {
    const state = computeUserLmsState(u.id);
    const enrollment = getUserEnrollment(u.id, COURSE_ID);
    const mtScored = state.examAttempts.midterm.filter((a) => a.pct != null).map((a) => a.pct as number);
    const fnScored = state.examAttempts.final.filter((a) => a.pct != null).map((a) => a.pct as number);
    const submittedAssignments = Object.values(state.submissions).filter((s) =>
      ['submitted', 'under_review', 'evaluated', 'accepted'].includes(s.status)
    ).length;
    const pub = toPublicUser(u);
    return {
      id: pub.id,
      name: pub.name,
      email: pub.email,
      role: pub.role,
      enrolled: Boolean(enrollment && enrollment.status === 'active'),
      enrolledAt: enrollment?.enrolled_at ?? null,
      paymentStatus: enrollment?.payment_status ?? null,
      amountPaidInr: enrollment?.amount_paise != null ? Math.round(Number(enrollment.amount_paise) / 100) : null,
      receipt: enrollment?.receipt ?? null,
      completedLessons: state.completedLessonIds.length,
      submittedAssignments,
      midtermBestPct: mtScored.length ? Math.max(...mtScored) : null,
      finalBestPct: fnScored.length ? Math.max(...fnScored) : null,
      capstoneStatus: state.submissions[12]?.status ?? 'not_started',
      overallWeighted: state.gradebook.overallWeighted,
    };
  });

  const subRows = db
    .prepare(`
      SELECT s.*, u.name as learner_name, u.email as learner_email
      FROM lms_assignment_submissions s
      JOIN users u ON u.id = s.user_id
      ORDER BY s.updated_at DESC
      LIMIT 200
    `)
    .all() as any[];
  const submissions: InstructorSubmissionRow[] = subRows.map((r) => ({
    ...mapSubmission(r),
    learnerName: r.learner_name,
    learnerEmail: r.learner_email,
  }));

  const exRows = db
    .prepare(`
      SELECT e.*, u.name as learner_name, u.email as learner_email
      FROM lms_exam_attempts e
      JOIN users u ON u.id = e.user_id
      ORDER BY e.started_at DESC
      LIMIT 200
    `)
    .all() as any[];
  const examAttempts: InstructorExamAttemptRow[] = exRows.map((r) => ({
    ...mapExamAttempt(r, true),
    learnerName: r.learner_name,
    learnerEmail: r.learner_email,
    userId: r.user_id,
  }));

  const payments = getAllPaymentsForInstructor();

  return {
    learners,
    submissions,
    examAttempts,
    payments,
    assignmentConfigs: getAssignmentConfigs(),
    examConfigs: getExamConfigs(),
  };
}

export function getPaymentGatewayConfig(): {
  mode: 'razorpay' | 'sandbox';
  razorpayKeyId: string | null;
  razorpayKeySecret: string | null;
} {
  const cfg = getRazorpayConfig();
  return {
    mode: cfg.mode,
    razorpayKeyId: cfg.keyId,
    razorpayKeySecret: cfg.keySecret,
  };
}

export function getCourseRow(courseId: string): any | null {
  return getDb().prepare('SELECT * FROM lms_courses WHERE id = ? AND active = 1').get(courseId) ?? null;
}

export function getCourseEnrolledCount(courseId: string): number {
  const row = getDb()
    .prepare("SELECT COUNT(*) as c FROM lms_enrollments WHERE course_id = ? AND status = 'active'")
    .get(courseId) as { c: number } | undefined;
  return Number(row?.c || 0);
}

export function getUserEnrollment(userId: string, courseId = COURSE_ID): any | null {
  return (
    getDb()
      .prepare(`
        SELECT e.*, p.receipt, p.status as payment_status, p.amount_paise, p.method as payment_method
        FROM lms_enrollments e
        LEFT JOIN lms_payments p ON p.id = e.payment_id
        WHERE e.user_id = ? AND e.course_id = ?
      `)
      .get(userId, courseId) ?? null
  );
}

export function isUserEnrolled(userId: string, courseId = COURSE_ID): boolean {
  const row = getUserEnrollment(userId, courseId);
  return Boolean(row && row.status === 'active' && !row.suspended);
}

export function getCoursesCatalog(userId: string): LmsCourseSummary[] {
  const rows = getDb()
    .prepare('SELECT * FROM lms_courses WHERE active = 1 ORDER BY created_at ASC')
    .all() as any[];
  return rows.map((r) => {
    const enroll = getUserEnrollment(userId, r.id);
    const activeEnroll = Boolean(enroll && enroll.status === 'active' && !enroll.suspended);
    const priceInr = Number(r.price_inr || 0);
    const isFree = priceInr === 0 || Boolean(r.is_free);
    return {
      id: r.id,
      title: r.title,
      provider: r.provider,
      category: r.category || 'AI Application Development',
      status: r.status || 'published',
      description: r.description,
      coverImage: r.cover_image,
      duration: r.duration,
      weeklyCommitment: r.weekly_commitment,
      totalHours: r.total_hours,
      level: r.level,
      format: r.format,
      instructorName: r.instructor_name || 'MaVionix Engineering Team',
      instructorBio: r.instructor_bio || 'Applied AI engineers at MaVionix India Private Limited.',
      outcomes: r.outcomes_json ? safeJson(r.outcomes_json, []) : [],
      requirements: r.requirements_json ? safeJson(r.requirements_json, []) : [],
      modulesCount: Number(r.modules_count),
      lessonsCount: Number(r.lessons_count),
      projectsCount: Number(r.projects_count),
      priceInr,
      mrpInr: isFree ? 0 : Number(r.mrp_inr || priceInr),
      isFree,
      currency: r.currency || 'INR',
      rating: Number(r.rating || 4.8),
      enrolledCount: getCourseEnrolledCount(r.id),
      isEnrolled: activeEnroll,
      enrolledAt: activeEnroll ? enroll.enrolled_at : null,
      enrollmentId: activeEnroll ? enroll.id : null,
      enrollmentRef: enroll ? enroll.enrollment_ref ?? null : null,
      enrollmentType: enroll ? enroll.enrollment_type ?? 'free' : null,
      paymentReceipt: activeEnroll ? enroll.receipt ?? null : null,
      suspended: Boolean(enroll?.suspended),
    };
  });
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return '***';
  const lead = local.slice(0, Math.min(2, local.length));
  return `${lead}***@${domain}`;
}

export function getCourseRoster(courseId: string, isInstructor: boolean): EnrollmentRosterEntry[] {
  const totalLessons = getAllCourseLessons(FLAGSHIP_COURSE).length;
  const rows = getDb()
    .prepare(`
      SELECT e.*, u.name as user_name, u.email as user_email, u.phone as user_phone,
             p.method as payment_method, p.amount_paise, p.receipt, p.status as payment_status
      FROM lms_enrollments e
      JOIN users u ON u.id = e.user_id
      LEFT JOIN lms_payments p ON p.id = e.payment_id
      WHERE e.course_id = ? AND e.status = 'active'
      ORDER BY e.enrolled_at DESC
    `)
    .all(courseId) as any[];

  return rows.map((r) => {
    const state = computeUserLmsState(r.user_id);
    return {
      id: r.id,
      userId: r.user_id,
      name: r.user_name,
      email: isInstructor ? r.user_email : maskEmail(r.user_email),
      phone: isInstructor ? r.user_phone ?? null : null,
      enrolledAt: r.enrolled_at,
      status: r.status,
      completedLessons: state.completedLessonIds.length,
      totalLessons,
      overallWeighted: state.gradebook.overallWeighted,
      paymentMethod: isInstructor ? r.payment_method ?? null : null,
      amountInr: isInstructor && r.amount_paise != null ? Math.round(Number(r.amount_paise) / 100) : null,
      receipt: isInstructor ? r.receipt ?? null : null,
      paymentStatus: isInstructor ? r.payment_status ?? null : null,
    };
  });
}

function mapPayment(r: any): PaymentRecord {
  return {
    id: r.id,
    courseId: r.course_id,
    courseTitle: r.course_title || FLAGSHIP_COURSE.title,
    gateway: r.gateway,
    orderId: r.order_id,
    paymentId: r.payment_id ?? null,
    receipt: r.receipt,
    amountInr: Math.round(Number(r.amount_paise || 0) / 100),
    currency: r.currency || 'INR',
    method: r.method ?? null,
    status: r.status,
    billingName: r.billing_name,
    billingEmail: r.billing_email,
    billingPhone: r.billing_phone ?? null,
    createdAt: r.created_at,
    paidAt: r.paid_at ?? null,
  };
}

export function createPaymentOrderRecord(params: {
  userId: string;
  courseId: string;
  gateway: 'razorpay' | 'sandbox';
  orderId: string;
  receipt: string;
  amountPaise: number;
  currency: string;
  billingName: string;
  billingEmail: string;
  billingPhone: string | null;
}): PaymentRecord {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO lms_payments (
      id, user_id, course_id, gateway, order_id, payment_id, receipt, amount_paise,
      currency, method, status, billing_name, billing_email, billing_phone, created_at, paid_at
    ) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, NULL, 'created', ?, ?, ?, ?, NULL)
  `).run(
    id,
    params.userId,
    params.courseId,
    params.gateway,
    params.orderId,
    params.receipt,
    params.amountPaise,
    params.currency,
    params.billingName,
    params.billingEmail,
    params.billingPhone,
    now
  );
  const row = db
    .prepare(`
      SELECT p.*, c.title as course_title
      FROM lms_payments p
      LEFT JOIN lms_courses c ON c.id = p.course_id
      WHERE p.id = ?
    `)
    .get(id);
  return mapPayment(row);
}

export function getPaymentByOrderId(orderId: string): any | null {
  return getDb().prepare('SELECT * FROM lms_payments WHERE order_id = ?').get(orderId) ?? null;
}

export function markPaymentPaidAndEnroll(params: {
  orderId: string;
  paymentId: string;
  method: string;
}): { payment: PaymentRecord; enrollmentId: string } | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM lms_payments WHERE order_id = ?').get(params.orderId) as any;
  if (!row) return null;

  const now = new Date().toISOString();
  let enrollmentId: string = crypto.randomUUID();

  db.exec('BEGIN');
  try {
    db.prepare(`
      UPDATE lms_payments
      SET status = 'paid', payment_id = ?, method = ?, paid_at = ?
      WHERE id = ?
    `).run(params.paymentId, params.method, now, row.id);

    const existing = db
      .prepare('SELECT id, enrollment_ref FROM lms_enrollments WHERE user_id = ? AND course_id = ?')
      .get(row.user_id, row.course_id) as { id: string; enrollment_ref?: string | null } | undefined;

    const ref =
      existing?.enrollment_ref ||
      `MVX-ENR-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    if (existing) {
      enrollmentId = existing.id;
      db.prepare(`
        UPDATE lms_enrollments
        SET status = 'active', payment_id = ?, enrollment_ref = ?, enrollment_type = 'paid', suspended = 0, enrolled_at = ?
        WHERE id = ?
      `).run(row.id, ref, now, existing.id);
    } else {
      db.prepare(`
        INSERT INTO lms_enrollments (id, user_id, course_id, payment_id, status, enrolled_at, enrollment_ref, enrollment_type, suspended)
        VALUES (?, ?, ?, ?, 'active', ?, ?, 'paid', 0)
      `).run(enrollmentId, row.user_id, row.course_id, row.id, now, ref);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  saveCourseProgress({ userId: row.user_id, courseId: row.course_id, action: 'enroll' });

  const updated = db
    .prepare(`
      SELECT p.*, c.title as course_title
      FROM lms_payments p
      LEFT JOIN lms_courses c ON c.id = p.course_id
      WHERE p.id = ?
    `)
    .get(row.id);
  return { payment: mapPayment(updated), enrollmentId };
}

export function markPaymentFailed(orderId: string) {
  getDb().prepare("UPDATE lms_payments SET status = 'failed' WHERE order_id = ? AND status = 'created'").run(orderId);
}

export function getUserPayments(userId: string): PaymentRecord[] {
  const rows = getDb()
    .prepare(`
      SELECT p.*, c.title as course_title
      FROM lms_payments p
      LEFT JOIN lms_courses c ON c.id = p.course_id
      WHERE p.user_id = ?
      ORDER BY p.created_at DESC
    `)
    .all(userId) as any[];
  return rows.map(mapPayment);
}

export function getAllPaymentsForInstructor(): PaymentRecord[] {
  const rows = getDb()
    .prepare(`
      SELECT p.*, c.title as course_title
      FROM lms_payments p
      LEFT JOIN lms_courses c ON c.id = p.course_id
      ORDER BY p.created_at DESC
      LIMIT 300
    `)
    .all() as any[];
  return rows.map(mapPayment);
}

export function toggleLmsLesson(userId: string, lessonId: string) {
  return saveCourseProgress({
    userId,
    courseId: COURSE_ID,
    action: 'toggle-lesson',
    lessonId,
  });
}

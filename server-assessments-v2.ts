import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { Express, Request, Response } from 'express';
import { getDb, getUserBySessionToken, getUserProgress, toPublicUser, type UserRow } from './server-db';
import { FLAGSHIP_COURSE } from './src/data/aiCourses';
import { MAJOR_PROJECTS, type MajorProjectSpec } from './src/data/projectsData';
import { getCourseSchedule, getSundayExamWindow, formatIstDateTime } from './src/utils/lmsSchedule';
import {
  WEEKLY_QUIZ_BANK,
  getQuizBankCounts,
  gradeNumericalAnswer,
  shuffleArray,
  type QuizBankQuestion,
} from './server-question-bank';
import {
  MAJOR_EXAMS,
  findMajorExamQuestion,
  type MajorExamQuestion,
  type MajorExamType,
} from './server-major-exams';
import { createNotification, logAudit } from './server-lms-extended';

const COOKIE_NAME = 'mvx_session';
const COURSE_ID = FLAGSHIP_COURSE.id;
const PROJECT_UPLOAD_DIR = path.resolve(process.cwd(), 'data', 'project-submissions');
const ALLOWED_EXTS = new Set([
  '.pdf', '.docx', '.doc', '.zip', '.py', '.ts', '.tsx', '.js', '.jsx', '.json', '.md', '.txt', '.png', '.jpg', '.jpeg', '.webp',
]);
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const VALID_EXAM_TYPES: MajorExamType[] = ['midterm_1', 'midterm_2', 'final'];
const VALID_PROJECT_STATUSES = new Set([
  'not_started', 'in_progress', 'submitted', 'under_review', 'revision_required', 'evaluated', 'accepted',
]);
const VALID_PROCTOR_EVENTS = new Set([
  'tab_switch', 'focus_lost', 'fullscreen_exit', 'camera_disconnected', 'camera_consent', 'seb_check', 'auto_submit',
]);

function parseSessionUser(req: Request): UserRow | null {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === COOKIE_NAME) {
      try {
        const token = decodeURIComponent(part.slice(idx + 1).trim());
        return getUserBySessionToken(token) || null;
      } catch {
        return null;
      }
    }
  }
  return null;
}

function isValidHttpUrl(raw: string): boolean {
  if (!raw) return true;
  if (raw.length > 350) return false;
  return /^https?:\/\/[^\s]+\.[^\s]+$/i.test(raw);
}

function isUserEnrolledActive(userId: string): { enrolled: boolean; enrolledAt: string | null } {
  const row = getDb()
    .prepare(`SELECT status, suspended, enrolled_at FROM lms_enrollments WHERE user_id = ? AND course_id = ?`)
    .get(userId, COURSE_ID) as unknown as { status: string; suspended: number; enrolled_at: string } | undefined;
  const active = Boolean(row && row.status === 'active' && !row.suspended);
  return { enrolled: active, enrolledAt: active ? row!.enrolled_at : null };
}

function saveBase64ProjectFile(fileName: unknown, fileDataUrl: unknown):
  | { ok: true; file: { fileName: string; filePath: string; fileSize: number; fileMime: string } }
  | { ok: false; error: string } {
  if (typeof fileName !== 'string' || typeof fileDataUrl !== 'string') {
    return { ok: false, error: 'Invalid upload payload.' };
  }
  const cleanName = path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  const ext = path.extname(cleanName).toLowerCase();
  if (!ALLOWED_EXTS.has(ext)) {
    return { ok: false, error: `File type ${ext || '(none)'} is not allowed. Accepted: PDF, DOCX, ZIP, source code, Markdown, TXT, images.` };
  }
  const m = /^data:([^;]+);base64,([A-Za-z0-9+/=]+)$/.exec(fileDataUrl);
  if (!m) return { ok: false, error: 'Invalid base64 file format.' };
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length === 0 || buf.length > MAX_UPLOAD_BYTES) {
    return { ok: false, error: 'File must be non-empty and under 2 MB.' };
  }
  if (!fs.existsSync(PROJECT_UPLOAD_DIR)) {
    fs.mkdirSync(PROJECT_UPLOAD_DIR, { recursive: true });
  }
  const stored = `${crypto.randomUUID()}${ext}`;
  fs.writeFileSync(path.join(PROJECT_UPLOAD_DIR, stored), buf);
  return {
    ok: true,
    file: { fileName: cleanName, filePath: stored, fileSize: buf.length, fileMime: m[1] },
  };
}

let v2SchemaReady = false;

export function ensureV2AssessmentSchema() {
  if (v2SchemaReady) return;
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS lms_v2_quiz_configs (
      week INTEGER PRIMARY KEY,
      duration_minutes INTEGER NOT NULL DEFAULT 60,
      passing_score INTEGER NOT NULL DEFAULT 70,
      require_camera INTEGER NOT NULL DEFAULT 0,
      require_fullscreen INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lms_v2_quiz_questions (
      id TEXT PRIMARY KEY,
      week INTEGER NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('mcq','numerical')),
      marks REAL NOT NULL DEFAULT 2,
      topic TEXT NOT NULL,
      prompt TEXT NOT NULL,
      options_json TEXT,
      correct_index INTEGER,
      correct_value REAL,
      tolerance REAL,
      unit TEXT,
      explanation TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_v2_qbank_week ON lms_v2_quiz_questions(week, is_active);

    CREATE TABLE IF NOT EXISTS lms_v2_quiz_attempts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      week INTEGER NOT NULL,
      attempt_number INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('in_progress','submitted','expired')),
      question_ids_json TEXT NOT NULL,
      answers_json TEXT NOT NULL DEFAULT '{}',
      started_at TEXT NOT NULL,
      deadline_at TEXT NOT NULL,
      submitted_at TEXT,
      mcq_score REAL NOT NULL DEFAULT 0,
      numerical_score REAL NOT NULL DEFAULT 0,
      total_score REAL NOT NULL DEFAULT 0,
      total_max REAL NOT NULL DEFAULT 100,
      pct REAL NOT NULL DEFAULT 0,
      passed INTEGER NOT NULL DEFAULT 0,
      camera_consent INTEGER NOT NULL DEFAULT 0,
      incidents_count INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_v2_quiz_att_user ON lms_v2_quiz_attempts(user_id, week, started_at DESC);

    CREATE TABLE IF NOT EXISTS lms_v2_major_exam_configs (
      exam_type TEXT PRIMARY KEY CHECK (exam_type IN ('midterm_1','midterm_2','final')),
      title TEXT NOT NULL,
      after_week INTEGER NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 180,
      passing_score INTEGER NOT NULL DEFAULT 70,
      max_attempts INTEGER NOT NULL DEFAULT 2,
      scheduled_date TEXT,
      require_camera INTEGER NOT NULL DEFAULT 1,
      require_fullscreen INTEGER NOT NULL DEFAULT 1,
      require_seb INTEGER NOT NULL DEFAULT 0,
      max_focus_warnings INTEGER NOT NULL DEFAULT 3,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lms_v2_major_exam_attempts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      exam_type TEXT NOT NULL CHECK (exam_type IN ('midterm_1','midterm_2','final')),
      attempt_number INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('in_progress','submitted','evaluated')),
      question_ids_json TEXT NOT NULL,
      answers_json TEXT NOT NULL DEFAULT '{}',
      started_at TEXT NOT NULL,
      deadline_at TEXT NOT NULL,
      submitted_at TEXT,
      objective_score REAL NOT NULL DEFAULT 0,
      objective_max REAL NOT NULL DEFAULT 40,
      subjective_score REAL,
      subjective_max REAL NOT NULL DEFAULT 60,
      total_score REAL,
      total_max REAL NOT NULL DEFAULT 100,
      pct REAL,
      passed INTEGER,
      feedback TEXT,
      camera_consent INTEGER NOT NULL DEFAULT 0,
      seb_detected INTEGER NOT NULL DEFAULT 0,
      incidents_count INTEGER NOT NULL DEFAULT 0,
      proctor_review_status TEXT NOT NULL DEFAULT 'clear',
      proctor_notes TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_v2_mexam_att_user ON lms_v2_major_exam_attempts(user_id, exam_type, started_at DESC);

    CREATE TABLE IF NOT EXISTS lms_v2_proctor_events (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      assessment_kind TEXT NOT NULL CHECK (assessment_kind IN ('quiz','major_exam')),
      attempt_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      detail TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_v2_proctor_attempt ON lms_v2_proctor_events(attempt_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS lms_v2_project_submissions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      project_id INTEGER NOT NULL CHECK (project_id BETWEEN 1 AND 6),
      status TEXT NOT NULL DEFAULT 'not_started',
      notes TEXT NOT NULL DEFAULT '',
      github_url TEXT NOT NULL DEFAULT '',
      deploy_url TEXT NOT NULL DEFAULT '',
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
      UNIQUE(user_id, project_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lms_v2_project_revisions (
      id TEXT PRIMARY KEY,
      submission_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      project_id INTEGER NOT NULL,
      status TEXT NOT NULL,
      notes TEXT,
      github_url TEXT,
      deploy_url TEXT,
      demo_url TEXT,
      file_name TEXT,
      marks REAL,
      feedback TEXT,
      actor TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_v2_proj_rev_sub ON lms_v2_project_revisions(submission_id, created_at DESC);
  `);

  const now = new Date().toISOString();
  // Seed default weekly quiz configs (60 min — explicitly NOT defaulted to 3 hours!)
  const upsertQuizCfg = db.prepare(`
    INSERT OR IGNORE INTO lms_v2_quiz_configs (week, duration_minutes, passing_score, require_camera, require_fullscreen, updated_at)
    VALUES (?, 60, 70, 0, 1, ?)
  `);
  for (let w = 1; w <= 12; w++) upsertQuizCfg.run(w, now);

  // Non-destructive migration: enforce Sunday 10 AM – 1 PM IST window on formal exams
  try {
    db.exec(`ALTER TABLE lms_v2_major_exam_configs ADD COLUMN enforce_sunday_window INTEGER NOT NULL DEFAULT 1;`);
  } catch {
    // Column already exists
  }

  // Seed EXACTLY 3 major examination configs (180 min each — locked!)
  const upsertExamCfg = db.prepare(`
    INSERT OR IGNORE INTO lms_v2_major_exam_configs (
      exam_type, title, after_week, duration_minutes, passing_score, max_attempts,
      scheduled_date, require_camera, require_fullscreen, require_seb, max_focus_warnings, updated_at
    ) VALUES (?, ?, ?, 180, 70, 2, NULL, 1, 1, 0, 3, ?)
  `);
  for (const type of VALID_EXAM_TYPES) {
    const def = MAJOR_EXAMS[type];
    upsertExamCfg.run(type, def.title, def.afterWeek, now);
  }

  v2SchemaReady = true;
}

function getEffectiveQuizPool(week: number): QuizBankQuestion[] {
  const db = getDb();
  const base = WEEKLY_QUIZ_BANK[week] || [];
  const customRows = db
    .prepare(`SELECT * FROM lms_v2_quiz_questions WHERE week = ? AND is_active = 1`)
    .all(week) as unknown as any[];
  const custom: QuizBankQuestion[] = customRows.map((r) => ({
    id: r.id,
    week: r.week,
    kind: r.kind,
    marks: Number(r.marks),
    topic: r.topic,
    prompt: r.prompt,
    options: r.options_json ? JSON.parse(r.options_json) : undefined,
    correctIndex: r.correct_index != null ? Number(r.correct_index) : undefined,
    correctValue: r.correct_value != null ? Number(r.correct_value) : undefined,
    tolerance: r.tolerance != null ? Number(r.tolerance) : undefined,
    unit: r.unit || undefined,
    explanation: r.explanation,
  }));
  return [...base, ...custom];
}

function findQuestionFromPool(week: number, qId: string): QuizBankQuestion | undefined {
  return getEffectiveQuizPool(week).find((q) => q.id === qId);
}

function sanitizeQuizQuestion(q: QuizBankQuestion) {
  return {
    id: q.id,
    week: q.week,
    kind: q.kind,
    marks: q.marks,
    topic: q.topic,
    prompt: q.prompt,
    ...(q.kind === 'mcq' ? { options: q.options } : { unit: q.unit || '' }),
  };
}

function sanitizeExamQuestion(q: MajorExamQuestion) {
  return {
    id: q.id,
    kind: q.kind,
    section: q.section,
    marks: q.marks,
    prompt: q.prompt,
    codeSnippet: q.codeSnippet,
    options: q.kind === 'mcq' ? q.options : undefined,
    unit: q.kind === 'numerical' ? q.unit || '' : undefined,
    topic: q.topic,
  };
}

function gradeAndFinalizeQuizAttempt(attemptId: string, submittedAnswers?: Record<string, string | number>, expired = false) {
  const db = getDb();
  const row = db.prepare(`SELECT * FROM lms_v2_quiz_attempts WHERE id = ?`).get(attemptId) as unknown as any;
  if (!row) return null;
  if (row.status !== 'in_progress') {
    return buildQuizAttemptResult(row);
  }
  const existingAnswers: Record<string, string | number> = (() => {
    try { return JSON.parse(row.answers_json || '{}'); } catch { return {}; }
  })();
  const answers = submittedAnswers ? { ...existingAnswers, ...submittedAnswers } : existingAnswers;
  const qIds: string[] = JSON.parse(row.question_ids_json || '[]');
  const pool = getEffectiveQuizPool(row.week);
  const cfg = db.prepare(`SELECT passing_score FROM lms_v2_quiz_configs WHERE week = ?`).get(row.week) as unknown as { passing_score: number } | undefined;
  const passScore = cfg?.passing_score ?? 70;

  let mcqScore = 0;
  let numScore = 0;
  let totalMax = 0;
  const breakdown: Array<{
    id: string;
    kind: 'mcq' | 'numerical';
    correct: boolean;
    awarded: number;
    maxMarks: number;
    correctIndex?: number;
    correctValue?: number;
    tolerance?: number;
    unit?: string;
    explanation: string;
  }> = [];

  for (const qId of qIds) {
    const q = pool.find((item) => item.id === qId);
    if (!q) continue;
    totalMax += q.marks;
    const ans = answers[qId];
    if (q.kind === 'mcq') {
      const ok = Number(ans) === q.correctIndex && ans !== '' && ans !== undefined && ans !== null;
      if (ok) mcqScore += q.marks;
      breakdown.push({
        id: q.id,
        kind: 'mcq',
        correct: ok,
        awarded: ok ? q.marks : 0,
        maxMarks: q.marks,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      });
    } else {
      const ok = gradeNumericalAnswer(ans, q.correctValue ?? 0, q.tolerance ?? 0);
      if (ok) numScore += q.marks;
      breakdown.push({
        id: q.id,
        kind: 'numerical',
        correct: ok,
        awarded: ok ? q.marks : 0,
        maxMarks: q.marks,
        correctValue: q.correctValue,
        tolerance: q.tolerance,
        unit: q.unit,
        explanation: q.explanation,
      });
    }
  }

  const totalScore = Math.round((mcqScore + numScore) * 10) / 10;
  const pct = totalMax > 0 ? Math.round((totalScore / totalMax) * 1000) / 10 : 0;
  const passed = pct >= passScore ? 1 : 0;
  const now = new Date().toISOString();
  const nextStatus = expired ? 'expired' : 'submitted';

  db.prepare(`
    UPDATE lms_v2_quiz_attempts
    SET answers_json = ?, status = ?, submitted_at = ?, mcq_score = ?, numerical_score = ?,
        total_score = ?, total_max = ?, pct = ?, passed = ?
    WHERE id = ?
  `).run(JSON.stringify(answers), nextStatus, now, mcqScore, numScore, totalScore, totalMax, pct, passed, attemptId);

  if (expired) {
    db.prepare(`
      INSERT INTO lms_v2_proctor_events (id, user_id, assessment_kind, attempt_id, event_type, detail, created_at)
      VALUES (?, ?, 'quiz', ?, 'auto_submit', 'Timer expired; attempt auto-submitted with last saved answers.', ?)
    `).run(crypto.randomUUID(), row.user_id, attemptId, now);
  }

  const updated = db.prepare(`SELECT * FROM lms_v2_quiz_attempts WHERE id = ?`).get(attemptId) as unknown as any;
  return {
    attempt: buildQuizAttemptResult(updated),
    breakdown,
  };
}

function buildQuizAttemptResult(row: any, includeQuestions = false) {
  const qIds: string[] = JSON.parse(row.question_ids_json || '[]');
  const pool = getEffectiveQuizPool(row.week);
  return {
    id: row.id,
    week: row.week,
    attemptNumber: row.attempt_number,
    status: row.status,
    startedAt: row.started_at,
    deadlineAt: row.deadline_at,
    submittedAt: row.submitted_at,
    mcqScore: Number(row.mcq_score || 0),
    numericalScore: Number(row.numerical_score || 0),
    totalScore: Number(row.total_score || 0),
    totalMax: Number(row.total_max || 100),
    pct: Number(row.pct || 0),
    passed: Boolean(row.passed),
    cameraConsent: Boolean(row.camera_consent),
    incidentsCount: Number(row.incidents_count || 0),
    answers: JSON.parse(row.answers_json || '{}'),
    ...(includeQuestions
      ? {
          questions: qIds
            .map((id) => pool.find((q) => q.id === id))
            .filter((q): q is QuizBankQuestion => Boolean(q))
            .map(sanitizeQuizQuestion),
        }
      : {}),
  };
}

function gradeAndFinalizeMajorExamAttempt(
  attemptId: string,
  submittedAnswers?: Record<string, string | number>,
  expired = false
) {
  const db = getDb();
  const row = db.prepare(`SELECT * FROM lms_v2_major_exam_attempts WHERE id = ?`).get(attemptId) as unknown as any;
  if (!row) return null;
  if (row.status !== 'in_progress') return mapMajorExamAttempt(row, false);

  const examType = row.exam_type as MajorExamType;
  const existingAnswers: Record<string, string | number> = (() => {
    try { return JSON.parse(row.answers_json || '{}'); } catch { return {}; }
  })();
  const answers = submittedAnswers ? { ...existingAnswers, ...submittedAnswers } : existingAnswers;
  const qIds: string[] = JSON.parse(row.question_ids_json || '[]');

  let objectiveScore = 0;
  let objectiveMax = 0;
  let subjectiveMax = 0;

  for (const qId of qIds) {
    const q = findMajorExamQuestion(examType, qId);
    if (!q) continue;
    if (q.kind === 'mcq') {
      objectiveMax += q.marks;
      if (answers[qId] !== undefined && answers[qId] !== '' && Number(answers[qId]) === q.correctIndex) {
        objectiveScore += q.marks;
      }
    } else if (q.kind === 'numerical') {
      objectiveMax += q.marks;
      if (gradeNumericalAnswer(answers[qId], q.correctValue ?? 0, q.tolerance ?? 0)) {
        objectiveScore += q.marks;
      }
    } else {
      subjectiveMax += q.marks;
    }
  }

  const now = new Date().toISOString();
  const status = subjectiveMax > 0 ? 'submitted' : 'evaluated';
  const cfg = db.prepare(`SELECT passing_score FROM lms_v2_major_exam_configs WHERE exam_type = ?`).get(examType) as unknown as { passing_score: number } | undefined;
  const passScore = cfg?.passing_score ?? 70;
  const totalScore = subjectiveMax > 0 ? null : objectiveScore;
  const pct = subjectiveMax > 0 ? null : Math.round((objectiveScore / (objectiveMax || 100)) * 1000) / 10;
  const passed = subjectiveMax > 0 ? null : (pct ?? 0) >= passScore ? 1 : 0;

  db.prepare(`
    UPDATE lms_v2_major_exam_attempts
    SET answers_json = ?, status = ?, submitted_at = ?, objective_score = ?, objective_max = ?,
        subjective_max = ?, total_score = ?, pct = ?, passed = ?
    WHERE id = ?
  `).run(JSON.stringify(answers), status, now, objectiveScore, objectiveMax, subjectiveMax, totalScore, pct, passed, attemptId);

  if (expired) {
    db.prepare(`
      INSERT INTO lms_v2_proctor_events (id, user_id, assessment_kind, attempt_id, event_type, detail, created_at)
      VALUES (?, ?, 'major_exam', ?, 'auto_submit', '180-minute timer expired; attempt auto-submitted.', ?)
    `).run(crypto.randomUUID(), row.user_id, attemptId, now);
  }

  createNotification({
    roleTarget: 'instructor',
    title: `${MAJOR_EXAMS[examType].title} Submitted`,
    message: `Attempt #${row.attempt_number} submitted (objective ${objectiveScore}/${objectiveMax}; ${subjectiveMax} marks awaiting evaluation).`,
    type: 'exam',
    link: '#dashboard/admin',
  });

  const updated = db.prepare(`SELECT * FROM lms_v2_major_exam_attempts WHERE id = ?`).get(attemptId) as unknown as any;
  return mapMajorExamAttempt(updated, false);
}

function mapMajorExamAttempt(row: any, includeQuestions = false) {
  const examType = row.exam_type as MajorExamType;
  const qIds: string[] = JSON.parse(row.question_ids_json || '[]');
  return {
    id: row.id,
    userId: row.user_id,
    examType,
    attemptNumber: row.attempt_number,
    status: row.status,
    startedAt: row.started_at,
    deadlineAt: row.deadline_at,
    submittedAt: row.submitted_at,
    objectiveScore: Number(row.objective_score || 0),
    objectiveMax: Number(row.objective_max || 40),
    subjectiveScore: row.subjective_score != null ? Number(row.subjective_score) : null,
    subjectiveMax: Number(row.subjective_max || 60),
    totalScore: row.total_score != null ? Number(row.total_score) : null,
    totalMax: Number(row.total_max || 100),
    pct: row.pct != null ? Number(row.pct) : null,
    passed: row.passed != null ? Boolean(row.passed) : null,
    feedback: row.feedback || null,
    cameraConsent: Boolean(row.camera_consent),
    sebDetected: Boolean(row.seb_detected),
    incidentsCount: Number(row.incidents_count || 0),
    proctorReviewStatus: row.proctor_review_status || 'clear',
    proctorNotes: row.proctor_notes || null,
    answers: JSON.parse(row.answers_json || '{}'),
    ...(includeQuestions
      ? {
          questions: qIds
            .map((id) => findMajorExamQuestion(examType, id))
            .filter((q): q is MajorExamQuestion => Boolean(q))
            .map(sanitizeExamQuestion),
        }
      : {}),
  };
}

function autoExpireAttemptsForUser(userId: string) {
  const db = getDb();
  const now = Date.now();
  const openQuizzes = db
    .prepare(`SELECT id, deadline_at FROM lms_v2_quiz_attempts WHERE user_id = ? AND status = 'in_progress'`)
    .all(userId) as unknown as Array<{ id: string; deadline_at: string }>;
  for (const q of openQuizzes) {
    if (now >= new Date(q.deadline_at).getTime()) {
      gradeAndFinalizeQuizAttempt(q.id, undefined, true);
    }
  }
  const openExams = db
    .prepare(`SELECT id, deadline_at FROM lms_v2_major_exam_attempts WHERE user_id = ? AND status = 'in_progress'`)
    .all(userId) as unknown as Array<{ id: string; deadline_at: string }>;
  for (const e of openExams) {
    if (now >= new Date(e.deadline_at).getTime()) {
      gradeAndFinalizeMajorExamAttempt(e.id, undefined, true);
    }
  }
}

function computeUserV2Overview(userId: string) {
  ensureV2AssessmentSchema();
  autoExpireAttemptsForUser(userId);
  const db = getDb();
  const { enrolled, enrolledAt } = isUserEnrolledActive(userId);
  const schedule = enrolledAt ? getCourseSchedule(enrolledAt, Date.now(), 12) : null;
  const prog = getUserProgress(userId);
  const completedLessons = new Set(prog[COURSE_ID]?.completedLessons || []);

  // 1. Weekly Quizzes (EXACTLY 12)
  const quizConfigs = db.prepare(`SELECT * FROM lms_v2_quiz_configs`).all() as unknown as any[];
  const cfgByWeek = new Map<number, any>(quizConfigs.map((c) => [c.week, c]));

  const weeklyQuizzes = Array.from({ length: 12 }, (_, idx) => {
    const week = idx + 1;
    const cfg = cfgByWeek.get(week) || {
      duration_minutes: 60,
      passing_score: 70,
      require_camera: 0,
      require_fullscreen: 1,
    };
    const pool = getEffectiveQuizPool(week);
    const mcqCount = Math.min(20, pool.filter((q) => q.kind === 'mcq').length);
    const numCount = Math.min(5, pool.filter((q) => q.kind === 'numerical').length);
    const attempts = db
      .prepare(`SELECT * FROM lms_v2_quiz_attempts WHERE user_id = ? AND week = ? ORDER BY started_at DESC`)
      .all(userId, week) as unknown as any[];
    const finished = attempts.filter((a) => a.status !== 'in_progress');
    const bestPct = finished.length ? Math.max(...finished.map((a) => Number(a.pct || 0))) : null;
    const active = attempts.find((a) => a.status === 'in_progress');
    const slot = schedule?.weeks.find((s) => s.week === week) || null;

    return {
      week,
      title: `Week ${week} Quiz`,
      topicTitle: FLAGSHIP_COURSE.weeks[idx]?.title || `Week ${week}`,
      mcqCount,
      numericalCount: numCount,
      totalQuestions: mcqCount + numCount,
      totalMarks: 100,
      durationMinutes: Number(cfg.duration_minutes),
      passingScore: Number(cfg.passing_score),
      requireCamera: Boolean(cfg.require_camera),
      requireFullscreen: Boolean(cfg.require_fullscreen),
      attemptsCount: finished.length,
      bestScorePct: bestPct,
      passed: bestPct != null ? bestPct >= Number(cfg.passing_score) : false,
      lastAttempt: finished[0] ? buildQuizAttemptResult(finished[0], false) : null,
      activeAttempt: active ? buildQuizAttemptResult(active, true) : null,
      releaseAt: slot?.releaseAt.toISOString() || null,
      deadlineAt: slot?.deadlineAt.toISOString() || null,
    };
  });

  // 2. Three Major Examinations (EXACTLY 3 × 180 min)
  const examConfigs = db.prepare(`SELECT * FROM lms_v2_major_exam_configs`).all() as unknown as any[];
  const examCfgMap = new Map<string, any>(examConfigs.map((e) => [e.exam_type, e]));

  const majorExams = VALID_EXAM_TYPES.map((examType) => {
    const def = MAJOR_EXAMS[examType];
    const cfg = examCfgMap.get(examType) || {};
    const attempts = db
      .prepare(`SELECT * FROM lms_v2_major_exam_attempts WHERE user_id = ? AND exam_type = ? ORDER BY started_at DESC`)
      .all(userId, examType) as unknown as any[];
    const active = attempts.find((a) => a.status === 'in_progress');
    const finished = attempts.filter((a) => a.status !== 'in_progress');
    const bestScored = finished.filter((a) => a.pct != null).map((a) => Number(a.pct));
    const bestPct = bestScored.length ? Math.max(...bestScored) : null;
    const passed = finished.some((a) => a.passed === 1);

    // Eligibility: Enrolled + prior reading weeks touched/unlocked (or previous exam cleared)
    const enforceSundayWindow = cfg.enforce_sunday_window == null ? true : Boolean(cfg.enforce_sunday_window);
    const sundayWindow = getSundayExamWindow();
    const eligible = enrolled; // Window enforcement happens cleanly in /start + shown clearly on UI
    const slot = schedule?.weeks.find((s) => s.week === def.afterWeek) || null;

    return {
      examType,
      code: def.code,
      title: cfg.title || def.title,
      afterWeek: def.afterWeek,
      coverageLabel: def.coverageLabel,
      durationMinutes: 180, // Fixed 3-hour formal examination!
      totalMarks: def.totalMarks,
      objectiveMarks: def.objectiveMarks,
      subjectiveMarks: def.subjectiveMarks,
      passingScore: Number(cfg.passing_score ?? def.passingScore),
      maxAttempts: Number(cfg.max_attempts ?? def.maxAttempts),
      scheduledDate: cfg.scheduled_date || (slot ? slot.deadlineAt.toISOString() : null),
      enforceSundayWindow,
      sundayWindow: {
        isOpen: sundayWindow.isOpen,
        nextWindowStart: sundayWindow.nextWindowStart.toISOString(),
        nextWindowEnd: sundayWindow.nextWindowEnd.toISOString(),
        msUntilOpen: sundayWindow.msUntilOpen,
        msUntilClose: sundayWindow.msUntilClose,
        label: sundayWindow.label,
      },
      requireCamera: Boolean(cfg.require_camera ?? 1),
      requireFullscreen: Boolean(cfg.require_fullscreen ?? 1),
      requireSeb: Boolean(cfg.require_seb ?? 0),
      maxFocusWarnings: Number(cfg.max_focus_warnings ?? 3),
      eligible,
      attemptsCount: finished.length,
      bestScorePct: bestPct,
      passed,
      attempts: finished.map((a) => mapMajorExamAttempt(a, false)),
      activeAttempt: active ? mapMajorExamAttempt(active, true) : null,
    };
  });

  // 3. Six Major Projects (EXACTLY 6)
  const projRows = db
    .prepare(`SELECT * FROM lms_v2_project_submissions WHERE user_id = ?`)
    .all(userId) as unknown as any[];
  const projById = new Map<number, any>(projRows.map((p) => [p.project_id, p]));

  const projects = MAJOR_PROJECTS.map((spec: MajorProjectSpec) => {
    const slotStart = schedule?.weeks.find((s) => s.week === spec.startWeek) || null;
    const slotEnd = schedule?.weeks.find((s) => s.week === spec.endWeek) || null;
    const deadlineAt = slotEnd?.deadlineAt || null;
    const isPastDue = Boolean(deadlineAt && Date.now() > deadlineAt.getTime());
    let row = projById.get(spec.id);

    // Auto-mark 0 if enrolled, past endWeek deadline, and unsubmitted
    if (enrolled && isPastDue && (!row || row.status === 'not_started' || row.status === 'in_progress')) {
      const nowIso = new Date().toISOString();
      const autoFeedback = 'Project deadline passed (Sunday 11:59 PM IST). Automatically marked 0.';
      if (!row) {
        db.prepare(`
          INSERT INTO lms_v2_project_submissions (
            id, user_id, project_id, status, marks, max_marks, feedback, evaluated_at, updated_at
          ) VALUES (?, ?, ?, 'evaluated', 0, 100, ?, ?, ?)
        `).run(crypto.randomUUID(), userId, spec.id, autoFeedback, nowIso, nowIso);
      } else {
        db.prepare(`
          UPDATE lms_v2_project_submissions
          SET status = 'evaluated', marks = 0, feedback = ?, evaluated_at = ?, updated_at = ?
          WHERE id = ?
        `).run(autoFeedback, nowIso, nowIso, row.id);
      }
      row = db.prepare(`SELECT * FROM lms_v2_project_submissions WHERE user_id = ? AND project_id = ?`).get(userId, spec.id) as unknown as any;
    }

    return {
      ...spec,
      releaseAt: slotStart?.releaseAt.toISOString() || null,
      deadlineAt: deadlineAt?.toISOString() || null,
      isPastDue,
      submission: row
        ? {
            id: row.id,
            status: row.status,
            notes: row.notes || '',
            githubUrl: row.github_url || '',
            deployUrl: row.deploy_url || '',
            demoUrl: row.demo_url || '',
            fileName: row.file_name || null,
            fileSize: row.file_size != null ? Number(row.file_size) : null,
            fileUrl: row.file_name ? `/api/lms/v2/projects/submissions/${row.id}/file` : null,
            marks: row.marks != null ? Number(row.marks) : null,
            maxMarks: Number(row.max_marks || 100),
            rubricScores: row.rubric_scores_json ? JSON.parse(row.rubric_scores_json) : null,
            feedback: row.feedback || null,
            submittedAt: row.submitted_at || null,
            evaluatedAt: row.evaluated_at || null,
            updatedAt: row.updated_at,
          }
        : null,
    };
  });

  // Weighted Total: Weekly Quizzes 30% + 6 Major Projects 50% + 3 Major Exams 20% = 100%
  const quizAvgPct = weeklyQuizzes.reduce((acc, q) => acc + (q.bestScorePct ?? 0), 0) / 12;
  const projAvgPct =
    projects.reduce((acc, p) => acc + (p.submission?.marks != null ? (p.submission.marks / p.maxMarks) * 100 : 0), 0) / 6;
  const examAvgPct = majorExams.reduce((acc, e) => acc + (e.bestScorePct ?? 0), 0) / 3;

  const quizzesWeighted = Math.round(quizAvgPct * 0.3 * 10) / 10;
  const projectsWeighted = Math.round(projAvgPct * 0.5 * 10) / 10;
  const examsWeighted = Math.round(examAvgPct * 0.2 * 10) / 10;
  const overallWeighted = Math.round((quizzesWeighted + projectsWeighted + examsWeighted) * 10) / 10;

  const totalLessonsRequired = 63;
  const allLessonsCompleted = completedLessons.size >= totalLessonsRequired;
  const allQuizzesAttempted = weeklyQuizzes.every((q) => q.attemptsCount > 0);
  const allQuizzesPassed = weeklyQuizzes.every((q) => q.passed);
  const missedDeadlineProjects = projects
    .filter((p) => {
      const autoZero = p.submission?.marks === 0 && (p.submission?.feedback || '').includes('Automatically marked 0');
      const lateSubmit =
        p.submission?.submittedAt &&
        p.deadlineAt &&
        new Date(p.submission.submittedAt).getTime() > new Date(p.deadlineAt).getTime();
      return autoZero || lateSubmit || (p.isPastDue && !p.submission?.submittedAt);
    })
    .map((p) => p.code);
  const allProjectsOnTime = missedDeadlineProjects.length === 0;
  const allProjectsApproved = projects.every(
    (p) => p.submission && ['accepted', 'evaluated'].includes(p.submission.status) && (p.submission.marks ?? 0) >= 70
  );
  const allMajorExamsPassed = majorExams.every((e) => e.passed);

  const blockers: string[] = [];
  if (!enrolled) blockers.push('Active course enrollment is required.');
  if (!allLessonsCompleted) blockers.push(`Complete all ${totalLessonsRequired} self-reading lessons (${completedLessons.size}/${totalLessonsRequired} done).`);
  if (!allQuizzesPassed) {
    const remainingQ = weeklyQuizzes.filter((q) => !q.passed).length;
    blockers.push(`Pass all 12 weekly quizzes (${12 - remainingQ}/12 passed).`);
  }
  if (!allProjectsOnTime) blockers.push(`Missed/late project deadline(s): ${missedDeadlineProjects.join(', ')}.`);
  if (!allProjectsApproved) {
    const okProj = projects.filter((p) => p.submission && ['accepted', 'evaluated'].includes(p.submission.status) && (p.submission.marks ?? 0) >= 70).length;
    blockers.push(`Get all 6 major projects evaluated & approved ≥70 (${okProj}/6 approved).`);
  }
  if (!allMajorExamsPassed) {
    const okEx = majorExams.filter((e) => e.passed).length;
    blockers.push(`Pass all 3 formal 180-minute Sunday exams (${okEx}/3 passed).`);
  }
  if (overallWeighted < 70) blockers.push(`Reach overall weighted score ≥70% (currently ${overallWeighted}%).`);

  return {
    enrolled,
    bankCounts: getQuizBankCounts(),
    readingCompletedCount: completedLessons.size,
    weeklyQuizzes,
    majorExams,
    projects,
    gradebook: {
      weights: { quizzes: 30, projects: 50, exams: 20 },
      quizAvgPct: Math.round(quizAvgPct * 10) / 10,
      quizzesWeighted,
      projAvgPct: Math.round(projAvgPct * 10) / 10,
      projectsWeighted,
      examAvgPct: Math.round(examAvgPct * 10) / 10,
      examsWeighted,
      overallWeighted,
      passingThreshold: 70,
      totalLessonsRequired,
      allLessonsCompleted,
      allQuizzesAttempted,
      allQuizzesPassed,
      allProjectsOnTime,
      missedDeadlineProjects,
      allProjectsApproved,
      allMajorExamsPassed,
      blockers,
      certificateEligible: blockers.length === 0,
    },
  };
}

export function registerV2AssessmentRoutes(app: Express) {
  ensureV2AssessmentSchema();

  app.get('/api/lms/v2/overview', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    return res.json(computeUserV2Overview(user.id));
  });

  // ---- Safe Exam Browser (.seb) XML Configuration Download ----
  app.get('/api/lms/v2/exams/:examType/seb-config', (req: Request, res: Response) => {
    const examType = req.params.examType as MajorExamType;
    if (!VALID_EXAM_TYPES.includes(examType)) {
      return res.status(400).json({ error: 'Invalid major examination type.' });
    }
    const def = MAJOR_EXAMS[examType];
    const origin = `${req.protocol}://${req.get('host')}`;
    const startUrl = `${origin}/#dashboard/learning`;
    const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>startURL</key>
  <string>${startUrl}</string>
  <key>showTaskBar</key><true/>
  <key>allowSwitchToApplications</key><false/>
  <key>allowQuit</key><true/>
  <key>quitURLConfirm</key><true/>
  <key>browserWindowAllowReload</key><true/>
  <key>enableBrowserWindowToolbar</key><false/>
  <key>examSessionClearCookiesOnStart</key><false/>
  <key>hashedQuitPassword</key><string></string>
  <key>sendBrowserExamKey</key><true/>
  <key>browserViewMode</key><integer>1</integer>
  <key>examTitle</key><string>${def.title} — MaVionix India Private Limited</string>
</dict>
</plist>`;
    res.setHeader('Content-Type', 'application/seb');
    res.setHeader('Content-Disposition', `attachment; filename="mavionix-${examType}.seb"`);
    return res.send(plist);
  });

  // ---- Weekly Quiz Endpoints (12 × 25 Qs: 20 MCQ + 5 Numerical, Configurable Duration) ----
  app.post('/api/lms/v2/quizzes/:week/start', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    if (!isUserEnrolledActive(user.id).enrolled) {
      return res.status(403).json({ error: 'Please enroll to take weekly quizzes.' });
    }
    const week = Number(req.params.week);
    if (!Number.isInteger(week) || week < 1 || week > 12) {
      return res.status(400).json({ error: 'Week must be between 1 and 12.' });
    }
    ensureV2AssessmentSchema();
    autoExpireAttemptsForUser(user.id);
    const db = getDb();

    const cfg = db.prepare(`SELECT * FROM lms_v2_quiz_configs WHERE week = ?`).get(week) as unknown as any;
    const cameraConsent = Boolean(req.body?.cameraConsent);
    if (cfg?.require_camera && !cameraConsent) {
      return res.status(400).json({ error: 'Camera consent and preflight are required before starting this quiz.' });
    }

    const existingOpen = db
      .prepare(`SELECT * FROM lms_v2_quiz_attempts WHERE user_id = ? AND week = ? AND status = 'in_progress' ORDER BY started_at DESC LIMIT 1`)
      .get(user.id, week) as unknown as any;
    if (existingOpen) {
      return res.json({ attempt: buildQuizAttemptResult(existingOpen, true) });
    }

    const pool = getEffectiveQuizPool(week);
    const mcqs = shuffleArray(pool.filter((q) => q.kind === 'mcq')).slice(0, 20);
    const nums = shuffleArray(pool.filter((q) => q.kind === 'numerical')).slice(0, 5);
    const selectedIds = shuffleArray([...mcqs, ...nums]).map((q) => q.id);

    const prevCount = (db
      .prepare(`SELECT COUNT(*) AS c FROM lms_v2_quiz_attempts WHERE user_id = ? AND week = ?`)
      .get(user.id, week) as unknown as { c: number }).c;

    const nowMs = Date.now();
    const durationMin = Math.max(15, Math.min(180, Number(cfg?.duration_minutes ?? 60)));
    const deadlineAt = new Date(nowMs + durationMin * 60 * 1000).toISOString();
    const id = crypto.randomUUID();

    db.prepare(`
      INSERT INTO lms_v2_quiz_attempts (
        id, user_id, week, attempt_number, status, question_ids_json, answers_json,
        started_at, deadline_at, camera_consent
      ) VALUES (?, ?, ?, ?, 'in_progress', ?, '{}', ?, ?, ?)
    `).run(id, user.id, week, prevCount + 1, JSON.stringify(selectedIds), new Date(nowMs).toISOString(), deadlineAt, cameraConsent ? 1 : 0);

    if (cameraConsent) {
      db.prepare(`
        INSERT INTO lms_v2_proctor_events (id, user_id, assessment_kind, attempt_id, event_type, detail, created_at)
        VALUES (?, ?, 'quiz', ?, 'camera_consent', 'Student granted explicit monitoring consent.', ?)
      `).run(crypto.randomUUID(), user.id, id, new Date(nowMs).toISOString());
    }

    const created = db.prepare(`SELECT * FROM lms_v2_quiz_attempts WHERE id = ?`).get(id) as unknown as any;
    return res.status(201).json({ attempt: buildQuizAttemptResult(created, true) });
  });

  app.post('/api/lms/v2/quizzes/attempts/:attemptId/save', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    const db = getDb();
    const row = db
      .prepare(`SELECT * FROM lms_v2_quiz_attempts WHERE id = ? AND user_id = ?`)
      .get(req.params.attemptId, user.id) as unknown as any;
    if (!row) return res.status(404).json({ error: 'Quiz attempt not found.' });
    if (row.status !== 'in_progress') {
      return res.json({ expired: row.status === 'expired', attempt: buildQuizAttemptResult(row, false) });
    }
    const answers = typeof req.body?.answers === 'object' && req.body.answers ? req.body.answers : {};
    if (Date.now() >= new Date(row.deadline_at).getTime()) {
      const finalized = gradeAndFinalizeQuizAttempt(row.id, answers, true);
      return res.json({ expired: true, ...finalized });
    }
    db.prepare(`UPDATE lms_v2_quiz_attempts SET answers_json = ? WHERE id = ?`).run(JSON.stringify(answers), row.id);
    return res.json({ saved: true, savedAt: new Date().toISOString() });
  });

  app.post('/api/lms/v2/quizzes/attempts/:attemptId/event', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    const eventType = String(req.body?.eventType || '');
    if (!VALID_PROCTOR_EVENTS.has(eventType)) return res.status(400).json({ error: 'Invalid event type.' });
    const db = getDb();
    const row = db
      .prepare(`SELECT id FROM lms_v2_quiz_attempts WHERE id = ? AND user_id = ?`)
      .get(req.params.attemptId, user.id) as unknown as { id: string } | undefined;
    if (!row) return res.status(404).json({ error: 'Attempt not found.' });

    const detail = String(req.body?.detail || '').slice(0, 300);
    db.prepare(`
      INSERT INTO lms_v2_proctor_events (id, user_id, assessment_kind, attempt_id, event_type, detail, created_at)
      VALUES (?, ?, 'quiz', ?, ?, ?, ?)
    `).run(crypto.randomUUID(), user.id, row.id, eventType, detail, new Date().toISOString());

    if (eventType !== 'camera_consent' && eventType !== 'seb_check') {
      db.prepare(`UPDATE lms_v2_quiz_attempts SET incidents_count = incidents_count + 1 WHERE id = ?`).run(row.id);
    }
    return res.json({ logged: true });
  });

  app.post('/api/lms/v2/quizzes/attempts/:attemptId/submit', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    const db = getDb();
    const row = db
      .prepare(`SELECT * FROM lms_v2_quiz_attempts WHERE id = ? AND user_id = ?`)
      .get(req.params.attemptId, user.id) as unknown as any;
    if (!row) return res.status(404).json({ error: 'Quiz attempt not found.' });
    const answers = typeof req.body?.answers === 'object' && req.body.answers ? req.body.answers : undefined;
    const isExpired = Date.now() >= new Date(row.deadline_at).getTime();
    const finalized = gradeAndFinalizeQuizAttempt(row.id, answers, isExpired);
    return res.json({ ...finalized, overview: computeUserV2Overview(user.id) });
  });

  // ---- Three Major Examinations (EXACTLY 3 × 180 min) ----
  app.post('/api/lms/v2/exams/:examType/start', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    if (!isUserEnrolledActive(user.id).enrolled) {
      return res.status(403).json({ error: 'Please enroll before starting a major examination.' });
    }
    const examType = req.params.examType as MajorExamType;
    if (!VALID_EXAM_TYPES.includes(examType)) {
      return res.status(400).json({ error: 'Invalid examination type.' });
    }
    ensureV2AssessmentSchema();
    autoExpireAttemptsForUser(user.id);
    const db = getDb();
    const cfg = db.prepare(`SELECT * FROM lms_v2_major_exam_configs WHERE exam_type = ?`).get(examType) as unknown as any;

    const cameraConsent = Boolean(req.body?.cameraConsent);
    const sebDetected = Boolean(req.body?.sebDetected);
    if (cfg?.require_camera && !cameraConsent) {
      return res.status(400).json({ error: 'Explicit student monitoring consent and camera preflight are required.' });
    }
    if (cfg?.require_seb && !sebDetected) {
      return res.status(403).json({ error: 'This examination requires Safe Exam Browser. Download the .seb config first.' });
    }

    const existingOpen = db
      .prepare(`SELECT * FROM lms_v2_major_exam_attempts WHERE user_id = ? AND exam_type = ? AND status = 'in_progress' ORDER BY started_at DESC LIMIT 1`)
      .get(user.id, examType) as unknown as any;
    if (existingOpen) {
      return res.json({ attempt: mapMajorExamAttempt(existingOpen, true), resumed: true });
    }

    // Enforce Sunday 10:00 AM – 1:00 PM IST (3-hour) live exam window when enabled
    const enforceSunday = cfg?.enforce_sunday_window == null ? true : Boolean(cfg.enforce_sunday_window);
    const sundayWin = getSundayExamWindow();
    if (enforceSunday && !sundayWin.isOpen) {
      return res.status(403).json({
        error: `Formal examinations run strictly on Sundays from 10:00 AM to 1:00 PM IST (3 hours). Next window opens ${formatIstDateTime(sundayWin.nextWindowStart)}.`,
        code: 'EXAM_WINDOW_CLOSED',
        nextWindowStart: sundayWin.nextWindowStart.toISOString(),
        nextWindowEnd: sundayWin.nextWindowEnd.toISOString(),
      });
    }

    const finishedCount = (db
      .prepare(`SELECT COUNT(*) AS c FROM lms_v2_major_exam_attempts WHERE user_id = ? AND exam_type = ? AND status != 'in_progress'`)
      .get(user.id, examType) as unknown as { c: number }).c;
    const maxAttempts = Number(cfg?.max_attempts ?? MAJOR_EXAMS[examType].maxAttempts);
    if (finishedCount >= maxAttempts) {
      return res.status(403).json({ error: `Maximum attempts (${maxAttempts}) already reached for this examination.` });
    }

    const def = MAJOR_EXAMS[examType];
    const objectiveQs = shuffleArray(def.questions.filter((q) => q.kind === 'mcq' || q.kind === 'numerical'));
    const subjectiveQs = def.questions.filter((q) => q.kind !== 'mcq' && q.kind !== 'numerical');
    const qIds = [...objectiveQs, ...subjectiveQs].map((q) => q.id);

    const nowMs = Date.now();
    // Exact 180-minute deadline, capped at Sunday 1:00 PM IST closing bell when Sunday window is enforced
    const maxDeadlineMs = enforceSunday && sundayWin.isOpen
      ? Math.min(nowMs + 180 * 60 * 1000, sundayWin.windowEnd.getTime())
      : nowMs + 180 * 60 * 1000;
    const deadlineAt = new Date(maxDeadlineMs).toISOString();
    const id = crypto.randomUUID();
    db.prepare(`
      INSERT INTO lms_v2_major_exam_attempts (
        id, user_id, exam_type, attempt_number, status, question_ids_json, answers_json,
        started_at, deadline_at, objective_max, subjective_max, total_max, camera_consent, seb_detected
      ) VALUES (?, ?, ?, ?, 'in_progress', ?, '{}', ?, ?, ?, ?, 100, ?, ?)
    `).run(
      id,
      user.id,
      examType,
      finishedCount + 1,
      JSON.stringify(qIds),
      new Date(nowMs).toISOString(),
      deadlineAt,
      def.objectiveMarks,
      def.subjectiveMarks,
      cameraConsent ? 1 : 0,
      sebDetected ? 1 : 0
    );

    db.prepare(`
      INSERT INTO lms_v2_proctor_events (id, user_id, assessment_kind, attempt_id, event_type, detail, created_at)
      VALUES (?, ?, 'major_exam', ?, 'camera_consent', ?, ?)
    `).run(
      crypto.randomUUID(),
      user.id,
      id,
      `Consent given. SEB detected: ${sebDetected ? 'yes' : 'no'}.`,
      new Date(nowMs).toISOString()
    );

    const created = db.prepare(`SELECT * FROM lms_v2_major_exam_attempts WHERE id = ?`).get(id) as unknown as any;
    return res.status(201).json({ attempt: mapMajorExamAttempt(created, true) });
  });

  app.post('/api/lms/v2/exams/attempts/:attemptId/save', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    const db = getDb();
    const row = db
      .prepare(`SELECT * FROM lms_v2_major_exam_attempts WHERE id = ? AND user_id = ?`)
      .get(req.params.attemptId, user.id) as unknown as any;
    if (!row) return res.status(404).json({ error: 'Exam attempt not found.' });
    if (row.status !== 'in_progress') {
      return res.json({ expired: true, attempt: mapMajorExamAttempt(row, false) });
    }
    let parsedBody: any = req.body;
    if (typeof parsedBody === 'string') {
      try {
        parsedBody = JSON.parse(parsedBody);
      } catch {
        parsedBody = {};
      }
    }
    const answers = typeof parsedBody?.answers === 'object' && parsedBody.answers ? parsedBody.answers : {};
    if (Date.now() >= new Date(row.deadline_at).getTime()) {
      const attempt = gradeAndFinalizeMajorExamAttempt(row.id, answers, true);
      return res.json({ expired: true, attempt });
    }
    db.prepare(`UPDATE lms_v2_major_exam_attempts SET answers_json = ? WHERE id = ?`).run(JSON.stringify(answers), row.id);
    return res.json({ saved: true, savedAt: new Date().toISOString() });
  });

  app.post('/api/lms/v2/exams/attempts/:attemptId/event', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    const eventType = String(req.body?.eventType || '');
    if (!VALID_PROCTOR_EVENTS.has(eventType)) return res.status(400).json({ error: 'Invalid event type.' });
    const db = getDb();
    const row = db
      .prepare(`SELECT id FROM lms_v2_major_exam_attempts WHERE id = ? AND user_id = ?`)
      .get(req.params.attemptId, user.id) as unknown as { id: string } | undefined;
    if (!row) return res.status(404).json({ error: 'Exam attempt not found.' });

    db.prepare(`
      INSERT INTO lms_v2_proctor_events (id, user_id, assessment_kind, attempt_id, event_type, detail, created_at)
      VALUES (?, ?, 'major_exam', ?, ?, ?, ?)
    `).run(crypto.randomUUID(), user.id, row.id, eventType, String(req.body?.detail || '').slice(0, 300), new Date().toISOString());

    if (eventType !== 'camera_consent' && eventType !== 'seb_check') {
      db.prepare(`
        UPDATE lms_v2_major_exam_attempts
        SET incidents_count = incidents_count + 1,
            proctor_review_status = CASE WHEN incidents_count + 1 >= 3 THEN 'flagged' ELSE proctor_review_status END
        WHERE id = ?
      `).run(row.id);
    }
    return res.json({ logged: true });
  });

  app.post('/api/lms/v2/exams/attempts/:attemptId/submit', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    const db = getDb();
    const row = db
      .prepare(`SELECT * FROM lms_v2_major_exam_attempts WHERE id = ? AND user_id = ?`)
      .get(req.params.attemptId, user.id) as unknown as any;
    if (!row) return res.status(404).json({ error: 'Exam attempt not found.' });
    const answers = typeof req.body?.answers === 'object' && req.body.answers ? req.body.answers : undefined;
    const isExpired = Date.now() >= new Date(row.deadline_at).getTime();
    const attempt = gradeAndFinalizeMajorExamAttempt(row.id, answers, isExpired);
    return res.json({ attempt, overview: computeUserV2Overview(user.id) });
  });

  // ---- Six Major Projects Endpoints ----
  app.post('/api/lms/v2/projects/:projectId/save', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    const { enrolled, enrolledAt } = isUserEnrolledActive(user.id);
    if (!enrolled || !enrolledAt) {
      return res.status(403).json({ error: 'Please enroll before submitting projects.' });
    }
    const projectId = Number(req.params.projectId);
    const spec = MAJOR_PROJECTS.find((p) => p.id === projectId);
    if (!spec) return res.status(400).json({ error: 'Project ID must be between 1 and 6.' });

    const schedule = getCourseSchedule(enrolledAt, Date.now(), 12);
    const slotEnd = schedule.weeks.find((s) => s.week === spec.endWeek);
    if (slotEnd && Date.now() > slotEnd.deadlineAt.getTime()) {
      return res.status(403).json({
        error: 'Project submission deadline has passed (Sunday 11:59 PM IST). Late submissions are locked and missed projects are marked 0.',
        code: 'DEADLINE_PASSED',
        overview: computeUserV2Overview(user.id),
      });
    }

    const mode: 'draft' | 'submit' = req.body?.mode === 'submit' ? 'submit' : 'draft';
    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 6000) : '';
    const githubUrl = typeof req.body?.githubUrl === 'string' ? req.body.githubUrl.trim() : '';
    const deployUrl = typeof req.body?.deployUrl === 'string' ? req.body.deployUrl.trim() : '';
    const demoUrl = typeof req.body?.demoUrl === 'string' ? req.body.demoUrl.trim() : '';

    if (!isValidHttpUrl(githubUrl) || !isValidHttpUrl(deployUrl) || !isValidHttpUrl(demoUrl)) {
      return res.status(400).json({ error: 'URLs must start with http:// or https://.' });
    }

    let uploaded: { fileName: string; filePath: string; fileSize: number; fileMime: string } | null = null;
    if (req.body?.fileDataUrl && req.body?.fileName) {
      const saved = saveBase64ProjectFile(req.body.fileName, req.body.fileDataUrl);
      if (saved.ok === false) return res.status(400).json({ error: saved.error });
      uploaded = saved.file;
    }

    const db = getDb();
    const existing = db
      .prepare(`SELECT * FROM lms_v2_project_submissions WHERE user_id = ? AND project_id = ?`)
      .get(user.id, projectId) as unknown as any;

    if (mode === 'submit' && !notes && !githubUrl && !deployUrl && !demoUrl && !uploaded && !existing?.file_path) {
      return res.status(400).json({ error: 'Attach a file or provide a GitHub / deployment / demo link or notes before submitting.' });
    }

    const id = existing?.id || crypto.randomUUID();
    const now = new Date().toISOString();
    const nextStatus = mode === 'submit' ? 'submitted' : 'in_progress';
    const submittedAt = mode === 'submit' ? now : existing?.submitted_at || null;

    db.prepare(`
      INSERT INTO lms_v2_project_submissions (
        id, user_id, project_id, status, notes, github_url, deploy_url, demo_url,
        file_name, file_path, file_size, file_mime, max_marks, submitted_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 100, ?, ?)
      ON CONFLICT(user_id, project_id) DO UPDATE SET
        status = excluded.status,
        notes = excluded.notes,
        github_url = excluded.github_url,
        deploy_url = excluded.deploy_url,
        demo_url = excluded.demo_url,
        file_name = COALESCE(excluded.file_name, lms_v2_project_submissions.file_name),
        file_path = COALESCE(excluded.file_path, lms_v2_project_submissions.file_path),
        file_size = COALESCE(excluded.file_size, lms_v2_project_submissions.file_size),
        file_mime = COALESCE(excluded.file_mime, lms_v2_project_submissions.file_mime),
        submitted_at = COALESCE(excluded.submitted_at, lms_v2_project_submissions.submitted_at),
        updated_at = excluded.updated_at
    `).run(
      id, user.id, projectId, nextStatus, notes, githubUrl, deployUrl, demoUrl,
      uploaded?.fileName ?? null, uploaded?.filePath ?? null, uploaded?.fileSize ?? null, uploaded?.fileMime ?? null,
      submittedAt, now
    );

    db.prepare(`
      INSERT INTO lms_v2_project_revisions (
        id, submission_id, user_id, project_id, status, notes, github_url, deploy_url, demo_url, file_name, actor, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(crypto.randomUUID(), id, user.id, projectId, nextStatus, notes, githubUrl, deployUrl, demoUrl, uploaded?.fileName ?? existing?.file_name ?? null, user.email, now);

    if (mode === 'submit') {
      createNotification({
        roleTarget: 'instructor',
        title: `Project ${spec.code} Submitted`,
        message: `${user.name} submitted "${spec.title}" for evaluation.`,
        type: 'assignment',
        link: '#dashboard/admin',
      });
    }

    return res.json(computeUserV2Overview(user.id));
  });

  app.get('/api/lms/v2/projects/submissions/:id/file', (req: Request, res: Response) => {
    const user = parseSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in.' });
    const row = getDb()
      .prepare(`SELECT * FROM lms_v2_project_submissions WHERE id = ?`)
      .get(req.params.id) as unknown as any;
    if (!row || !row.file_path) return res.status(404).json({ error: 'File not found.' });
    if (row.user_id !== user.id && user.role !== 'admin' && user.role !== 'instructor') {
      return res.status(403).json({ error: 'Access denied.' });
    }
    const resolved = path.resolve(PROJECT_UPLOAD_DIR, path.basename(row.file_path));
    if (!resolved.startsWith(PROJECT_UPLOAD_DIR) || !fs.existsSync(resolved)) {
      return res.status(404).json({ error: 'Stored file missing.' });
    }
    res.setHeader('Content-Type', row.file_mime || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${path.basename(row.file_name || 'project-file')}"`);
    return res.sendFile(resolved);
  });

  // ---- Administrator / Instructor Controls ----
  const requireStaff = (req: Request, res: Response): UserRow | null => {
    const u = parseSessionUser(req);
    if (!u) { res.status(401).json({ error: 'Please sign in.' }); return null; }
    if (u.role !== 'admin' && u.role !== 'instructor') {
      res.status(403).json({ error: 'Administrator or instructor privileges required.' });
      return null;
    }
    return u;
  };

  app.get('/api/lms/v2/admin/overview', (req: Request, res: Response) => {
    if (!requireStaff(req, res)) return;
    ensureV2AssessmentSchema();
    const db = getDb();
    const quizConfigs = db.prepare(`SELECT * FROM lms_v2_quiz_configs ORDER BY week ASC`).all() as unknown as any[];
    const examConfigs = db.prepare(`SELECT * FROM lms_v2_major_exam_configs ORDER BY after_week ASC`).all() as unknown as any[];
    const customQuestions = db.prepare(`SELECT id, week, kind, marks, topic, prompt, unit, is_active FROM lms_v2_quiz_questions ORDER BY created_at DESC LIMIT 100`).all() as unknown as any[];
    const majorAttempts = db.prepare(`
      SELECT a.*, u.name AS learner_name, u.email AS learner_email
      FROM lms_v2_major_exam_attempts a JOIN users u ON u.id = a.user_id
      ORDER BY a.started_at DESC LIMIT 100
    `).all() as unknown as any[];
    const incidents = db.prepare(`
      SELECT e.*, u.name AS learner_name, u.email AS learner_email
      FROM lms_v2_proctor_events e JOIN users u ON u.id = e.user_id
      WHERE e.event_type NOT IN ('camera_consent','seb_check')
      ORDER BY e.created_at DESC LIMIT 200
    `).all() as unknown as any[];
    const projectSubs = db.prepare(`
      SELECT s.*, u.name AS learner_name, u.email AS learner_email
      FROM lms_v2_project_submissions s JOIN users u ON u.id = s.user_id
      ORDER BY s.updated_at DESC LIMIT 150
    `).all() as unknown as any[];

    return res.json({
      bankCounts: getQuizBankCounts(),
      quizConfigs,
      examConfigs,
      customQuestions,
      majorAttempts: majorAttempts.map((a) => ({
        ...mapMajorExamAttempt(a, false),
        learnerName: a.learner_name,
        learnerEmail: a.learner_email,
      })),
      incidents,
      projectSubmissions: projectSubs.map((s) => ({
        id: s.id,
        userId: s.user_id,
        learnerName: s.learner_name,
        learnerEmail: s.learner_email,
        projectId: s.project_id,
        projectTitle: MAJOR_PROJECTS.find((p) => p.id === s.project_id)?.title || `Project ${s.project_id}`,
        status: s.status,
        notes: s.notes,
        githubUrl: s.github_url,
        deployUrl: s.deploy_url,
        demoUrl: s.demo_url,
        fileName: s.file_name,
        fileUrl: s.file_name ? `/api/lms/v2/projects/submissions/${s.id}/file` : null,
        marks: s.marks != null ? Number(s.marks) : null,
        maxMarks: Number(s.max_marks || 100),
        feedback: s.feedback,
        submittedAt: s.submitted_at,
        evaluatedAt: s.evaluated_at,
      })),
    });
  });

  app.patch('/api/lms/v2/admin/quizzes/:week/config', (req: Request, res: Response) => {
    const actor = requireStaff(req, res);
    if (!actor) return;
    if (actor.role !== 'admin') return res.status(403).json({ error: 'Admin only.' });
    const week = Number(req.params.week);
    if (!Number.isInteger(week) || week < 1 || week > 12) return res.status(400).json({ error: 'Invalid week.' });
    const durationMinutes = Math.max(15, Math.min(180, Number(req.body?.durationMinutes ?? 60)));
    const passingScore = Math.max(40, Math.min(100, Number(req.body?.passingScore ?? 70)));
    const requireCamera = req.body?.requireCamera ? 1 : 0;
    const requireFullscreen = req.body?.requireFullscreen ? 1 : 0;

    getDb().prepare(`
      UPDATE lms_v2_quiz_configs
      SET duration_minutes = ?, passing_score = ?, require_camera = ?, require_fullscreen = ?, updated_at = ?
      WHERE week = ?
    `).run(durationMinutes, passingScore, requireCamera, requireFullscreen, new Date().toISOString(), week);

    logAudit({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'quiz_config_updated',
      targetType: 'quiz_config',
      targetId: `w${week}`,
      details: { durationMinutes, passingScore, requireCamera, requireFullscreen },
    });
    return res.json({ updated: true });
  });

  app.post('/api/lms/v2/admin/quizzes/:week/questions', (req: Request, res: Response) => {
    const actor = requireStaff(req, res);
    if (!actor) return;
    if (actor.role !== 'admin') return res.status(403).json({ error: 'Admin only.' });
    const week = Number(req.params.week);
    if (!Number.isInteger(week) || week < 1 || week > 12) return res.status(400).json({ error: 'Invalid week.' });
    const kind = req.body?.kind === 'numerical' ? 'numerical' : 'mcq';
    const prompt = String(req.body?.prompt || '').trim();
    const topic = String(req.body?.topic || 'General').trim();
    const explanation = String(req.body?.explanation || '').trim();
    if (prompt.length < 10) return res.status(400).json({ error: 'Question prompt must be at least 10 characters.' });

    const id = `custom-w${week}-${crypto.randomUUID().slice(0, 8)}`;
    const marks = kind === 'mcq' ? Number(req.body?.marks ?? 2) : Number(req.body?.marks ?? 12);
    const options = kind === 'mcq' && Array.isArray(req.body?.options) ? req.body.options.map((o: any) => String(o).trim()).slice(0, 4) : null;
    if (kind === 'mcq' && (!options || options.length !== 4 || options.some((o: string) => !o))) {
      return res.status(400).json({ error: 'MCQ requires exactly 4 non-empty options.' });
    }
    const correctIndex = kind === 'mcq' ? Math.max(0, Math.min(3, Number(req.body?.correctIndex ?? 0))) : null;
    const correctValue = kind === 'numerical' ? Number(req.body?.correctValue) : null;
    if (kind === 'numerical' && !Number.isFinite(correctValue)) {
      return res.status(400).json({ error: 'Numerical question requires a valid numeric answer.' });
    }
    const tolerance = kind === 'numerical' ? Math.max(0, Number(req.body?.tolerance ?? 0.01)) : null;
    const unit = kind === 'numerical' ? String(req.body?.unit || '').trim().slice(0, 24) : null;

    getDb().prepare(`
      INSERT INTO lms_v2_quiz_questions (
        id, week, kind, marks, topic, prompt, options_json, correct_index,
        correct_value, tolerance, unit, explanation, is_active, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `).run(id, week, kind, marks, topic, prompt, options ? JSON.stringify(options) : null, correctIndex, correctValue, tolerance, unit, explanation || 'Added by administrator.', new Date().toISOString());

    return res.status(201).json({ id, created: true });
  });

  app.patch('/api/lms/v2/admin/exams/:examType/config', (req: Request, res: Response) => {
    const actor = requireStaff(req, res);
    if (!actor) return;
    if (actor.role !== 'admin') return res.status(403).json({ error: 'Admin only.' });
    const examType = req.params.examType as MajorExamType;
    if (!VALID_EXAM_TYPES.includes(examType)) return res.status(400).json({ error: 'Invalid exam type.' });

    const passingScore = Math.max(40, Math.min(100, Number(req.body?.passingScore ?? 70)));
    const maxAttempts = Math.max(1, Math.min(5, Number(req.body?.maxAttempts ?? 2)));
    const scheduledDate = req.body?.scheduledDate ? String(req.body.scheduledDate).trim() : null;
    const requireCamera = req.body?.requireCamera ? 1 : 0;
    const requireFullscreen = req.body?.requireFullscreen ? 1 : 0;
    const requireSeb = req.body?.requireSeb ? 1 : 0;
    const enforceSundayWindow = req.body?.enforceSundayWindow === false ? 0 : 1;
    const maxFocusWarnings = Math.max(1, Math.min(10, Number(req.body?.maxFocusWarnings ?? 3)));

    // Duration stays locked at EXACTLY 180 minutes per specification!
    getDb().prepare(`
      UPDATE lms_v2_major_exam_configs
      SET duration_minutes = 180, passing_score = ?, max_attempts = ?, scheduled_date = ?,
          require_camera = ?, require_fullscreen = ?, require_seb = ?, enforce_sunday_window = ?,
          max_focus_warnings = ?, updated_at = ?
      WHERE exam_type = ?
    `).run(passingScore, maxAttempts, scheduledDate, requireCamera, requireFullscreen, requireSeb, enforceSundayWindow, maxFocusWarnings, new Date().toISOString(), examType);

    return res.json({ updated: true, durationMinutes: 180, enforceSundayWindow: Boolean(enforceSundayWindow) });
  });

  app.post('/api/lms/v2/admin/exams/attempts/:attemptId/grade', (req: Request, res: Response) => {
    const actor = requireStaff(req, res);
    if (!actor) return;
    const db = getDb();
    const row = db.prepare(`SELECT * FROM lms_v2_major_exam_attempts WHERE id = ?`).get(req.params.attemptId) as unknown as any;
    if (!row) return res.status(404).json({ error: 'Attempt not found.' });
    const subjScore = Math.max(0, Math.min(Number(row.subjective_max || 60), Number(req.body?.subjectiveScore ?? 0)));
    const feedback = String(req.body?.feedback || '').trim().slice(0, 2000);
    const totalScore = Math.round((Number(row.objective_score || 0) + subjScore) * 10) / 10;
    const pct = Math.round((totalScore / Number(row.total_max || 100)) * 1000) / 10;
    const cfg = db.prepare(`SELECT passing_score FROM lms_v2_major_exam_configs WHERE exam_type = ?`).get(row.exam_type) as unknown as { passing_score: number } | undefined;
    const passed = pct >= (cfg?.passing_score ?? 70) ? 1 : 0;

    db.prepare(`
      UPDATE lms_v2_major_exam_attempts
      SET status = 'evaluated', subjective_score = ?, total_score = ?, pct = ?, passed = ?, feedback = ?
      WHERE id = ?
    `).run(subjScore, totalScore, pct, passed, feedback, row.id);

    createNotification({
      userId: row.user_id,
      roleTarget: 'student',
      title: `${MAJOR_EXAMS[row.exam_type as MajorExamType].title} Graded`,
      message: `Your result is published: ${totalScore}/100 (${pct}%).`,
      type: 'exam',
      link: '#my-learning',
    });

    return res.json({ updated: true, totalScore, pct, passed: Boolean(passed) });
  });

  app.post('/api/lms/v2/admin/incidents/:attemptId/review', (req: Request, res: Response) => {
    const actor = requireStaff(req, res);
    if (!actor) return;
    const status = ['clear', 'flagged', 'reviewed'].includes(req.body?.status) ? req.body.status : 'reviewed';
    const notes = String(req.body?.notes || '').trim().slice(0, 1000);
    getDb().prepare(`
      UPDATE lms_v2_major_exam_attempts
      SET proctor_review_status = ?, proctor_notes = ?
      WHERE id = ?
    `).run(status, notes, req.params.attemptId);
    return res.json({ updated: true });
  });

  app.post('/api/lms/v2/admin/projects/:submissionId/review', (req: Request, res: Response) => {
    const actor = requireStaff(req, res);
    if (!actor) return;
    const status = String(req.body?.status || 'evaluated');
    if (!VALID_PROJECT_STATUSES.has(status)) return res.status(400).json({ error: 'Invalid status.' });
    const db = getDb();
    const row = db.prepare(`SELECT * FROM lms_v2_project_submissions WHERE id = ?`).get(req.params.submissionId) as unknown as any;
    if (!row) return res.status(404).json({ error: 'Project submission not found.' });
    const marks = req.body?.marks !== undefined && req.body?.marks !== '' ? Math.max(0, Math.min(100, Number(req.body.marks))) : row.marks;
    const feedback = String(req.body?.feedback || '').trim().slice(0, 3000);
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE lms_v2_project_submissions
      SET status = ?, marks = ?, feedback = ?, evaluated_at = ?, updated_at = ?
      WHERE id = ?
    `).run(status, marks, feedback, now, now, row.id);

    db.prepare(`
      INSERT INTO lms_v2_project_revisions (
        id, submission_id, user_id, project_id, status, notes, github_url, deploy_url, demo_url, file_name, marks, feedback, actor, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(crypto.randomUUID(), row.id, row.user_id, row.project_id, status, row.notes, row.github_url, row.deploy_url, row.demo_url, row.file_name, marks, feedback, actor.email, now);

    createNotification({
      userId: row.user_id,
      roleTarget: 'student',
      title: `Project P${row.project_id} Reviewed`,
      message: `Status: ${status}${marks != null ? ` · Marks: ${marks}/100` : ''}.`,
      type: 'assignment',
      link: '#my-learning',
    });

    return res.json({ updated: true });
  });
}

import { DatabaseSync } from 'node:sqlite';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface NotificationPreferences {
  courseUpdates: boolean;
  productNews: boolean;
  weeklyDigest: boolean;
}

export interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string | null;
  salt: string | null;
  provider: 'local' | 'google';
  google_sub: string | null;
  avatar_url: string | null;
  email_verified: number;
  phone: string | null;
  headline: string | null;
  company: string | null;
  location: string | null;
  bio: string | null;
  learning_goal: string | null;
  notifications_json: string | null;
  date_of_birth: string | null;
  gender: string | null;
  linkedin_url: string | null;
  website_url: string | null;
  address: string | null;
  country: string | null;
  skills: string | null;
  role: 'student' | 'instructor' | 'admin';
  created_at: string;
  last_login_at: string | null;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  provider: 'local' | 'google';
  avatarUrl: string | null;
  emailVerified: boolean;
  phone: string | null;
  headline: string | null;
  company: string | null;
  location: string | null;
  bio: string | null;
  learningGoal: string | null;
  notifications: NotificationPreferences;
  dateOfBirth: string | null;
  gender: string | null;
  linkedinUrl: string | null;
  websiteUrl: string | null;
  address: string | null;
  country: string | null;
  skills: string | null;
  role: 'student' | 'instructor' | 'admin';
  createdAt: string;
  lastLoginAt: string | null;
}

export interface CourseProgressEntry {
  enrolled: boolean;
  completedLessons: string[];
  lastLessonId?: string;
  updatedAt: string;
}

export type CourseProgressMap = Record<string, CourseProgressEntry>;

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const SQLITE_DB_PATH = path.join(DATA_DIR, 'mavionix.db');
const LEGACY_USERS_JSON = path.join(DATA_DIR, 'users.json');

let dbInstance: DatabaseSync | null = null;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  ensureDataDir();

  const db = new DatabaseSync(SQLITE_DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT,
      salt TEXT,
      provider TEXT NOT NULL DEFAULT 'local' CHECK (provider IN ('local', 'google')),
      google_sub TEXT UNIQUE,
      avatar_url TEXT,
      email_verified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      last_login_at TEXT
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS course_progress (
      user_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      enrolled INTEGER NOT NULL DEFAULT 1,
      completed_lessons_json TEXT NOT NULL DEFAULT '[]',
      last_lesson_id TEXT,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, course_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS auth_audit_log (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      event TEXT NOT NULL,
      provider TEXT NOT NULL,
      email TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS email_otps (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      purpose TEXT NOT NULL CHECK (purpose IN ('signup', 'login')),
      code_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      pending_name TEXT,
      pending_password_hash TEXT,
      pending_salt TEXT,
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      last_sent_at INTEGER NOT NULL,
      consumed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS email_change_otps (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      new_email TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      last_sent_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
    CREATE INDEX IF NOT EXISTS idx_progress_user_id ON course_progress(user_id);
    CREATE INDEX IF NOT EXISTS idx_audit_email ON auth_audit_log(email);
    CREATE INDEX IF NOT EXISTS idx_otps_email_purpose ON email_otps(email, purpose);
    CREATE INDEX IF NOT EXISTS idx_email_change_user ON email_change_otps(user_id);
  `);

  ensureUserProfileColumns(db);
  migrateLegacyUsersJson(db);
  purgeExpiredSessions(db);
  dbInstance = db;
  return db;
}

function ensureUserProfileColumns(db: DatabaseSync) {
  const existingCols = new Set(
    (db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>).map((c) => c.name)
  );
  const additions: Array<[string, string]> = [
    ['phone', 'TEXT'],
    ['headline', 'TEXT'],
    ['company', 'TEXT'],
    ['location', 'TEXT'],
    ['bio', 'TEXT'],
    ['learning_goal', 'TEXT'],
    ['notifications_json', 'TEXT'],
    ['date_of_birth', 'TEXT'],
    ['gender', 'TEXT'],
    ['linkedin_url', 'TEXT'],
    ['website_url', 'TEXT'],
    ['address', 'TEXT'],
    ['country', 'TEXT'],
    ['skills', 'TEXT'],
    ['role', "TEXT NOT NULL DEFAULT 'student'"],
  ];
  for (const [col, def] of additions) {
    if (!existingCols.has(col)) {
      db.exec(`ALTER TABLE users ADD COLUMN ${col} ${def};`);
    }
  }
}

function migrateLegacyUsersJson(db: DatabaseSync) {
  if (!fs.existsSync(LEGACY_USERS_JSON)) return;
  try {
    const raw = JSON.parse(fs.readFileSync(LEGACY_USERS_JSON, 'utf8'));
    const users = Array.isArray(raw?.users) ? raw.users : [];
    const progress = raw?.progress && typeof raw.progress === 'object' ? raw.progress : {};

    const insertUser = db.prepare(`
      INSERT OR IGNORE INTO users (
        id, name, email, password_hash, salt, provider, google_sub, avatar_url, email_verified, created_at, last_login_at
      ) VALUES (?, ?, ?, ?, ?, 'local', NULL, NULL, 0, ?, NULL)
    `);

    const insertProgress = db.prepare(`
      INSERT OR IGNORE INTO course_progress (
        user_id, course_id, enrolled, completed_lessons_json, last_lesson_id, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (const u of users) {
      if (!u?.id || !u?.email) continue;
      insertUser.run(
        String(u.id),
        String(u.name || 'Learner'),
        String(u.email).trim().toLowerCase(),
        u.passwordHash ? String(u.passwordHash) : null,
        u.salt ? String(u.salt) : null,
        String(u.createdAt || new Date().toISOString())
      );

      const userProg = progress[u.id];
      if (userProg && typeof userProg === 'object') {
        for (const [courseId, entry] of Object.entries<any>(userProg)) {
          insertProgress.run(
            String(u.id),
            String(courseId),
            entry?.enrolled === false ? 0 : 1,
            JSON.stringify(Array.isArray(entry?.completedLessons) ? entry.completedLessons : []),
            entry?.lastLessonId ? String(entry.lastLessonId) : null,
            String(entry?.updatedAt || new Date().toISOString())
          );
        }
      }
    }
  } catch {
    // Ignore malformed legacy file
  }
}

export function purgeExpiredSessions(db = getDb()) {
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

const DEFAULT_NOTIFICATIONS: NotificationPreferences = {
  courseUpdates: true,
  productNews: false,
  weeklyDigest: true,
};

function parseNotifications(raw: string | null): NotificationPreferences {
  if (!raw) return { ...DEFAULT_NOTIFICATIONS };
  try {
    const parsed = JSON.parse(raw);
    return {
      courseUpdates: typeof parsed?.courseUpdates === 'boolean' ? parsed.courseUpdates : true,
      productNews: typeof parsed?.productNews === 'boolean' ? parsed.productNews : false,
      weeklyDigest: typeof parsed?.weeklyDigest === 'boolean' ? parsed.weeklyDigest : true,
    };
  } catch {
    return { ...DEFAULT_NOTIFICATIONS };
  }
}

function resolveRole(row: UserRow): 'student' | 'instructor' | 'admin' {
  const adminList = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (row.role === 'admin' || adminList.includes(row.email.toLowerCase())) return 'admin';
  const instructorList = (process.env.INSTRUCTOR_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (row.role === 'instructor' || instructorList.includes(row.email.toLowerCase())) return 'instructor';
  return 'student';
}

export function updateUserRole(userId: string, role: 'student' | 'instructor' | 'admin') {
  getDb().prepare('UPDATE users SET role = ? WHERE id = ?').run(role, userId);
}

export function deleteOtherSessions(userId: string, keepToken: string) {
  const keepHash = keepToken ? hashSessionToken(keepToken) : '';
  if (keepHash) {
    getDb().prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(userId, keepHash);
  } else {
    getDb().prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
  }
}

export function countActiveSessions(userId: string): number {
  const row = getDb()
    .prepare('SELECT COUNT(*) as c FROM sessions WHERE user_id = ? AND expires_at >= ?')
    .get(userId, Date.now()) as { c: number } | undefined;
  return Number(row?.c || 0);
}

export function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    provider: row.provider,
    avatarUrl: row.avatar_url,
    emailVerified: Boolean(row.email_verified),
    phone: row.phone ?? null,
    headline: row.headline ?? null,
    company: row.company ?? null,
    location: row.location ?? null,
    bio: row.bio ?? null,
    learningGoal: row.learning_goal ?? null,
    notifications: parseNotifications(row.notifications_json),
    dateOfBirth: row.date_of_birth ?? null,
    gender: row.gender ?? null,
    linkedinUrl: row.linkedin_url ?? null,
    websiteUrl: row.website_url ?? null,
    address: row.address ?? null,
    country: row.country ?? null,
    skills: row.skills ?? null,
    role: resolveRole(row),
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at ?? null,
  };
}

export function updateUserProfile(
  userId: string,
  params: {
    name?: string;
    phone?: string | null;
    headline?: string | null;
    company?: string | null;
    location?: string | null;
    bio?: string | null;
    learningGoal?: string | null;
    avatarUrl?: string | null;
    dateOfBirth?: string | null;
    gender?: string | null;
    linkedinUrl?: string | null;
    websiteUrl?: string | null;
    address?: string | null;
    country?: string | null;
    skills?: string | null;
    notifications?: Partial<NotificationPreferences>;
  }
): UserRow | null {
  const existing = findUserById(userId);
  if (!existing) return null;

  const currentPrefs = parseNotifications(existing.notifications_json);
  const nextPrefs: NotificationPreferences = {
    courseUpdates:
      typeof params.notifications?.courseUpdates === 'boolean'
        ? params.notifications.courseUpdates
        : currentPrefs.courseUpdates,
    productNews:
      typeof params.notifications?.productNews === 'boolean'
        ? params.notifications.productNews
        : currentPrefs.productNews,
    weeklyDigest:
      typeof params.notifications?.weeklyDigest === 'boolean'
        ? params.notifications.weeklyDigest
        : currentPrefs.weeklyDigest,
  };

  getDb()
    .prepare(`
      UPDATE users
      SET name = ?,
          phone = ?,
          headline = ?,
          company = ?,
          location = ?,
          bio = ?,
          learning_goal = ?,
          avatar_url = ?,
          date_of_birth = ?,
          gender = ?,
          linkedin_url = ?,
          website_url = ?,
          address = ?,
          country = ?,
          skills = ?,
          notifications_json = ?
      WHERE id = ?
    `)
    .run(
      params.name !== undefined ? params.name : existing.name,
      params.phone !== undefined ? params.phone : existing.phone,
      params.headline !== undefined ? params.headline : existing.headline,
      params.company !== undefined ? params.company : existing.company,
      params.location !== undefined ? params.location : existing.location,
      params.bio !== undefined ? params.bio : existing.bio,
      params.learningGoal !== undefined ? params.learningGoal : existing.learning_goal,
      params.avatarUrl !== undefined ? params.avatarUrl : existing.avatar_url,
      params.dateOfBirth !== undefined ? params.dateOfBirth : existing.date_of_birth,
      params.gender !== undefined ? params.gender : existing.gender,
      params.linkedinUrl !== undefined ? params.linkedinUrl : existing.linkedin_url,
      params.websiteUrl !== undefined ? params.websiteUrl : existing.website_url,
      params.address !== undefined ? params.address : existing.address,
      params.country !== undefined ? params.country : existing.country,
      params.skills !== undefined ? params.skills : existing.skills,
      JSON.stringify(nextPrefs),
      userId
    );

  logAuthEvent(userId, 'profile_updated', existing.provider, existing.email);
  return findUserById(userId);
}

export interface EmailChangeOtpRow {
  id: string;
  user_id: string;
  new_email: string;
  code_hash: string;
  salt: string;
  attempts: number;
  expires_at: number;
  created_at: string;
  last_sent_at: number;
}

export function getLatestEmailChangeOtp(userId: string): EmailChangeOtpRow | null {
  const row = getDb()
    .prepare('SELECT * FROM email_change_otps WHERE user_id = ? ORDER BY last_sent_at DESC LIMIT 1')
    .get(userId) as unknown as EmailChangeOtpRow | undefined;
  return row ?? null;
}

export function saveEmailChangeOtp(params: {
  userId: string;
  newEmail: string;
  codeHash: string;
  salt: string;
  ttlMs: number;
}) {
  const db = getDb();
  const now = Date.now();
  db.prepare('DELETE FROM email_change_otps WHERE user_id = ?').run(params.userId);
  db.prepare(`
    INSERT INTO email_change_otps (id, user_id, new_email, code_hash, salt, attempts, expires_at, created_at, last_sent_at)
    VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    params.userId,
    params.newEmail.toLowerCase(),
    params.codeHash,
    params.salt,
    now + params.ttlMs,
    new Date(now).toISOString(),
    now
  );
}

export function incrementEmailChangeOtpAttempts(id: string): number {
  const db = getDb();
  db.prepare('UPDATE email_change_otps SET attempts = attempts + 1 WHERE id = ?').run(id);
  const row = db
    .prepare('SELECT attempts FROM email_change_otps WHERE id = ?')
    .get(id) as unknown as { attempts: number } | undefined;
  return row?.attempts ?? 0;
}

export function consumeEmailChangeOtp(userId: string) {
  getDb().prepare('DELETE FROM email_change_otps WHERE user_id = ?').run(userId);
}

export function updateUserEmailVerified(userId: string, nextEmail: string): UserRow | null {
  const existing = findUserById(userId);
  if (!existing) return null;
  const normalized = nextEmail.trim().toLowerCase();
  const changed = normalized !== existing.email;
  getDb()
    .prepare('UPDATE users SET email = ?, email_verified = 1 WHERE id = ?')
    .run(normalized, userId);
  logAuthEvent(userId, changed ? 'email_changed' : 'email_verified', existing.provider, normalized);
  return findUserById(userId);
}

export function updateUserPassword(userId: string, salt: string, passwordHash: string): boolean {
  const existing = findUserById(userId);
  if (!existing) return false;
  getDb().prepare('UPDATE users SET salt = ?, password_hash = ? WHERE id = ?').run(salt, passwordHash, userId);
  logAuthEvent(userId, 'password_changed', existing.provider, existing.email);
  return true;
}

export function getUserActivity(userId: string, limit = 12): Array<{ id: string; event: string; provider: string; createdAt: string }> {
  const rows = getDb()
    .prepare(`
      SELECT id, event, provider, created_at
      FROM auth_audit_log
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT ?
    `)
    .all(userId, limit) as Array<{ id: string; event: string; provider: string; created_at: string }>;
  return rows.map((r) => ({ id: r.id, event: r.event, provider: r.provider, createdAt: r.created_at }));
}

export function findUserByEmail(email: string): UserRow | null {
  const row = getDb().prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase()) as unknown as UserRow | undefined;
  return row ?? null;
}

export function findUserByGoogleSub(googleSub: string): UserRow | null {
  const row = getDb().prepare('SELECT * FROM users WHERE google_sub = ?').get(googleSub) as unknown as UserRow | undefined;
  return row ?? null;
}

export function findUserById(id: string): UserRow | null {
  const row = getDb().prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as UserRow | undefined;
  return row ?? null;
}

export function createLocalUser(params: {
  id: string;
  name: string;
  email: string;
  salt: string;
  passwordHash: string;
}): UserRow {
  const now = new Date().toISOString();
  const db = getDb();
  db.prepare(`
    INSERT INTO users (id, name, email, password_hash, salt, provider, google_sub, avatar_url, email_verified, created_at, last_login_at)
    VALUES (?, ?, ?, ?, ?, 'local', NULL, NULL, 0, ?, ?)
  `).run(params.id, params.name, params.email, params.passwordHash, params.salt, now, now);

  ensureDefaultEnrollment(params.id);
  logAuthEvent(params.id, 'signup', 'local', params.email);
  return findUserById(params.id)!;
}

export function upsertGoogleUser(params: {
  googleSub: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  emailVerified: boolean;
}): { user: UserRow; isNew: boolean } {
  const db = getDb();
  const now = new Date().toISOString();

  const bySub = findUserByGoogleSub(params.googleSub);
  if (bySub) {
    db.prepare(`
      UPDATE users
      SET name = ?, avatar_url = COALESCE(?, avatar_url), email_verified = ?, last_login_at = ?
      WHERE id = ?
    `).run(params.name, params.avatarUrl, params.emailVerified ? 1 : bySub.email_verified, now, bySub.id);
    logAuthEvent(bySub.id, 'login', 'google', bySub.email);
    return { user: findUserById(bySub.id)!, isNew: false };
  }

  const byEmail = findUserByEmail(params.email);
  if (byEmail) {
    db.prepare(`
      UPDATE users
      SET google_sub = ?, avatar_url = COALESCE(?, avatar_url), email_verified = CASE WHEN ? = 1 THEN 1 ELSE email_verified END, last_login_at = ?
      WHERE id = ?
    `).run(params.googleSub, params.avatarUrl, params.emailVerified ? 1 : 0, now, byEmail.id);
    logAuthEvent(byEmail.id, 'link_google_login', 'google', byEmail.email);
    return { user: findUserById(byEmail.id)!, isNew: false };
  }

  const newId = crypto.randomUUID();
  db.prepare(`
    INSERT INTO users (id, name, email, password_hash, salt, provider, google_sub, avatar_url, email_verified, created_at, last_login_at)
    VALUES (?, ?, ?, NULL, NULL, 'google', ?, ?, ?, ?, ?)
  `).run(
    newId,
    params.name,
    params.email,
    params.googleSub,
    params.avatarUrl,
    params.emailVerified ? 1 : 0,
    now,
    now
  );

  ensureDefaultEnrollment(newId);
  logAuthEvent(newId, 'signup', 'google', params.email);
  return { user: findUserById(newId)!, isNew: true };
}

export function touchUserLogin(userId: string, provider: 'local' | 'google', email: string) {
  getDb().prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(new Date().toISOString(), userId);
  logAuthEvent(userId, 'login', provider, email);
}

export function createSession(userId: string, ttlMs: number): string {
  const db = getDb();
  purgeExpiredSessions(db);
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(rawToken);
  const now = Date.now();
  db.prepare(`
    INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(crypto.randomUUID(), userId, tokenHash, now + ttlMs, new Date(now).toISOString());
  return rawToken;
}

export function getUserBySessionToken(rawToken: string): UserRow | null {
  if (!rawToken || rawToken.length < 20) return null;
  const db = getDb();
  const tokenHash = hashSessionToken(rawToken);
  const row = db.prepare(`
    SELECT u.*
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ?
  `).get(tokenHash, Date.now()) as unknown as UserRow | undefined;
  return row ?? null;
}

export function deleteSession(rawToken: string) {
  if (!rawToken) return;
  getDb().prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashSessionToken(rawToken));
}

export function ensureDefaultEnrollment(userId: string) {
  const now = new Date().toISOString();
  getDb().prepare(`
    INSERT OR IGNORE INTO course_progress (user_id, course_id, enrolled, completed_lessons_json, last_lesson_id, updated_at)
    VALUES (?, 'genai-prompt-foundations', 1, '[]', NULL, ?)
  `).run(userId, now);
}

export function getUserProgress(userId: string): CourseProgressMap {
  const rows = getDb()
    .prepare('SELECT course_id, enrolled, completed_lessons_json, last_lesson_id, updated_at FROM course_progress WHERE user_id = ?')
    .all(userId) as Array<{
    course_id: string;
    enrolled: number;
    completed_lessons_json: string;
    last_lesson_id: string | null;
    updated_at: string;
  }>;

  const map: CourseProgressMap = {};
  for (const r of rows) {
    let completedLessons: string[] = [];
    try {
      const parsed = JSON.parse(r.completed_lessons_json);
      if (Array.isArray(parsed)) completedLessons = parsed.filter((v): v is string => typeof v === 'string');
    } catch {
      completedLessons = [];
    }
    map[r.course_id] = {
      enrolled: Boolean(r.enrolled),
      completedLessons,
      ...(r.last_lesson_id ? { lastLessonId: r.last_lesson_id } : {}),
      updatedAt: r.updated_at,
    };
  }
  return map;
}

export function saveCourseProgress(params: {
  userId: string;
  courseId: string;
  action: 'enroll' | 'toggle-lesson' | 'complete-lesson';
  lessonId?: string;
}): CourseProgressMap {
  const db = getDb();
  const existing = db
    .prepare('SELECT enrolled, completed_lessons_json, last_lesson_id FROM course_progress WHERE user_id = ? AND course_id = ?')
    .get(params.userId, params.courseId) as
    | { enrolled: number; completed_lessons_json: string; last_lesson_id: string | null }
    | undefined;

  let completedLessons: string[] = [];
  if (existing) {
    try {
      const parsed = JSON.parse(existing.completed_lessons_json);
      if (Array.isArray(parsed)) completedLessons = parsed.filter((v): v is string => typeof v === 'string');
    } catch {
      completedLessons = [];
    }
  }

  let lastLessonId: string | null = existing?.last_lesson_id ?? null;

  if (params.action === 'toggle-lesson' && params.lessonId) {
    lastLessonId = params.lessonId;
    const set = new Set(completedLessons);
    if (set.has(params.lessonId)) set.delete(params.lessonId);
    else set.add(params.lessonId);
    completedLessons = Array.from(set);
  } else if (params.action === 'complete-lesson' && params.lessonId) {
    lastLessonId = params.lessonId;
    if (!completedLessons.includes(params.lessonId)) {
      completedLessons.push(params.lessonId);
    }
  }

  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO course_progress (user_id, course_id, enrolled, completed_lessons_json, last_lesson_id, updated_at)
    VALUES (?, ?, 1, ?, ?, ?)
    ON CONFLICT(user_id, course_id) DO UPDATE SET
      enrolled = 1,
      completed_lessons_json = excluded.completed_lessons_json,
      last_lesson_id = excluded.last_lesson_id,
      updated_at = excluded.updated_at
  `).run(params.userId, params.courseId, JSON.stringify(completedLessons), lastLessonId, now);

  return getUserProgress(params.userId);
}

export function logAuthEvent(userId: string | null, event: string, provider: 'local' | 'google', email: string) {
  try {
    getDb()
      .prepare('INSERT INTO auth_audit_log (id, user_id, event, provider, email, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(crypto.randomUUID(), userId, event, provider, email, new Date().toISOString());
  } catch {
    // Non-fatal audit logging
  }
}

export interface EmailOtpRow {
  id: string;
  email: string;
  purpose: 'signup' | 'login';
  code_hash: string;
  salt: string;
  pending_name: string | null;
  pending_password_hash: string | null;
  pending_salt: string | null;
  attempts: number;
  expires_at: number;
  created_at: string;
  last_sent_at: number;
  consumed_at: string | null;
}

export function createVerifiedLocalUser(params: {
  id: string;
  name: string;
  email: string;
  salt: string;
  passwordHash: string;
}): UserRow {
  const now = new Date().toISOString();
  const db = getDb();
  db.prepare(`
    INSERT INTO users (id, name, email, password_hash, salt, provider, google_sub, avatar_url, email_verified, created_at, last_login_at)
    VALUES (?, ?, ?, ?, ?, 'local', NULL, NULL, 1, ?, ?)
  `).run(params.id, params.name, params.email, params.passwordHash, params.salt, now, now);

  ensureDefaultEnrollment(params.id);
  logAuthEvent(params.id, 'signup_otp_verified', 'local', params.email);
  return findUserById(params.id)!;
}

export function markEmailVerified(userId: string) {
  getDb()
    .prepare('UPDATE users SET email_verified = 1, last_login_at = ? WHERE id = ?')
    .run(new Date().toISOString(), userId);
}

export function getLatestOtp(email: string, purpose: 'signup' | 'login'): EmailOtpRow | null {
  const row = getDb()
    .prepare(`
      SELECT * FROM email_otps
      WHERE email = ? AND purpose = ? AND consumed_at IS NULL
      ORDER BY last_sent_at DESC
      LIMIT 1
    `)
    .get(email.toLowerCase(), purpose) as unknown as EmailOtpRow | undefined;
  return row ?? null;
}

export function saveEmailOtp(params: {
  email: string;
  purpose: 'signup' | 'login';
  codeHash: string;
  salt: string;
  ttlMs: number;
  pendingName?: string;
  pendingPasswordHash?: string;
  pendingSalt?: string;
}) {
  const db = getDb();
  const normalizedEmail = params.email.toLowerCase();
  const now = Date.now();
  db.prepare('DELETE FROM email_otps WHERE email = ? AND purpose = ?').run(normalizedEmail, params.purpose);
  db.prepare(`
    INSERT INTO email_otps (
      id, email, purpose, code_hash, salt, pending_name, pending_password_hash, pending_salt,
      attempts, expires_at, created_at, last_sent_at, consumed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, NULL)
  `).run(
    crypto.randomUUID(),
    normalizedEmail,
    params.purpose,
    params.codeHash,
    params.salt,
    params.pendingName ?? null,
    params.pendingPasswordHash ?? null,
    params.pendingSalt ?? null,
    now + params.ttlMs,
    new Date(now).toISOString(),
    now
  );
}

export function incrementOtpAttempts(id: string): number {
  const db = getDb();
  db.prepare('UPDATE email_otps SET attempts = attempts + 1 WHERE id = ?').run(id);
  const row = db.prepare('SELECT attempts FROM email_otps WHERE id = ?').get(id) as unknown as { attempts: number } | undefined;
  return row?.attempts ?? 0;
}

export function consumeOtpAndClear(email: string, purpose: 'signup' | 'login') {
  getDb()
    .prepare('DELETE FROM email_otps WHERE email = ? AND purpose = ?')
    .run(email.toLowerCase(), purpose);
}

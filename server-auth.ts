import crypto from 'crypto';
import type { Request, Response, Express } from 'express';
import { createRateLimiter, verifyBotSubmission } from './server-bot-guard';
import { OAuth2Client } from 'google-auth-library';
import { getEmailProviderConfig, sendTransactionalEmail } from './server-email';
import { captureCrmLead } from './server-crm';
import {
  getDb,
  toPublicUser,
  findUserByEmail,
  createLocalUser,
  createVerifiedLocalUser,
  upsertGoogleUser,
  touchUserLogin,
  markEmailVerified,
  createSession,
  getUserBySessionToken,
  deleteSession,
  getUserProgress,
  saveCourseProgress,
  updateUserProfile,
  updateUserPassword,
  getUserActivity,
  logAuthEvent,
  getLatestOtp,
  saveEmailOtp,
  incrementOtpAttempts,
  consumeOtpAndClear,
  getLatestEmailChangeOtp,
  saveEmailChangeOtp,
  incrementEmailChangeOtpAttempts,
  consumeEmailChangeOtp,
  updateUserEmailVerified,
} from './server-db';

const COOKIE_NAME = 'mvx_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 30 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_RE = /^\d{6}$/;

function getGoogleClientId(): string {
  return (process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || '').trim();
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const computed = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(storedHash, 'hex');
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

function hashOtp(otp: string, salt: string): string {
  return crypto.createHmac('sha256', salt).update(otp).digest('hex');
}

function verifyOtpHash(otp: string, salt: string, storedHash: string): boolean {
  const a = Buffer.from(hashOtp(otp, salt), 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function sendOtpEmail(
  toEmail: string,
  otp: string,
  purpose: 'signup' | 'login' | 'verify_email' | 'change_email'
): Promise<'email' | 'dev_preview' | 'unavailable'> {
  const emailCfg = getEmailProviderConfig();

  if (!emailCfg.anyConfigured) {
    if (process.env.NODE_ENV === 'production') {
      return 'unavailable';
    }
    console.log(`[OTP:${purpose}] Verification code for ${toEmail}: ${otp} (expires in 10 min)`);
    return 'dev_preview';
  }

  const title =
    purpose === 'signup'
      ? 'Verify your email address'
      : purpose === 'login'
      ? 'Your one-time sign-in code'
      : purpose === 'change_email'
      ? 'Confirm your new email address'
      : 'Verify your current email address';

  const result = await sendTransactionalEmail({
    to: toEmail,
    subject: `${otp} is your MaVionix India Private Limited verification code`,
    text: `${title}\n\nYour 6-digit verification code is: ${otp}\n\nThis code expires in 10 minutes. If you did not request this, please ignore this email.\n\n— MaVionix India Private Limited`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="color:#4c1d95;margin:0 0 8px;">MaVionix India Private Limited</h2>
        <p style="color:#334155;font-size:14px;margin:0 0 18px;">${title}. Use the 6-digit code below:</p>
        <div style="font-size:32px;font-weight:900;letter-spacing:8px;color:#1e1b4b;background:#f5f3ff;border:1px solid #ddd6fe;border-radius:10px;padding:16px;text-align:center;">
          ${otp}
        </div>
        <p style="color:#64748b;font-size:12px;margin:18px 0 0;">This code expires in 10 minutes. If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });

  if (result.ok) {
    console.log(`[OTP:${purpose}] Sent via ${result.provider} to ${toEmail}`);
    return 'email';
  }

  console.error('OTP email delivery failed:', result.error);
  if (process.env.NODE_ENV === 'production') {
    return 'unavailable';
  }
  console.log(`[OTP:${purpose}] Email failed — fallback dev code for ${toEmail}: ${otp}`);
  return 'dev_preview';
}

function parseCookies(req: Request): Record<string, string> {
  const raw = req.headers.cookie || '';
  const out: Record<string, string> = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(value);
    } catch {
      out[key] = value;
    }
  }
  return out;
}

function setSessionCookie(res: Response, rawToken: string) {
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const secureFlag = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(rawToken)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAgeSec}${secureFlag}`
  );
}

function clearSessionCookie(res: Response) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
}

function getSessionTokenFromRequest(req: Request): string {
  const cookies = parseCookies(req);
  return cookies[COOKIE_NAME] || '';
}

export function registerAuthRoutes(app: Express) {
  // Ensure SQLite schema is initialized at server boot
  getDb();

  app.get('/api/auth/google/config', (_req: Request, res: Response) => {
    const clientId = getGoogleClientId();
    return res.json({
      configured: Boolean(clientId),
      clientId: clientId || null,
    });
  });

  app.post('/api/auth/google', async (req: Request, res: Response) => {
    const clientId = getGoogleClientId();
    if (!clientId) {
      return res.status(503).json({
        error: 'Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID to your .env file and restart the server.',
        code: 'GOOGLE_NOT_CONFIGURED',
      });
    }

    const credential = typeof req.body?.credential === 'string' ? req.body.credential.trim() : '';
    if (!credential) {
      return res.status(400).json({ error: 'Missing Google ID token credential.' });
    }

    try {
      const client = new OAuth2Client(clientId);
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: clientId,
      });
      const payload = ticket.getPayload();
      if (!payload || !payload.sub || !payload.email) {
        return res.status(401).json({ error: 'Invalid Google account token payload.' });
      }
      if (!payload.email_verified) {
        return res.status(403).json({ error: 'Please use a verified Google email address.' });
      }

      const email = payload.email.trim().toLowerCase();
      const name = (payload.name || payload.given_name || email.split('@')[0] || 'Learner').trim().slice(0, 80);
      const avatarUrl = typeof payload.picture === 'string' ? payload.picture : null;

      const { user, isNew } = upsertGoogleUser({
        googleSub: payload.sub,
        email,
        name,
        avatarUrl,
        emailVerified: Boolean(payload.email_verified),
      });

      captureCrmLead({
        fullName: user.name,
        email: user.email,
        phone: user.phone,
        organization: user.company,
        territory: user.country,
        source: 'MaVionix Academy',
        eventType: isNew ? 'academy_signup' : 'academy_google_login',
        summary: isNew
          ? 'Signed up to MaVionix Academy via Google'
          : 'Logged in to MaVionix Academy via Google',
        details: { provider: 'google', isNew },
      });

      const token = createSession(user.id, SESSION_TTL_MS);
      setSessionCookie(res, token);

      return res.status(isNew ? 201 : 200).json({
        user: toPublicUser(user),
        progress: getUserProgress(user.id),
      });
    } catch (err) {
      console.error('Google token verification failed:', err);
      return res.status(401).json({ error: 'Google sign-in verification failed. Please try again.' });
    }
  });

  const authLimiter = createRateLimiter({
    name: 'auth',
    max: 12,
    windowMs: 10 * 60 * 1000,
    message: 'Too many authentication attempts. Please wait a few minutes and try again.',
  });
  const otpLimiter = createRateLimiter({
    name: 'auth-otp',
    max: 8,
    windowMs: 10 * 60 * 1000,
    message: 'Too many OTP requests. Please wait a few minutes before retrying.',
  });

  // ---- OTP Signup Flow ----
  app.post('/api/auth/signup/request-otp', otpLimiter, async (req: Request, res: Response) => {
    const botCheck = await verifyBotSubmission({ req, minElapsedMs: 600 });
    if (!botCheck.ok) {
      return res.status(botCheck.status || 403).json({ error: botCheck.error, code: botCheck.reason });
    }
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : undefined;

    if (rawName.length < 2 || rawName.length > 80) {
      return res.status(400).json({ error: 'Please enter your full name (2–80 characters).' });
    }
    if (!EMAIL_RE.test(rawEmail) || rawEmail.length > 160) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }
    if (confirmPassword !== undefined && confirmPassword !== rawPassword) {
      return res.status(400).json({ error: 'Passwords do not match. Please retype your password.' });
    }

    const existing = findUserByEmail(rawEmail);
    if (existing) {
      if (existing.provider === 'google' && !existing.password_hash) {
        return res.status(409).json({
          error: 'This email is linked to Google Sign-In. Please click "Continue with Google".',
        });
      }
      return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    }

    const latest = getLatestOtp(rawEmail, 'signup');
    if (latest && Date.now() - latest.last_sent_at < OTP_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_COOLDOWN_MS - (Date.now() - latest.last_sent_at)) / 1000);
      return res.status(429).json({ error: `Please wait ${waitSec}s before requesting a new OTP.` });
    }

    const otp = generateOtpCode();
    const otpSalt = crypto.randomBytes(16).toString('hex');
    const pwSalt = crypto.randomBytes(16).toString('hex');
    const delivery = await sendOtpEmail(rawEmail, otp, 'signup');
    if (delivery === 'unavailable') {
      return res.status(503).json({
        error: 'Email OTP delivery is not configured yet. Please configure GMAIL_USER and GMAIL_PASSWORD in .env.',
      });
    }

    saveEmailOtp({
      email: rawEmail,
      purpose: 'signup',
      codeHash: hashOtp(otp, otpSalt),
      salt: otpSalt,
      ttlMs: OTP_TTL_MS,
      pendingName: rawName,
      pendingPasswordHash: hashPassword(rawPassword, pwSalt),
      pendingSalt: pwSalt,
    });
    logAuthEvent(null, 'signup_otp_sent', 'local', rawEmail);

    return res.json({
      sent: true,
      delivery,
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      cooldownSeconds: Math.floor(OTP_COOLDOWN_MS / 1000),
      ...(delivery === 'dev_preview' ? { devOtp: otp } : {}),
    });
  });

  app.post('/api/auth/signup/verify-otp', (req: Request, res: Response) => {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';

    if (!EMAIL_RE.test(rawEmail) || !OTP_RE.test(otp)) {
      return res.status(400).json({ error: 'Please enter the 6-digit verification code.' });
    }

    const record = getLatestOtp(rawEmail, 'signup');
    if (!record) {
      return res.status(400).json({ error: 'No pending OTP found for this email. Please request a new code.' });
    }
    if (record.expires_at < Date.now()) {
      consumeOtpAndClear(rawEmail, 'signup');
      return res.status(400).json({ error: 'This OTP has expired. Please request a new code.' });
    }
    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      consumeOtpAndClear(rawEmail, 'signup');
      return res.status(429).json({ error: 'Too many invalid attempts. Please request a new OTP.' });
    }
    if (!verifyOtpHash(otp, record.salt, record.code_hash)) {
      const attempts = incrementOtpAttempts(record.id);
      const remaining = Math.max(0, OTP_MAX_ATTEMPTS - attempts);
      if (remaining === 0) consumeOtpAndClear(rawEmail, 'signup');
      return res.status(401).json({
        error: remaining > 0 ? `Incorrect OTP code. ${remaining} attempt(s) remaining.` : 'Too many invalid attempts. Please request a new OTP.',
      });
    }

    if (findUserByEmail(rawEmail)) {
      consumeOtpAndClear(rawEmail, 'signup');
      return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    }
    if (!record.pending_name || !record.pending_password_hash || !record.pending_salt) {
      consumeOtpAndClear(rawEmail, 'signup');
      return res.status(400).json({ error: 'Signup session incomplete. Please start again.' });
    }

    const newUser = createVerifiedLocalUser({
      id: crypto.randomUUID(),
      name: record.pending_name,
      email: rawEmail,
      salt: record.pending_salt,
      passwordHash: record.pending_password_hash,
    });
    consumeOtpAndClear(rawEmail, 'signup');

    captureCrmLead({
      fullName: newUser.name,
      email: newUser.email,
      source: 'MaVionix Academy',
      eventType: 'academy_signup',
      summary: 'Signed up to MaVionix Academy (Email OTP verified)',
      details: { provider: 'local', emailVerified: true },
    });

    const token = createSession(newUser.id, SESSION_TTL_MS);
    setSessionCookie(res, token);

    return res.status(201).json({
      user: toPublicUser(newUser),
      progress: getUserProgress(newUser.id),
    });
  });

  // ---- OTP Login Flow (passwordless) ----
  app.post('/api/auth/login/request-otp', otpLimiter, async (req: Request, res: Response) => {
    const botCheck = await verifyBotSubmission({ req, minElapsedMs: 600 });
    if (!botCheck.ok) {
      return res.status(botCheck.status || 403).json({ error: botCheck.error, code: botCheck.reason });
    }
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!EMAIL_RE.test(rawEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const user = findUserByEmail(rawEmail);
    if (!user) {
      return res.status(404).json({ error: 'No account found with this email. Please create an account first.' });
    }

    const latest = getLatestOtp(rawEmail, 'login');
    if (latest && Date.now() - latest.last_sent_at < OTP_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_COOLDOWN_MS - (Date.now() - latest.last_sent_at)) / 1000);
      return res.status(429).json({ error: `Please wait ${waitSec}s before requesting a new OTP.` });
    }

    const otp = generateOtpCode();
    const otpSalt = crypto.randomBytes(16).toString('hex');
    const delivery = await sendOtpEmail(rawEmail, otp, 'login');
    if (delivery === 'unavailable') {
      return res.status(503).json({
        error: 'Email OTP delivery is not configured yet. Please configure GMAIL_USER and GMAIL_PASSWORD in .env.',
      });
    }

    saveEmailOtp({
      email: rawEmail,
      purpose: 'login',
      codeHash: hashOtp(otp, otpSalt),
      salt: otpSalt,
      ttlMs: OTP_TTL_MS,
    });
    logAuthEvent(user.id, 'login_otp_sent', 'local', rawEmail);

    return res.json({
      sent: true,
      delivery,
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      cooldownSeconds: Math.floor(OTP_COOLDOWN_MS / 1000),
      ...(delivery === 'dev_preview' ? { devOtp: otp } : {}),
    });
  });

  app.post('/api/auth/login/verify-otp', (req: Request, res: Response) => {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';

    if (!EMAIL_RE.test(rawEmail) || !OTP_RE.test(otp)) {
      return res.status(400).json({ error: 'Please enter the 6-digit verification code.' });
    }

    const record = getLatestOtp(rawEmail, 'login');
    if (!record) {
      return res.status(400).json({ error: 'No pending OTP found for this email. Please request a new code.' });
    }
    if (record.expires_at < Date.now()) {
      consumeOtpAndClear(rawEmail, 'login');
      return res.status(400).json({ error: 'This OTP has expired. Please request a new code.' });
    }
    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      consumeOtpAndClear(rawEmail, 'login');
      return res.status(429).json({ error: 'Too many invalid attempts. Please request a new OTP.' });
    }
    if (!verifyOtpHash(otp, record.salt, record.code_hash)) {
      const attempts = incrementOtpAttempts(record.id);
      const remaining = Math.max(0, OTP_MAX_ATTEMPTS - attempts);
      if (remaining === 0) consumeOtpAndClear(rawEmail, 'login');
      return res.status(401).json({
        error: remaining > 0 ? `Incorrect OTP code. ${remaining} attempt(s) remaining.` : 'Too many invalid attempts. Please request a new OTP.',
      });
    }

    const user = findUserByEmail(rawEmail);
    consumeOtpAndClear(rawEmail, 'login');
    if (!user) {
      return res.status(404).json({ error: 'Account not found.' });
    }

    markEmailVerified(user.id);
    logAuthEvent(user.id, 'login_otp_verified', user.provider, user.email);
    captureCrmLead({
      fullName: user.name,
      email: user.email,
      phone: user.phone,
      organization: user.company,
      territory: user.country,
      source: 'MaVionix Academy',
      eventType: 'academy_otp_login',
      summary: 'Logged in to MaVionix Academy (Email OTP)',
      details: { provider: user.provider, method: 'otp' },
    });
    const token = createSession(user.id, SESSION_TTL_MS);
    setSessionCookie(res, token);

    return res.json({
      user: toPublicUser({ ...user, email_verified: 1 }),
      progress: getUserProgress(user.id),
    });
  });

  // ---- Direct Password Signup & Login ----
  app.post('/api/auth/signup', authLimiter, async (req: Request, res: Response) => {
    const botCheck = await verifyBotSubmission({ req, minElapsedMs: 600 });
    if (!botCheck.ok) {
      return res.status(botCheck.status || 403).json({ error: botCheck.error, code: botCheck.reason });
    }
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : undefined;

    if (rawName.length < 2 || rawName.length > 80) {
      return res.status(400).json({ error: 'Please enter your full name (2–80 characters).' });
    }
    if (!EMAIL_RE.test(rawEmail) || rawEmail.length > 160) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }
    if (confirmPassword !== undefined && confirmPassword !== rawPassword) {
      return res.status(400).json({ error: 'Passwords do not match. Please retype your password.' });
    }

    const existing = findUserByEmail(rawEmail);
    if (existing) {
      if (existing.provider === 'google' && !existing.password_hash) {
        return res.status(409).json({
          error: 'This email is linked to Google Sign-In. Please click "Continue with Google".',
        });
      }
      return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const newUser = createLocalUser({
      id: crypto.randomUUID(),
      name: rawName,
      email: rawEmail,
      salt,
      passwordHash: hashPassword(rawPassword, salt),
    });

    captureCrmLead({
      fullName: newUser.name,
      email: newUser.email,
      source: 'MaVionix Academy',
      eventType: 'academy_signup',
      summary: 'Signed up to MaVionix Academy (Password)',
      details: { provider: 'local', method: 'password' },
    });

    const token = createSession(newUser.id, SESSION_TTL_MS);
    setSessionCookie(res, token);

    return res.status(201).json({
      user: toPublicUser(newUser),
      progress: getUserProgress(newUser.id),
    });
  });

  app.post('/api/auth/login', authLimiter, async (req: Request, res: Response) => {
    const botCheck = await verifyBotSubmission({ req, minElapsedMs: 500 });
    if (!botCheck.ok) {
      return res.status(botCheck.status || 403).json({ error: botCheck.error, code: botCheck.reason });
    }
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!EMAIL_RE.test(rawEmail) || !rawPassword) {
      return res.status(400).json({ error: 'Please enter both your email and password.' });
    }

    const user = findUserByEmail(rawEmail);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (!user.password_hash || !user.salt) {
      return res.status(401).json({
        error: 'This account was created with Google. Please click "Continue with Google" to sign in.',
      });
    }
    if (!verifyPassword(rawPassword, user.salt, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    touchUserLogin(user.id, 'local', user.email);
    captureCrmLead({
      fullName: user.name,
      email: user.email,
      phone: user.phone,
      organization: user.company,
      territory: user.country,
      source: 'MaVionix Academy',
      eventType: 'academy_login',
      summary: 'Logged in to MaVionix Academy (Password)',
      details: { provider: 'local', method: 'password' },
    });
    const token = createSession(user.id, SESSION_TTL_MS);
    setSessionCookie(res, token);

    return res.json({
      user: toPublicUser(user),
      progress: getUserProgress(user.id),
    });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const rawToken = getSessionTokenFromRequest(req);
    if (rawToken) {
      const user = getUserBySessionToken(rawToken);
      if (user) logAuthEvent(user.id, 'logout', user.provider, user.email);
      deleteSession(rawToken);
    }
    clearSessionCookie(res);
    return res.json({ success: true });
  });

  app.get('/api/auth/me', (req: Request, res: Response) => {
    const rawToken = getSessionTokenFromRequest(req);
    const user = getUserBySessionToken(rawToken);
    if (!user) {
      return res.status(401).json({ error: 'Not authenticated.' });
    }
    return res.json({
      user: toPublicUser(user),
      progress: getUserProgress(user.id),
    });
  });

  app.put('/api/auth/profile', (req: Request, res: Response) => {
    const rawToken = getSessionTokenFromRequest(req);
    const user = getUserBySessionToken(rawToken);
    if (!user) {
      return res.status(401).json({ error: 'Please sign in to update your profile.' });
    }

    const body = req.body || {};
    const cleanOpt = (val: unknown, max: number): string | null | undefined => {
      if (val === undefined) return undefined;
      if (val === null) return null;
      if (typeof val !== 'string') return undefined;
      const trimmed = val.trim();
      if (!trimmed) return null;
      return trimmed.slice(0, max);
    };

    let nextName: string | undefined;
    if (body.name !== undefined) {
      const trimmedName = typeof body.name === 'string' ? body.name.trim() : '';
      if (trimmedName.length < 2 || trimmedName.length > 80) {
        return res.status(400).json({ error: 'Full name must be between 2 and 80 characters.' });
      }
      nextName = trimmedName;
    }

    let nextAvatarUrl: string | null | undefined;
    if (body.avatarUrl !== undefined) {
      if (body.avatarUrl === null || body.avatarUrl === '') {
        nextAvatarUrl = null;
      } else if (typeof body.avatarUrl === 'string') {
        const av = body.avatarUrl.trim();
        const isSafeHttp = /^https?:\/\/.+/i.test(av) && av.length <= 500;
        const isSafeDataImg = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(av) && av.length <= 550000;
        if (!isSafeHttp && !isSafeDataImg) {
          return res.status(400).json({ error: 'Avatar must be a valid HTTP(S) image URL or PNG/JPEG/WebP image under ~400 KB.' });
        }
        nextAvatarUrl = av;
      }
    }

    const cleanUrl = (val: unknown): { ok: true; value: string | null | undefined } | { ok: false } => {
      if (val === undefined) return { ok: true, value: undefined };
      if (val === null) return { ok: true, value: null };
      if (typeof val !== 'string') return { ok: true, value: undefined };
      const trimmed = val.trim();
      if (!trimmed) return { ok: true, value: null };
      const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      if (!/^https?:\/\/[^\s]+\.[^\s]+$/i.test(normalized) || normalized.length > 260) {
        return { ok: false };
      }
      return { ok: true, value: normalized };
    };

    const linkedinCheck = cleanUrl(body.linkedinUrl);
    if (!linkedinCheck.ok) {
      return res.status(400).json({ error: 'Please enter a valid LinkedIn URL.' });
    }
    const websiteCheck = cleanUrl(body.websiteUrl);
    if (!websiteCheck.ok) {
      return res.status(400).json({ error: 'Please enter a valid website or portfolio URL.' });
    }

    const updated = updateUserProfile(user.id, {
      name: nextName,
      phone: cleanOpt(body.phone, 32),
      headline: cleanOpt(body.headline, 80),
      company: cleanOpt(body.company, 80),
      location: cleanOpt(body.location, 100),
      bio: cleanOpt(body.bio, 400),
      learningGoal: cleanOpt(body.learningGoal, 80),
      avatarUrl: nextAvatarUrl,
      dateOfBirth: cleanOpt(body.dateOfBirth, 20),
      gender: cleanOpt(body.gender, 30),
      linkedinUrl: linkedinCheck.value,
      websiteUrl: websiteCheck.value,
      address: cleanOpt(body.address, 180),
      country: cleanOpt(body.country, 64),
      skills: cleanOpt(body.skills, 220),
      notifications:
        body.notifications && typeof body.notifications === 'object'
          ? {
              courseUpdates:
                typeof body.notifications.courseUpdates === 'boolean' ? body.notifications.courseUpdates : undefined,
              productNews:
                typeof body.notifications.productNews === 'boolean' ? body.notifications.productNews : undefined,
              weeklyDigest:
                typeof body.notifications.weeklyDigest === 'boolean' ? body.notifications.weeklyDigest : undefined,
            }
          : undefined,
    });

    if (!updated) {
      return res.status(404).json({ error: 'Account not found.' });
    }
    return res.json({ user: toPublicUser(updated) });
  });

  app.post('/api/auth/change-password', (req: Request, res: Response) => {
    const rawToken = getSessionTokenFromRequest(req);
    const user = getUserBySessionToken(rawToken);
    if (!user) {
      return res.status(401).json({ error: 'Please sign in to change your password.' });
    }
    if (!user.password_hash || !user.salt) {
      return res.status(400).json({
        error: 'This account uses Google Sign-In and does not have a local password to change.',
      });
    }

    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!currentPassword || !verifyPassword(currentPassword, user.salt, user.password_hash)) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'New passwords do not match.' });
    }
    if (newPassword === currentPassword) {
      return res.status(400).json({ error: 'New password must be different from your current password.' });
    }

    const nextSalt = crypto.randomBytes(16).toString('hex');
    updateUserPassword(user.id, nextSalt, hashPassword(newPassword, nextSalt));
    return res.json({ success: true });
  });

  app.post('/api/auth/email/request-otp', async (req: Request, res: Response) => {
    const rawToken = getSessionTokenFromRequest(req);
    const user = getUserBySessionToken(rawToken);
    if (!user) {
      return res.status(401).json({ error: 'Please sign in first.' });
    }

    const rawTarget =
      typeof req.body?.newEmail === 'string' && req.body.newEmail.trim()
        ? req.body.newEmail.trim().toLowerCase()
        : user.email;
    const isVerifyCurrent = rawTarget === user.email;

    if (!EMAIL_RE.test(rawTarget) || rawTarget.length > 160) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!isVerifyCurrent) {
      if (user.provider === 'google' && !user.password_hash) {
        return res.status(400).json({
          error: 'This account uses Google Sign-In. Please manage your primary email inside your Google Account.',
        });
      }
      const taken = findUserByEmail(rawTarget);
      if (taken && taken.id !== user.id) {
        return res.status(409).json({ error: 'That email address is already registered to another account.' });
      }
    } else if (user.email_verified) {
      return res.status(400).json({ error: 'Your current email address is already verified.' });
    }

    const latest = getLatestEmailChangeOtp(user.id);
    if (latest && Date.now() - latest.last_sent_at < OTP_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_COOLDOWN_MS - (Date.now() - latest.last_sent_at)) / 1000);
      return res.status(429).json({ error: `Please wait ${waitSec}s before requesting another OTP.` });
    }

    const otp = generateOtpCode();
    const salt = crypto.randomBytes(16).toString('hex');
    const purpose = isVerifyCurrent ? 'verify_email' : 'change_email';
    const delivery = await sendOtpEmail(rawTarget, otp, purpose);
    if (delivery === 'unavailable') {
      return res.status(503).json({
        error: 'Email OTP delivery is not configured yet. Please configure GMAIL_USER and GMAIL_PASSWORD in .env.',
      });
    }

    saveEmailChangeOtp({
      userId: user.id,
      newEmail: rawTarget,
      codeHash: hashOtp(otp, salt),
      salt,
      ttlMs: OTP_TTL_MS,
    });
    logAuthEvent(user.id, isVerifyCurrent ? 'email_verify_otp_sent' : 'email_change_otp_sent', user.provider, rawTarget);

    return res.json({
      sent: true,
      email: rawTarget,
      purpose,
      delivery,
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      cooldownSeconds: Math.floor(OTP_COOLDOWN_MS / 1000),
      ...(delivery === 'dev_preview' ? { devOtp: otp } : {}),
    });
  });

  app.post('/api/auth/email/verify-otp', (req: Request, res: Response) => {
    const rawToken = getSessionTokenFromRequest(req);
    const user = getUserBySessionToken(rawToken);
    if (!user) {
      return res.status(401).json({ error: 'Please sign in first.' });
    }

    const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
    if (!OTP_RE.test(otp)) {
      return res.status(400).json({ error: 'Please enter the 6-digit verification code.' });
    }

    const record = getLatestEmailChangeOtp(user.id);
    if (!record) {
      return res.status(400).json({ error: 'No pending OTP found. Please request a new code.' });
    }
    if (record.expires_at < Date.now()) {
      consumeEmailChangeOtp(user.id);
      return res.status(400).json({ error: 'This OTP has expired. Please request a new code.' });
    }
    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      consumeEmailChangeOtp(user.id);
      return res.status(429).json({ error: 'Too many invalid attempts. Please request a new OTP.' });
    }
    if (!verifyOtpHash(otp, record.salt, record.code_hash)) {
      const attempts = incrementEmailChangeOtpAttempts(record.id);
      const remaining = Math.max(0, OTP_MAX_ATTEMPTS - attempts);
      if (remaining === 0) consumeEmailChangeOtp(user.id);
      return res.status(401).json({
        error:
          remaining > 0
            ? `Incorrect OTP code. ${remaining} attempt(s) remaining.`
            : 'Too many invalid attempts. Please request a new OTP.',
      });
    }

    const targetEmail = record.new_email;
    if (targetEmail !== user.email) {
      const taken = findUserByEmail(targetEmail);
      if (taken && taken.id !== user.id) {
        consumeEmailChangeOtp(user.id);
        return res.status(409).json({ error: 'That email address is already registered to another account.' });
      }
    }

    consumeEmailChangeOtp(user.id);
    const updated = updateUserEmailVerified(user.id, targetEmail);
    if (!updated) {
      return res.status(404).json({ error: 'Account not found.' });
    }
    return res.json({
      user: toPublicUser(updated),
      changed: targetEmail !== user.email,
    });
  });

  app.get('/api/auth/activity', (req: Request, res: Response) => {
    const rawToken = getSessionTokenFromRequest(req);
    const user = getUserBySessionToken(rawToken);
    if (!user) {
      return res.status(401).json({ error: 'Not authenticated.' });
    }
    return res.json({ activity: getUserActivity(user.id, 12) });
  });

  app.post('/api/courses/progress', (req: Request, res: Response) => {
    const rawToken = getSessionTokenFromRequest(req);
    const user = getUserBySessionToken(rawToken);
    if (!user) {
      return res.status(401).json({ error: 'Please sign in to save course progress.' });
    }

    const courseId = typeof req.body?.courseId === 'string' ? req.body.courseId.trim() : '';
    const action = typeof req.body?.action === 'string' ? req.body.action : '';
    const lessonId = typeof req.body?.lessonId === 'string' ? req.body.lessonId.trim() : '';

    if (!/^[a-z0-9-]{2,80}$/.test(courseId)) {
      return res.status(400).json({ error: 'Invalid courseId.' });
    }
    if (action !== 'enroll' && action !== 'toggle-lesson' && action !== 'complete-lesson') {
      return res.status(400).json({ error: 'Invalid action.' });
    }
    if ((action === 'toggle-lesson' || action === 'complete-lesson') && !/^[a-z0-9-]{2,80}$/.test(lessonId)) {
      return res.status(400).json({ error: 'Invalid lessonId.' });
    }

    const progress = saveCourseProgress({
      userId: user.id,
      courseId,
      action,
      lessonId: lessonId || undefined,
    });
    return res.json({ progress });
  });
}

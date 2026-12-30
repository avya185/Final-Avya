import type { Express, NextFunction, Request, Response } from 'express';

const PLACEHOLDER_RE = /placeholder|your_secret|your_site_key|my_turnstile/i;

function isRealValue(raw: string): boolean {
  return Boolean(raw && raw.length >= 8 && !PLACEHOLDER_RE.test(raw));
}

export function getTurnstileConfig() {
  const siteKey = (process.env.VITE_TURNSTILE_SITE_KEY || process.env.TURNSTILE_SITE_KEY || '').trim();
  const secretKey = (process.env.TURNSTILE_SECRET_KEY || '').trim();
  const enabled = isRealValue(siteKey) && isRealValue(secretKey);
  return {
    enabled,
    siteKey: isRealValue(siteKey) ? siteKey : null,
    secretKey: isRealValue(secretKey) ? secretKey : null,
  };
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return String(forwarded[0]).split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

export function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
}

interface RateBucket {
  timestamps: number[];
}

export function createRateLimiter(options: {
  name: string;
  max: number;
  windowMs: number;
  message?: string;
}) {
  const store = new Map<string, RateBucket>();
  let ops = 0;

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const ip = getClientIp(req);
    const key = `${options.name}:${ip}`;

    let bucket = store.get(key);
    if (!bucket) {
      bucket = { timestamps: [] };
      store.set(key, bucket);
    }
    bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

    // Periodic lazy cleanup to prevent unbounded memory growth
    ops += 1;
    if (ops % 200 === 0) {
      for (const [k, b] of store.entries()) {
        if (b.timestamps.every((t) => t <= cutoff)) store.delete(k);
      }
    }

    res.setHeader('X-RateLimit-Limit', String(options.max));

    if (bucket.timestamps.length >= options.max) {
      const oldest = bucket.timestamps[0] || now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error:
          options.message ||
          `Too many requests detected. Please wait ${retryAfterSec} seconds and try again.`,
        code: 'RATE_LIMITED',
        retryAfterSeconds: retryAfterSec,
      });
    }

    bucket.timestamps.push(now);
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, options.max - bucket.timestamps.length)));
    return next();
  };
}

export interface TurnstileVerifyResult {
  ok: boolean;
  mode: 'verified' | 'disabled' | 'failed';
  error?: string;
  codes?: string[];
}

export async function verifyTurnstileToken(params: {
  token: string;
  remoteIp?: string;
  secretKeyOverride?: string | null;
}): Promise<TurnstileVerifyResult> {
  const secret = params.secretKeyOverride !== undefined ? params.secretKeyOverride : getTurnstileConfig().secretKey;
  if (!secret) {
    return { ok: true, mode: 'disabled' };
  }
  const cleanToken = (params.token || '').trim();
  if (!cleanToken) {
    return {
      ok: false,
      mode: 'failed',
      error: 'Please complete the human verification check before submitting.',
      codes: ['missing-input-response'],
    };
  }
  if (cleanToken.length > 2048) {
    return {
      ok: false,
      mode: 'failed',
      error: 'Invalid verification token.',
      codes: ['invalid-input-response'],
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const form = new URLSearchParams();
    form.set('secret', secret);
    form.set('response', cleanToken);
    if (params.remoteIp && params.remoteIp !== 'unknown') {
      form.set('remoteip', params.remoteIp);
    }
    const resp = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: controller.signal,
    });
    const data = (await resp.json().catch(() => ({}))) as {
      success?: boolean;
      'error-codes'?: string[];
    };
    if (data?.success === true) {
      return { ok: true, mode: 'verified' };
    }
    return {
      ok: false,
      mode: 'failed',
      error: 'Human verification failed or expired. Please complete the check again.',
      codes: Array.isArray(data?.['error-codes']) ? data['error-codes'] : ['verification-failed'],
    };
  } catch {
    return {
      ok: false,
      mode: 'failed',
      error: 'Could not reach verification service. Please try again in a moment.',
      codes: ['network-error'],
    };
  } finally {
    clearTimeout(timeout);
  }
}

export interface BotCheckResult {
  ok: boolean;
  status?: number;
  error?: string;
  reason?: 'honeypot' | 'too_fast' | 'turnstile_failed';
}

export async function verifyBotSubmission(params: {
  req: Request;
  fields?: Record<string, unknown>;
  minElapsedMs?: number;
  secretKeyOverride?: string | null;
}): Promise<BotCheckResult> {
  const src = (params.fields || params.req.body || {}) as Record<string, unknown>;

  // 1. Honeypot trap — humans leave this offscreen field blank
  const hp = typeof src.company_website_hp === 'string' ? src.company_website_hp.trim() : '';
  if (hp.length > 0) {
    console.warn(`[bot-guard] honeypot triggered ip=${getClientIp(params.req)} path=${params.req.path}`);
    return {
      ok: false,
      status: 403,
      reason: 'honeypot',
      error: 'Automated submission blocked. Please reload and try again.',
    };
  }

  // 2. Minimum form fill duration (catches instant script submits when client reports start timestamp)
  const minMs = params.minElapsedMs ?? 1200;
  const startedRaw = Number(src.formStartedAt);
  if (minMs > 0 && Number.isFinite(startedRaw) && startedRaw > 0) {
    const elapsed = Date.now() - startedRaw;
    if (elapsed >= 0 && elapsed < minMs) {
      console.warn(`[bot-guard] too_fast elapsed=${elapsed}ms ip=${getClientIp(params.req)} path=${params.req.path}`);
      return {
        ok: false,
        status: 429,
        reason: 'too_fast',
        error: 'Submission was too fast. Please take a moment and submit again.',
      };
    }
  }

  // 3. Cloudflare Turnstile verification (enforced strictly whenever TURNSTILE_SECRET_KEY is configured)
  const token = typeof src.turnstileToken === 'string' ? src.turnstileToken : '';
  const tsRes = await verifyTurnstileToken({
    token,
    remoteIp: getClientIp(params.req),
    secretKeyOverride: params.secretKeyOverride,
  });
  if (!tsRes.ok) {
    console.warn(
      `[bot-guard] turnstile rejected ip=${getClientIp(params.req)} path=${params.req.path} codes=${(tsRes.codes || []).join(',')}`
    );
    return {
      ok: false,
      status: 403,
      reason: 'turnstile_failed',
      error: tsRes.error || 'Bot verification failed. Please try again.',
    };
  }

  return { ok: true };
}

export function registerBotGuardRoutes(app: Express) {
  app.get('/api/security/bot-config', (_req: Request, res: Response) => {
    const cfg = getTurnstileConfig();
    return res.json({
      turnstileEnabled: cfg.enabled,
      siteKey: cfg.enabled ? cfg.siteKey : null,
      layers: cfg.enabled
        ? ['cloudflare_turnstile', 'honeypot', 'timing_guard', 'rate_limiting']
        : ['honeypot', 'timing_guard', 'rate_limiting'],
    });
  });
}

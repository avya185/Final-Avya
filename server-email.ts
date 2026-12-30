import nodemailer from 'nodemailer';
import { Resend } from 'resend';

const PLACEHOLDER_RE = /placeholder|your_api_key|your_app_password|gmail_password|my_resend/i;

export interface TransactionalEmailPayload {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

export interface EmailSendResult {
  ok: boolean;
  provider: 'resend' | 'smtp' | 'none';
  id?: string;
  error?: string;
}

export function getEmailProviderConfig() {
  const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
  const resendFrom = (
    process.env.RESEND_FROM || 'MaVionix India Private Limited <onboarding@resend.dev>'
  ).trim();
  const smtpUser = (process.env.GMAIL_USER || 'contactmavionix@gmail.com').trim();
  const smtpPass = (process.env.GMAIL_PASSWORD || '').trim();

  const resendReady = Boolean(resendApiKey && resendApiKey.length >= 10 && !PLACEHOLDER_RE.test(resendApiKey));
  const smtpReady = Boolean(smtpPass && !PLACEHOLDER_RE.test(smtpPass));

  return {
    resendReady,
    resendApiKey: resendReady ? resendApiKey : null,
    resendFrom,
    smtpReady,
    smtpUser,
    smtpPass: smtpReady ? smtpPass : null,
    anyConfigured: resendReady || smtpReady,
  };
}

export async function sendTransactionalEmail(
  payload: TransactionalEmailPayload
): Promise<EmailSendResult> {
  const cfg = getEmailProviderConfig();

  // 1. Prefer Resend SDK when RESEND_API_KEY is configured
  if (cfg.resendReady && cfg.resendApiKey) {
    try {
      const resend = new Resend(cfg.resendApiKey);
      const { data, error } = await resend.emails.send({
        from: cfg.resendFrom,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
        ...(payload.replyTo ? { replyTo: payload.replyTo } : {}),
      });
      if (!error && data?.id) {
        return { ok: true, provider: 'resend', id: data.id };
      }
      console.warn('[email] Resend returned error, checking SMTP fallback:', error?.message);
      if (!cfg.smtpReady) {
        return { ok: false, provider: 'resend', error: error?.message || 'Resend rejected email.' };
      }
    } catch (err: any) {
      console.warn('[email] Resend send threw, checking SMTP fallback:', err?.message || err);
      if (!cfg.smtpReady) {
        return { ok: false, provider: 'resend', error: err?.message || 'Resend network error.' };
      }
    }
  }

  // 2. Fallback to Nodemailer Gmail SMTP when configured
  if (cfg.smtpReady && cfg.smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: cfg.smtpUser, pass: cfg.smtpPass },
      });
      const info = await transporter.sendMail({
        from: `"MaVionix India Private Limited" <${cfg.smtpUser}>`,
        to: Array.isArray(payload.to) ? payload.to.join(', ') : payload.to,
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
        ...(payload.replyTo ? { replyTo: payload.replyTo } : {}),
      });
      return { ok: true, provider: 'smtp', id: info.messageId };
    } catch (err: any) {
      console.error('[email] SMTP fallback failed:', err?.message || err);
      return { ok: false, provider: 'smtp', error: err?.message || 'SMTP delivery failed.' };
    }
  }

  return { ok: false, provider: 'none', error: 'No email provider configured (set RESEND_API_KEY or GMAIL_PASSWORD).' };
}

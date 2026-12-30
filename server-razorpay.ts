import crypto from 'crypto';
import Razorpay from 'razorpay';

export interface RazorpayEnvConfig {
  configured: boolean;
  mode: 'razorpay' | 'sandbox';
  paymentMode: 'live' | 'test';
  keyId: string | null;
  keySecret: string | null;
  webhookSecret: string | null;
  webhookConfigured: boolean;
  livePaymentsEnabled: boolean;
}

const PLACEHOLDER_RE = /placeholder|your_key|your_secret|your_webhook|my_razorpay/i;

function isRealSecret(val: string): boolean {
  return Boolean(val && val.length >= 8 && !PLACEHOLDER_RE.test(val));
}

export function getRazorpayConfig(): RazorpayEnvConfig {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
  const liveEnabled =
    String(process.env.LIVE_PAYMENTS_ENABLED || 'false').trim().toLowerCase() === 'true';
  const paymentModeEnv = (process.env.PAYMENT_MODE || 'test').trim().toLowerCase();

  const hasValidKeyPair = isRealSecret(keyId) && isRealSecret(keySecret);
  const keyMatchesLive = keyId.startsWith('rzp_live_');
  const keyMatchesTest = keyId.startsWith('rzp_test_');

  // Strict separation: live mode only active if explicitly enabled AND live key supplied
  const isLiveMode = paymentModeEnv === 'live' && liveEnabled && keyMatchesLive;
  const configured = hasValidKeyPair && (keyMatchesTest || keyMatchesLive);

  return {
    configured,
    mode: configured ? 'razorpay' : 'sandbox',
    paymentMode: isLiveMode ? 'live' : 'test',
    keyId: configured ? keyId : null,
    keySecret: configured ? keySecret : null,
    webhookSecret: isRealSecret(webhookSecret) ? webhookSecret : null,
    webhookConfigured: isRealSecret(webhookSecret),
    livePaymentsEnabled: liveEnabled,
  };
}

export function createRazorpayClient(cfg = getRazorpayConfig()): Razorpay | null {
  if (!cfg.configured || !cfg.keyId || !cfg.keySecret) return null;
  return new Razorpay({
    key_id: cfg.keyId,
    key_secret: cfg.keySecret,
  });
}

export async function createRazorpayOrder(params: {
  amountPaise: number;
  currency?: string;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ id: string; amount: number; currency: string; status: string }> {
  const cfg = getRazorpayConfig();
  const client = createRazorpayClient(cfg);
  if (!client) {
    throw new Error('Razorpay credentials are not configured on the server.');
  }
  const order = await client.orders.create({
    amount: Math.round(params.amountPaise),
    currency: params.currency || 'INR',
    receipt: params.receipt,
    notes: params.notes || {},
  });
  return {
    id: String(order.id),
    amount: Number(order.amount),
    currency: String(order.currency || 'INR'),
    status: String(order.status || 'created'),
  };
}

export async function fetchRazorpayPayment(paymentId: string): Promise<{
  id: string;
  status: string;
  method?: string;
  orderId?: string;
  errorDescription?: string | null;
} | null> {
  const client = createRazorpayClient();
  if (!client) return null;
  const payment: any = await client.payments.fetch(paymentId);
  return {
    id: String(payment.id),
    status: String(payment.status || 'unknown'),
    method: payment.method ? String(payment.method) : undefined,
    orderId: payment.order_id ? String(payment.order_id) : undefined,
    errorDescription: payment.error_description ? String(payment.error_description) : null,
  };
}

function timingSafeHexEqual(expectedHex: string, actualHex: string): boolean {
  if (!expectedHex || !actualHex) return false;
  try {
    const a = Buffer.from(expectedHex, 'hex');
    const b = Buffer.from(actualHex, 'hex');
    if (a.length === 0 || a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function verifyRazorpayOrderSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  keySecret?: string | null;
}): boolean {
  const secret = params.keySecret ?? getRazorpayConfig().keySecret;
  if (!secret) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest('hex');
  return timingSafeHexEqual(expected, params.signature.trim());
}

export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  webhookSecret?: string | null;
}): boolean {
  const secret = params.webhookSecret ?? getRazorpayConfig().webhookSecret;
  if (!secret) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(params.rawBody)
    .digest('hex');
  return timingSafeHexEqual(expected, params.signature.trim());
}

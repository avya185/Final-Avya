import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ShieldCheck,
  Lock,
  CreditCard,
  Smartphone,
  Landmark,
  Wallet,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Sparkles,
  Receipt,
} from 'lucide-react';
import type { LmsCourseSummary, PaymentRecord } from './LmsTypes';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, any>) => {
      open: () => void;
      on: (event: string, cb: (res: any) => void) => void;
    };
  }
}

interface PaymentGatewayModalProps {
  course: LmsCourseSummary;
  gatewayMode: 'razorpay' | 'sandbox';
  userName: string;
  userEmail: string;
  userPhone?: string | null;
  onClose: () => void;
  onEnrolled: (payment: PaymentRecord | null) => void;
}

type PayMethod = 'upi' | 'card' | 'netbanking' | 'wallet';

const BANKS = ['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra Bank', 'Punjab National Bank'];
const WALLETS = ['PhonePe Wallet', 'Paytm Wallet', 'Amazon Pay', 'Mobikwik'];

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function formatCardInput(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
}

function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export default function PaymentGatewayModal({
  course,
  gatewayMode,
  userName,
  userEmail,
  userPhone,
  onClose,
  onEnrolled,
}: PaymentGatewayModalProps) {
  const [billingName, setBillingName] = useState(userName);
  const [billingEmail, setBillingEmail] = useState(userEmail);
  const [billingPhone, setBillingPhone] = useState(userPhone || '');

  const [method, setMethod] = useState<PayMethod>('upi');
  const [upiId, setUpiId] = useState('student@okaxis');
  const [cardHolder, setCardHolder] = useState(userName);
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [bank, setBank] = useState(BANKS[0]);
  const [wallet, setWallet] = useState(WALLETS[0]);

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedPayment, setCompletedPayment] = useState<PaymentRecord | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !processing) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, processing]);

  const discountInr = Math.max(0, course.mrpInr - course.priceInr);
  const discountPct = course.mrpInr > 0 ? Math.round((discountInr / course.mrpInr) * 100) : 0;

  const validateBilling = (): string | null => {
    if (billingName.trim().length < 2) return 'Enter your full billing name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(billingEmail.trim())) return 'Enter a valid billing email address.';
    return null;
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (processing) return;
    setError(null);

    const bErr = validateBilling();
    if (bErr) {
      setError(bErr);
      return;
    }

    if (gatewayMode === 'sandbox') {
      if (method === 'upi' && !/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim())) {
        setError('Enter a valid UPI ID (e.g. name@okaxis).');
        return;
      }
      if (method === 'card') {
        const digits = cardNumber.replace(/\D/g, '');
        if (cardHolder.trim().length < 2) {
          setError('Enter the cardholder name.');
          return;
        }
        if (digits.length < 13 || digits.length > 19) {
          setError('Enter a valid 13–19 digit card number (test mode).');
          return;
        }
        if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry.trim())) {
          setError('Enter expiry date as MM/YY.');
          return;
        }
        if (!/^\d{3,4}$/.test(cvv.trim())) {
          setError('Enter a valid 3 or 4 digit CVV.');
          return;
        }
      }
    }

    setProcessing(true);
    try {
      const orderRes = await fetch('/api/lms/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          courseId: course.id,
          billingName: billingName.trim(),
          billingEmail: billingEmail.trim(),
          billingPhone: billingPhone.trim(),
        }),
      });
      const orderData = await orderRes.json().catch(() => ({}));
      if (!orderRes.ok) {
        setError(orderData?.error || 'Could not initiate payment order.');
        setProcessing(false);
        return;
      }

      if (orderData.gatewayMode === 'razorpay' && orderData.keyId) {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          setError('Could not load Razorpay Checkout SDK. Check your internet connection and try again.');
          setProcessing(false);
          return;
        }

        const rzp = new window.Razorpay({
          key: orderData.keyId,
          amount: orderData.amountPaise,
          currency: orderData.currency || 'INR',
          name: 'MaVionix India Private Limited',
          description: course.title,
          order_id: orderData.orderId,
          prefill: {
            name: billingName.trim(),
            email: billingEmail.trim(),
            contact: billingPhone.trim(),
          },
          theme: { color: '#6d28d9' },
          handler: async (resp: any) => {
            try {
              const vRes = await fetch('/api/lms/payments/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                  orderId: orderData.orderId,
                  razorpay_payment_id: resp.razorpay_payment_id,
                  razorpay_signature: resp.razorpay_signature,
                  method: 'razorpay',
                }),
              });
              const vData = await vRes.json().catch(() => ({}));
              if (!vRes.ok) {
                setError(vData?.error || 'Payment verification failed.');
                setProcessing(false);
                return;
              }
              setCompletedPayment(vData.payment ?? null);
              setProcessing(false);
            } catch {
              setError('Network error during verification.');
              setProcessing(false);
            }
          },
          modal: {
            ondismiss: () => {
              fetch('/api/lms/payments/record-outcome', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ orderId: orderData.orderId, outcome: 'cancelled' }),
              }).catch(() => {});
              setProcessing(false);
            },
          },
        });
        rzp.on('payment.failed', (fail: any) => {
          fetch('/api/lms/payments/record-outcome', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ orderId: orderData.orderId, outcome: 'failed' }),
          }).catch(() => {});
          setError(fail?.error?.description || 'Payment failed or was cancelled.');
          setProcessing(false);
        });
        rzp.open();
        return;
      }

      // Sandbox Payment verification (brief realistic processing step)
      await new Promise((r) => setTimeout(r, 900));
      const vRes = await fetch('/api/lms/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          orderId: orderData.orderId,
          method,
          details:
            method === 'upi'
              ? { upiId: upiId.trim() }
              : method === 'card'
              ? { cardHolder: cardHolder.trim(), cardNumber: cardNumber.replace(/\D/g, ''), expiry: expiry.trim(), cvv: cvv.trim() }
              : method === 'netbanking'
              ? { bank }
              : { wallet },
        }),
      });
      const vData = await vRes.json().catch(() => ({}));
      if (!vRes.ok) {
        setError(vData?.error || 'Payment verification failed.');
        setProcessing(false);
        return;
      }
      setCompletedPayment(vData.payment ?? null);
      setProcessing(false);
    } catch {
      setError('Network error while connecting to the payment gateway.');
      setProcessing(false);
    }
  };

  const modal = (
    <div
      className="mvx-modal-scrim fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Course Payment Gateway"
      onClick={(e) => {
        if (e.target === e.currentTarget && !processing) onClose();
      }}
    >
      <div className="mvx-solid-modal mvx-no-tilt relative w-full max-w-3xl max-h-[92dvh] overflow-y-auto rounded-2xl border border-[#dfd8ec] dark:border-[#2c2044] bg-white dark:bg-[#100820] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#dfd8ec] dark:border-[#2c2044] bg-[#f7f5fb] dark:bg-[#181028] px-5 py-3.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-100 text-[#582090] dark:bg-purple-500/20 dark:text-[#d8b4fe]">
              <Lock size={15} />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-slate-950 dark:text-white leading-tight truncate">
                {completedPayment ? 'Enrollment Confirmed' : 'Secure Course Checkout'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                MaVionix India Private Limited · {gatewayMode === 'razorpay' ? 'Razorpay Payment Gateway' : 'Razorpay Sandbox Preview'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={processing}
            onClick={onClose}
            aria-label="Close payment gateway"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>

        {completedPayment ? (
          <div className="p-6 sm:p-8 text-center space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300">
              <CheckCircle2 size={32} />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-xl sm:text-2xl font-black text-slate-950 dark:text-white">
                Payment Successful — You&apos;re Enrolled!
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                Your enrollment for <strong>{course.title}</strong> is saved in the database. All Week 1 lessons, labs, quizzes, and assignments are unlocked.
              </p>
            </div>

            <div className="mx-auto max-w-md rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 p-4 text-left text-xs space-y-2">
              <div className="flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-[#582090] dark:text-[#d8b4fe] mb-1">
                <Receipt size={13} />
                Payment Receipt
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Receipt No.</span>
                <span className="font-bold text-slate-900 dark:text-white tabular-nums">{completedPayment.receipt}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Payment ID</span>
                <span className="font-bold text-slate-900 dark:text-white tabular-nums">{completedPayment.paymentId || completedPayment.orderId}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Method</span>
                <span className="font-bold uppercase text-slate-900 dark:text-white">{completedPayment.method || completedPayment.gateway}</span>
              </div>
              <div className="flex justify-between gap-2 border-t border-slate-200 dark:border-white/10 pt-2">
                <span className="font-bold text-slate-700 dark:text-slate-200">Amount Paid</span>
                <span className="font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                  ₹{completedPayment.amountInr.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onEnrolled(completedPayment)}
              style={{ backgroundColor: '#582090', color: '#ffffff' }}
              className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-xs sm:text-sm font-black uppercase tracking-wider shadow-lg hover:opacity-95 cursor-pointer"
            >
              <Sparkles size={15} />
              Start Learning Now
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Left: Order Summary (flat clean column — zero nested boxes) */}
            <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-[#dfd8ec] dark:border-[#2c2044] bg-[#f7f5fb] dark:bg-[#181028] p-5 space-y-4">
              <div className="space-y-2.5">
                <img
                  src={course.coverImage}
                  alt={course.title}
                  className="h-28 w-full rounded-xl object-cover"
                />
                <div>
                  <p className="text-[10px] font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8]">
                    {course.duration} · {course.modulesCount} Modules
                  </p>
                  <p className="text-sm font-black text-[#100820] dark:text-white leading-snug mt-0.5">
                    {course.title}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs border-t border-slate-200 dark:border-white/10 pt-3">
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Program MRP</span>
                  <span className="line-through tabular-nums">₹{course.mrpInr.toLocaleString('en-IN')}</span>
                </div>
                {discountInr > 0 && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-300 font-semibold">
                    <span>Launch Discount ({discountPct}% off)</span>
                    <span className="tabular-nums">-₹{discountInr.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Taxes &amp; GST</span>
                  <span>Included</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 dark:border-white/10 pt-2 text-base font-black text-slate-950 dark:text-white">
                  <span>Total Payable</span>
                  <span className="tabular-nums">₹{course.priceInr.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <ul className="space-y-1.5 text-[11.5px] text-slate-600 dark:text-slate-300">
                {[
                  `${course.lessonsCount} structured lessons across 12 weeks`,
                  '12 weekly assignments + instructor evaluation',
                  'Mandatory Mid-Term & Final Examinations',
                  '6 projects + Capstone & verified certificate',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 size={13} className="shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="flex items-center gap-2 border-t border-slate-200 dark:border-[#2c2044] pt-3 text-[11px] text-slate-600 dark:text-[#b8b8b8]">
                <ShieldCheck size={14} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>256-bit SSL secured checkout &amp; instant SQLite receipt.</span>
              </div>
            </div>

            {/* Right: Payment Form */}
            <form onSubmit={handlePay} className="md:col-span-7 p-5 space-y-4">
              {gatewayMode === 'sandbox' && (
                <div className="rounded-lg border border-amber-200 dark:border-amber-500/35 bg-amber-50 dark:bg-amber-950/35 px-3 py-2 text-[11px] font-semibold text-amber-900 dark:text-amber-200">
                  Razorpay Sandbox Preview — No real money is charged. Add <code className="font-bold">RAZORPAY_KEY_ID</code> &amp; <code className="font-bold">RAZORPAY_KEY_SECRET</code> to <code className="font-bold">.env</code> and restart the server to open live Razorpay Checkout.
                </div>
              )}

              {/* Billing Info */}
              <div className="space-y-2.5">
                <p className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Billing Details
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Full Name *"
                    value={billingName}
                    onChange={(e) => setBillingName(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                    required
                  />
                  <input
                    type="tel"
                    placeholder="Phone / WhatsApp"
                    value={billingPhone}
                    onChange={(e) => setBillingPhone(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                  />
                </div>
                <input
                  type="email"
                  placeholder="Billing Email *"
                  value={billingEmail}
                  onChange={(e) => setBillingEmail(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                  required
                />
              </div>

              {gatewayMode === 'sandbox' && (
                <div className="space-y-3">
                  <p className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Choose Payment Method
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: 'upi' as PayMethod, label: 'UPI', Icon: Smartphone },
                      { id: 'card' as PayMethod, label: 'Card', Icon: CreditCard },
                      { id: 'netbanking' as PayMethod, label: 'Bank', Icon: Landmark },
                      { id: 'wallet' as PayMethod, label: 'Wallet', Icon: Wallet },
                    ].map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setMethod(id);
                          setError(null);
                        }}
                        className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2.5 px-2 text-xs font-bold transition cursor-pointer ${
                          method === id
                            ? 'border-[#582090] bg-purple-50 text-[#582090] dark:border-[#b85ee6]/55 dark:bg-purple-500/15 dark:text-[#d8b4fe]'
                            : 'border-slate-200 bg-white text-slate-700 dark:border-white/10 dark:bg-slate-950 dark:text-slate-300'
                        }`}
                      >
                        <Icon size={16} />
                        {label}
                      </button>
                    ))}
                  </div>

                  {method === 'upi' && (
                    <div className="space-y-1.5 pt-1">
                      <label htmlFor="pay-upi" className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        UPI ID (GPay / PhonePe / Paytm)
                      </label>
                      <input
                        id="pay-upi"
                        type="text"
                        placeholder="name@okaxis"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                      />
                    </div>
                  )}

                  {method === 'card' && (
                    <div className="space-y-2.5 pt-1">
                      <input
                        type="text"
                        placeholder="Name on Card"
                        value={cardHolder}
                        onChange={(e) => setCardHolder(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="4111 1111 1111 1111 (Test Card)"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                        className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="MM/YY"
                          value={expiry}
                          onChange={(e) => setExpiry(formatExpiryInput(e.target.value))}
                          className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                        />
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          placeholder="CVV"
                          value={cvv}
                          onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                        />
                      </div>
                    </div>
                  )}

                  {method === 'netbanking' && (
                    <div className="space-y-1.5 pt-1">
                      <label htmlFor="pay-bank" className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        Select Bank
                      </label>
                      <select
                        id="pay-bank"
                        value={bank}
                        onChange={(e) => setBank(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
                      >
                        {BANKS.map((b) => (
                          <option key={b} value={b}>{b}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {method === 'wallet' && (
                    <div className="space-y-1.5 pt-1">
                      <label htmlFor="pay-wallet" className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        Select Wallet
                      </label>
                      <select
                        id="pay-wallet"
                        value={wallet}
                        onChange={(e) => setWallet(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
                      >
                        {WALLETS.map((w) => (
                          <option key={w} value={w}>{w}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  style={{ textShadow: 'none' }}
                  className="flex items-start gap-2 rounded-lg border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle size={14} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={processing}
                style={{ backgroundColor: '#582090', color: '#ffffff' }}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider shadow-lg hover:opacity-95 disabled:opacity-70 cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Processing Payment...
                  </>
                ) : (
                  <>
                    <Lock size={14} />
                    Pay ₹{course.priceInr.toLocaleString('en-IN')} &amp; Enroll Now
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : null;
}

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BotGuardField, { useBotGuard } from './ui/BotGuardField';

interface AdminLoginPageProps {
  theme: 'light' | 'dark';
  onViewChange: (view: string, slug?: string) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AdminLoginPage({ theme, onViewChange }: AdminLoginPageProps) {
  const { user, loading, login, requestLoginOtp, verifyLoginOtp, logout } = useAuth();

  const [loginMethod, setLoginMethod] = useState<'password' | 'otp'>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [otpStep, setOtpStep] = useState(false);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [devOtpPreview, setDevOtpPreview] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);

  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const botGuard = useBotGuard();

  // If already authenticated as admin, route straight to standalone Admin Dashboard
  useEffect(() => {
    if (!loading && user?.role === 'admin') {
      onViewChange('admin-dashboard');
    }
  }, [loading, user, onViewChange]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = window.setTimeout(() => setResendTimer((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [resendTimer]);

  useEffect(() => {
    if (otpStep) {
      window.setTimeout(() => otpRefs.current[0]?.focus(), 80);
    }
  }, [otpStep]);

  const verifyAdminOrReject = async (): Promise<boolean> => {
    try {
      const meRes = await fetch('/api/auth/me', { credentials: 'include' });
      const meJson = await meRes.json().catch(() => ({}));
      if (meRes.ok && meJson?.user?.role === 'admin') {
        onViewChange('admin-dashboard');
        return true;
      }
      await logout();
      setError('Access denied. This account does not have administrator privileges.');
      return false;
    } catch {
      setError('Could not verify administrator privileges. Please try again.');
      return false;
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoNotice(null);
    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(trimmedEmail)) {
      setError('Enter a valid administrator email address.');
      return;
    }
    if (password.length < 6) {
      setError('Enter your password.');
      return;
    }
    setSubmitting(true);
    const res = await login(trimmedEmail, password, botGuard.getPayload());
    if (!res.ok) {
      botGuard.reset();
      setSubmitting(false);
      setError(res.error || 'Invalid credentials.');
      return;
    }
    await verifyAdminOrReject();
    setSubmitting(false);
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoNotice(null);
    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(trimmedEmail)) {
      setError('Enter a valid administrator email address.');
      return;
    }
    setSubmitting(true);
    const res = await requestLoginOtp(trimmedEmail, botGuard.getPayload());
    setSubmitting(false);
    if (!res.ok) {
      botGuard.reset();
      setError(res.error || 'Could not send OTP.');
      return;
    }
    setOtpStep(true);
    setOtpDigits(['', '', '', '', '', '']);
    setResendTimer(res.cooldownSeconds || 30);
    setDevOtpPreview(res.devOtp || null);
    setInfoNotice(
      res.delivery === 'email'
        ? `A 6-digit verification code was sent to ${trimmedEmail}.`
        : 'Verification code generated (local dev preview shown below).'
    );
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const code = otpDigits.join('');
    if (code.length !== 6) {
      setError('Enter the full 6-digit verification code.');
      return;
    }
    setSubmitting(true);
    const res = await verifyLoginOtp(email.trim().toLowerCase(), code);
    if (!res.ok) {
      setSubmitting(false);
      setError(res.error || 'Invalid or expired OTP.');
      return;
    }
    await verifyAdminOrReject();
    setSubmitting(false);
  };

  const handleOtpDigitChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }
    if (clean.length >= 6) {
      setOtpDigits(clean.slice(0, 6).split(''));
      otpRefs.current[5]?.focus();
      return;
    }
    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = clean.slice(-1);
      return next;
    });
    if (index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  return (
    <section
      className="relative flex min-h-[100dvh] items-center justify-center px-4 py-12"
      aria-label="MaVionix Admin Portal Sign In"
    >
      <div className="w-full max-w-md">
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onViewChange('home')}
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-slate-600 transition-colors hover:text-[#582090] dark:text-slate-300 dark:hover:text-[#e9d5ff] cursor-pointer"
          >
            <ArrowLeft size={14} />
            Back to Website
          </button>
          <button
            type="button"
            onClick={() => onViewChange('login')}
            className="text-xs font-semibold text-slate-500 hover:text-[#582090] dark:text-slate-400 dark:hover:text-[#e9d5ff] cursor-pointer"
          >
            Academy Login →
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="mvx-no-tilt rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-xl dark:border-white/15 dark:bg-[#0b1020]"
        >
          {/* Brand Header */}
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-950 text-white ring-2 ring-purple-500/30 dark:bg-[#582090]/20 dark:text-[#d8b4fe] dark:ring-cyan-400/30">
              <ShieldCheck size={22} />
            </div>
            <p className="text-[10.5px] font-black uppercase tracking-[0.18em] text-[#582090] dark:text-[#d8b4fe]">
              MaVionix India Private Limited
            </p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950 dark:text-white">
              Admin Portal Login
            </h1>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 max-w-xs leading-relaxed">
              Separate administrator sign-in for the Website CRM (Queries, Contacts, Academy Logins) and Platform Administration.
            </p>
          </div>

          {/* Signed in as non-admin notice */}
          {!loading && user && user.role !== 'admin' && (
            <div className="mb-5 space-y-3 rounded-xl border border-amber-300/80 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-400/35 dark:bg-amber-950/35 dark:text-amber-100">
              <p className="font-semibold leading-relaxed">
                You are currently signed in as <strong>{user.email}</strong> (role: <strong>{user.role || 'student'}</strong>). Sign out to log in with an administrator account.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white dark:bg-white dark:text-slate-900 cursor-pointer"
                >
                  <LogOut size={12} />
                  Switch Account
                </button>
                <button
                  type="button"
                  onClick={() => onViewChange('dashboard')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/70 px-3 py-1.5 text-[11px] font-bold cursor-pointer"
                >
                  Go to AI Academy
                </button>
              </div>
            </div>
          )}

          {/* Method Toggle */}
          {!otpStep && (
            <div className="mb-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setLoginMethod('password');
                  setError(null);
                  setInfoNotice(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border py-2 text-[11px] font-bold uppercase tracking-wider transition cursor-pointer ${
                  loginMethod === 'password'
                    ? 'border-[#582090] bg-purple-50 text-[#582090] dark:border-[#b85ee6]/55 dark:bg-purple-500/15 dark:text-[#d8b4fe]'
                    : 'border-slate-200 text-slate-500 hover:border-slate-300 dark:border-white/10 dark:text-slate-400'
                }`}
              >
                <Lock size={12} />
                Password
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMethod('otp');
                  setError(null);
                  setInfoNotice(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border py-2 text-[11px] font-bold uppercase tracking-wider transition cursor-pointer ${
                  loginMethod === 'otp'
                    ? 'border-[#582090] bg-purple-50 text-[#582090] dark:border-[#b85ee6]/55 dark:bg-purple-500/15 dark:text-[#d8b4fe]'
                    : 'border-slate-200 text-slate-500 hover:border-slate-300 dark:border-white/10 dark:text-slate-400'
                }`}
              >
                <KeyRound size={12} />
                Email OTP
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                key="admin-err"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-500/35 dark:bg-rose-950/40 dark:text-rose-200"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}
            {infoNotice && (
              <motion.div
                key="admin-info"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                role="status"
                className="mb-4 flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs font-semibold text-sky-800 dark:border-sky-400/35 dark:bg-sky-950/40 dark:text-sky-200"
              >
                <Info size={15} className="mt-0.5 shrink-0" />
                <span>{infoNotice}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {otpStep ? (
            <form onSubmit={handleVerifyOtp} className="space-y-4" noValidate>
              {devOtpPreview && (
                <div className="rounded-xl border border-amber-300/80 bg-amber-50 px-3 py-2 text-center dark:border-amber-400/35 dark:bg-amber-950/35">
                  <p className="text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-200">
                    Local Dev OTP Preview
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-black tracking-[0.28em] text-amber-900 dark:text-amber-100">
                    {devOtpPreview}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-center gap-2" role="group" aria-label="6-digit OTP code">
                {otpDigits.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => {
                      otpRefs.current[i] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={digit}
                    onChange={(e) => handleOtpDigitChange(i, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(i, e)}
                    aria-label={`OTP digit ${i + 1}`}
                    className="h-12 w-11 rounded-xl border border-slate-300 bg-white text-center font-mono text-lg font-black text-slate-950 focus:border-[#582090] focus:outline-none focus:ring-2 focus:ring-purple-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  />
                ))}
              </div>

              <button
                type="submit"
                disabled={submitting}
                style={{ backgroundColor: '#0f172a', color: '#ffffff' }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-black uppercase tracking-wider hover:opacity-90 disabled:opacity-60 cursor-pointer dark:bg-[#582090]"
              >
                {submitting ? <Loader2 size={15} className="animate-spin" /> : <ShieldCheck size={15} />}
                {submitting ? 'Verifying...' : 'Verify & Open Admin Portal'}
              </button>

              <div className="flex items-center justify-between text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setOtpStep(false);
                    setError(null);
                    setInfoNotice(null);
                  }}
                  className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  ← Change email
                </button>
                <button
                  type="button"
                  disabled={resendTimer > 0 || submitting}
                  onClick={(e) => void handleRequestOtp(e as unknown as React.FormEvent)}
                  className="inline-flex items-center gap-1 text-[#582090] disabled:text-slate-400 dark:text-[#d8b4fe] cursor-pointer"
                >
                  <RefreshCw size={11} />
                  {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          ) : loginMethod === 'password' ? (
            <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="admin-email" className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Admin Email
                </label>
                <div className="relative">
                  <Mail size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="admin-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@mavionix.in"
                    autoComplete="username"
                    required
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#582090] focus:outline-none focus:ring-2 focus:ring-purple-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password"
                    autoComplete="current-password"
                    required
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-10 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#582090] focus:outline-none focus:ring-2 focus:ring-purple-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <BotGuardField guard={botGuard} theme={theme} action="admin-login" compact />

              <button
                type="submit"
                disabled={submitting}
                style={{ background: '#100820', color: '#ffffff' }}
                className="mvx-badge-white w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 text-xs sm:text-sm font-black uppercase tracking-wider shadow-md hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Verifying Admin Access...
                  </>
                ) : (
                  <>
                    Sign In to Admin Portal
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRequestOtp} className="space-y-4" noValidate>
              <div>
                <label htmlFor="admin-otp-email" className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Admin Email
                </label>
                <div className="relative">
                  <Mail size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="admin-otp-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@mavionix.in"
                    autoComplete="username"
                    required
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#582090] focus:outline-none focus:ring-2 focus:ring-purple-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <BotGuardField guard={botGuard} theme={theme} action="admin-login-otp" compact />

              <button
                type="submit"
                disabled={submitting}
                style={{ background: '#100820', color: '#ffffff' }}
                className="mvx-badge-white w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 text-xs sm:text-sm font-black uppercase tracking-wider shadow-md hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Sending OTP...
                  </>
                ) : (
                  <>
                    Send Admin Login OTP
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>
          )}

          <p className="mt-5 border-t border-slate-100 pt-4 text-center text-[11px] text-slate-500 dark:border-white/10 dark:text-slate-400">
            Authorized MaVionix India Private Limited administrators only. Role verification is enforced server-side.
          </p>
        </motion.div>
      </div>
    </section>
  );
}

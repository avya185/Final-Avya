import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Info,
  KeyRound,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BotGuardField, { useBotGuard } from './ui/BotGuardField';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (opts: {
            client_id: string;
            callback: (res: { credential?: string }) => void;
            auto_select?: boolean;
          }) => void;
          renderButton: (
            el: HTMLElement,
            opts: Record<string, string | number>
          ) => void;
        };
      };
    };
  }
}

interface AuthPageProps {
  initialMode: 'login' | 'signup';
  theme?: 'light' | 'dark';
  onViewChange: (view: string) => void;
  onModeSwitch: (mode: 'login' | 'signup') => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getPasswordStrength(pw: string): { label: string; score: number; color: string; cls: string } {
  if (!pw) return { label: '', score: 0, color: '#64748b', cls: '' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d|[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { label: 'Weak', score: 25, color: '#f43f5e', cls: 'mvx-pw-weak' };
  if (score === 2) return { label: 'Fair', score: 50, color: '#f59e0b', cls: 'mvx-pw-fair' };
  if (score === 3) return { label: 'Good', score: 75, color: '#0ea5e9', cls: 'mvx-pw-good' };
  return { label: 'Strong', score: 100, color: '#10b981', cls: 'mvx-pw-strong' };
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export default function AuthPage({ initialMode, theme = 'dark', onViewChange, onModeSwitch }: AuthPageProps) {
  const {
    user,
    loading,
    googleConfigured,
    googleClientId,
    login,
    requestSignupOtp,
    verifySignupOtp,
    requestLoginOtp,
    verifyLoginOtp,
    loginWithGoogle,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [loginMethod, setLoginMethod] = useState<'password' | 'otp'>('password');
  const [otpStep, setOtpStep] = useState(false);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [devOtpPreview, setDevOtpPreview] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);

  const googleBtnRef = useRef<HTMLDivElement>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const botGuard = useBotGuard();

  const resetOtpState = () => {
    setOtpStep(false);
    setOtpDigits(['', '', '', '', '', '']);
    setDevOtpPreview(null);
    setResendTimer(0);
  };

  useEffect(() => {
    setMode(initialMode);
    setConfirmPassword('');
    resetOtpState();
    setError(null);
    setInfoNotice(null);
  }, [initialMode]);

  useEffect(() => {
    if (!loading && user) {
      onViewChange('dashboard');
    }
  }, [user, loading, onViewChange]);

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

  // Load Google Identity Services SDK automatically when GOOGLE_CLIENT_ID is configured
  useEffect(() => {
    if (!googleConfigured || !googleClientId || otpStep) return;
    let cancelled = false;

    const renderGoogleButton = () => {
      if (cancelled || !googleBtnRef.current || !window.google?.accounts?.id) return;
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          if (!response?.credential) {
            setError('Google sign-in did not return a credential.');
            return;
          }
          setError(null);
          setGoogleSubmitting(true);
          const result = await loginWithGoogle(response.credential);
          setGoogleSubmitting(false);
          if (!result.ok) {
            setError(result.error || 'Google sign-in failed.');
            return;
          }
          onViewChange('dashboard');
        },
      });
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: theme === 'dark' ? 'filled_black' : 'outline',
        size: 'large',
        shape: 'pill',
        text: mode === 'signup' ? 'signup_with' : 'continue_with',
        width: Math.min(360, googleBtnRef.current.clientWidth || 320),
      });
    };

    if (window.google?.accounts?.id) {
      renderGoogleButton();
    } else {
      const existing = document.getElementById('google-gsi-sdk') as HTMLScriptElement | null;
      if (existing) {
        existing.addEventListener('load', renderGoogleButton);
        return () => existing.removeEventListener('load', renderGoogleButton);
      }
      const script = document.createElement('script');
      script.id = 'google-gsi-sdk';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = renderGoogleButton;
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
    };
  }, [googleConfigured, googleClientId, mode, theme, otpStep, loginWithGoogle, onViewChange]);

  const strength = getPasswordStrength(password);

  const switchMode = (next: 'login' | 'signup') => {
    setMode(next);
    setConfirmPassword('');
    resetOtpState();
    setError(null);
    setInfoNotice(null);
    onModeSwitch(next);
  };

  const handleUnconfiguredGoogleClick = () => {
    setError(null);
    setInfoNotice(
      'Google Sign-In is wired on the server (POST /api/auth/google + SQLite). To activate the live Google popup, add GOOGLE_CLIENT_ID in .env (see .env.example) and restart the server.'
    );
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
      const chars = clean.slice(0, 6).split('');
      setOtpDigits(chars);
      otpRefs.current[5]?.focus();
      return;
    }
    const digit = clean.slice(-1);
    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (index: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '');
    if (!pasted) return;
    e.preventDefault();
    setOtpDigits((prev) => {
      const next = [...prev];
      for (let i = 0; i < pasted.length && index + i < 6; i++) {
        next[index + i] = pasted[i];
      }
      return next;
    });
    otpRefs.current[Math.min(5, index + pasted.length - 1)]?.focus();
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleSendOtp = async () => {
    setError(null);
    setInfoNotice(null);

    if (mode === 'signup') {
      if (name.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (!EMAIL_RE.test(email.trim())) {
        setError('Please enter a valid email address.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please retype your password.');
        return;
      }
      if (!botGuard.canSubmit) {
        setError('Please complete the human verification check before continuing.');
        return;
      }
      setSubmitting(true);
      const res = await requestSignupOtp(name.trim(), email.trim(), password, confirmPassword, botGuard.getPayload());
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error || 'Failed to send verification OTP.');
        botGuard.reset();
        return;
      }
      botGuard.reset();
      setOtpStep(true);
      setOtpDigits(['', '', '', '', '', '']);
      setDevOtpPreview(res.delivery === 'dev_preview' ? res.devOtp || null : null);
      setResendTimer(res.cooldownSeconds ?? 30);
      if (res.delivery === 'email') {
        setInfoNotice(`We sent a 6-digit verification code to ${email.trim()}.`);
      }
      return;
    }

    if (!EMAIL_RE.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!botGuard.canSubmit) {
      setError('Please complete the human verification check before continuing.');
      return;
    }
    setSubmitting(true);
    const res = await requestLoginOtp(email.trim(), botGuard.getPayload());
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Failed to send sign-in OTP.');
      botGuard.reset();
      return;
    }
    botGuard.reset();
    setOtpStep(true);
    setOtpDigits(['', '', '', '', '', '']);
    setDevOtpPreview(res.delivery === 'dev_preview' ? res.devOtp || null : null);
    setResendTimer(res.cooldownSeconds ?? 30);
    if (res.delivery === 'email') {
      setInfoNotice(`We sent a 6-digit sign-in code to ${email.trim()}.`);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const code = otpDigits.join('');
    if (!/^\d{6}$/.test(code)) {
      setError('Please enter all 6 digits of your verification code.');
      return;
    }

    setSubmitting(true);
    const result =
      mode === 'signup'
        ? await verifySignupOtp(email.trim(), code)
        : await verifyLoginOtp(email.trim(), code);
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error || 'Invalid OTP code.');
      return;
    }
    onViewChange('dashboard');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'signup' || loginMethod === 'otp') {
      await handleSendOtp();
      return;
    }

    setError(null);
    setInfoNotice(null);
    if (!EMAIL_RE.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (!botGuard.canSubmit) {
      setError('Please complete the human verification check before signing in.');
      return;
    }
    setSubmitting(true);
    const result = await login(email.trim(), password, botGuard.getPayload());
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error || 'Authentication failed. Please try again.');
      botGuard.reset();
      return;
    }
    onViewChange('dashboard');
  };

  return (
    <section
      className="relative min-h-[calc(100dvh-60px)] px-4 pt-20 pb-10 sm:px-6 lg:px-8 flex items-center justify-center"
      aria-label={mode === 'login' ? 'Sign In' : 'Create Account'}
    >
      <div className="w-full max-w-[460px] relative z-10">
        <button
          type="button"
          onClick={() => onViewChange('get-started')}
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-[#582090] dark:text-slate-300 dark:hover:text-[#e9d5ff] transition cursor-pointer"
        >
          <ArrowLeft size={14} />
          Back to Get Started
        </button>

        <div className="mvx-no-tilt overflow-hidden rounded-2xl border border-purple-200/80 dark:border-[#582090]/30 bg-white dark:bg-[#090b16] shadow-2xl">
          <div className="mvx-auth-form p-6 sm:p-8 bg-white dark:bg-[#0b0f1f]">
            {/* Brand Header */}
            <div className="flex items-center justify-center gap-2.5 mb-5">
              <img src="/mavionix-logo.png" alt="MaVionix India Private Limited" className="h-9 w-9 rounded-xl object-contain" />
              <span className="flex flex-col leading-none">
                <span className="text-base font-black text-slate-950 dark:text-white leading-none">
                  MaVionix India Private Limited
                </span>
                <span className="mt-1 text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#582090] dark:text-[#d8b4fe] leading-none">
                  AI Academy
                </span>
              </span>
            </div>

            {/* Dedicated Admin Portal Button (above Sign In / Create Account) */}
            <button
              type="button"
              onClick={() => onViewChange('admin-login')}
              className="mb-3.5 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-[11.5px] font-black uppercase tracking-wider text-slate-900 transition-colors hover:border-[#582090] hover:bg-purple-50 hover:text-[#582090] dark:border-white/15 dark:bg-slate-900/90 dark:text-slate-100 dark:hover:border-[#c878f8] dark:hover:bg-purple-500/15 dark:hover:text-[#e9d5ff] cursor-pointer"
            >
              <ShieldCheck size={14} className="text-[#582090] dark:text-[#d8b4fe]" />
              Admin Portal Login
              <ArrowRight size={13} />
            </button>

            {/* Mode Switch Tabs */}
            <div
              className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-slate-900/90 p-1 mb-5"
              role="tablist"
              aria-label="Authentication mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                style={
                  mode === 'login'
                    ? { background: '#582090', color: '#ffffff' }
                    : undefined
                }
                className={`rounded-lg py-2 text-xs font-black uppercase tracking-wider transition cursor-pointer ${
                  mode === 'login'
                    ? 'shadow-sm mvx-badge-white'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => switchMode('signup')}
                style={
                  mode === 'signup'
                    ? { background: '#582090', color: '#ffffff' }
                    : undefined
                }
                className={`rounded-lg py-2 text-xs font-black uppercase tracking-wider transition cursor-pointer ${
                  mode === 'signup'
                    ? 'shadow-sm mvx-badge-white'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            {otpStep ? (
              /* ---------- 6-Digit OTP Verification Step ---------- */
              <form onSubmit={handleVerifyOtp} className="space-y-4" noValidate>
                <div className="space-y-1 text-center">
                  <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-purple-100 text-[#582090] dark:bg-purple-500/20 dark:text-[#d8b4fe]">
                    <KeyRound size={20} />
                  </div>
                  <h2 className="text-xl font-black tracking-tight text-slate-950 dark:text-white">
                    Enter 6-Digit OTP
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Verify <span className="font-bold text-slate-900 dark:text-white">{email.trim()}</span> to{' '}
                    {mode === 'signup' ? 'finish creating your account.' : 'sign in securely.'}
                  </p>
                </div>

                {devOtpPreview && (
                  <div
                    role="status"
                    className="rounded-xl border border-amber-300/80 bg-amber-50 px-3.5 py-2.5 text-center dark:border-amber-400/35 dark:bg-amber-950/35"
                  >
                    <p className="text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-200">
                      Local Dev Preview · SMTP Not Configured
                    </p>
                    <p className="mt-1 font-mono text-lg font-black tracking-[0.28em] text-amber-900 dark:text-amber-100">
                      {devOtpPreview}
                    </p>
                  </div>
                )}

                <AnimatePresence mode="wait">
                  {error && (
                    <motion.div
                      key="otp-error"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-500/35 dark:bg-rose-950/40 dark:text-rose-200"
                    >
                      <AlertCircle size={15} className="shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </motion.div>
                  )}
                  {infoNotice && (
                    <motion.div
                      key="otp-info"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      role="status"
                      className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs font-semibold text-sky-800 dark:border-sky-400/35 dark:bg-sky-950/40 dark:text-sky-200"
                    >
                      <Info size={15} className="shrink-0 mt-0.5" />
                      <span>{infoNotice}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* 6 OTP Boxes */}
                <div className="flex items-center justify-center gap-2" role="group" aria-label="6-digit OTP code">
                  {otpDigits.map((digit, i) => (
                    <input
                      key={i}
                      ref={(el) => {
                        otpRefs.current[i] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={i === 0 ? 'one-time-code' : 'off'}
                      maxLength={6}
                      value={digit}
                      onChange={(e) => handleOtpDigitChange(i, e.target.value)}
                      onPaste={(e) => handleOtpPaste(i, e)}
                      onKeyDown={(e) => handleOtpKeyDown(i, e)}
                      aria-label={`OTP digit ${i + 1}`}
                      className="mvx-auth-input h-12 w-11 sm:h-13 sm:w-12 rounded-xl border border-slate-300 bg-white text-slate-950 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-center font-mono text-lg font-black tabular-nums focus:border-[#582090] focus:outline-none focus:ring-2 focus:ring-purple-500/25"
                    />
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  style={{ background: '#582090', color: '#ffffff' }}
                  className="mvx-badge-white w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 px-5 text-xs sm:text-sm font-black uppercase tracking-wider shadow-lg hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Verifying OTP...
                    </>
                  ) : (
                    <>
                      {mode === 'signup' ? 'Verify & Create Account' : 'Verify & Sign In'}
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>

                <div className="flex items-center justify-between pt-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      resetOtpState();
                      setError(null);
                      setInfoNotice(null);
                    }}
                    className="text-slate-600 hover:text-[#582090] dark:text-slate-300 dark:hover:text-[#e9d5ff] cursor-pointer"
                  >
                    ← Change email
                  </button>

                  <button
                    type="button"
                    disabled={resendTimer > 0 || submitting}
                    onClick={handleSendOtp}
                    className="inline-flex items-center gap-1 text-[#582090] hover:underline disabled:text-slate-400 disabled:no-underline disabled:cursor-not-allowed dark:text-[#d8b4fe] cursor-pointer tabular-nums"
                  >
                    <RefreshCw size={12} />
                    {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                  </button>
                </div>
              </form>
            ) : (
              /* ---------- Email / Password / Google Step ---------- */
              <>
                <div className="mb-4 space-y-1">
                  <h2 className="text-2xl font-black tracking-tight text-slate-950 dark:text-white">
                    {mode === 'login' ? 'Welcome Back' : 'Start Learning AI Free'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    {mode === 'login'
                      ? 'Sign in with Google, password, or a 6-digit email OTP.'
                      : 'Create your account and verify your email with a 6-digit OTP.'}
                  </p>
                </div>

                {/* Google Sign-In / Sign-Up */}
                <div className="mb-4">
                  {googleConfigured ? (
                    <div className="flex flex-col items-center gap-2">
                      <div ref={googleBtnRef} className="w-full flex justify-center min-h-[40px]" />
                      {googleSubmitting && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#582090] dark:text-[#d8b4fe]">
                          <Loader2 size={13} className="animate-spin" />
                          Verifying Google account...
                        </span>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleUnconfiguredGoogleClick}
                      className="mvx-google-btn w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-800 shadow-sm hover:bg-slate-50 hover:border-[#582090] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 dark:hover:border-[#c878f8] transition cursor-pointer"
                    >
                      <GoogleIcon />
                      {mode === 'signup' ? 'Sign up with Google' : 'Continue with Google'}
                    </button>
                  )}
                </div>

                {/* OR Divider */}
                <div className="relative flex items-center gap-3 my-4" aria-hidden="true">
                  <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                    or with email
                  </span>
                  <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                </div>

                {/* Login Method Toggle (Password vs Email OTP) */}
                {mode === 'login' && (
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMethod('password');
                        setError(null);
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-[11px] font-bold uppercase tracking-wider transition cursor-pointer ${
                        loginMethod === 'password'
                          ? 'border-[#582090] bg-purple-50 text-[#582090] dark:border-[#b85ee6]/55 dark:bg-purple-500/15 dark:text-[#d8b4fe]'
                          : 'border-slate-200 bg-transparent text-slate-500 hover:border-slate-300 dark:border-white/10 dark:text-slate-400'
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
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-[11px] font-bold uppercase tracking-wider transition cursor-pointer ${
                        loginMethod === 'otp'
                          ? 'border-[#582090] bg-purple-50 text-[#582090] dark:border-[#b85ee6]/55 dark:bg-purple-500/15 dark:text-[#d8b4fe]'
                          : 'border-slate-200 bg-transparent text-slate-500 hover:border-slate-300 dark:border-white/10 dark:text-slate-400'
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
                      key="auth-error"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      role="alert"
                      className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-500/35 dark:bg-rose-950/40 dark:text-rose-200"
                    >
                      <AlertCircle size={15} className="shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </motion.div>
                  )}
                  {infoNotice && (
                    <motion.div
                      key="auth-info"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      role="status"
                      className="mb-4 flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs font-semibold text-sky-800 dark:border-sky-400/35 dark:bg-sky-950/40 dark:text-sky-200"
                    >
                      <Info size={15} className="shrink-0 mt-0.5" />
                      <span>{infoNotice}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                  {mode === 'signup' && (
                    <div>
                      <label
                        htmlFor="auth-name"
                        className="block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5"
                      >
                        Full Name
                      </label>
                      <div className="relative">
                        <User
                          size={15}
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          id="auth-name"
                          type="text"
                          autoComplete="name"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g. Aarav Sharma"
                          className="mvx-auth-input w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/90 pl-10 pr-4 py-2.5 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#582090] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail
                        size={15}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        id="auth-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="mvx-auth-input w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/90 pl-10 pr-4 py-2.5 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#582090] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                      />
                    </div>
                  </div>

                  {(mode === 'signup' || loginMethod === 'password') && (
                    <div>
                      <label
                        htmlFor="auth-password"
                        className="block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <Lock
                          size={15}
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          id="auth-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                          className="mvx-auth-input w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/90 pl-10 pr-11 py-2.5 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#582090] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        >
                          {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>

                      {mode === 'signup' && password.length > 0 && (
                        <div className="mt-2 space-y-1">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{ width: `${strength.score}%`, backgroundColor: strength.color }}
                            />
                          </div>
                          <p className={`text-[10px] font-bold uppercase tracking-wider ${strength.cls}`}>
                            Strength: {strength.label}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {mode === 'signup' && (
                    <div>
                      <label
                        htmlFor="auth-confirm-password"
                        className="block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5"
                      >
                        Retype Password
                      </label>
                      <div className="relative">
                        <Lock
                          size={15}
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          id="auth-confirm-password"
                          type={showConfirmPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          required
                          value={confirmPassword}
                          onChange={(e) => {
                            const val = e.target.value;
                            setConfirmPassword(val);
                            if (error && error.includes('Passwords do not match') && val === password) {
                              setError(null);
                            }
                          }}
                          placeholder="Re-enter your password"
                          aria-invalid={confirmPassword.length > 0 && confirmPassword !== password}
                          className="mvx-auth-input w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/90 pl-10 pr-11 py-2.5 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#582090] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((v) => !v)}
                          aria-label={showConfirmPassword ? 'Hide retyped password' : 'Show retyped password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        >
                          {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                      {confirmPassword.length > 0 && (
                        <p
                          className={`mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider ${
                            confirmPassword === password ? 'mvx-pw-strong' : 'mvx-pw-weak'
                          }`}
                        >
                          {confirmPassword === password ? (
                            <>
                              <CheckCircle2 size={12} />
                              Passwords match
                            </>
                          ) : (
                            <>
                              <AlertCircle size={12} />
                              Passwords do not match
                            </>
                          )}
                        </p>
                      )}
                    </div>
                  )}

                  <BotGuardField guard={botGuard} theme={theme} action={mode === 'signup' ? 'signup' : 'login'} compact />

                  <button
                    type="submit"
                    disabled={submitting}
                    style={{ background: '#582090', color: '#ffffff' }}
                    className="mvx-badge-white w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 px-5 text-xs sm:text-sm font-black uppercase tracking-wider shadow-lg hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed transition cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        {mode === 'signup' || loginMethod === 'otp' ? 'Sending OTP...' : 'Signing In...'}
                      </>
                    ) : (
                      <>
                        {mode === 'signup'
                          ? 'Send Verification OTP'
                          : loginMethod === 'otp'
                          ? 'Send Sign-In OTP'
                          : 'Sign In to Dashboard'}
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>
                </form>

                <p className="mt-5 text-center text-xs text-slate-600 dark:text-slate-400">
                  {mode === 'login' ? (
                    <>
                      New to MaVionix India Private Limited Academy?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('signup')}
                        className="font-black text-[#582090] hover:underline dark:text-[#d8b4fe] cursor-pointer"
                      >
                        Create a free account
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="font-black text-[#582090] hover:underline dark:text-[#d8b4fe] cursor-pointer"
                      >
                        Sign in here
                      </button>
                    </>
                  )}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

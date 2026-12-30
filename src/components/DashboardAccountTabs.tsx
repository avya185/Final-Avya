import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import {
  User,
  UserCog,
  Mail,
  Phone,
  Briefcase,
  Building2,
  MapPin,
  Target,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Upload,
  Trash2,
  Award,
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  Lock,
  Activity,
  Bell,
  Download,
  ExternalLink,
  Globe,
  Linkedin,
  Home,
  Sun,
  Moon,
  LogOut,
  Printer,
  Copy,
  Check,
  X,
  BookOpen,
  Sparkles,
  FileText,
  MessageSquare,
  RefreshCw,
} from 'lucide-react';
import {
  ActivityItem,
  AuthUser,
  CourseProgressMap,
  NotificationPreferences,
  OtpRequestResult,
  ProfileUpdatePayload,
} from '../context/AuthContext';
import type { CertificateEligibility } from './lms/LmsTypes';
import { AI_COURSES, AICourse, getAllCourseLessons } from '../data/aiCourses';
import {
  formatCountdownParts,
  formatIstDate,
  formatIstDateTime,
  type CourseScheduleInfo,
} from '../utils/lmsSchedule';

const LEARNING_GOALS = [
  'AI Solutions & Automation',
  'Prompt Engineering & LLMs',
  'RAG Chatbots & Agents',
  'Website Development + AI',
  'Upskilling for My Team',
  'Career Growth in AI',
];

const EVENT_LABELS: Record<string, string> = {
  signup: 'Account created',
  signup_otp_sent: 'Signup OTP requested',
  signup_otp_verified: 'Account verified via OTP',
  login: 'Signed in',
  login_otp_sent: 'Sign-in OTP requested',
  login_otp_verified: 'Signed in via OTP',
  link_google_login: 'Google account linked',
  logout: 'Signed out',
  profile_updated: 'Profile updated',
  email_verify_otp_sent: 'Email verification OTP requested',
  email_verified: 'Current email verified via OTP',
  email_change_otp_sent: 'Email change OTP requested',
  email_changed: 'Email address updated via OTP',
  password_changed: 'Password changed',
};

function formatDate(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatDateTime(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getAvatarInitial(name: string) {
  return (name.trim()[0] || 'U').toUpperCase();
}

function AvatarBadge({ user, size = 'lg' }: { user: AuthUser; size?: 'md' | 'lg' | 'xl' }) {
  const cls =
    size === 'xl'
      ? 'h-20 w-20 text-2xl'
      : size === 'lg'
      ? 'h-16 w-16 text-xl'
      : 'h-12 w-12 text-base';
  if (user.avatarUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt={user.name}
        referrerPolicy="no-referrer"
        className={`${cls} shrink-0 rounded-full object-cover ring-2 ring-purple-400/60 shadow-md`}
      />
    );
  }
  return (
    <div
      className={`mvx-badge-white flex ${cls} shrink-0 items-center justify-center rounded-full font-black uppercase shadow-md`}
      style={{ background: '#582090', color: '#ffffff' }}
      aria-hidden="true"
    >
      {getAvatarInitial(user.name)}
    </div>
  );
}

/* --------------------- 1. My Profile Tab --------------------- */
export function ProfileOverviewTab({
  user,
  progress,
  stats,
  isEnrolled,
  onEditClick,
  onOpenCourse,
}: {
  user: AuthUser;
  progress: CourseProgressMap;
  stats: { enrolledCount: number; completedLessons: number; completedCourses: number; overallPct: number };
  isEnrolled?: boolean;
  onEditClick: () => void;
  onOpenCourse: (course: AICourse) => void;
}) {
  const enrolledCourses = AI_COURSES.filter((c) => progress[c.id]?.enrolled);
  const showActiveCourse = Boolean(isEnrolled) && enrolledCourses.length > 0;

  return (
    <div className="space-y-6">
      <div className="mvx-no-tilt overflow-hidden rounded-2xl border border-[#dfd8ec] dark:border-[#2c2044] bg-white dark:bg-[#100820]">
        <div
          className="h-24 sm:h-28 w-full relative"
          style={{ background: '#401070' }}
          aria-hidden="true"
        />

        <div className="px-5 sm:px-7 pb-6">
          <div className="-mt-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5 relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4 min-w-0">
              <div className="rounded-full p-1 bg-white dark:bg-[#100820] inline-flex w-fit">
                <AvatarBadge user={user} size="xl" />
              </div>
              <div className="min-w-0 pb-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-950 dark:text-white truncate">
                    {user.name}
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <CheckCircle2 size={11} />
                    {user.provider === 'google' ? 'Google Verified' : user.emailVerified ? 'Email Verified' : 'Active Member'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-[#582090] dark:text-[#d8b4fe] mt-0.5">
                  {user.headline || 'AI Academy Learner'}
                  {user.company ? ` · ${user.company}` : ''}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onEditClick}
              style={{ background: '#582090', color: '#ffffff' }}
              className="mvx-badge-white inline-flex items-center justify-center gap-2 self-start sm:self-auto rounded-xl px-4 py-2.5 text-xs font-black uppercase tracking-wider shadow-md hover:-translate-y-0.5 transition cursor-pointer"
            >
              <UserCog size={14} />
              Edit Profile
            </button>
          </div>

          {user.bio ? (
            <p className="mb-5 max-w-3xl text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {user.bio}
            </p>
          ) : (
            <p className="mb-5 text-xs sm:text-sm italic text-slate-500 dark:text-slate-400">
              No bio added yet. Click &ldquo;Edit Profile&rdquo; to share your role, goals, and background.
            </p>
          )}

          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 divide-y sm:divide-y-0 border-t border-slate-200 dark:border-white/10 pt-2">
            {[
              { label: 'Email Address', value: user.email, Icon: Mail },
              { label: 'Phone / WhatsApp', value: user.phone || 'Not added', Icon: Phone },
              { label: 'Date of Birth', value: user.dateOfBirth ? formatDate(user.dateOfBirth) : 'Not added', Icon: Calendar },
              { label: 'Gender', value: user.gender || 'Not added', Icon: User },
              { label: 'Role / Headline', value: user.headline || 'Not added', Icon: Briefcase },
              { label: 'Company / Team', value: user.company || 'Not added', Icon: Building2 },
              { label: 'Street Address', value: user.address || 'Not added', Icon: Home },
              { label: 'City / Location', value: user.location || 'Not added', Icon: MapPin },
              { label: 'Country', value: user.country || 'Not added', Icon: Globe },
              { label: 'Learning Goal', value: user.learningGoal || 'AI Solutions & Automation', Icon: Target },
              { label: 'Member Since', value: formatDate(user.createdAt), Icon: Calendar },
              { label: 'Overall Progress', value: `${stats.overallPct}% (${stats.completedLessons} lessons)`, Icon: Sparkles },
            ].map(({ label, value, Icon }) => (
              <div
                key={label}
                className="flex items-start gap-3 py-3 border-b border-slate-100 dark:border-white/5"
              >
                <Icon size={15} className="shrink-0 mt-0.5 text-purple-600 dark:text-[#d8b4fe]" />
                <div className="min-w-0">
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {label}
                  </dt>
                  <dd className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                    {value}
                  </dd>
                </div>
              </div>
            ))}
          </dl>

          {(user.skills || user.linkedinUrl || user.websiteUrl) && (
            <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-200/70 dark:border-white/10 pt-4">
              {user.skills ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {user.skills
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-purple-200/80 bg-purple-50 px-2.5 py-0.5 text-[11px] font-bold text-[#582090] dark:border-purple-400/30 dark:bg-purple-500/15 dark:text-[#d8b4fe]"
                      >
                        {skill}
                      </span>
                    ))}
                </div>
              ) : (
                <span />
              )}

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {user.linkedinUrl && (
                  <a
                    href={user.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#582090] dark:text-slate-200"
                  >
                    <Linkedin size={13} />
                    LinkedIn
                  </a>
                )}
                {user.websiteUrl && (
                  <a
                    href={user.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#582090] dark:text-slate-200"
                  >
                    <Globe size={13} />
                    Website
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Active Course Snapshot (flat divided row inside profile, shown only after enrollment) */}
      {showActiveCourse && (
      <div className="border-t border-slate-200 dark:border-[#2c2044] pt-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-black uppercase tracking-wider text-[#100820] dark:text-white flex items-center gap-2">
            <BookOpen size={15} className="text-[#582090] dark:text-[#c878f8]" />
            Active Course
          </h3>
        </div>
          <div className="divide-y divide-slate-200 dark:divide-[#2c2044] border-y border-slate-200 dark:border-[#2c2044]">
            {enrolledCourses.map((course) => {
              const lessons = getAllCourseLessons(course);
              const done = (progress[course.id]?.completedLessons || []).filter((id) =>
                lessons.some((l) => l.id === id)
              ).length;
              const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
              return (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => onOpenCourse(course)}
                  className="flex w-full items-center gap-4 py-3.5 px-1 text-left hover:bg-[#f7f5fb] dark:hover:bg-[#181028] transition cursor-pointer"
                >
                  <img
                    src={course.coverImage}
                    alt={course.title}
                    className="h-14 w-20 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate text-xs sm:text-sm font-black text-[#100820] dark:text-white">
                      {course.title}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-[#b8b8b8] tabular-nums">
                      {done} / {lessons.length} lessons · {pct}%
                    </p>
                    <div className="max-w-md h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#2c2044]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          background: pct === 100 ? '#059669' : '#582090',
                        }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
      </div>
      )}
    </div>
  );
}

/* --------------------- 2. Edit Profile Tab --------------------- */
export function EditProfileTab({
  user,
  onSave,
  onRequestEmailOtp,
  onVerifyEmailOtp,
  onCancel,
}: {
  user: AuthUser;
  onSave: (payload: ProfileUpdatePayload) => Promise<{ ok: boolean; error?: string }>;
  onRequestEmailOtp: (newEmail?: string) => Promise<OtpRequestResult & { email?: string; purpose?: string }>;
  onVerifyEmailOtp: (otp: string) => Promise<{ ok: boolean; error?: string; changed?: boolean }>;
  onCancel: () => void;
}) {
  // Profile details state
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || '');
  const [dateOfBirth, setDateOfBirth] = useState(user.dateOfBirth || '');
  const [gender, setGender] = useState(user.gender || '');
  const [headline, setHeadline] = useState(user.headline || '');
  const [company, setCompany] = useState(user.company || '');
  const [skills, setSkills] = useState(user.skills || '');
  const [linkedinUrl, setLinkedinUrl] = useState(user.linkedinUrl || '');
  const [websiteUrl, setWebsiteUrl] = useState(user.websiteUrl || '');
  const [address, setAddress] = useState(user.address || '');
  const [location, setLocation] = useState(user.location || '');
  const [country, setCountry] = useState(user.country || '');
  const [learningGoal, setLearningGoal] = useState(user.learningGoal || LEARNING_GOALS[0]);
  const [bio, setBio] = useState(user.bio || '');
  const [avatarUrl, setAvatarUrl] = useState<string>(user.avatarUrl || '');
  const [avatarUrlInput, setAvatarUrlInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // Email change / verification OTP state
  const [newEmailInput, setNewEmailInput] = useState('');
  const [emailOtpTarget, setEmailOtpTarget] = useState<string | null>(null);
  const [emailOtpPurpose, setEmailOtpPurpose] = useState<'verify_email' | 'change_email' | null>(null);
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [emailDevOtp, setEmailDevOtp] = useState<string | null>(null);
  const [emailResendSec, setEmailResendSec] = useState(0);
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailErr, setEmailErr] = useState<string | null>(null);
  const [emailMsg, setEmailMsg] = useState<string | null>(null);

  useEffect(() => {
    setName(user.name);
    setPhone(user.phone || '');
    setDateOfBirth(user.dateOfBirth || '');
    setGender(user.gender || '');
    setHeadline(user.headline || '');
    setCompany(user.company || '');
    setSkills(user.skills || '');
    setLinkedinUrl(user.linkedinUrl || '');
    setWebsiteUrl(user.websiteUrl || '');
    setAddress(user.address || '');
    setLocation(user.location || '');
    setCountry(user.country || '');
    setLearningGoal(user.learningGoal || LEARNING_GOALS[0]);
    setBio(user.bio || '');
    setAvatarUrl(user.avatarUrl || '');
  }, [user]);

  useEffect(() => {
    if (emailResendSec <= 0) return;
    const t = window.setTimeout(() => setEmailResendSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [emailResendSec]);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      setError('Please choose a PNG, JPG, or WebP image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image is too large. Please pick an image under 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 256;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/webp', 0.85);
        setAvatarUrl(compressed);
        setAvatarUrlInput('');
        setError(null);
      };
      img.onerror = () => setError('Could not process that image file.');
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const applyAvatarUrl = () => {
    const url = avatarUrlInput.trim();
    if (!url) return;
    if (!/^https?:\/\/.+/i.test(url)) {
      setError('Please enter a valid https:// image URL.');
      return;
    }
    setAvatarUrl(url);
    setAvatarUrlInput('');
    setError(null);
  };

  const triggerEmailOtp = async (target?: string) => {
    setEmailErr(null);
    setEmailMsg(null);
    const trimmed = target?.trim().toLowerCase();
    if (trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailErr('Please enter a valid email address.');
      return;
    }
    setEmailBusy(true);
    const res = await onRequestEmailOtp(trimmed);
    setEmailBusy(false);
    if (!res.ok) {
      setEmailErr(res.error || 'Could not send verification OTP.');
      return;
    }
    setEmailOtpTarget(res.email || trimmed || user.email);
    setEmailOtpPurpose(res.purpose === 'change_email' ? 'change_email' : 'verify_email');
    setEmailOtpCode('');
    setEmailDevOtp(res.delivery === 'dev_preview' ? res.devOtp || null : null);
    setEmailResendSec(res.cooldownSeconds ?? 30);
    if (res.delivery === 'email') {
      setEmailMsg(`Sent a 6-digit verification code to ${res.email || trimmed || user.email}.`);
    }
  };

  const handleConfirmEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailErr(null);
    setEmailMsg(null);
    const code = emailOtpCode.replace(/\D/g, '');
    if (!/^\d{6}$/.test(code)) {
      setEmailErr('Please enter the 6-digit OTP code.');
      return;
    }
    setEmailBusy(true);
    const res = await onVerifyEmailOtp(code);
    setEmailBusy(false);
    if (!res.ok) {
      setEmailErr(res.error || 'Invalid OTP code.');
      return;
    }
    setEmailOtpTarget(null);
    setEmailOtpPurpose(null);
    setEmailOtpCode('');
    setEmailDevOtp(null);
    setNewEmailInput('');
    setEmailMsg(
      res.changed
        ? 'Your email address has been changed and verified.'
        : 'Your current email address is now verified.'
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters long.');
      return;
    }

    setSaving(true);
    const res = await onSave({
      name: name.trim(),
      phone: phone.trim() || null,
      dateOfBirth: dateOfBirth.trim() || null,
      gender: gender.trim() || null,
      headline: headline.trim() || null,
      company: company.trim() || null,
      skills: skills.trim() || null,
      linkedinUrl: linkedinUrl.trim() || null,
      websiteUrl: websiteUrl.trim() || null,
      address: address.trim() || null,
      location: location.trim() || null,
      country: country.trim() || null,
      learningGoal: learningGoal || null,
      bio: bio.trim() || null,
      avatarUrl: avatarUrl.trim() || null,
    });
    setSaving(false);

    if (!res.ok) {
      setError(res.error || 'Could not save profile changes.');
      return;
    }
    setSavedMsg('All profile details saved to your account.');
  };

  const inputCls =
    'mvx-auth-input w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-medium focus:border-[#582090] focus:outline-none focus:ring-2 focus:ring-purple-500/20';

  return (
    <div className="rounded-2xl border border-[#dfd8ec] dark:border-[#2c2044] bg-white dark:bg-[#100820] divide-y divide-slate-200 dark:divide-[#2c2044]">
      {/* Section 1: Email Address Change & OTP Verification */}
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-slate-950 dark:text-white flex items-center gap-2">
              <Mail size={18} className="text-purple-600 dark:text-[#d8b4fe]" />
              Email Address &amp; OTP Verification
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              Verify your current email or change to a new email using a 6-digit one-time passcode (OTP).
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[10.5px] font-black uppercase tracking-wider ${
              user.emailVerified
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/35 dark:bg-amber-950/35 dark:text-amber-200'
            }`}
          >
            {user.emailVerified ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
            {user.emailVerified ? 'Verified' : 'Unverified'}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/50 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Current Email
            </p>
            <p className="text-sm font-bold text-slate-950 dark:text-white truncate">{user.email}</p>
          </div>
          {!user.emailVerified && !emailOtpTarget && (
            <button
              type="button"
              disabled={emailBusy}
              onClick={() => triggerEmailOtp()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-950/40 dark:text-amber-200 cursor-pointer disabled:opacity-60"
            >
              {emailBusy ? <Loader2 size={13} className="animate-spin" /> : <KeyRound size={13} />}
              Verify Current Email (OTP)
            </button>
          )}
        </div>

        {user.provider === 'google' ? (
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Your email is linked to Google Sign-In. Manage primary email changes directly in your Google Account.
          </p>
        ) : (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
            <div className="flex-1">
              <label htmlFor="new-email-change" className="block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5">
                Change to New Email Address
              </label>
              <input
                id="new-email-change"
                type="email"
                placeholder="new-email@example.com"
                value={newEmailInput}
                onChange={(e) => setNewEmailInput(e.target.value)}
                className={inputCls}
              />
            </div>
            <button
              type="button"
              disabled={emailBusy || !newEmailInput.trim()}
              onClick={() => triggerEmailOtp(newEmailInput)}
              style={{ background: '#582090', color: '#ffffff' }}
              className="mvx-badge-white inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-black uppercase tracking-wider shadow-sm hover:-translate-y-0.5 disabled:opacity-55 cursor-pointer"
            >
              {emailBusy ? <Loader2 size={13} className="animate-spin" /> : <KeyRound size={13} />}
              Send OTP
            </button>
          </div>
        )}

        {emailErr && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-500/35 dark:bg-rose-950/40 dark:text-rose-200">
            <AlertCircle size={14} className="shrink-0 mt-0.5" />
            <span>{emailErr}</span>
          </div>
        )}
        {emailMsg && (
          <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
            <span>{emailMsg}</span>
          </div>
        )}

        {emailOtpTarget && (
          <form onSubmit={handleConfirmEmailOtp} className="space-y-3 rounded-xl border border-purple-200 dark:border-[#582090]/30 bg-purple-50/40 dark:bg-purple-950/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                Enter the 6-digit OTP sent to <span className="text-[#582090] dark:text-[#d8b4fe]">{emailOtpTarget}</span>
              </p>
              <button
                type="button"
                onClick={() => {
                  setEmailOtpTarget(null);
                  setEmailOtpCode('');
                  setEmailDevOtp(null);
                  setEmailErr(null);
                }}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            {emailDevOtp && (
              <div className="rounded-xl border border-amber-300/80 bg-amber-50 px-3.5 py-2 text-center dark:border-amber-400/35 dark:bg-amber-950/40">
                <p className="text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-200">
                  Local Dev Preview · SMTP Not Configured
                </p>
                <p className="mt-0.5 text-lg font-black tracking-[0.26em] text-amber-900 dark:text-amber-100">
                  {emailDevOtp}
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter 6-digit OTP"
                value={emailOtpCode}
                onChange={(e) => setEmailOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                aria-label="6-digit email verification OTP"
                className={`${inputCls} text-center tracking-[0.28em] font-black tabular-nums`}
              />
              <button
                type="submit"
                disabled={emailBusy}
                style={{ background: '#059669', color: '#ffffff' }}
                className="mvx-badge-white inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                {emailBusy ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                Confirm OTP
              </button>
              <button
                type="button"
                disabled={emailResendSec > 0 || emailBusy}
                onClick={() => triggerEmailOtp(emailOtpPurpose === 'change_email' ? emailOtpTarget : undefined)}
                className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border border-slate-300 dark:border-white/15 px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-50 cursor-pointer tabular-nums"
              >
                <RefreshCw size={12} />
                {emailResendSec > 0 ? `${emailResendSec}s` : 'Resend'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Section 2: Profile Photo + Personal & Professional Details */}
      <form
        onSubmit={handleSubmit}
        className="p-5 sm:p-6 space-y-6"
        noValidate
      >
        <div className="border-b border-slate-200/80 dark:border-white/10 pb-4">
          <h2 className="text-lg font-black text-slate-950 dark:text-white flex items-center gap-2">
            <UserCog size={19} className="text-purple-600 dark:text-[#d8b4fe]" />
            Profile Photo &amp; Personal Details
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
            Add your photo, phone number, personal details, social links, and AI learning goal.
          </p>
        </div>

        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              key="prof-err"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-500/35 dark:bg-rose-950/40 dark:text-rose-200"
            >
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </motion.div>
          )}
          {savedMsg && (
            <motion.div
              key="prof-ok"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              role="status"
              className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-950/40 dark:text-emerald-200"
            >
              <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
              <span>{savedMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Add / Upload / URL Profile Photo */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/50 p-4">
          <AvatarBadge user={{ ...user, name: name || user.name, avatarUrl: avatarUrl || null }} size="lg" />
          <div className="flex-1 space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-purple-300 bg-purple-50 px-3.5 py-2 text-xs font-bold text-[#582090] hover:bg-purple-100 dark:border-purple-400/40 dark:bg-purple-500/15 dark:text-[#d8b4fe] cursor-pointer transition">
                <Upload size={13} />
                Upload Photo
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarUpload}
                  className="sr-only"
                />
              </label>
              {avatarUrl && (
                <button
                  type="button"
                  onClick={() => setAvatarUrl('')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-950/40 dark:text-rose-200 cursor-pointer transition"
                >
                  <Trash2 size={13} />
                  Remove
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="url"
                placeholder="Or paste photo URL (https://...)"
                value={avatarUrlInput}
                onChange={(e) => setAvatarUrlInput(e.target.value)}
                className="mvx-auth-input flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={applyAvatarUrl}
                className="rounded-xl border border-slate-300 dark:border-white/15 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Use URL
              </button>
            </div>
          </div>
        </div>

        {/* All Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5">
              Full Name *
            </label>
            <input id="prof-name" type="text" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </div>

          <div>
            <label htmlFor="prof-phone" className="block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5">
              Phone / WhatsApp Number
            </label>
            <input id="prof-phone" type="tel" maxLength={32} placeholder="+91 98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
          </div>

          <div>
            <label htmlFor="prof-dob" className="block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5">
              Date of Birth
            </label>
            <input id="prof-dob" type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className={inputCls} />
          </div>

          <div>
            <label htmlFor="prof-gender" className="block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5">
              Gender
            </label>
            <select id="prof-gender" value={gender} onChange={(e) => setGender(e.target.value)} className={inputCls}>
              <option value="">Prefer not to say</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Non-binary">Non-binary</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="prof-headline" className="block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5">
              Role / Headline
            </label>
            <input id="prof-headline" type="text" maxLength={80} placeholder="e.g. Founder, Developer, Student" value={headline} onChange={(e) => setHeadline(e.target.value)} className={inputCls} />
          </div>

          <div>
            <label htmlFor="prof-company" className="block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5">
              Company / Organization
            </label>
            <input id="prof-company" type="text" maxLength={80} placeholder="e.g. MaVionix India Private Limited" value={company} onChange={(e) => setCompany(e.target.value)} className={inputCls} />
          </div>

          <div>
            <label htmlFor="prof-linkedin" className="block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5">
              LinkedIn Profile URL
            </label>
            <input id="prof-linkedin" type="url" placeholder="https://linkedin.com/in/yourname" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} className={inputCls} />
          </div>

          <div>
            <label htmlFor="prof-website" className="block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5">
              Website / Portfolio URL
            </label>
            <input id="prof-website" type="url" placeholder="https://yourwebsite.com" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} className={inputCls} />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="prof-address" className="block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5">
              Street Address / Area
            </label>
            <input id="prof-address" type="text" maxLength={180} placeholder="House/Office, Sector, Landmark" value={address} onChange={(e) => setAddress(e.target.value)} className={inputCls} />
          </div>

          <div>
            <label htmlFor="prof-location" className="block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5">
              City / State
            </label>
            <input id="prof-location" type="text" maxLength={100} placeholder="e.g. Delhi NCR" value={location} onChange={(e) => setLocation(e.target.value)} className={inputCls} />
          </div>

          <div>
            <label htmlFor="prof-country" className="block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5">
              Country
            </label>
            <input id="prof-country" type="text" maxLength={64} placeholder="e.g. India" value={country} onChange={(e) => setCountry(e.target.value)} className={inputCls} />
          </div>

          <div>
            <label htmlFor="prof-skills" className="block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5">
              Skills / Interests (comma-separated)
            </label>
            <input id="prof-skills" type="text" maxLength={220} placeholder="Prompt Engineering, Python, React, n8n" value={skills} onChange={(e) => setSkills(e.target.value)} className={inputCls} />
          </div>

          <div>
            <label htmlFor="prof-goal" className="block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5">
              Primary Learning Goal
            </label>
            <select id="prof-goal" value={learningGoal} onChange={(e) => setLearningGoal(e.target.value)} className={inputCls}>
              {LEARNING_GOALS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="prof-bio" className="text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Short Bio
              </label>
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                {bio.length} / 400
              </span>
            </div>
            <textarea
              id="prof-bio"
              rows={3}
              maxLength={400}
              placeholder="Tell us what AI or website projects you're building or learning..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className={`${inputCls} resize-y`}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-200/80 dark:border-white/10">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-300 dark:border-white/15 bg-transparent px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            style={{ background: '#582090', color: '#ffffff' }}
            className="mvx-badge-white inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-black uppercase tracking-wider shadow-md hover:-translate-y-0.5 disabled:opacity-60 transition cursor-pointer"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
            {saving ? 'Saving...' : 'Save All Details'}
          </button>
        </div>
      </form>
    </div>
  );
}

/* --------------------- 3. Certificates Tab --------------------- */
export function CertificatesTab({
  user,
  progress,
  isEnrolled,
  eligibility,
  overallWeighted = 0,
  completedLessons = 0,
  totalLessons = 63,
  submittedAssignments = 0,
  totalAssignments = 12,
  midtermUnlocked = false,
  finalUnlocked = false,
  cohortSchedule = null,
  onOpenCourse,
  onGoToLearning,
  onOpenExam,
  onOpenCapstone,
}: {
  user: AuthUser;
  progress: CourseProgressMap;
  isEnrolled?: boolean;
  eligibility?: CertificateEligibility;
  overallWeighted?: number;
  completedLessons?: number;
  totalLessons?: number;
  submittedAssignments?: number;
  totalAssignments?: number;
  midtermUnlocked?: boolean;
  finalUnlocked?: boolean;
  cohortSchedule?: CourseScheduleInfo | null;
  onOpenCourse: (course: AICourse) => void;
  onGoToLearning?: () => void;
  onOpenExam?: (type: 'midterm' | 'final') => void;
  onOpenCapstone?: () => void;
}) {
  const [previewCourse, setPreviewCourse] = useState<AICourse | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const makeCertId = (courseId: string) =>
    `MVX-AI-${courseId.slice(0, 6).toUpperCase()}-${user.id.slice(0, 6).toUpperCase()}`;

  const handleCopy = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const course = AI_COURSES[0];
  const hasActiveEnrollment = isEnrolled ?? Object.values(progress).some((p) => Boolean(p?.enrolled));

  if (!hasActiveEnrollment) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] p-8 sm:p-10 text-center shadow-sm space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-100 text-[#582090] dark:bg-purple-500/20 dark:text-[#d8b4fe]">
          <Award size={26} />
        </div>
        <div className="space-y-1.5 max-w-md mx-auto">
          <h2 className="text-xl font-black text-slate-950 dark:text-white">
            No Certification
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            No enrolled courses. Enroll in a course to track progress and earn a verified certificate.
          </p>
        </div>
        <div className="flex items-center justify-center pt-1">
          <button
            type="button"
            onClick={() => onOpenCourse(course)}
            style={{ background: '#582090', color: '#ffffff' }}
            className="mvx-badge-white inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-5 text-xs font-black uppercase tracking-wider shadow-sm cursor-pointer"
          >
            <BookOpen size={14} />
            View Courses
          </button>
        </div>
      </div>
    );
  }

  const earned = Boolean(eligibility?.eligible);
  const certId = makeCertId(course.id);

  const lessonPct = totalLessons ? Math.min(100, Math.round((completedLessons / totalLessons) * 100)) : 0;
  const assignPct = totalAssignments ? Math.min(100, Math.round((submittedAssignments / totalAssignments) * 100)) : 0;
  const gradeRatioPct = Math.min(100, Math.round((Math.min(70, overallWeighted) / 70) * 100));

  const checks: Array<{
    key: string;
    label: string;
    detail: string;
    ok: boolean;
    pct?: number;
    actionLabel?: string;
    onAction?: () => void;
  }> = [
    {
      key: 'lessons',
      label: 'Complete all 12-week lessons',
      detail: `${completedLessons} / ${totalLessons} lessons completed (${lessonPct}%)`,
      ok: Boolean(eligibility?.allLessonsDone),
      pct: lessonPct,
      actionLabel: 'Open Lessons',
      onAction: () => (onGoToLearning ? onGoToLearning() : onOpenCourse(course)),
    },
    {
      key: 'assignments',
      label: 'Submit all 12 weekly assignments',
      detail: `${submittedAssignments} / ${totalAssignments} submitted · Delivered Mon, due Sun 11:59 PM IST`,
      ok: Boolean(eligibility?.allAssignmentsSubmitted),
      pct: assignPct,
      actionLabel: 'View Assignments',
      onAction: () => (onGoToLearning ? onGoToLearning() : onOpenCourse(course)),
    },
    {
      key: 'midterm',
      label: 'Pass Mid-Term Examination (≥ 70%)',
      detail: eligibility?.midtermPassed
        ? 'Passed — Week 5 onwards unlocked'
        : midtermUnlocked
        ? 'Ready to attempt (120 min · 100 marks)'
        : 'Unlocks after completing Weeks 1–4',
      ok: Boolean(eligibility?.midtermPassed),
      actionLabel: eligibility?.midtermPassed ? 'View Results' : midtermUnlocked ? 'Open Exam' : 'View Pattern',
      onAction: onOpenExam ? () => onOpenExam('midterm') : undefined,
    },
    {
      key: 'final',
      label: 'Pass Final Examination (≥ 70%)',
      detail: eligibility?.finalPassed
        ? 'Passed — Final assessment complete'
        : finalUnlocked
        ? 'Ready to attempt (120 min · 100 marks)'
        : 'Unlocks after Week 12 requirements',
      ok: Boolean(eligibility?.finalPassed),
      actionLabel: eligibility?.finalPassed ? 'View Results' : finalUnlocked ? 'Open Exam' : 'View Pattern',
      onAction: onOpenExam ? () => onOpenExam('final') : undefined,
    },
    {
      key: 'capstone',
      label: 'Final Capstone approved by instructor',
      detail: eligibility?.capstoneApproved
        ? 'Approved by MaVionix Engineering Team'
        : 'Submit deployed application, GitHub repo & documentation in Week 12',
      ok: Boolean(eligibility?.capstoneApproved),
      actionLabel: 'Open Capstone',
      onAction: onOpenCapstone,
    },
    {
      key: 'grade',
      label: 'Achieve ≥ 70% overall weighted grade',
      detail: `${overallWeighted}% current / 70% passing threshold`,
      ok: Boolean(eligibility?.overallPassed),
      pct: gradeRatioPct,
    },
  ];

  const metCount = checks.filter((c) => c.ok).length;
  const readinessPct = Math.round(
    (lessonPct * 0.25 +
      assignPct * 0.25 +
      (eligibility?.midtermPassed ? 100 : 0) * 0.15 +
      (eligibility?.finalPassed ? 100 : 0) * 0.15 +
      (eligibility?.capstoneApproved ? 100 : 0) * 0.1 +
      gradeRatioPct * 0.1)
  );
  const cd = cohortSchedule ? formatCountdownParts(cohortSchedule.countdownMs) : null;

  return (
    <div className="space-y-6">
      {/* Main Certificate Readiness Card (clean single-level card with hairline rows inside) */}
      <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] shadow-xs overflow-hidden">
        {/* Top Progress Header */}
        <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-white/10 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#582090] dark:text-[#d8b4fe]">
                  Verified Certificate Tracker
                </span>
                <span
                  className={`text-[10.5px] font-bold uppercase tracking-wider ${
                    earned ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  · {earned ? 'Eligible & Unlocked' : 'In Progress'}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-950 dark:text-white leading-snug">
                {course.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Complete every requirement below to earn your verifiable MaVionix India Private Limited digital certificate.
              </p>
            </div>

            <div className="shrink-0 sm:text-right">
              <p className="text-3xl font-bold tabular-nums text-slate-950 dark:text-white leading-none">
                {earned ? 100 : readinessPct}%
              </p>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                {metCount} / {checks.length} requirements met
              </p>
            </div>
          </div>

          {/* Overall Readiness Bar */}
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${earned ? 100 : Math.max(2, readinessPct)}%`,
                background: earned ? '#059669' : '#582090',
              }}
            />
          </div>
        </div>

        {/* 6 Numbered Requirement Rows */}
        <ol className="divide-y divide-slate-100 dark:divide-white/5">
          {checks.map((c, idx) => (
            <li
              key={c.key}
              className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3.5 min-w-0 flex-1">
                {c.ok ? (
                  <CheckCircle2 size={18} className="text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-slate-300 dark:border-slate-600 text-[10px] font-bold text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {idx + 1}
                  </span>
                )}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p
                      className={`text-sm font-semibold ${
                        c.ok ? 'text-slate-950 dark:text-white' : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {c.label}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{c.detail}</p>
                  {typeof c.pct === 'number' && (
                    <div className="max-w-sm h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${c.pct}%`,
                          background: c.ok ? '#059669' : '#6d28d9',
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>

              {c.actionLabel && c.onAction && (
                <button
                  type="button"
                  onClick={c.onAction}
                  className="shrink-0 self-start sm:self-center rounded-lg border border-slate-200 dark:border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 transition cursor-pointer"
                >
                  {c.actionLabel}
                </button>
              )}
            </li>
          ))}
        </ol>

        {/* Cohort Start & Assignment Cadence Strip */}
        {cohortSchedule && (
          <div className="border-t border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/45 px-5 sm:px-6 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs">
            <div className="space-y-0.5">
              <p className="font-semibold text-slate-900 dark:text-white">
                {cohortSchedule.hasStarted
                  ? `Cohort Active · Started ${formatIstDate(cohortSchedule.cohortStart)}`
                  : `Course Starts: ${formatIstDateTime(cohortSchedule.cohortStart)}`}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Enrolled {formatIstDate(cohortSchedule.enrolledAt)} · Assignments delivered Monday · Due Sunday 11:59 PM IST
              </p>
            </div>
            {cd && cohortSchedule.countdownTarget && (
              <div className="inline-flex items-center gap-2 shrink-0">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {cohortSchedule.countdownLabel}
                </span>
                <span className="font-mono font-bold tabular-nums text-[#582090] dark:text-[#d8b4fe]">
                  {cd.days}d:{cd.hours}h:{cd.minutes}m:{cd.seconds}s
                </span>
              </div>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div className="border-t border-slate-200 dark:border-white/10 px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {earned ? (
              <>
                <button
                  type="button"
                  onClick={() => setPreviewCourse(course)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 transition cursor-pointer"
                >
                  <Award size={14} />
                  View Certificate
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(certId)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  {copiedId === certId ? <Check size={13} /> : <Copy size={13} />}
                  {copiedId === certId ? 'Copied ID' : certId}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => (onGoToLearning ? onGoToLearning() : onOpenCourse(course))}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 dark:bg-[#582090] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:hover:bg-purple-500 transition cursor-pointer"
              >
                Continue Coursework
              </button>
            )}
            <a
              href="#verify-certificate"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 transition"
            >
              Verify a Certificate
            </a>
          </div>
          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
            Preview ID: {certId}
          </span>
        </div>
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {previewCourse && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mvx-modal-scrim fixed inset-0 z-[120] flex items-center justify-center p-4"
                role="dialog"
                aria-modal="true"
                aria-label="Certificate Preview"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="mvx-solid-modal mvx-no-tilt w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-amber-400/70 bg-white dark:bg-[#100820] shadow-2xl"
                >
                  <div className="p-6 sm:p-10 text-center space-y-4">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setPreviewCourse(null)}
                        aria-label="Close certificate preview"
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-white/15 cursor-pointer"
                      >
                        <X size={16} />
                      </button>
                    </div>
                    <img src="/mavionix-logo.png" alt="MaVionix India Private Limited" className="mx-auto h-12 w-12 object-contain" />
                    <p className="text-[11px] font-black uppercase tracking-[0.28em] text-[#582090] dark:text-[#d8b4fe]">
                      Certificate of Completion
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Awarded by MaVionix India Private Limited · AI Academy
                    </p>
                    <h3 className="text-2xl sm:text-3xl font-black text-slate-950 dark:text-white pt-2">
                      {user.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                      has successfully completed all modules of
                    </p>
                    <p className="text-lg font-black text-[#582090] dark:text-[#d8b4fe]">
                      {previewCourse.title}
                    </p>
                    <p className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400 pt-2">
                      ID: {makeCertId(previewCourse.id)} · Issued {formatDate(progress[previewCourse.id]?.updatedAt)}
                    </p>
                    <div className="flex flex-col items-center gap-1.5 pt-2">
                      <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs">
                        <QRCodeSVG
                          value={`${typeof window !== 'undefined' ? window.location.origin : 'https://www.mavionix.in'}/#verify-certificate?id=${encodeURIComponent(makeCertId(previewCourse.id))}`}
                          size={88}
                          level="M"
                        />
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Scan to Verify Authenticity
                      </span>
                    </div>
                    <div className="flex flex-wrap justify-center gap-3 pt-4">
                      <button
                        type="button"
                        onClick={async () => {
                          const cid = makeCertId(previewCourse.id);
                          const verifyUrl = `${window.location.origin}/#verify-certificate?id=${encodeURIComponent(cid)}`;
                          const mod = await import('./lms/pdfDocuments');
                          await mod.downloadCertificatePdf({
                            studentName: user.name,
                            courseTitle: previewCourse.title,
                            certId: cid,
                            issuedDate: formatDate(progress[previewCourse.id]?.updatedAt),
                            overallScore: overallWeighted,
                            verifyUrl,
                          });
                        }}
                        style={{ background: '#582090', color: '#ffffff' }}
                        className="mvx-badge-white inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-black uppercase tracking-wider cursor-pointer"
                      >
                        <Download size={14} />
                        Download PDF Certificate
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-white/15 px-4 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
                      >
                        <Printer size={14} />
                        Print
                      </button>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}

/* --------------------- 4. Security & Activity Tab --------------------- */
export function SecurityTab({
  user,
  onChangePassword,
  onFetchActivity,
}: {
  user: AuthUser;
  onChangePassword: (curr: string, next: string, confirm: string) => Promise<{ ok: boolean; error?: string }>;
  onFetchActivity: () => Promise<ActivityItem[]>;
}) {
  const [currPw, setCurrPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [loadingActivity, setLoadingActivity] = useState(true);

  useEffect(() => {
    let active = true;
    setLoadingActivity(true);
    onFetchActivity().then((items) => {
      if (active) {
        setActivity(items);
        setLoadingActivity(false);
      }
    });
    return () => {
      active = false;
    };
  }, [onFetchActivity]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!currPw) {
      setError('Enter your current password.');
      return;
    }
    if (newPw.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }
    if (newPw !== confirmPw) {
      setError('New passwords do not match.');
      return;
    }
    setSubmitting(true);
    const res = await onChangePassword(currPw, newPw, confirmPw);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Could not update password.');
      return;
    }
    setCurrPw('');
    setNewPw('');
    setConfirmPw('');
    setSuccess('Password updated successfully.');
    onFetchActivity().then(setActivity);
  };

  return (
    <div className="rounded-2xl border border-[#dfd8ec] dark:border-[#2c2044] bg-white dark:bg-[#100820] p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-6 space-y-4">
        <div className="space-y-4">
          <h2 className="text-lg font-black text-slate-950 dark:text-white flex items-center gap-2">
            <ShieldCheck size={19} className="text-emerald-500" />
            Account Security
          </h2>

          <div className="space-y-2.5 text-xs sm:text-sm">
            <div className="flex items-center justify-between rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/50 px-3.5 py-2.5">
              <span className="font-bold text-slate-600 dark:text-slate-300">Email Verification</span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                {user.emailVerified ? 'Verified' : 'Standard'}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/50 px-3.5 py-2.5">
              <span className="font-bold text-slate-600 dark:text-slate-300">Sign-In Method</span>
              <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#582090] dark:bg-purple-500/20 dark:text-[#d8b4fe]">
                {user.provider === 'google' ? 'Google OAuth' : 'Email + Password / OTP'}
              </span>
            </div>
          </div>

          {user.provider === 'google' ? (
            <div className="rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-xs font-semibold text-sky-900 dark:border-sky-400/35 dark:bg-sky-950/35 dark:text-sky-200">
              Your account is authenticated through Google Sign-In. Manage your password directly in your Google Account security settings.
            </div>
          ) : (
            <form onSubmit={handlePasswordSubmit} className="space-y-3 pt-2 border-t border-slate-200/70 dark:border-white/10">
              <h3 className="text-sm font-black text-slate-950 dark:text-white flex items-center gap-1.5">
                <KeyRound size={15} className="text-purple-600 dark:text-[#d8b4fe]" />
                Change Password
              </h3>

              {error && (
                <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-500/35 dark:bg-rose-950/40 dark:text-rose-200">
                  <AlertCircle size={14} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
              {success && (
                <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-950/40 dark:text-emerald-200">
                  <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
                  <span>{success}</span>
                </div>
              )}

              <div className="relative">
                <Lock size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPw ? 'text' : 'password'}
                  placeholder="Current password"
                  value={currPw}
                  onChange={(e) => setCurrPw(e.target.value)}
                  className="mvx-auth-input w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-10 py-2.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                >
                  {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              <input
                type={showPw ? 'text' : 'password'}
                placeholder="New password (min 6 characters)"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                className="mvx-auth-input w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm"
              />
              <input
                type={showPw ? 'text' : 'password'}
                placeholder="Retype new password"
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                className="mvx-auth-input w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                disabled={submitting}
                style={{ background: '#582090', color: '#ffffff' }}
                className="mvx-badge-white inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                {submitting && <Loader2 size={14} className="animate-spin" />}
                Update Password
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="lg:col-span-6 lg:border-l lg:border-slate-200 dark:lg:border-[#2c2044] lg:pl-8 space-y-4">
        <div>
          <h3 className="text-lg font-black text-[#100820] dark:text-white flex items-center gap-2 mb-3">
            <Activity size={18} className="text-[#582090] dark:text-[#c878f8]" />
            Recent Account Activity
          </h3>
          {loadingActivity ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">Loading activity log...</p>
          ) : activity.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">No recent activity recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/10">
              {activity.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 dark:text-slate-100 truncate">
                      {EVENT_LABELS[item.event] || item.event}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                      via {item.provider}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatDateTime(item.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* --------------------- 5. Preferences & More Tab --------------------- */
export function SettingsMoreTab({
  user,
  progress,
  theme,
  onThemeToggle,
  onSaveNotifications,
  onViewChange,
  onLogout,
}: {
  user: AuthUser;
  progress: CourseProgressMap;
  theme: 'light' | 'dark';
  onThemeToggle: () => void;
  onSaveNotifications: (prefs: NotificationPreferences) => Promise<{ ok: boolean; error?: string }>;
  onViewChange: (view: string) => void;
  onLogout: () => void;
}) {
  const [prefs, setPrefs] = useState<NotificationPreferences>(
    user.notifications || { courseUpdates: true, productNews: false, weeklyDigest: true }
  );
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsSaved, setPrefsSaved] = useState(false);

  const togglePref = async (key: keyof NotificationPreferences) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    setSavingPrefs(true);
    setPrefsSaved(false);
    const res = await onSaveNotifications(next);
    setSavingPrefs(false);
    if (res.ok) {
      setPrefsSaved(true);
      window.setTimeout(() => setPrefsSaved(false), 1800);
    }
  };

  const handleExportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      organization: 'MaVionix India Private Limited',
      profile: {
        name: user.name,
        email: user.email,
        headline: user.headline,
        company: user.company,
        phone: user.phone,
        location: user.location,
        learningGoal: user.learningGoal,
        bio: user.bio,
        memberSince: user.createdAt,
      },
      courseProgress: progress,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mavionix-learning-data-${user.name.toLowerCase().replace(/\s+/g, '-') || 'user'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-2xl border border-[#dfd8ec] dark:border-[#2c2044] bg-white dark:bg-[#100820] p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-7 space-y-6">
        {/* Notifications */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-black text-slate-950 dark:text-white flex items-center gap-2">
              <Bell size={18} className="text-purple-600 dark:text-[#d8b4fe]" />
              Preferences &amp; Notifications
            </h2>
            {savingPrefs && <Loader2 size={14} className="animate-spin text-purple-600" />}
            {prefsSaved && (
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-300">Saved</span>
            )}
          </div>

          <div className="space-y-3">
            {[
              {
                key: 'courseUpdates' as const,
                title: 'Course & Lesson Updates',
                desc: 'Get notified when new AI lessons or prompt blueprints are added.',
              },
              {
                key: 'weeklyDigest' as const,
                title: 'Weekly Learning Digest',
                desc: 'Receive a summary of your progress and recommended next lesson.',
              },
              {
                key: 'productNews' as const,
                title: 'MaVionix India Private Limited News',
                desc: 'Updates on AI Solutions & Website Development launches and workshops.',
              },
            ].map(({ key, title, desc }) => (
              <label
                key={key}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/50 p-3.5 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-black text-slate-950 dark:text-white">{title}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs[key]}
                  onChange={() => togglePref(key)}
                  className="h-4 w-4 accent-purple-600 shrink-0 cursor-pointer"
                />
              </label>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/50 p-3.5">
            <div>
              <p className="text-xs sm:text-sm font-black text-slate-950 dark:text-white">Display Theme</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Currently using {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}.
              </p>
            </div>
            <button
              type="button"
              onClick={onThemeToggle}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>
        </div>

        {/* Data Export */}
        <div className="border-t border-slate-200 dark:border-[#2c2044] pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-black text-slate-950 dark:text-white flex items-center gap-2">
              <Download size={16} className="text-purple-600 dark:text-[#d8b4fe]" />
              Export My Learning Data
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              Download a JSON copy of your profile details and completed AI course progress.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportData}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-purple-300 dark:border-purple-400/40 bg-purple-50 dark:bg-purple-500/15 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-[#582090] dark:text-[#d8b4fe] hover:bg-purple-100 cursor-pointer"
          >
            <Download size={14} />
            Download JSON
          </button>
        </div>
      </div>

      {/* More Options & Quick Links */}
      <div className="lg:col-span-5 lg:border-l lg:border-slate-200 dark:lg:border-[#2c2044] lg:pl-8 space-y-6">
        <div className="space-y-3">
          <h3 className="text-base font-black text-slate-950 dark:text-white">
            Account Support
          </h3>
          <div className="space-y-1.5">
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Need help with your MaVionix India Private Limited AI Academy course, progress, or account? Reach our support desk directly.
            </p>
            <a
              href="mailto:contactmavionix@gmail.com?subject=AI%20Academy%20Support"
              className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-purple-50 hover:text-[#582090] dark:text-slate-200 dark:hover:bg-purple-500/15 dark:hover:text-[#e9d5ff] transition"
            >
              <span className="flex items-center gap-2.5">
                <Mail size={14} className="text-purple-600 dark:text-[#d8b4fe]" />
                Email Support (contactmavionix@gmail.com)
              </span>
              <ExternalLink size={12} className="opacity-60" />
            </a>
            <a
              href="https://wa.me/917065132579?text=Hi%20MaVionix%20India%20Private%20Limited%2C%20I%20need%20help%20with%20my%20AI%20Academy%20account."
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-500/15 transition"
            >
              <span className="flex items-center gap-2.5">
                <MessageSquare size={14} />
                WhatsApp Support (+91 70651-32579)
              </span>
              <ExternalLink size={12} className="opacity-60" />
            </a>
          </div>
        </div>

        <div className="border-t border-rose-200 dark:border-rose-500/35 pt-5 space-y-3">
          <h3 className="text-sm font-black text-rose-800 dark:text-rose-200">Session Control</h3>
          <p className="text-xs text-rose-700/90 dark:text-rose-200/80">
            Sign out cleanly from this device and revoke your active session cookie.
          </p>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-600 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:bg-rose-700 transition cursor-pointer"
          >
            <LogOut size={14} />
            Log Out
          </button>
        </div>
      </div>
    </div>
  );
}

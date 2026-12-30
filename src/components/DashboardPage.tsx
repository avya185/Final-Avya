import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookOpen,
  CheckCircle2,
  Award,
  Sparkles,
  X,
  ChevronRight,
  Code2,
  UserCog,
  ShieldCheck,
  User,
  Settings,
  GraduationCap,
  Calendar,
  AlertCircle,
  Layers,
  CreditCard,
  Bell,
  BarChart3,
  Copy,
  Check,
  Search,
  LogOut,
  ArrowRight,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  AICourse,
  CourseLesson,
  CourseWeek,
  FLAGSHIP_COURSE,
  getAllCourseLessons,
} from '../data/aiCourses';
import { getLessonChapter } from '../data/lessonChapters';
import {
  ProfileOverviewTab,
  EditProfileTab,
  CertificatesTab,
  SecurityTab,
  SettingsMoreTab,
} from './DashboardAccountTabs';
import AssignmentModal from './lms/AssignmentModal';
import QuizModal from './lms/QuizModal';
import ExamModal from './lms/ExamModal';
import InstructorPanel from './lms/InstructorPanel';
import AdminPanel from './lms/AdminPanel';
import CoursesCatalogPage from './lms/CoursesCatalogPage';
import StudentPaymentsPanel from './lms/StudentPaymentsPanel';
import NotificationsPanel from './lms/NotificationsPanel';
import CourseOverviewModal from './lms/CourseOverviewModal';
import PaymentGatewayModal from './lms/PaymentGatewayModal';
import CourseWorkspaceView, { type WorkspaceSectionTab } from './lms/CourseWorkspaceView';

const PdfViewerModal = React.lazy(() => import('./lms/PdfViewerModal'));
import {
  type CoursesCatalogPayload,
  type LmsCourseSummary,
  type LmsStatePayload,
  type PaymentRecord,
} from './lms/LmsTypes';
import {
  formatCountdownParts,
  formatIstDate,
  formatIstDateTime,
  getCourseSchedule,
} from '../utils/lmsSchedule';

interface DashboardPageProps {
  theme: 'light' | 'dark';
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  onThemeToggle: () => void;
  onViewChange: (view: string, slug?: string) => void;
}

const VALID_TABS = new Set([
  'courses',
  'learning',
  'payments',
  'notifications',
  'profile',
  'edit-profile',
  'certificates',
  'security',
  'settings',
  'instructor',
]);

export default function DashboardPage({
  theme,
  activeTab = 'courses',
  onTabChange,
  onThemeToggle,
  onViewChange,
}: DashboardPageProps) {
  const {
    user,
    progress,
    loading,
    logout,
    updateProfile,
    requestEmailOtp,
    verifyEmailOtp,
    changePassword,
    fetchActivity,
  } = useAuth();

  const [lms, setLms] = useState<LmsStatePayload | null>(null);
  const [lmsError, setLmsError] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<CoursesCatalogPayload | null>(null);
  const [overviewCourse, setOverviewCourse] = useState<LmsCourseSummary | null>(null);
  const [checkoutCourse, setCheckoutCourse] = useState<LmsCourseSummary | null>(null);
  const [enrollingFree, setEnrollingFree] = useState(false);
  const [enrollToast, setEnrollToast] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [copiedCode, setCopiedCode] = useState(false);
  const [selectedWeekNum, setSelectedWeekNum] = useState<number>(1);
  const [activeLesson, setActiveLesson] = useState<{ week: CourseWeek; lesson: CourseLesson } | null>(null);
  const [assignmentWeek, setAssignmentWeek] = useState<CourseWeek | null>(null);
  const [quizWeek, setQuizWeek] = useState<number | null>(null);
  const [examModalType, setExamModalType] = useState<'midterm' | 'final' | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [courseSearch, setCourseSearch] = useState('');
  const [openedLearningCourseId, setOpenedLearningCourseId] = useState<string | null>(null);
  const [workspaceSection, setWorkspaceSection] = useState<WorkspaceSectionTab>('description');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const isLoggingOutRef = useRef(false);

  const currentTab = VALID_TABS.has(activeTab) ? activeTab : 'courses';
  const selectTab = (tab: string) => {
    setMobileSidebarOpen(false);
    if (tab === 'learning') setOpenedLearningCourseId(null);
    if (onTabChange) onTabChange(tab);
    else onViewChange('dashboard', tab);
  };
  const openCourseWorkspace = (
    courseId = FLAGSHIP_COURSE.id,
    section: WorkspaceSectionTab = 'description'
  ) => {
    setMobileSidebarOpen(false);
    setOpenedLearningCourseId(courseId);
    setWorkspaceSection(section);
    if (onTabChange) onTabChange('learning');
    else onViewChange('dashboard', 'learning');
  };

  useEffect(() => {
    if (currentTab !== 'learning' && currentTab !== 'certificates') return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [currentTab]);

  useEffect(() => {
    const onToggle = () => setMobileSidebarOpen((v) => !v);
    window.addEventListener('mvx-toggle-lms-sidebar', onToggle);
    return () => window.removeEventListener('mvx-toggle-lms-sidebar', onToggle);
  }, []);

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileSidebarOpen]);

  useEffect(() => {
    if (!loading && !user && !isLoggingOutRef.current) {
      onViewChange('login');
    }
  }, [loading, user, onViewChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (mobileSidebarOpen) setMobileSidebarOpen(false);
      else if (overviewCourse) setOverviewCourse(null);
      else if (activeLesson) setActiveLesson(null);
      else if (assignmentWeek) setAssignmentWeek(null);
      else if (quizWeek != null) setQuizWeek(null);
      else if (examModalType) setExamModalType(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileSidebarOpen, overviewCourse, activeLesson, assignmentWeek, quizWeek, examModalType]);

  const fetchLmsState = useCallback(async () => {
    try {
      const res = await fetch('/api/lms/state', { credentials: 'include' });
      if (!res.ok) {
        if (res.status !== 401) setLmsError('Could not load course progress.');
        return;
      }
      const data: LmsStatePayload = await res.json();
      setLms(data);
      setLmsError(null);
      setSelectedWeekNum((prev) => (prev >= 1 && prev <= 12 ? prev : data.currentWeek));
    } catch {
      setLmsError('Network error loading LMS state.');
    }
  }, []);

  const fetchCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/lms/courses', { credentials: 'include' });
      if (res.ok) setCatalog(await res.json());
    } catch {
      // Transient failure
    }
  }, []);

  const fetchUnread = useCallback(async () => {
    try {
      const res = await fetch('/api/lms/notifications', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        const nextCount = Number(data.unreadCount || 0);
        setUnreadCount(nextCount);
        window.dispatchEvent(
          new CustomEvent('mvx-notifications-updated', { detail: { unreadCount: nextCount } })
        );
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchLmsState();
      fetchCatalog();
      fetchUnread();
    }
  }, [user, fetchLmsState, fetchCatalog, fetchUnread]);

  const handleOpenLesson = (week: CourseWeek, lesson: CourseLesson) => {
    setActiveLesson({ week, lesson });
    fetch('/api/lms/lessons/track-access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ courseId: FLAGSHIP_COURSE.id, lessonId: lesson.id }),
    }).catch(() => {});
  };

  const handleEnrollAction = async (target?: LmsCourseSummary) => {
    const courseObj = target || primaryCourseSummary;
    if (!courseObj.isFree && courseObj.priceInr > 0) {
      setOverviewCourse(null);
      setCheckoutCourse(courseObj);
      return;
    }
    setEnrollingFree(true);
    setLmsError(null);
    try {
      const res = await fetch(`/api/lms/courses/${encodeURIComponent(courseObj.id)}/enroll-free`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLmsError(data?.error || 'Could not enroll for free.');
        return;
      }
      setOverviewCourse(null);
      setEnrollToast(
        data?.enrollment?.enrollmentRef
          ? `Free enrollment confirmed! Reference: ${data.enrollment.enrollmentRef}.`
          : 'Enrolled for FREE!'
      );
      window.setTimeout(() => setEnrollToast(null), 5000);
      await Promise.all([fetchLmsState(), fetchCatalog(), fetchUnread()]);
      selectTab('learning');
    } finally {
      setEnrollingFree(false);
    }
  };

  const handlePaymentSuccess = async (payment: PaymentRecord | null) => {
    setCheckoutCourse(null);
    setEnrollToast(
      payment?.receipt
        ? `Payment verified (${payment.receipt})! Welcome to ${course.title}.`
        : `Payment verified! Welcome to ${course.title}.`
    );
    window.setTimeout(() => setEnrollToast(null), 5000);
    await Promise.all([fetchLmsState(), fetchCatalog(), fetchUnread()]);
    openCourseWorkspace(course.id);
  };

  const course = FLAGSHIP_COURSE;
  const allLessons = useMemo(() => getAllCourseLessons(course), [course]);
  const completedSet = useMemo(
    () => new Set(lms?.completedLessonIds || []),
    [lms?.completedLessonIds]
  );
  const cohortSchedule = useMemo(() => {
    const enrolledAt = lms?.enrollment?.enrolledAt;
    if (!enrolledAt) return null;
    return getCourseSchedule(enrolledAt, nowMs, course.weeks.length);
  }, [lms?.enrollment?.enrolledAt, nowMs, course.weeks.length]);

  const handleToggleLesson = async (lessonId: string) => {
    setLmsError(null);
    try {
      const res = await fetch('/api/lms/lessons/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ lessonId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLmsError(data?.error || 'Could not update lesson.');
        return;
      }
      setLms(data);
    } catch {
      setLmsError('Network error updating lesson.');
    }
  };

  const handleLogout = async () => {
    isLoggingOutRef.current = true;
    await logout();
    onViewChange('home');
  };

  if (loading || !user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center pt-24 pb-16">
        <div className="flex items-center gap-3 text-sm font-bold text-slate-600 dark:text-slate-300">
          <Sparkles size={18} className="animate-pulse text-purple-600 dark:text-[#d8b4fe]" />
          Loading your dashboard...
        </div>
      </div>
    );
  }

  const firstName = user.name.trim().split(/\s+/)[0] || user.name;
  const unlockedSet = new Set(lms?.unlockedWeeks || [1]);
  const completedCount = completedSet.size;
  const grade = lms?.gradebook;
  const cert = lms?.certificate;

  const stats = {
    enrolledCount: lms?.isEnrolled ? 1 : 0,
    completedLessons: completedCount,
    completedCourses: cert?.eligible ? 1 : 0,
    overallPct: allLessons.length ? Math.round((completedCount / allLessons.length) * 100) : 0,
  };

  const catalogCourses: LmsCourseSummary[] = catalog?.courses?.length
    ? catalog.courses
    : [
        {
          id: course.id,
          title: course.title,
          provider: course.provider,
          category: 'AI Application Development',
          status: 'published',
          description: course.description,
          coverImage: course.coverImage,
          duration: course.duration,
          weeklyCommitment: course.weeklyCommitment,
          totalHours: course.totalHours,
          level: course.level,
          format: course.format,
          instructorName: 'Maanya Tyagi & MaVionix Engineering Team',
          instructorBio: 'Applied AI engineers and web architects at MaVionix India Private Limited.',
          outcomes: [],
          requirements: [],
          modulesCount: course.totalModules,
          lessonsCount: allLessons.length,
          projectsCount: course.milestones.length,
          priceInr: 9999,
          mrpInr: 14999,
          isFree: false,
          currency: 'INR',
          rating: course.rating,
          enrolledCount: lms?.enrolledCount ?? 0,
          isEnrolled: Boolean(lms?.isEnrolled),
          enrolledAt: lms?.enrollment?.enrolledAt ?? null,
          enrollmentId: lms?.enrollment?.id ?? null,
          enrollmentRef: lms?.enrollment?.enrollmentRef ?? null,
          enrollmentType: lms?.enrollment?.enrollmentType ?? 'paid',
          paymentReceipt: lms?.enrollment?.receipt ?? null,
        },
      ];
  const primaryCourseSummary = catalogCourses[0];
  const isEnrolled = Boolean(lms?.isEnrolled || primaryCourseSummary?.isEnrolled);

  const openCourseFromTab = (_c: AICourse) => {
    selectTab('courses');
  };

  const TAB_META: Record<string, { title: string; subtitle: string; Icon: React.ElementType }> = {
    courses: {
      title: 'Courses',
      subtitle: 'Explore available programmes and enroll to start learning.',
      Icon: Layers,
    },
    profile: {
      title: 'My Profile',
      subtitle: 'Your personal details and active course progress.',
      Icon: User,
    },
    'edit-profile': {
      title: 'Edit Profile',
      subtitle: 'Manage photo, OTP-verified email, phone, and personal details.',
      Icon: UserCog,
    },
    certificates: {
      title: 'Certificates',
      subtitle: 'Complete all lessons, assignments, exams, and capstone approval to unlock.',
      Icon: Award,
    },
    security: {
      title: 'Security & Activity',
      subtitle: 'Manage sign-in protection and review recent account events.',
      Icon: ShieldCheck,
    },
    settings: {
      title: 'Preferences & Support',
      subtitle: 'Configure notifications, appearance, data export, and account help.',
      Icon: Settings,
    },
    instructor: {
      title: 'Instructor Console',
      subtitle: 'Manage assigned courses, authorized students, submissions, and grading.',
      Icon: GraduationCap,
    },
    learning: {
      title: openedLearningCourseId ? course.title : 'My Learning',
      subtitle: openedLearningCourseId
        ? `12 Weeks · ${allLessons.length} Lessons · ${course.totalModules} Modules`
        : 'Your enrolled courses and learning progress.',
      Icon: BookOpen,
    },
    payments: {
      title: 'My Payments',
      subtitle: 'Razorpay payment receipts and course enrollment records.',
      Icon: CreditCard,
    },
    notifications: {
      title: 'Notifications',
      subtitle: 'Enrollment, assignment, examination, and certificate updates.',
      Icon: Bell,
    },
  };

  const meta = TAB_META[currentTab] || TAB_META.courses;

  const activeWeekLessons = activeLesson ? activeLesson.week.lessons : [];
  const activeLessonIdx = activeLesson
    ? activeWeekLessons.findIndex((l) => l.id === activeLesson.lesson.id)
    : -1;
  const isLessonDone = activeLesson ? completedSet.has(activeLesson.lesson.id) : false;

  const sidebarGroups: Array<{
    heading: string;
    items: Array<{ id: string; label: string; Icon: React.ElementType; badge?: string; badgeTone?: 'default' | 'alert' }>;
  }> =
    user.role === 'instructor'
      ? [
          {
            heading: 'LEARN ONLINE',
            items: [{ id: 'courses', label: 'Courses', Icon: Layers }],
          },
          {
            heading: 'TEACHING',
            items: [
              { id: 'instructor', label: 'Instructor Console', Icon: GraduationCap },
            ],
          },
          {
            heading: 'ACCOUNT',
            items: [
              { id: 'profile', label: 'My Profile', Icon: User },
              { id: 'edit-profile', label: 'Edit Profile', Icon: UserCog },
              { id: 'security', label: 'Security', Icon: ShieldCheck },
              { id: 'settings', label: 'More', Icon: Settings },
            ],
          },
        ]
      : [
          {
            heading: 'LEARN ONLINE',
            items: [
              { id: 'courses', label: 'Courses', Icon: Layers },
              {
                id: 'learning',
                label: 'My Learning',
                Icon: BookOpen,
              },
              { id: 'certificates', label: 'Certificates', Icon: Award },
            ],
          },
          {
            heading: 'BILLING',
            items: [
              { id: 'payments', label: 'My Payments', Icon: CreditCard },
            ],
          },
          {
            heading: 'ACCOUNT',
            items: [
              { id: 'profile', label: 'My Profile', Icon: User },
              { id: 'edit-profile', label: 'Edit Profile', Icon: UserCog },
              { id: 'security', label: 'Security', Icon: ShieldCheck },
              { id: 'settings', label: 'More', Icon: Settings },
            ],
          },
        ];

  const renderSidebarContent = (includeMobileAccountFooter = false) => (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto py-3">
        {sidebarGroups.map((group, gi) => (
          <div
            key={group.heading}
            className={gi > 0 ? 'mt-3 border-t border-slate-100 dark:border-white/5 pt-3' : ''}
          >
            <p className="px-5 pb-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500">
              {group.heading}
            </p>
            <div className="space-y-0.5" role="tablist" aria-label={group.heading}>
              {group.items.map(({ id, label, Icon, badge, badgeTone }) => {
                const active = currentTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => selectTab(id)}
                    className={`group flex w-full items-center justify-between gap-2 border-l-[3px] px-4 py-2.5 text-left text-[13px] transition-colors cursor-pointer ${
                      active
                        ? 'border-[#582090] bg-purple-50/90 font-bold text-[#582090] dark:border-[#b85ee6]/55 dark:bg-purple-500/15 dark:text-[#d8b4fe]'
                        : 'border-transparent font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        size={16}
                        className={`shrink-0 ${
                          active
                            ? 'text-purple-600 dark:text-[#d8b4fe]'
                            : 'text-slate-500 group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-white'
                        }`}
                      />
                      <span className="truncate">{label}</span>
                    </span>
                    {badge && (
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black uppercase tabular-nums ${
                          badgeTone === 'alert'
                            ? 'bg-rose-600 text-white'
                            : active
                            ? 'bg-purple-200/80 text-[#582090] dark:bg-[#c878f8]/20 dark:text-cyan-100'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Action & Legal Label */}
      <div className="shrink-0 border-t border-slate-200/80 dark:border-white/10 p-3.5 space-y-2.5 bg-white dark:bg-[#0b1020]">
        {includeMobileAccountFooter && (
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={onThemeToggle}
              className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
            >
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-950/40 dark:text-rose-200 cursor-pointer"
            >
              <LogOut size={14} />
              Log Out
            </button>
          </div>
        )}

        <p className="text-center text-[10px] font-medium text-slate-400 dark:text-slate-500 leading-tight">
          MaVionix India Private Limited
        </p>
      </div>
    </div>
  );

  return (
    <section
      className="mvx-dashboard-flat relative min-h-[100dvh] w-full"
      aria-label="MaVionix India Private Limited LMS Dashboard"
    >
      {/* Portal fixed rails & mobile drawer straight to document.body so parent motion transforms never trap position:fixed */}
      {typeof document !== 'undefined' &&
        createPortal(
          <>
            {/* Fixed Full-Height Left Sidebar Rail (Desktop lg+) */}
            <aside
              aria-label="Dashboard navigation rail"
              className="hidden lg:block fixed left-0 top-14 bottom-0 z-30 w-60 border-r border-slate-200/90 bg-white dark:border-white/10 dark:bg-[#0b1020]"
            >
              {renderSidebarContent(false)}
            </aside>

            {/* Mobile Slide-Over Sidebar Drawer (< lg) */}
            <button
              type="button"
              aria-label="Close navigation sidebar"
              onClick={() => setMobileSidebarOpen(false)}
              className={`mvx-modal-scrim fixed inset-0 z-[64] transition-opacity duration-200 lg:hidden ${
                mobileSidebarOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
              }`}
            />
            <aside
              aria-label="Mobile dashboard navigation"
              className={`fixed inset-y-0 left-0 z-[65] flex h-[100dvh] w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-2xl transition-transform duration-250 ease-out dark:border-white/10 dark:bg-[#0b1020] lg:hidden ${
                mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
              }`}
            >
              <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-4 dark:border-white/10">
                <div className="flex items-center gap-2.5 min-w-0">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      referrerPolicy="no-referrer"
                      className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-purple-400/50"
                    />
                  ) : (
                    <span
                      className="mvx-badge-white flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black uppercase"
                      style={{ background: '#582090', color: '#ffffff' }}
                    >
                      {firstName.slice(0, 1)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black text-slate-950 dark:text-white leading-tight">
                      {user.name}
                    </p>
                    <p className="truncate text-[10.5px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                      {user.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(false)}
                  aria-label="Close sidebar"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 dark:border-white/15 dark:text-slate-300 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-hidden">{renderSidebarContent(true)}</div>
            </aside>
          </>,
          document.body
        )}

      {/* Main App-Shell Workspace Canvas */}
      <div className="lg:pl-60 pt-14 min-h-[100dvh] flex flex-col bg-slate-50/90 dark:bg-[#070b16]/95">
        <div className="mx-auto w-full max-w-[1280px] flex-1 px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5">
          {/* Compact Top Bar Row (hidden on opened course Description where purple banner serves as hero title) */}
          <header
            className={`mvx-no-print flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              currentTab === 'learning' && openedLearningCourseId && workspaceSection === 'description'
                ? 'hidden'
                : 'flex'
            }`}
          >
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-950 dark:text-white truncate">
                {meta.title}
              </h1>
              {currentTab !== 'courses' && (
                <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {meta.subtitle}
                </p>
              )}
            </div>

            {currentTab === 'courses' && (
              <div className="flex items-center gap-2.5 shrink-0">
                <div className="relative flex-1 sm:flex-initial sm:w-72">
                  <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={courseSearch}
                    onChange={(e) => setCourseSearch(e.target.value)}
                    placeholder="Search courses..."
                    aria-label="Search courses"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs sm:text-[13px] text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 dark:border-white/15 dark:bg-[#0c1020] dark:text-white"
                  />
                </div>
              </div>
            )}
          </header>

          {lmsError && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-500/35 dark:bg-rose-950/40 dark:text-rose-200">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{lmsError}</span>
            </div>
          )}

          {enrollToast && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-950/35 dark:text-emerald-200"
            >
              <CheckCircle2 size={15} className="shrink-0" />
              <span>{enrollToast}</span>
            </div>
          )}

      {currentTab === 'profile' ? (
        <ProfileOverviewTab
          user={user}
          progress={progress}
          stats={stats}
          isEnrolled={isEnrolled}
          onEditClick={() => selectTab('edit-profile')}
          onOpenCourse={openCourseFromTab}
        />
      ) : currentTab === 'edit-profile' ? (
        <EditProfileTab
          user={user}
          onSave={updateProfile}
          onRequestEmailOtp={requestEmailOtp}
          onVerifyEmailOtp={verifyEmailOtp}
          onCancel={() => selectTab('profile')}
        />
      ) : currentTab === 'certificates' ? (
        <CertificatesTab
          user={user}
          progress={progress}
          isEnrolled={isEnrolled}
          eligibility={cert}
          overallWeighted={grade?.overallWeighted ?? 0}
          completedLessons={completedCount}
          totalLessons={allLessons.length}
          submittedAssignments={
            course.weeks.filter((w) =>
              ['submitted', 'under_review', 'evaluated', 'accepted'].includes(
                lms?.submissions[w.week]?.status || ''
              )
            ).length
          }
          totalAssignments={course.weeks.length}
          midtermUnlocked={Boolean(lms?.midtermUnlocked)}
          finalUnlocked={Boolean(lms?.finalUnlocked)}
          cohortSchedule={cohortSchedule}
          onOpenCourse={openCourseFromTab}
          onGoToLearning={() => openCourseWorkspace(course.id, 'study-material')}
          onOpenExam={(type) => setExamModalType(type)}
          onOpenCapstone={() => {
            const capWeek = course.weeks.find((w) => w.assignment.isCapstone) || course.weeks[course.weeks.length - 1];
            setSelectedWeekNum(capWeek.week);
            setAssignmentWeek(capWeek);
            openCourseWorkspace(course.id, 'weekly-practice');
          }}
        />
      ) : currentTab === 'security' ? (
        <SecurityTab
          user={user}
          onChangePassword={changePassword}
          onFetchActivity={fetchActivity}
        />
      ) : currentTab === 'settings' ? (
        <SettingsMoreTab
          user={user}
          progress={progress}
          theme={theme}
          onThemeToggle={onThemeToggle}
          onSaveNotifications={(notifications) => updateProfile({ notifications })}
          onViewChange={onViewChange}
          onLogout={handleLogout}
        />
      ) : currentTab === 'instructor' ? (
        user.role === 'instructor' || user.role === 'admin' ? (
          <InstructorPanel />
        ) : (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-semibold text-rose-700 dark:border-rose-500/35 dark:bg-rose-950/40 dark:text-rose-200">
            Instructor privileges are required to view this console.
          </div>
        )
      ) : (
        <div className="space-y-5">
          {currentTab === 'courses' ? (
            <CoursesCatalogPage
              embedded
              externalSearch={courseSearch}
              hideSearchInput
              onViewChange={onViewChange}
              onEnrolled={async () => {
                await Promise.all([fetchLmsState(), fetchCatalog(), fetchUnread()]);
                openCourseWorkspace(course.id);
              }}
              onOpenCourse={(id) => openCourseWorkspace(id)}
            />
          ) : currentTab === 'notifications' ? (
            <NotificationsPanel
              onNavigate={(link) => {
                const clean = link.replace(/^#/, '');
                if (clean === 'my-learning') selectTab('learning');
                else if (clean === 'dashboard/instructor') selectTab('instructor');
                else if (clean === 'dashboard/certificates') selectTab('certificates');
                else if (clean === 'admin') selectTab('admin');
                else if (clean === 'courses') selectTab('courses');
                fetchUnread();
              }}
            />
          ) : currentTab === 'payments' ? (
            <StudentPaymentsPanel
              userEmail={user.email}
              onBrowseCourses={() => selectTab('courses')}
              onGoToLearning={() => openCourseWorkspace(course.id)}
            />
          ) : !isEnrolled ? (
            <div className="mvx-no-tilt rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] p-8 sm:p-10 text-center shadow-sm space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-100 text-[#582090] dark:bg-purple-500/20 dark:text-[#d8b4fe]">
                <BookOpen size={26} />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h2 className="text-xl font-black text-slate-950 dark:text-white">
                  No Active Courses
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  You are not enrolled in any courses yet. Browse available courses to get started.
                </p>
              </div>
              <div className="flex items-center justify-center pt-1">
                <button
                  type="button"
                  onClick={() => selectTab('courses')}
                  style={{ background: '#582090', color: '#ffffff' }}
                  className="mvx-badge-white inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-5 text-xs font-black uppercase tracking-wider shadow-sm cursor-pointer"
                >
                  <BookOpen size={14} />
                  View Courses
                </button>
              </div>
            </div>
          ) : !openedLearningCourseId ? (
            /* Enrolled Courses Card List (shown first when clicking "My Learning") */
            <div className="space-y-5">
              {catalogCourses
                .filter((c) => c.isEnrolled)
                .map((ec) => {
                  const pct = ec.lessonsCount
                    ? Math.round((completedCount / ec.lessonsCount) * 100)
                    : 0;
                  const cd = cohortSchedule ? formatCountdownParts(cohortSchedule.countdownMs) : null;
                  return (
                    <article
                      key={ec.id}
                      onClick={() => openCourseWorkspace(ec.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openCourseWorkspace(ec.id);
                        }
                      }}
                      className="group cursor-pointer overflow-hidden rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] shadow-xs hover:border-[#582090] dark:hover:border-[#c878f8] transition-colors grid grid-cols-1 md:grid-cols-12"
                    >
                      <div className="md:col-span-4 relative bg-slate-900 min-h-[190px] overflow-hidden">
                        <img
                          src={ec.coverImage}
                          alt={ec.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                        />
                      </div>

                      <div className="md:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span className="font-bold text-[#582090] dark:text-[#d8b4fe]">
                              {ec.category}
                            </span>
                            <span className="text-slate-300 dark:text-slate-600">·</span>
                            <span className="font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                              {ec.level}
                            </span>
                            <span className="text-slate-300 dark:text-slate-600">·</span>
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 size={12} /> Enrolled
                            </span>
                          </div>

                          <h2 className="text-lg sm:text-xl font-bold text-slate-950 dark:text-white group-hover:text-[#582090] dark:group-hover:text-cyan-300 transition-colors">
                            {ec.title}
                          </h2>

                          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            {ec.modulesCount} Modules · {ec.lessonsCount} Lessons · {ec.duration}
                            {cohortSchedule ? ` · Enrolled ${formatIstDate(cohortSchedule.enrolledAt)}` : ''}
                          </p>

                          {/* Lesson Progress Bar */}
                          <div className="pt-1 space-y-1.5 max-w-lg">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                                {completedCount} / {ec.lessonsCount} lessons completed
                              </span>
                              <span className="font-bold text-[#582090] dark:text-[#d8b4fe] tabular-nums">
                                {pct}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                  width: `${pct}%`,
                                  background: pct === 100 ? '#059669' : '#6d28d9',
                                }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-white/10">
                          <div className="space-y-0.5 text-[11.5px]">
                            {cohortSchedule && (
                              <p className="font-semibold text-slate-800 dark:text-slate-200 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <Calendar size={12} className="text-purple-600 dark:text-[#d8b4fe] shrink-0" />
                                <span>
                                  {cohortSchedule.hasStarted
                                    ? `Cohort Active · Week ${cohortSchedule.activeWeekNumber} of 12`
                                    : `Starts ${formatIstDateTime(cohortSchedule.cohortStart)}`}
                                </span>
                                {cd && cohortSchedule.countdownTarget && (
                                  <span className="font-mono font-bold tabular-nums text-[#582090] dark:text-[#d8b4fe]">
                                    ({cd.days}d:{cd.hours}h:{cd.minutes}m:{cd.seconds}s)
                                  </span>
                                )}
                              </p>
                            )}
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              Assignments delivered Monday · Due Sunday 11:59 PM IST
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openCourseWorkspace(ec.id);
                            }}
                            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-slate-950 dark:bg-[#582090] px-4 text-xs font-bold text-white hover:bg-slate-800 dark:hover:bg-purple-500 transition cursor-pointer"
                          >
                            <span>Open Course</span>
                            <ArrowRight size={13} />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
            </div>
          ) : (
            <CourseWorkspaceView
              course={course}
              allLessons={allLessons}
              lms={lms}
              cohortSchedule={cohortSchedule}
              studentName={user.name}
              studentEmail={user.email}
              activeSection={workspaceSection}
              onSectionChange={setWorkspaceSection}
              onBack={() => setOpenedLearningCourseId(null)}
              onOpenLesson={handleOpenLesson}
              onOpenAssignment={(w) => setAssignmentWeek(w)}
              onOpenQuiz={(weekNum) => setQuizWeek(weekNum)}
              onOpenExam={(type) => setExamModalType(type)}
              onOpenCertificates={() => selectTab('certificates')}
              onOpenNotifications={() => selectTab('notifications')}
              onSelectWeek={setSelectedWeekNum}
            />
          )}
        </div>
      )}
        </div>
      </div>

      {/* Lesson Player Modal */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {activeLesson && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mvx-modal-scrim fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6"
                role="dialog"
                aria-modal="true"
                aria-label={activeLesson.lesson.title}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 12 }}
                  className={`mvx-solid-modal mvx-no-tilt flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-2xl border border-[#dfd8ec] dark:border-[#2c2044] bg-white dark:bg-[#100820] shadow-2xl ${
                    activeLesson.lesson.pdfUrl ? 'max-w-4xl' : 'max-w-3xl'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4 border-b border-[#dfd8ec] dark:border-[#2c2044] bg-[#f7f5fb] dark:bg-[#181028] p-4 sm:p-5">
                    <div>
                      <p className="text-[10.5px] font-black uppercase tracking-[0.18em] text-[#582090] dark:text-[#c878f8]">
                        Week {activeLesson.week.week} · {activeLesson.week.moduleLabel} · {activeLesson.lesson.duration}
                      </p>
                      <h2 className="text-lg font-black text-[#100820] dark:text-white">
                        {activeLesson.lesson.title}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveLesson(null)}
                      aria-label="Close lesson"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-[#dfd8ec] dark:border-[#2c2044] text-[#100820] dark:text-white cursor-pointer"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
                    <p className="text-sm text-[#100820] dark:text-slate-100 leading-relaxed">
                      {activeLesson.lesson.summary}
                    </p>
                    {(() => {
                      const chapter = getLessonChapter(activeLesson.lesson.id);
                      if (!chapter) return null;
                      return (
                        <div className="space-y-5">
                          <div className="border-t border-slate-200 dark:border-[#2c2044] pt-4 space-y-2">
                            <p className="text-[10.5px] font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8]">
                              Chapter Overview &amp; Prerequisites
                            </p>
                            <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                              {chapter.introduction}
                            </p>
                            <p className="text-[11px] font-semibold text-slate-500 dark:text-[#b8b8b8]">
                              Prerequisites: {chapter.prerequisites.join(' · ')}
                            </p>
                          </div>

                          <div className="border-t border-slate-200 dark:border-[#2c2044] pt-4 space-y-2.5">
                            <p className="text-[10.5px] font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8]">
                              Deep-Dive Technical Reading
                            </p>
                            {chapter.deepDive.map((para, i) => (
                              <p key={i} className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                                {para}
                              </p>
                            ))}
                          </div>

                          <div className="border-l-4 border-[#582090] dark:border-[#c878f8] pl-3.5 py-1 space-y-1">
                            <p className="text-[10px] font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8]">
                              Reference Architecture Flow
                            </p>
                            <p className="font-mono text-xs text-[#100820] dark:text-[#e9d5ff] leading-relaxed">
                              {chapter.architectureNote}
                            </p>
                          </div>

                          {chapter.mathFormula && (
                            <div className="rounded-lg border border-[#2c2044] bg-[#100820] p-3.5 space-y-1">
                              <p className="text-[10px] font-black uppercase tracking-wider text-[#c878f8]">
                                {chapter.mathFormula.title}
                              </p>
                              <p className="font-mono text-xs text-white leading-relaxed">
                                {chapter.mathFormula.expression}
                              </p>
                              <p className="text-[11px] text-[#b8b8b8]">
                                {chapter.mathFormula.explanation}
                              </p>
                            </div>
                          )}

                          <div className="border-t border-slate-200 dark:border-[#2c2044] pt-4 space-y-1">
                            <p className="text-[10.5px] font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8]">
                              Real-World Implementation Example
                            </p>
                            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                              {chapter.useCase}
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 border-t border-slate-200 dark:border-[#2c2044] pt-4">
                            <div className="space-y-1.5">
                              <p className="text-[10.5px] font-black uppercase tracking-wider text-rose-700 dark:text-rose-300">
                                Common Failures to Avoid
                              </p>
                              <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-200">
                                {chapter.commonFailures.map((f) => (
                                  <li key={f}>• {f}</li>
                                ))}
                              </ul>
                            </div>
                            <div className="space-y-1.5">
                              <p className="text-[10.5px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                                Engineering Best Practices
                              </p>
                              <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-200">
                                {chapter.bestPractices.map((bp) => (
                                  <li key={bp}>• {bp}</li>
                                ))}
                              </ul>
                            </div>
                          </div>

                          <div className="border-t border-slate-200 dark:border-[#2c2044] pt-4 space-y-1">
                            <p className="text-[10.5px] font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8]">
                              Practical Reading Exercise
                            </p>
                            <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                              {chapter.exercise}
                            </p>
                            <p className="text-[11px] font-semibold text-[#582090] dark:text-[#c878f8] pt-0.5">
                              Applied to: {chapter.projectLink}
                            </p>
                          </div>

                          {chapter.references.length > 0 && (
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                              <span className="font-black uppercase tracking-wider text-slate-500 dark:text-[#b8b8b8]">
                                Official Docs:
                              </span>
                              {chapter.references.map((ref) => (
                                <a
                                  key={ref.url}
                                  href={ref.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold text-[#582090] dark:text-[#c878f8] hover:underline"
                                >
                                  {ref.label} ↗
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                    <div className="border-t border-slate-200 dark:border-[#2c2044] pt-4 space-y-2">
                      <p className="text-[11px] font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8]">
                        Key Takeaways
                      </p>
                      <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                        {activeLesson.lesson.keyPoints.map((pt) => (
                          <li key={pt} className="flex items-start gap-2">
                            <CheckCircle2 size={14} className="shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    {activeLesson.lesson.pdfUrl && (
                      <div className="space-y-2">
                        <p className="text-[11px] font-black uppercase tracking-wider text-[#582090] dark:text-[#d8b4fe]">
                          Lesson Study Guide (PDF)
                        </p>
                        <React.Suspense
                          fallback={
                            <div className="flex h-48 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/50 text-xs font-semibold text-slate-500 dark:text-slate-400">
                              Loading PDF reader...
                            </div>
                          }
                        >
                          <PdfViewerModal
                            embedded
                            fileUrl={activeLesson.lesson.pdfUrl}
                            fileName={activeLesson.lesson.pdfLabel || `${activeLesson.lesson.title}.pdf`}
                          />
                        </React.Suspense>
                      </div>
                    )}
                    {activeLesson.lesson.snippet && (
                      <div className="mvx-code-block rounded-xl border border-purple-300/40 bg-slate-950 p-4 text-slate-100">
                        <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-cyan-300 mb-2">
                          <Code2 size={12} />
                          {activeLesson.lesson.snippetLabel || 'Blueprint'}
                        </div>
                        <pre className="whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-100 font-mono">
                          {activeLesson.lesson.snippet}
                        </pre>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(activeLesson.lesson.snippet || '');
                              setCopiedCode(true);
                              window.setTimeout(() => setCopiedCode(false), 1800);
                            } catch {}
                          }}
                          className="mt-2 inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[10.5px] font-bold text-slate-100 hover:bg-slate-700 cursor-pointer"
                        >
                          {copiedCode ? <Check size={12} /> : <Copy size={12} />}
                          {copiedCode ? 'Copied' : 'Copy Code'}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-white/10 p-4 bg-slate-50/70 dark:bg-[#070a14]">
                    <button
                      type="button"
                      disabled={!unlockedSet.has(activeLesson.week.week)}
                      onClick={() => handleToggleLesson(activeLesson.lesson.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer disabled:opacity-50 ${
                        isLessonDone
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : 'border-slate-300 bg-white text-slate-700 dark:border-white/15 dark:bg-slate-900 dark:text-slate-200'
                      }`}
                    >
                      <CheckCircle2 size={14} />
                      {isLessonDone ? 'Completed' : 'Mark Complete'}
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        if (!isLessonDone && unlockedSet.has(activeLesson.week.week)) {
                          await handleToggleLesson(activeLesson.lesson.id);
                        }
                        if (activeLessonIdx >= 0 && activeLessonIdx + 1 < activeWeekLessons.length) {
                          setActiveLesson({
                            week: activeLesson.week,
                            lesson: activeWeekLessons[activeLessonIdx + 1],
                          });
                        } else {
                          setActiveLesson(null);
                        }
                      }}
                      style={{ background: '#582090', color: '#ffffff' }}
                      className="mvx-badge-white inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black uppercase tracking-wider cursor-pointer"
                    >
                      {activeLessonIdx >= 0 && activeLessonIdx + 1 < activeWeekLessons.length
                        ? 'Complete & Next Lesson'
                        : 'Done'}
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Assignment, Quiz & Exam Modals */}
      <AssignmentModal
        weekDef={assignmentWeek}
        submission={assignmentWeek ? lms?.submissions[assignmentWeek.week] : undefined}
        config={assignmentWeek ? lms?.assignmentConfigs[assignmentWeek.week] : undefined}
        cohortScheduleSlot={
          assignmentWeek ? cohortSchedule?.weeks.find((s) => s.week === assignmentWeek.week) : undefined
        }
        locked={assignmentWeek ? !unlockedSet.has(assignmentWeek.week) : false}
        onClose={() => setAssignmentWeek(null)}
        onSaved={(nextState) => setLms(nextState)}
      />

      <QuizModal
        week={quizWeek}
        questions={quizWeek != null ? lms?.quizzes[quizWeek] || [] : []}
        bestScorePct={quizWeek != null ? lms?.quizSummaries[quizWeek]?.bestScorePct : undefined}
        onClose={() => setQuizWeek(null)}
        onSubmitted={(nextState) => setLms(nextState)}
      />

      <ExamModal
        examType={examModalType}
        config={examModalType ? lms?.examConfigs[examModalType] : undefined}
        attempts={examModalType ? lms?.examAttempts[examModalType] || [] : []}
        unlocked={examModalType === 'midterm' ? Boolean(lms?.midtermUnlocked) : Boolean(lms?.finalUnlocked)}
        onClose={() => setExamModalType(null)}
        onStateChange={(nextState) => setLms(nextState)}
      />

      {overviewCourse && (
        <CourseOverviewModal
          courseSummary={overviewCourse}
          fullCourse={course}
          enrolling={enrollingFree}
          onClose={() => setOverviewCourse(null)}
          onEnrollClick={() => handleEnrollAction(overviewCourse)}
          onGoToLearning={() => {
            setOverviewCourse(null);
            selectTab('learning');
          }}
        />
      )}

      {checkoutCourse && (
        <PaymentGatewayModal
          course={checkoutCourse}
          gatewayMode={catalog?.gatewayMode || 'sandbox'}
          userName={user.name}
          userEmail={user.email}
          userPhone={user.phone}
          onClose={() => setCheckoutCourse(null)}
          onEnrolled={handlePaymentSuccess}
        />
      )}
    </section>
  );
}

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Bell,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  ClipboardCheck,
  Code2,
  Download,
  FileBarChart2,
  FileText,
  HelpCircle,
  Lock,
  Printer,
  Search,
  Share2,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AICourse,
  CourseLesson,
  CourseWeek,
} from '../../data/aiCourses';
import {
  ASSIGNMENT_STATUS_LABELS,
  type AssignmentStatus,
  type LmsStatePayload,
} from './LmsTypes';
import {
  formatCountdownParts,
  formatIstDate,
  formatIstDateTime,
  type CourseScheduleInfo,
} from '../../utils/lmsSchedule';
import CourseAssessmentsSection from './CourseAssessmentsSection';

export type WorkspaceSectionTab =
  | 'description'
  | 'study-material'
  | 'weekly-practice'
  | 'quiz'
  | 'report-card';

interface CourseWorkspaceViewProps {
  course: AICourse;
  allLessons: CourseLesson[];
  lms: LmsStatePayload | null;
  cohortSchedule: CourseScheduleInfo | null;
  studentName: string;
  studentEmail: string;
  activeSection: WorkspaceSectionTab;
  onSectionChange: (section: WorkspaceSectionTab) => void;
  onBack: () => void;
  onOpenLesson: (week: CourseWeek, lesson: CourseLesson) => void;
  onOpenAssignment: (week: CourseWeek) => void;
  onOpenQuiz: (weekNum: number) => void;
  onOpenExam: (type: 'midterm' | 'final') => void;
  onOpenCertificates: () => void;
  onOpenNotifications?: () => void;
  onSelectWeek?: (weekNum: number) => void;
}

const SECTION_TABS: Array<{
  id: WorkspaceSectionTab;
  label: string;
  Icon: React.ElementType;
}> = [
  { id: 'description', label: 'Description', Icon: BookOpen },
  { id: 'study-material', label: 'Study Material', Icon: Code2 },
  { id: 'weekly-practice', label: 'Projects (6)', Icon: ClipboardCheck },
  { id: 'quiz', label: 'Assessments', Icon: HelpCircle },
  { id: 'report-card', label: 'Final Report Card', Icon: FileBarChart2 },
];

const SUBMITTED_STATUSES = new Set<AssignmentStatus>([
  'submitted',
  'under_review',
  'evaluated',
  'accepted',
]);

function getMonogram(prefix: string, num: number): string {
  return `${prefix}${num}`;
}

export default function CourseWorkspaceView({
  course,
  allLessons,
  lms,
  cohortSchedule,
  studentName,
  studentEmail,
  activeSection,
  onSectionChange,
  onBack,
  onOpenLesson,
  onOpenAssignment,
  onOpenQuiz,
  onOpenExam,
  onOpenCertificates,
  onOpenNotifications,
  onSelectWeek,
}: CourseWorkspaceViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotice, setShowNotice] = useState(true);
  const [studyDrillWeek, setStudyDrillWeek] = useState<number | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const completedSet = useMemo(
    () => new Set(lms?.completedLessonIds || []),
    [lms?.completedLessonIds]
  );
  const unlockedSet = useMemo(
    () => new Set(lms?.unlockedWeeks || [1]),
    [lms?.unlockedWeeks]
  );

  const completedCount = completedSet.size;
  const totalLessons = allLessons.length;
  const overallLessonPct = totalLessons ? Math.round((completedCount / totalLessons) * 100) : 0;
  const grade = lms?.gradebook;
  const cert = lms?.certificate;

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const filteredWeeksForStudy = useMemo(() => {
    if (!trimmedQuery) return course.weeks;
    return course.weeks.filter(
      (w) =>
        w.title.toLowerCase().includes(trimmedQuery) ||
        w.moduleLabel.toLowerCase().includes(trimmedQuery) ||
        `week ${w.week}`.includes(trimmedQuery) ||
        w.stageLabel.toLowerCase().includes(trimmedQuery) ||
        w.lessons.some((l) => l.title.toLowerCase().includes(trimmedQuery))
    );
  }, [course.weeks, trimmedQuery]);

  const filteredWeeksForPractice = useMemo(() => {
    if (!trimmedQuery) return course.weeks;
    return course.weeks.filter(
      (w) =>
        w.assignment.title.toLowerCase().includes(trimmedQuery) ||
        w.title.toLowerCase().includes(trimmedQuery) ||
        w.deliverable.toLowerCase().includes(trimmedQuery) ||
        `week ${w.week}`.includes(trimmedQuery)
    );
  }, [course.weeks, trimmedQuery]);

  const filteredWeeksForQuiz = useMemo(() => {
    if (!trimmedQuery) return course.weeks;
    return course.weeks.filter(
      (w) =>
        w.title.toLowerCase().includes(trimmedQuery) ||
        w.stageLabel.toLowerCase().includes(trimmedQuery) ||
        `week ${w.week}`.includes(trimmedQuery) ||
        `q${w.week}`.includes(trimmedQuery)
    );
  }, [course.weeks, trimmedQuery]);

  const showSearchInput = activeSection === 'study-material' && studyDrillWeek === null;

  const searchPlaceholder =
    activeSection === 'study-material'
      ? 'Search modules or lessons...'
      : activeSection === 'weekly-practice'
      ? 'Search weekly practice...'
      : 'Search quizzes...';

  const handleTabSwitch = (tab: WorkspaceSectionTab) => {
    onSectionChange(tab);
    setSearchQuery('');
    if (tab !== 'study-material') setStudyDrillWeek(null);
  };

  const drilledWeekObj =
    studyDrillWeek != null ? course.weeks.find((w) => w.week === studyDrillWeek) || null : null;

  const submittedAssignmentsCount = useMemo(
    () =>
      course.weeks.filter((w) =>
        SUBMITTED_STATUSES.has(lms?.submissions[w.week]?.status || 'not_started')
      ).length,
    [course.weeks, lms?.submissions]
  );

  const midtermBest = useMemo(() => {
    const attempts = lms?.examAttempts.midterm || [];
    return attempts.reduce<number | null>(
      (best, a) => (a.pct != null ? Math.max(best ?? -1, a.pct) : best),
      null
    );
  }, [lms?.examAttempts.midterm]);

  const finalBest = useMemo(() => {
    const attempts = lms?.examAttempts.final || [];
    return attempts.reduce<number | null>(
      (best, a) => (a.pct != null ? Math.max(best ?? -1, a.pct) : best),
      null
    );
  }, [lms?.examAttempts.final]);

  const handleShareCourse = async () => {
    const url = `${window.location.origin}/#courses`;
    const shareText = `${course.title} (${course.duration}, ₹9,999 — MRP ₹14,999, 33% OFF) — ${course.provider}`;
    try {
      await navigator.clipboard.writeText(`${shareText} · ${url}`);
    } catch {
      // Clipboard blocked in headless/non-HTTPS context
    }
    setCopiedShare(true);
    window.setTimeout(() => setCopiedShare(false), 2000);
  };

  const cohortEndDate = cohortSchedule?.weeks.length
    ? cohortSchedule.weeks[cohortSchedule.weeks.length - 1].deadlineAt
    : null;

  /* =====================================================================
     DEDICATED PW-INSPIRED DESCRIPTION VIEW
     (Full-width indigo banner + tab bar with Share/Announcements + 8/4 split)
     ===================================================================== */
  if (activeSection === 'description') {
    const cd = cohortSchedule ? formatCountdownParts(cohortSchedule.countdownMs) : null;

    return (
      <div className="space-y-4">
        {/* Top Back Arrow */}
        <div className="mvx-no-print flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-slate-800 hover:bg-[#f2ebf8] hover:text-[#582090] dark:text-slate-100 dark:hover:bg-[#181028] dark:hover:text-[#c878f8] transition cursor-pointer"
          >
            <ArrowLeft size={16} />
            <span>All Courses</span>
          </button>
        </div>

        {/* Vibrant Purple Horizontal Course Banner */}
        <div className="mvx-pw-hero-banner rounded-xl px-5 py-5 sm:px-7 sm:py-6">
          <h2 className="text-xl sm:text-[26px] font-bold tracking-tight leading-snug">
            {course.title}
          </h2>
          <p className="mt-1 text-xs sm:text-[13px] font-medium opacity-90">
            {course.duration} · {course.totalModules} Modules · {totalLessons} Lessons ·{' '}
            {course.level} · Verified Certificate
          </p>
        </div>

        {/* Underlined 5-Tab Bar + Share / Announcements Actions */}
        <div className="mvx-no-print flex flex-col lg:flex-row lg:items-center justify-between gap-2 border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] rounded-t-xl px-3 sm:px-5 pt-1">
          <div
            role="tablist"
            aria-label="Course workspace sections"
            className="flex items-center gap-1 sm:gap-2 overflow-x-auto scrollbar-none"
          >
            {SECTION_TABS.map(({ id, label, Icon }) => {
              const active = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleTabSwitch(id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 sm:px-3 py-2.5 text-[12.5px] sm:text-[13px] transition-colors cursor-pointer ${
                    active
                      ? 'border-[#582090] font-bold text-[#582090] dark:border-[#b85ee6]/55 dark:text-[#d8b4fe]'
                      : 'border-transparent font-medium text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <Icon size={14} className="shrink-0 opacity-85" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 pb-2.5 lg:pb-1 shrink-0">
            <button
              type="button"
              onClick={handleShareCourse}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0f162a] px-3 text-xs font-semibold text-slate-700 hover:border-[#582090] hover:text-[#582090] dark:text-slate-200 dark:hover:border-[#c878f8] transition cursor-pointer"
            >
              {copiedShare ? (
                <>
                  <Check size={13} className="text-emerald-600" />
                  <span className="text-emerald-700 dark:text-emerald-400">Link Copied</span>
                </>
              ) : (
                <>
                  <Share2 size={13} />
                  <span>Share Course</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => (onOpenNotifications ? onOpenNotifications() : handleTabSwitch('weekly-practice'))}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0f162a] px-3 text-xs font-semibold text-slate-700 hover:border-[#582090] hover:text-[#582090] dark:text-slate-200 dark:hover:border-[#c878f8] transition cursor-pointer"
            >
              <Bell size={13} />
              <span>Announcements</span>
            </button>
          </div>
        </div>

        {/* 2-Column PW Description Split (8 / 4) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT COLUMN (8/12) — Unified flat section (no stacked nested cards) */}
          <div className="lg:col-span-8 min-w-0 rounded-xl border border-slate-200 dark:border-[#2c2044] bg-white dark:bg-[#100820] p-5 sm:p-6 space-y-6">
            <div className="space-y-5">
              <h3 className="text-lg font-bold text-[#100820] dark:text-white">
                This Course includes:
              </h3>

              <div className="space-y-4">
                {[
                  {
                    Icon: Calendar,
                    tone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
                    label: 'Course Duration:',
                    value: cohortSchedule
                      ? `${formatIstDate(cohortSchedule.cohortStart, false)} – ${cohortEndDate ? formatIstDate(cohortEndDate, false) : '12 Weeks'} (${course.totalHours})`
                      : `${course.duration} (${course.totalHours})`,
                  },
                  {
                    Icon: ClipboardCheck,
                    tone: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300',
                    label: 'Weekly Assignment Schedule:',
                    value: 'Delivered every Monday · Last submission Sunday 11:59 PM IST',
                  },
                  {
                    Icon: Star,
                    tone: 'bg-[#f2ebf8] text-[#582090] dark:bg-[#181028] dark:text-[#c878f8]',
                    label: 'Programme Format:',
                    value: 'Self-reading & project-based (No video lectures) · 6 Major Projects · 12 Quizzes · 3 Exams (180m)',
                  },
                  {
                    Icon: Award,
                    tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
                    label: 'Certification Criteria:',
                    value: `Overall ${course.passingScore}%+ with Mid-Term, Final Exam & approved Capstone`,
                  },
                  {
                    Icon: UserCheck,
                    tone: 'bg-[#f2ebf8] text-[#582090] dark:bg-[#181028] dark:text-[#c878f8]',
                    label: 'Faculty / Instructor:',
                    value: `Maanya Tyagi & ${course.provider} Engineering Team`,
                  },
                ].map(({ Icon, tone, label, value }) => (
                  <div key={label} className="flex items-start gap-3.5">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tone}`}
                    >
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <p className="text-xs font-medium text-slate-500 dark:text-[#b8b8b8]">
                        {label}
                      </p>
                      <p className="text-[13.5px] font-bold text-[#100820] dark:text-white leading-snug mt-0.5">
                        {value}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200 dark:border-[#2c2044] pt-5 space-y-5">
              <div className="space-y-2">
                <h3 className="text-base font-bold text-[#100820] dark:text-white">
                  About This Program
                </h3>
                <p className="text-xs sm:text-[13.5px] text-slate-600 dark:text-[#b8b8b8] leading-relaxed">
                  {course.description}
                </p>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-200 leading-relaxed pt-1">
                  <strong>Track:</strong> Python Programming → AI APIs → FastAPI Backend → React
                  Frontend → Prompt Engineering → RAG &amp; Vector Stores → Business AI Applications
                  → Security &amp; Testing → Docker Deployment → Final Capstone.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-slate-200 dark:border-[#2c2044] pt-5">
                <div className="space-y-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#b8b8b8]">
                    Weekly Study Guide ({course.weeklyCommitment})
                  </h4>
                  <div className="divide-y divide-slate-100 dark:divide-[#2c2044] border-y border-slate-200 dark:border-[#2c2044]">
                    {course.recommendedAllocation.map((a) => (
                      <div
                        key={a.label}
                        className="flex items-center justify-between gap-2 py-2 text-xs"
                      >
                        <span className="text-slate-600 dark:text-[#b8b8b8]">{a.label}</span>
                        <span className="font-bold tabular-nums text-[#100820] dark:text-white shrink-0">
                          {a.hours}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#b8b8b8]">
                    Evaluation Weights
                  </h4>
                  <div className="divide-y divide-slate-100 dark:divide-[#2c2044] border-y border-slate-200 dark:border-[#2c2044]">
                    {course.evaluationWeights.map((w) => (
                      <div
                        key={w.key}
                        className="flex items-center justify-between gap-2 py-2 text-xs"
                      >
                        <span className="text-slate-600 dark:text-[#b8b8b8]">{w.label}</span>
                        <span className="font-bold tabular-nums text-[#100820] dark:text-white shrink-0">
                          {w.weight}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT STICKY PREVIEW CARD (4/12) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-20 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] overflow-hidden">
            <div className="relative aspect-[16/10] w-full bg-slate-900 overflow-hidden">
              <img
                src={course.coverImage}
                alt={course.title}
                className="h-full w-full object-cover"
              />
              <span className="absolute right-2.5 top-2.5 rounded bg-amber-400 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-950">
                33% OFF
              </span>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-600 dark:text-slate-300 truncate">
                  {course.format}
                </span>
                <span className="shrink-0 rounded border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/[0.04] px-2 py-0.5 text-[10.5px] font-bold text-slate-700 dark:text-slate-200">
                  {course.duration}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black tabular-nums text-[#582090] dark:text-[#d8b4fe]">
                      ₹9,999
                    </span>
                    <span className="text-xs font-medium line-through tabular-nums text-slate-400">
                      ₹14,999
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Enrolled · {submittedAssignmentsCount}/12 assignments sent
                  </p>
                </div>

                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-2.5 py-1 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                  <CheckCircle2 size={12} /> Active
                </span>
              </div>

              {cohortSchedule && (
                <div className="rounded-lg border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] px-3 py-2.5 text-[11.5px] space-y-1">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    {cohortSchedule.hasStarted
                      ? `Cohort Active · Week ${cohortSchedule.activeWeekNumber} of 12`
                      : `Starts ${formatIstDateTime(cohortSchedule.cohortStart)}`}
                  </p>
                  {cd && cohortSchedule.countdownTarget && (
                    <p className="font-mono font-bold tabular-nums text-[#582090] dark:text-[#d8b4fe]">
                      {cohortSchedule.countdownLabel}: {cd.days}d:{cd.hours}h:{cd.minutes}m:
                      {cd.seconds}s
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                    {completedCount} / {totalLessons} lessons
                  </span>
                  <span className="font-bold tabular-nums text-slate-950 dark:text-white">
                    {overallLessonPct}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${overallLessonPct}%`,
                      backgroundColor: overallLessonPct === 100 ? '#16a34a' : '#6d28d9',
                    }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleTabSwitch('study-material')}
                className="w-full rounded-lg bg-slate-950 dark:bg-[#582090] py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-slate-800 dark:hover:bg-purple-500 transition cursor-pointer"
              >
                Open Study Material
              </button>

              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 dark:border-white/5 text-center">
                <button
                  type="button"
                  onClick={() => handleTabSwitch('weekly-practice')}
                  className="rounded-lg py-1.5 text-[11.5px] font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#582090] dark:text-slate-300 dark:hover:bg-white/5 cursor-pointer"
                >
                  Weekly Practice
                </button>
                <button
                  type="button"
                  onClick={() => handleTabSwitch('report-card')}
                  className="rounded-lg py-1.5 text-[11.5px] font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#582090] dark:text-slate-300 dark:hover:bg-white/5 cursor-pointer"
                >
                  Report Card
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Main Unified PW-Style Course Panel */}
      <div className="mvx-no-tilt rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] shadow-xs overflow-hidden">
        {/* Top Slim Back Header + Search / Print Action */}
        <div className="mvx-no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 pt-4 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-slate-800 hover:text-[#582090] dark:text-slate-100 dark:hover:text-[#e9d5ff] transition cursor-pointer"
            >
              <ArrowLeft size={16} />
              <span>All Courses</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {showSearchInput && (
              <div className="relative flex-1 sm:flex-initial sm:w-64">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 dark:border-white/15 dark:bg-[#0f162a] dark:text-white"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            )}

            {activeSection === 'report-card' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const mod = await import('./pdfDocuments');
                    await mod.downloadReportCardPdf({
                      studentName,
                      studentEmail,
                      courseTitle: course.title,
                      enrollmentRef: lms?.enrollment?.enrollmentRef || 'MVX-ENR',
                      cohortStart: cohortSchedule ? formatIstDate(cohortSchedule.cohortStart) : '—',
                      overallWeighted: grade?.overallWeighted ?? 0,
                      statusLabel: grade?.passedOverall && cert?.eligible ? 'Certified / Passed' : 'In Progress',
                      gradeRows: [
                        { label: 'Weekly Assignments (12)', weight: '20%', raw: grade?.assignmentsPct ?? 0, weighted: grade?.assignmentsWeighted ?? 0 },
                        { label: 'Weekly Quizzes (12)', weight: '5%', raw: grade?.quizzesPct ?? 0, weighted: grade?.quizzesWeighted ?? 0 },
                        { label: 'Mid-Term Examination', weight: '15%', raw: grade?.midtermPct ?? 0, weighted: grade?.midtermWeighted ?? 0 },
                        { label: 'Project Milestones (6)', weight: '10%', raw: grade?.milestonesPct ?? 0, weighted: grade?.milestonesWeighted ?? 0 },
                        { label: 'Final Examination', weight: '20%', raw: grade?.finalPct ?? 0, weighted: grade?.finalWeighted ?? 0 },
                        { label: 'Capstone Project', weight: '30%', raw: grade?.capstonePct ?? 0, weighted: grade?.capstoneWeighted ?? 0 },
                      ],
                      weekRows: course.weeks.map((w) => {
                        const doneLessons = w.lessons.filter((l) => completedSet.has(l.id)).length;
                        const quizBest = lms?.quizSummaries[w.week]?.bestScorePct;
                        const sub = lms?.submissions[w.week];
                        return {
                          week: `W${w.week}`,
                          title: w.title,
                          lessons: `${doneLessons}/${w.lessons.length}`,
                          quiz: quizBest != null ? `${quizBest}%` : '—',
                          practice: ASSIGNMENT_STATUS_LABELS[sub?.status || 'not_started'],
                          marks: sub?.marks != null ? `${sub.marks}/100` : '—',
                        };
                      }),
                    });
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-950 dark:bg-[#582090] px-3.5 text-xs font-bold text-white hover:bg-slate-800 dark:hover:bg-purple-500 transition cursor-pointer"
                >
                  <Download size={14} />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0f162a] px-3.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/5 transition cursor-pointer"
                >
                  <Printer size={14} />
                  <span>Print</span>
                </button>
              </div>
            )}

            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold tabular-nums text-[#582090] dark:text-[#c878f8]">
              <Award size={13} />
              <span>Grade: {grade?.overallWeighted ?? 0}%</span>
            </span>
          </div>
        </div>

        {/* Crisp Underlined 5-Tab Bar */}
        <div
          role="tablist"
          aria-label="Course workspace sections"
          className="mvx-no-print flex items-center gap-1 sm:gap-2 overflow-x-auto scrollbar-none border-b border-slate-200 dark:border-[#2c2044] px-4 sm:px-6"
        >
          {SECTION_TABS.map(({ id, label, Icon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleTabSwitch(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 sm:px-3 py-2.5 text-[12.5px] sm:text-[13px] transition-colors cursor-pointer ${
                  active
                    ? 'border-[#582090] font-bold text-[#582090] dark:border-[#c878f8] dark:text-[#c878f8]'
                    : 'border-transparent font-medium text-slate-600 hover:text-[#100820] dark:text-[#b8b8b8] dark:hover:text-white'
                }`}
              >
                <Icon size={14} className="shrink-0 opacity-85" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Section Body */}
        <div className="p-4 sm:p-6">
          {/* =================================================================
              SECTION 2: STUDY MATERIAL (CLEAN FLAT MODULE LIST + DRILL-DOWN)
              ================================================================= */}
          {activeSection === 'study-material' && !drilledWeekObj && (
            <div className="space-y-4">
              {filteredWeeksForStudy.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500 dark:text-[#b8b8b8]">
                  No modules or lessons match “{searchQuery}”.
                </p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-[#2c2044] border-y border-slate-200 dark:border-[#2c2044]">
                  {filteredWeeksForStudy.map((w) => {
                    const doneInWeek = w.lessons.filter((l) => completedSet.has(l.id)).length;
                    const weekPct = w.lessons.length
                      ? Math.round((doneInWeek / w.lessons.length) * 100)
                      : 0;
                    const unlocked = unlockedSet.has(w.week);

                    return (
                      <button
                        key={w.week}
                        type="button"
                        title={w.title}
                        onClick={() => {
                          setStudyDrillWeek(w.week);
                          onSelectWeek?.(w.week);
                        }}
                        className="group flex w-full items-center gap-3 py-3.5 px-1.5 text-left transition-colors hover:bg-[#f7f5fb] dark:hover:bg-[#181028] cursor-pointer"
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-xs font-bold tabular-nums ${
                            weekPct === 100
                              ? 'mvx-pw-monogram-done'
                              : 'mvx-pw-monogram'
                          }`}
                        >
                          {getMonogram('W', w.week)}
                        </span>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13.5px] font-semibold text-[#100820] dark:text-white group-hover:text-[#582090] dark:group-hover:text-[#c878f8] transition-colors">
                            {w.title}
                          </p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-[#b8b8b8] mt-0.5 flex items-center gap-1">
                            {!unlocked && <Lock size={10} className="shrink-0 text-amber-600 dark:text-amber-400" />}
                            <span>
                              {w.moduleLabel} · {w.lessons.length} lessons · {w.estimatedHours}
                            </span>
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2.5">
                          <div className="w-14 text-right">
                            <span className="block text-[11px] font-semibold tabular-nums text-slate-600 dark:text-[#b8b8b8]">
                              {weekPct}%
                            </span>
                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#2c2044]">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${weekPct}%`,
                                  backgroundColor: weekPct > 0 ? '#16a34a' : 'transparent',
                                }}
                              />
                            </div>
                          </div>
                          <ChevronRight
                            size={15}
                            className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* STUDY MATERIAL DRILL-DOWN FOR A SELECTED WEEK */}
          {activeSection === 'study-material' && drilledWeekObj && (() => {
            const unlocked = unlockedSet.has(drilledWeekObj.week);
            const doneInWeek = drilledWeekObj.lessons.filter((l) => completedSet.has(l.id)).length;
            const weekPct = drilledWeekObj.lessons.length
              ? Math.round((doneInWeek / drilledWeekObj.lessons.length) * 100)
              : 0;
            const codeLessons = drilledWeekObj.lessons.filter((l) => Boolean(l.snippet));

            return (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
                  <div className="space-y-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => setStudyDrillWeek(null)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#582090] hover:text-purple-900 dark:text-[#d8b4fe] dark:hover:text-[#e9d5ff] cursor-pointer"
                    >
                      <ArrowLeft size={13} />
                      All Study Material
                    </button>
                    <h2 className="text-lg sm:text-xl font-bold text-slate-950 dark:text-white leading-snug">
                      Week {drilledWeekObj.week}: {drilledWeekObj.title}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {drilledWeekObj.moduleLabel} · {drilledWeekObj.stageLabel} ·{' '}
                      {drilledWeekObj.estimatedHours} · {doneInWeek}/{drilledWeekObj.lessons.length}{' '}
                      completed ({weekPct}%)
                    </p>
                  </div>

                  {!unlocked && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:border-amber-400/35 dark:bg-amber-950/35 dark:text-amber-200">
                      <Lock size={13} />
                      {drilledWeekObj.requiresMidterm && !lms?.midtermPassed
                        ? 'Pass Mid-Term (≥70%) to unlock'
                        : `Complete Week ${drilledWeekObj.week - 1} first`}
                    </span>
                  )}
                </div>

                {/* Objectives */}
                <div className="border-l-2 border-[#582090] dark:border-[#b85ee6]/55 pl-4 space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Learning Objectives
                  </p>
                  <ul className="space-y-1 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                    {drilledWeekObj.objectives.map((o) => (
                      <li key={o}>{o}</li>
                    ))}
                  </ul>
                </div>

                {/* Lessons List */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Scheduled Lessons ({drilledWeekObj.lessons.length})
                  </h3>
                  <div className="divide-y divide-slate-200/80 dark:divide-white/10 border-y border-slate-200/80 dark:border-white/10">
                    {drilledWeekObj.lessons.map((lesson, idx) => {
                      const done = completedSet.has(lesson.id);
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => onOpenLesson(drilledWeekObj, lesson)}
                          className="group flex w-full items-center gap-3 py-3 px-1 text-left hover:bg-slate-50 dark:hover:bg-white/[0.03] transition cursor-pointer"
                        >
                          {done ? (
                            <CheckCircle2 size={16} className="shrink-0 text-emerald-500" />
                          ) : (
                            <Circle size={16} className="shrink-0 text-slate-300 dark:text-slate-600" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs sm:text-sm font-semibold text-slate-950 dark:text-white truncate">
                              {idx + 1}. {lesson.title}
                            </p>
                            <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {lesson.summary}
                            </p>
                          </div>
                          {lesson.snippet && (
                            <span className="hidden sm:inline-flex items-center gap-1 rounded border border-slate-200 dark:border-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                              <Code2 size={10} /> Code
                            </span>
                          )}
                          <span className="hidden sm:inline shrink-0 text-[11px] font-medium tabular-nums text-slate-400">
                            {lesson.duration}
                          </span>
                          <ChevronRight
                            size={14}
                            className="shrink-0 text-slate-400 group-hover:translate-x-0.5 transition-transform"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Practical Work & Deliverable + Code Blueprints */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Practical Lab Work
                    </h3>
                    <ul className="list-disc pl-4 space-y-1 text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed">
                      {drilledWeekObj.practicalWork.map((pw) => (
                        <li key={pw}>{pw}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Weekly Deliverable
                    </h3>
                    <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed">
                      {drilledWeekObj.deliverable}
                    </p>
                    {codeLessons.length > 0 && (
                      <div className="pt-2 flex flex-wrap gap-2">
                        {codeLessons.map((cl) => (
                          <button
                            key={cl.id}
                            type="button"
                            onClick={() => onOpenLesson(drilledWeekObj, cl)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-[#582090] cursor-pointer"
                          >
                            <Code2 size={12} />
                            <span>{cl.snippetLabel || cl.title}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Jump to Weekly Practice / Quiz */}
                <div className="flex flex-wrap items-center gap-2.5 border-t border-slate-200 dark:border-white/10 pt-4">
                  <button
                    type="button"
                    onClick={() => handleTabSwitch('weekly-practice')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-950 dark:bg-[#582090] px-4 text-xs font-bold text-white hover:bg-slate-800 dark:hover:bg-purple-500 transition cursor-pointer"
                  >
                    <FileText size={13} />
                    <span>Open Projects (6)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTabSwitch('quiz')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 px-3.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <HelpCircle size={13} />
                    <span>Open Week {drilledWeekObj.week} Quiz &amp; Exams</span>
                  </button>
                </div>
              </div>
            );
          })()}

          {/* =================================================================
              SECTION 3: SIX MAJOR GRADED PROJECTS (P1–P6 · 50% Weight)
              ================================================================= */}
          {activeSection === 'weekly-practice' && (
            <CourseAssessmentsSection mode="projects" />
          )}

          {/* =================================================================
              SECTION 4: ASSESSMENTS (A. 12 Weekly Quizzes + B. 3 Major Exams × 180m)
              ================================================================= */}
          {activeSection === 'quiz' && (
            <CourseAssessmentsSection mode="quizzes_and_exams" />
          )}

          {/* =================================================================
              SECTION 5: FINAL REPORT CARD (PRINTABLE ACADEMIC SHEET)
              ================================================================= */}
          {activeSection === 'report-card' && (
            <div id="mvx-report-card" className="space-y-6">
              {/* Report Card Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-5">
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#582090] dark:text-[#d8b4fe]">
                    {course.provider} · Academic Report Card
                  </p>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-950 dark:text-white">
                    {course.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    12-Week Programme · Overall Passing Threshold: {course.passingScore}%
                  </p>
                </div>

                <div className="sm:text-right space-y-1">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                      grade?.passedOverall && cert?.eligible
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'border-purple-200 bg-purple-50 text-[#582090] dark:border-purple-400/35 dark:bg-purple-500/15 dark:text-[#d8b4fe]'
                    }`}
                  >
                    {grade?.passedOverall && cert?.eligible ? 'Certified / Passed' : 'In Progress'}
                  </span>
                  <p className="text-2xl font-black tabular-nums text-slate-950 dark:text-white">
                    {grade?.overallWeighted ?? 0}%
                    <span className="text-xs font-semibold text-slate-400 ml-1">/ 100%</span>
                  </p>
                </div>
              </div>

              {/* Learner Details Strip */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-3 border-b border-slate-200 dark:border-white/10 pb-5 text-xs">
                <div>
                  <dt className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Learner Name
                  </dt>
                  <dd className="font-bold text-slate-950 dark:text-white mt-0.5">{studentName}</dd>
                </div>
                <div>
                  <dt className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Email
                  </dt>
                  <dd className="font-bold text-slate-950 dark:text-white mt-0.5 truncate">
                    {studentEmail}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Enrollment Ref
                  </dt>
                  <dd className="font-mono font-bold text-slate-950 dark:text-white mt-0.5">
                    {lms?.enrollment?.enrollmentRef || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Cohort Start (IST)
                  </dt>
                  <dd className="font-bold text-slate-950 dark:text-white mt-0.5">
                    {cohortSchedule ? formatIstDate(cohortSchedule.cohortStart) : '—'}
                  </dd>
                </div>
              </dl>

              {/* Weighted Gradebook Breakdown */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Weighted Gradebook
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-white/5 border-y border-slate-200 dark:border-white/10">
                  {[
                    {
                      label: 'Weekly Assignments (12)',
                      weight: '20%',
                      raw: grade?.assignmentsPct ?? 0,
                      weighted: grade?.assignmentsWeighted ?? 0,
                    },
                    {
                      label: 'Weekly Quizzes (12)',
                      weight: '5%',
                      raw: grade?.quizzesPct ?? 0,
                      weighted: grade?.quizzesWeighted ?? 0,
                    },
                    {
                      label: 'Mid-Term Examination',
                      weight: '15%',
                      raw: grade?.midtermPct ?? 0,
                      weighted: grade?.midtermWeighted ?? 0,
                    },
                    {
                      label: 'Project Milestones (6)',
                      weight: '10%',
                      raw: grade?.milestonesPct ?? 0,
                      weighted: grade?.milestonesWeighted ?? 0,
                    },
                    {
                      label: 'Final Examination',
                      weight: '20%',
                      raw: grade?.finalPct ?? 0,
                      weighted: grade?.finalWeighted ?? 0,
                    },
                    {
                      label: 'Capstone Project',
                      weight: '30%',
                      raw: grade?.capstonePct ?? 0,
                      weighted: grade?.capstoneWeighted ?? 0,
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="grid grid-cols-12 items-center gap-3 py-2.5 text-xs"
                    >
                      <span className="col-span-5 sm:col-span-4 font-medium text-slate-800 dark:text-slate-200 truncate">
                        {row.label}
                      </span>
                      <span className="col-span-2 text-center tabular-nums text-slate-500 dark:text-slate-400">
                        {row.weight}
                      </span>
                      <div className="hidden sm:block sm:col-span-3">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(100, row.raw)}%`,
                              backgroundColor: row.raw >= 70 ? '#16a34a' : '#6d28d9',
                            }}
                          />
                        </div>
                      </div>
                      <span className="col-span-3 sm:col-span-1 text-right font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                        {row.raw}%
                      </span>
                      <span className="col-span-2 text-right font-bold tabular-nums text-slate-950 dark:text-white">
                        {row.weighted}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 12-Week Academic Summary Table */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  12-Week Performance Breakdown
                </h3>
                <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-white/10">
                  <table className="w-full min-w-[640px] text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-white/[0.04] text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/10">
                      <tr>
                        <th className="py-2.5 px-3">Week</th>
                        <th className="py-2.5 px-3">Module / Topic</th>
                        <th className="py-2.5 px-3 text-center">Lessons</th>
                        <th className="py-2.5 px-3 text-center">Quiz Best</th>
                        <th className="py-2.5 px-3">Practice Status</th>
                        <th className="py-2.5 px-3 text-right">Marks</th>
                        <th className="py-2.5 px-3 text-right">Due (IST)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {course.weeks.map((w) => {
                        const doneLessons = w.lessons.filter((l) => completedSet.has(l.id)).length;
                        const quizBest = lms?.quizSummaries[w.week]?.bestScorePct;
                        const sub = lms?.submissions[w.week];
                        const st = sub?.status || 'not_started';
                        const slot = cohortSchedule?.weeks.find((s) => s.week === w.week);
                        const customDeadline = lms?.assignmentConfigs[w.week]?.deadline;
                        const dueDate = customDeadline
                          ? new Date(customDeadline)
                          : slot?.deadlineAt || null;

                        return (
                          <tr
                            key={w.week}
                            className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]"
                          >
                            <td className="py-2.5 px-3 font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                              W{w.week}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700 dark:text-slate-200 max-w-[220px] truncate">
                              {w.title}
                            </td>
                            <td className="py-2.5 px-3 text-center tabular-nums font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                              {doneLessons}/{w.lessons.length}
                            </td>
                            <td className="py-2.5 px-3 text-center tabular-nums font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                              {quizBest != null ? `${quizBest}%` : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {sub?.marks === 0 && (sub?.feedback || '').includes('Automatically marked 0')
                                ? <span className="font-bold text-rose-600 dark:text-rose-400">0 Marked</span>
                                : ASSIGNMENT_STATUS_LABELS[st]}
                            </td>
                            <td className="py-2.5 px-3 text-right tabular-nums font-bold text-slate-950 dark:text-white whitespace-nowrap">
                              {sub?.marks != null ? `${sub.marks}/100` : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-right tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              {dueDate ? formatIstDate(dueDate, false) : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Footer Summary & Certificate Shortcut */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-white/10 pt-4">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Lessons: <strong>{overallLessonPct}%</strong> ({completedCount}/{totalLessons}) ·
                  Mid-Term:{' '}
                  <strong>
                    {lms?.midtermPassed ? 'Passed' : midtermBest != null ? `${midtermBest}%` : 'Pending'}
                  </strong>{' '}
                  · Final Exam:{' '}
                  <strong>
                    {lms?.finalPassed ? 'Passed' : finalBest != null ? `${finalBest}%` : 'Pending'}
                  </strong>
                </p>

                <button
                  type="button"
                  onClick={onOpenCertificates}
                  className="mvx-no-print inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-950 dark:bg-[#582090] px-4 text-xs font-bold text-white hover:bg-slate-800 dark:hover:bg-purple-500 transition cursor-pointer"
                >
                  <Award size={14} />
                  <span>Certificate Progress</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

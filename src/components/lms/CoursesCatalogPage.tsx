import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  BookOpen,
  Clock,
  Layers,
  CheckCircle2,
  Sparkles,
  UserCheck,
  Filter,
  Loader2,
  AlertCircle,
  ArrowRight,
  GraduationCap,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { FLAGSHIP_COURSE } from '../../data/aiCourses';
import CourseOverviewModal from './CourseOverviewModal';
import PaymentGatewayModal from './PaymentGatewayModal';
import {
  COURSE_CATEGORIES,
  type CoursesCatalogPayload,
  type LmsCourseSummary,
  type PaymentRecord,
} from './LmsTypes';

interface CoursesCatalogPageProps {
  embedded?: boolean;
  externalSearch?: string;
  hideSearchInput?: boolean;
  onViewChange: (view: string, slug?: string) => void;
  onEnrolled?: () => void;
  onOpenCourse?: (courseId: string) => void;
}

export default function CoursesCatalogPage({
  embedded = false,
  externalSearch,
  hideSearchInput = false,
  onViewChange,
  onEnrolled,
  onOpenCourse,
}: CoursesCatalogPageProps) {
  const { user } = useAuth();
  const [catalog, setCatalog] = useState<CoursesCatalogPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [level, setLevel] = useState<string>('All');
  const [durationFilter, setDurationFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'popular' | 'title' | 'duration'>('popular');

  const [selectedCourse, setSelectedCourse] = useState<LmsCourseSummary | null>(null);
  const [checkoutCourse, setCheckoutCourse] = useState<LmsCourseSummary | null>(null);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);

  const effectiveSearch = externalSearch !== undefined ? externalSearch : search;

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/lms/courses', { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not load courses.');
        return;
      }
      setCatalog(data);
    } catch {
      setError('Network error loading courses catalogue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog, user?.id]);

  const handleEnrollClick = async (course: LmsCourseSummary) => {
    if (!user) {
      onViewChange('login');
      return;
    }
    if (!course.isFree && course.priceInr > 0) {
      setSelectedCourse(null);
      setCheckoutCourse(course);
      return;
    }
    setEnrollingId(course.id);
    setError(null);
    try {
      const res = await fetch(`/api/lms/courses/${encodeURIComponent(course.id)}/enroll-free`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not complete enrollment.');
        return;
      }
      const ref = data?.enrollment?.enrollmentRef;
      setToast(
        data?.alreadyEnrolled
          ? `You are already enrolled in ${course.title}.`
          : `Enrolled for FREE in ${course.title}! Confirmation Ref: ${ref}.`
      );
      setSelectedCourse(null);
      await loadCatalog();
      if (onEnrolled) {
        onEnrolled();
      } else {
        window.setTimeout(() => onViewChange('dashboard', 'learning'), 500);
      }
    } catch {
      setError('Network error while enrolling.');
    } finally {
      setEnrollingId(null);
    }
  };

  const handlePaymentSuccess = async (payment: PaymentRecord | null) => {
    const enrolledTitle = checkoutCourse?.title || FLAGSHIP_COURSE.title;
    setCheckoutCourse(null);
    setToast(
      payment?.receipt
        ? `Payment verified (${payment.receipt})! You are now enrolled in ${enrolledTitle}.`
        : `Payment verified! You are now enrolled in ${enrolledTitle}.`
    );
    await loadCatalog();
    if (onEnrolled) {
      onEnrolled();
    } else {
      window.setTimeout(() => onViewChange('dashboard', 'learning'), 500);
    }
  };

  const courses = catalog?.courses || [];

  const filtered = useMemo(() => {
    const q = effectiveSearch.trim().toLowerCase();
    return courses
      .filter((c) => {
        if (category !== 'All' && c.category !== category) return false;
        if (level !== 'All' && !c.level.toLowerCase().includes(level.toLowerCase())) return false;
        if (durationFilter !== 'All') {
          const weeks = Number((c.duration.match(/\d+/) || [0])[0]);
          if (durationFilter === 'short' && weeks > 4) return false;
          if (durationFilter === 'medium' && (weeks <= 4 || weeks > 8)) return false;
          if (durationFilter === 'long' && weeks <= 8) return false;
        }
        if (!q) return true;
        return (
          c.title.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          c.instructorName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'duration') {
          const aw = Number((a.duration.match(/\d+/) || [0])[0]);
          const bw = Number((b.duration.match(/\d+/) || [0])[0]);
          return bw - aw;
        }
        return b.enrolledCount - a.enrolledCount;
      });
  }, [courses, effectiveSearch, category, level, durationFilter, sortBy]);

  return (
    <div className={embedded ? 'space-y-5' : 'relative mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 lg:px-8 space-y-6'}>
      {!embedded && (
        <header className="mvx-no-tilt rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 dark:border-[#582090]/30 bg-purple-50 dark:bg-purple-500/15 px-3 py-1 text-[10.5px] font-black uppercase tracking-[0.16em] text-[#582090] dark:text-[#d8b4fe]">
                <GraduationCap size={13} />
                MaVionix India Private Limited · Academy
              </span>
              <h1 className="mvx-display-serif text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white leading-tight">
                Course Catalogue
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Structured engineering programmes built by MaVionix India Private Limited. Enroll with secure Razorpay checkout (UPI, Card, Net Banking, Wallet) and unlock verified certification upon completion.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onViewChange('verify-certificate')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Verify Certificate
              </button>
            </div>
          </div>
        </header>
      )}

      {toast && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-950/35 dark:text-emerald-200"
        >
          <CheckCircle2 size={15} className="shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          style={{ textShadow: 'none' }}
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-600 dark:border-rose-500/35 dark:bg-rose-950/40 dark:text-rose-400"
        >
          <AlertCircle size={15} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Heading + Inline Filters (no boxed filter card when embedded) */}
      {embedded && (
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-950 dark:text-white">
            Available Courses
          </h2>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {filtered.length} {filtered.length === 1 ? 'programme' : 'programmes'}
          </span>
        </div>
      )}

      {/* Search & Filters */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          hideSearchInput
            ? 'lg:grid-cols-[1.4fr_1fr_1fr_0.9fr]'
            : embedded
            ? 'lg:grid-cols-3 xl:grid-cols-[1.9fr_1.3fr_1fr_1fr_0.9fr]'
            : 'lg:grid-cols-[2fr_1.4fr_1fr_1fr_0.8fr] rounded-xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] p-3'
        } gap-2.5 items-center`}
      >
        {!hideSearchInput && (
          <div className="relative">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search courses, skills, or instructor..."
              aria-label="Search courses"
              className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-9 pr-3 text-xs leading-normal text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/35"
            />
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <Filter size={13} className="shrink-0 text-slate-400 hidden sm:block" />
          <div className="relative flex h-10 w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100">
            <span className="truncate pr-2">{category === 'All' ? 'All Categories' : category}</span>
            <ChevronDown size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            >
              <option value="All">All Categories</option>
              {COURSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="relative flex h-10 w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100">
          <span className="truncate pr-2">{level === 'All' ? 'All Levels' : level}</span>
          <ChevronDown size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
          <select
            aria-label="Filter by difficulty"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          >
            <option value="All">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>

        <div className="relative flex h-10 w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100">
          <span className="truncate pr-2">
            {durationFilter === 'All'
              ? 'Any Length'
              : durationFilter === 'short'
              ? '1–4 Weeks'
              : durationFilter === 'medium'
              ? '5–8 Weeks'
              : '9+ Weeks'}
          </span>
          <ChevronDown size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
          <select
            aria-label="Filter by duration"
            value={durationFilter}
            onChange={(e) => setDurationFilter(e.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          >
            <option value="All">Any Length</option>
            <option value="short">1–4 Weeks</option>
            <option value="medium">5–8 Weeks</option>
            <option value="long">9+ Weeks</option>
          </select>
        </div>

        <div className="relative flex h-10 w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100">
          <span className="truncate pr-2">
            {sortBy === 'popular' ? 'Popular' : sortBy === 'title' ? 'A–Z' : 'Longest'}
          </span>
          <ChevronDown size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
          <select
            aria-label="Sort courses"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          >
            <option value="popular">Popular</option>
            <option value="title">A–Z</option>
            <option value="duration">Longest</option>
          </select>
        </div>
      </div>

      {/* Course Cards */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c1020] p-12 text-center text-sm font-semibold text-slate-500">
          <Loader2 size={20} className="mx-auto mb-2 animate-spin text-purple-600" />
          Loading published courses...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c1020] p-12 text-center space-y-2">
          <BookOpen size={26} className="mx-auto text-slate-400" />
          <p className="text-base font-black text-slate-900 dark:text-white">No courses match your filters</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('All');
              setLevel('All');
              setDurationFilter('All');
            }}
            className="text-xs font-bold text-[#582090] dark:text-[#d8b4fe] underline cursor-pointer"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div
          className={
            filtered.length === 1
              ? 'grid grid-cols-1 gap-5'
              : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5'
          }
        >
          {filtered.map((c) => (
            <article
              key={c.id}
              className={`mvx-no-tilt overflow-hidden rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] shadow-xs transition-shadow hover:shadow-sm ${
                filtered.length === 1 ? 'grid grid-cols-1 md:grid-cols-12' : 'flex flex-col'
              }`}
            >
              <div
                className={`relative bg-slate-900 overflow-hidden ${
                  filtered.length === 1 ? 'md:col-span-5 min-h-[210px]' : 'h-44'
                }`}
              >
                <img src={c.coverImage} alt={c.title} className="h-full w-full object-cover" />
              </div>

              <div
                className={`p-5 sm:p-6 flex flex-col justify-between gap-4 ${
                  filtered.length === 1 ? 'md:col-span-7' : 'flex-1'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px]">
                    <span className="font-bold text-[#582090] dark:text-[#d8b4fe]">
                      {c.category}
                    </span>
                    <span className="text-slate-300 dark:text-slate-600">·</span>
                    <span className="font-semibold uppercase tracking-wide text-[10.5px] text-slate-500 dark:text-slate-400">
                      {c.level}
                    </span>
                    {c.isEnrolled && (
                      <>
                        <span className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 size={12} /> Enrolled
                        </span>
                      </>
                    )}
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold text-slate-950 dark:text-white leading-snug">
                    {c.title}
                  </h3>

                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {c.modulesCount} Modules · {c.lessonsCount} Lessons · {c.duration} ({c.totalHours}) · {c.format}
                  </p>

                  <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                    {c.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    {c.isFree ? (
                      <>
                        <span className="text-lg font-bold text-slate-950 dark:text-white">₹0</span>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                          FREE
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-lg sm:text-xl font-bold tabular-nums text-slate-950 dark:text-white">
                          ₹{c.priceInr.toLocaleString('en-IN')}
                        </span>
                        {c.mrpInr > c.priceInr && (
                          <>
                            <span className="text-xs font-medium line-through tabular-nums text-slate-400">
                              ₹{c.mrpInr.toLocaleString('en-IN')}
                            </span>
                            <span className="rounded bg-emerald-50 dark:bg-emerald-500/15 px-1.5 py-0.5 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                              {Math.round(((c.mrpInr - c.priceInr) / c.mrpInr) * 100)}% OFF
                            </span>
                          </>
                        )}
                      </>
                    )}
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {c.isEnrolled
                        ? `Ref: ${c.enrollmentRef || 'Active'}`
                        : c.isFree
                        ? 'No payment required'
                        : 'Razorpay Secured'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {c.isEnrolled ? (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenCourse ? onOpenCourse(c.id) : onViewChange('dashboard', 'learning')
                        }
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-slate-950 dark:bg-[#582090] px-4 text-xs font-bold text-white hover:bg-slate-800 dark:hover:bg-purple-500 transition cursor-pointer"
                      >
                        Continue Learning
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={enrollingId === c.id}
                        onClick={() => handleEnrollClick(c)}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-slate-950 dark:bg-[#582090] px-4 text-xs font-bold text-white hover:bg-slate-800 dark:hover:bg-purple-500 disabled:opacity-70 transition cursor-pointer"
                      >
                        {enrollingId === c.id ? (
                          <>
                            <Loader2 size={14} className="animate-spin" />
                            Enrolling...
                          </>
                        ) : c.isFree ? (
                          'Enroll Free'
                        ) : (
                          `Pay ₹${c.priceInr.toLocaleString('en-IN')} & Enroll`
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setSelectedCourse(c)}
                      title="View Course Syllabus & Details"
                      aria-label={`View details for ${c.title}`}
                      className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-slate-300 dark:border-white/20 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 transition cursor-pointer"
                    >
                      Syllabus
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {selectedCourse && (
        <CourseOverviewModal
          courseSummary={selectedCourse}
          fullCourse={FLAGSHIP_COURSE}
          enrolling={enrollingId === selectedCourse.id}
          onClose={() => setSelectedCourse(null)}
          onEnrollClick={() => handleEnrollClick(selectedCourse)}
          onGoToLearning={() => {
            setSelectedCourse(null);
            onViewChange('dashboard', 'learning');
          }}
        />
      )}

      {checkoutCourse && user && (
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
    </div>
  );
}

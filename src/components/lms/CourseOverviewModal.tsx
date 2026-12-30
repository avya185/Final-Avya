import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  BookOpen,
  Clock,
  Award,
  Layers,
  CheckCircle2,
  ChevronDown,
  Lock,
  Sparkles,
  Loader2,
  UserCheck,
} from 'lucide-react';
import type { AICourse } from '../../data/aiCourses';
import type { LmsCourseSummary } from './LmsTypes';

interface CourseOverviewModalProps {
  courseSummary: LmsCourseSummary;
  fullCourse: AICourse;
  enrolling?: boolean;
  onClose: () => void;
  onEnrollClick: () => void;
  onGoToLearning: () => void;
}

export default function CourseOverviewModal({
  courseSummary,
  fullCourse,
  enrolling = false,
  onClose,
  onEnrollClick,
  onGoToLearning,
}: CourseOverviewModalProps) {
  const [openWeek, setOpenWeek] = useState<number>(1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const modal = (
    <div
      className="mvx-modal-scrim fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Course Overview and Syllabus"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mvx-solid-modal mvx-no-tilt relative flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#dfd8ec] dark:border-[#2c2044] bg-white dark:bg-[#100820] shadow-2xl">
        {/* Header */}
        <div className="relative h-36 sm:h-44 shrink-0 overflow-hidden bg-slate-900">
          <img
            src={courseSummary.coverImage}
            alt={courseSummary.title}
            className="h-full w-full object-cover opacity-65"
          />
          <div className="absolute inset-0 bg-[#100820]/60" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close course preview"
            className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-slate-950/70 text-white hover:bg-slate-900 cursor-pointer"
          >
            <X size={17} />
          </button>
          <div className="absolute inset-x-5 bottom-4 flex flex-col gap-1">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#582090]/90 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
              {courseSummary.provider} · {courseSummary.level}
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-white leading-tight">
              {courseSummary.title}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] font-semibold text-slate-200">
              <span className="inline-flex items-center gap-1"><Clock size={12} /> {courseSummary.duration} ({courseSummary.totalHours})</span>
              <span className="inline-flex items-center gap-1"><Layers size={12} /> {courseSummary.modulesCount} Modules · {courseSummary.lessonsCount} Lessons</span>
              <span className="inline-flex items-center gap-1"><Award size={12} /> Verified Certificate</span>
            </div>
          </div>
        </div>

        {/* Scrollable Body — Clean flat editorial layout (zero nested card soup) */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6 bg-white dark:bg-[#100820]">
          <p className="text-sm leading-relaxed text-[#100820] dark:text-slate-100">
            {courseSummary.description}
          </p>

          {/* Instructor & Pricing Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5 border-t border-slate-200 dark:border-[#2c2044] pt-5">
            <div className="space-y-1.5">
              <h3 className="text-[11px] font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8] flex items-center gap-1.5">
                <UserCheck size={13} /> Instructor
              </h3>
              <p className="text-sm font-black text-[#100820] dark:text-white">{courseSummary.instructorName}</p>
              <p className="text-xs text-slate-600 dark:text-[#b8b8b8] leading-relaxed">{courseSummary.instructorBio}</p>
            </div>
            <div className="space-y-1.5 text-xs">
              <h3 className="text-[11px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Course Pricing
              </h3>
              {courseSummary.isFree ? (
                <>
                  <p className="flex justify-between"><span>Course Price</span><strong className="text-emerald-700 dark:text-emerald-300">FREE</strong></p>
                  <p className="flex justify-between"><span>Original Payable Amount</span><strong className="tabular-nums">₹0</strong></p>
                  <p className="flex justify-between border-t border-slate-200 dark:border-[#2c2044] pt-1"><span>Final Amount</span><strong className="tabular-nums">₹0</strong></p>
                </>
              ) : (
                <>
                  <p className="flex justify-between">
                    <span className="text-slate-600 dark:text-[#b8b8b8]">Original Price (MRP)</span>
                    <span className="line-through tabular-nums text-slate-400">
                      ₹{courseSummary.mrpInr.toLocaleString('en-IN')}
                    </span>
                  </p>
                  {courseSummary.mrpInr > courseSummary.priceInr && (
                    <p className="flex justify-between text-emerald-700 dark:text-emerald-300">
                      <span>Discount ({Math.round(((courseSummary.mrpInr - courseSummary.priceInr) / courseSummary.mrpInr) * 100)}% off)</span>
                      <strong className="tabular-nums">
                        -₹{(courseSummary.mrpInr - courseSummary.priceInr).toLocaleString('en-IN')}
                      </strong>
                    </p>
                  )}
                  <p className="flex justify-between border-t border-slate-200 dark:border-[#2c2044] pt-1.5">
                    <span className="font-bold text-[#100820] dark:text-white">Final Payable Amount</span>
                    <strong className="tabular-nums text-sm text-emerald-700 dark:text-emerald-300">
                      ₹{courseSummary.priceInr.toLocaleString('en-IN')}
                    </strong>
                  </p>
                </>
              )}
            </div>
          </div>

          {(courseSummary.outcomes?.length > 0 || courseSummary.requirements?.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5 border-t border-slate-200 dark:border-[#2c2044] pt-5">
              {courseSummary.outcomes?.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8]">Learning Outcomes</h3>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                    {courseSummary.outcomes.map((o) => (
                      <li key={o} className="flex items-start gap-2">
                        <CheckCircle2 size={13} className="shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                        <span>{o}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {courseSummary.requirements?.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8]">Requirements</h3>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200 list-disc pl-4">
                    {courseSummary.requirements.map((req) => (
                      <li key={req}>{req}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Weekly Study Allocation & Evaluation Weights */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5 border-t border-slate-200 dark:border-[#2c2044] pt-5">
            <div className="space-y-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8]">
                Weekly Schedule ({courseSummary.weeklyCommitment})
              </h3>
              <ul className="divide-y divide-slate-100 dark:divide-[#2c2044] text-xs text-slate-700 dark:text-slate-200">
                {fullCourse.recommendedAllocation.map((a) => (
                  <li key={a.label} className="flex items-start justify-between gap-2 py-1.5">
                    <span>{a.label}</span>
                    <span className="shrink-0 font-bold text-[#100820] dark:text-white">{a.hours}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8]">
                Grading Structure (Pass: {fullCourse.passingScore}%)
              </h3>
              <ul className="divide-y divide-slate-100 dark:divide-[#2c2044] text-xs text-slate-700 dark:text-slate-200">
                {fullCourse.evaluationWeights.map((w) => (
                  <li key={w.key} className="flex items-center justify-between gap-2 py-1.5">
                    <span>{w.label}</span>
                    <span className="font-bold text-[#100820] dark:text-white tabular-nums">{w.weight}%</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 6 Project Milestones — clean flat divided list */}
          <div className="space-y-2 border-t border-slate-200 dark:border-[#2c2044] pt-5">
            <h3 className="text-sm font-black text-[#100820] dark:text-white">
              6 Hands-On Project Milestones
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-[#2c2044] border-y border-slate-200 dark:border-[#2c2044]">
              {fullCourse.milestones.map((m) => (
                <div key={m.id} className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 py-2.5 text-xs">
                  <div>
                    <span className="font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8] mr-2">
                      W{m.week}
                    </span>
                    <span className="font-bold text-[#100820] dark:text-white">{m.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-[#b8b8b8] sm:max-w-[55%] sm:text-right">{m.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 12-Week Curriculum Accordion — clean flat divided rows */}
          <div className="space-y-2 border-t border-slate-200 dark:border-[#2c2044] pt-5">
            <h3 className="text-sm font-black text-[#100820] dark:text-white">
              Complete 12-Week Syllabus
            </h3>
            <div className="divide-y divide-slate-200 dark:divide-[#2c2044] border-y border-slate-200 dark:border-[#2c2044]">
              {fullCourse.weeks.map((w) => {
                const isOpen = openWeek === w.week;
                return (
                  <div key={w.week}>
                    <button
                      type="button"
                      onClick={() => setOpenWeek(isOpen ? 0 : w.week)}
                      className="flex w-full items-center justify-between gap-3 py-3 px-1 text-left hover:bg-[#f7f5fb] dark:hover:bg-[#181028] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8]">
                          Week {w.week} · {w.moduleLabel} · {w.lessons.length} Lessons
                        </span>
                        <p className="text-xs sm:text-sm font-bold text-[#100820] dark:text-white truncate">
                          {w.title}
                        </p>
                      </div>
                      <ChevronDown
                        size={16}
                        className={`shrink-0 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-2 pb-3.5 pt-1 space-y-2">
                        <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-200">
                          {w.lessons.map((l) => (
                            <li key={l.id} className="flex items-start gap-2">
                              <BookOpen size={12} className="shrink-0 mt-0.5 text-[#582090] dark:text-[#c878f8]" />
                              <span className="flex-1">{l.title}</span>
                              <span className="shrink-0 text-[10.5px] text-slate-400">{l.duration}</span>
                            </li>
                          ))}
                        </ul>
                        <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 pt-1 flex items-center gap-1.5">
                          <CheckCircle2 size={12} />
                          Deliverable: {w.deliverable}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sticky Footer CTA */}
        <div className="shrink-0 border-t border-[#dfd8ec] dark:border-[#2c2044] bg-[#f7f5fb] dark:bg-[#181028] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          {courseSummary.isEnrolled ? (
            <>
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 size={16} />
                You are enrolled in this course
              </div>
              <button
                type="button"
                onClick={onGoToLearning}
                style={{ backgroundColor: '#059669', color: '#ffffff' }}
                className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-black uppercase tracking-wider shadow-md hover:opacity-95 cursor-pointer"
              >
                <Sparkles size={14} />
                Continue Learning
              </button>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-baseline gap-2.5">
                {courseSummary.isFree ? (
                  <>
                    <span className="text-xl font-black text-emerald-700 dark:text-emerald-300">FREE</span>
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      Final Payable: ₹0
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-xl font-black tabular-nums text-slate-950 dark:text-white">
                      ₹{courseSummary.priceInr.toLocaleString('en-IN')}
                    </span>
                    {courseSummary.mrpInr > courseSummary.priceInr && (
                      <>
                        <span className="text-xs line-through tabular-nums text-slate-400">
                          ₹{courseSummary.mrpInr.toLocaleString('en-IN')}
                        </span>
                        <span className="rounded bg-emerald-50 dark:bg-emerald-500/15 px-1.5 py-0.5 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                          {Math.round(((courseSummary.mrpInr - courseSummary.priceInr) / courseSummary.mrpInr) * 100)}% OFF
                        </span>
                      </>
                    )}
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:inline">
                      · Secured by Razorpay
                    </span>
                  </>
                )}
              </div>
              <button
                type="button"
                disabled={enrolling}
                onClick={onEnrollClick}
                style={{ backgroundColor: '#582090', color: '#ffffff' }}
                className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-black uppercase tracking-wider shadow-md hover:opacity-95 disabled:opacity-70 cursor-pointer"
              >
                {enrolling ? <Loader2 size={13} className="animate-spin" /> : courseSummary.isFree ? <Sparkles size={13} /> : <Lock size={13} />}
                {enrolling ? 'Enrolling...' : courseSummary.isFree ? 'Enroll for Free' : `Pay ₹${courseSummary.priceInr.toLocaleString('en-IN')} & Enroll`}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : null;
}

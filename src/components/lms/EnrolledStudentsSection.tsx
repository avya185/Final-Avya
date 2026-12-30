import React, { useMemo, useState } from 'react';
import { Users, Search, CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';
import type { EnrollmentRosterEntry } from './LmsTypes';

interface EnrolledStudentsSectionProps {
  courseTitle: string;
  roster: EnrollmentRosterEntry[];
  isInstructorView: boolean;
  loading: boolean;
  onRefresh: () => void;
}

export default function EnrolledStudentsSection({
  courseTitle,
  roster,
  isInstructorView,
  loading,
  onRefresh,
}: EnrolledStudentsSectionProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return roster;
    return roster.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        (r.receipt && r.receipt.toLowerCase().includes(q))
    );
  }, [roster, query]);

  return (
    <div className="space-y-4">
      <div className="mvx-no-tilt rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#582090] dark:bg-purple-500/20 dark:text-[#d8b4fe]">
            <Users size={18} />
          </span>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black text-slate-950 dark:text-white leading-tight truncate">
              Enrolled Students Database
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {courseTitle} · <strong>{roster.length}</strong> active {roster.length === 1 ? 'enrollment' : 'enrollments'} stored in SQLite
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex-1 sm:w-56">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search student..."
              aria-label="Search enrolled students"
              className="h-9 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-8 pr-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/35"
            />
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Refresh enrolled students list"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {!isInstructorView && (
        <div className="flex items-center gap-2 rounded-xl border border-sky-200/80 dark:border-sky-500/30 bg-sky-50/70 dark:bg-sky-950/30 px-3.5 py-2 text-[11.5px] font-medium text-sky-900 dark:text-sky-200">
          <ShieldCheck size={14} className="shrink-0" />
          <span>Emails and payment details are masked for student privacy. Instructors see full enrollment records in the Instructor Console.</span>
        </div>
      )}

      <div className="mvx-no-tilt overflow-x-auto rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] shadow-sm">
        {loading && roster.length === 0 ? (
          <div className="p-10 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
            Loading enrolled students...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center space-y-1.5">
            <Users size={26} className="mx-auto text-slate-400" />
            <p className="text-sm font-black text-slate-900 dark:text-white">
              {roster.length === 0 ? 'No students enrolled yet' : 'No matching students found'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {roster.length === 0
                ? 'Enroll from the Courses tab to appear in the live cohort directory.'
                : 'Try a different name or email search.'}
            </p>
          </div>
        ) : (
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Enrolled On</th>
                <th className="px-4 py-3">Progress</th>
                {isInstructorView && <th className="px-4 py-3">Payment / Receipt</th>}
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {filtered.map((entry) => {
                const pct = entry.totalLessons > 0 ? Math.round((entry.completedLessons / entry.totalLessons) * 100) : 0;
                const initial = (entry.name.trim()[0] || 'S').toUpperCase();
                return (
                  <tr key={entry.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/35">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="mvx-badge-white flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-black uppercase"
                          style={{ background: '#582090', color: '#ffffff' }}
                        >
                          {initial}
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-950 dark:text-white truncate">{entry.name}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{entry.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {new Date(entry.enrolledAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="w-36 space-y-1">
                        <div className="flex justify-between text-[10.5px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                          <span>{entry.completedLessons}/{entry.totalLessons} lessons</span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${pct}%`,
                              background: '#582090',
                            }}
                          />
                        </div>
                      </div>
                    </td>
                    {isInstructorView && (
                      <td className="px-4 py-3 tabular-nums">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {entry.amountInr != null ? `₹${entry.amountInr.toLocaleString('en-IN')}` : '—'}
                          {entry.paymentMethod ? ` · ${entry.paymentMethod.toUpperCase()}` : ''}
                        </p>
                        <p className="text-[10.5px] text-slate-500 dark:text-slate-400">{entry.receipt || '—'}</p>
                      </td>
                    )}
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-black uppercase text-emerald-700 dark:border-emerald-500/35 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <CheckCircle2 size={11} />
                        Active
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CreditCard,
  Download,
  MessageCircle,
  ArrowLeft,
} from 'lucide-react';
import { FLAGSHIP_COURSE } from '../../data/aiCourses';
import type { FreeEnrollmentRecord, PlatformConfigInfo } from './LmsTypes';

interface LegacyPaymentItem {
  id: string;
  courseTitle: string;
  receipt: string;
  orderId: string;
  paymentId: string | null;
  amountInr: number;
  currency: string;
  method: string | null;
  status: string;
  createdAt: string;
}

interface StudentPaymentsResponse {
  freeEnrollments: FreeEnrollmentRecord[];
  legacyPayments: LegacyPaymentItem[];
  summary: {
    freeEnrollments: number;
    totalRecords: number;
    amountPaidInr: number;
  };
  config: PlatformConfigInfo;
}

interface UnifiedOrderRecord {
  key: string;
  kind: 'free' | 'payment';
  referenceLabel: string;
  referenceId: string;
  orderId?: string;
  paymentId?: string | null;
  method?: string | null;
  courseTitle: string;
  amountInr: number;
  status: string;
  statusHeadline: string;
  statusNote?: string;
  dateIso: string;
  coverImage: string;
  isFree: boolean;
}

export default function StudentPaymentsPanel({
  userEmail,
  onBrowseCourses,
  onGoToLearning,
}: {
  userEmail: string;
  onBrowseCourses: () => void;
  onGoToLearning?: () => void;
}) {
  const [data, setData] = useState<StudentPaymentsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/lms/payments/my', { credentials: 'include' });
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const records: UnifiedOrderRecord[] = useMemo(() => {
    const freeList: UnifiedOrderRecord[] = (data?.freeEnrollments || []).map((f) => ({
      key: `free-${f.id}`,
      kind: 'free',
      referenceLabel: 'Enrollment Ref',
      referenceId: f.enrollmentRef,
      courseTitle: f.courseTitle,
      amountInr: 0,
      status: f.enrollmentType === 'free' ? 'Active' : 'Enrolled',
      statusHeadline: 'Free Enrollment Confirmed',
      statusNote: 'FREE ENROLLMENT – NO PAYMENT REQUIRED',
      dateIso: f.enrolledAt,
      coverImage: FLAGSHIP_COURSE.coverImage,
      isFree: true,
    }));
    const legacyList: UnifiedOrderRecord[] = (data?.legacyPayments || []).map((p) => {
      const st = (p.status || '').toLowerCase();
      const isOk = st === 'paid' || st === 'captured' || st === 'verified' || st === 'success';
      const isFail = st === 'failed' || st === 'cancelled';
      return {
        key: `pay-${p.id}`,
        kind: 'payment',
        referenceLabel: 'Order Id',
        referenceId: p.paymentId || p.orderId || p.receipt,
        orderId: p.orderId,
        paymentId: p.paymentId,
        method: p.method,
        courseTitle: p.courseTitle,
        amountInr: p.amountInr,
        status: isOk ? 'Active' : isFail ? 'Failed' : 'Pending',
        statusHeadline: isOk
          ? 'Payment Successful'
          : isFail
          ? 'Payment Unsuccessful'
          : 'Payment Verification Pending',
        statusNote: isOk
          ? `Receipt: ${p.receipt}`
          : 'Historical transaction record',
        dateIso: p.createdAt,
        coverImage: FLAGSHIP_COURSE.coverImage,
        isFree: false,
      };
    });
    return [...freeList, ...legacyList].sort(
      (a, b) => new Date(b.dateIso).getTime() - new Date(a.dateIso).getTime()
    );
  }, [data]);

  const activeRecord = useMemo(
    () => records.find((r) => r.key === selectedKey) || records[0] || null,
    [records, selectedKey]
  );

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] p-10 text-center text-xs font-semibold text-slate-500">
        Loading your enrollment &amp; payment details...
      </div>
    );
  }

  if (!activeRecord) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] p-10 text-center space-y-3 shadow-xs">
        <CreditCard size={28} className="mx-auto text-slate-400" />
        <p className="text-base font-bold text-slate-950 dark:text-white">
          No enrollment or payment records yet
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Complete enrollment through Razorpay checkout to view your payment receipts and records here.
        </p>
        <button
          type="button"
          onClick={onBrowseCourses}
          className="inline-flex h-9 items-center justify-center rounded-lg bg-slate-950 dark:bg-[#582090] px-5 text-xs font-bold text-white hover:bg-slate-800 dark:hover:bg-purple-500 transition cursor-pointer"
        >
          Browse Courses
        </button>
      </div>
    );
  }

  const isFailed = activeRecord.status === 'Failed';
  const isPending = activeRecord.status === 'Pending';
  const formattedDate = new Date(activeRecord.dateIso).toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Main 2-Column Order Details Layout (mirrors clean PW Order Details hierarchy) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Order / Enrollment Details Card */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {/* Order / Enrollment Details Card */}
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px] border-b border-slate-100 dark:border-white/10 pb-3.5">
              <div className="min-w-0">
                <span className="text-slate-500 dark:text-slate-400">{activeRecord.referenceLabel}: </span>
                <span className="font-bold font-mono text-slate-950 dark:text-white break-all">
                  {activeRecord.referenceId}
                </span>
              </div>
              <div className="shrink-0">
                <span className="text-slate-500 dark:text-slate-400">Date: </span>
                <span className="font-bold text-slate-950 dark:text-white tabular-nums">
                  {formattedDate}
                </span>
              </div>
            </div>

            {/* Inner Course Item Row */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <img
                src={activeRecord.coverImage}
                alt={activeRecord.courseTitle}
                className="h-20 w-28 sm:w-24 shrink-0 rounded-lg object-cover border border-slate-200 dark:border-white/10"
              />

              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white leading-snug">
                  {activeRecord.courseTitle}
                </h3>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Price:{' '}
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    {activeRecord.isFree ? 'Free' : `₹${activeRecord.amountInr.toLocaleString('en-IN')}`}
                  </span>
                </p>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                    isFailed
                      ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                      : isPending
                      ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                      : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isFailed ? 'bg-rose-500' : isPending ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    aria-hidden="true"
                  />
                  {activeRecord.status}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    const mod = await import('./pdfDocuments');
                    await mod.downloadReceiptPdf({
                      referenceId: activeRecord.referenceId,
                      orderId: activeRecord.orderId,
                      dateLabel: formattedDate,
                      studentEmail: userEmail,
                      courseTitle: activeRecord.courseTitle,
                      amountInr: activeRecord.amountInr,
                      mrpInr: !activeRecord.isFree && activeRecord.amountInr === 9999 ? 14999 : activeRecord.amountInr,
                      modeLabel: activeRecord.isFree ? 'Free Enrollment' : activeRecord.method || 'Razorpay',
                      statusLabel: activeRecord.status,
                    });
                  }}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0f162a] px-3.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/5 transition cursor-pointer"
                >
                  <Download size={13} />
                  PDF Receipt
                </button>
                <button
                  type="button"
                  onClick={() => (onGoToLearning ? onGoToLearning() : onBrowseCourses())}
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-purple-50 dark:bg-purple-500/15 px-5 text-xs font-bold text-[#582090] dark:text-[#d8b4fe] hover:bg-purple-100 dark:hover:bg-purple-500/25 transition cursor-pointer"
                >
                  Go to Course
                </button>
              </div>
            </div>

            {/* Bottom Access / Reference Strip */}
            <div className="rounded-lg bg-slate-50 dark:bg-slate-900/70 px-4 py-3 text-xs space-y-0.5">
              <p className="text-slate-500 dark:text-slate-400">
                {activeRecord.isFree ? 'Access Validity:' : 'Payment Reference:'}
              </p>
              <p className="font-bold text-slate-950 dark:text-white">
                {activeRecord.isFree
                  ? 'Active — Self-Paced & Instructor-Guided Access'
                  : `Order: ${activeRecord.orderId || 'N/A'}${activeRecord.method ? ` · Method: ${activeRecord.method}` : ''}`}
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Payment Details + Need Help */}
        <div className="lg:col-span-4 space-y-5">
          {/* Payment Details Card */}
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] p-5 shadow-xs space-y-3.5">
            <h3 className="text-base font-bold text-slate-950 dark:text-white">
              Payment Details
            </h3>
            <div className="space-y-2.5 text-xs sm:text-[13px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600 dark:text-slate-300">Price (1 item)</span>
                <span className="font-semibold tabular-nums text-slate-950 dark:text-white">
                  ₹{(!activeRecord.isFree && activeRecord.amountInr === 9999 ? 14999 : activeRecord.amountInr).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600 dark:text-slate-300">Discount</span>
                <span className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {!activeRecord.isFree && activeRecord.amountInr === 9999 ? '-₹5,000' : '₹0'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600 dark:text-slate-300">Mode</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {activeRecord.isFree ? 'Free Enrollment' : 'Verified Payment'}
                </span>
              </div>
            </div>
            <div className="border-t border-slate-200 dark:border-white/10 pt-3 flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-950 dark:text-white">Total Amount</span>
              <span className="text-sm font-bold tabular-nums text-slate-950 dark:text-white">
                ₹{activeRecord.amountInr.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Need Help Card */}
          <div className="rounded-xl border border-sky-200/80 dark:border-sky-500/25 bg-sky-50/65 dark:bg-sky-950/20 p-5 shadow-xs space-y-3">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-950 dark:text-white">
                Need help?
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Get in touch with MaVionix India Private Limited support for enrollment or receipt queries.
              </p>
            </div>
            <a
              href={`mailto:contactmavionix@gmail.com?subject=${encodeURIComponent(
                `LMS Support: ${activeRecord.referenceId}`
              )}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-950 dark:bg-[#582090] px-4 text-xs font-bold text-white hover:bg-slate-800 dark:hover:bg-purple-500 transition"
            >
              <MessageCircle size={13} />
              Contact Support
            </a>
          </div>
        </div>
      </div>

      {/* All Personal Records Selector (only shown when > 1 record exists, e.g., free enrollment + prior legacy record) */}
      {records.length > 1 && (
        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] shadow-xs overflow-x-auto">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-white/10 px-5 py-3.5">
            <h3 className="text-sm font-bold text-slate-950 dark:text-white">
              All Enrollment &amp; Transaction Records ({records.length})
            </h3>
            {selectedKey && selectedKey !== records[0].key && (
              <button
                type="button"
                onClick={() => setSelectedKey(records[0].key)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#582090] dark:text-[#d8b4fe] cursor-pointer"
              >
                <ArrowLeft size={12} />
                Latest
              </button>
            )}
          </div>
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="border-b border-slate-100 dark:border-white/10 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-5 py-2.5">Reference</th>
                <th className="px-4 py-2.5">Course</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Amount</th>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {records.map((rec) => {
                const isSelected = rec.key === activeRecord.key;
                return (
                  <tr
                    key={rec.key}
                    className={isSelected ? 'bg-purple-50/60 dark:bg-purple-500/10' : 'hover:bg-slate-50/80 dark:hover:bg-white/[0.02]'}
                  >
                    <td className="px-5 py-3 font-mono font-semibold text-slate-950 dark:text-white">
                      {rec.referenceId}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                      {rec.courseTitle}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {rec.isFree ? 'Free Enrollment' : 'Prior Payment'}
                    </td>
                    <td className="px-4 py-3 font-bold tabular-nums text-slate-950 dark:text-white">
                      ₹{rec.amountInr.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-slate-500 dark:text-slate-400">
                      {new Date(rec.dateIso).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedKey(rec.key)}
                        className="text-xs font-bold text-[#582090] dark:text-[#d8b4fe] hover:underline cursor-pointer"
                      >
                        {isSelected ? 'Viewing' : 'View'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

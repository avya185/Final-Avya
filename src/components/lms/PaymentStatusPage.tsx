import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Clock, RefreshCw, ArrowLeft } from 'lucide-react';

interface PaymentStatusPageProps {
  outcome: 'success' | 'failed' | 'pending';
  onViewChange: (view: string, slug?: string) => void;
}

export default function PaymentStatusPage({ outcome, onViewChange }: PaymentStatusPageProps) {
  const params = new URLSearchParams(window.location.search || window.location.hash.split('?')[1] || '');
  const orderId = params.get('order_id') || params.get('orderId') || '';
  const [tx, setTx] = useState<any | null>(null);
  const [checking, setChecking] = useState(false);

  const checkStatus = async () => {
    if (!orderId) return;
    setChecking(true);
    try {
      const res = await fetch(`/api/lms/payments/test/${encodeURIComponent(orderId)}/status`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setTx(data.transaction);
      }
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (orderId) checkStatus();
  }, [orderId]);

  const effective = tx?.status === 'success' && tx?.signatureVerified ? 'success' : tx?.status === 'failed' ? 'failed' : outcome;

  return (
    <section className="mx-auto max-w-xl px-4 pt-24 pb-20 sm:px-6">
      <div className="mvx-no-tilt rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] p-7 text-center space-y-5 shadow-sm">
        <div
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
            effective === 'success'
              ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300'
              : effective === 'failed'
              ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300'
              : 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300'
          }`}
        >
          {effective === 'success' ? <CheckCircle2 size={30} /> : effective === 'failed' ? <XCircle size={30} /> : <Clock size={30} />}
        </div>

        <div className="space-y-1.5">
          <h1 className="mvx-display-serif text-2xl font-bold text-slate-950 dark:text-white">
            {effective === 'success'
              ? 'Payment Verified'
              : effective === 'failed'
              ? 'Payment Unsuccessful'
              : 'Payment Pending Verification'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            {effective === 'success'
              ? 'Your transaction signature has been verified on the server.'
              : effective === 'failed'
              ? tx?.failureReason || 'The transaction did not complete. No course access was granted.'
              : 'Awaiting server-side verification. Pending transactions are never converted automatically.'}
          </p>
        </div>

        {orderId && (
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/50 p-4 text-left text-xs space-y-1.5">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Order ID</span>
              <span className="font-bold tabular-nums">{orderId}</span>
            </div>
            {tx?.paymentId && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Payment ID</span>
                <span className="font-bold tabular-nums">{tx.paymentId}</span>
              </div>
            )}
            {tx && (
              <>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Amount</span>
                  <span className="font-bold tabular-nums">₹{Number(tx.amountInr).toFixed(2)} INR</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Mode</span>
                  <span className="font-bold uppercase">{tx.mode}</span>
                </div>
              </>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {effective === 'pending' && orderId && (
            <button
              type="button"
              disabled={checking}
              onClick={checkStatus}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-900 cursor-pointer"
            >
              <RefreshCw size={13} className={checking ? 'animate-spin' : ''} />
              Refresh Status
            </button>
          )}
          <button
            type="button"
            onClick={() => onViewChange('dashboard', 'courses')}
            style={{ background: '#582090', color: '#ffffff' }}
            className="mvx-badge-white inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-black uppercase tracking-wider cursor-pointer"
          >
            <ArrowLeft size={13} />
            Return to Dashboard
          </button>
        </div>
      </div>
    </section>
  );
}

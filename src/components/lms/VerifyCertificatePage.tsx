import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, XCircle, Search, ShieldCheck, ArrowLeft, Loader2 } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface VerifyCertificatePageProps {
  initialCertId?: string;
  onViewChange: (view: string) => void;
}

interface VerifyResponse {
  found: boolean;
  status: 'valid' | 'revoked' | 'not_found';
  certificate?: {
    certId: string;
    studentName: string;
    courseTitle: string;
    issuedAt: string;
    overallScore: number;
    revokedReason: string | null;
    issuer: string;
  };
}

export default function VerifyCertificatePage({
  initialCertId = '',
  onViewChange,
}: VerifyCertificatePageProps) {
  const [certId, setCertId] = useState(initialCertId);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerifyResponse | null>(null);

  const runVerify = async (idToCheck: string) => {
    const clean = idToCheck.trim();
    if (!clean) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/lms/certificates/verify/${encodeURIComponent(clean)}`);
      const data = await res.json();
      setResult(data);
    } catch {
      setResult({ found: false, status: 'not_found' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fromHash = (() => {
      const qIdx = window.location.hash.indexOf('?id=');
      if (qIdx >= 0) return decodeURIComponent(window.location.hash.slice(qIdx + 4));
      const sp = new URLSearchParams(window.location.search);
      return sp.get('id') || '';
    })();
    const id = initialCertId || fromHash;
    if (id) {
      setCertId(id);
      runVerify(id);
    }
  }, [initialCertId]);

  return (
    <section className="relative mx-auto max-w-3xl px-4 pt-24 pb-20 sm:px-6 space-y-6">
      <button
        type="button"
        onClick={() => onViewChange('courses')}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#582090] dark:text-[#d8b4fe] hover:underline cursor-pointer"
      >
        <ArrowLeft size={14} />
        Back to Courses
      </button>

      <div className="mvx-no-tilt rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-100 text-[#582090] dark:bg-purple-500/20 dark:text-[#d8b4fe]">
            <ShieldCheck size={24} />
          </div>
          <h1 className="mvx-display-serif text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            Verify Digital Certificate
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Confirm the authenticity of any certificate issued by <strong>MaVionix India Private Limited</strong>.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runVerify(certId);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={certId}
              onChange={(e) => setCertId(e.target.value)}
              placeholder="Enter Certificate ID (e.g. MVX-CERT-2026-XXXXXX)"
              aria-label="Certificate ID"
              className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-9 pr-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/40"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !certId.trim()}
            style={{ background: '#582090', color: '#ffffff' }}
            className="mvx-badge-white h-11 shrink-0 inline-flex items-center justify-center gap-2 rounded-xl px-6 text-xs font-black uppercase tracking-wider disabled:opacity-60 cursor-pointer"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Award size={14} />}
            Verify
          </button>
        </form>

        {result && (
          <div
            className={`rounded-2xl border p-5 space-y-3 ${
              result.status === 'valid'
                ? 'border-emerald-200 bg-emerald-50/75 dark:border-emerald-500/35 dark:bg-emerald-950/30'
                : 'border-rose-200 bg-rose-50/75 dark:border-rose-500/35 dark:bg-rose-950/30'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {result.status === 'valid' ? (
                <CheckCircle2 size={22} className="text-emerald-600 dark:text-emerald-300" />
              ) : (
                <XCircle size={22} className="text-rose-600 dark:text-rose-300" />
              )}
              <div>
                <p className="text-sm font-black uppercase tracking-wider text-slate-950 dark:text-white">
                  {result.status === 'valid'
                    ? 'Authentic & Valid Certificate'
                    : result.status === 'revoked'
                    ? 'Certificate Revoked'
                    : 'Certificate Not Found'}
                </p>
                {result.status === 'not_found' && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    No record matched that Certificate ID. Please check for typos.
                  </p>
                )}
              </div>
            </div>

            {result.certificate && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-200/70 dark:border-white/10 pt-3 text-xs">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Certificate ID</span>
                  <p className="font-bold text-slate-950 dark:text-white tabular-nums">{result.certificate.certId}</p>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Student Name</span>
                  <p className="font-bold text-slate-950 dark:text-white">{result.certificate.studentName}</p>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Course</span>
                  <p className="font-bold text-slate-950 dark:text-white">{result.certificate.courseTitle}</p>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Issued On</span>
                  <p className="font-bold text-slate-950 dark:text-white">
                    {new Date(result.certificate.issuedAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Overall Score</span>
                  <p className="font-bold text-slate-950 dark:text-white tabular-nums">{result.certificate.overallScore}%</p>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Issuing Authority</span>
                  <p className="font-bold text-slate-950 dark:text-white">{result.certificate.issuer}</p>
                </div>
                {result.certificate.revokedReason && (
                  <div className="sm:col-span-2">
                    <span className="text-rose-600 dark:text-rose-300 font-bold">Revocation Reason</span>
                    <p className="text-slate-800 dark:text-slate-200">{result.certificate.revokedReason}</p>
                  </div>
                )}
                {result.status === 'valid' && (
                  <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-3 border-t border-emerald-200/70 dark:border-emerald-500/20">
                    <div className="rounded-lg bg-white p-2 border border-slate-200 shadow-xs shrink-0">
                      <QRCodeSVG
                        value={`${typeof window !== 'undefined' ? window.location.origin : 'https://www.mavionix.in'}/#verify-certificate?id=${encodeURIComponent(result.certificate.certId)}`}
                        size={76}
                        level="M"
                      />
                    </div>
                    <div className="space-y-0.5 text-xs">
                      <p className="font-bold text-slate-950 dark:text-white">Scannable Verification QR</p>
                      <p className="text-slate-600 dark:text-slate-300">
                        Scan with any phone camera to open this official verification record directly.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

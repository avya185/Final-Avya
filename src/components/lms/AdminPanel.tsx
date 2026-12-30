import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  Users,
  BookOpen,
  CreditCard,
  Award,
  BarChart3,
  Settings,
  FileClock,
  GraduationCap,
  Plus,
  Download,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FlaskConical,
  Search,
  ExternalLink,
  UserCheck,
} from 'lucide-react';
import {
  COURSE_CATEGORIES,
  type AdminOverviewPayload,
  type CourseStatus,
  type PaymentAdminOverview,
  type UserRole,
} from './LmsTypes';
import InstructorPanel from './InstructorPanel';
import CrmPanel from './CrmPanel';
import AssessmentAdminPanel from './AssessmentAdminPanel';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, any>) => {
      open: () => void;
      on: (event: string, cb: (res: any) => void) => void;
    };
  }
}

type AdminTab =
  | 'analytics'
  | 'crm'
  | 'v2_assessments'
  | 'courses'
  | 'students'
  | 'payments'
  | 'instructors'
  | 'assessments'
  | 'certificates'
  | 'settings'
  | 'audit';

function loadRazorpaySdk(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export default function AdminPanel({
  initialTab = 'analytics',
  hideCrmTab = false,
  onViewChange,
}: {
  initialTab?: AdminTab;
  hideCrmTab?: boolean;
  onViewChange: (view: string, slug?: string) => void;
}) {
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [payData, setPayData] = useState<PaymentAdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [studentQuery, setStudentQuery] = useState('');
  const [payQuery, setPayQuery] = useState('');
  const [payTypeFilter, setPayTypeFilter] = useState<'all' | 'free_enrollment' | 'test_payment' | 'legacy_payment'>('all');
  const [testingPay, setTestingPay] = useState(false);

  // Course creation form
  const [cTitle, setCTitle] = useState('');
  const [cCategory, setCCategory] = useState<string>(COURSE_CATEGORIES[0]);
  const [cDuration, setCDuration] = useState('6 Weeks');
  const [cHours, setCHours] = useState('36–48 hours');
  const [cLevel, setCLevel] = useState('Beginner to Intermediate');
  const [cStatus, setCStatus] = useState<CourseStatus>('published');
  const [cDesc, setCDesc] = useState('');
  const [cInstructor, setCInstructor] = useState('MaVionix Engineering Team');
  const [cMrp, setCMrp] = useState('14999');
  const [cPrice, setCPrice] = useState('9999');
  const [creatingCourse, setCreatingCourse] = useState(false);

  // Module creation
  const [modCourseId, setModCourseId] = useState('');
  const [modTitle, setModTitle] = useState('');

  // Instructor assign
  const [assignUserId, setAssignUserId] = useState('');
  const [assignCourseId, setAssignCourseId] = useState('');

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 4000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ovRes, payRes] = await Promise.all([
        fetch('/api/lms/admin/overview', { credentials: 'include' }),
        fetch('/api/lms/payments/admin/overview', { credentials: 'include' }),
      ]);
      const ovJson = await ovRes.json().catch(() => ({}));
      if (!ovRes.ok) {
        setError(ovJson?.error || 'Administrator access required.');
        return;
      }
      setData(ovJson);
      if (payRes.ok) setPayData(await payRes.json());
      if (ovJson.courses?.[0]?.id) {
        setModCourseId((p) => p || ovJson.courses[0].id);
        setAssignCourseId((p) => p || ovJson.courses[0].id);
      }
    } catch {
      setError('Network error loading administrator portal.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingCourse(true);
    setError(null);
    try {
      const res = await fetch('/api/lms/admin/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          title: cTitle,
          category: cCategory,
          duration: cDuration,
          totalHours: cHours,
          level: cLevel,
          status: cStatus,
          description: cDesc,
          instructorName: cInstructor,
          mrpInr: Math.max(0, Number(cMrp || 0)),
          priceInr: Math.max(0, Number(cPrice || 0)),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || 'Could not create course.');
        return;
      }
      setData(json.overview);
      setCTitle('');
      setCDesc('');
      flash(`Course saved (₹${Math.max(0, Number(cPrice || 0)).toLocaleString('en-IN')}).`);
    } finally {
      setCreatingCourse(false);
    }
  };

  const handleCourseStatus = async (courseId: string, status: CourseStatus) => {
    const course = data?.courses.find((c) => c.id === courseId);
    if (!course) return;
    const res = await fetch('/api/lms/admin/courses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ ...course, status, priceInr: course.priceInr, mrpInr: course.mrpInr }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      setData(json.overview);
      flash(`Course status updated to ${status}.`);
    }
  };

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modCourseId || !modTitle.trim()) return;
    const res = await fetch(`/api/lms/admin/courses/${encodeURIComponent(modCourseId)}/modules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ title: modTitle.trim() }),
    });
    if (res.ok) {
      setModTitle('');
      flash('Module added.');
      loadAll();
    }
  };

  const handleRoleChange = async (userId: string, role: UserRole) => {
    const res = await fetch(`/api/lms/admin/users/${encodeURIComponent(userId)}/role`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ role }),
    });
    if (res.ok) {
      setData(await res.json());
      flash(`Role updated to ${role}.`);
    }
  };

  const handleToggleSuspend = async (userId: string, suspended: boolean) => {
    const res = await fetch('/api/lms/admin/enrollments/access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ userId, courseId: data?.courses[0]?.id, suspended }),
    });
    if (res.ok) {
      setData(await res.json());
      flash(suspended ? 'Enrollment access suspended.' : 'Enrollment access restored.');
    }
  };

  const handleAssignInstructor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignUserId || !assignCourseId) return;
    const res = await fetch('/api/lms/admin/instructors/assign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ instructorId: assignUserId, courseId: assignCourseId }),
    });
    if (res.ok) {
      setData(await res.json());
      flash('Instructor assigned to course.');
    }
  };

  const handleIssueCert = async (userId: string) => {
    const res = await fetch('/api/lms/admin/certificates/issue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ userId, courseId: data?.courses[0]?.id }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      setData(json.overview);
      flash(`Issued certificate ${json.certificate.certId}.`);
    } else {
      setError(json?.error || 'Could not issue certificate.');
    }
  };

  const handleRevokeCert = async (certId: string) => {
    const res = await fetch(`/api/lms/admin/certificates/${encodeURIComponent(certId)}/revoke`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ reason: 'Revoked via Administrator Portal' }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      setData(json.overview);
      flash(`Certificate ${certId} revoked.`);
    }
  };

  const handleTestPaymentOneRupee = async () => {
    setTestingPay(true);
    setError(null);
    try {
      const ordRes = await fetch('/api/lms/payments/test/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });
      const ord = await ordRes.json().catch(() => ({}));
      if (!ordRes.ok) {
        setError(ord?.error || 'Could not create Razorpay Test order.');
        setTestingPay(false);
        return;
      }

      const loaded = await loadRazorpaySdk();
      if (!loaded || !window.Razorpay) {
        setError('Could not load Razorpay Checkout SDK. Check internet connection.');
        setTestingPay(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: ord.keyId,
        amount: ord.amountPaise,
        currency: ord.currency,
        name: 'MaVionix India Private Limited',
        description: 'MaVionix Payment Gateway Test (₹1 Sandbox)',
        order_id: ord.orderId,
        theme: { color: '#6d28d9' },
        handler: async (resp: any) => {
          const vRes = await fetch('/api/lms/payments/test/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              orderId: ord.orderId,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            }),
          });
          const vJson = await vRes.json().catch(() => ({}));
          if (!vRes.ok) {
            setError(vJson?.error || 'Signature verification rejected.');
          } else {
            flash('₹1.00 Razorpay Test payment verified on server!');
          }
          setTestingPay(false);
          loadAll();
        },
        modal: {
          ondismiss: async () => {
            await fetch('/api/lms/payments/test/record-outcome', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({ orderId: ord.orderId, outcome: 'cancelled', reason: 'Checkout cancelled by admin.' }),
            });
            setTestingPay(false);
            loadAll();
          },
        },
      });
      rzp.on('payment.failed', async (fail: any) => {
        await fetch('/api/lms/payments/test/record-outcome', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            orderId: ord.orderId,
            outcome: 'failed',
            reason: fail?.error?.description || 'Test payment failed.',
          }),
        });
        setError(fail?.error?.description || 'Test payment failed.');
        setTestingPay(false);
        loadAll();
      });
      rzp.open();
    } catch {
      setError('Network error initializing test payment.');
      setTestingPay(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="p-12 text-center text-sm font-semibold text-slate-500">
        <Loader2 size={20} className="mx-auto mb-2 animate-spin text-purple-600" />
        Loading Administrator Portal...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-semibold text-rose-700 dark:border-rose-500/35 dark:bg-rose-950/40 dark:text-rose-200">
        {error}
      </div>
    );
  }

  if (!data) return null;

  const filteredStudents = data.students.filter((s) => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return true;
    return s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q);
  });

  const filteredLedger = (payData?.ledger || []).filter((r) => {
    if (payTypeFilter !== 'all' && r.transactionType !== payTypeFilter) return false;
    const q = payQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      r.transactionId.toLowerCase().includes(q) ||
      r.studentName.toLowerCase().includes(q) ||
      r.studentEmail.toLowerCase().includes(q) ||
      (r.orderId || '').toLowerCase().includes(q) ||
      (r.paymentId || '').toLowerCase().includes(q)
    );
  });

  const NAV_ITEMS: Array<{ id: AdminTab; label: string; Icon: React.ElementType }> = [
    { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
    ...(!hideCrmTab ? [{ id: 'crm' as AdminTab, label: 'CRM Leads', Icon: UserCheck }] : []),
    { id: 'v2_assessments', label: 'Quizzes, Exams & Proctoring', Icon: ShieldCheck },
    { id: 'courses', label: 'Courses', Icon: BookOpen },
    { id: 'students', label: 'Enrolled Students', Icon: Users },
    { id: 'payments', label: 'Payments & Gateway', Icon: CreditCard },
    { id: 'instructors', label: 'Instructors', Icon: GraduationCap },
    { id: 'assessments', label: 'Assignments & Exams', Icon: ShieldCheck },
    { id: 'certificates', label: 'Certificates', Icon: Award },
    { id: 'settings', label: 'Settings', Icon: Settings },
    { id: 'audit', label: 'Audit Logs', Icon: FileClock },
  ];

  return (
    <div className="space-y-5">
      {/* Admin Sub-Nav */}
      <div className="mvx-no-tilt flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] p-2 shadow-sm">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              style={active ? { background: '#582090', color: '#ffffff' } : undefined}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold cursor-pointer ${
                active
                  ? 'mvx-badge-white shadow-sm'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/80'
              }`}
            >
              <Icon size={13} />
              {label}
            </button>
          );
        })}
      </div>

      {toast && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-950/35 dark:text-emerald-200">
          <CheckCircle2 size={14} /> {toast}
        </div>
      )}
      {error && (
        <div role="alert" style={{ textShadow: 'none' }} className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-600 dark:border-rose-500/35 dark:bg-rose-950/35 dark:text-rose-400">
          <AlertCircle size={14} /> {error}
        </div>
      )}

      {/* ANALYTICS (10 KPIs — Live Revenue strictly separate from Sandbox Test!) */}
      {tab === 'analytics' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { label: 'Registered Students', value: data.kpis.totalStudents },
              { label: 'Active Learners', value: data.kpis.activeLearners },
              { label: 'Total Courses', value: data.kpis.totalCourses },
              { label: 'Published Courses', value: data.kpis.publishedCourses },
              { label: 'Total Enrollments', value: data.kpis.totalEnrollments },
              { label: 'Awaiting Review', value: data.kpis.assignmentsAwaitingReview },
              { label: 'Exams Completed', value: data.kpis.examsCompleted },
              { label: 'Certificates Issued', value: data.kpis.certificatesIssued },
              { label: 'Live Collections', value: `₹${data.kpis.liveCollectionsInr}` },
              { label: 'Sandbox Test Tx', value: data.kpis.sandboxTestPayments },
            ].map((k) => (
              <div
                key={k.label}
                className="mvx-no-tilt rounded-xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] p-4 shadow-sm"
              >
                <p className="text-2xl font-black text-slate-950 dark:text-white tabular-nums">{k.value}</p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-1">
                  {k.label}
                </p>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-sky-200 dark:border-sky-500/30 bg-sky-50/70 dark:bg-sky-950/30 px-4 py-3 text-xs font-medium text-sky-900 dark:text-sky-200">
            Course pricing mode is <strong>{data.config.coursePricingMode.toUpperCase()}</strong> (₹{data.config.defaultCoursePrice}). Sandbox ₹1 test transactions are tracked separately and never counted as live company revenue.
          </div>
        </div>
      )}

      {/* COURSES MANAGEMENT */}
      {tab === 'courses' && (
        <div className="space-y-5">
          <div className="overflow-x-auto rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] shadow-sm">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Enrolled</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {data.courses.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-950 dark:text-white">{c.title}</p>
                      <p className="text-[11px] text-slate-500">{c.duration} · {c.modulesCount} mod · {c.lessonsCount} lessons</p>
                    </td>
                    <td className="px-4 py-3">{c.category}</td>
                    <td className="px-4 py-3 font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                      {c.isFree ? 'FREE (₹0)' : (
                        <>
                          ₹{c.priceInr.toLocaleString('en-IN')}
                          {c.mrpInr > c.priceInr && (
                            <span className="ml-1.5 text-[11px] font-medium line-through text-slate-400">
                              ₹{c.mrpInr.toLocaleString('en-IN')}
                            </span>
                          )}
                        </>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums font-bold">{c.enrolledCount}</td>
                    <td className="px-4 py-3 uppercase text-[10px] font-black">{c.status}</td>
                    <td className="px-4 py-3 flex flex-wrap gap-1.5">
                      {(['published', 'unpublished', 'archived'] as CourseStatus[]).map((st) =>
                        c.status !== st ? (
                          <button
                            key={st}
                            type="button"
                            onClick={() => handleCourseStatus(c.id, st)}
                            className="rounded-lg border border-slate-200 dark:border-white/15 px-2.5 py-1 text-[10.5px] font-bold capitalize hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {st === 'published' ? 'Publish' : st === 'unpublished' ? 'Unpublish' : 'Archive'}
                          </button>
                        ) : null
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <form onSubmit={handleCreateCourse} className="mvx-no-tilt rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] p-5 space-y-3 shadow-sm">
              <h3 className="text-sm font-black text-slate-950 dark:text-white flex items-center gap-1.5">
                <Plus size={15} /> Create New Course
              </h3>
              <input value={cTitle} onChange={(e) => setCTitle(e.target.value)} placeholder="Course Title *" required className="h-9.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select value={cCategory} onChange={(e) => setCCategory(e.target.value)} className="h-9.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 text-xs">
                  {COURSE_CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                </select>
                <select value={cStatus} onChange={(e) => setCStatus(e.target.value as CourseStatus)} className="h-9.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 text-xs">
                  <option value="published">Published</option>
                  <option value="unpublished">Unpublished (Draft)</option>
                </select>
                <input value={cDuration} onChange={(e) => setCDuration(e.target.value)} placeholder="Duration (e.g. 6 Weeks)" className="h-9.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs" />
                <input value={cHours} onChange={(e) => setCHours(e.target.value)} placeholder="Hours (e.g. 48 hrs)" className="h-9.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs" />
                <input value={cLevel} onChange={(e) => setCLevel(e.target.value)} placeholder="Difficulty" className="h-9.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs" />
                <input value={cInstructor} onChange={(e) => setCInstructor(e.target.value)} placeholder="Instructor Name" className="h-9.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs" />
                <input type="number" min={0} value={cMrp} onChange={(e) => setCMrp(e.target.value)} placeholder="MRP (INR), e.g. 14999" className="h-9.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs tabular-nums" />
                <input type="number" min={0} value={cPrice} onChange={(e) => setCPrice(e.target.value)} placeholder="Discounted Price (INR), e.g. 9999" className="h-9.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs tabular-nums" />
              </div>
              <textarea value={cDesc} onChange={(e) => setCDesc(e.target.value)} rows={3} placeholder="Course Description *" required className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs" />
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">Default pricing: ₹14,999 MRP → ₹9,999 payable (33% off) via Razorpay.</p>
              <button disabled={creatingCourse} type="submit" style={{ background: '#582090', color: '#ffffff' }} className="mvx-badge-white rounded-xl px-4 py-2 text-xs font-black uppercase tracking-wider cursor-pointer">
                {creatingCourse ? 'Saving...' : 'Save Course'}
              </button>
            </form>

            <form onSubmit={handleAddModule} className="mvx-no-tilt rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] p-5 space-y-3 shadow-sm h-fit">
              <h3 className="text-sm font-black text-slate-950 dark:text-white">Add Module to Course</h3>
              <select value={modCourseId} onChange={(e) => setModCourseId(e.target.value)} className="h-9.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs">
                {data.courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
              <input value={modTitle} onChange={(e) => setModTitle(e.target.value)} placeholder="Module Title *" required className="h-9.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs" />
              <button type="submit" className="rounded-xl border border-purple-300 bg-purple-50 dark:border-[#582090]/35 dark:bg-purple-500/15 px-4 py-2 text-xs font-bold text-[#582090] dark:text-[#d8b4fe] cursor-pointer">
                Add Module
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ENROLLED STUDENTS & USER ROLES (Admin Only!) */}
      {tab === 'students' && (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={studentQuery} onChange={(e) => setStudentQuery(e.target.value)} placeholder="Search by name or email..." className="h-9.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 text-xs" />
          </div>
          <div className="overflow-x-auto rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] shadow-sm">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Enrollment</th>
                  <th className="px-4 py-3">Progress</th>
                  <th className="px-4 py-3">Mid / Final</th>
                  <th className="px-4 py-3">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {filteredStudents.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-950 dark:text-white">{s.name}</p>
                      <p className="text-[11px] text-slate-500">{s.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={s.role}
                        onChange={(e) => handleRoleChange(s.id, e.target.value as UserRole)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-[11px] font-bold"
                      >
                        <option value="student">student</option>
                        <option value="instructor">instructor</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      {s.enrolled ? (
                        <div>
                          <span className="rounded-full bg-emerald-100 dark:bg-emerald-500/20 px-2 py-0.5 text-[10px] font-black uppercase text-emerald-800 dark:text-emerald-300">
                            {s.enrollmentType || 'Enrolled'}
                          </span>
                          <p className="text-[10.5px] text-slate-500 mt-0.5 tabular-nums">{s.enrollmentRef || ''}</p>
                        </div>
                      ) : s.suspended ? (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-black uppercase text-rose-700">Suspended</span>
                      ) : (
                        <span className="text-slate-400">Not Enrolled</span>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{s.completedLessons} lessons · {s.overallWeighted}%</td>
                    <td className="px-4 py-3 tabular-nums">{s.midtermBestPct ?? '—'}% / {s.finalBestPct ?? '—'}%</td>
                    <td className="px-4 py-3">
                      {(s.enrolled || s.suspended) && (
                        <button
                          type="button"
                          onClick={() => handleToggleSuspend(s.id, !s.suspended)}
                          className="rounded-lg border border-slate-300 dark:border-white/15 px-2.5 py-1 text-[10.5px] font-bold cursor-pointer"
                        >
                          {s.suspended ? 'Restore' : 'Suspend'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PAYMENTS PORTAL & RAZORPAY ₹1 GATEWAY TESTING */}
      {tab === 'payments' && payData && (
        <div className="space-y-5">
          {/* 6 Payment Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
            {[
              { label: 'Total Transactions', value: payData.summary.totalTransactions },
              { label: 'Successful Test Tx', value: payData.summary.successfulTestTransactions },
              { label: 'Failed Tx', value: payData.summary.failedTransactions },
              { label: 'Cancelled Tx', value: payData.summary.cancelledTransactions },
              { label: 'Free Enrollments', value: payData.summary.freeEnrollments },
              { label: 'Live Collections', value: `₹${payData.summary.totalLiveCollectionsInr}` },
            ].map((k) => (
              <div key={k.label} className="mvx-no-tilt rounded-xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] p-3.5 shadow-sm">
                <p className="text-xl font-black tabular-nums text-slate-950 dark:text-white">{k.value}</p>
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 mt-0.5">{k.label}</p>
              </div>
            ))}
          </div>

          {/* Dedicated Razorpay ₹1.00 Sandbox Testing Box */}
          <div className="mvx-no-tilt rounded-2xl border border-amber-300/80 dark:border-amber-500/35 bg-amber-50/70 dark:bg-amber-950/25 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-900 dark:text-amber-200">
                <FlaskConical size={15} />
                Razorpay Gateway Testing — Test Mode Only
              </div>
              <p className="text-sm font-black text-slate-950 dark:text-white">
                MaVionix Payment Gateway Test · ₹1.00 (100 paise) · INR
              </p>
              <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                This is a sandbox payment transaction for testing MaVionix&apos;s payment integration. Razorpay Test Mode does not deduct real money, never counts as company revenue, and never grants course access.
              </p>
              <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Keys configured: <strong>{payData.config.razorpayConfigured ? 'Yes' : 'No (add RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in .env)'}</strong> · Webhook secret: <strong>{payData.config.webhookConfigured ? 'Yes' : 'No'}</strong> · Live payments: <strong>{payData.config.livePaymentsEnabled ? 'Enabled' : 'Disabled (Locked)'}</strong>
              </p>
            </div>
            <button
              type="button"
              disabled={testingPay}
              onClick={handleTestPaymentOneRupee}
              style={{ background: '#582090', color: '#ffffff' }}
              className="mvx-badge-white shrink-0 inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-xs font-black uppercase tracking-wider shadow-md disabled:opacity-60 cursor-pointer"
            >
              {testingPay ? <Loader2 size={14} className="animate-spin" /> : <FlaskConical size={14} />}
              Test Payment – ₹1
            </button>
          </div>

          {/* Search, Filter & CSV Export */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <input value={payQuery} onChange={(e) => setPayQuery(e.target.value)} placeholder="Search txn, student, order..." className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs w-56" />
              <select value={payTypeFilter} onChange={(e) => setPayTypeFilter(e.target.value as any)} className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs">
                <option value="all">All Types</option>
                <option value="free_enrollment">Free Enrollments</option>
                <option value="test_payment">Test Payments (₹1)</option>
                <option value="legacy_payment">Prior Records</option>
              </select>
            </div>
            <a
              href="/api/lms/payments/admin/export"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-950/35 dark:text-emerald-200"
            >
              <Download size={13} /> Export Ledger CSV
            </a>
          </div>

          {/* Full Ledger Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] shadow-sm">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Transaction ID</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Course / Product</th>
                  <th className="px-4 py-3">Order / Payment ID</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {filteredLedger.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-bold tabular-nums">{r.transactionId}</td>
                    <td className="px-4 py-3">
                      <p className="font-bold">{r.studentName}</p>
                      <p className="text-[10.5px] text-slate-500">{r.studentEmail}</p>
                    </td>
                    <td className="px-4 py-3">{r.transactionType.replace('_', ' ')}</td>
                    <td className="px-4 py-3">{r.itemTitle}</td>
                    <td className="px-4 py-3 font-mono text-[10.5px] text-slate-500">{r.paymentId || r.orderId || '—'}</td>
                    <td className="px-4 py-3 font-black tabular-nums">₹{r.amountInr}</td>
                    <td className="px-4 py-3 uppercase text-[10px] font-black">{r.mode}</td>
                    <td className="px-4 py-3 uppercase text-[10px] font-black">{r.status}</td>
                    <td className="px-4 py-3 tabular-nums text-slate-500">{new Date(r.createdAt).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* INSTRUCTORS */}
      {tab === 'instructors' && (
        <div className="space-y-5">
          <form onSubmit={handleAssignInstructor} className="mvx-no-tilt rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] p-5 flex flex-wrap items-end gap-3 shadow-sm">
            <label className="space-y-1 text-xs flex-1 min-w-[200px]">
              <span className="font-bold uppercase text-[10px] text-slate-500">Select User (Instructor/Admin)</span>
              <select value={assignUserId} onChange={(e) => setAssignUserId(e.target.value)} required className="h-9.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3">
                <option value="">Choose...</option>
                {data.instructors.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.email} · {i.role})</option>)}
              </select>
            </label>
            <label className="space-y-1 text-xs flex-1 min-w-[200px]">
              <span className="font-bold uppercase text-[10px] text-slate-500">Assign Course</span>
              <select value={assignCourseId} onChange={(e) => setAssignCourseId(e.target.value)} required className="h-9.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3">
                {data.courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </label>
            <button type="submit" style={{ background: '#582090', color: '#ffffff' }} className="mvx-badge-white h-9.5 rounded-xl px-4 text-xs font-black uppercase tracking-wider cursor-pointer">
              Assign Course
            </button>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <tr><th className="px-4 py-3">Instructor</th><th className="px-4 py-3">Course</th><th className="px-4 py-3">Assigned</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {data.instructorAssignments.map((ia) => (
                  <tr key={ia.id}>
                    <td className="px-4 py-3"><strong>{ia.instructorName}</strong><p className="text-[11px] text-slate-500">{ia.instructorEmail}</p></td>
                    <td className="px-4 py-3">{ia.courseTitle}</td>
                    <td className="px-4 py-3 tabular-nums text-slate-500">{new Date(ia.assignedAt).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
                {data.instructorAssignments.length === 0 && (
                  <tr><td colSpan={3} className="px-4 py-8 text-center text-slate-500">No instructor course assignments yet. Promote a user in Enrolled Students tab first.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CRM LEADS (Frappe CRM compatible + SQLite pipeline) */}
      {tab === 'crm' && <CrmPanel />}

      {/* V2 ASSESSMENTS (12x25 Quizzes, 3x180m Major Exams, Proctoring & 6 Projects) */}
      {tab === 'v2_assessments' && <AssessmentAdminPanel />}

      {/* ASSIGNMENTS & EXAMS (reuses InstructorPanel!) */}
      {tab === 'assessments' && <InstructorPanel />}

      {/* CERTIFICATES */}
      {tab === 'certificates' && (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] shadow-sm">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <tr><th className="px-4 py-3">Certificate ID</th><th className="px-4 py-3">Student</th><th className="px-4 py-3">Course</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {data.certificates.map((cert) => (
                  <tr key={cert.id}>
                    <td className="px-4 py-3 font-bold tabular-nums">{cert.certId}</td>
                    <td className="px-4 py-3">{cert.studentName}</td>
                    <td className="px-4 py-3">{cert.courseTitle}</td>
                    <td className="px-4 py-3 uppercase text-[10px] font-black">{cert.status}</td>
                    <td className="px-4 py-3 flex items-center gap-2">
                      <button type="button" onClick={() => onViewChange('verify-certificate', cert.certId)} className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[10.5px] font-bold cursor-pointer">
                        <ExternalLink size={11} /> Verify
                      </button>
                      {cert.status === 'valid' ? (
                        <button type="button" onClick={() => handleRevokeCert(cert.certId)} className="rounded-lg border border-rose-300 px-2.5 py-1 text-[10.5px] font-bold text-rose-700 cursor-pointer">
                          Revoke
                        </button>
                      ) : (
                        <button type="button" onClick={() => handleIssueCert(cert.userId)} className="rounded-lg border border-emerald-300 px-2.5 py-1 text-[10.5px] font-bold text-emerald-700 cursor-pointer">
                          Re-issue
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {data.certificates.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No certificates issued yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SETTINGS */}
      {tab === 'settings' && (
        <div className="mvx-no-tilt rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] p-5 space-y-3 shadow-sm max-w-2xl text-xs">
          <h3 className="text-sm font-black text-slate-950 dark:text-white">Deployment-Locked Server Configuration</h3>
          {[
            ['COURSE_PRICING_MODE', data.config.coursePricingMode],
            ['DEFAULT_COURSE_PRICE', String(data.config.defaultCoursePrice)],
            ['CURRENCY', data.config.currency],
            ['PAYMENT_MODE', data.config.paymentMode],
            ['PAYMENT_TEST_AMOUNT', `${data.config.paymentTestAmountPaise} paise (₹${data.config.paymentTestAmountPaise / 100})`],
            ['LIVE_PAYMENTS_ENABLED', String(data.config.livePaymentsEnabled)],
            ['RAZORPAY_TEST_KEYS_SET', String(data.config.razorpayConfigured)],
            ['RAZORPAY_WEBHOOK_SECRET_SET', String(data.config.webhookConfigured)],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-slate-100 dark:border-white/10 pb-2">
              <code className="font-bold text-[#582090] dark:text-[#d8b4fe]">{k}</code>
              <span className="font-bold text-slate-900 dark:text-white">{v}</span>
            </div>
          ))}
        </div>
      )}

      {/* AUDIT LOGS */}
      {tab === 'audit' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] shadow-sm">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-[10px] font-black uppercase tracking-wider text-slate-500">
              <tr><th className="px-4 py-3">Time</th><th className="px-4 py-3">Actor</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Target</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {data.auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 tabular-nums text-slate-500">{new Date(log.createdAt).toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3"><strong>{log.actorEmail}</strong> <span className="text-[10px] uppercase text-slate-400">({log.actorRole})</span></td>
                  <td className="px-4 py-3 font-mono text-[11px]">{log.action}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{log.targetType} {log.targetId ? `· ${log.targetId}` : ''}</td>
                </tr>
              ))}
              {data.auditLogs.length === 0 && (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">No audit entries recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

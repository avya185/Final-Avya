import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';

const BEFORE_ITEMS = [
  { title: 'Slow Template Website', desc: '5–7s load times, weak mobile layout, visitors bounce before reading your offer.' },
  { title: 'Missed After-Hours Inquiries', desc: '60% of leads message outside office hours and leave when no one replies.' },
  { title: 'Manual Spreadsheet Triage', desc: 'Hours lost copying WhatsApp messages, emails, and CRM updates every week.' },
  { title: 'Fragmented Vendor Stress', desc: 'Multiple freelancers pointing fingers with no unified web + AI ownership.' },
];

const AFTER_ITEMS = [
  { title: 'Sub-2s Custom Web Architecture', desc: 'Crisp responsive UI/UX, clean SEO schema, engineered to convert visitors on mobile.' },
  { title: '24/7 Grounded AI Assistant', desc: 'Instant, accurate answers on Web & WhatsApp trained strictly on your business data.' },
  { title: 'Self-Running AI Workflows', desc: 'Auto-scored leads routed directly to your CRM, Sheets & team alerts in seconds.' },
  { title: 'One Focused Partner', desc: 'Dedicated AI Solutions & Website Development under one roof with 30-day warranty.' },
];

export default function BeforeAfterCompare() {
  const [view, setView] = useState<'before' | 'after'>('after');

  return (
    <section className="py-7 sm:py-8 relative" aria-labelledby="compare-heading">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div className="space-y-2.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.22em] text-[#582090] dark:text-[#d8b4fe]">
              <Sparkles size={13} />
              The Contrast Shift
            </span>
            <h2 id="compare-heading" className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-slate-900 dark:text-white">
              Before vs. After <span className="text-gradient-royal">MaVionix India Private Limited</span>
            </h2>
          </div>

          <div className="inline-flex flex-wrap sm:flex-nowrap rounded-2xl sm:rounded-full border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950 p-1 shadow-sm self-start gap-1 max-w-full">
            <button
              type="button"
              onClick={() => setView('before')}
              className={`px-3.5 py-2 rounded-xl sm:rounded-full text-[11px] sm:text-xs font-black uppercase tracking-wider transition cursor-pointer leading-tight ${
                view === 'before'
                  ? 'bg-rose-500 text-white shadow'
                  : 'text-slate-600 dark:text-slate-300 hover:text-rose-500'
              }`}
            >
              Without MaVionix India Private Limited
            </button>
            <button
              type="button"
              onClick={() => setView('after')}
              className={`px-3.5 py-2 rounded-xl sm:rounded-full text-[11px] sm:text-xs font-black uppercase tracking-wider transition cursor-pointer leading-tight ${
                view === 'after'
                  ? 'bg-slate-950 dark:bg-[#6d28d9] text-white shadow'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#401070]'
              }`}
            >
              With MaVionix India Private Limited
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {(view === 'before' ? BEFORE_ITEMS : AFTER_ITEMS).map((item) => (
              <div
                key={item.title}
                className={`mvx-tilt rounded-2xl border p-5 transition ${
                  view === 'before'
                    ? 'border-rose-200/80 dark:border-rose-500/25 bg-rose-50/70 dark:bg-rose-950/30'
                    : 'border-emerald-200/80 dark:border-emerald-500/25 bg-white dark:bg-[#181028]'
                }`}
              >
                <div className="mb-3">
                  {view === 'before' ? (
                    <AlertTriangle size={20} className="text-rose-500" />
                  ) : (
                    <CheckCircle2 size={20} className="text-emerald-500" />
                  )}
                </div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white leading-snug">{item.title}</h3>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

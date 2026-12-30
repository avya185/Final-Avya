import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Star, Quote, CheckCircle2, TrendingUp } from 'lucide-react';
import { CLIENT_TESTIMONIALS } from '../../data/portfolio';
import SectionHeader from '../ui/SectionHeader';
import StarRating from '../ui/StarRating';
import { cardFadeUp, cardViewport, useCardTransition } from '../../utils/animations';

const FILTERS = ['All', 'AI Solutions', 'Website Development'];

const averageRating = (
  CLIENT_TESTIMONIALS.reduce((sum, item) => sum + item.rating, 0) / CLIENT_TESTIMONIALS.length
).toFixed(1);

const ClientTestimonials = () => {
  const cardTransition = useCardTransition();
  const [filter, setFilter] = useState('All');

  const visibleTestimonials = useMemo(() => {
    if (filter === 'All') return CLIENT_TESTIMONIALS;
    return CLIENT_TESTIMONIALS.filter((item) => item.serviceTag === filter);
  }, [filter]);

  return (
    <section
      className="py-8 sm:py-9 bg-slate-100 dark:bg-[#0a0814]"
      aria-labelledby="testimonials-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          id="testimonials-heading"
          badge="Client Voices"
          title="What Our Clients Say"
          subtitle="Verified feedback from founders and engineering leaders who partnered with MaVionix India Private Limited across AI Solutions and Website Development."
        />

        {/* Trust summary + filter controls */}
        <div className="mb-8 flex flex-col items-center gap-4">
          <div className="inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-full border border-purple-200/70 bg-white/90 px-4 py-2 text-xs font-bold text-slate-700 shadow-sm dark:border-purple-500/25 dark:bg-[#110e1f] dark:text-slate-200">
            <span className="inline-flex items-center gap-1 text-amber-500">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <strong className="text-slate-900 dark:text-white tabular-nums">{averageRating} / 5.0</strong>
            </span>
            <span className="h-3 w-px bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
            <span>{CLIENT_TESTIMONIALS.length} Verified Reviews</span>
            <span className="hidden h-3 w-px bg-slate-200 dark:bg-slate-700 sm:inline-block" aria-hidden="true" />
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              98% Satisfaction
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2" role="tablist" aria-label="Filter testimonials">
            {FILTERS.map((label) => {
              const active = filter === label;
              return (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(label)}
                  className={`rounded-full px-4 py-1.5 text-xs font-black uppercase tracking-wider transition cursor-pointer ${
                    active
                      ? 'bg-slate-950 text-white shadow-md dark:bg-[#6d28d9]'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-purple-400 hover:text-purple-700 dark:border-white/10 dark:bg-[#110e1f] dark:text-slate-300 dark:hover:border-purple-400/50'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={filter}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
          >
            {visibleTestimonials.map((item, index) => (
              <motion.blockquote
                key={item.id}
                initial="hidden"
                whileInView="visible"
                viewport={cardViewport}
                variants={cardFadeUp}
                transition={cardTransition(index, 0.45, 0.05)}
                className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm dark:border-white/10 dark:bg-[#120f1e]"
              >
                <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-purple-600 via-indigo-500 to-cyan-400" aria-hidden="true" />
                <Quote className="absolute top-4 right-4 h-7 w-7 text-purple-500/15 dark:text-purple-300/15" aria-hidden="true" />

                <div>
                  <div className="mb-3 flex flex-wrap items-center gap-2 pr-8">
                    <span className="inline-flex items-center gap-1 rounded-full border border-purple-200/80 bg-purple-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-purple-700 dark:border-purple-500/30 dark:bg-purple-950/40 dark:text-purple-200">
                      {item.serviceTag || 'AI & Web'}
                    </span>
                    {item.impactMetric && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <TrendingUp className="h-3 w-3" />
                        {item.impactMetric}
                      </span>
                    )}
                  </div>

                  <div className="mb-3 flex items-center">
                    <StarRating value={item.rating} size={15} showValue valueClassName="ml-1.5 text-xs font-black tabular-nums text-slate-800 dark:text-slate-100" />
                  </div>

                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4 dark:border-white/10">
                  <img
                    src={item.avatar}
                    alt={`${item.name}, ${item.role} at ${item.company}`}
                    className="h-12 w-12 shrink-0 rounded-full object-cover object-top ring-2 ring-purple-300/60 dark:ring-purple-500/40"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <cite className="truncate not-italic text-sm font-black text-slate-900 dark:text-white">{item.name}</cite>
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" title="Verified client" aria-hidden="true" />
                    </div>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {item.role}, <span className="font-bold text-purple-700 dark:text-purple-300">{item.company}</span>
                    </p>
                  </div>
                </div>
              </motion.blockquote>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};

export default ClientTestimonials;

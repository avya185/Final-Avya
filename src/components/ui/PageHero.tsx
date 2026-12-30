import React from 'react';
import { motion } from 'motion/react';


interface HeroStat {
  value: string;
  label: string;
}

interface PageHeroProps {
  badge: React.ReactNode;
  title: React.ReactNode;
  description: React.ReactNode;
  actions?: React.ReactNode;
  stats?: HeroStat[];
  children?: React.ReactNode;
  badgeClassName?: string;
  titleClassName?: string;
  descriptionClassName?: string;
  className?: string;
  svg?: React.ReactNode;
}

export default function PageHero({
  badge,
  title,
  description,
  actions,
  stats,
  children,
  badgeClassName = '',
  titleClassName = '',
  descriptionClassName = '',
  className = '',
  svg
}: PageHeroProps) {
  return (
    <section
      className={`mvx-page-hero relative left-1/2 right-1/2 -mx-[50vw] w-screen mt-0 overflow-hidden border-b border-purple-200/70 bg-white/80 dark:border-white/10 dark:bg-[#06070d] ${className}`.trim()}
      aria-label="Page hero"
    >
      {/* Subtle architectural background & hairline top accent */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="absolute inset-x-0 top-0 h-[2px] bg-[#582090]/30 dark:bg-[#c878f8]/35" />
        <div className="absolute inset-0" />
        <div
          className="absolute inset-0 opacity-[0.055] dark:opacity-[0.08]"
          style={{
            backgroundColor: '#582090',
            backgroundSize: '56px 56px',
            maskImage: 'none',
            WebkitMaskImage: 'none',
          }}
        />
      </div>

      <div className="relative z-10 mx-auto flex max-w-5xl flex-col items-center px-4 pt-24 pb-10 text-center sm:px-6 sm:pt-26 sm:pb-12 lg:px-8 lg:pt-28 lg:pb-12">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className={`inline-flex items-center gap-2 rounded-full border border-purple-200/80 bg-white/90 px-3.5 py-1.5 text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-[#582090] shadow-xs dark:border-purple-400/30 dark:bg-purple-500/10 dark:text-[#d8b4fe] ${badgeClassName}`.trim()}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#582090] dark:bg-[#c878f8] shrink-0" aria-hidden="true" />
          {svg}
          {badge}
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05, ease: 'easeOut' }}
          className={`mx-auto mt-4 max-w-4xl text-[clamp(1.85rem,4.1vw,3.15rem)] font-extrabold leading-[1.08] tracking-[-0.028em] text-slate-950 dark:text-white ${titleClassName}`.trim()}
        >
          {title}
        </motion.h1>

        <div className="mt-4 h-[3px] w-14 rounded-full bg-[#582090]" aria-hidden="true" />

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: 'easeOut' }}
          className={`mx-auto mt-4 max-w-2xl text-[14px] leading-[1.7] text-slate-600 dark:text-slate-300 sm:text-[15.5px] ${descriptionClassName}`.trim()}
        >
          {description}
        </motion.p>

        {actions ? (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.14, ease: 'easeOut' }}
            className="mt-6 flex w-full flex-row flex-wrap items-center justify-center gap-2.5 sm:gap-3"
          >
            {actions}
          </motion.div>
        ) : null}

        {stats && stats.length > 0 ? (
          <motion.dl
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.18, ease: 'easeOut' }}
            className="mt-7 grid w-full max-w-2xl grid-cols-3 divide-x divide-purple-200/75 dark:divide-white/10 rounded-xl border border-purple-200/75 bg-white/90 py-3.5 shadow-xs dark:border-white/10 dark:bg-slate-950/75"
          >
            {stats.map((stat) => (
              <div key={stat.label} className="px-2.5 sm:px-5 text-center">
                <dd className="text-lg font-extrabold tracking-tight tabular-nums text-slate-950 dark:text-white sm:text-2xl">
                  {stat.value}
                </dd>
                <dt className="mt-0.5 text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-[0.08em] sm:tracking-[0.14em] text-slate-500 dark:text-slate-400 break-words leading-tight">
                  {stat.label}
                </dt>
              </div>
            ))}
          </motion.dl>
        ) : null}

        {children ? (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
            className="mt-6 w-full"
          >
            {children}
          </motion.div>
        ) : null}
      </div>
    </section>
  );
}

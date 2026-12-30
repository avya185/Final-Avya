import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  GraduationCap,
  ShieldCheck,
} from 'lucide-react';

interface GetStartedPageProps {
  onViewChange: (view: string, slug?: string) => void;
}

export default function GetStartedPage({ onViewChange }: GetStartedPageProps) {
  return (
    <section
      className="relative min-h-[calc(100dvh-60px)] px-4 pt-24 pb-16 sm:px-6 lg:px-8 flex items-center"
      aria-label="Get Started with MaVionix India Private Limited"
    >
      <div className="mx-auto w-full max-w-4xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onViewChange('home')}
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-slate-600 transition-colors hover:text-[#582090] dark:text-slate-300 dark:hover:text-[#e9d5ff] cursor-pointer"
          >
            <ArrowLeft size={14} />
            Back to Home
          </button>

          <button
            type="button"
            onClick={() => onViewChange('admin-login')}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-[11px] font-black uppercase tracking-wider text-slate-900 shadow-xs transition-colors hover:border-[#582090] hover:bg-purple-50 hover:text-[#582090] dark:border-white/20 dark:bg-[#0b1020] dark:text-slate-100 dark:hover:border-[#c878f8] dark:hover:bg-purple-500/15 dark:hover:text-[#e9d5ff] cursor-pointer"
          >
            <ShieldCheck size={13} className="text-[#582090] dark:text-[#d8b4fe]" />
            Admin Portal
            <ArrowRight size={12} />
          </button>
        </div>

        <div className="mb-8 max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#582090] dark:text-[#d8b4fe]">
            MaVionix India Private Limited
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight text-slate-950 dark:text-white leading-tight">
            Where would you like to get started?
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Select a platform below to continue. Choose <strong>MaVionix Academy</strong> to access
            student Login / Sign Up and your learning dashboard.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Primary Option: MaVionix Academy */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="mvx-no-tilt group flex flex-col justify-between rounded-2xl border-2 border-[#582090]/70 bg-white p-6 shadow-sm transition-all duration-200 hover:border-[#582090] hover:shadow-lg dark:border-purple-400/55 dark:bg-[#0b1020] dark:hover:border-[#c878f8] cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label="Select MaVionix Academy to open Login and Sign Up"
            onClick={() => onViewChange('login')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onViewChange('login');
              }
            }}
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-100 text-[#582090] dark:bg-purple-500/20 dark:text-[#d8b4fe]">
                  <GraduationCap size={22} />
                </div>
                <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#582090] ring-1 ring-purple-200 dark:bg-purple-500/15 dark:text-[#d8b4fe] dark:ring-purple-400/30">
                  LMS Portal
                </span>
              </div>

              <h2 className="mt-4 text-xl font-black tracking-tight text-slate-950 dark:text-white">
                MaVionix Academy
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Structured 12-week AI-Powered Application Development programme with inline study
                guides, weekly practice uploads, exams, and verified certification.
              </p>

              <ul className="mt-4 space-y-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={14} className="shrink-0 text-purple-600 dark:text-[#d8b4fe]" />
                  12-week guided curriculum &amp; 63 lessons
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={14} className="shrink-0 text-purple-600 dark:text-[#d8b4fe]" />
                  Weekly assignments, quizzes &amp; capstone review
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={14} className="shrink-0 text-purple-600 dark:text-[#d8b4fe]" />
                  Sign in with Email/OTP or Google
                </li>
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-white/10">
              <span
                style={{ background: '#582090', color: '#ffffff' }}
                className="mvx-badge-white inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold tracking-wide transition-transform duration-200 group-hover:translate-x-0.5"
              >
                Login / Sign Up
                <ArrowRight size={14} />
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onViewChange('courses');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#582090] dark:text-slate-300 dark:hover:text-[#e9d5ff] cursor-pointer"
              >
                <BookOpen size={13} />
                View Courses
              </button>
            </div>
          </motion.div>

          {/* Secondary Option: AI Solutions & Website Development */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="mvx-no-tilt group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:border-slate-300 hover:shadow-md dark:border-white/10 dark:bg-[#0b1020] dark:hover:border-white/25 cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label="Select Business Services to contact MaVionix India Private Limited"
            onClick={() => onViewChange('contact')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onViewChange('contact');
              }
            }}
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200">
                  <Briefcase size={21} />
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-slate-700 dark:bg-white/10 dark:text-slate-200">
                  Services
                </span>
              </div>

              <h2 className="mt-4 text-xl font-black tracking-tight text-slate-950 dark:text-white">
                AI Solutions &amp; Website Development
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Engage our engineering team to design and build custom AI chatbots, workflow
                automations, or conversion-ready websites for your business.
              </p>

              <ul className="mt-4 space-y-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={14} className="shrink-0 text-slate-500 dark:text-slate-400" />
                  Custom AI assistants &amp; RAG automation
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={14} className="shrink-0 text-slate-500 dark:text-slate-400" />
                  Fast, responsive full-stack web builds
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={14} className="shrink-0 text-slate-500 dark:text-slate-400" />
                  Technical scope response within 24 hours
                </li>
              </ul>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/10">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-900 transition-colors group-hover:border-[#582090] group-hover:text-[#582090] dark:border-white/20 dark:bg-slate-900 dark:text-white dark:group-hover:border-cyan-400/50 dark:group-hover:text-cyan-200">
                Start a Project
                <ArrowRight size={14} />
              </span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

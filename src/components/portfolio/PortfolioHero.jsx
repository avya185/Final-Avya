import { ArrowRight, Layers } from 'lucide-react';
import GradientButton from '../ui/GradientButton';
import PageHero from '../ui/PageHero';

/**
 * PortfolioHero -Primary hero with blueprint headline and CTAs (Section 2).
 */
const PortfolioHero = ({ onViewProjects, onExploreServices }) => (
  <PageHero
    badge={
      <>
        <Layers className="h-3.5 w-3.5" aria-hidden="true" />
        MaVionix India Private Limited
      </>
    }
    title={
      <>
        Our Work <span className="text-gradient-royal">Speaks</span> for <span className="text-slate-950 dark:text-white">Itself</span> and{' '}
        <span className="text-gradient-lead">Growth</span>
      </>
    }
    description="Explore MaVionix India Private Limited&apos;s portfolio of AI Solutions and Website Development — high-performance websites, e-commerce platforms, web UI/UX systems, AI chatbots, and intelligent automation built with precision for businesses that demand results."
    actions={
      <>
        <div className="mt-5 flex flex-row flex-nowrap sm:flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-3">
          
        <button
          className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-slate-950 px-3.5 py-2.5 sm:px-5 sm:py-3 text-[11px] sm:text-xs font-black uppercase tracking-wide sm:tracking-wider text-white transition hover:-translate-y-0.5 hover:shadow-lg dark:bg-[#6d28d9] dark:text-white cursor-pointer"
          onClick={onViewProjects}
        >
          View Projects
          <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
        </button>

        {onExploreServices && (
          <button
            className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-purple-200 bg-white px-3.5 py-2.5 sm:px-5 sm:py-3 text-[11px] sm:text-xs font-black uppercase tracking-wide sm:tracking-wider text-purple-700 shadow-sm transition hover:-translate-y-0.5 hover:border-purple-400 hover:shadow-lg dark:border-purple-400/35 dark:bg-slate-950/90 dark:text-purple-200 cursor-pointer"
            onClick={onExploreServices}
          >
            Explore Services
          </button>
         
        )}
         </div>
      </>
    }
    stats={[
      { value: '50+', label: 'Websites Delivered' },
      { value: '8+', label: 'Industries Served' },
      { value: '21 days', label: 'Avg. Launch Time' },
    ]}
    className="border-b-0 pb-0"
  />
);

export default PortfolioHero;

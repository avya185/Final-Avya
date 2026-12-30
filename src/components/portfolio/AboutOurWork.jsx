import { CheckCircle2 } from 'lucide-react';
import SectionHeader from '../ui/SectionHeader';

const HIGHLIGHTS = [
  'Real-world websites, web applications, e-commerce platforms, and AI Solutions across corporate, e-commerce, and startup sectors',
  'Focused expertise across two core services: AI Solutions and Website Development',
  'Visual proof of web UI/UX architecture, responsiveness, and modern engineering usage',
  'Documented case studies with problem statements, solutions, and measurable outcomes',
  'Portfolio filter system organized by AI Solutions and Website Development',
];

/**
 * AboutOurWork -Purpose and value of the MaVionix portfolio (Section 1 blueprint).
 */
const AboutOurWork = () => {
  return (
  <section className="py-11 bg-white dark:bg-[#07070f]" aria-labelledby="about-work-heading">
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
      <div className="space-y-5">
        <SectionHeader
          id="about-work-heading"
          badge="About Our Work"
          title="Proof-of-Work That Builds Client Trust"
          subtitle="The MaVionix India Private Limited Portfolio is a curated showcase of completed and ongoing projects across AI Solutions and Website Development — translating engineering and interface craft into measurable client trust."
          align="left"
          className="mb-0"
        />

        <div>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
            MaVionix India Private Limited helps small and mid-size businesses, startup founders, e-commerce entrepreneurs,
            corporate clients, and enterprise teams evaluate technical depth and delivery quality before
            they commit. Every project reinforces the MaVionix India Private Limited brand identity: modern, results-driven,
            and technically superior.
          </p>
          <ul className="space-y-3" role="list">
            {HIGHLIGHTS.map((item) => (
              <li
                key={item}
                className="reveal flex gap-3 text-sm leading-6 text-slate-700 dark:text-slate-300"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-purple-600 dark:text-purple-400" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  </section>
  );
};

export default AboutOurWork;

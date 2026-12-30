import { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Calculator, Clock, TrendingUp, Zap, DollarSign } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';

interface ROICalculatorProps {
  onApplyPlan: (data: { mainService: string; subService: string; preferredDate: string; budget: string; notes?: string }) => void;
}

type FocusMode = 'ai' | 'web' | 'both';

export default function ROICalculator({ onApplyPlan }: ROICalculatorProps) {
  const { selectedCurrency, convertAmount, formatAmount } = useCurrency();
  const [focus, setFocus] = useState<FocusMode>('both');
  const [manualHoursPerWeek, setManualHoursPerWeek] = useState(25);
  const [hourlyRateINR, setHourlyRateINR] = useState(450);
  const [monthlyVisitors, setMonthlyVisitors] = useState(1800);

  const metrics = useMemo(() => {
    const automationRate = focus === 'ai' ? 0.62 : focus === 'web' ? 0.25 : 0.72;
    const conversionLift = focus === 'ai' ? 0.24 : focus === 'web' ? 0.35 : 0.48;

    const hoursSavedMonth = Math.round(manualHoursPerWeek * 4.33 * automationRate);
    const monthlySavingsINR = hoursSavedMonth * hourlyRateINR;
    const annualSavingsINR = monthlySavingsINR * 12;

    const baseLeads = Math.max(8, Math.round(monthlyVisitors * 0.022));
    const extraLeadsMonth = Math.round(baseLeads * conversionLift);

    const estInvestmentINR = focus === 'ai' ? 19999 : focus === 'web' ? 14999 : 29999;
    const paybackWeeks = Math.max(2, Math.min(24, Math.ceil((estInvestmentINR / Math.max(monthlySavingsINR, 5000)) * 4.33)));

    return {
      automationPct: Math.round(automationRate * 100),
      conversionPct: Math.round(conversionLift * 100),
      hoursSavedMonth,
      monthlySavingsINR,
      annualSavingsINR,
      extraLeadsMonth,
      estInvestmentINR,
      paybackWeeks,
    };
  }, [focus, manualHoursPerWeek, hourlyRateINR, monthlyVisitors]);

  const handleLockROI = () => {
    const mainService = focus === 'web' ? 'Website Development' : 'AI Solutions';
    const subService =
      focus === 'web'
        ? 'Custom Web App'
        : focus === 'ai'
          ? 'Process Automation'
          : 'AI Chatbot';
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 21);
    const isoDate = targetDate.toISOString().split('T')[0];

    const notes = `ROI Calculator Estimate (${focus === 'both' ? 'AI Solutions + Website Development' : mainService}):\n- Current manual tasks: ${manualHoursPerWeek} hrs/week\n- Team cost: ${formatAmount(hourlyRateINR, true)}/hr\n- Monthly site visitors: ${monthlyVisitors.toLocaleString()}\n- Projected hours reclaimed: ${metrics.hoursSavedMonth} hrs/month\n- Projected annual savings: ${formatAmount(metrics.annualSavingsINR, true)}\n- Estimated extra leads: +${metrics.extraLeadsMonth}/month`;

    onApplyPlan({
      mainService,
      subService,
      preferredDate: isoDate,
      budget: String(Math.round(convertAmount(metrics.estInvestmentINR))),
      notes,
    });
  };

  return (
    <section className="py-8 sm:py-9 relative overflow-hidden border-t border-slate-100 dark:border-slate-900/40" aria-labelledby="roi-heading">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-7 space-y-3">
          <span className="mvx-3d-ambient-pill inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-white/85 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-[0.22em] text-emerald-600 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-400">
            <Calculator size={13} />
            Live Impact Estimator
          </span>
          <h2 id="roi-heading" className="text-3xl sm:text-4xl font-black tracking-tight uppercase text-slate-900 dark:text-white">
            Calculate What Manual Work Is <span className="text-gradient-royal">Costing You</span>
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
            Adjust the sliders to see your estimated annual time reclaimed, cost savings, and lead uplift with MaVionix India Private Limited.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Controls */}
          <div className="lg:col-span-7 mvx-tilt rounded-2xl border border-[#dfd8ec] dark:border-[#2c2044] bg-white dark:bg-[#181028] p-6 sm:p-8 shadow-xl space-y-7">
            {/* Focus selector */}
            <div className="space-y-2.5">
              <span className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400 block">
                Select Service Focus
              </span>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { id: 'ai', label: 'AI Solutions' },
                  { id: 'web', label: 'Website Dev' },
                  { id: 'both', label: 'AI + Web Stack' },
                ] as const).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFocus(opt.id)}
                    className={`rounded-xl px-3 py-2.5 text-xs font-black uppercase tracking-wider border transition ${
                      focus === opt.id
                        ? 'bg-slate-950 dark:bg-[#6d28d9] text-white border-transparent shadow-md'
                        : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-[#582090]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Slider 1 */}
            <div className="space-y-2">
              <div className="flex justify-between items-baseline gap-2">
                <label htmlFor="roi-hours" className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                  Manual / Repetitive Team Hours per Week
                </label>
                <span className="text-sm font-black font-mono text-[#582090] dark:text-[#d8b4fe]">
                  {manualHoursPerWeek} hrs/wk
                </span>
              </div>
              <input
                id="roi-hours"
                type="range"
                min={5}
                max={80}
                step={1}
                value={manualHoursPerWeek}
                onChange={(e) => setManualHoursPerWeek(Number(e.target.value))}
                className="w-full accent-purple-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-bold text-slate-400">
                <span>5 hrs</span><span>40 hrs</span><span>80 hrs</span>
              </div>
            </div>

            {/* Slider 2 */}
            <div className="space-y-2">
              <div className="flex justify-between items-baseline gap-2">
                <label htmlFor="roi-rate" className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                  Blended Hourly Operating Cost ({selectedCurrency.code})
                </label>
                <span className="text-sm font-black font-mono text-[#582090] dark:text-[#d8b4fe]">
                  {formatAmount(hourlyRateINR, true)}/hr
                </span>
              </div>
              <input
                id="roi-rate"
                type="range"
                min={150}
                max={2500}
                step={50}
                value={hourlyRateINR}
                onChange={(e) => setHourlyRateINR(Number(e.target.value))}
                className="w-full accent-purple-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-bold text-slate-400">
                <span>{formatAmount(150, true)}</span><span>{formatAmount(1200, true)}</span><span>{formatAmount(2500, true)}</span>
              </div>
            </div>

            {/* Slider 3 */}
            <div className="space-y-2">
              <div className="flex justify-between items-baseline gap-2">
                <label htmlFor="roi-visitors" className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                  Monthly Website Visitors / Inquiries
                </label>
                <span className="text-sm font-black font-mono text-[#582090] dark:text-[#d8b4fe]">
                  {monthlyVisitors.toLocaleString()}
                </span>
              </div>
              <input
                id="roi-visitors"
                type="range"
                min={100}
                max={10000}
                step={100}
                value={monthlyVisitors}
                onChange={(e) => setMonthlyVisitors(Number(e.target.value))}
                className="w-full accent-purple-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-bold text-slate-400">
                <span>100</span><span>5,000</span><span>10,000+</span>
              </div>
            </div>
          </div>

          {/* Right Live Output Card */}
          <div className="lg:col-span-5 mvx-hero-3d-card mvx-keep-gradient mvx-tilt rounded-2xl border border-purple-400/30 bg-[#582090] text-white p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-[0.22em] text-purple-200 force-white-text">
                  Projected Annual Savings
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-0.5 text-[10px] font-black text-emerald-300">
                  <Zap size={11} /> ~{metrics.paybackWeeks} wk payback
                </span>
              </div>

              <motion.div
                key={metrics.annualSavingsINR}
                initial={{ opacity: 0.65, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className="text-4xl sm:text-5xl font-black tracking-tight text-white force-white-text font-mono"
              >
                {formatAmount(metrics.annualSavingsINR, true)}
              </motion.div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="mvx-roi-stat rounded-xl border border-white/15 p-3.5">
                  <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-purple-200">
                    <Clock size={12} /> Time Reclaimed
                  </div>
                  <p className="mt-1.5 text-xl font-black text-white force-white-text font-mono">
                    {metrics.hoursSavedMonth} <span className="text-xs font-bold opacity-75">hrs/mo</span>
                  </p>
                </div>
                <div className="mvx-roi-stat rounded-xl border border-white/15 p-3.5">
                  <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-cyan-200">
                    <TrendingUp size={12} /> Extra Leads
                  </div>
                  <p className="mt-1.5 text-xl font-black text-white force-white-text font-mono">
                    +{metrics.extraLeadsMonth} <span className="text-xs font-bold opacity-75">/mo</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-purple-100 border-t border-white/15 pt-4">
                <span className="inline-flex items-center gap-1.5">
                  <DollarSign size={13} className="text-emerald-300" />
                  Typical starter build:
                </span>
                <span className="font-black font-mono text-white force-white-text">
                  {formatAmount(metrics.estInvestmentINR, true)}
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleLockROI}
                className="mvx-roi-cta w-full py-3.5 px-5 rounded-xl font-black text-xs uppercase tracking-wider hover:opacity-95 transition inline-flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                <span>Lock This ROI Plan</span>
                <ArrowRight size={15} />
              </button>
              <p className="text-[10px] text-center text-purple-200/80 leading-relaxed">
                Directional estimates based on typical MSME automation &amp; conversion benchmarks. Exact scope confirmed on your 30-min call.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

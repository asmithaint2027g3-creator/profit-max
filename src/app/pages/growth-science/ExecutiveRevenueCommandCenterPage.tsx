import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  Gauge,
  Layers,
  SlidersHorizontal
} from 'lucide-react';
import { page10CommandCenterData } from './data/page10CommandCenter';
import {
  GrowthScienceCapabilityShowcase,
  useGrowthScienceHashNavigation
} from './GrowthScienceCapabilityShowcase';

const SCENARIO_MODELS = [
  {
    id: 'current',
    label: 'Current Assumptions',
    assumptions: 'Projects existing conversion rates, cycle duration, and current AE ramp pace.',
    implication: 'Identifies where baseline trajectory leaves a coverage gap.'
  },
  {
    id: 'expected',
    label: 'Expected Case',
    assumptions: 'Applies historical median win rates with planned hiring and territory balance.',
    implication: 'Establishes a grounded operating plan for board and finance alignment.'
  },
  {
    id: 'best',
    label: 'Best Case',
    assumptions: 'Assumes higher late-stage conversion and faster procurement turnaround.',
    implication: 'Requires explicit validation of capacity before committing incremental spend.'
  },
  {
    id: 'downside',
    label: 'Downside Case',
    assumptions: 'Models longer cycles, higher churn pressure, or tighter customer budgets.',
    implication: 'Highlights early cost-efficiency and retention protection levers.'
  },
  {
    id: 'aggressive',
    label: 'Aggressive Growth',
    assumptions: 'Models accelerated expansion + new market entry with added GTM investment.',
    implication: 'Evaluates capital burn and payback limits before scaling headcount.'
  }
];

export default function ExecutiveRevenueCommandCenterPage() {
  const data = page10CommandCenterData;
  const { activeCapId, setActiveCapId } = useGrowthScienceHashNavigation(
    data,
    'Executive Revenue Command Center | Growth Science | ProfitMachines',
    'Connect commercial performance, forecasting scenarios, business-unit activity, capacity, and capital efficiency.'
  );
  const selected = data.subSubmenus.find((s) => s.id === activeCapId) || data.subSubmenus[0];
  const [scenarioId, setScenarioId] = useState<string>('expected');
  const activeScenario =
    SCENARIO_MODELS.find((s) => s.id === scenarioId) || SCENARIO_MODELS[1];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. EXECUTIVE COMMAND HERO: Multi-Panel Boardroom Environment */}
      <section className="bg-[#020617] text-white pt-20 pb-10 sm:pt-24 sm:pb-12 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 text-xs text-slate-400 mb-5">
            <div className="flex items-center gap-2">
              <Link to="/growth-science" className="hover:text-white">
                Growth Science
              </Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-blue-400 font-semibold">{data.title}</span>
            </div>
            <span className="hidden sm:inline-block font-mono text-[11px] text-[#10B981]">
              EXECUTIVE REVENUE DECISION ENVIRONMENT
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center mb-8">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <Gauge className="w-3.5 h-3.5" />
                <span>Boardroom Intelligence &amp; Decision Command</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight font-heading mb-4 leading-[1.1]">
                See the Commercial System. Understand the Next Decision.
              </h1>
              <p className="text-base sm:text-lg text-slate-300 mb-6 leading-relaxed">
                Help executive leadership connect commercial performance, forecast scenarios,
                business-unit activity, capacity planning, and capital efficiency in one readable
                decision workspace.
              </p>
              <a
                href="#executive-decision-modules"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold"
              >
                <span>Explore 8 Decision Modules</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-slate-800 bg-[#0F172A] shadow-2xl">
                <img
                  src="/images/growth-science/executive-command-center.jpg"
                  alt="Executive revenue decision environment"
                  className="w-full h-auto aspect-video object-cover"
                />
              </div>
            </div>
          </div>

          {/* Enterprise Revenue Overview Lenses */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-4 border-t border-slate-800 text-center">
            {[
              'Revenue Performance',
              'Pipeline Position',
              'Forecast Confidence',
              'Commercial Capacity',
              'Customer Expansion',
              'Business-Unit Health'
            ].map((lens) => (
              <div
                key={lens}
                className="p-3 rounded-xl bg-[#0F172A] border border-slate-800 text-xs font-bold text-slate-200"
              >
                {lens}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. FORECAST SCENARIO STUDIO */}
      <section className="py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Forecast Scenario Studio</span>
              </div>
              <h2 className="text-2xl font-extrabold text-[#020617] font-heading">
                Compare Scenario Assumptions Before Committing Capital
              </h2>
            </div>
            <span className="text-[11px] font-mono text-slate-500">
              Scenario assumptions — not predictions unless backed by validated data
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {SCENARIO_MODELS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setScenarioId(sc.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  sc.id === activeScenario.id
                    ? 'bg-[#020617] text-white border-[#020617]'
                    : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5 rounded-2xl bg-white border border-[#E2E8F0]">
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-[#2563EB] mb-1">
                Model Assumptions · {activeScenario.label}
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{activeScenario.assumptions}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0]">
              <div className="text-[10px] font-mono font-bold uppercase text-emerald-700 mb-1">
                Executive Decision Implication
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{activeScenario.implication}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. EXECUTIVE DECISION WORKSPACE */}
      <section className="py-10 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="p-5 rounded-2xl bg-[#020617] text-white space-y-3">
            <div className="text-xs font-mono font-bold uppercase text-[#10B981]">
              Executive Decision Workspace
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-center">
              {['01 Signal', '02 Context', '03 Scenario', '04 Decision', '05 Owner', '06 Review'].map(
                (step) => (
                  <div
                    key={step}
                    className="p-3 rounded-xl bg-[#0F172A] border border-slate-800 text-xs font-bold"
                  >
                    {step}
                  </div>
                )
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-slate-50 border border-[#E2E8F0]">
              <div className="text-xs font-bold text-[#020617] mb-1">
                Business Unit &amp; Region Comparison
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Evaluate pipeline coverage, conversion efficiency, and expansion across business
                units without hiding variance in blended totals.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-slate-50 border border-[#E2E8F0]">
              <div className="text-xs font-bold text-[#020617] mb-1">
                Capacity, Ramp &amp; Quota Planning
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Connect headcount timing, ramp duration, quota expectations, and required pipeline
                coverage.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-slate-50 border border-[#E2E8F0]">
              <div className="text-xs font-bold text-[#020617] mb-1">
                Commercial Burn &amp; Capital Efficiency
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Assess sales and marketing spend against realized gross margin and payback discipline.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. EIGHT EXECUTIVE REVENUE CAPABILITIES */}
      <section id="executive-decision-modules" className="py-10 sm:py-12 bg-slate-50 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>8 Executive Decision Modules</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Inspect Every Boardroom &amp; RevOps Command Capability
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mb-6">
            {data.subSubmenus.map((cap, idx) => {
              const isSelected = cap.id === selected.id;
              return (
                <button
                  key={cap.id}
                  type="button"
                  onClick={() => setActiveCapId(cap.id)}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#020617] text-white border-[#2563EB] ring-2 ring-[#2563EB]/30'
                      : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  <div className="text-[10px] font-mono font-bold uppercase text-[#10B981]">
                    CMD 0{idx + 1}
                  </div>
                  <div className="text-xs font-bold mt-1">{cap.title}</div>
                </button>
              );
            })}
          </div>

          {data.subSubmenus.map((cap) => (
            <div key={cap.id} id={cap.id} className="scroll-mt-28" />
          ))}

          <GrowthScienceCapabilityShowcase
            cap={selected}
            mode="control-command"
            allCaps={data.subSubmenus}
            onSelectCap={setActiveCapId}
          />
        </div>
      </section>
    </div>
  );
}

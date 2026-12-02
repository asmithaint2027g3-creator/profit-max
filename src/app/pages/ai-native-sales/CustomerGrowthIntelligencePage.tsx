import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  HeartPulse,
  RefreshCw,
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import { page08CustomerGrowthIntelligence } from './data/page08CustomerGrowthIntelligence';
import {
  AiSalesCapabilityShowcase,
  useAiSalesHashNavigation
} from './AiSalesCapabilityShowcase';

const JOURNEY_RIVER = [
  {
    id: 'onboarding',
    stage: '01 · Onboarding',
    focus: 'Zero-gap sales-to-CS handoff & first-value milestone tracking',
    riskSignal: 'Delayed kickoff or missing executive sponsor alignment'
  },
  {
    id: 'adoption',
    stage: '02 · Adoption',
    focus: 'Depth of workflow usage across target departments',
    riskSignal: 'License shelfware or single-team usage concentration'
  },
  {
    id: 'value',
    stage: '03 · Value Realization',
    focus: 'Quantified ROI proof ahead of executive QBRs',
    riskSignal: 'Champion turnover without documented business impact'
  },
  {
    id: 'expansion',
    stage: '04 · Expansion',
    focus: 'Cross-sell & seat-growth triggers from active usage peaks',
    riskSignal: 'Missed upsell window when adjacent teams request access'
  },
  {
    id: 'renewal',
    stage: '05 · Renewal',
    focus: '120-day predictive renewal risk scoring & save plays',
    riskSignal: 'Silent usage decay or procurement consolidation threat'
  },
  {
    id: 'advocacy',
    stage: '06 · Advocacy',
    focus: 'Executive referrals, case studies & multi-year lock-ins',
    riskSignal: 'Untapped promoter accounts never invited to reference pool'
  }
];

export default function CustomerGrowthIntelligencePage() {
  const data = page08CustomerGrowthIntelligence;
  const { activeCapId, setActiveCapId } = useAiSalesHashNavigation(data);
  const selected = data.subSubmenus.find((s) => s.id === activeCapId) || data.subSubmenus[0];
  const [riverId, setRiverId] = useState<string>(JOURNEY_RIVER[0].id);
  const activeRiver = JOURNEY_RIVER.find((r) => r.id === riverId) || JOURNEY_RIVER[0];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. HERO: 6-Stage Flowing Customer Journey River Observatory */}
      <section className="bg-[#020617] text-white pt-20 pb-10 sm:pt-24 sm:pb-12 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-5">
            <Link to="/ai-native-sales" className="hover:text-white">
              AI-Native Sales
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#10B981] font-semibold">{data.title}</span>
          </div>

          {/* Top Observatory Header + Visual Strip */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center mb-8">
            <div className="lg:col-span-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[#10B981] font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <HeartPulse className="w-3.5 h-3.5" />
                <span>Customer Success Journey Observatory</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight font-heading mb-3 leading-[1.1]">
                {data.heroHeadline}
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-3xl">
                {data.heroSupporting}
              </p>
            </div>
            <div className="lg:col-span-4">
              <div className="rounded-2xl overflow-hidden border border-slate-800 bg-[#0F172A] shadow-xl">
                <img
                  src="/images/offerings/customer-growth.jpg"
                  alt="Customer lifecycle, expansion, and retention intelligence visual"
                  className="w-full h-44 object-cover"
                />
              </div>
            </div>
          </div>

          {/* 6-Stage Flowing Customer Journey River */}
          <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#10B981]">
                Interactive 6-Stage Customer Journey River
              </span>
              <a
                href="#customer-growth-lifecycle"
                className="text-xs font-bold text-blue-400 hover:text-blue-300 inline-flex items-center gap-1"
              >
                <span>Jump to Lifecycle Path</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {JOURNEY_RIVER.map((step) => {
                const isSelected = step.id === activeRiver.id;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => setRiverId(step.id)}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#10B981] text-[#020617] border-[#10B981] shadow-md'
                        : 'bg-[#020617] text-slate-200 border-slate-800 hover:border-[#10B981]'
                    }`}
                  >
                    <div className="text-[11px] font-mono font-bold">{step.stage}</div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-[#020617] border border-slate-800">
                <div className="text-[10px] font-mono font-bold uppercase text-[#10B981] flex items-center gap-1.5 mb-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Growth Focus · {activeRiver.stage}</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{activeRiver.focus}</p>
              </div>
              <div className="p-4 rounded-xl bg-[#020617] border border-slate-800">
                <div className="text-[10px] font-mono font-bold uppercase text-amber-400 flex items-center gap-1.5 mb-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Early-Warning Risk Signal</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{activeRiver.riskSignal}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ILLUSTRATIVE NRR REVENUE BRIDGE */}
      <section className="py-8 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-lg font-extrabold text-[#020617] font-heading flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-[#10B981]" />
              <span>Net Revenue Retention (NRR) Intelligence Bridge</span>
            </h2>
            <span className="text-[11px] font-mono text-slate-500">
              
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Starting Cohort ARR', val: '100 Base', note: 'Active recurring customer base' },
              { label: '+ Expansion & Cross-Sell', val: '+22–28%', note: 'Usage-triggered module & seat growth' },
              { label: '- Churn & Contraction', val: '-5–8%', note: 'Early-warning save plays 120d prior' },
              { label: '= Net Revenue Retention', val: '115–120%', note: 'Compounded cohort benchmark' }
            ].map((item) => (
              <div key={item.label} className="p-4 rounded-xl bg-white border border-[#E2E8F0]">
                <div className="text-[10px] font-mono font-bold uppercase text-slate-500">
                  {item.label}
                </div>
                <div className="text-xl font-extrabold text-[#020617] font-mono mt-1">
                  {item.val}
                </div>
                <p className="text-[11px] text-slate-600 mt-1">{item.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. LIFECYCLE PATH NAVIGATOR + 8 CAPABILITIES */}
      <section id="customer-growth-lifecycle" className="py-10 sm:py-12 bg-white scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-700 mb-1">
              Lifecycle Path · 8 Customer Growth Capabilities
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Protect Renewals &amp; Capture Account Expansion Before It Slips
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-6">
            {data.subSubmenus.map((cap, idx) => {
              const isSelected = cap.id === selected.id;
              return (
                <button
                  key={cap.id}
                  type="button"
                  onClick={() => setActiveCapId(cap.id)}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#020617] text-white border-[#10B981] ring-2 ring-[#10B981]/30'
                      : 'bg-slate-50 text-[#0F172A] border-[#E2E8F0] hover:border-[#10B981]'
                  }`}
                >
                  <div className="text-[10px] font-mono font-bold uppercase text-[#10B981]">
                    Phase 0{idx + 1} · {cap.badge}
                  </div>
                  <div className="text-xs font-bold mt-1">{cap.title}</div>
                </button>
              );
            })}
          </div>

          {data.subSubmenus.map((cap) => (
            <div key={cap.id} id={cap.id} className="scroll-mt-28" />
          ))}

          <AiSalesCapabilityShowcase
            cap={selected}
            pattern="lifecycle-command"
            allCaps={data.subSubmenus}
          />
        </div>
      </section>

      {/* 4. CONSULTATION CTA */}
      <section className="py-10 bg-[#020617] text-white border-t border-slate-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-extrabold font-heading text-white">
              Turn existing customer relationships into compounding NRR.
            </h3>
            <p className="text-sm text-slate-400 mt-1">
              Review churn early-warning telemetry and expansion triggers with our team.
            </p>
          </div>
          <Link
            to="/book-consultation"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-[#020617] text-sm font-bold shrink-0"
          >
            <span>Book Customer Growth Review</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

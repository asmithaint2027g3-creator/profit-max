import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ChevronRight, Globe, ShieldCheck } from 'lucide-react';
import { page01MarketAccessData as data } from './data/page01MarketAccess';
import {
  ConciseCapabilityCard,
  ConnectedPillarsSection,
  getIllustrativeGlobalKpiValue,
  GlobalOpportunityMapSvg
} from './GlobalAccelerationVisuals';
import { GlobalExpansionIntakeForm } from '../../components/forms/GlobalExpansionIntakeForm';

export default function GlobalMarketAccessPage() {
  const location = useLocation();

  useEffect(() => {
    document.title = `${data.primaryNavLabel} (${data.contentHeading}) | ProfitMachines`;
    if (location.hash) {
      const id = location.hash.replace(/^#/, '');
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.hash]);

  return (
    <div className="min-h-screen bg-white text-[#0F172A] font-sans">
      {/* HERO: Market Opportunity Intelligence + World Corridor Map */}
      <section className="pt-16 pb-10 sm:pt-20 sm:pb-12 bg-[#020617] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
            <Link to="/global-acceleration" className="hover:text-blue-400">Global Acceleration</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            <span className="text-blue-400 font-bold">{data.primaryNavLabel}</span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-[11px] font-bold uppercase tracking-wider">
                <Globe className="w-3.5 h-3.5" />
                <span>{data.contentHeading}</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white font-heading leading-tight">
                {data.heroHeadline}
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Distinguish headline GDP from accessible, compliant profit pools before committing international capital.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <a href="#capabilities" className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5">
                  <span>Explore Market Capabilities</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
                <a href="#consultation" className="px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 border border-slate-700 text-white text-xs sm:text-sm font-bold">
                  <span>{data.secondaryCtaText}</span>
                </a>
              </div>
            </div>
            <div className="lg:col-span-7 space-y-3">
              <div className="rounded-2xl overflow-hidden border border-slate-800 aspect-[16/7] bg-slate-900">
                <img src="/images/hero-profit-pool.png" alt="Global market opportunity and regional attractiveness visual" className="w-full h-full object-cover" />
              </div>
              <GlobalOpportunityMapSvg />
            </div>
          </div>
        </div>
      </section>

      {/* REGIONAL READINESS & MARKET KPIS */}
      <section className="py-8 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB]">Market Readiness Indicators</span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">Regional Feasibility &amp; Access Metrics</h2>
            </div>
            <span className="text-[11px] px-2.5 py-1 rounded bg-white border border-[#E2E8F0] text-slate-600">
              
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {data.kpis.slice(0, 4).map((kpi) => (
              <div key={kpi.metricName} className="p-4 rounded-xl bg-white border border-[#E2E8F0] border-t-2 border-t-[#2563EB] flex flex-col justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#2563EB]">{kpi.category}</span>
                  <h3 className="text-sm font-extrabold text-[#020617] mt-0.5">{kpi.metricName}</h3>
                </div>
                <div className="text-2xl font-extrabold text-[#020617]">{getIllustrativeGlobalKpiValue(kpi)}</div>
                <p className="text-xs text-slate-600 leading-snug">{kpi.definition}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TIER 1 / 2 / 3 JURISDICTION MATRIX */}
      <section className="py-8 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">Jurisdiction Prioritization Tiers</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { tier: 'Tier 1 — Immediate Entry', focus: 'High ICP density, clear regulatory path, strong margin realization.', border: 'border-t-[#10B981]' },
              { tier: 'Tier 2 — Staged Entry', focus: 'Moderate localization or certification lead time; sequence after Tier 1.', border: 'border-t-[#2563EB]' },
              { tier: 'Tier 3 — Monitor', focus: 'Blocked access, high tariff drag, or entrenched incumbent lock-in.', border: 'border-t-amber-500' }
            ].map((item) => (
              <div key={item.tier} className={`p-4 rounded-xl bg-slate-50 border border-[#E2E8F0] border-t-2 ${item.border}`}>
                <div className="text-sm font-extrabold text-[#020617]">{item.tier}</div>
                <p className="text-xs text-slate-600 mt-1">{item.focus}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ALL 8 MARKET ACCESS CAPABILITIES */}
      <section id="capabilities" className="py-9 bg-slate-50 border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB]">8 Market Access Capabilities</span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">Evaluate Countries, Addressability &amp; Regulatory Access</h2>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {data.capabilities.map((cap, idx) => (
              <ConciseCapabilityCard key={cap.id} cap={cap} index={idx} />
            ))}
          </div>
        </div>
      </section>

      {/* FEASIBILITY WORKFLOW */}
      <section className="py-8 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">Country Feasibility Execution Sequence</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {data.workflowSteps.map((st) => (
              <div key={st.stepNumber} className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0] space-y-1.5">
                <div className="text-[11px] font-bold text-[#2563EB]">STEP {st.stepNumber}</div>
                <div className="text-sm font-extrabold text-[#020617]">{st.title}</div>
                <p className="text-xs text-slate-600">{st.objective}</p>
                <div className="text-[11px] font-semibold text-emerald-700 pt-1">Output: {st.output}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ConnectedPillarsSection data={data} />

      <section id="consultation" className="py-10 bg-[#020617] text-white scroll-mt-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-widest text-blue-400">Market Access Briefing</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-heading">{data.conversionCta.headline}</h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{data.conversionCta.description}</p>
            <div className="flex items-center gap-2 text-xs text-emerald-400">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Evidence-based territory scoring under mutual NDA</span>
            </div>
          </div>
          <div className="lg:col-span-7">
            <GlobalExpansionIntakeForm pageContext={data.primaryNavLabel} defaultChallenge="International country prioritization and feasibility audit" />
          </div>
        </div>
      </section>
    </div>
  );
}

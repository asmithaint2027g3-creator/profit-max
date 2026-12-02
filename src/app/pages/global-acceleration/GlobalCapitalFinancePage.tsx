import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ChevronRight, DollarSign } from 'lucide-react';
import { page07CapitalFinanceData as data } from './data/page07CapitalFinance';
import {
  ConciseCapabilityCard,
  ConnectedPillarsSection,
  getIllustrativeGlobalKpiValue
} from './GlobalAccelerationVisuals';
import { GlobalExpansionIntakeForm } from '../../components/forms/GlobalExpansionIntakeForm';

export default function GlobalCapitalFinancePage() {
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
      {/* HERO: Clean Editorial International Capital & Finance Layout */}
      <section className="pt-16 pb-10 sm:pt-20 sm:pb-12 bg-[#020617] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
            <Link to="/global-acceleration" className="hover:text-blue-400">Global Acceleration</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            <span className="text-blue-400 font-bold">{data.primaryNavLabel}</span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold uppercase tracking-wider">
                <DollarSign className="w-3.5 h-3.5" />
                <span>{data.contentHeading}</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white font-heading leading-tight">
                {data.heroHeadline}
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Structure non-dilutive trade finance, Export Credit Agency backing, treasury rails, and FX risk hedging for international scale.
              </p>
              <div className="flex flex-wrap gap-3">
                <a href="#capabilities" className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5">
                  <span>Explore Capital &amp; Finance</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
                <a href="#consultation" className="px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 border border-slate-700 text-white text-xs sm:text-sm font-bold">
                  <span>{data.secondaryCtaText}</span>
                </a>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-slate-800 shadow-2xl aspect-[16/10] bg-slate-900">
                <img src="/images/growth-science/value-capture-engineering.jpg" alt="International capital allocation and financial strategy architecture" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CAPITAL ALLOCATION & FINANCIAL VISIBILITY */}
      <section className="py-8 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">Capital Readiness &amp; Treasury Indicators</h2>
            <span className="text-[11px] text-slate-500"></span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {data.kpis.slice(0, 4).map((kpi) => (
              <div key={kpi.metricName} className="p-4 rounded-xl bg-white border border-[#E2E8F0] border-t-2 border-t-amber-500 space-y-1.5">
                <span className="text-[10px] font-bold uppercase text-amber-700">{kpi.category}</span>
                <div className="text-2xl font-extrabold text-[#020617]">{getIllustrativeGlobalKpiValue(kpi)}</div>
                <div className="text-xs font-bold text-[#020617]">{kpi.metricName}</div>
                <p className="text-[11px] text-slate-600">{kpi.definition}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ALL 8 CAPITAL & FINANCE CAPABILITIES */}
      <section id="capabilities" className="py-9 bg-white border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB]">8 Financial Capabilities</span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">Trade Credit, ECA Guarantees &amp; Cross-Border Treasury</h2>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {data.capabilities.map((cap, idx) => (
              <ConciseCapabilityCard key={cap.id} cap={cap} index={idx} />
            ))}
          </div>
        </div>
      </section>

      <ConnectedPillarsSection data={data} />

      <section id="consultation" className="py-10 bg-[#020617] text-white scroll-mt-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">Financial Infrastructure</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-heading">{data.conversionCta.headline}</h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{data.conversionCta.description}</p>
          </div>
          <div className="lg:col-span-7">
            <GlobalExpansionIntakeForm pageContext={data.primaryNavLabel} defaultChallenge="Trade finance, ECA guarantees, and FX treasury strategy" />
          </div>
        </div>
      </section>
    </div>
  );
}

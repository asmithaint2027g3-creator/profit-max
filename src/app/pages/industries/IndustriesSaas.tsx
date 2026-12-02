import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, Layers, RefreshCw, TrendingUp } from 'lucide-react';
import { industriesSaasData } from '../../../data/industries/industriesSaasData';
import { useCapabilityHashNavigation } from '../../components/offerings/CapabilityExplorerUtils';
import { IndustryCapabilityShowcase } from '../../components/industries/IndustryCapabilityShowcase';

export default function IndustriesSaas() {
  const data = industriesSaasData;
  const { expandedCapId, setExpandedCapId } = useCapabilityHashNavigation(data);
  const activeIdx = Math.max(0, data.capabilities.findIndex((c) => c.id === expandedCapId));
  const selectedCap = data.capabilities[activeIdx] || data.capabilities[0];

  const lifecycleGroups = Array.from(new Set(data.capabilities.map((c) => c.groupName)));

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. HERO: Grow Recurring Revenue, Not Just Customer Numbers */}
      <section className="bg-[#020617] text-white pt-20 pb-8 sm:pt-24 sm:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
            <Link to="/industries" className="hover:text-white transition-colors">Industries</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-blue-400 font-semibold">{data.title}</span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <Layers className="w-3.5 h-3.5" />
                <span>Recurring Revenue &amp; Customer Economics Intelligence</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight font-heading mb-4 leading-[1.12]">
                Grow Recurring Revenue, Not Just Customer Numbers
              </h1>
              <p className="text-base sm:text-lg text-slate-300 mb-6 leading-relaxed">
                {data.description}
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="#saas-capabilities"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold transition-all"
                >
                  <span>Explore SaaS Capabilities</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white border border-slate-700 text-sm font-bold transition-all"
                >
                  <span>Book SaaS Revenue Audit</span>
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-slate-800 bg-[#0F172A] shadow-2xl">
                <img
                  src="/images/industry-saas.png"
                  alt="SaaS recurring revenue compounding and customer lifecycle loop"
                  className="w-full h-auto aspect-video object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ARR GROWTH ARCHITECTURE & SAAS ECONOMICS */}
      <section className="py-8 sm:py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
            <div className="lg:col-span-7 p-5 rounded-2xl bg-[#020617] text-white border border-slate-800">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-blue-400 mb-3 flex items-center gap-1.5">
                <RefreshCw className="w-4 h-4" />
                <span>How ARR Changes Over Time (NRR Movement Bridge)</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { label: 'Starting ARR', role: 'Contracted recurring base', color: 'border-slate-700' },
                  { label: '+ Expansion ARR', role: 'Seat growth & tier upgrades', color: 'border-[#10B981]' },
                  { label: '− Contraction & Churn', role: 'Early risk interception', color: 'border-rose-500/60' },
                  { label: '= Ending NRR Base', role: 'Compounding Rule of 40', color: 'border-[#2563EB]' }
                ].map((block) => (
                  <div key={block.label} className={`p-3 rounded-xl bg-[#0F172A] border ${block.color}`}>
                    <div className="text-xs font-bold text-white">{block.label}</div>
                    <div className="text-[11px] text-slate-400 mt-1">{block.role}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 p-5 rounded-2xl bg-white border border-[#E2E8F0] flex flex-col justify-between">
              <div>
                <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#2563EB] mb-2 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4" />
                  <span>PLG + Sales-Led Alignment</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Connect product usage telemetry to CRM account health and sales-assisted conversion triggers so self-serve workspaces graduate cleanly into enterprise agreements.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-medium text-emerald-700">
                Focus: CAC Payback Compression • Value-Tier Packaging • Rule of 40
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(data.challenges || []).map((ch) => (
              <div key={ch.id} className="p-4 rounded-xl bg-white border border-[#E2E8F0]">
                <h3 className="text-sm font-bold text-[#020617] mb-1">{ch.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{ch.situation}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. SAAS LIFECYCLE MATRIX CAPABILITY EXPLORER */}
      <section id="saas-capabilities" className="py-8 sm:py-10 bg-white border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-5">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              10 SaaS Capabilities
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Organized Across the Subscription Revenue Lifecycle
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {lifecycleGroups.map((grp) => {
              const items = data.capabilities.filter((c) => c.groupName === grp);
              return (
                <div key={grp} className="p-4 rounded-2xl bg-slate-50 border border-[#E2E8F0] space-y-2">
                  <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-700 pb-2 border-b border-slate-200">
                    {grp}
                  </div>
                  {items.map((cap) => {
                    const active = cap.id === selectedCap.id;
                    return (
                      <button
                        type="button"
                        key={cap.id}
                        id={cap.id}
                        onClick={() => setExpandedCapId(cap.id)}
                        className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer scroll-mt-28 flex items-center justify-between gap-2 ${
                          active
                            ? 'bg-[#020617] text-white border-[#020617]'
                            : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                        }`}
                      >
                        <span>{cap.title}</span>
                        <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#10B981]' : 'text-slate-400'}`} />
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>

          <div className="p-5 sm:p-6 rounded-2xl bg-slate-50 border border-[#E2E8F0]">
            <div className="mb-4 pb-3 border-b border-slate-200">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2563EB] mb-1">
                {selectedCap.groupName}
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">
                {selectedCap.title}
              </h3>
              <p className="text-sm text-slate-600 mt-1">{selectedCap.shortSummary}</p>
            </div>
            <IndustryCapabilityShowcase cap={selectedCap} index={activeIdx} allCapabilities={data.capabilities} />
          </div>
        </div>
      </section>

      {/* 4. CONTEXTUAL CTA */}
      <section className="py-8 sm:py-10 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading mb-2">
              Accelerate Recurring Revenue Growth
            </h2>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Customer Growth', to: '/offerings/customer-growth' },
                { label: 'Growth Intelligence', to: '/offerings/growth-intelligence' },
                { label: 'Revenue Operations', to: '/offerings/revenue-operations' }
              ].map((rel) => (
                <Link
                  key={rel.to}
                  to={rel.to}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] hover:border-[#2563EB] text-xs font-bold text-[#0F172A]"
                >
                  {rel.label}
                </Link>
              ))}
            </div>
          </div>
          <Link
            to="/book-consultation"
            className="shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold transition-colors"
          >
            <span>Book SaaS Consultation</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

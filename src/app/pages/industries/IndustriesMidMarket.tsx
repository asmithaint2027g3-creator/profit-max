import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, Zap, Gauge } from 'lucide-react';
import { industriesMidMarketData } from '../../../data/industries/industriesMidMarketData';
import { useCapabilityHashNavigation } from '../../components/offerings/CapabilityExplorerUtils';
import { IndustryCapabilityShowcase } from '../../components/industries/IndustryCapabilityShowcase';

export default function IndustriesMidMarket() {
  const data = industriesMidMarketData;
  const { expandedCapId, setExpandedCapId } = useCapabilityHashNavigation(data);
  const activeIdx = Math.max(0, data.capabilities.findIndex((c) => c.id === expandedCapId));
  const selectedCap = data.capabilities[activeIdx] || data.capabilities[0];

  const groups = Array.from(new Set(data.capabilities.map((c) => c.groupName)));

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. HERO: Build the Commercial Engine for Your Next Stage of Growth */}
      <section className="bg-white border-b border-[#E2E8F0] pt-20 pb-8 sm:pt-24 sm:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-4">
            <Link to="/industries" className="hover:text-[#020617] transition-colors">Industries</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#2563EB] font-semibold">{data.title}</span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <Zap className="w-3.5 h-3.5" />
                <span>Commercial Scaling &amp; Business Maturity</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#020617] tracking-tight font-heading mb-4 leading-[1.12]">
                Build the Commercial Engine for Your Next Stage of Growth
              </h1>
              <p className="text-base sm:text-lg text-slate-600 mb-6 leading-relaxed">
                {data.description}
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="#midmarket-capabilities"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold transition-all"
                >
                  <span>Explore Scaling Capabilities</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#020617] text-sm font-bold transition-all"
                >
                  <span>Book Scale Assessment</span>
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#020617] shadow-xl">
                <img
                  src="/images/hero-revenue-acceleration.png"
                  alt="Mid-market commercial scaling and operational maturity roadmap"
                  className="w-full h-auto aspect-video object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. THE COMMERCIAL MATURITY JOURNEY & SCALING CHALLENGES */}
      <section className="py-8 sm:py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-5">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              Commercial Maturity Journey
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Moving From Informal Operations to Structured Scale
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-6">
            {[
              { stage: '1. Founder-Dependent', desc: 'Revenue relies on heroics rather than documented sales stages.' },
              { stage: '2. Standardized Sales', desc: 'Clear roles, playbooks, and pipeline qualification discipline.' },
              { stage: '3. Automated RevOps', desc: 'Connected CRM, forecasting, and repeatable demand generation.' },
              { stage: '4. Upmarket Ready', desc: 'Modernized pricing tiers and enterprise account execution.' }
            ].map((m) => (
              <div key={m.stage} className="p-4 rounded-xl bg-white border border-[#E2E8F0]">
                <div className="text-xs font-bold text-[#2563EB] mb-1">{m.stage}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{m.desc}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(data.challenges || []).map((ch) => (
              <div key={ch.id} className="p-4 rounded-xl bg-[#020617] text-white border border-slate-800">
                <h3 className="text-sm font-bold text-white mb-1.5">{ch.title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{ch.situation}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. MATURITY-GROUPED CAPABILITY MATRIX */}
      <section id="midmarket-capabilities" className="py-8 sm:py-10 bg-white border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-5">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#10B981] mb-1">
              10 Mid-Market Capabilities
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Grouped by Commercial Scaling Priority
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-6">
            {groups.map((grp) => {
              const items = data.capabilities.filter((c) => c.groupName === grp);
              return (
                <div key={grp} className="p-4 rounded-2xl bg-slate-50 border border-[#E2E8F0] space-y-2">
                  <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2563EB] pb-2 border-b border-slate-200">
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
                            ? 'bg-[#2563EB] text-white border-[#2563EB]'
                            : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                        }`}
                      >
                        <span>{cap.title}</span>
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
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
              Build a Scalable Revenue Engine
            </h2>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Sales Acceleration', to: '/offerings/sales-acceleration' },
                { label: 'Revenue Operations', to: '/offerings/revenue-operations' },
                { label: 'GTM Transformation', to: '/offerings/gtm-transformation' }
              ].map((rel) => (
                <Link
                  key={rel.to}
                  to={rel.to}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] hover:border-[#2563EB] text-xs font-bold text-[#0F172A]"
                >
                  <Gauge className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>{rel.label}</span>
                </Link>
              ))}
            </div>
          </div>
          <Link
            to="/book-consultation"
            className="shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold transition-colors"
          >
            <span>Book Mid-Market Consultation</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

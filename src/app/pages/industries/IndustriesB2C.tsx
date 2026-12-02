import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, ShoppingBag, HeartPulse, TrendingUp } from 'lucide-react';
import { industriesB2CData } from '../../../data/industries/industriesB2CData';
import { useCapabilityHashNavigation } from '../../components/offerings/CapabilityExplorerUtils';
import { IndustryCapabilityShowcase } from '../../components/industries/IndustryCapabilityShowcase';

export default function IndustriesB2C() {
  const data = industriesB2CData;
  const { expandedCapId, setExpandedCapId } = useCapabilityHashNavigation(data);
  const activeIdx = Math.max(0, data.capabilities.findIndex((c) => c.id === expandedCapId));
  const selectedCap = data.capabilities[activeIdx] || data.capabilities[0];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. HERO: Turn Consumer Interest Into Lasting Customer Growth */}
      <section className="bg-slate-50 border-b border-[#E2E8F0] pt-20 pb-8 sm:pt-24 sm:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-4">
            <Link to="/industries" className="hover:text-[#020617] transition-colors">Industries</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-emerald-700 font-semibold">{data.title}</span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Consumer Demand &amp; Lifecycle Intelligence</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#020617] tracking-tight font-heading mb-4 leading-[1.12]">
                Turn Consumer Interest Into Lasting Customer Growth
              </h1>
              <p className="text-base sm:text-lg text-slate-600 mb-6 leading-relaxed">
                {data.description}
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="#b2c-capabilities"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold transition-all"
                >
                  <span>Explore Consumer Capabilities</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-slate-100 text-[#020617] border border-[#E2E8F0] text-sm font-bold transition-all"
                >
                  <span>Book Consultation</span>
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#020617] shadow-lg">
                <img
                  src="/images/industry-retail.png"
                  alt="Omnichannel consumer journey and conversion funnel visualization"
                  className="w-full h-auto aspect-video object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. UNDERSTAND CONSUMER BUYING BEHAVIOUR & CHANNELS */}
      <section className="py-8 sm:py-10 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3">
            <h2 className="text-2xl font-extrabold text-[#020617] font-heading">
              Connect Acquisition, Conversion &amp; Repeat Purchases
            </h2>
            {(data.challenges || []).map((ch) => (
              <div key={ch.id} className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0]">
                <h3 className="text-sm font-bold text-[#020617] mb-1">{ch.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{ch.situation}</p>
              </div>
            ))}
          </div>

          <div className="lg:col-span-7 p-5 rounded-2xl bg-[#020617] text-white border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#10B981]">
                Omnichannel Consumer Purchase Journey
              </span>
              <HeartPulse className="w-4 h-4 text-[#10B981]" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              {[
                { stage: '1. Discovery', note: 'Websites, social & campaign reach' },
                { stage: '2. Evaluation', note: 'Product trust, reviews & pricing' },
                { stage: '3. Purchase', note: 'Frictionless checkout & recovery' },
                { stage: '4. Post-Purchase', note: 'Service experience & repeat orders' }
              ].map((s) => (
                <div key={s.stage} className="p-3 rounded-xl bg-[#0F172A] border border-slate-800">
                  <div className="text-xs font-bold text-white">{s.stage}</div>
                  <div className="text-[11px] text-slate-400 mt-1">{s.note}</div>
                </div>
              ))}
            </div>
            <div className="p-3.5 rounded-xl bg-[#0F172A] border border-slate-800 flex items-center gap-3 text-xs text-slate-300">
              <TrendingUp className="w-4 h-4 text-[#2563EB] shrink-0" />
              <span>
                Aligning acquisition cost with first-order margin and repeat-purchase retention keeps consumer growth profitable.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HORIZONTAL PILL STRIP + FULL-WIDTH STAGE SHOWCASE */}
      <section id="b2c-capabilities" className="py-8 sm:py-10 bg-slate-50 border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-5">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-700 mb-1">
              10 Consumer-Facing Capabilities
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Explore B2C Growth Capabilities
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 mb-5">
            {data.capabilities.map((cap, i) => {
              const active = cap.id === selectedCap.id;
              return (
                <button
                  type="button"
                  key={cap.id}
                  id={cap.id}
                  onClick={() => setExpandedCapId(cap.id)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer scroll-mt-28 flex flex-col justify-between gap-1 ${
                    active
                      ? 'bg-[#020617] text-white border-[#020617] shadow-sm'
                      : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-emerald-500'
                  }`}
                >
                  <span className={`text-[10px] font-mono font-bold ${active ? 'text-[#10B981]' : 'text-slate-400'}`}>
                    STEP {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="text-xs font-bold leading-snug">{cap.title}</span>
                </button>
              );
            })}
          </div>

          <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E2E8F0] shadow-xs">
            <div className="mb-4 pb-3 border-b border-slate-100">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-700 mb-1">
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
      <section className="py-8 sm:py-10 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading mb-2">
              Explore Consumer Growth Opportunities
            </h2>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Demand Engineering', to: '/offerings/demand-engineering' },
                { label: 'Customer Growth', to: '/offerings/customer-growth' },
                { label: 'Growth Intelligence', to: '/offerings/growth-intelligence' }
              ].map((rel) => (
                <Link
                  key={rel.to}
                  to={rel.to}
                  className="px-3 py-1.5 rounded-lg bg-slate-50 border border-[#E2E8F0] hover:border-[#2563EB] text-xs font-bold text-[#0F172A]"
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
            <span>Book B2C Consultation</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, Rocket, CheckCircle2 } from 'lucide-react';
import { industriesStartupsData } from '../../../data/industries/industriesStartupsData';
import { useCapabilityHashNavigation } from '../../components/offerings/CapabilityExplorerUtils';
import { IndustryCapabilityShowcase } from '../../components/industries/IndustryCapabilityShowcase';

export default function IndustriesStartups() {
  const data = industriesStartupsData;
  const { expandedCapId, setExpandedCapId } = useCapabilityHashNavigation(data);

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. HERO: Turn Your Market Opportunity Into a Repeatable Sales Engine */}
      <section className="bg-[#020617] text-white pt-20 pb-8 sm:pt-24 sm:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
            <Link to="/industries" className="hover:text-white transition-colors">Industries</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#10B981] font-semibold">{data.title}</span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[#10B981] font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <Rocket className="w-3.5 h-3.5" />
                <span>From Market Validation to Scalable Commercial Growth</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight font-heading mb-4 leading-[1.12]">
                Turn Your Market Opportunity Into a Repeatable Sales Engine
              </h1>
              <p className="text-base sm:text-lg text-slate-300 mb-6 leading-relaxed">
                {data.description}
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="#startup-capabilities"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-[#020617] text-sm font-bold transition-all"
                >
                  <span>Explore Startup Capabilities</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white border border-slate-700 text-sm font-bold transition-all"
                >
                  <span>Book Founder Strategy Session</span>
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-slate-800 bg-[#0F172A] shadow-2xl">
                <img
                  src="/images/hero-data-intelligence.png"
                  alt="Startup zero-to-one commercial growth and market validation pathway"
                  className="w-full h-auto aspect-video object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. THE 5-STAGE STARTUP COMMERCIAL JOURNEY */}
      <section className="py-8 sm:py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-5">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              Startup Commercial Journey
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Idea → Market Validation → First Customers → Repeatable Sales → Scale
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
            {[
              { stage: '1. Idea & ICP', detail: 'Define the specific buyer segment and urgent problem.' },
              { stage: '2. Market Validation', detail: 'Test buyer willingness to pay before scaling spend.' },
              { stage: '3. First Customers', detail: 'Win initial design partners and paid pilots.' },
              { stage: '4. Repeatable Sales', detail: 'Transition from founder selling to team playbooks.' },
              { stage: '5. Scale', detail: 'Prove cohort retention, CAC payback, and traction.' }
            ].map((s) => (
              <div key={s.stage} className="p-4 rounded-xl bg-white border border-[#E2E8F0]">
                <div className="text-xs font-bold text-[#2563EB] mb-1">{s.stage}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{s.detail}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 p-5 rounded-2xl bg-white border border-[#E2E8F0] space-y-2.5">
              <h3 className="text-base font-extrabold text-[#020617] font-heading">
                Common Early-Stage Traps
              </h3>
              {(data.challenges || []).map((ch) => (
                <div key={ch.id} className="p-3 rounded-xl bg-slate-50 border border-[#E2E8F0]">
                  <div className="text-xs font-bold text-[#020617]">{ch.title}</div>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">{ch.situation}</p>
                </div>
              ))}
            </div>
            <div className="lg:col-span-6 p-5 rounded-2xl bg-[#0F172A] text-white border border-slate-800 space-y-2.5">
              <h3 className="text-base font-extrabold text-white font-heading">
                Moving Beyond Founder-Led Sales
              </h3>
              {[
                'Capture discovery questions, buyer objections, and pricing signals from early founder calls.',
                'Establish lightweight CRM stages and funnel telemetry before hiring the first sales reps.',
                'Document cohort retention and payback evidence to support seed-to-growth fundraising.'
              ].map((pt, i) => (
                <div key={i} className="p-3 rounded-xl bg-[#020617] border border-slate-800 flex items-start gap-2.5 text-xs text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. IN-PLACE 2-COLUMN EXPANDABLE CAPABILITY CARDS (NO LEFT/RIGHT SPLIT) */}
      <section id="startup-capabilities" className="py-8 sm:py-10 bg-white border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-5">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#10B981] mb-1">
              10 Startup &amp; Scaleup Capabilities
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Explore Startup Validation &amp; Growth Capabilities
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.capabilities.map((cap, idx) => {
              const isOpen = cap.id === expandedCapId;
              return (
                <div
                  key={cap.id}
                  id={cap.id}
                  className={`rounded-2xl border transition-all scroll-mt-28 ${
                    isOpen ? 'md:col-span-2 border-[#2563EB] bg-white shadow-sm' : 'border-[#E2E8F0] bg-slate-50/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedCapId(isOpen ? '' : cap.id)}
                    aria-expanded={isOpen}
                    className="w-full text-left p-4 sm:p-5 flex items-start justify-between gap-4 cursor-pointer"
                  >
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-700">
                        {cap.groupName}
                      </span>
                      <h3 className="text-base font-extrabold text-[#020617] font-heading mt-0.5">{cap.title}</h3>
                      <p className="text-xs text-slate-600 mt-1">{cap.shortSummary}</p>
                    </div>
                    <ChevronRight
                      className={`w-5 h-5 shrink-0 mt-1 transition-transform ${
                        isOpen ? 'rotate-90 text-[#2563EB]' : 'text-slate-400'
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-slate-100">
                      <IndustryCapabilityShowcase cap={cap} index={idx} allCapabilities={data.capabilities} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. CONTEXTUAL CTA */}
      <section className="py-8 sm:py-10 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading mb-2">
              Validate Your Commercial Growth Strategy
            </h2>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Profit Pool Discovery', to: '/offerings/profit-pool-discovery' },
                { label: 'Demand Engineering', to: '/offerings/demand-engineering' },
                { label: 'GTM Transformation', to: '/offerings/gtm-transformation' }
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
            <span>Book Startup Consultation</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

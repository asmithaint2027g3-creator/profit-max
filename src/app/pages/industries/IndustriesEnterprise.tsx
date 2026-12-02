import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, ChevronRight, Globe, Layers, ShieldCheck } from 'lucide-react';
import { industriesEnterpriseData } from '../../../data/industries/industriesEnterpriseData';
import { useCapabilityHashNavigation } from '../../components/offerings/CapabilityExplorerUtils';
import { IndustryCapabilityShowcase } from '../../components/industries/IndustryCapabilityShowcase';

export default function IndustriesEnterprise() {
  const data = industriesEnterpriseData;
  const { expandedCapId, setExpandedCapId } = useCapabilityHashNavigation(data);

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. HERO: Align Global Operations Around Commercial Growth */}
      <section className="bg-[#0F172A] text-white pt-20 pb-8 sm:pt-24 sm:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
            <Link to="/industries" className="hover:text-white transition-colors">Industries</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#10B981] font-semibold">{data.title}</span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[#10B981] font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <Building2 className="w-3.5 h-3.5" />
                <span>Global Enterprise Commercial Orchestration</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight font-heading mb-4 leading-[1.12]">
                Align Global Operations Around Commercial Growth
              </h1>
              <p className="text-base sm:text-lg text-slate-300 mb-6 leading-relaxed">
                {data.description}
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="#enterprise-capabilities"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold transition-all"
                >
                  <span>Inspect Enterprise Capabilities</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#020617] hover:bg-slate-900 text-white border border-slate-700 text-sm font-bold transition-all"
                >
                  <span>Discuss Global Transformation</span>
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-slate-800 bg-[#020617] shadow-2xl">
                <img
                  src="/images/hero-end-to-end-transformation.png"
                  alt="Global enterprise multi-business-unit commercial operating model"
                  className="w-full h-auto aspect-video object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. GLOBAL COMMERCIAL OPERATING MODEL */}
      <section className="py-8 sm:py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-5">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              Global Commercial Operating Model
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Coordinate Headquarters, Regions, Business Units &amp; Commercial Leadership
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-6">
            {[
              { title: 'Multi-BU Alignment', desc: 'Coordinate account ownership and cross-sell across separate divisions.', icon: Building2 },
              { title: 'Procurement Readiness', desc: 'Pre-clear security, legal, and compliance reviews before late-stage delays.', icon: ShieldCheck },
              { title: 'Regional Pricing Control', desc: 'Govern regional pricing corridors and multi-currency margin guardrails.', icon: Globe },
              { title: 'Standardized RevOps', desc: 'Unify multi-CRM data schemas into consistent executive telemetry.', icon: Layers }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="p-4 rounded-xl bg-[#020617] text-white border border-slate-800">
                  <Icon className="w-4 h-4 text-[#10B981] mb-2" />
                  <div className="text-xs font-bold mb-1">{item.title}</div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(data.challenges || []).map((ch) => (
              <div key={ch.id} className="p-4 rounded-xl bg-white border border-[#E2E8F0]">
                <h3 className="text-sm font-bold text-[#020617] mb-1.5">{ch.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{ch.situation}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. FULL-WIDTH ACCORDION CAPABILITY EXPLORER (DISTINCT FROM B2B GRID) */}
      <section id="enterprise-capabilities" className="py-8 sm:py-10 bg-white border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-5">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#10B981] mb-1">
              10 Enterprise Capabilities
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Explore Global Enterprise Commercial Capabilities
            </h2>
          </div>

          <div className="space-y-3">
            {data.capabilities.map((cap, idx) => {
              const isOpen = cap.id === expandedCapId;
              return (
                <div
                  key={cap.id}
                  id={cap.id}
                  className={`rounded-2xl border transition-all scroll-mt-28 ${
                    isOpen ? 'border-[#2563EB] bg-white shadow-sm' : 'border-[#E2E8F0] bg-slate-50/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedCapId(isOpen ? '' : cap.id)}
                    aria-expanded={isOpen}
                    className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#2563EB]">
                        {cap.groupName}
                      </span>
                      <h3 className="text-base font-extrabold text-[#020617] font-heading">{cap.title}</h3>
                      <p className="text-xs text-slate-600 mt-0.5">{cap.shortSummary}</p>
                    </div>
                    <ChevronRight
                      className={`w-5 h-5 shrink-0 transition-transform ${
                        isOpen ? 'rotate-90 text-[#2563EB]' : 'text-slate-400'
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-3 border-t border-slate-100">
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
              Discuss Global Commercial Transformation
            </h2>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Revenue Operations', to: '/offerings/revenue-operations' },
                { label: 'GTM Transformation', to: '/offerings/gtm-transformation' },
                { label: 'AI Trust & Governance', to: '/offerings/ai-trust-governance' }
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
            <span>Schedule Executive Consultation</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

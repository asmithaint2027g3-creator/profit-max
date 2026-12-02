import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, Target, Users, Layers, TrendingUp } from 'lucide-react';
import { industriesB2BData } from '../../../data/industries/industriesB2BData';
import { useCapabilityHashNavigation } from '../../components/offerings/CapabilityExplorerUtils';
import { IndustryCapabilityShowcase } from '../../components/industries/IndustryCapabilityShowcase';

export default function IndustriesB2B() {
  const data = industriesB2BData;
  const { expandedCapId, setExpandedCapId } = useCapabilityHashNavigation(data);
  const activeIdx = Math.max(0, data.capabilities.findIndex((c) => c.id === expandedCapId));
  const selectedCap = data.capabilities[activeIdx] || data.capabilities[0];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. HERO: Build Stronger B2B Revenue Relationships */}
      <section className="bg-[#020617] text-white pt-20 pb-8 sm:pt-24 sm:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
            <Link to="/industries" className="hover:text-white transition-colors">Industries</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-blue-400 font-semibold">{data.title}</span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <Target className="w-3.5 h-3.5" />
                <span>Enterprise Deal Intelligence &amp; Complex Revenue Architecture</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight font-heading mb-4 leading-[1.12]">
                Build Stronger B2B Revenue Relationships
              </h1>
              <p className="text-base sm:text-lg text-slate-300 mb-6 leading-relaxed">
                {data.description}
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="#b2b-capabilities"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold transition-all"
                >
                  <span>Explore B2B Capabilities</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white border border-slate-700 text-sm font-bold transition-all"
                >
                  <span>Book Consultation</span>
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-slate-800 bg-[#0F172A] shadow-2xl">
                <img
                  src="/images/hero-profit-pool.png"
                  alt="Enterprise B2B buying committee and account relationship network"
                  className="w-full h-auto aspect-video object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. UNDERSTAND THE B2B BUYING JOURNEY */}
      <section className="py-8 sm:py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-5">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              B2B Buying Journey
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              How Enterprise B2B Deals Actually Progress
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {[
              { step: 'Target Account', note: 'Identify ICP fit & triggers' },
              { step: 'Stakeholder Discovery', note: 'Map decision roles early' },
              { step: 'Engagement', note: 'Relevant multi-thread outreach' },
              { step: 'Evaluation', note: 'Technical & business validation' },
              { step: 'Negotiation', note: 'Value-aligned contract terms' },
              { step: 'Purchase & Expansion', note: 'Onboarding & multi-year growth' }
            ].map((item, idx) => (
              <div key={item.step} className="p-3.5 rounded-xl bg-white border border-[#E2E8F0]">
                <div className="text-[10px] font-mono font-bold text-[#10B981] mb-1">STAGE {idx + 1}</div>
                <div className="text-xs font-bold text-[#020617]">{item.step}</div>
                <p className="text-[11px] text-slate-600 mt-1 leading-snug">{item.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. WHY B2B DEALS BECOME DIFFICULT & BUYING COMMITTEE */}
      <section className="py-8 sm:py-10 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-2xl font-extrabold text-[#020617] font-heading">
              Why B2B Deals Become Difficult
            </h2>
            {(data.challenges || []).map((ch) => (
              <div key={ch.id} className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0]">
                <h3 className="text-sm font-bold text-[#020617] mb-1">{ch.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{ch.situation}</p>
              </div>
            ))}
          </div>
          <div className="lg:col-span-5 p-5 rounded-2xl bg-[#020617] text-white border border-slate-800 space-y-3">
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#10B981] flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              <span>Inside Complex Buying Decisions</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Four distinct groups shape almost every high-value B2B agreement. Missing any one of them creates late-stage stalls.
            </p>
            <div className="space-y-2">
              {[
                { role: 'Economic Buyers', desc: 'Approve budget based on margin, payback, and strategic priority.' },
                { role: 'Technical Champions', desc: 'Validate security, data integration, and operational fit.' },
                { role: 'Operations Teams', desc: 'Assess day-to-day workflow impact and team adoption.' },
                { role: 'Procurement & Legal', desc: 'Govern contract structure, compliance, and risk terms.' }
              ].map((r) => (
                <div key={r.role} className="p-3 rounded-xl bg-[#0F172A] border border-slate-800">
                  <div className="text-xs font-bold text-white">{r.role}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{r.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. VISUAL CAPABILITY ARCHITECTURE (2x5 CARD GRID + FULL-WIDTH DETAIL BELOW) */}
      <section id="b2b-capabilities" className="py-8 sm:py-10 bg-slate-50 border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
            <div>
              <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
                10 Specialized B2B Capabilities
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
                Select a Capability to Inspect Its Business Architecture
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 mb-6">
            {data.capabilities.map((cap) => {
              const active = cap.id === selectedCap.id;
              return (
                <button
                  type="button"
                  key={cap.id}
                  id={cap.id}
                  onClick={() => setExpandedCapId(cap.id)}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer scroll-mt-28 flex flex-col justify-between gap-1.5 ${
                    active
                      ? 'bg-[#020617] text-white border-[#020617] shadow-md'
                      : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  <span className={`text-[10px] font-mono uppercase ${active ? 'text-[#10B981]' : 'text-slate-400'}`}>
                    {cap.groupName}
                  </span>
                  <span className="text-xs font-bold leading-snug">{cap.title}</span>
                </button>
              );
            })}
          </div>

          <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E2E8F0] shadow-xs">
            <div className="mb-4 pb-3 border-b border-slate-100">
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

      {/* 5. RELATED OFFERINGS & CONTEXTUAL CTA */}
      <section className="py-8 sm:py-10 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading mb-2">
              Explore Your Enterprise Revenue Opportunities
            </h2>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Demand Engineering', to: '/offerings/demand-engineering' },
                { label: 'Sales Acceleration', to: '/offerings/sales-acceleration' },
                { label: 'Revenue Operations', to: '/offerings/revenue-operations' }
              ].map((rel) => (
                <Link
                  key={rel.to}
                  to={rel.to}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-[#E2E8F0] hover:border-[#2563EB] text-xs font-bold text-[#0F172A]"
                >
                  <Layers className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>{rel.label}</span>
                </Link>
              ))}
            </div>
          </div>
          <Link
            to="/book-consultation"
            className="shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold transition-colors"
          >
            <span>Book B2B Consultation</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

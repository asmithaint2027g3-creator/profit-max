import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
  Users
} from 'lucide-react';
import { salesAccelerationData } from '../../../data/offerings/salesAccelerationData';
import { submenuKpisById } from '../../../data/offerings/submenuKpis';
import OfferingsIntakeForm from '../../components/forms/OfferingsIntakeForm';
import { CategoryUsersAndKpis } from '../../components/offerings/CapabilityExplorerUtils';

const PIPELINE_STAGES = [
  {
    step: '01',
    title: 'Qualification',
    gate: 'Verified ICP fit & pain urgency'
  },
  {
    step: '02',
    title: 'Discovery & Proof',
    gate: 'Quantified business case & scope'
  },
  {
    step: '03',
    title: 'Buying Committee',
    gate: 'Multi-threaded sponsor alignment'
  },
  {
    step: '04',
    title: 'Commercial Case',
    gate: 'ROI validation & pricing guardrails'
  },
  {
    step: '05',
    title: 'Contract Close',
    gate: 'Security, legal & procurement sign-off'
  }
];

const STAKEHOLDER_ROLES = [
  {
    role: 'Economic Buyer (CRO / CFO / VP)',
    concern: 'Capital return, margin impact, and strategic alignment.',
    enablement: 'Quantified business cases and clear ROI framing.'
  },
  {
    role: 'Internal Champion (Director / VP)',
    concern: 'Solving operational bottlenecks without political risk.',
    enablement: 'Internal executive briefs and stakeholder alignment.'
  },
  {
    role: 'Technical & Security Evaluators',
    concern: 'Integration effort, data privacy, and reliability.',
    enablement: 'Streamlined security docs and architecture validation.'
  },
  {
    role: 'Procurement & Legal Review',
    concern: 'Contract terms, pricing governance, and speed.',
    enablement: 'Clear pricing guardrails and automated proposal rooms.'
  }
];

export default function SalesAcceleration() {
  const data = salesAccelerationData;
  const location = useLocation();

  useEffect(() => {
    document.title = `${data.title} | ProfitMachines Offerings`;
    if (location.hash) {
      const id = location.hash.replace(/^#/, '');
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.hash, data.title]);

  return (
    <div className="min-h-screen bg-white text-[#0F172A] font-sans">
      {/* SECTION 01 – SPLIT-SCREEN PIPELINE HERO + KPI STRIP */}
      <section
        id="sales-intelligence"
        className="bg-white pt-16 pb-8 sm:pt-20 sm:pb-10 border-b border-[#E2E8F0]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link to="/offerings" className="hover:text-[#2563EB] transition-colors">
              Offerings
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[#2563EB] font-bold">{data.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-[11px] font-bold uppercase tracking-wider">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Sales Command &amp; Deal Execution</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#020617] tracking-tight font-heading leading-[1.1]">
                Advance Complex Deals With Clarity and Execution Discipline.
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Improve sales execution, opportunity conversion, and deal progression across
                multi-stakeholder enterprise buying committees.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  <span>Book Consultation</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#capabilities"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-[#020617] border border-[#E2E8F0] text-xs sm:text-sm font-bold transition-colors"
                >
                  <span>Explore Sales Capabilities</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-3">
              <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-sm bg-slate-50 p-2.5 sm:p-3 aspect-[16/9]">
                <img
                  src="/images/offerings/sales-acceleration.jpg"
                  alt="Enterprise sales pipeline progression and buying committee alignment"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* 4-Card Executive Sales KPI Strip (Exact Approved keyStats) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-bold uppercase tracking-wider text-[#2563EB]">
                Sales Performance Indicators
              </span>
              <span></span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {data.keyStats.map((stat) => (
                <div
                  key={stat.label}
                  className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0] border-t-2 border-t-[#2563EB] flex flex-col justify-between gap-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#020617]">{stat.label}</span>
                    <BarChart3 className="w-4 h-4 text-[#2563EB]" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-[#2563EB] tracking-tight">
                    {stat.metric}
                  </div>
                  <p className="text-xs text-slate-600 leading-snug">{stat.context}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02 – HORIZONTAL 5-STAGE SALES JOURNEY */}
      <section id="deal-lifecycle" className="py-7 sm:py-8 bg-slate-50/70 border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
                Horizontal Sales Journey
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading mt-0.5">
                From Lead Qualification to Contract Close
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {PIPELINE_STAGES.map((st, idx) => (
              <div
                key={st.step}
                className="p-4 rounded-xl bg-white border border-[#E2E8F0] flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-[#2563EB] text-white text-[10px] font-bold">
                    STAGE {st.step}
                  </span>
                  {idx < PIPELINE_STAGES.length - 1 && (
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 hidden lg:block" />
                  )}
                </div>
                <div className="text-sm font-extrabold text-[#020617] font-heading">{st.title}</div>
                <p className="text-xs text-slate-600 leading-snug">{st.gate}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 03 – BUYING COMMITTEE MATRIX + DEAL FRICTION */}
      <section id="buying-committee" className="py-8 bg-white border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left 7 cols: 4 Buying Committee Stakeholder Cards */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                <Users className="w-4 h-4" />
                <span>Buying Committee Alignment</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STAKEHOLDER_ROLES.map((item) => (
                  <div
                    key={item.role}
                    className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0] space-y-1.5"
                  >
                    <h3 className="text-sm font-extrabold text-[#020617] font-heading">
                      {item.role}
                    </h3>
                    <p className="text-xs text-slate-600 leading-snug">{item.concern}</p>
                    <div className="text-[11px] font-semibold text-[#2563EB] pt-1">
                      Enablement: {item.enablement}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right 5 cols: 3 Concise Deal Friction Signals */}
            <div id="deal-risk" className="lg:col-span-5 rounded-2xl bg-slate-50 border border-[#E2E8F0] p-5 space-y-3 flex flex-col justify-between scroll-mt-24">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                <AlertCircle className="w-4 h-4 text-[#2563EB]" />
                <span>Deal Friction Signals</span>
              </div>
              <div className="space-y-2.5">
                {data.challenges.map((ch) => (
                  <div key={ch.id} className="p-3 rounded-xl bg-white border border-[#E2E8F0] space-y-1">
                    <div className="text-xs font-extrabold text-[#020617]">{ch.title}</div>
                    <p className="text-[11px] text-slate-600 leading-snug">{ch.commercialConsequence}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 04 – COMPACT SALES EXECUTION CAPABILITIES (SIDEBAR INDEX + CONCISE CARDS) */}
      <section id="capabilities" className="py-8 sm:py-10 bg-slate-50/70 border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
              Ten Sales Execution Capabilities
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading mt-0.5">
              Deal Intelligence, Enablement &amp; Velocity Controls
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Quick-Jump Navigation List */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24 rounded-2xl bg-white border border-[#E2E8F0] p-3 space-y-1">
              {data.capabilities.map((cap, idx) => (
                <a
                  key={cap.id}
                  href={`#${cap.id}`}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-blue-50 text-xs font-bold text-[#020617] hover:text-[#2563EB] transition-colors"
                >
                  <span className="truncate">
                    <span className="text-[#2563EB] mr-2">{String(idx + 1).padStart(2, '0')}</span>
                    {cap.title}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </a>
              ))}
            </aside>

            {/* Right Concise Capability Cards (No Detailed Step Essays) */}
            <div className="lg:col-span-8 space-y-3.5">
              {data.capabilities.map((cap, idx) => {
                const kpiList = submenuKpisById[cap.id] || [];
                return (
                  <article
                    key={cap.id}
                    id={cap.id}
                    className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-3.5 scroll-mt-24 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#2563EB] text-white text-[11px] font-bold">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                          {cap.groupName}
                        </span>
                      </div>
                      {cap.relatedCapabilities[0] && (
                        <Link
                          to={cap.relatedCapabilities[0].path}
                          className="text-[11px] font-bold text-[#2563EB] hover:underline inline-flex items-center gap-1"
                        >
                          <span>{cap.relatedCapabilities[0].name}</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}
                    </div>

                    <div>
                      <h3 className="text-lg font-extrabold text-[#020617] font-heading">
                        {cap.title}
                      </h3>
                      <p className="text-xs sm:text-[13px] text-slate-600 mt-1 leading-relaxed">
                        {cap.shortSummary}
                      </p>
                    </div>

                    {/* Deliverables */}
                    <div className="flex flex-wrap gap-2">
                      {cap.deliverables.map((del) => (
                        <span
                          key={del}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-[#E2E8F0] text-[11px] font-semibold text-[#020617]"
                        >
                          <CheckCircle2 className="w-3 h-3 text-[#2563EB] shrink-0" />
                          <span>{del}</span>
                        </span>
                      ))}
                    </div>

                    {/* KPI Value Cards */}
                    {kpiList.length > 0 && (
                      <div className="pt-2.5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {kpiList.slice(0, 3).map((kpi, kIdx) => (
                          <div
                            key={kIdx}
                            className="p-2.5 rounded-xl bg-slate-50 border border-[#E2E8F0] flex items-center justify-between gap-2"
                          >
                            <span className="text-[11px] font-bold text-[#020617] leading-tight">
                              {kpi.name}
                            </span>
                            <span className="text-sm font-extrabold text-[#2563EB] shrink-0">
                              {kpi.illustrativeValue}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 05 – CORE KPIS & CONSULTATION */}
      <section className="py-8 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <CategoryUsersAndKpis data={data} theme="light" layoutStyle="grouped-cards" />
        </div>
      </section>

      <section id="performance" className="py-9 bg-slate-50/70 scroll-mt-24">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-5">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading mb-2">
            Accelerate Deal Velocity &amp; Win Rates
          </h2>
          <p className="text-sm text-slate-600">
            Schedule a diagnostic review of your opportunity pipeline, stage gates, and forecast
            reliability.
          </p>
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <OfferingsIntakeForm pageContext={data.title} defaultObjective={data.title} />
        </div>
      </section>
    </div>
  );
}

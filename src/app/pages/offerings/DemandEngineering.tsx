import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Target,
  Zap
} from 'lucide-react';
import { demandEngineeringData } from '../../../data/offerings/demandEngineeringData';
import { submenuKpisById } from '../../../data/offerings/submenuKpis';
import OfferingsIntakeForm from '../../components/forms/OfferingsIntakeForm';
import { CategoryUsersAndKpis } from '../../components/offerings/CapabilityExplorerUtils';

const JOURNEY_STAGES = [
  {
    num: '01',
    stage: 'Target Account Selection',
    question: 'Which accounts match our highest-value buyer profile?',
    action: 'Align sales and marketing around a shared target account list ranked by fit and timing.',
    output: 'Audited ICP & Target Account Tiering'
  },
  {
    num: '02',
    stage: 'Intent Signal Capture',
    question: 'Which target accounts are actively researching our problem space?',
    action: 'Combine first-party engagement with external buying signals to surface active demand early.',
    output: 'Prioritized Account Intent Queue'
  },
  {
    num: '03',
    stage: 'Multi-Channel Engagement',
    question: 'How do we reach buying committees with relevant commercial proof?',
    action: 'Coordinate tailored messaging across executive outreach, digital touchpoints, and content paths.',
    output: 'Coordinated Account-Based Campaigns'
  },
  {
    num: '04',
    stage: 'Qualification & Routing',
    question: 'How do we ensure only sales-ready opportunities reach account executives?',
    action: 'Apply consistent qualification thresholds and automated SLA routing with full account context.',
    output: 'Qualified Sales Pipeline'
  }
];

const ICP_TIERS = [
  {
    tier: 'Tier 1 — High-Touch ABM',
    fit: 'Exact ICP & multi-stakeholder buying committee',
    motion: '1:1 executive outreach, bespoke value briefs, and synchronized SDR + paid touches.'
  },
  {
    tier: 'Tier 2 — Scaled Digital',
    fit: 'Strong firmographic & technographic match',
    motion: 'Clustered persona campaigns, intent-triggered sequences, and mid-funnel proof.'
  },
  {
    tier: 'Tier 3 — Programmatic Inbound',
    fit: 'Broad category interest requiring qualification',
    motion: 'Automated enrichment, ICP scoring filter, and structured nurture until readiness.'
  }
];

export default function DemandEngineering() {
  const data = demandEngineeringData;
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
      {/* SECTION 01 – BOLD CAMPAIGN INTELLIGENCE HERO (CLEAN WHITE) */}
      <section
        id="demand-ecosystem"
        className="bg-white pt-16 pb-8 sm:pt-20 sm:pb-10 border-b border-[#E2E8F0]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-4">
            <Link to="/offerings" className="hover:text-[#2563EB] transition-colors">
              Offerings
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[#2563EB] font-bold">{data.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-[11px] font-bold uppercase tracking-wider">
                <Zap className="w-3.5 h-3.5" />
                <span>Demand Ecosystem &amp; Pipeline Generation</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#020617] tracking-tight font-heading leading-[1.1]">
                Build Predictable, Qualified Pipeline From Target Accounts.
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Identify potential buyers, create focused demand across buying committees, and
                convert active intent into sales-accepted pipeline.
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
                  href="#buyer-journey"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-[#020617] border border-[#E2E8F0] text-xs sm:text-sm font-bold transition-colors"
                >
                  <span>Explore Buyer Journey</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-sm bg-slate-50 p-2.5 sm:p-3 aspect-[16/9]">
                <img
                  src="/images/offerings/demand-engineering.jpg"
                  alt="Demand generation and multi-channel pipeline orchestration workflow"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02 – BUSINESS CHALLENGES & EXECUTIVE KPI HIGHLIGHTS */}
      <section className="py-7 sm:py-8 bg-slate-50/70 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left: Business Challenges Panel */}
            <div className="lg:col-span-6 rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-3 flex flex-col justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                <AlertTriangle className="w-4 h-4 text-[#2563EB]" />
                <span>Business Challenges</span>
              </div>
              <div className="space-y-2.5 flex-1 flex flex-col justify-between">
                {data.challenges.map((ch) => (
                  <div key={ch.id} className="p-3.5 rounded-xl bg-slate-50 border border-[#E2E8F0] space-y-1">
                    <div className="text-sm font-extrabold text-[#020617]">{ch.title}</div>
                    <p className="text-xs text-slate-600 leading-snug">{ch.situation}</p>
                    <div className="text-[11px] font-semibold text-[#2563EB]">
                      Decision: {ch.requiredExecutiveDecision}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: 4 Prominent Executive KPI Cards + Audience Card */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-3.5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                    Executive KPI Highlights
                  </span>
                  <span className="text-[11px] text-slate-500">
                    
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {data.keyStats.map((stat) => (
                    <div
                      key={stat.label}
                      className="p-4 rounded-2xl bg-white border border-[#E2E8F0] border-t-2 border-t-[#2563EB] flex flex-col justify-between gap-1.5 shadow-2xs"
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

              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E2E8F0] space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                  Built For Commercial Leadership
                </div>
                <div className="text-xs text-slate-700 leading-relaxed">
                  <strong className="text-[#020617]">Primary:</strong> {data.targetAudience.primary}
                </div>
                <div className="text-xs text-slate-700 leading-relaxed">
                  <strong className="text-[#020617]">Executive Alignment:</strong>{' '}
                  {data.targetAudience.executives}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 03 – VISUAL DEMAND GENERATION ENGINE (CLEAN WHITE) */}
      <section
        id="buyer-journey"
        className="py-8 bg-white border-b border-[#E2E8F0] scroll-mt-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="max-w-3xl space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
              Demand Generation Engine
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Connect Audience, Intent, Campaigns &amp; Qualified Pipeline
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Instead of measuring demand by raw lead volume, we synchronize targeting, intent
              scoring, and multi-channel execution around sales-accepted opportunities.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {JOURNEY_STAGES.map((st) => (
              <div
                key={st.num}
                className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0] flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-[#2563EB]">STAGE {st.num}</span>
                  <h3 className="text-sm font-extrabold text-[#020617] font-heading">{st.stage}</h3>
                  <p className="text-xs text-[#2563EB] font-semibold">{st.question}</p>
                  <p className="text-xs text-slate-600 leading-snug">{st.action}</p>
                </div>
                <div className="pt-2 border-t border-slate-200 text-[11px] font-bold text-[#020617]">
                  Output: <span className="text-[#2563EB]">{st.output}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 04 – ICP & AUDIENCE SEGMENTATION MATRIX */}
      <section id="icp-targeting" className="py-8 bg-slate-50/70 border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
              Audience Segmentation Matrix
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading mt-0.5">
              Precision ICP Tiering &amp; Channel Alignment
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {ICP_TIERS.map((tier) => (
              <div
                key={tier.tier}
                className="p-5 rounded-2xl bg-white border border-[#E2E8F0] border-t-2 border-t-[#2563EB] space-y-2"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold text-[#020617] font-heading">
                    {tier.tier}
                  </h3>
                  <Target className="w-4 h-4 text-[#2563EB]" />
                </div>
                <div className="text-xs font-semibold text-[#2563EB]">{tier.fit}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{tier.motion}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 05 – ALL 10 DEMAND ENGINEERING CAPABILITIES */}
      <section id="campaigns" className="py-9 bg-white border-b border-[#E2E8F0] scroll-mt-24">
        <div id="capabilities" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 scroll-mt-24">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
                Ten Demand Engineering Capabilities
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading mt-0.5">
                Full-Funnel Audience, Intent &amp; Pipeline Solutions
              </h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {data.capabilities.map((cap, idx) => (
                <a
                  key={cap.id}
                  href={`#${cap.id}`}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-50 border border-[#E2E8F0] text-slate-700 hover:border-[#2563EB] hover:text-[#2563EB]"
                >
                  {String(idx + 1).padStart(2, '0')}. {cap.title}
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {data.capabilities.map((cap, idx) => {
              const kpiList = submenuKpisById[cap.id] || [];
              return (
                <article
                  key={cap.id}
                  id={cap.id}
                  className="rounded-2xl bg-slate-50/70 border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4 scroll-mt-24"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#2563EB] text-white text-[11px] font-bold">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                        {cap.groupName}
                      </span>
                    </div>

                    <h3 className="text-lg font-extrabold text-[#020617] font-heading">
                      {cap.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{cap.shortSummary}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-white border border-[#E2E8F0]">
                        <div className="text-[10px] font-bold uppercase text-[#2563EB] mb-1">
                          How It Works
                        </div>
                        <ul className="space-y-1 text-slate-700">
                          {cap.howItWorks.slice(0, 3).map((step, sIdx) => (
                            <li key={sIdx} className="leading-snug">
                              • {step}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-3 rounded-xl bg-white border border-[#E2E8F0]">
                        <div className="text-[10px] font-bold uppercase text-[#2563EB] mb-1">
                          Key Deliverables
                        </div>
                        <ul className="space-y-1 text-slate-700">
                          {cap.deliverables.map((del) => (
                            <li key={del} className="flex items-start gap-1.5 leading-snug">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                              <span>{del}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 space-y-2.5">
                    {kpiList.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {kpiList.slice(0, 3).map((kpi, kIdx) => (
                          <div
                            key={kIdx}
                            className="p-2.5 rounded-lg bg-white border border-[#E2E8F0] flex flex-col justify-between gap-1"
                          >
                            <span className="text-[11px] font-bold text-[#020617] leading-tight">
                              {kpi.name}
                            </span>
                            <span className="text-base font-extrabold text-[#2563EB]">
                              {kpi.illustrativeValue}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center justify-between text-[11px]">
                      {cap.relatedCapabilities[0] && (
                        <Link
                          to={cap.relatedCapabilities[0].path}
                          className="font-bold text-[#2563EB] hover:underline inline-flex items-center gap-1"
                        >
                          <span>{cap.relatedCapabilities[0].name}</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}
                      <span className="text-[10px] text-slate-400">
                        
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 06 – STRUCTURED DELIVERY (CLEAN WHITE) */}
      <section className="py-8 bg-slate-50/70 border-b border-[#E2E8F0]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="text-center space-y-1">
            <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
              Campaign Optimization &amp; Execution
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Structured <span className="text-[#2563EB]">Delivery</span>
            </h2>
          </div>
          <div className="space-y-2.5">
            {data.workflow.map((step) => (
              <div
                key={step.stepNumber}
                className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs"
              >
                <div className="flex items-start gap-4">
                  <span className="text-2xl font-extrabold text-[#2563EB] shrink-0">
                    {step.stepNumber}
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-base font-extrabold text-[#020617] font-heading">
                      {step.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{step.objective}</p>
                  </div>
                </div>
                <div className="text-xs font-bold text-[#2563EB] shrink-0 sm:text-right">
                  <div>{step.duration}</div>
                  <div className="text-[11px] text-slate-500 font-normal">
                    {step.outputDeliverable}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 07 – CORE KPIS & CONSULTATION */}
      <section className="py-8 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <CategoryUsersAndKpis data={data} theme="light" layoutStyle="grouped-cards" />
        </div>
      </section>

      <section id="performance" className="py-9 bg-slate-50/70 scroll-mt-24">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-5">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading mb-2">
            Build a Qualified Demand Engine
          </h2>
          <p className="text-sm text-slate-600">
            Discuss your target account list, buyer intent coverage, and pipeline conversion goals
            with our team.
          </p>
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <OfferingsIntakeForm pageContext={data.title} defaultObjective={data.title} />
        </div>
      </section>
    </div>
  );
}

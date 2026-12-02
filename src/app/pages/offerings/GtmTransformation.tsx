import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Layers,
  Target,
  TrendingUp,
  AlertTriangle,
  Milestone,
  Briefcase,
  Globe2,
  BarChart3,
} from 'lucide-react';
import { gtmTransformationData } from '../../../data/offerings/gtmTransformationData';
import { submenuKpisById } from '../../../data/offerings/submenuKpis';
import OfferingsIntakeForm from '../../components/forms/OfferingsIntakeForm';
import { CategoryUsersAndKpis } from '../../components/offerings/CapabilityExplorerUtils';

const EXECUTION_FRAMEWORK = [
  {
    step: '01',
    title: 'Market Selection',
    detail: 'Beachhead ICP scoring, segment economics & whitespace prioritization',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Territory & Capacity',
    detail: 'Role alignment, packaging tiers & value-based price realization',
    icon: Target,
  },
  {
    step: '03',
    title: 'Channel & Partner Mix',
    detail: 'Direct, partner-sourced & cross-border route-to-market design',
    icon: Globe2,
  },
  {
    step: '04',
    title: 'Commercial Governance',
    detail: 'Launch readiness, cross-functional handoffs & milestone cadence',
    icon: BarChart3,
  },
];

const OPERATING_PILLARS = [
  {
    code: 'PILLAR 01',
    title: 'ICP Alignment & Value Positioning',
    summary:
      'Concentrate commercial capacity on highest-win-rate buyer segments with differentiated executive narratives.',
    focus: ['Segment Prioritization', 'Value Proposition', 'Role Playbooks'],
  },
  {
    code: 'PILLAR 02',
    title: 'Product & Commercial Packaging',
    summary:
      'Restructure pricing tiers, packaging logic, and launch readiness so new offers capture full economic value.',
    focus: ['Commercial Packaging', 'Launch Readiness', 'Price Realization'],
  },
  {
    code: 'PILLAR 03',
    title: 'Channel & Market Entry Strategy',
    summary:
      'Architect capital-efficient direct, partner, and international expansion routes with clear unit economics.',
    focus: ['Partner Ecosystems', 'Market Entry', 'Cross-Border Scale'],
  },
  {
    code: 'PILLAR 04',
    title: 'Cross-Functional GTM Execution',
    summary:
      'Synchronize marketing, sales, and customer success operating models with bi-weekly governance checkpoints.',
    focus: ['Operating Model', 'Handoff Workflows', 'GTM Governance'],
  },
];

export default function GtmTransformation() {
  const data = gtmTransformationData;
  const heroImage = data.heroVisual?.imageSrc || '/images/hero-end-to-end-transformation.png';

  return (
    <div className="min-h-screen bg-white text-[#020617]">
      {/* 1. IMAGE-LEFT / CONTENT-RIGHT STRATEGIC EDITORIAL HERO */}
      <section className="relative bg-white border-b border-slate-200/80 pt-24 pb-14 lg:pt-28 lg:pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left: Framed Visual */}
            <div className="lg:col-span-6">
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 shadow-sm">
                <img
                  src={heroImage}
                  alt={data.heroVisual?.altText || 'GTM Transformation Strategic Architecture'}
                  className="w-full h-[300px] sm:h-[360px] lg:h-[400px] object-cover"
                />
                <div className="bg-white/95 backdrop-blur-sm border-t border-slate-200 px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#020617]">
                      {data.heroVisual?.badgeText || 'GTM Engine: Calibrated'}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-slate-600">
                    {data.pageNumber || 'OFFERING 05'} · 10 Core Capabilities
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Strategic Headline & CTAs */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-semibold uppercase tracking-wider mb-4">
                <Layers className="w-3.5 h-3.5" />
                <span>{data.eyebrow}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-[#020617] leading-[1.15] mb-4">
                {data.headlineHighlight}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-6">
                {data.description}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 mb-7">
                <a
                  href="#consultation-form"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm"
                >
                  <span>Request GTM Blueprint</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#capabilities-architecture"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white border border-slate-300 text-[#020617] text-sm font-semibold hover:bg-slate-50 transition-colors"
                >
                  <span>Explore 10 Capabilities</span>
                </a>
              </div>

              {data.targetAudience && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex items-start gap-3">
                  <Briefcase className="w-4 h-4 text-[#2563EB] mt-0.5 shrink-0" />
                  <div className="text-xs sm:text-sm text-slate-600 leading-snug">
                    <span className="font-semibold text-[#020617]">Built for: </span>
                    {data.targetAudience.primary}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. MARKET-TO-REVENUE EXECUTION FRAMEWORK & 4 OPERATING PILLARS */}
      <section className="bg-slate-50/70 border-b border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#2563EB] mb-1.5">
                Market-to-Revenue Execution Framework
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#020617]">
                From Strategic Positioning to Field Execution
              </h2>
            </div>
            <p className="text-sm text-slate-600 max-w-md">
              A synchronized four-stage architecture connecting market selection, commercial packaging, channel mix, and operating governance.
            </p>
          </div>

          {/* 4-Stage Visual Flow */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
            {EXECUTION_FRAMEWORK.map((stage, idx) => {
              const Icon = stage.icon;
              return (
                <div
                  key={stage.step}
                  className="relative bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100">
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="text-xs font-bold tracking-wider text-slate-400">
                        STAGE {stage.step}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-[#020617] mb-1.5">{stage.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{stage.detail}</p>
                  </div>
                  {idx < EXECUTION_FRAMEWORK.length - 1 && (
                    <div className="hidden lg:flex items-center justify-end mt-3 text-[#2563EB]">
                      <ArrowRight className="w-4 h-4 opacity-60" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* 4 Operating Pillars (All Visible, Zero Tabs) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
            {OPERATING_PILLARS.map((pillar) => (
              <div
                key={pillar.code}
                className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB]">
                    {pillar.code}
                  </span>
                  <h3 className="text-base font-bold text-[#020617] mt-1 mb-2">{pillar.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">{pillar.summary}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
                  {pillar.focus.map((item) => (
                    <span
                      key={item}
                      className="text-xs font-medium px-2.5 py-1 rounded-md bg-slate-50 text-slate-700 border border-slate-200/80"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. EXECUTIVE KPI HIGHLIGHTS + STRATEGIC CHALLENGES SPLIT */}
      <section className="bg-white border-b border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left 5 Cols: 2x2 Executive KPI Highlights (Compact, Zero Dead Space) */}
            <div className="lg:col-span-5 space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#2563EB] mb-1.5">
                  Executive Impact Benchmarks
                </p>
                <h2 className="text-2xl font-bold text-[#020617]">
                  Measurable GTM Velocity
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {data.keyStats.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        {stat.label}
                      </span>
                      <TrendingUp className="w-4 h-4 text-[#2563EB] shrink-0" />
                    </div>
                    <div className="text-2xl sm:text-3xl font-extrabold text-[#2563EB] tracking-tight mb-1.5">
                      {stat.metric}
                    </div>
                    <p className="text-xs text-slate-600 leading-snug">{stat.context}</p>
                  </div>
                ))}
              </div>
              {data.targetAudience?.executives && (
                <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB] mb-1">
                    Executive Mandate
                  </div>
                  <p className="text-xs sm:text-sm text-[#020617] leading-relaxed">
                    {data.targetAudience.executives}
                  </p>
                </div>
              )}
            </div>

            {/* Right 7 Cols: 3 Concise Strategic Challenges */}
            <div className="lg:col-span-7 space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#2563EB] mb-1.5">
                  Commercial Friction Solved
                </p>
                <h2 className="text-2xl font-bold text-[#020617]">
                  Why GTM Pivots Stall Without Execution Architecture
                </h2>
              </div>
              <div className="space-y-3.5">
                {data.challenges.map((challenge) => (
                  <div
                    key={challenge.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 p-2 rounded-lg bg-blue-50 text-[#2563EB] shrink-0">
                        <AlertTriangle className="w-4 h-4" />
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="text-base font-bold text-[#020617]">{challenge.title}</h3>
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {challenge.situation}
                        </p>
                        <p className="text-xs sm:text-sm text-[#020617] font-medium pt-1">
                          <span className="text-[#2563EB] font-semibold">Decision Required: </span>
                          {challenge.requiredExecutiveDecision}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. ALL 10 GTM CAPABILITIES (DIRECTLY VISIBLE, CONCISE, KPI CARDS, ZERO FORMULAS) */}
      <section id="capabilities-architecture" className="bg-slate-50/70 border-b border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#2563EB] mb-1.5">
              GTM Capability Architecture
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#020617] mb-2">
              10 Integrated Go-to-Market Capabilities
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Every capability pairs concrete commercial deliverables with executive KPI targets—ready for immediate field deployment.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {data.capabilities.map((cap, index) => {
              const capKpis = submenuKpisById[cap.id] || [];
              return (
                <div
                  key={cap.id}
                  id={cap.id}
                  className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between shadow-xs scroll-mt-24"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#2563EB] text-white text-xs font-bold shrink-0">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <h3 className="text-lg font-bold text-[#020617] leading-snug">
                          {cap.title}
                        </h3>
                      </div>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed mb-4">
                      {cap.shortSummary || cap.businessValue}
                    </p>

                    {cap.deliverables && cap.deliverables.length > 0 && (
                      <div className="mb-5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                          Key Deliverables
                        </div>
                        <ul className="space-y-1.5">
                          {cap.deliverables.map((deliv) => (
                            <li
                              key={deliv}
                              className="flex items-start gap-2 text-xs sm:text-sm text-slate-700"
                            >
                              <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                              <span>{deliv}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Capability KPI Value Cards (Zero Formulas) */}
                  {capKpis.length > 0 && (
                    <div className="pt-4 border-t border-slate-100">
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                          Key Performance Indicators
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {capKpis.map((kpi) => (
                          <div
                            key={kpi.name}
                            className="rounded-xl bg-slate-50 border border-slate-200/90 p-3.5 flex flex-col justify-between"
                          >
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5 leading-snug">
                              {kpi.name}
                            </div>
                            <div>
                              <div className="text-lg font-extrabold text-[#2563EB] leading-tight">
                                {kpi.illustrativeValue}
                              </div>
                              {kpi.unit && (
                                <div className="text-[11px] font-medium text-slate-500 mt-0.5">
                                  {kpi.unit}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. 4-PHASE STRATEGIC TRANSFORMATION ROADMAP */}
      <section className="bg-white border-b border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#2563EB] mb-1.5">
                Structured Rollout Cadence
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#020617]">
                4-Phase GTM Transformation Roadmap
              </h2>
            </div>
            <p className="text-sm text-slate-600 max-w-md">
              Sequenced execution milestones with executive decision gates from strategic assessment through live commercial governance.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
            {data.workflow.map((step) => (
              <div
                key={step.stepNumber}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-1 rounded-md bg-blue-50 text-[#2563EB] text-xs font-bold uppercase tracking-wider border border-blue-100">
                      {step.stepNumber} · {step.phase}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">{step.duration}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#020617] mb-2">{step.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">{step.objective}</p>
                </div>

                <div className="pt-3 border-t border-slate-200/80 flex items-start gap-2">
                  <Milestone className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                  <span className="text-xs font-semibold text-[#020617]">
                    {step.outputDeliverable}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. CORE KPIs & CONSULTATION INTAKE */}
      <section className="bg-slate-50/70 border-b border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <CategoryUsersAndKpis data={data} theme="light" layoutStyle="grouped-cards" />
        </div>
      </section>

      <section id="consultation-form" className="bg-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <OfferingsIntakeForm pageContext={data.title} defaultObjective={data.title} />
        </div>
      </section>
    </div>
  );
}

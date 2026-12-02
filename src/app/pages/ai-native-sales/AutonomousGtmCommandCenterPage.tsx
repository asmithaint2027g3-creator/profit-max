import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Gauge,
  Layers,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { page09AutonomousGtmCommandCenter } from './data/page09AutonomousGtmCommandCenter';

const FORECAST_SCENARIOS = [
  {
    id: 'conservative',
    label: 'Conservative Scenario',
    coverage: '2.6x Pipeline Coverage',
    capacityNote:
      'Assumes 14% longer enterprise procurement cycle; prioritizes high-intent renewal & expansion.',
    stackAction:
      'Pause low-converting outbound channels and reallocate SDR capacity to Tier-1 intent.',
  },
  {
    id: 'base',
    label: 'Base Operating Plan',
    coverage: '3.2x Pipeline Coverage',
    capacityNote:
      'Balanced territory quota attainment with 82% rep ramp readiness across regions.',
    stackAction:
      'Maintain automated enrichment + AI deal-slippage alerts across all active pods.',
  },
  {
    id: 'upside',
    label: 'Upside Acceleration',
    coverage: '3.9x Pipeline Coverage',
    capacityNote:
      'Captures partner co-sell momentum and multi-division enterprise expansion.',
    stackAction:
      'Activate autonomous prospecting scale-up in top 2 high-margin verticals.',
  },
];

export default function AutonomousGtmCommandCenterPage() {
  const data = page09AutonomousGtmCommandCenter;

  useEffect(() => {
    document.title = `${data.title} | AI-Native Sales | ProfitMachines`;
    window.scrollTo(0, 0);
  }, [data.title]);

  return (
    <div className="bg-white text-[#020617] font-sans">
      {/* 1. CLEAN WHITE HERO + ALL 3 FORECAST SCENARIOS VISIBLE */}
      <section className="bg-white pt-24 pb-12 lg:pt-28 lg:pb-14 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 text-xs text-slate-500 mb-6">
            <div className="flex items-center gap-2">
              <Link to="/ai-native-sales" className="hover:text-[#020617]">
                AI-Native Sales
              </Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-[#2563EB] font-semibold">{data.title}</span>
            </div>
            <span className="hidden sm:inline-block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              EXECUTIVE REVENUE WAR ROOM · CRO / REVOPS / FINANCE
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center mb-10">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-semibold uppercase tracking-wider mb-4">
                <Gauge className="w-3.5 h-3.5" />
                <span>Executive Revenue War Room</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold text-[#020617] tracking-tight font-heading mb-4 leading-[1.14]">
                {data.heroHeadline}
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-6">
                {data.heroSupporting}
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="#gtm-command-modules"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                >
                  <span>Explore All 8 Command Modules</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white hover:bg-slate-50 text-[#020617] border border-slate-300 text-sm font-semibold transition-colors"
                >
                  <span>Book GTM Command Review</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 shadow-sm">
                <img
                  src="/images/home-hero-dashboard.png"
                  alt="Executive GTM revenue operations command environment"
                  className="w-full h-[280px] sm:h-[340px] object-cover"
                />
              </div>
            </div>
          </div>

          {/* All 3 Forecast Scenarios Directly Visible (Zero Tab Switching) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {FORECAST_SCENARIOS.map((sc) => (
              <div
                key={sc.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {sc.label}
                    </span>
                    <TrendingUp className="w-4 h-4 text-[#2563EB]" />
                  </div>
                  <div className="text-xl font-extrabold text-[#2563EB] mb-2">
                    {sc.coverage}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-3">
                    {sc.capacityNote}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-200/80 flex items-start gap-2 text-xs text-[#020617]">
                  <ShieldCheck className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                  <span>{sc.stackAction}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. QUOTA CAPACITY & STACK COST AUDIT STRIP */}
      <section className="py-10 bg-slate-50/70 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: 'Quota & Capacity Matrix',
              desc: 'Balances territory potential, AE ramp curves, and headcount timing.',
            },
            {
              title: 'Forecast Governance',
              desc: 'Combines rep commit with historical stage conversion telemetry.',
            },
            {
              title: 'GTM Stack Cost Audit',
              desc: 'Identifies overlapping point tools and underutilized data seats.',
            },
            {
              title: 'Board-Ready Attribution',
              desc: 'Connects pipeline spend directly to closed-won margin & payback.',
            },
          ].map((item) => (
            <div key={item.title} className="p-5 rounded-xl bg-white border border-slate-200">
              <div className="text-sm font-bold text-[#020617] mb-1.5">{item.title}</div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. ALL 8 COMMAND MODULES — ALTERNATING LEFT-RIGHT / RIGHT-LEFT (100% VISIBLE) */}
      <section id="gtm-command-modules" className="py-14 bg-white border-b border-slate-200/80 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-10">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#2563EB] mb-1.5 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>Command Module Architecture · 8 GTM Modules</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#020617] font-heading mb-2">
              Unify Forecasting, Capacity, Attribution &amp; Revenue Operations
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              All eight command modules and their target KPIs are displayed directly below—no tab clicking required.
            </p>
          </div>

          <div className="space-y-8">
            {data.subSubmenus.map((cap, idx) => {
              const isContentLeft = idx % 2 === 0;
              return (
                <div
                  key={cap.id}
                  id={cap.id}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start rounded-2xl border border-slate-200 bg-slate-50/50 p-6 sm:p-7 scroll-mt-28"
                >
                  {/* Module Narrative Column */}
                  <div
                    className={`lg:col-span-6 space-y-4 ${
                      isContentLeft ? 'lg:order-1' : 'lg:order-2'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-bold uppercase tracking-wider">
                        CMD 0{idx + 1} · {cap.badge}
                      </span>
                    </div>

                    <h3 className="text-xl sm:text-2xl font-bold text-[#020617] font-heading">
                      {cap.title}
                    </h3>

                    <p className="text-sm font-semibold text-[#020617] leading-snug">
                      {cap.businessQuestion}
                    </p>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {cap.description}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      <div className="rounded-xl bg-white border border-slate-200 p-3.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB] mb-1">
                          Outcomes Supported
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {cap.outcomesSupported}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white border border-slate-200 p-3.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB] mb-1">
                          Governance &amp; Oversight
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {cap.humanOversight}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Module KPIs & Inputs Column */}
                  <div
                    className={`lg:col-span-6 space-y-4 ${
                      isContentLeft ? 'lg:order-2' : 'lg:order-1'
                    }`}
                  >
                    <div className="rounded-xl bg-white border border-slate-200 p-4">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                          Module Target KPIs
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {cap.kpis.map((kpi) => (
                          <div
                            key={kpi.metric}
                            className="rounded-lg bg-slate-50 border border-slate-200/90 p-3 flex flex-col justify-between"
                          >
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1 leading-snug">
                              {kpi.metric}
                            </div>
                            <div className="text-lg font-extrabold text-[#2563EB] mb-1">
                              {kpi.target}
                            </div>
                            <p className="text-[11px] text-slate-600 leading-snug">
                              {kpi.definition}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {cap.informationUsed && cap.informationUsed.length > 0 && (
                      <div className="rounded-xl bg-white border border-slate-200 p-4">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                          Signal &amp; Telemetry Inputs
                        </div>
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {cap.informationUsed.slice(0, 4).map((info) => (
                            <li
                              key={info}
                              className="flex items-start gap-2 text-xs text-slate-700 leading-snug"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                              <span>{info}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. CONSULTATION CTA (CLEAN LIGHT THEME) */}
      <section className="py-12 bg-slate-50/70">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold font-heading text-[#020617]">
              Run your entire revenue engine from one governed command center.
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Review forecast accuracy, territory capacity, and GTM stack consolidation with our architects.
            </p>
          </div>
          <Link
            to="/book-consultation"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold shrink-0 transition-colors"
          >
            <span>Book GTM Command Review</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

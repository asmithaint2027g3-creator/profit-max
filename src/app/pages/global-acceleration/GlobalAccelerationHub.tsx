import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Compass,
  Cpu,
  DollarSign,
  Globe,
  Layers,
  Network,
  TrendingUp,
  Users
} from 'lucide-react';
import { allGlobalAccelerationPages } from './data';
import { GlobalOpportunityMapSvg } from './GlobalAccelerationVisuals';
import { GlobalExpansionIntakeForm } from '../../components/forms/GlobalExpansionIntakeForm';

const PILLAR_ICONS = [Globe, Network, TrendingUp, Users, Layers, BarChart3, DollarSign, Cpu];

const EXPANSION_CHALLENGES = [
  {
    title: 'Macro GDP vs. Accessible Profit',
    issue: 'Teams target large countries without verifying regulatory access or local cost-to-serve.',
    pillar: 'Global Market Access',
    path: '/global-acceleration/market-access'
  },
  {
    title: 'Unvetted Channel Distributors',
    issue: 'Early distributor partnerships stall when exclusivity is granted without quota accountability.',
    pillar: 'Strategic Partner Ecosystems',
    path: '/global-acceleration/partner-ecosystems'
  },
  {
    title: 'Single-Source Supply Fragility',
    issue: 'Tariff shifts or corridor bottlenecks disrupt delivery when backup sourcing is missing.',
    pillar: 'Global Supply Networks',
    path: '/global-acceleration/supply-networks'
  },
  {
    title: 'Fragmented Regional RevOps',
    issue: 'Local sales territories track conflicting CRM definitions, distorting global forecasts.',
    pillar: 'Global Revenue Engines',
    path: '/global-acceleration/revenue-engines'
  }
];

const LIFECYCLE_STAGES = [
  { step: '01', stage: 'Assess Markets', target: 'Market Access & Feasibility' },
  { step: '02', stage: 'Map Demand', target: 'Buyers & Export Readiness' },
  { step: '03', stage: 'Build Channels', target: 'Partners & Supply Hubs' },
  { step: '04', stage: 'Scale Revenue', target: 'Multi-Territory RevOps' },
  { step: '05', stage: 'Govern & Fund', target: 'Capital, FX & AI Controls' }
];

const HUB_KPI_CARDS = [
  {
    category: 'Market Intelligence',
    metric: 'Country Feasibility Turnaround',
    value: '21–28 days',
    note: '',
    goal: 'Prevent premature capital misallocation'
  },
  {
    category: 'Demand Discovery',
    metric: 'ICP Account Corridor Coverage',
    value: '68%',
    note: '',
    goal: 'Validate commercial demand before hiring'
  },
  {
    category: 'Export Readiness',
    metric: 'Pre-Entry Compliance Clearance',
    value: '100% Gate',
    note: '',
    goal: 'Clear statutory barriers prior to launch'
  },
  {
    category: 'Partners & Supply',
    metric: 'On-Time-In-Full (OTIF) Delivery',
    value: '96%',
    note: '',
    goal: 'Build resilient cross-border fulfillment'
  },
  {
    category: 'Global Revenue Ops',
    metric: 'International NRR Indicator',
    value: '112%',
    note: '',
    goal: 'Sustain multi-territory account expansion'
  },
  {
    category: 'AI-Assisted Workflows',
    metric: 'Human-in-the-Loop Governance',
    value: '100% Review',
    note: '',
    goal: 'Accelerate research with verified citations'
  }
];

const STARTING_PATHWAYS = [
  {
    id: 'market',
    title: 'Choosing a Foreign Market',
    question: 'Which international territories combine strong demand with low regulatory friction?',
    area: 'Global Market Access',
    route: '/global-acceleration/market-access',
    summary:
      'Evaluate country opportunities, bottom-up addressability, and entry compliance before allocating capital.'
  },
  {
    id: 'buyers',
    title: 'Finding Buyers & Distributors',
    question: 'Where are verified corporate buyers and credentialed channel partners?',
    area: 'Global Demand Networks',
    route: '/global-acceleration/demand-networks',
    summary:
      'Discover active corporate buyers, customs importers, and regional dealers along target corridors.'
  },
  {
    id: 'export',
    title: 'Entering Markets via Exports',
    question: 'How do we assess export readiness and launch an accountable export program?',
    area: 'Export Growth Engine',
    route: '/global-acceleration/export-growth-engine',
    summary:
      'Assess operational readiness, localized pricing ladders, and 90-day export acquisition campaigns.'
  },
  {
    id: 'partners',
    title: 'Developing Strategic Alliances',
    question: 'How do we scale indirectly through master distributors, VARs, and alliances?',
    area: 'Strategic Partner Ecosystems',
    route: '/global-acceleration/partner-ecosystems',
    summary:
      'Structure multi-tier channel programs, quota-backed agreements, and joint co-selling motions.'
  },
  {
    id: 'supply',
    title: 'Sourcing & Supply Resilience',
    question: 'How do we optimize contract manufacturing, freight corridors, and supplier risk?',
    area: 'Global Supply Networks',
    route: '/global-acceleration/supply-networks',
    summary:
      'Audit component suppliers, multi-modal freight hubs, and single-source disruption exposure.'
  },
  {
    id: 'revenue',
    title: 'Scaling Regional RevOps',
    question: 'How do we unify multi-territory pipeline visibility and sales execution?',
    area: 'Global Revenue Engines',
    route: '/global-acceleration/revenue-engines',
    summary:
      'Align territory planning, multilingual outbound desks, and standardized pipeline governance.'
  },
  {
    id: 'finance',
    title: 'Expansion Capital & Trade Finance',
    question: 'Which trade credit facilities, export guarantees, and treasury rails fund growth?',
    area: 'Global Capital & Finance',
    route: '/global-acceleration/capital-finance',
    summary:
      'Evaluate trade finance facilities, Export Credit Agency backing, and FX risk hedging.'
  },
  {
    id: 'ai',
    title: 'AI-Assisted Expansion Systems',
    question: 'How can AI accelerate cross-border research and workflows safely?',
    area: 'AI-Powered Expansion',
    route: '/global-acceleration/ai-powered-expansion',
    summary:
      'Deploy source-cited market intelligence and workflow automation with human approval gates.'
  }
];

export default function GlobalAccelerationHub() {
  const [selectedObjective, setSelectedObjective] = useState<string>('market');
  const activePathway =
    STARTING_PATHWAYS.find((p) => p.id === selectedObjective) ?? STARTING_PATHWAYS[0];

  useEffect(() => {
    document.title = 'Global Business Acceleration | ProfitMachines';
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-white text-[#0F172A] font-sans">
      {/* SECTION 01 – EXECUTIVE HERO */}
      <section className="pt-16 pb-10 sm:pt-20 sm:pb-12 bg-[#020617] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-[11px] font-bold uppercase tracking-widest">
                <Globe className="w-3.5 h-3.5 text-blue-400" />
                <span>Global Business Acceleration</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-white font-heading leading-[1.1]">
                Expand Into Global Markets With Evidence, Not Guesswork.
              </h1>
              <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed">
                Connect country feasibility, international buyer discovery, export execution,
                partner ecosystems, supply resilience, and capital strategy in one operating system.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href="#eight-pillars"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  <span>Explore 8 Expansion Pillars</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white border border-slate-700 text-xs sm:text-sm font-bold transition-colors"
                >
                  <span>Book a Consultation</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-3">
              <div className="rounded-2xl overflow-hidden border border-slate-800 shadow-2xl aspect-[16/8] bg-slate-900">
                <img
                  src="/images/company-hero.png"
                  alt="Global enterprise headquarters and international expansion network"
                  className="w-full h-full object-cover"
                />
              </div>
              <GlobalOpportunityMapSvg />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02 – 5-STAGE GLOBAL EXPANSION LIFECYCLE */}
      <section className="py-8 sm:py-9 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB]">
                Connected Expansion Architecture
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">
                Five Stages From Market Selection to Global Scale
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {LIFECYCLE_STAGES.map((item) => (
              <div
                key={item.step}
                className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0] space-y-1"
              >
                <span className="text-[11px] font-bold text-[#2563EB]">{item.step}</span>
                <div className="text-sm font-extrabold text-[#020617] font-heading">{item.stage}</div>
                <div className="text-xs text-slate-600">{item.target}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 03 – WHY EXPANSION STALLS */}
      <section className="py-8 sm:py-9 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Cross-Border Friction</span>
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading mt-0.5">
              Where International Expansion Breaks Down
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {EXPANSION_CHALLENGES.map((ch) => (
              <Link
                key={ch.title}
                to={ch.path}
                className="p-4 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#2563EB] transition-colors flex flex-col justify-between gap-3"
              >
                <div>
                  <h3 className="text-sm font-extrabold text-[#020617] font-heading">{ch.title}</h3>
                  <p className="text-xs text-slate-600 mt-1.5 leading-snug">{ch.issue}</p>
                </div>
                <span className="text-xs font-bold text-[#2563EB] inline-flex items-center gap-1">
                  <span>{ch.pillar}</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 04 – EIGHT GLOBAL EXPANSION PILLARS (ALL VISIBLE) */}
      <section id="eight-pillars" className="py-9 sm:py-11 bg-white border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB]">
              Eight Expansion Pillars
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading mt-0.5">
              Explore Every Global Business Acceleration Pillar
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allGlobalAccelerationPages.map((page, idx) => {
              const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
              return (
                <article
                  key={page.id}
                  className="p-5 rounded-2xl bg-slate-50 border border-[#E2E8F0] hover:border-[#2563EB] transition-colors flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-[#2563EB] text-white flex items-center justify-center">
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                          {page.pageNumber} · {page.contentHeading}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {page.capabilities.length} Capabilities
                      </span>
                    </div>

                    <h3 className="text-lg font-extrabold text-[#020617] font-heading">
                      {page.primaryNavLabel}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {page.heroDescription}
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {page.capabilities.slice(0, 4).map((cap) => (
                        <Link
                          key={cap.id}
                          to={`${page.canonicalPath}#${cap.id}`}
                          className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-white border border-[#E2E8F0] text-slate-700 hover:border-[#2563EB] hover:text-[#2563EB]"
                        >
                          {cap.name}
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                    <Link
                      to={page.canonicalPath}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] hover:underline"
                    >
                      <span>Explore {page.primaryNavLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 05 – INTERACTIVE STARTING-POINT SELECTOR */}
      <section className="py-9 sm:py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB] flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" />
              <span>Expansion Navigator</span>
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading mt-0.5">
              Select Your Current Expansion Priority
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {STARTING_PATHWAYS.map((p) => {
              const active = p.id === activePathway.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedObjective(p.id)}
                  className={`text-left p-3.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#020617] border-[#2563EB] text-white'
                      : 'bg-white border-[#E2E8F0] text-[#020617] hover:border-[#2563EB]'
                  }`}
                >
                  {p.title}
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl bg-[#020617] text-white border border-slate-800 p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-8 space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
                Recommended Pillar: {activePathway.area}
              </div>
              <h3 className="text-lg font-extrabold font-heading text-white">
                {activePathway.question}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {activePathway.summary}
              </p>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end">
              <Link
                to={activePathway.route}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-xs sm:text-sm font-bold transition-colors"
              >
                <span>Open {activePathway.area}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 06 – GLOBAL EXPANSION KPI CARDS (ZERO FORMULAS) */}
      <section className="py-9 sm:py-11 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB]">
                Accountability &amp; Readiness
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading mt-0.5">
                Executive Expansion Performance Indicators
              </h2>
            </div>
            <span className="text-[11px] px-2.5 py-1 rounded-md bg-slate-50 border border-[#E2E8F0] text-slate-600">
              
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {HUB_KPI_CARDS.map((card) => (
              <div
                key={card.metric}
                className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-[#E2E8F0] border-t-2 border-t-[#2563EB] flex flex-col justify-between gap-2.5"
              >
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#2563EB]">
                    {card.category}
                  </span>
                  <h3 className="text-sm font-extrabold text-[#020617] mt-0.5">{card.metric}</h3>
                </div>
                <div className="text-2xl font-extrabold text-[#020617] tracking-tight">
                  {card.value}
                </div>
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-600">
                  <span>{card.goal}</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 07 – CONSULTATION CTA */}
      <section id="consultation" className="py-10 sm:py-12 bg-[#020617] text-white scroll-mt-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-widest text-blue-400">
              Executive Consultation
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-heading">
              Plan Your Next International Expansion Corridor
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Review country feasibility, buyer demand, partner channels, and financial readiness
              with senior expansion architects.
            </p>
            <div className="pt-1">
              <Link
                to="/book-consultation"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-xs sm:text-sm font-bold transition-colors"
              >
                <span>Book Formal Consultation</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
          <div className="lg:col-span-7">
            <GlobalExpansionIntakeForm
              pageContext="Global Business Acceleration Hub"
              defaultChallenge="International market prioritization and commercial readiness"
            />
          </div>
        </div>
      </section>
    </div>
  );
}

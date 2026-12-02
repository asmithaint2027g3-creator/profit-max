import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Compass,
  Database,
  Gauge,
  Layers,
  LineChart,
  Network,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp
} from 'lucide-react';
import { page02PhysicsData } from './data/page02Physics';
import { page03IntelligenceData } from './data/page03Intelligence';
import { page04PotentialDiscoveryData } from './data/page04PotentialDiscovery';
import { page05LeakageRecoveryData } from './data/page05LeakageRecovery';
import { page06BundlingOfferData } from './data/page06BundlingOffer';
import { page07ValueCaptureData } from './data/page07ValueCapture';
import { page08ProductInnovationData } from './data/page08ProductInnovation';
import { page09AccelerationData } from './data/page09Acceleration';
import { page10CommandCenterData } from './data/page10CommandCenter';

const GROWTH_DOMAINS = [
  {
    num: '01',
    title: 'Revenue Physics',
    metaphor: 'Systems Mechanics & Flow Laboratory',
    route: '/growth-science/revenue-physics',
    icon: Activity,
    image: '/images/growth-science/revenue-physics.jpg',
    summary:
      'Examine how pipeline volume, win rate, deal value, cycle duration, and commercial capacity interact across stages.',
    data: page02PhysicsData
  },
  {
    num: '02',
    title: 'Revenue Intelligence',
    metaphor: 'Commercial Investigation Workspace',
    route: '/growth-science/revenue-intelligence',
    icon: LineChart,
    image: '/images/growth-science/revenue-intelligence.jpg',
    summary:
      'Investigate funnel telemetry, buyer cohort behavior, attribution touchpoints, and win/loss evidence.',
    data: page03IntelligenceData
  },
  {
    num: '03',
    title: 'Revenue Potential Discovery',
    metaphor: 'Market & Account Opportunity Studio',
    route: '/growth-science/revenue-potential-discovery',
    icon: Compass,
    image: '/images/growth-science/revenue-potential-discovery.jpg',
    summary:
      'Locate untapped territory white space, TAM/SAM/SOM boundaries, customer expansion, and pricing headroom.',
    data: page04PotentialDiscoveryData
  },
  {
    num: '04',
    title: 'Revenue Leakage & Recovery',
    metaphor: 'Revenue Forensics & Audit Center',
    route: '/growth-science/revenue-leakage-recovery',
    icon: ShieldCheck,
    image: '/images/growth-science/revenue-leakage-recovery.jpg',
    summary:
      'Trace where commercial value leaks across discounting, contract SLAs, scope creep, unbilled usage, and churn.',
    data: page05LeakageRecoveryData
  },
  {
    num: '05',
    title: 'Revenue Bundling & Offer Engineering',
    metaphor: 'Commercial Offer & Packaging Studio',
    route: '/growth-science/revenue-bundling-offer-engineering',
    icon: Layers,
    image: '/images/growth-science/revenue-bundling-offer.jpg',
    summary:
      'Design value metrics, modular product/service bundles, tier differentiation, and contract structures.',
    data: page06BundlingOfferData
  },
  {
    num: '06',
    title: 'Value Capture Engineering',
    metaphor: 'Value-to-Revenue Architecture',
    route: '/growth-science/value-capture-engineering',
    icon: Scale,
    image: '/images/growth-science/value-capture-engineering.jpg',
    summary:
      'Align customer business outcomes with monetization structures, price floors, and CFO economic proof.',
    data: page07ValueCaptureData
  },
  {
    num: '07',
    title: 'Product Innovation & Revenue Expansion',
    metaphor: 'Product-to-Revenue Innovation Lab',
    route: '/growth-science/product-innovation-revenue-expansion',
    icon: Sparkles,
    image: '/images/growth-science/product-innovation.jpg',
    summary:
      'Evaluate how product features, consumption, APIs, and data assets create new expansion lines.',
    data: page08ProductInnovationData
  },
  {
    num: '08',
    title: 'Revenue Acceleration',
    metaphor: 'Deal Momentum & Control Room',
    route: '/growth-science/revenue-acceleration',
    icon: TrendingUp,
    image: '/images/growth-science/revenue-acceleration.jpg',
    summary:
      'Detect deal slippage early, coordinate buying committee consensus, and compress stage progression.',
    data: page09AccelerationData
  },
  {
    num: '09',
    title: 'Executive Revenue Command Center',
    metaphor: 'Executive Decision Environment',
    route: '/growth-science/executive-revenue-command-center',
    icon: Gauge,
    image: '/images/growth-science/executive-command-center.jpg',
    summary:
      'Connect business-unit telemetry, forecast scenario assumptions, headcount capacity, and capital efficiency.',
    data: page10CommandCenterData
  }
];

export default function GrowthScienceHub() {
  const [activeDomainIdx, setActiveDomainIdx] = useState(0);
  const activeDomain = GROWTH_DOMAINS[activeDomainIdx];

  useEffect(() => {
    document.title = 'Growth Science | Commercial Intelligence & Revenue Decision Science | ProfitMachines';
  }, []);

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. ANALYTICAL HERO */}
      <section className="bg-[#020617] text-white pt-20 pb-12 sm:pt-24 sm:pb-14 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mb-8">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 font-mono text-xs font-bold uppercase tracking-widest mb-4">
              <Network className="w-3.5 h-3.5" />
              <span>ProfitMachines Growth Science · 9 Connected Disciplines</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight font-heading mb-4 leading-[1.1]">
              Understand the Science Behind Revenue Growth
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed mb-6">
              ProfitMachines helps businesses examine revenue mechanics, uncover commercial
              opportunities, identify value leakage and make better growth decisions through
              connected commercial intelligence and analytical frameworks.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href="#nine-disciplines"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold"
              >
                <span>Explore 9 Growth Science Disciplines</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <Link
                to="/book-consultation"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white border border-slate-700 text-sm font-bold"
              >
                <span>Discuss a Revenue Diagnostic</span>
              </Link>
            </div>
          </div>

          {/* 2. CONNECTED COMMERCIAL CHALLENGE & SYSTEM VISUAL */}
          <div className="rounded-2xl border border-slate-800 bg-[#0F172A] p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-5 space-y-3">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#10B981]">
                Connected Disciplines — Not a Rigid Sequence
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                Businesses do not have to adopt all nine domains in a fixed linear order. Leadership
                teams enter where commercial friction is highest—whether diagnosing deal slippage,
                auditing margin leakage, redesigning offer tiers, or modeling executive scenarios.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                {[
                  'How revenue moves',
                  'Why pipelines slow',
                  'Where value leaks',
                  'How offers capture value'
                ].map((q) => (
                  <div
                    key={q}
                    className="px-3 py-2 rounded-lg bg-[#020617] border border-slate-800 text-slate-200 font-semibold"
                  >
                    {q}
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:col-span-7 rounded-xl overflow-hidden border border-slate-800 bg-[#020617]">
              <img
                src="/images/growth-science/gs-hub-hero.jpg"
                alt="Connected Growth Science commercial intelligence system"
                className="w-full h-64 object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE NINE-DOMAIN SYSTEM EXPLORER */}
      <section className="py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              Interactive System Overview · 9 Domains · 72 Capabilities
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Inspect Any Growth Science Discipline &amp; Its 8 Analytical Capabilities
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2">
              {GROWTH_DOMAINS.map((d, idx) => {
                const Icon = d.icon;
                const isSelected = idx === activeDomainIdx;
                return (
                  <button
                    key={d.num}
                    type="button"
                    onClick={() => setActiveDomainIdx(idx)}
                    className={`text-left px-4 py-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#020617] text-white border-[#020617] shadow-sm'
                        : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isSelected ? 'text-[#10B981]' : 'text-[#2563EB]'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{d.title}</div>
                        <div
                          className={`text-[10px] truncate ${
                            isSelected ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {d.metaphor}
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono opacity-75 shrink-0">{d.num}</span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E2E8F0] p-6 shadow-sm space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-7 space-y-2">
                  <div className="text-[11px] font-mono font-bold uppercase text-[#2563EB]">
                    Discipline {activeDomain.num} · {activeDomain.metaphor}
                  </div>
                  <h3 className="text-2xl font-extrabold text-[#020617] font-heading">
                    {activeDomain.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{activeDomain.summary}</p>
                </div>
                <div className="sm:col-span-5 rounded-xl overflow-hidden border border-[#E2E8F0]">
                  <img
                    src={activeDomain.image}
                    alt={activeDomain.title}
                    className="w-full h-32 object-cover"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <div className="text-[11px] font-mono font-bold uppercase text-slate-500 mb-2.5">
                  8 Capabilities in {activeDomain.title}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activeDomain.data.subSubmenus.map((cap) => (
                    <Link
                      key={cap.id}
                      to={`${activeDomain.route}#${cap.id}`}
                      className="p-2.5 rounded-lg bg-slate-50 hover:bg-blue-50 border border-[#E2E8F0] hover:border-[#2563EB] text-xs font-semibold text-[#0F172A] hover:text-[#2563EB] flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="truncate">{cap.title}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <Link
                  to={activeDomain.route}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold"
                >
                  <span>Open {activeDomain.title} Experience</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. NINE VARIED DOMAIN ENTRY EXPERIENCES */}
      <section id="nine-disciplines" className="py-12 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="max-w-3xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Nine Purpose-Built Commercial Intelligence Environments
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Each discipline provides its own analytical models, evidence structures, and decision workflows.
            </p>
          </div>

          {/* Varied Featured Editorial Row (Domains 1 & 2) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {GROWTH_DOMAINS.slice(0, 2).map((d, i) => (
              <div
                key={d.num}
                className={`${
                  i === 0 ? 'lg:col-span-7 bg-[#020617] text-white' : 'lg:col-span-5 bg-slate-50 text-[#0F172A] border border-[#E2E8F0]'
                } rounded-2xl p-6 flex flex-col justify-between gap-4`}
              >
                <div className="space-y-2">
                  <div className="text-[11px] font-mono font-bold uppercase text-[#10B981]">
                    {d.num} · {d.metaphor}
                  </div>
                  <h3 className={`text-xl font-extrabold font-heading ${i === 0 ? 'text-white' : 'text-[#020617]'}`}>{d.title}</h3>
                  <p className={`text-sm ${i === 0 ? 'text-slate-300' : 'text-slate-600'}`}>
                    {d.summary}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-700/30">
                  <span className="text-xs font-mono opacity-80">8 Analytical Modules</span>
                  <Link
                    to={d.route}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] hover:underline"
                  >
                    <span>Enter {d.title}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Middle 4 Compact Studio Entries (Domains 3-6) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {GROWTH_DOMAINS.slice(2, 6).map((d) => {
              const Icon = d.icon;
              return (
                <Link
                  key={d.num}
                  to={d.route}
                  className="group p-5 rounded-2xl bg-white border border-[#E2E8F0] hover:border-[#2563EB] transition-all flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="text-[10px] font-mono font-bold text-slate-400">{d.num}</span>
                    </div>
                    <div className="text-[10px] font-mono font-bold uppercase text-emerald-700 mb-1">
                      {d.metaphor}
                    </div>
                    <h3 className="text-base font-extrabold text-[#020617] group-hover:text-[#2563EB] font-heading">
                      {d.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{d.summary}</p>
                  </div>
                  <div className="text-xs font-bold text-[#2563EB] inline-flex items-center gap-1">
                    <span>Explore</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Bottom 3 Executive & Product Entries (Domains 7-9) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {GROWTH_DOMAINS.slice(6, 9).map((d) => (
              <div
                key={d.num}
                className="p-5 rounded-2xl bg-[#0F172A] text-white border border-slate-800 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="text-[10px] font-mono font-bold uppercase text-[#10B981]">
                    {d.num} · {d.metaphor}
                  </div>
                  <h3 className="text-lg font-extrabold font-heading text-white">{d.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{d.summary}</p>
                </div>
                <Link
                  to={d.route}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-400 hover:text-blue-300"
                >
                  <span>Open {d.title}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. BUSINESS DATA TO DECISION + CONTEXTUAL PLATFORM LINKS */}
      <section className="py-10 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 p-6 rounded-2xl bg-white border border-[#E2E8F0] space-y-3">
            <div className="text-xs font-mono font-bold uppercase text-[#2563EB] flex items-center gap-1.5">
              <Database className="w-4 h-4" />
              <span>From Commercial Data to Validated Leadership Decisions</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              {[
                { step: '1. Telemetry', desc: 'CRM, billing, usage & market signals' },
                { step: '2. Diagnosis', desc: 'Friction, leakage & headroom isolation' },
                { step: '3. Modeling', desc: 'Scenario assumptions & sensitivity tests' },
                { step: '4. Governance', desc: 'Human-approved commercial execution' }
              ].map((item) => (
                <div key={item.step} className="p-3 rounded-xl bg-slate-50 border border-[#E2E8F0]">
                  <div className="font-bold text-[#020617]">{item.step}</div>
                  <div className="text-[11px] text-slate-600 mt-1">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 p-6 rounded-2xl bg-[#020617] text-white space-y-3">
            <div className="text-xs font-mono font-bold uppercase text-[#10B981]">
              Connected ProfitMachines Pillars
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <Link to="/offerings" className="p-2.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 border border-slate-800">
                Offerings →
              </Link>
              <Link to="/ai-native-sales" className="p-2.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 border border-slate-800">
                AI-Native Sales →
              </Link>
              <Link to="/industries" className="p-2.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 border border-slate-800">
                Industries →
              </Link>
              <Link to="/resources" className="p-2.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 border border-slate-800">
                Resources Hub →
              </Link>
            </div>
            <Link
              to="/book-consultation"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold"
            >
              <span>Schedule a Revenue Diagnostic</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

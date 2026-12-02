import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  Cpu,
  Database,
  Layers,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { page08ProductInnovationData } from './data/page08ProductInnovation';
import {
  GrowthScienceCapabilityShowcase,
  useGrowthScienceHashNavigation
} from './GrowthScienceCapabilityShowcase';

const INNOVATION_PATHWAYS = [
  {
    id: 'features',
    label: 'Features',
    opportunity: 'Package high-value workflow capabilities into distinct commercial tiers or add-ons.',
    validation: 'Measure customer adoption frequency and willingness to pay before gating.'
  },
  {
    id: 'usage',
    label: 'Usage',
    opportunity: 'Align expansion revenue with consumption volume as customer teams scale.',
    validation: 'Ensure usage metrics are predictable and transparent to buyers.'
  },
  {
    id: 'data',
    label: 'Data',
    opportunity: 'Offer benchmark insights or analytics products derived from aggregated telemetry.',
    validation: 'Requires strict privacy, consent, security, and legal governance.'
  },
  {
    id: 'apis',
    label: 'APIs',
    opportunity: 'Monetize developer access, high-throughput integrations, and partner webhooks.',
    validation: 'Define clear rate limits, developer SLAs, and commercial tiers.'
  },
  {
    id: 'platforms',
    label: 'Platforms',
    opportunity: 'Enable third-party extensions, apps, or ecosystem workflows on top of core product.',
    validation: 'Assess ecosystem demand and partner enablement costs.'
  },
  {
    id: 'whitelabel',
    label: 'White-Label Models',
    opportunity: 'Allow partners or agencies to distribute capabilities under their own brand.',
    validation: 'Evaluate channel margin split and support boundaries.'
  },
  {
    id: 'expansion',
    label: 'Expansion Opportunities',
    opportunity: 'Trigger contextual upgrade prompts when product usage hits natural growth thresholds.',
    validation: 'Coordinate product-led signals with account owner outreach.'
  }
];

export default function ProductInnovationRevenueExpansionPage() {
  const data = page08ProductInnovationData;
  const { activeCapId, setActiveCapId } = useGrowthScienceHashNavigation(
    data,
    'Product Innovation & Revenue Expansion | Growth Science | ProfitMachines',
    'Turn product features, usage, APIs, data assets, and platform ecosystems into new revenue opportunities.'
  );
  const selected = data.subSubmenus.find((s) => s.id === activeCapId) || data.subSubmenus[0];
  const [pathId, setPathId] = useState<string>(INNOVATION_PATHWAYS[0].id);
  const activePath =
    INNOVATION_PATHWAYS.find((p) => p.id === pathId) || INNOVATION_PATHWAYS[0];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. PRODUCT INNOVATION HERO */}
      <section className="bg-[#0F172A] text-white pt-20 pb-10 sm:pt-24 sm:pb-12 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-5">
            <Link to="/growth-science" className="hover:text-white">
              Growth Science
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#10B981] font-semibold">{data.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Product-to-Revenue Innovation Lab</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight font-heading mb-4 leading-[1.1]">
                Turn Product Innovation into New Revenue Opportunities
              </h1>
              <p className="text-base sm:text-lg text-slate-300 mb-6 leading-relaxed">
                Evaluate how product features, consumption growth, APIs, data assets, and
                white-label platforms can unlock durable expansion without eroding core adoption.
              </p>
              <a
                href="#innovation-pathways"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold"
              >
                <span>Explore Innovation Pathways</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-slate-800 bg-[#020617] shadow-2xl">
                <img
                  src="/images/growth-science/product-innovation.jpg"
                  alt="Product-to-revenue innovation portfolio lab"
                  className="w-full h-auto aspect-video object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. INNOVATION PORTFOLIO (7 SELECTABLE PATHWAYS) */}
      <section className="py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div>
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              Innovation Portfolio · 7 Monetization Pathways
            </div>
            <h2 className="text-2xl font-extrabold text-[#020617] font-heading">
              Select a Product Opportunity Pathway
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {INNOVATION_PATHWAYS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPathId(p.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  p.id === activePath.id
                    ? 'bg-[#020617] text-white border-[#020617]'
                    : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5 rounded-2xl bg-white border border-[#E2E8F0]">
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-[#2563EB] mb-1">
                Commercial Opportunity · {activePath.label}
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{activePath.opportunity}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0]">
              <div className="text-[10px] font-mono font-bold uppercase text-emerald-700 mb-1">
                Validation &amp; Governance Gate
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{activePath.validation}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. USAGE-BASED EXPANSION JOURNEY + SENSITIVITY + DATA GOVERNANCE */}
      <section className="py-10 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="p-5 rounded-2xl bg-[#020617] text-white space-y-3">
            <div className="text-xs font-mono font-bold uppercase text-[#10B981]">
              Usage-Based Expansion Journey
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-center">
              {[
                '01 Product Adoption',
                '02 Usage Growth',
                '03 Value Recognition',
                '04 Expansion Opportunity'
              ].map((step) => (
                <div
                  key={step}
                  className="p-3 rounded-xl bg-[#0F172A] border border-slate-800 text-xs font-bold"
                >
                  {step}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-slate-50 border border-[#E2E8F0] space-y-2">
              <div className="text-xs font-mono font-bold uppercase text-[#2563EB] flex items-center gap-1.5">
                <Cpu className="w-4 h-4" />
                <span>Feature-to-Revenue Sensitivity</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Tests how hypothetical adoption rates, usage frequency, and packaging tiers affect
                commercial potential before engineering investment.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-slate-50 border border-[#E2E8F0] space-y-2">
              <div className="text-xs font-mono font-bold uppercase text-emerald-700 flex items-center gap-1.5">
                <Database className="w-4 h-4" />
                <span>Data Commercialization Governance</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Any commercial use of data assets requires explicit privacy, consent, security, and
                legal compliance review.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-slate-50 border border-[#E2E8F0] space-y-2">
              <div className="text-xs font-mono font-bold uppercase text-[#020617] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
                <span>Future Commercial Roadmap</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Stages product initiatives with explicit validation needs, pilot feedback, and
                commercial decision gates.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. EIGHT PRODUCT INNOVATION CAPABILITIES */}
      <section id="innovation-pathways" className="py-10 sm:py-12 bg-slate-50 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>8 Innovation Pathway Modules</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Inspect Each Product-to-Revenue Expansion Framework
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mb-6">
            {data.subSubmenus.map((cap, idx) => {
              const isSelected = cap.id === selected.id;
              return (
                <button
                  key={cap.id}
                  type="button"
                  onClick={() => setActiveCapId(cap.id)}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#020617] text-white border-[#10B981]'
                      : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  <div className="text-[10px] font-mono font-bold uppercase text-[#10B981]">
                    PATH 0{idx + 1}
                  </div>
                  <div className="text-xs font-bold mt-1">{cap.title}</div>
                </button>
              );
            })}
          </div>

          {data.subSubmenus.map((cap) => (
            <div key={cap.id} id={cap.id} className="scroll-mt-28" />
          ))}

          <GrowthScienceCapabilityShowcase
            cap={selected}
            mode="control-command"
            allCaps={data.subSubmenus}
            onSelectCap={setActiveCapId}
          />
        </div>
      </section>
    </div>
  );
}

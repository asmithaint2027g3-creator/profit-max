import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  Compass,
  Globe2,
  Layers,
  MapPin,
  Sparkles
} from 'lucide-react';
import { page04PotentialDiscoveryData } from './data/page04PotentialDiscovery';
import {
  GrowthScienceCapabilityShowcase,
  useGrowthScienceHashNavigation
} from './GrowthScienceCapabilityShowcase';

const OPPORTUNITY_UNIVERSE = [
  {
    id: 'existing',
    label: 'Existing Customers',
    meaning: 'Installed accounts using only a fraction of available product modules or seats.',
    evidence: 'Product adoption depth, contract entitlement, and adjacent team usage.',
    action: 'Prioritize expansion-ready accounts with verified value realization.'
  },
  {
    id: 'target',
    label: 'Target Accounts',
    meaning: 'High-fit ICP organizations matching successful customer profiles.',
    evidence: 'Firmographic fit, technographic stack, and active buying triggers.',
    action: 'Focus outbound and ABM resources on highest-probability accounts.'
  },
  {
    id: 'territories',
    label: 'Untapped Territories',
    meaning: 'Regions or verticals with strong demand signals but low current coverage.',
    evidence: 'Regional market density, partner presence, and inbound demand clusters.',
    action: 'Evaluate territory capacity before allocating new coverage.'
  },
  {
    id: 'adjacent',
    label: 'Adjacent Markets',
    meaning: 'Related customer segments or use cases closely aligned to core strengths.',
    evidence: 'Inbound pull from adjacent verticals and transferability of case proof.',
    action: 'Run structured pilot validation before full GTM commitment.'
  },
  {
    id: 'cross-sell',
    label: 'Cross-Sell Opportunities',
    meaning: 'Secondary products or service lines suited to existing buyer personas.',
    evidence: 'Co-occurrence patterns across multi-product customer cohorts.',
    action: 'Design targeted cross-sell plays tied to operational milestones.'
  },
  {
    id: 'pricing',
    label: 'Pricing Opportunities',
    meaning: 'Gaps between current price realization and delivered customer value.',
    evidence: 'Discount dispersion, tier upgrade friction, and willingness-to-pay research.',
    action: 'Test packaging adjustments and price-floor governance.'
  }
];

export default function RevenuePotentialDiscoveryPage() {
  const data = page04PotentialDiscoveryData;
  const { activeCapId, setActiveCapId } = useGrowthScienceHashNavigation(
    data,
    'Revenue Potential Discovery | Growth Science | ProfitMachines',
    'Find untapped market segments, territory white space, customer expansion, and pricing headroom.'
  );
  const selected = data.subSubmenus.find((s) => s.id === activeCapId) || data.subSubmenus[0];
  const [universeId, setUniverseId] = useState<string>(OPPORTUNITY_UNIVERSE[0].id);
  const activeArea =
    OPPORTUNITY_UNIVERSE.find((u) => u.id === universeId) || OPPORTUNITY_UNIVERSE[0];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. OPPORTUNITY DISCOVERY HERO */}
      <section className="bg-[#020617] text-white pt-20 pb-10 sm:pt-24 sm:pb-12 border-b border-slate-800">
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
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[#10B981] font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <Compass className="w-3.5 h-3.5" />
                <span>Market &amp; Account Opportunity Discovery Studio</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight font-heading mb-4 leading-[1.1]">
                Find the Revenue Opportunities Hidden in Your Market
              </h1>
              <p className="text-base sm:text-lg text-slate-300 mb-6 leading-relaxed">
                Explore where additional commercial potential exists across installed customers,
                target accounts, territory white space, adjacent markets, and pricing headroom.
              </p>
              <a
                href="#opportunity-capabilities"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-[#020617] text-sm font-bold"
              >
                <span>Explore Opportunity Discovery</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-slate-800 bg-[#0F172A] shadow-2xl">
                <img
                  src="/images/growth-science/revenue-potential-discovery.jpg"
                  alt="Market and account opportunity discovery studio"
                  className="w-full h-auto aspect-video object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. OPPORTUNITY UNIVERSE (6 SELECTABLE AREAS) */}
      <section className="py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div>
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1 flex items-center gap-1.5">
              <Globe2 className="w-3.5 h-3.5" />
              <span>Opportunity Universe</span>
            </div>
            <h2 className="text-2xl font-extrabold text-[#020617] font-heading">
              Select an Opportunity Territory to Examine
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {OPPORTUNITY_UNIVERSE.map((area) => {
              const isSelected = area.id === activeArea.id;
              return (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => setUniverseId(area.id)}
                  className={`p-3 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#020617] text-white border-[#020617] shadow-sm'
                      : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  {area.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-5 rounded-2xl bg-white border border-[#E2E8F0]">
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-slate-500 mb-1">
                What It Means
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{activeArea.meaning}</p>
            </div>
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-[#2563EB] mb-1">
                Evidence Required
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{activeArea.evidence}</p>
            </div>
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-emerald-700 mb-1">
                Potential Next Action
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{activeArea.action}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. TAM/SAM/SOM EXPLORER + TERRITORY WHITE-SPACE + EXPANSION MATRIX */}
      <section className="py-10 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 p-6 rounded-2xl bg-[#020617] text-white space-y-4">
            <div className="text-xs font-mono font-bold uppercase text-[#10B981]">
              TAM / SAM / SOM Explorer &amp; Sizing Limitations
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-[#0F172A] border border-slate-800">
                <strong className="text-blue-300">TAM (Total Addressable Market):</strong> Full
                theoretical demand if every eligible buyer adopted the category.
              </div>
              <div className="p-3 rounded-xl bg-[#0F172A] border border-slate-800">
                <strong className="text-blue-300">SAM (Serviceable Available Market):</strong>{' '}
                Portion reachable given product scope, compliance, and language coverage.
              </div>
              <div className="p-3 rounded-xl bg-[#0F172A] border border-slate-800">
                <strong className="text-[#10B981]">SOM (Serviceable Obtainable Market):</strong>{' '}
                Realistic capture horizon given sales capacity and competitive dynamics.
              </div>
            </div>
            <p className="text-[11px] text-slate-400">
              Note: Top-down sizing often overstates reachable demand; bottom-up account counts and
              verified pricing assumptions are required before setting quota capacity.
            </p>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-slate-50 border border-[#E2E8F0] space-y-2">
              <div className="text-xs font-mono font-bold uppercase text-[#2563EB] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                <span>Territory White-Space Map</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Groups accounts and territories by ICP density, current penetration, and active
                coverage without fabricating geographic customer figures.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-slate-50 border border-[#E2E8F0] space-y-2">
              <div className="text-xs font-mono font-bold uppercase text-emerald-700 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>Customer Expansion Matrix</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Maps existing customer cohorts against unpurchased modules, seat tiers, and service
                offerings to surface credible cross-sell paths.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-slate-50 border border-[#E2E8F0] space-y-2">
              <div className="text-xs font-mono font-bold uppercase text-[#020617] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Pricing Headroom &amp; Adjacency</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Examines gaps between realized pricing and customer willingness to pay, alongside
                adjacent buyer segments.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-blue-50 border border-blue-200 space-y-2">
              <div className="text-xs font-mono font-bold uppercase text-[#2563EB]">
                Growth Potential Brief
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                Structures every opportunity into: Opportunity, Evidence Required, Commercial
                Assumptions, and Potential Next Action.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. EIGHT OPPORTUNITY DISCOVERY CAPABILITIES */}
      <section id="opportunity-capabilities" className="py-10 sm:py-12 bg-slate-50 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              8 Opportunity Discovery Capabilities
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Explore Each Market &amp; Account Potential Framework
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
                      ? 'bg-[#020617] text-white border-[#10B981] ring-2 ring-[#10B981]/30'
                      : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  <div className="text-[10px] font-mono font-bold uppercase text-[#10B981]">
                    TERRITORY 0{idx + 1}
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
            mode="territory-studio"
            allCaps={data.subSubmenus}
            onSelectCap={setActiveCapId}
          />
        </div>
      </section>
    </div>
  );
}

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckSquare,
  ChevronRight,
  Layers,
  Package,
  Square
} from 'lucide-react';
import { page06BundlingOfferData } from './data/page06BundlingOffer';
import {
  GrowthScienceCapabilityShowcase,
  useGrowthScienceHashNavigation
} from './GrowthScienceCapabilityShowcase';

const SAMPLE_COMPONENTS = [
  { id: 'core', label: 'Core Commercial Platform', category: 'Core Offer', note: 'Base workspace & governance layer' },
  { id: 'analytics', label: 'Telemetry & Cohort Analytics Pack', category: 'Supporting Capability', note: 'Funnel & retention diagnostics' },
  { id: 'addon-api', label: 'API & Webhook Integration Pack', category: 'Add-On', note: 'CRM & ERP bi-directional sync' },
  { id: 'premium-sla', label: 'Priority SLA & Dedicated Architect', category: 'Premium Option', note: 'Quarterly packaging & margin review' },
  { id: 'onboarding', label: 'Structured 45-Day Onboarding Sprint', category: 'Service Component', note: 'Guided team enablement' },
  { id: 'multi-year', label: 'Multi-Year Price Protection Clause', category: 'Contract Element', note: 'Predictable renewal cap' }
];

export default function RevenueBundlingOfferEngineeringPage() {
  const data = page06BundlingOfferData;
  const { activeCapId, setActiveCapId } = useGrowthScienceHashNavigation(
    data,
    'Revenue Bundling & Offer Engineering | Growth Science | ProfitMachines',
    'Design offers, value metrics, modular bundles, tiers, and contract structures that make your value easier to buy.'
  );
  const selected = data.subSubmenus.find((s) => s.id === activeCapId) || data.subSubmenus[0];

  const [selectedItems, setSelectedItems] = useState<string[]>(['core', 'analytics', 'onboarding']);

  const toggleItem = (id: string) => {
    setSelectedItems((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const chosenComponents = SAMPLE_COMPONENTS.filter((c) => selectedItems.includes(c.id));

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. OFFER DESIGN HERO: Blueprint Package Architecture */}
      <section className="bg-slate-50 border-b border-[#E2E8F0] pt-20 pb-10 sm:pt-24 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-5">
            <Link to="/growth-science" className="hover:text-[#020617]">
              Growth Science
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#2563EB] font-semibold">{data.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center mb-8">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <Package className="w-3.5 h-3.5" />
                <span>Commercial Offer &amp; Packaging Design Studio</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-[#020617] tracking-tight font-heading mb-4 leading-[1.1]">
                Design Offers That Make Your Value Easier to Buy
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-6">
                Structure products, value metrics, modular bundles, tier comparisons, and contract
                terms so buyers clearly understand what they are purchasing and why.
              </p>
              <a
                href="#offer-engineering-blueprints"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold"
              >
                <span>Inspect Offer Blueprints</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#020617] shadow-lg">
                <img
                  src="/images/growth-science/revenue-bundling-offer.jpg"
                  alt="Commercial offer architecture and modular packaging design studio"
                  className="w-full h-56 object-cover"
                />
              </div>
            </div>
          </div>

          {/* 6-Layer Offer Architecture Blueprint */}
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-5 shadow-sm">
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#2563EB] mb-3">
              Offer Architecture Canvas · 6 Structural Layers
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {[
                'Core Offer',
                'Supporting Capabilities',
                'Add-Ons',
                'Premium Options',
                'Service Components',
                'Contract Elements'
              ].map((layer, i) => (
                <div
                  key={layer}
                  className="p-3.5 rounded-xl bg-slate-50 border border-[#E2E8F0] text-center"
                >
                  <div className="text-[10px] font-mono font-bold text-[#2563EB]">0{i + 1}</div>
                  <div className="text-xs font-extrabold text-[#020617] mt-1">{layer}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. WORKING ILLUSTRATIVE PACKAGE BUILDER */}
      <section className="py-10 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>Illustrative Package Builder</span>
              </div>
              <h2 className="text-2xl font-extrabold text-[#020617] font-heading">
                Assemble Sample Offer Components to Preview Packaging Structure
              </h2>
            </div>
            <span className="text-[11px] font-mono text-slate-500">
              Illustrative Sample Only — Not connected to live ProfitMachines pricing
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SAMPLE_COMPONENTS.map((comp) => {
                const isChecked = selectedItems.includes(comp.id);
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => toggleItem(comp.id)}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                      isChecked
                        ? 'bg-blue-50/70 border-[#2563EB] text-[#020617]'
                        : 'bg-slate-50 border-[#E2E8F0] text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {isChecked ? (
                      <CheckSquare className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="text-[10px] font-mono font-bold uppercase text-[#2563EB]">
                        {comp.category}
                      </div>
                      <div className="text-xs font-bold mt-0.5">{comp.label}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{comp.note}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-5 p-5 rounded-2xl bg-[#020617] text-white space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs font-mono font-bold uppercase text-[#10B981]">
                  Resulting Sample Package Composition
                </span>
                <span className="text-xs font-mono text-slate-400">
                  {chosenComponents.length} Selected
                </span>
              </div>
              {chosenComponents.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Select at least one component on the left to preview a sample offer composition.
                </p>
              ) : (
                <ul className="space-y-2">
                  {chosenComponents.map((c) => (
                    <li
                      key={c.id}
                      className="p-2.5 rounded-lg bg-[#0F172A] border border-slate-800 text-xs flex items-center justify-between gap-2"
                    >
                      <span className="font-semibold text-white">{c.label}</span>
                      <span className="text-[10px] font-mono text-blue-300 shrink-0">
                        {c.category}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-[11px] text-slate-400 pt-1">
                Actual commercial tiering requires buyer willingness-to-pay calibration and margin
                governance sign-off.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. TIER ENGINEERING COMPARISON MATRIX */}
      <section className="py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
            Tier Engineering &amp; Contract Structure Explorer
          </div>
          <h2 className="text-2xl font-extrabold text-[#020617] font-heading mb-5">
            Align Package Complexity to Buyer Segments
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                tier: 'Foundation Tier',
                fit: 'Emerging / Single-Team Buyers',
                metric: 'Seat or core workspace metric',
                contract: 'Standard annual or quarterly term with streamlined onboarding.'
              },
              {
                tier: 'Growth Bundle',
                fit: 'Mid-Market Scaling Teams',
                metric: 'Active commercial volume + workflow modules',
                contract: 'Annual or multi-year with bundled enablement & SLA.'
              },
              {
                tier: 'Enterprise Architecture',
                fit: 'Multi-Division Organizations',
                metric: 'Enterprise-wide value metric + custom governance',
                contract: 'Multi-year with upfront billing options and dedicated architect.'
              }
            ].map((t) => (
              <div key={t.tier} className="p-5 rounded-2xl bg-white border border-[#E2E8F0] space-y-2">
                <div className="text-sm font-extrabold text-[#020617]">{t.tier}</div>
                <div className="text-xs font-semibold text-[#2563EB]">Segment: {t.fit}</div>
                <div className="text-xs text-slate-600">Value Metric: {t.metric}</div>
                <div className="text-xs text-slate-600">Contract Structure: {t.contract}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. EIGHT OFFER ENGINEERING CAPABILITIES */}
      <section id="offer-engineering-blueprints" className="py-10 sm:py-12 bg-white scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              8 Blueprint Modules · Revenue Bundling &amp; Offer Engineering
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Inspect Every Packaging, Tiering &amp; Willingness-to-Pay Framework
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
                      ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-md'
                      : 'bg-slate-50 text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  <div
                    className={`text-[10px] font-mono font-bold uppercase ${
                      isSelected ? 'text-blue-100' : 'text-[#2563EB]'
                    }`}
                  >
                    NODE 0{idx + 1}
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
            mode="package-blueprint"
            allCaps={data.subSubmenus}
            onSelectCap={setActiveCapId}
          />
        </div>
      </section>
    </div>
  );
}

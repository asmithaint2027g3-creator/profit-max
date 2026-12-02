import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  DollarSign,
  Scale,
  Layers,
  ShieldAlert
} from 'lucide-react';
import { page06PricingIntelligence } from './data/page06PricingIntelligence';
import {
  AiSalesCapabilityShowcase,
  useAiSalesHashNavigation
} from './AiSalesCapabilityShowcase';

const DISCOUNT_SCENARIOS = [
  {
    id: 'midmarket',
    label: 'Mid-Market Annual',
    floorPrice: '$48,000 ARR',
    autoApprovalBand: 'Up to 8% concession with multi-year term',
    escalationGate: 'VP Sales sign-off required above 8%',
    marginImpact: 'Protects 82% gross margin floor'
  },
  {
    id: 'enterprise',
    label: 'Enterprise Multi-Division',
    floorPrice: '$185,000 ARR',
    autoApprovalBand: 'Up to 12% concession with 3-year lock + volume commit',
    escalationGate: 'Deal Desk + CFO review above 12%',
    marginImpact: 'Preserves expansion unit economics across 3+ BUs'
  },
  {
    id: 'global',
    label: 'Global Multi-Currency (EUR/GBP/JPY)',
    floorPrice: 'FX-Indexed Corridor',
    autoApprovalBand: '±3% FX band buffered in localized price book',
    escalationGate: 'Treasury & RevOps review on non-standard currency clauses',
    marginImpact: 'Eliminates silent 4–7% FX margin erosion'
  }
];

export default function PricingIntelligencePage() {
  const data = page06PricingIntelligence;
  const { activeCapId, setActiveCapId } = useAiSalesHashNavigation(data);
  const selected = data.subSubmenus.find((s) => s.id === activeCapId) || data.subSubmenus[0];
  const [scenarioId, setScenarioId] = useState<string>(DISCOUNT_SCENARIOS[0].id);
  const activeScenario =
    DISCOUNT_SCENARIOS.find((d) => d.id === scenarioId) || DISCOUNT_SCENARIOS[0];

  const valueFlow = [
    '01 Value Driver',
    '02 Willingness-to-Pay',
    '03 Offer Tiering',
    '04 Price Realization',
    '05 Discount Gate',
    '06 Net Margin'
  ];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. HERO: Value-to-Margin Architecture Studio */}
      <section className="bg-[#020617] text-white pt-20 pb-10 sm:pt-24 sm:pb-12 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-5">
            <Link to="/ai-native-sales" className="hover:text-white">
              AI-Native Sales
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#10B981] font-semibold">{data.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-8">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[#10B981] font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <DollarSign className="w-3.5 h-3.5" />
                <span>Commercial Value Architecture Studio</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight font-heading mb-4 leading-[1.1]">
                {data.heroHeadline}
              </h1>
              <p className="text-base sm:text-lg text-slate-300 mb-6 leading-relaxed">
                {data.heroSupporting}
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="#pricing-studio"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-[#020617] text-sm font-bold"
                >
                  <span>Open Value Architecture Map</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white border border-slate-700 text-sm font-bold"
                >
                  <span>Book Consultation</span>
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-slate-800 bg-[#0F172A] shadow-2xl">
                <img
                  src="/images/offerings/growth-intelligence.jpg"
                  alt="Commercial value and pricing architecture studio"
                  className="w-full h-auto aspect-video object-cover"
                />
              </div>
            </div>
          </div>

          {/* 6-Node Value-to-Margin Flow Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-4 border-t border-slate-800">
            {valueFlow.map((node) => (
              <div
                key={node}
                className="px-3 py-2.5 rounded-xl bg-[#0F172A] border border-slate-800 text-center"
              >
                <span className="text-[11px] font-mono font-bold text-[#10B981]">{node}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE DISCOUNT GOVERNANCE MATRIX & FX CORRIDOR */}
      <section className="py-8 sm:py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
            <div>
              <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1 flex items-center gap-1.5">
                <Scale className="w-4 h-4" />
                <span>Discount Governance Matrix &amp; Margin Guardrails</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">
                Protect Net Margin Across Deal Sizes &amp; Currencies
              </h2>
            </div>
            <span className="text-[11px] font-mono text-slate-500">
              
            </span>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {DISCOUNT_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setScenarioId(sc.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  sc.id === activeScenario.id
                    ? 'bg-[#020617] text-white border-[#020617]'
                    : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-white border border-[#E2E8F0]">
              <div className="text-[10px] font-mono font-bold uppercase text-slate-500 mb-1">
                Target Price Floor
              </div>
              <div className="text-base font-extrabold text-[#020617]">{activeScenario.floorPrice}</div>
            </div>
            <div className="p-4 rounded-xl bg-white border border-[#E2E8F0]">
              <div className="text-[10px] font-mono font-bold uppercase text-[#2563EB] mb-1">
                Rep Corridor
              </div>
              <div className="text-xs font-semibold text-slate-700">
                {activeScenario.autoApprovalBand}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white border border-[#E2E8F0]">
              <div className="text-[10px] font-mono font-bold uppercase text-amber-600 flex items-center gap-1 mb-1">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Escalation Gate</span>
              </div>
              <div className="text-xs font-semibold text-slate-700">
                {activeScenario.escalationGate}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#020617] text-white border border-slate-800">
              <div className="text-[10px] font-mono font-bold uppercase text-[#10B981] mb-1">
                Margin Outcome
              </div>
              <div className="text-xs font-semibold text-slate-200">
                {activeScenario.marginImpact}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. VALUE ARCHITECTURE MAP (DUAL-COLUMN MATRIX) */}
      <section id="pricing-studio" className="py-10 sm:py-12 bg-white scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>Value Architecture Map · 8 Pricing Levers</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Connect Value Packaging to Realized Margin Governance
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
            <div className="p-4 rounded-2xl bg-slate-50 border border-[#E2E8F0]">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2563EB] mb-2.5">
                Track A · Value Packaging &amp; Willingness-to-Pay
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {data.subSubmenus.slice(0, 4).map((cap) => {
                  const isSelected = cap.id === selected.id;
                  return (
                    <button
                      key={cap.id}
                      type="button"
                      onClick={() => setActiveCapId(cap.id)}
                      className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#020617] text-white border-[#020617]'
                          : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                      }`}
                    >
                      <div className="text-[10px] font-mono text-[#10B981] uppercase">{cap.badge}</div>
                      <div className="text-xs font-bold mt-0.5">{cap.title}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-[#E2E8F0]">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-700 mb-2.5">
                Track B · Discount Governance &amp; Price Realization
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {data.subSubmenus.slice(4, 8).map((cap) => {
                  const isSelected = cap.id === selected.id;
                  return (
                    <button
                      key={cap.id}
                      type="button"
                      onClick={() => setActiveCapId(cap.id)}
                      className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#020617] text-white border-[#020617]'
                          : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                      }`}
                    >
                      <div className="text-[10px] font-mono text-[#10B981] uppercase">{cap.badge}</div>
                      <div className="text-xs font-bold mt-0.5">{cap.title}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {data.subSubmenus.map((cap) => (
            <div key={cap.id} id={cap.id} className="scroll-mt-28" />
          ))}

          <AiSalesCapabilityShowcase
            cap={selected}
            pattern="pricing-matrix"
            allCaps={data.subSubmenus}
          />
        </div>
      </section>

      {/* 4. CONSULTATION CTA */}
      <section className="py-10 bg-[#020617] text-white border-t border-slate-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-extrabold font-heading text-white">
              Stop leaking margin to unguided discounting.
            </h3>
            <p className="text-sm text-slate-400 mt-1">
              Review your price realization, packaging tiers, and deal-desk governance model.
            </p>
          </div>
          <Link
            to="/book-consultation"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-[#020617] text-sm font-bold shrink-0"
          >
            <span>Book Pricing Architecture Review</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

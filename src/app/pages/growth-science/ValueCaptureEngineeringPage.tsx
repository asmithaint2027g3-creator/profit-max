import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  FileCheck2,
  Scale,
  ShieldCheck
} from 'lucide-react';
import { page07ValueCaptureData } from './data/page07ValueCapture';
import {
  GrowthScienceCapabilityShowcase,
  useGrowthScienceHashNavigation
} from './GrowthScienceCapabilityShowcase';

const MONETIZATION_MODELS = [
  {
    id: 'subscription',
    name: 'Subscription',
    structure: 'Recurring fixed or tiered fee per period (seat, workspace, or capability tier).',
    inputs: 'Baseline usage tier, support SLA, and renewal term.',
    appropriateWhen: 'Customer value is continuous and predictable across teams.'
  },
  {
    id: 'usage',
    name: 'Usage-Based',
    structure: 'Fees scale with measurable consumption (API calls, records, transactions, compute).',
    inputs: 'Metered telemetry, unit rate card, and volume thresholds.',
    appropriateWhen: 'Customer value grows directly alongside operational volume.'
  },
  {
    id: 'outcome',
    name: 'Outcome-Based',
    structure: 'Commercial fee linked partially or fully to verified business results.',
    inputs: 'Agreed baseline, attribution rules, and independent measurement audit.',
    appropriateWhen: 'Impact is cleanly isolated and mutually verifiable.'
  },
  {
    id: 'licensing',
    name: 'Licensing',
    structure: 'Rights-based access to proprietary software, IP, or data assets.',
    inputs: 'Deployment scope, entity count, and geographic rights.',
    appropriateWhen: 'Buyers require on-premise, embedded, or multi-entity rights.'
  },
  {
    id: 'service',
    name: 'Service-Based',
    structure: 'Retainer, milestone, or deliverable-scoped advisory and implementation.',
    inputs: 'Scope boundaries, specialist hours, and acceptance criteria.',
    appropriateWhen: 'Bespoke transformation or managed execution drives primary value.'
  },
  {
    id: 'value-share',
    name: 'Value-Sharing',
    structure: 'Shared upside model combining a base fee with a negotiated share of incremental gain.',
    inputs: 'Verified cost savings or incremental margin baseline.',
    appropriateWhen: 'Both parties co-invest in measurable commercial transformation.'
  }
];

export default function ValueCaptureEngineeringPage() {
  const data = page07ValueCaptureData;
  const { activeCapId, setActiveCapId } = useGrowthScienceHashNavigation(
    data,
    'Value Capture Engineering | Growth Science | ProfitMachines',
    'Connect delivered customer value to durable monetization structures, price protection, and CFO economic proof.'
  );
  const selected = data.subSubmenus.find((s) => s.id === activeCapId) || data.subSubmenus[0];
  const [modelId, setModelId] = useState<string>(MONETIZATION_MODELS[0].id);
  const activeModel =
    MONETIZATION_MODELS.find((m) => m.id === modelId) || MONETIZATION_MODELS[0];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. VALUE CAPTURE HERO: Economic Architecture Diagram */}
      <section className="bg-[#020617] text-white pt-20 pb-10 sm:pt-24 sm:pb-12 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-5">
            <Link to="/growth-science" className="hover:text-white">
              Growth Science
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#10B981] font-semibold">{data.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center mb-8">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[#10B981] font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <Scale className="w-3.5 h-3.5" />
                <span>Customer Value-to-Revenue Architecture</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight font-heading mb-4 leading-[1.1]">
                Connect the Value You Deliver to the Revenue You Capture
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed mb-6">
                Design monetization architectures, value-share mechanics, price floors, and
                finance-ready economic proof that align supplier compensation with validated customer
                outcomes.
              </p>
              <a
                href="#value-capture-architecture"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-[#020617] text-sm font-bold"
              >
                <span>Explore Monetization Architecture</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-slate-800 bg-[#0F172A] shadow-xl">
                <img
                  src="/images/growth-science/value-capture-engineering.jpg"
                  alt="Customer value-to-revenue economic architecture"
                  className="w-full h-56 object-cover"
                />
              </div>
            </div>
          </div>

          {/* Customer Value Flow Diagram */}
          <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#10B981]">
                Customer Value Flow
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Actual outcomes &amp; financial value must be validated
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
              {[
                '01 Customer Problem',
                '02 Business Value',
                '03 Measurable Outcome',
                '04 Commercial Agreement',
                '05 Revenue Captured'
              ].map((step) => (
                <div
                  key={step}
                  className="p-3.5 rounded-xl bg-[#020617] border border-slate-800 text-xs font-bold text-center text-white"
                >
                  {step}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. SELECTABLE MONETIZATION ARCHITECTURE */}
      <section className="py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div>
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              Monetization Architecture · 6 Commercial Structures
            </div>
            <h2 className="text-2xl font-extrabold text-[#020617] font-heading">
              Select a Monetization Model to Inspect Structure &amp; Fit
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {MONETIZATION_MODELS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setModelId(m.id)}
                className={`p-3 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer ${
                  m.id === activeModel.id
                    ? 'bg-[#020617] text-white border-[#020617]'
                    : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-5 rounded-2xl bg-white border border-[#E2E8F0]">
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-[#2563EB] mb-1">
                Commercial Structure
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{activeModel.structure}</p>
            </div>
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-emerald-700 mb-1">
                Required Inputs
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{activeModel.inputs}</p>
            </div>
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-slate-500 mb-1">
                When Appropriate
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{activeModel.appropriateWhen}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. NEGOTIATION, PRICE PROTECTION & CFO ECONOMIC PROOF */}
      <section className="py-10 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            <div className="p-5 rounded-2xl bg-slate-50 border border-[#E2E8F0]">
              <div className="text-xs font-mono font-bold uppercase text-[#2563EB] mb-1.5">
                Negotiation Frameworks &amp; Price Protection
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Equips teams with customer value evidence, clear pricing structure, procurement
                objection responses, defined price floors, margin guardrails, and approval
                authority boundaries.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-slate-50 border border-[#E2E8F0]">
              <div className="text-xs font-mono font-bold uppercase text-emerald-700 flex items-center gap-1.5 mb-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>Expansion Economics</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Aligns multi-year renewal and usage growth triggers so expanding customer scope
                captures fair incremental commercial value.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 p-6 rounded-2xl bg-[#020617] text-white space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-mono font-bold uppercase text-[#10B981] flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4" />
                <span>CFO Economic Proof Structure</span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                No fabricated financial returns
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              {[
                { k: 'Investment', v: 'License, implementation & enablement outlay' },
                { k: 'Operating Costs', v: 'Internal team time & integration effort' },
                { k: 'Expected Benefits', v: 'Validated commercial efficiency or margin levers' },
                { k: 'Assumptions', v: 'Explicit baseline & adoption inputs' },
                { k: 'Risks', v: 'Execution dependencies & timeline variance' },
                { k: 'Measurement Plan', v: 'Post-close review cadence & owner sign-off' }
              ].map((item) => (
                <div key={item.k} className="p-3 rounded-xl bg-[#0F172A] border border-slate-800">
                  <div className="font-bold text-blue-300">{item.k}</div>
                  <div className="text-[11px] text-slate-300 mt-1">{item.v}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. EIGHT VALUE CAPTURE CAPABILITIES */}
      <section id="value-capture-architecture" className="py-10 sm:py-12 bg-slate-50 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              8 Monetization Architecture Capabilities
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Connect Every Value Capture Component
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
                    VALUE 0{idx + 1}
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

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Workflow, Compass, CheckCircle2, ChevronRight, Globe, Layers
} from 'lucide-react';
import { gtmTransformationData } from '../../../data/offerings/gtmTransformationData';
import { GtmTransformationVisual } from '../../components/offerings/visuals/OfferingVisuals';
import OfferingsIntakeForm from '../../components/forms/OfferingsIntakeForm';
import {
  useCapabilityHashNavigation,
  CapabilityBusinessDetail,
  CategoryUsersAndKpis
} from '../../components/offerings/CapabilityExplorerUtils';

export default function GtmTransformation() {
  const data = gtmTransformationData;
  const { expandedCapId, setExpandedCapId, scrollToSection } = useCapabilityHashNavigation(data);
  const [activePillar, setActivePillar] = useState<'positioning' | 'packaging' | 'channels' | 'enablement'>('positioning');

  const selectedCap = data.capabilities.find((c) => c.id === expandedCapId) || data.capabilities[0];

  const navItems = [
    { id: 'gtm-strategy', label: 'GTM Strategy' },
    { id: 'operating-model', label: 'Operating Model' },
    { id: 'alignment', label: 'Alignment' },
    { id: 'market-entry', label: 'Market Entry' },
    { id: 'capabilities', label: 'Roadmap' },
    { id: 'execution', label: 'Execution' }
  ];

  const pillarDetails = {
    positioning: {
      title: 'ICP Alignment & Value Positioning',
      detail: 'Translate product capabilities into clear commercial value propositions tailored to executive buyers.',
      deliverables: ['Target segment prioritization matrix', 'Differentiated value positioning framework', 'Role-specific messaging playbooks']
    },
    packaging: {
      title: 'Product & Commercial Packaging',
      detail: 'Align pricing tiers, packaging boundaries, and commercial terms with how enterprise buyers derive value.',
      deliverables: ['Tier & packaging architecture', 'Commercial discounting guardrails', 'Expansion-ready upgrade paths']
    },
    channels: {
      title: 'Channel & Market Entry Strategy',
      detail: 'Coordinate direct sales, partner ecosystems, and regional expansion under one unified commercial plan.',
      deliverables: ['Partner & co-sell readiness criteria', 'Market entry sequencing & localization', 'Channel conflict prevention rules']
    },
    enablement: {
      title: 'Cross-Functional GTM Execution',
      detail: 'Align product, marketing, sales, and customer success around shared launch milestones and operating cadences.',
      deliverables: ['Launch readiness scorecard', 'Cross-functional workflow handoffs', 'Executive operating review cadence']
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans">
      {/* ── EDITORIAL EXECUTIVE HERO ── */}
      <section id="gtm-strategy" className="bg-[#020617] text-white pt-14 pb-16 sm:pt-20 sm:pb-20 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400 mb-6">
            <Link to="/offerings" className="hover:text-blue-400 transition-colors">Offerings</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            <span className="text-blue-400 font-bold">{data.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-5">
              <span className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-blue-400 block">
                Executive Strategy & Transformation Roadmap
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight font-heading leading-[1.1]">
                Align Strategy, Positioning and Cross-Functional GTM Execution.
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
                Unify market entry planning, value proposition design, commercial packaging, and team operating models so new initiatives scale cleanly.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#2563EB] hover:bg-blue-500 text-white text-sm font-bold transition-all"
                >
                  <span>Book Consultation</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#operating-model"
                  onClick={(e) => scrollToSection(e, 'operating-model')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-sm font-bold transition-all"
                >
                  <span>Explore Operating Model</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-slate-700 shadow-2xl bg-slate-900 aspect-[16/10]">
                <img
                  src="/images/offerings/gtm-transformation.jpg"
                  alt="Executive go-to-market strategy and transformation roadmap diagram"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STRATEGIC GTM OPERATING MODEL & ALIGNMENT ── */}
      <section id="operating-model" className="py-8 sm:py-10 bg-slate-50 border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6">
              <GtmTransformationVisual />
            </div>
            <div id="alignment" className="lg:col-span-6 space-y-5 scroll-mt-28">
              <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block">
                Cross-Functional Alignment Model
              </span>
              <h2 className="text-3xl font-extrabold text-slate-900 font-heading">
                Four Pillars of a Cohesive Go-to-Market System
              </h2>

              <div className="flex flex-wrap gap-2">
                {([
                  { key: 'positioning', label: 'Positioning' },
                  { key: 'packaging', label: 'Packaging' },
                  { key: 'channels', label: 'Channels' },
                  { key: 'enablement', label: 'Execution' }
                ] as const).map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setActivePillar(p.key)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      activePillar === p.key
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:border-blue-400'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
                <h3 className="text-xl font-bold text-slate-900 font-heading">{pillarDetails[activePillar].title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{pillarDetails[activePillar].detail}</p>
                <div className="space-y-2 pt-2">
                  {pillarDetails[activePillar].deliverables.map((d) => (
                    <div key={d} className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                      <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                      <span>{d}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── MARKET ENTRY DECISION FRAMEWORK ── */}
      <section id="market-entry" className="py-12 sm:py-14 bg-white border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-8">
            <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block mb-2">
              Market Entry & Transformation Roadmap
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-heading">
              Phased Execution From Strategy to Field Adoption
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            {data.workflow.map((step) => (
              <div key={step.stepNumber} className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-mono font-bold text-[#2563EB] mb-2">PHASE {step.stepNumber}</div>
                <h3 className="text-base font-bold text-slate-900 mb-2">{step.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{step.objective}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CAPABILITY EXPLORER (2-COLUMN EDITORIAL CARDS, ALL 10 ANCHORS) ── */}
      <section id="capabilities" className="py-8 sm:py-10 bg-slate-50 border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-8">
            <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block mb-2">
              GTM Transformation Capabilities
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-heading">
              Ten GTM Transformation Capabilities
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-8">
            {data.capabilities.map((cap, idx) => {
              const isSelected = selectedCap.id === cap.id;
              return (
                <button
                  key={cap.id}
                  id={cap.id}
                  type="button"
                  onClick={() => setExpandedCapId(cap.id)}
                  className={`p-4 rounded-xl border text-left transition-all flex items-center justify-between gap-3 scroll-mt-32 cursor-pointer ${
                    isSelected
                      ? 'bg-[#0F172A] border-[#0F172A] text-white shadow-md'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-blue-400'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`text-xs font-mono font-bold shrink-0 ${isSelected ? 'text-blue-300' : 'text-slate-400'}`}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-sm font-bold truncate">{cap.title}</span>
                  </div>
                  <ChevronRight className={`w-4 h-4 shrink-0 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                </button>
              );
            })}
          </div>

          <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <h3 className="text-2xl font-extrabold text-slate-900 font-heading mb-4">
              {selectedCap.title}
            </h3>
            <CapabilityBusinessDetail cap={selectedCap} />
          </div>
        </div>
      </section>

      {/* ── TARGET USERS & KPI MEASUREMENT FRAMEWORK ── */}
      <section className="py-8 sm:py-10 bg-[#020617] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <CategoryUsersAndKpis data={data} theme="dark" layoutStyle="executive-rows" />
        </div>
      </section>

      {/* ── EXECUTION & CONVERSION ── */}
      <section id="execution" className="py-8 sm:py-10 bg-white scroll-mt-28">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-6">
          <h2 className="text-3xl font-extrabold text-slate-900 font-heading mb-3">
            Design Your Go-to-Market Transformation
          </h2>
          <p className="text-base text-slate-600">
            Schedule a strategy session to align your value proposition, commercial packaging, and market-entry roadmap.
          </p>
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <OfferingsIntakeForm pageContext={data.title} defaultObjective={data.title} />
        </div>
      </section>
    </div>
  );
}

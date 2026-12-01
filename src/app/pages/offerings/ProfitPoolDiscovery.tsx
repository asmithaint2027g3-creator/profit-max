import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Search, Layers, Target, Compass, CheckCircle2, AlertTriangle, ChevronRight
} from 'lucide-react';
import { profitPoolDiscoveryData } from '../../../data/offerings/profitPoolDiscoveryData';
import { ProfitPoolDiscoveryVisual } from '../../components/offerings/visuals/OfferingVisuals';
import OfferingsIntakeForm from '../../components/forms/OfferingsIntakeForm';
import {
  useCapabilityHashNavigation,
  CapabilityBusinessDetail,
  CategoryUsersAndKpis
} from '../../components/offerings/CapabilityExplorerUtils';

export default function ProfitPoolDiscovery() {
  const data = profitPoolDiscoveryData;
  const { expandedCapId, setExpandedCapId, scrollToSection } = useCapabilityHashNavigation(data);
  const [activeSegmentTab, setActiveSegmentTab] = useState<'high-margin' | 'whitespace' | 'at-risk'>('high-margin');

  const selectedCap = data.capabilities.find((c) => c.id === expandedCapId) || data.capabilities[0];

  const navItems = [
    { id: 'market-landscape', label: 'Market Landscape' },
    { id: 'profit-pools', label: 'Profit Pools' },
    { id: 'segmentation', label: 'Segmentation' },
    { id: 'capabilities', label: 'Opportunity Explorer' },
    { id: 'methodology', label: 'Methodology' },
    { id: 'business-impact', label: 'Business Impact' }
  ];

  const segmentProfiles = {
    'high-margin': {
      title: 'High-Yield Core Segments',
      focus: 'Concentrate commercial capacity where gross margin and retention align.',
      signals: ['Strong willingness-to-pay for core capabilities', 'Low cost-to-serve and minimal custom support', 'High multi-year expansion potential'],
      action: 'Prioritize dedicated outbound & executive sponsorship'
    },
    whitespace: {
      title: 'Uncontested Market Whitespace',
      focus: 'Capture underserved buyer cohorts ignored by legacy horizontal competitors.',
      signals: ['Clear operational pain without tailored alternatives', 'Faster buyer consensus due to unmet need', 'High differentiation and pricing power'],
      action: 'Launch targeted market-entry positioning and ICP pilots'
    },
    'at-risk': {
      title: 'Margin-Eroding / Low-Fit Accounts',
      focus: 'Diagnose where discounting and high service overhead quietly destroy profit.',
      signals: ['Frequent non-standard pricing concessions', 'Heavy onboarding and support drag', 'Low expansion probability after initial purchase'],
      action: 'Re-price, re-package, or re-allocate acquisition spend'
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans">
      {/* ── WIDE STRATEGIC HERO (DEEP NAVY) ── */}
      <section id="market-landscape" className="bg-[#020617] text-white pt-20 pb-8 sm:pt-24 sm:pb-10 border-b border-slate-800 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400 mb-5">
            <Link to="/offerings" className="hover:text-blue-400 transition-colors">Offerings</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            <span className="text-blue-400 font-bold">{data.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-xs font-mono font-bold uppercase tracking-wider">
                <Search className="w-3.5 h-3.5" />
                <span>Strategic Market Intelligence</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight font-heading leading-[1.12]">
                Discover Where Profit Concentrates Before You Scale Spend.
              </h1>
                <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
                  Identify profitable markets, underserved customer segments, and overlooked revenue opportunities—so commercial teams stop chasing low-margin volume.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    to="/book-consultation"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#2563EB] hover:bg-blue-500 text-white text-sm font-bold transition-all shadow-lg shadow-blue-600/25"
                  >
                    <span>Book Consultation</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <a
                    href="#capabilities"
                    onClick={(e) => scrollToSection(e, 'capabilities')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-sm font-bold transition-all"
                  >
                    <span>Explore 10 Capabilities</span>
                  </a>
                </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-slate-700/80 shadow-2xl bg-slate-900 aspect-[16/10]">
                <img
                  src="/images/offerings/profit-pool-discovery.jpg"
                  alt="Strategic market opportunity landscape and profit pool mapping"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── PROFIT POOL MAPPING & COMPETITIVE POSITIONING ── */}
      <section id="profit-pools" className="py-8 sm:py-10 bg-slate-50 border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-5">
              <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block">
                Profit Pool Mapping & Whitespace
              </span>
              <h2 className="text-3xl font-extrabold text-slate-900 font-heading">
                Separate High-Margin Opportunity From Low-Yield Noise
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Total addressable market estimates often hide the reality that only specific customer segments generate durable contribution margin. We map profit concentration across verticals, deal sizes, and buyer profiles.
              </p>
              <div className="space-y-3">
                {data.challenges.slice(0, 3).map((ch) => (
                  <div key={ch.id} className="p-4 rounded-xl bg-white border border-slate-200 flex items-start gap-3">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-1" />
                    <div>
                      <div className="text-sm font-bold text-slate-900">{ch.title}</div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ch.commercialConsequence}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:col-span-6">
              <ProfitPoolDiscoveryVisual />
            </div>
          </div>
        </div>
      </section>

      {/* ── INTERACTIVE SEGMENTATION & ATTRACTIVENESS MATRIX ── */}
      <section id="segmentation" className="py-8 sm:py-10 bg-white border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-8">
            <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block mb-2">
              Customer Segment & Attractiveness Matrix
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-heading mb-3">
              Prioritize Segments by Economic Fit, Not Guesswork
            </h2>
          </div>

          <div className="flex flex-wrap gap-2 mb-6">
            {([
              { id: 'high-margin', label: 'High-Yield Core Segments' },
              { id: 'whitespace', label: 'Uncontested Market Whitespace' },
              { id: 'at-risk', label: 'Margin-Eroding / Low-Fit Accounts' }
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSegmentTab(tab.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeSegmentTab === tab.id
                  ? 'bg-[#0F172A] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6 sm:p-8 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-3">
              <h3 className="text-2xl font-bold text-slate-900 font-heading">
                {segmentProfiles[activeSegmentTab].title}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {segmentProfiles[activeSegmentTab].focus}
              </p>
              <div className="space-y-2 pt-2">
                {segmentProfiles[activeSegmentTab].signals.map((s) => (
                  <div key={s} className="flex items-center gap-2 text-sm text-slate-800">
                    <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                    <span>{s}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:col-span-5 p-5 rounded-xl bg-white border border-slate-200">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2563EB] mb-1">
                Recommended Commercial Decision
              </div>
              <div className="text-base font-bold text-slate-900 mb-3">
                {segmentProfiles[activeSegmentTab].action}
              </div>
              <Link to="/book-consultation" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] hover:text-blue-700">
                <span>Evaluate Your Segment Mix</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── SPLIT-PANE MASTER-DETAIL CAPABILITY EXPLORER (ALL 10 ANCHORS PRESERVED) ── */}
      <section id="capabilities" className="py-8 sm:py-10 bg-slate-50 border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block mb-2">
              Opportunity Explorer · 10 Capabilities
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-heading mb-3">
              Profit Pool Discovery Capabilities
            </h2>
            <p className="text-base text-slate-600">
              Select any capability on the left to inspect the business problem it resolves, how it works, and the decision outcomes it supports.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Master List with all 10 Anchor IDs */}
            <div className="lg:col-span-4 space-y-2">
              {data.capabilities.map((cap, idx) => {
                const isSelected = selectedCap.id === cap.id;
                return (
                  <button
                    key={cap.id}
                    id={cap.id}
                    type="button"
                    onClick={() => setExpandedCapId(cap.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-2 scroll-mt-32 cursor-pointer ${isSelected
                      ? 'bg-[#2563EB] border-[#2563EB] text-white shadow-md'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-blue-400'
                      }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`text-xs font-mono font-bold shrink-0 ${isSelected ? 'text-blue-200' : 'text-slate-400'}`}>
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-sm font-bold truncate">{cap.title}</span>
                    </div>
                    <ChevronRight className={`w-4 h-4 shrink-0 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                  </button>
                );
              })}
            </div>

            {/* Right Detail Panel */}
            <div className="lg:col-span-8 p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 shadow-sm">
              <div className="pb-4 border-b border-slate-100 mb-5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2563EB]">
                    {selectedCap.groupName}
                  </span>
                  <h3 className="text-2xl font-extrabold text-slate-900 font-heading mt-0.5">
                    {selectedCap.title}
                  </h3>
                </div>
              </div>
              <CapabilityBusinessDetail cap={selectedCap} />
            </div>
          </div>
        </div>
      </section>

      {/* ── METHODOLOGY ── */}
      <section id="methodology" className="py-8 sm:py-10 bg-white border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block mb-2">
              Decision Framework
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-heading">
              How Profit Pool Discovery Works
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            {data.workflow.map((step) => (
              <div key={step.stepNumber} className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-mono font-bold text-[#2563EB] mb-2">STEP {step.stepNumber}</div>
                <h3 className="text-base font-bold text-slate-900 font-heading mb-2">{step.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{step.objective}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TARGET USERS & KPI MEASUREMENT FRAMEWORK ── */}
      <section className="py-8 sm:py-10 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <CategoryUsersAndKpis data={data} theme="light" layoutStyle="grouped-cards" />
        </div>
      </section>

      {/* ── BUSINESS IMPACT & CONSULTATION ── */}
      <section id="business-impact" className="py-8 sm:py-10 bg-[#020617] text-white scroll-mt-28">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white font-heading mb-3">
            Prioritize Your Highest-Margin Growth Opportunities
          </h2>
            <p className="text-base text-slate-300">
              Schedule a confidential session to map your market whitespace, customer profitability, and revenue leakage points.
            </p>
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <OfferingsIntakeForm pageContext={data.title} defaultObjective={data.title} />
        </div>
      </section>
    </div>
  );
}

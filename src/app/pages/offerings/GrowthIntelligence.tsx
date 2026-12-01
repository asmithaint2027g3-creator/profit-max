import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Eye, BarChart3, CheckCircle2, ChevronRight, Sliders
} from 'lucide-react';
import { growthIntelligenceData } from '../../../data/offerings/growthIntelligenceData';
import { GrowthIntelligenceVisual } from '../../components/offerings/visuals/OfferingVisuals';
import OfferingsIntakeForm from '../../components/forms/OfferingsIntakeForm';
import {
  useCapabilityHashNavigation,
  CapabilityBusinessDetail,
  CategoryUsersAndKpis
} from '../../components/offerings/CapabilityExplorerUtils';

export default function GrowthIntelligence() {
  const data = growthIntelligenceData;
  const { expandedCapId, setExpandedCapId, scrollToSection } = useCapabilityHashNavigation(data);
  const [selectedDriver, setSelectedDriver] = useState<'economics' | 'pricing' | 'forecasting'>('economics');

  const selectedCap = data.capabilities.find((c) => c.id === expandedCapId) || data.capabilities[0];

  const navItems = [
    { id: 'revenue-drivers', label: 'Revenue Drivers' },
    { id: 'customer-economics', label: 'Customer Economics' },
    { id: 'unit-economics', label: 'Unit Economics' },
    { id: 'pricing', label: 'Pricing' },
    { id: 'capabilities', label: 'Market Intelligence' },
    { id: 'decisions', label: 'Decisions' }
  ];

  const driverViews = {
    economics: {
      title: 'Customer & Cohort Unit Economics',
      summary: 'Compare acquisition cost, gross margin, and retention behavior across customer cohorts to focus capital on durable segments.',
      points: ['Cohort contribution margin visibility', 'LTV-to-CAC payback tracking by segment', 'Clear visibility into high-cost-to-serve accounts']
    },
    pricing: {
      title: 'Pricing Power & Monetization Analysis',
      summary: 'Evaluate realized contract pricing versus list structure to isolate discounting leakage and packaging upside.',
      points: ['Price realization across deal sizes and reps', 'Packaging tier alignment to customer usage', 'Quantified margin impact of pricing changes']
    },
    forecasting: {
      title: 'Scenario Modeling & Capital Allocation',
      summary: 'Test hiring, channel investment, and pricing scenarios before committing annual operating budgets.',
      points: ['Driver-based bookings and cash-flow modeling', 'Sensitivity analysis on conversion and cycle length', 'Prioritized growth initiative portfolio']
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans">
      {/* ── DATA-LED EDITORIAL HERO ── */}
      <section id="revenue-drivers" className="bg-slate-50 pt-20 pb-8 sm:pt-24 sm:pb-10 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-500 mb-5">
            <Link to="/offerings" className="hover:text-[#2563EB] transition-colors">Offerings</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[#2563EB] font-bold">{data.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-mono font-bold uppercase tracking-wider">
                <Eye className="w-3.5 h-3.5" />
                <span>Business Decision Intelligence</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight font-heading leading-[1.12]">
                Understand Revenue Drivers and Make Better Growth Decisions.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                Connect unit economics, customer profitability, pricing analysis, and scenario modeling so executives allocate capital with evidence.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold transition-all shadow-md"
                >
                  <span>Book Consultation</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#customer-economics"
                  onClick={(e) => scrollToSection(e, 'customer-economics')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-sm font-bold transition-all"
                >
                  <span>Explore Decision Matrix</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-xl bg-white aspect-[16/10]">
                <img
                  src="/images/offerings/growth-intelligence.jpg"
                  alt="Revenue driver analysis and customer economics decision matrix"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── INTERACTIVE CUSTOMER ECONOMICS & DRIVER MATRIX ── */}
      <section id="customer-economics" className="py-8 sm:py-10 bg-white border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div id="unit-economics" className="lg:col-span-6 space-y-5 scroll-mt-28">
              <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block">
                Decision Support Framework
              </span>
              <h2 className="text-3xl font-extrabold text-slate-900 font-heading">
                Connect Financial Rigor to Commercial Execution
              </h2>

              <div className="flex flex-wrap gap-2">
                {([
                  { key: 'economics', label: 'Unit Economics' },
                  { key: 'pricing', label: 'Pricing Analysis' },
                  { key: 'forecasting', label: 'Scenario Modeling' }
                ] as const).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setSelectedDriver(tab.key)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      selectedDriver === tab.key
                        ? 'bg-[#0F172A] border-[#0F172A] text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-blue-400'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div id="pricing" className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 scroll-mt-28">
                <h3 className="text-xl font-bold text-slate-900 font-heading">
                  {driverViews[selectedDriver].title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {driverViews[selectedDriver].summary}
                </p>
                <div className="space-y-2 pt-2">
                  {driverViews[selectedDriver].points.map((pt) => (
                    <div key={pt} className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                      <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                      <span>{pt}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-2">
              <div className="text-[11px] font-mono text-slate-500 text-right">
                * Sample visualization shown for illustrative purposes
              </div>
              <GrowthIntelligenceVisual />
            </div>
          </div>
        </div>
      </section>

      {/* ── CAPABILITY EXPLORER (ALL 10 ANCHORS) ── */}
      <section id="capabilities" className="py-8 sm:py-10 bg-slate-50 border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block mb-2">
              Growth Intelligence Capabilities
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-heading">
              Ten Growth Intelligence Capabilities
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-2">
              {data.capabilities.map((cap, idx) => {
                const isSelected = selectedCap.id === cap.id;
                return (
                  <button
                    key={cap.id}
                    id={cap.id}
                    type="button"
                    onClick={() => setExpandedCapId(cap.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-2 scroll-mt-32 cursor-pointer ${
                      isSelected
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

            <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 shadow-sm">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2563EB] block mb-1">
                {selectedCap.groupName}
              </span>
              <h3 className="text-2xl font-extrabold text-slate-900 font-heading mb-5">
                {selectedCap.title}
              </h3>
              <CapabilityBusinessDetail cap={selectedCap} />
            </div>
          </div>
        </div>
      </section>

      {/* ── TARGET USERS & KPI MEASUREMENT FRAMEWORK ── */}
      <section className="py-8 sm:py-10 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <CategoryUsersAndKpis data={data} theme="light" layoutStyle="matrix-grid" />
        </div>
      </section>

      {/* ── EXECUTIVE DECISIONS & INTAKE ── */}
      <section id="decisions" className="py-8 sm:py-10 bg-[#020617] text-white scroll-mt-28">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-6">
          <h2 className="text-3xl font-extrabold text-white font-heading mb-3">
            Prioritize Your Highest-Return Growth Levers
          </h2>
          <p className="text-base text-slate-300">
            Schedule an executive briefing to review your revenue driver model, unit economics, and capital allocation options.
          </p>
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <OfferingsIntakeForm pageContext={data.title} defaultObjective={data.title} />
        </div>
      </section>
    </div>
  );
}

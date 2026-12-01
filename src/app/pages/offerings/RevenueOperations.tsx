import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Gauge, Database, Workflow, CheckCircle2, ChevronRight
} from 'lucide-react';
import { revenueOperationsData } from '../../../data/offerings/revenueOperationsData';
import { RevenueOperationsVisual } from '../../components/offerings/visuals/OfferingVisuals';
import OfferingsIntakeForm from '../../components/forms/OfferingsIntakeForm';
import {
  useCapabilityHashNavigation,
  CapabilityBusinessDetail,
  CategoryUsersAndKpis
} from '../../components/offerings/CapabilityExplorerUtils';

export default function RevenueOperations() {
  const data = revenueOperationsData;
  const { expandedCapId, setExpandedCapId, scrollToSection } = useCapabilityHashNavigation(data);
  const [activeLayer, setActiveLayer] = useState<'data' | 'handoffs' | 'forecasting'>('data');

  const navItems = [
    { id: 'operating-architecture', label: 'Operating Architecture' },
    { id: 'crm-data', label: 'CRM & Data' },
    { id: 'workflows', label: 'Workflows' },
    { id: 'forecasting', label: 'Forecasting' },
    { id: 'capabilities', label: 'Monitoring' },
    { id: 'performance', label: 'Performance' }
  ];

  const operatingLayers = {
    data: {
      title: 'Unified CRM & Revenue Data Hygiene',
      desc: 'Standardize account hierarchies, deduplicate records, and maintain reliable attribution across marketing, sales, and finance.',
      items: ['Clean account & contact data model', 'Consistent stage & source definitions', 'Automated enrichment and audit rules']
    },
    handoffs: {
      title: 'Cross-Functional Workflows & Handoffs',
      desc: 'Eliminate manual handoff delays between marketing qualification, sales execution, and customer onboarding.',
      items: ['Clear lead-to-opportunity SLA rules', 'Automated deal desk & approval routing', 'Clean closed-won handoff to onboarding']
    },
    forecasting: {
      title: 'Pipeline Governance & Forecast Visibility',
      desc: 'Give CROs and CFOs one consistent view of pipeline coverage, territory capacity, and revenue predictability.',
      items: ['Stage-weighted pipeline inspection', 'Balanced territory & quota modeling', 'Contract-to-cash leakage monitoring']
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans">
      {/* ── ARCHITECTURE-LED BLUEPRINT HERO ── */}
      <section id="operating-architecture" className="bg-white pt-20 pb-8 sm:pt-24 sm:pb-10 sm:pb-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-500 mb-6">
            <Link to="/offerings" className="hover:text-[#2563EB] transition-colors">Offerings</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[#2563EB] font-bold">{data.title}</span>
          </div>

          <div className="max-w-4xl mb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-mono font-bold uppercase tracking-wider mb-4">
              <Gauge className="w-3.5 h-3.5" />
              <span>Enterprise Revenue Control Center</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight font-heading leading-[1.12] mb-4">
              Connect Teams, Processes, Systems and Revenue Information.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-3xl">
              Replace disconnected tools and manual spreadsheets with a unified revenue operating model, clean CRM data architecture, and reliable forecasting visibility.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8">
              <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-xl bg-slate-50 aspect-[16/9]">
                <img
                  src="/images/offerings/revenue-operations.jpg"
                  alt="Connected enterprise revenue operations architecture diagram"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-4 space-y-4">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                <Database className="w-5 h-5 text-[#2563EB] mb-2" />
                <div className="text-sm font-bold text-slate-900 mb-1">Single Source of Revenue Truth</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Unify CRM, marketing automation, billing, and capacity planning into one governed operating view.
                </p>
              </div>
              <Link
                to="/book-consultation"
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold transition-all shadow-md"
              >
                <span>Book Consultation</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#capabilities"
                onClick={(e) => scrollToSection(e, 'capabilities')}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold transition-all"
              >
                <span>Inspect RevOps Capabilities</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── CONNECTED SYSTEMS ARCHITECTURE & INTERACTIVE OPERATING MODEL ── */}
      <section id="crm-data" className="py-8 sm:py-10 bg-[#020617] text-white border-b border-slate-800 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6">
              <RevenueOperationsVisual />
            </div>
            <div id="workflows" className="lg:col-span-6 space-y-5 scroll-mt-28">
              <span className="text-xs font-mono font-bold text-blue-400 uppercase tracking-widest block">
                Interactive Operating Model
              </span>
              <h2 className="text-3xl font-extrabold text-white font-heading">
                Eliminate Silos Across Marketing, Sales & Finance
              </h2>
              <div className="flex flex-wrap gap-2">
                {([
                  { key: 'data', label: 'CRM & Data' },
                  { key: 'handoffs', label: 'Workflows & Handoffs' },
                  { key: 'forecasting', label: 'Forecast & Governance' }
                ] as const).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveLayer(tab.key)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      activeLayer === tab.key
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-slate-900 text-slate-300 border border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-6 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3">
                <h3 className="text-lg font-bold text-white">{operatingLayers[activeLayer].title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{operatingLayers[activeLayer].desc}</p>
                <div className="space-y-2 pt-2">
                  {operatingLayers[activeLayer].items.map((item) => (
                    <div key={item} className="flex items-center gap-2 text-xs text-emerald-300">
                      <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FORECAST & MONITORING METHODOLOGY ── */}
      <section id="forecasting" className="py-12 sm:py-14 bg-slate-50 border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-extrabold text-slate-900 font-heading mb-6">
            Operational Improvement Methodology
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {data.workflow.map((w) => (
              <div key={w.stepNumber} className="p-5 rounded-2xl bg-white border border-slate-200">
                <div className="text-xs font-mono font-bold text-[#2563EB] mb-1.5">PHASE {w.stepNumber}</div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">{w.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{w.objective}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 2-COLUMN ARCHITECTURAL BLUEPRINT CAPABILITIES (ALL 10 ANCHORS) ── */}
      <section id="capabilities" className="py-8 sm:py-10 bg-white border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block mb-2">
              RevOps Control Capabilities
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-heading">
              Ten Revenue Operations Capabilities
            </h2>
          </div>

          <div className="space-y-4">
            {data.capabilities.map((cap, idx) => {
              const isExpanded = expandedCapId === cap.id;
              return (
                <div
                  key={cap.id}
                  id={cap.id}
                  className={`rounded-2xl border transition-all scroll-mt-32 ${
                    isExpanded ? 'border-[#2563EB] bg-white shadow-md' : 'border-slate-200 bg-slate-50/50 hover:bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedCapId(isExpanded ? '' : cap.id)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="text-xs font-mono font-bold text-[#2563EB] px-2.5 py-1 rounded-md bg-blue-50 border border-blue-200">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <div className="text-base font-bold text-slate-900 font-heading">{cap.title}</div>
                        <div className="text-xs text-slate-500">{cap.groupName}</div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#2563EB]">
                      {isExpanded ? 'Hide Details' : 'Inspect'}
                    </span>
                  </button>
                  {isExpanded && (
                    <div className="px-5 pb-6 pt-2 border-t border-slate-100">
                      <CapabilityBusinessDetail cap={cap} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── TARGET USERS & KPI MEASUREMENT FRAMEWORK ── */}
      <section className="py-8 sm:py-10 bg-[#020617] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <CategoryUsersAndKpis data={data} theme="dark" layoutStyle="matrix-grid" />
        </div>
      </section>

      {/* ── PERFORMANCE & CONVERSION ── */}
      <section id="performance" className="py-8 sm:py-10 bg-slate-50 scroll-mt-28">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-6">
          <h2 className="text-3xl font-extrabold text-slate-900 font-heading mb-3">
            Unify Your Revenue Operations
          </h2>
          <p className="text-base text-slate-600">
            Schedule a session to review your CRM architecture, cross-team workflows, and forecasting visibility.
          </p>
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <OfferingsIntakeForm pageContext={data.title} defaultObjective={data.title} />
        </div>
      </section>
    </div>
  );
}

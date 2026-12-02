import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Database,
  Gauge,
  Workflow
} from 'lucide-react';
import { revenueOperationsData } from '../../../data/offerings/revenueOperationsData';
import { submenuKpisById } from '../../../data/offerings/submenuKpis';
import OfferingsIntakeForm from '../../components/forms/OfferingsIntakeForm';
import { CategoryUsersAndKpis } from '../../components/offerings/CapabilityExplorerUtils';

const OPERATING_LAYERS = [
  {
    num: '01',
    title: 'Unified CRM & Revenue Data Hygiene',
    desc: 'Standardize account hierarchies, deduplicate records, and maintain reliable attribution across marketing, sales, and finance.',
    items: ['Clean account & contact data model', 'Consistent stage & source definitions', 'Automated enrichment and audit rules']
  },
  {
    num: '02',
    title: 'Cross-Functional Workflows & Handoffs',
    desc: 'Eliminate manual handoff delays between marketing qualification, sales execution, and customer onboarding.',
    items: ['Clear lead-to-opportunity SLA rules', 'Automated deal desk & approval routing', 'Clean closed-won handoff to onboarding']
  },
  {
    num: '03',
    title: 'Pipeline Governance & Forecast Visibility',
    desc: 'Give CROs and CFOs one consistent view of pipeline coverage, territory capacity, and revenue predictability.',
    items: ['Stage-weighted pipeline inspection', 'Balanced territory & quota modeling', 'Contract-to-cash leakage monitoring']
  }
];

export default function RevenueOperations() {
  const data = revenueOperationsData;
  const location = useLocation();

  useEffect(() => {
    document.title = `${data.title} | ProfitMachines Offerings`;
    if (location.hash) {
      const id = location.hash.replace(/^#/, '');
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.hash, data.title]);

  return (
    <div className="min-h-screen bg-white text-[#0F172A] font-sans">
      {/* SECTION 01 – FULL-WIDTH REVENUE ARCHITECTURE HERO */}
      <section
        id="operating-architecture"
        className="bg-white pt-16 pb-8 sm:pt-20 sm:pb-10 border-b border-[#E2E8F0]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link to="/offerings" className="hover:text-[#2563EB] transition-colors">
              Offerings
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[#2563EB] font-bold">{data.title}</span>
          </div>

          <div className="max-w-4xl space-y-3.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-[11px] font-bold uppercase tracking-wider">
              <Gauge className="w-3.5 h-3.5" />
              <span>Enterprise Revenue Control Center</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#020617] tracking-tight font-heading leading-[1.1]">
              Connect Teams, Processes, Systems and Revenue Information.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
              Replace disconnected tools and manual spreadsheets with a unified revenue operating
              model, clean CRM data architecture, and reliable forecasting visibility.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/book-consultation"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs sm:text-sm font-bold transition-colors"
              >
                <span>Book Consultation</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#capabilities"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-[#020617] border border-[#E2E8F0] text-xs sm:text-sm font-bold transition-colors"
              >
                <span>Inspect RevOps Capabilities</span>
              </a>
            </div>
          </div>

          {/* Full-Width Architecture Image + Executive KPI Bar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-8 rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-sm bg-slate-50 p-2.5 sm:p-3 aspect-[16/9]">
              <img
                src="/images/offerings/revenue-operations.jpg"
                alt="Connected enterprise revenue operations architecture diagram"
                className="w-full h-full object-cover rounded-xl"
              />
            </div>
            <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-3">
              {data.keyStats.map((stat) => (
                <div
                  key={stat.label}
                  className="p-3.5 rounded-xl bg-slate-50 border border-[#E2E8F0] border-l-2 border-l-[#2563EB] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#020617]">{stat.label}</div>
                    <div className="text-[11px] text-slate-600 leading-snug">{stat.context}</div>
                  </div>
                  <div className="text-xl sm:text-2xl font-extrabold text-[#2563EB] shrink-0">
                    {stat.metric}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02 – CONNECTED MARKETING, SALES & CUSTOMER OPERATIONS DIAGRAM */}
      <section id="crm-data" className="py-8 bg-slate-50/70 border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
                Connected Revenue System
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading mt-0.5">
                Synchronized Marketing, Sales &amp; Customer Operations
              </h2>
            </div>
            <span className="text-[11px] text-slate-500">Single Source of Revenue Truth</span>
          </div>

          {/* Connected Diagram Flow */}
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-center">
              <div className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0] space-y-1">
                <div className="text-[10px] font-bold uppercase text-[#2563EB]">System Node 01</div>
                <div className="text-sm font-extrabold text-[#020617]">Marketing &amp; Intent</div>
                <p className="text-xs text-slate-600">ICP scoring, attribution &amp; SLA routing</p>
              </div>
              <div className="hidden md:flex items-center justify-center text-[#2563EB]">
                <ArrowRight className="w-5 h-5" />
              </div>
              <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200 space-y-1">
                <div className="text-[10px] font-bold uppercase text-[#2563EB]">System Node 02</div>
                <div className="text-sm font-extrabold text-[#020617]">CRM &amp; Deal Desk</div>
                <p className="text-xs text-slate-600">Clean hierarchy, stage gates &amp; pricing</p>
              </div>
              <div className="hidden md:flex items-center justify-center text-[#2563EB]">
                <ArrowRight className="w-5 h-5" />
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0] space-y-1">
                <div className="text-[10px] font-bold uppercase text-[#2563EB]">System Node 03</div>
                <div className="text-sm font-extrabold text-[#020617]">CS &amp; Billing</div>
                <p className="text-xs text-slate-600">Onboarding handoff, renewals &amp; NRR</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#020617] flex items-center gap-1.5">
                <Database className="w-4 h-4 text-[#2563EB]" />
                Unified Data Layer &amp; Contract-to-Cash Governance
              </span>
              <span className="text-slate-600">
                Eliminates conflicting departmental spreadsheets and manual billing leakage
              </span>
            </div>
          </div>

          {/* 3 Concise Operational Challenges */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {data.challenges.map((ch) => (
              <div key={ch.id} className="p-4 rounded-xl bg-white border border-[#E2E8F0] space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#020617]">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                  <span>{ch.title}</span>
                </div>
                <p className="text-xs text-slate-600 leading-snug">{ch.commercialConsequence}</p>
                <div className="text-[11px] font-semibold text-[#2563EB]">
                  Decision: {ch.requiredExecutiveDecision}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 03 – 3-LAYER OPERATING MODEL (ALL VISIBLE) */}
      <section id="workflows" className="py-8 bg-white border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
              Operating Model Architecture
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading mt-0.5">
              Three Pillars of Revenue Operations Discipline
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {OPERATING_LAYERS.map((layer) => (
              <div
                key={layer.num}
                className="p-5 rounded-2xl bg-slate-50 border border-[#E2E8F0] border-t-2 border-t-[#2563EB] space-y-2.5"
              >
                <span className="text-xs font-bold text-[#2563EB]">LAYER {layer.num}</span>
                <h3 className="text-base font-extrabold text-[#020617] font-heading">
                  {layer.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">{layer.desc}</p>
                <ul className="space-y-1 pt-1">
                  {layer.items.map((item) => (
                    <li key={item} className="text-xs text-slate-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 04 – 10 REVENUE OPERATIONS CAPABILITIES (CONCISE 2-COLUMN GRID) */}
      <section id="capabilities" className="py-9 bg-slate-50/70 border-b border-[#E2E8F0] scroll-mt-24">
        <div id="forecasting" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
                Ten Revenue Operations Capabilities
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading mt-0.5">
                Process, Data, Capacity &amp; Forecast Governance
              </h2>
            </div>
            <span className="text-[11px] text-slate-500">
              
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {data.capabilities.map((cap, idx) => {
              const kpiList = submenuKpisById[cap.id] || [];
              return (
                <article
                  key={cap.id}
                  id={cap.id}
                  className="rounded-2xl bg-white border border-[#E2E8F0] p-5 flex flex-col justify-between gap-3.5 scroll-mt-24 shadow-2xs"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#2563EB] text-white text-[11px] font-bold">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                          {cap.groupName}
                        </span>
                      </div>
                      {cap.relatedCapabilities[0] && (
                        <Link
                          to={cap.relatedCapabilities[0].path}
                          className="text-[11px] font-bold text-[#2563EB] hover:underline inline-flex items-center gap-1"
                        >
                          <span>{cap.relatedCapabilities[0].name}</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}
                    </div>

                    <h3 className="text-lg font-extrabold text-[#020617] font-heading">
                      {cap.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{cap.shortSummary}</p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {cap.deliverables.map((del) => (
                        <span
                          key={del}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 border border-[#E2E8F0] text-[11px] font-semibold text-[#020617]"
                        >
                          <CheckCircle2 className="w-3 h-3 text-[#2563EB] shrink-0" />
                          <span>{del}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  {kpiList.length > 0 && (
                    <div className="pt-2.5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {kpiList.slice(0, 3).map((kpi, kIdx) => (
                        <div
                          key={kIdx}
                          className="p-2.5 rounded-xl bg-slate-50 border border-[#E2E8F0] flex flex-col justify-between gap-0.5"
                        >
                          <span className="text-[11px] font-bold text-[#020617] leading-tight">
                            {kpi.name}
                          </span>
                          <span className="text-base font-extrabold text-[#2563EB]">
                            {kpi.illustrativeValue}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 05 – STRUCTURED PROCESS ARCHITECTURE */}
      <section className="py-8 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#2563EB]">
            <Workflow className="w-4 h-4" />
            <span>RevOps Implementation Architecture</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {data.workflow.map((step) => (
              <div key={step.stepNumber} className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0] space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#2563EB]">
                  <span>PHASE {step.stepNumber}</span>
                  <span className="text-slate-500 font-normal">{step.duration}</span>
                </div>
                <div className="text-sm font-extrabold text-[#020617] font-heading">{step.title}</div>
                <p className="text-xs text-slate-600 leading-snug">{step.outputDeliverable}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 06 – CORE KPIS & CONSULTATION */}
      <section className="py-8 bg-slate-50/70 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <CategoryUsersAndKpis data={data} theme="light" layoutStyle="executive-rows" />
        </div>
      </section>

      <section id="performance" className="py-9 bg-white scroll-mt-24">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-5">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading mb-2">
            Unify Your Revenue Operations Architecture
          </h2>
          <p className="text-sm text-slate-600">
            Review CRM hygiene, cross-functional handoffs, and forecasting discipline with our
            RevOps architects.
          </p>
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <OfferingsIntakeForm pageContext={data.title} defaultObjective={data.title} />
        </div>
      </section>
    </div>
  );
}

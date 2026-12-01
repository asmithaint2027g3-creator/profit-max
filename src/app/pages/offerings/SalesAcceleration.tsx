import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, TrendingUp, Users, Shield, AlertCircle, CheckCircle2, ChevronRight
} from 'lucide-react';
import { salesAccelerationData } from '../../../data/offerings/salesAccelerationData';
import { SalesAccelerationVisual } from '../../components/offerings/visuals/OfferingVisuals';
import OfferingsIntakeForm from '../../components/forms/OfferingsIntakeForm';
import {
  useCapabilityHashNavigation,
  CapabilityBusinessDetail,
  CategoryUsersAndKpis
} from '../../components/offerings/CapabilityExplorerUtils';

export default function SalesAcceleration() {
  const data = salesAccelerationData;
  const { expandedCapId, setExpandedCapId, scrollToSection } = useCapabilityHashNavigation(data);
  const [activeStakeholder, setActiveStakeholder] = useState<'economic' | 'champion' | 'technical' | 'procurement'>('economic');

  const selectedCap = data.capabilities.find((c) => c.id === expandedCapId) || data.capabilities[0];

  const navItems = [
    { id: 'sales-intelligence', label: 'Sales Intelligence' },
    { id: 'deal-lifecycle', label: 'Deal Lifecycle' },
    { id: 'buying-committee', label: 'Buying Committee' },
    { id: 'deal-risk', label: 'Deal Risk' },
    { id: 'capabilities', label: 'Sales Execution' },
    { id: 'performance', label: 'Performance' }
  ];

  const stakeholderMap = {
    economic: {
      role: 'Economic Buyer (CRO / CFO / VP)',
      concern: 'Capital return, margin impact, and strategic alignment.',
      enablement: 'Equip reps with quantified business cases and clear ROI framing.'
    },
    champion: {
      role: 'Internal Champion (Director / VP)',
      concern: 'Solving operational bottlenecks without political risk.',
      enablement: 'Provide internal executive briefs and stakeholder alignment materials.'
    },
    technical: {
      role: 'Technical & Security Evaluators',
      concern: 'Integration effort, data privacy, and system reliability.',
      enablement: 'Automate security documentation and architectural validation responses.'
    },
    procurement: {
      role: 'Procurement & Legal Review',
      concern: 'Contract terms, pricing governance, and approval speed.',
      enablement: 'Enforce clear pricing guardrails and streamlined proposal workflows.'
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans">
      {/* ── SALES COMMAND CENTER HERO ── */}
      <section id="sales-intelligence" className="bg-[#0F172A] text-white pt-20 pb-8 sm:pt-24 sm:pb-10 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400 mb-5">
            <Link to="/offerings" className="hover:text-blue-400 transition-colors">Offerings</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            <span className="text-blue-400 font-bold">{data.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-mono font-bold uppercase tracking-wider">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Sales Command & Deal Execution</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight font-heading leading-[1.12]">
                Advance Complex Deals With Clarity and Execution Discipline.
              </h1>
              <p className="text-base text-slate-300 leading-relaxed">
                Improve sales execution, opportunity conversion, and deal progression across multi-stakeholder enterprise buying committees.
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
                  href="#buying-committee"
                  onClick={(e) => scrollToSection(e, 'buying-committee')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-sm font-bold transition-all"
                >
                  <span>Explore Buying Committee Map</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl overflow-hidden border border-slate-700 shadow-2xl bg-slate-950 aspect-[16/10]">
                <img
                  src="/images/offerings/sales-acceleration.jpg"
                  alt="Enterprise sales pipeline progression and buying committee alignment"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── DEAL LIFECYCLE & OPPORTUNITY PROGRESSION ── */}
      <section id="deal-lifecycle" className="py-8 sm:py-10 bg-white border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-4">
              <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block">
                Deal Lifecycle Progression
              </span>
              <h2 className="text-3xl font-extrabold text-slate-900 font-heading">
                Spot Deal Friction Before Quarter-End Slippage
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Most stalled deals fail silently weeks before the close date. We evaluate stakeholder engagement, stage-exit criteria, and competitive risk continuously across the deal lifecycle.
              </p>
              <div className="space-y-2.5 pt-2">
                {[
                  'Objective stage-exit verification across every deal stage',
                  'Early detection of single-threaded or inactive opportunities',
                  'Automated meeting preparation and follow-up workflow support'
                ].map((pt) => (
                  <div key={pt} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-1" />
                    <span>{pt}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:col-span-6">
              <SalesAccelerationVisual />
            </div>
          </div>
        </div>
      </section>

      {/* ── INTERACTIVE BUYING COMMITTEE RELATIONSHIP MAP ── */}
      <section id="buying-committee" className="py-8 sm:py-10 bg-slate-50 border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-8">
            <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block mb-2">
              Buying Committee Alignment
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-heading mb-3">
              Engage Every Decision-Maker in Complex Deals
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 grid grid-cols-2 gap-3">
              {([
                { key: 'economic', title: 'Economic Buyer', sub: 'CRO / CFO / VP' },
                { key: 'champion', title: 'Internal Champion', sub: 'Operational Lead' },
                { key: 'technical', title: 'Technical & Security', sub: 'IT / InfoSec' },
                { key: 'procurement', title: 'Procurement & Legal', sub: 'Commercial Review' }
              ] as const).map((node) => (
                <button
                  key={node.key}
                  type="button"
                  onClick={() => setActiveStakeholder(node.key)}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                    activeStakeholder === node.key
                      ? 'bg-[#2563EB] border-[#2563EB] text-white shadow-md'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-blue-400'
                  }`}
                >
                  <Users className={`w-5 h-5 mb-2 ${activeStakeholder === node.key ? 'text-blue-200' : 'text-[#2563EB]'}`} />
                  <div className="text-sm font-bold">{node.title}</div>
                  <div className={`text-xs mt-0.5 ${activeStakeholder === node.key ? 'text-blue-100' : 'text-slate-500'}`}>
                    {node.sub}
                  </div>
                </button>
              ))}
            </div>

            <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2563EB] block mb-1">
                  Stakeholder Alignment Playbook
                </span>
                <h3 className="text-2xl font-extrabold text-slate-900 font-heading mb-4">
                  {stakeholderMap[activeStakeholder].role}
                </h3>
                <div className="space-y-4 text-sm">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <strong className="text-slate-900 block mb-1">Primary Decision Priority:</strong>
                    <span className="text-slate-600">{stakeholderMap[activeStakeholder].concern}</span>
                  </div>
                  <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200/70">
                    <strong className="text-emerald-900 block mb-1">How ProfitMachines Equips Your Rep:</strong>
                    <span className="text-slate-700">{stakeholderMap[activeStakeholder].enablement}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── DEAL RISK DIAGNOSTICS ── */}
      <section id="deal-risk" className="py-12 sm:py-14 bg-white border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-extrabold text-slate-900 font-heading mb-6">
            Common Deal Execution Bottlenecks Solved
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {data.challenges.slice(0, 3).map((ch) => (
              <div key={ch.id} className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                <AlertCircle className="w-5 h-5 text-rose-600 mb-3" />
                <h3 className="text-base font-bold text-slate-900 mb-2">{ch.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-3">{ch.situation}</p>
                <div className="text-xs font-semibold text-[#2563EB] pt-3 border-t border-slate-200">
                  {ch.requiredExecutiveDecision}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CAPABILITY EXPLORER (GROUPED HORIZONTAL PILLS + DETAIL STAGE, ALL 10 ANCHORS) ── */}
      <section id="capabilities" className="py-8 sm:py-10 bg-slate-50 border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-8">
            <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block mb-2">
              Sales Execution Capabilities
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-heading">
              Ten Sales Acceleration Capabilities
            </h2>
          </div>

          <div className="flex flex-wrap gap-2 mb-6">
            {data.capabilities.map((cap, idx) => {
              const isSelected = selectedCap.id === cap.id;
              return (
                <button
                  key={cap.id}
                  id={cap.id}
                  type="button"
                  onClick={() => setExpandedCapId(cap.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all scroll-mt-32 cursor-pointer ${
                    isSelected
                      ? 'bg-[#0F172A] border-[#0F172A] text-white shadow-sm'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-blue-400'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}. {cap.title}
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
      <section className="py-8 sm:py-10 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <CategoryUsersAndKpis data={data} theme="light" layoutStyle="formula-panels" />
        </div>
      </section>

      {/* ── PERFORMANCE & CONVERSION ── */}
      <section id="performance" className="py-8 sm:py-10 bg-[#020617] text-white scroll-mt-28">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-6">
          <h2 className="text-3xl font-extrabold text-white font-heading mb-3">
            Accelerate Your Enterprise Sales Motion
          </h2>
          <p className="text-base text-slate-300">
            Schedule a consultation to inspect deal progression, buying committee coverage, and conversion playbooks.
          </p>
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <OfferingsIntakeForm pageContext={data.title} defaultObjective={data.title} />
        </div>
      </section>
    </div>
  );
}

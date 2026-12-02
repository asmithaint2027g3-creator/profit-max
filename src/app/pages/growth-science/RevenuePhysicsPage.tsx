import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  Clock,
  Cpu,
  GitCommitHorizontal,
  Sliders
} from 'lucide-react';
import { page02PhysicsData } from './data/page02Physics';
import {
  GrowthScienceCapabilityShowcase,
  useGrowthScienceHashNavigation
} from './GrowthScienceCapabilityShowcase';

const EQUATION_VARIABLES = [
  {
    id: 'opps',
    symbol: 'Qualified Opportunities',
    meaning: 'Number of active commercial opportunities that have passed objective qualification criteria.',
    whyItMatters: 'Unqualified pipeline inflates activity without increasing closed revenue.',
    dataNeeded: 'Lead source logs, ICP fit criteria, and qualification gate timestamps.',
    influencedBy: 'Lead response speed, targeting precision, and SDR-to-AE handoff quality.'
  },
  {
    id: 'winRate',
    symbol: 'Win Rate',
    meaning: 'Share of qualified opportunities that convert into signed commercial agreements.',
    whyItMatters: 'Small conversion drops compound across multi-month sales cycles.',
    dataNeeded: 'Stage-to-stage progression history, win/loss reasons, and competitor logs.',
    influencedBy: 'Buying committee coverage, offer clarity, and pricing alignment.'
  },
  {
    id: 'acv',
    symbol: 'Average Deal Value',
    meaning: 'Typical initial contract value realized after packaging and discount governance.',
    whyItMatters: 'Uncontrolled discounting reduces realized revenue even when unit volume rises.',
    dataNeeded: 'Quote-to-cash records, tier mix, and approved discount bands.',
    influencedBy: 'Value metric design, multi-product bundling, and price floor enforcement.'
  }
];

const FLOW_STAGES = [
  {
    id: 'lead',
    label: '01 · Lead',
    volume: 'Inbound & outbound commercial inquiries entering the system.',
    conversion: 'Qualification rate into accepted pipeline.',
    timeSpent: 'Speed-to-first-response window (hours vs. days).',
    dropoff: 'Unworked leads or mismatched segment targeting.',
    bottleneck: 'Slow routing and missing enrichment context.'
  },
  {
    id: 'qualified',
    label: '02 · Qualified',
    volume: 'Accounts validated against ICP fit and active need.',
    conversion: 'Progression into structured discovery.',
    timeSpent: 'Discovery scheduling and stakeholder confirmation.',
    dropoff: 'Single-threaded contacts lacking decision authority.',
    bottleneck: 'Subjective qualification without exit criteria.'
  },
  {
    id: 'opportunity',
    label: '03 · Opportunity',
    volume: 'Active deals with defined scope and buyer engagement.',
    conversion: 'Advancement to formal commercial proposal.',
    timeSpent: 'Technical evaluation and internal consensus building.',
    dropoff: 'Silent stalls when champions cannot justify ROI internally.',
    bottleneck: 'Missing economic buyer or unaddressed security review.'
  },
  {
    id: 'proposal',
    label: '04 · Proposal',
    volume: 'Commercial terms, pricing tiers, and scope under review.',
    conversion: 'Signature rate after pricing and legal review.',
    timeSpent: 'Procurement negotiation and contract redlines.',
    dropoff: 'Last-minute discounting friction or unclear value proof.',
    bottleneck: 'Slow deal-desk approvals and non-standard legal terms.'
  },
  {
    id: 'closed-won',
    label: '05 · Closed Won',
    volume: 'Executed contracts transitioning to onboarding and expansion.',
    conversion: 'Net retention and multi-year expansion trajectory.',
    timeSpent: 'Sales-to-CS handoff and time-to-first-value.',
    dropoff: 'Post-close scope gaps or unmet implementation expectations.',
    bottleneck: 'Disconnected handoff between closing team and delivery.'
  }
];

export default function RevenuePhysicsPage() {
  const data = page02PhysicsData;
  const { activeCapId, setActiveCapId } = useGrowthScienceHashNavigation(
    data,
    'Revenue Physics | Growth Science | ProfitMachines',
    'Understand how pipeline volume, conversion, deal value, sales-cycle duration and commercial capacity interact to shape revenue performance.'
  );
  const selected = data.subSubmenus.find((s) => s.id === activeCapId) || data.subSubmenus[0];

  const [varId, setVarId] = useState<string>(EQUATION_VARIABLES[0].id);
  const [stageId, setStageId] = useState<string>(FLOW_STAGES[0].id);
  const activeVar = EQUATION_VARIABLES.find((v) => v.id === varId) || EQUATION_VARIABLES[0];
  const activeStage = FLOW_STAGES.find((s) => s.id === stageId) || FLOW_STAGES[0];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. LABORATORY HERO: Wide Systems Flow Visualization */}
      <section className="bg-[#020617] text-white pt-20 pb-10 sm:pt-24 sm:pb-12 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-5">
            <Link to="/growth-science" className="hover:text-white">
              Growth Science
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-blue-400 font-semibold">{data.title}</span>
          </div>

          <div className="max-w-4xl mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 font-mono text-xs font-bold uppercase tracking-widest mb-4">
              <Activity className="w-3.5 h-3.5" />
              <span>Revenue Mechanics &amp; Flow Laboratory</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight font-heading mb-4 leading-[1.1]">
              Understand the Mechanics Behind Revenue Growth
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed mb-6">
              Explore how pipeline volume, conversion, deal value, sales-cycle duration and
              commercial capacity interact to shape revenue performance.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href="#revenue-physics-capabilities"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold"
              >
                <span>Explore Revenue Mechanics</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <Link
                to="/book-consultation"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white border border-slate-700 text-sm font-bold"
              >
                <span>Discuss a Revenue Diagnostic</span>
              </Link>
            </div>
          </div>

          {/* Wide Horizontal Revenue-Flow Telemetry Canvas */}
          <div className="rounded-2xl border border-slate-800 bg-[#0F172A] p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-8 rounded-xl overflow-hidden border border-slate-800 bg-[#020617]">
              <img
                src="/images/growth-science/revenue-physics.jpg"
                alt="Revenue mechanics and commercial flow laboratory"
                className="w-full h-64 sm:h-72 object-cover"
              />
            </div>
            <div className="lg:col-span-4 space-y-2.5">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#10B981]">
                System Telemetry Dimensions
              </div>
              {[
                { k: 'Pipeline Volume', v: 'Qualified flow entering each stage' },
                { k: 'Stage Conversion', v: 'Yield across qualification & proposal gates' },
                { k: 'Cycle Duration', v: 'Time-in-stage & response decay' },
                { k: 'Selling Capacity', v: 'Rep bandwidth vs. active deal load' }
              ].map((item) => (
                <div
                  key={item.k}
                  className="p-2.5 rounded-xl bg-[#020617] border border-slate-800 text-xs"
                >
                  <div className="font-bold text-white">{item.k}</div>
                  <div className="text-slate-400 text-[11px]">{item.v}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE REVENUE EQUATION EXPLORER */}
      <section className="py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5" />
                <span>Revenue Equation Explorer</span>
              </div>
              <h2 className="text-2xl font-extrabold text-[#020617] font-heading">
                Revenue = Qualified Opportunities × Win Rate × Average Deal Value
              </h2>
            </div>
            <span className="text-[11px] font-mono text-slate-500">
              Simplified Model — Actual timing &amp; renewals require additional variables
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {EQUATION_VARIABLES.map((v) => {
              const isSelected = v.id === activeVar.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVarId(v.id)}
                  className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#020617] text-white border-[#020617] shadow-md'
                      : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  <div
                    className={`text-[10px] font-mono font-bold uppercase ${
                      isSelected ? 'text-[#10B981]' : 'text-[#2563EB]'
                    }`}
                  >
                    Select Variable
                  </div>
                  <div className="text-base font-extrabold mt-1">{v.symbol}</div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 p-5 rounded-2xl bg-white border border-[#E2E8F0]">
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-slate-500 mb-1">
                What It Means
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{activeVar.meaning}</p>
            </div>
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-[#2563EB] mb-1">
                Why It Matters
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{activeVar.whyItMatters}</p>
            </div>
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-emerald-700 mb-1">
                Business Information Needed
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{activeVar.dataNeeded}</p>
            </div>
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-amber-700 mb-1">
                Influencing Variables
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{activeVar.influencedBy}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. REVENUE FLOW LABORATORY (SELECTABLE 5-STAGE PIPELINE) */}
      <section className="py-10 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div>
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1 flex items-center gap-1.5">
              <GitCommitHorizontal className="w-4 h-4" />
              <span>Revenue Flow Laboratory</span>
            </div>
            <h2 className="text-2xl font-extrabold text-[#020617] font-heading">
              Lead → Qualified → Opportunity → Proposal → Closed Won
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {FLOW_STAGES.map((st) => {
              const isSelected = st.id === activeStage.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStageId(st.id)}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-sm'
                      : 'bg-slate-50 text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  <div className="text-xs font-mono font-bold">{st.label}</div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { title: 'Volume', text: activeStage.volume },
              { title: 'Conversion', text: activeStage.conversion },
              { title: 'Time Spent', text: activeStage.timeSpent },
              { title: 'Drop-Off', text: activeStage.dropoff },
              { title: 'Bottlenecks', text: activeStage.bottleneck }
            ].map((item) => (
              <div key={item.title} className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0]">
                <div className="text-[10px] font-mono font-bold uppercase text-[#2563EB] mb-1">
                  {item.title}
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. FRICTION ZONES, VELOCITY DECAY, CAPACITY & STAGE-GATING */}
      <section className="py-10 bg-[#020617] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-2">
            <div className="text-xs font-mono font-bold uppercase text-amber-400 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              <span>Commercial Friction Zones</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Slow lead response, weak qualification, delayed stakeholder decisions, proposal
              delays, and insufficient follow-up compound into lost pipeline velocity.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-2">
            <div className="text-xs font-mono font-bold uppercase text-blue-400 flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              <span>Velocity &amp; Decay Models</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Illustrative decay curves show how response latency and stalled intervals reduce
              qualification odds over time.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-2">
            <div className="text-xs font-mono font-bold uppercase text-[#10B981] flex items-center gap-1.5">
              <Cpu className="w-4 h-4" />
              <span>Capacity Constraints Lab</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Balances sales team capacity, qualified pipeline volume, opportunity workload,
              available selling time, and conversion capacity.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-2">
            <div className="text-xs font-mono font-bold uppercase text-cyan-300">
              Momentum &amp; Stage-Gating
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Clear exit criteria and buyer-verified milestones prevent premature stage advancement
              and stabilize forecast reliability.
            </p>
          </div>
        </div>
      </section>

      {/* 5. EIGHT REVENUE PHYSICS CAPABILITIES */}
      <section id="revenue-physics-capabilities" className="py-10 sm:py-12 bg-white scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              8 Analytical Capabilities · Revenue Physics
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Examine Every Mechanical Layer of Your Revenue System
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
                      ? 'bg-[#020617] text-white border-[#020617] shadow-md'
                      : 'bg-slate-50 text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  <div className="text-[10px] font-mono font-bold uppercase text-[#10B981]">
                    LAW 0{idx + 1}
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
            mode="equation-lab"
            allCaps={data.subSubmenus}
            onSelectCap={setActiveCapId}
          />
        </div>
      </section>
    </div>
  );
}

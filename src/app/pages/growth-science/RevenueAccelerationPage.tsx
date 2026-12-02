import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  Clock,
  Radar,
  TrendingUp
} from 'lucide-react';
import { page09AccelerationData } from './data/page09Acceleration';
import {
  GrowthScienceCapabilityShowcase,
  useGrowthScienceHashNavigation
} from './GrowthScienceCapabilityShowcase';

const SAMPLE_RADAR_RECORDS = [
  {
    account: 'Illustrative Enterprise Account A',
    stage: 'Technical Evaluation',
    age: '34 Days in Stage',
    nextAction: 'Security architecture sign-off',
    riskSignal: 'No buyer engagement in 9 days',
    priority: 'High — Executive Sponsor Needed'
  },
  {
    account: 'Illustrative Mid-Market Account B',
    stage: 'Commercial Proposal',
    age: '18 Days in Stage',
    nextAction: 'CFO value-case walkthrough',
    riskSignal: 'Target close date shifted twice',
    priority: 'High — Deal Desk Alignment'
  },
  {
    account: 'Illustrative Expansion Account C',
    stage: 'Procurement Review',
    age: '11 Days in Stage',
    nextAction: 'Finalize MSA redline response',
    riskSignal: 'Legal review queue pending',
    priority: 'Medium — Mutual Action Plan Active'
  }
];

const MOMENTUM_TIMELINE = [
  {
    id: 't1',
    milestone: 'Day 1–14 · Discovery & Fit',
    accelerator: 'Multi-threaded champion + clear business pain verified early.',
    delaySignal: 'Single-threaded contact or missing qualification criteria.'
  },
  {
    id: 't2',
    milestone: 'Day 15–35 · Evaluation & Consensus',
    accelerator: 'Technical & security criteria scoped upfront with buying committee.',
    delaySignal: 'Overdue next action or late technical stakeholder entry.'
  },
  {
    id: 't3',
    milestone: 'Day 36–55 · Business Case & Pricing',
    accelerator: 'Finance-ready economic proof aligned with CFO review cycle.',
    delaySignal: 'Unresolved pricing objection or unapproved discount request.'
  },
  {
    id: 't4',
    milestone: 'Day 56–70 · Procurement & Close',
    accelerator: 'Shared Mutual Action Plan tracks legal, security, and signature.',
    delaySignal: 'Decision date slippage without a named internal owner.'
  }
];

export default function RevenueAccelerationPage() {
  const data = page09AccelerationData;
  const { activeCapId, setActiveCapId } = useGrowthScienceHashNavigation(
    data,
    'Revenue Acceleration | Growth Science | ProfitMachines',
    'Remove commercial delays, surface deal slippage signals early, and keep active opportunities moving.'
  );
  const selected = data.subSubmenus.find((s) => s.id === activeCapId) || data.subSubmenus[0];
  const [timelineId, setTimelineId] = useState<string>(MOMENTUM_TIMELINE[0].id);
  const activeTimeline =
    MOMENTUM_TIMELINE.find((m) => m.id === timelineId) || MOMENTUM_TIMELINE[0];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. MOMENTUM HERO: Light Operations Control Room */}
      <section className="bg-slate-50 border-b border-[#E2E8F0] pt-20 pb-10 sm:pt-24 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-5">
            <Link to="/growth-science" className="hover:text-[#020617]">
              Growth Science
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#2563EB] font-semibold">{data.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Deal Momentum &amp; Execution Control Room</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-[#020617] tracking-tight font-heading mb-4 leading-[1.1]">
                Remove Commercial Delays and Keep Opportunities Moving
              </h1>
              <p className="text-base sm:text-lg text-slate-600 mb-6 leading-relaxed">
                Focus on time, stage movement, delay signals, buying committee consensus, and
                rep capacity prioritization so active pipeline converts on schedule.
              </p>
              <a
                href="#acceleration-control-points"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold"
              >
                <span>Open Control-Point Timeline</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#020617] shadow-xl">
                <img
                  src="/images/growth-science/revenue-acceleration.jpg"
                  alt="Deal momentum and execution control room"
                  className="w-full h-auto aspect-video object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PIPELINE RADAR (ILLUSTRATIVE SAMPLE RECORDS) */}
      <section className="py-10 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1 flex items-center gap-1.5">
                <Radar className="w-3.5 h-3.5" />
                <span>Pipeline Radar</span>
              </div>
              <h2 className="text-2xl font-extrabold text-[#020617] font-heading">
                Group Opportunities by Stage, Age, Next Action &amp; Risk Signal
              </h2>
            </div>
            <span className="text-[11px] font-mono text-slate-500">
              Sample Pipeline Records
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {SAMPLE_RADAR_RECORDS.map((rec) => (
              <div
                key={rec.account}
                className="p-5 rounded-2xl bg-slate-50 border border-[#E2E8F0] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#020617]">{rec.account}</span>
                  <span className="text-[10px] font-mono font-bold text-[#2563EB]">{rec.age}</span>
                </div>
                <div className="text-xs text-slate-600">
                  <strong>Stage:</strong> {rec.stage}
                </div>
                <div className="text-xs text-slate-600">
                  <strong>Next Action:</strong> {rec.nextAction}
                </div>
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{rec.riskSignal}</span>
                </div>
                <div className="text-[11px] font-mono font-bold text-emerald-700">
                  {rec.priority}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE DEAL MOMENTUM TIMELINE */}
      <section className="py-10 bg-[#020617] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div>
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#10B981] mb-1 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>Deal Momentum Timeline</span>
            </div>
            <h2 className="text-2xl font-extrabold font-heading text-white">
              Select a Deal Milestone to Inspect Accelerators vs. Delay Signals
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {MOMENTUM_TIMELINE.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setTimelineId(m.id)}
                className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                  m.id === activeTimeline.id
                    ? 'bg-[#2563EB] text-white border-blue-400'
                    : 'bg-[#0F172A] text-slate-300 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-mono font-bold">{m.milestone}</div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-[#0F172A] border border-slate-800">
              <div className="text-[10px] font-mono font-bold uppercase text-[#10B981] mb-1">
                What Accelerates Progression
              </div>
              <p className="text-sm text-slate-200">{activeTimeline.accelerator}</p>
            </div>
            <div className="p-5 rounded-xl bg-[#0F172A] border border-slate-800">
              <div className="text-[10px] font-mono font-bold uppercase text-amber-400 mb-1">
                Delay &amp; Slippage Signal
              </div>
              <p className="text-sm text-slate-200">{activeTimeline.delaySignal}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. EIGHT REVENUE ACCELERATION CAPABILITIES */}
      <section id="acceleration-control-points" className="py-10 sm:py-12 bg-white scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              8 Control Points · Revenue Acceleration
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Inspect Every Velocity &amp; Execution Control Point
            </h2>
          </div>

          <div className="flex overflow-x-auto gap-2 pb-3 mb-6">
            {data.subSubmenus.map((cap, idx) => {
              const isSelected = cap.id === selected.id;
              return (
                <button
                  key={cap.id}
                  type="button"
                  onClick={() => setActiveCapId(cap.id)}
                  className={`shrink-0 px-4 py-3 rounded-xl border text-left transition-all cursor-pointer min-w-[190px] ${
                    isSelected
                      ? 'bg-[#020617] text-white border-[#020617]'
                      : 'bg-slate-50 text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  <div className="text-[10px] font-mono font-bold uppercase text-[#10B981]">
                    CTRL 0{idx + 1}
                  </div>
                  <div className="text-xs font-bold mt-0.5">{cap.title}</div>
                </button>
              );
            })}
          </div>

          {data.subSubmenus.map((cap) => (
            <div key={cap.id} id={cap.id} className="scroll-mt-28" />
          ))}

          <GrowthScienceCapabilityShowcase
            cap={selected}
            mode="control-command"
            allCaps={data.subSubmenus}
            onSelectCap={setActiveCapId}
          />
        </div>
      </section>
    </div>
  );
}

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { page05RevenueAcceleration } from './data/page05RevenueAcceleration';
import {
  AiSalesCapabilityShowcase,
  useAiSalesHashNavigation
} from './AiSalesCapabilityShowcase';

const VELOCITY_TRACK = [
  {
    id: 'discovery',
    stage: '01 · Discovery',
    slippageCause: 'Single-threaded contact with no verified business pain.',
    intervention: 'AI maps executive triggers & buying committee gaps before Stage 2.',
    exitSignal: 'Quantified problem statement validated by champion.'
  },
  {
    id: 'qualification',
    stage: '02 · Qualification',
    slippageCause: 'Subjective rep optimism masks missing budget or authority.',
    intervention: 'MEDDPICC / qualification telemetry flags missing economic buyer.',
    exitSignal: 'Economic buyer path & target timeline documented.'
  },
  {
    id: 'technical',
    stage: '03 · Technical Eval',
    slippageCause: 'Unresolved security or integration questions stall momentum.',
    intervention: 'Pre-emptively surfaces architecture & compliance proof packs.',
    exitSignal: 'Technical criteria signed off by evaluation lead.'
  },
  {
    id: 'business-case',
    stage: '04 · Business Case',
    slippageCause: 'Weak ROI narrative fails CFO scrutiny.',
    intervention: 'Builds tailored cost-of-inaction & payback model from buyer inputs.',
    exitSignal: 'Finance-ready value case shared internally.'
  },
  {
    id: 'procurement',
    stage: '05 · Procurement',
    slippageCause: 'Late legal redlines and uncoordinated approvals.',
    intervention: 'Tracks mutual action plan milestones & flags silent stalls in 48h.',
    exitSignal: 'MSA, DPA & order form queued for signature.'
  },
  {
    id: 'close',
    stage: '06 · Close & Handoff',
    slippageCause: 'Post-signature onboarding context lost in handoff.',
    intervention: 'Packages full deal history and success commitments for CS.',
    exitSignal: 'Signed agreement + Day-1 onboarding kickoff scheduled.'
  }
];

export default function RevenueAccelerationPage() {
  const data = page05RevenueAcceleration;
  const { activeCapId, setActiveCapId } = useAiSalesHashNavigation(data);
  const selected = data.subSubmenus.find((s) => s.id === activeCapId) || data.subSubmenus[0];
  const [trackId, setTrackId] = useState<string>(VELOCITY_TRACK[0].id);
  const activeStage = VELOCITY_TRACK.find((t) => t.id === trackId) || VELOCITY_TRACK[0];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. HERO: Horizontal 6-State Deal Velocity Raceway */}
      <section className="bg-slate-50 border-b border-[#E2E8F0] pt-20 pb-10 sm:pt-24 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-5">
            <Link to="/ai-native-sales" className="hover:text-[#020617]">
              AI-Native Sales
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#2563EB] font-semibold">{data.title}</span>
          </div>

          {/* Editorial Top Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end mb-8">
            <div className="lg:col-span-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] font-mono text-xs font-bold uppercase tracking-widest mb-3">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Deal Velocity Raceway</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-[#020617] tracking-tight font-heading mb-3 leading-[1.1]">
                {data.heroHeadline}
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-3xl">
                {data.heroSupporting}
              </p>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end gap-3">
              <a
                href="#deal-control-room"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold"
              >
                <span>Open Deal Timeline</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* 6-State Interactive Deal Velocity Raceway */}
          <div className="rounded-2xl bg-[#020617] text-white p-5 border border-slate-800 shadow-xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#10B981]">
                Interactive 6-State Deal Velocity Track — Click Any Stage to Inspect Slippage Guardrails
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Active Stage: {activeStage.stage}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {VELOCITY_TRACK.map((stage) => {
                const isSelected = stage.id === activeStage.id;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => setTrackId(stage.id)}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#2563EB] border-blue-400 text-white shadow-md'
                        : 'bg-[#0F172A] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="text-[11px] font-mono font-bold">{stage.stage}</div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-[#0F172A] border border-slate-800">
                  <div className="text-[10px] font-mono font-bold uppercase text-amber-400 flex items-center gap-1.5 mb-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Primary Slippage Risk</span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{activeStage.slippageCause}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#0F172A] border border-slate-800">
                  <div className="text-[10px] font-mono font-bold uppercase text-blue-400 flex items-center gap-1.5 mb-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>AI Velocity Intervention</span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{activeStage.intervention}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#0F172A] border border-slate-800">
                  <div className="text-[10px] font-mono font-bold uppercase text-[#10B981] flex items-center gap-1.5 mb-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Verified Exit Signal</span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{activeStage.exitSignal}</p>
                </div>
              </div>
              <div className="lg:col-span-4 rounded-xl overflow-hidden border border-slate-800 bg-[#0F172A]">
                <img
                  src="/images/hero-revenue-acceleration.png"
                  alt="Pipeline stage progression and deal momentum control room"
                  className="w-full h-full min-h-[130px] object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. DEAL TIMELINE EXPLORER + 8 ACCELERATION CAPABILITIES */}
      <section id="deal-control-room" className="py-10 sm:py-12 bg-white scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              Deal Timeline · 8 Velocity Capabilities
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Eliminate Hidden Deal Slippage Across Every Revenue Milestone
            </h2>
          </div>

          {/* Horizontal Timeline Rail */}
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
                      ? 'bg-[#020617] text-white border-[#020617] shadow-md'
                      : 'bg-slate-50 text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  <div
                    className={`text-[10px] font-mono font-bold uppercase ${
                      isSelected ? 'text-[#10B981]' : 'text-[#2563EB]'
                    }`}
                  >
                    Milestone 0{idx + 1}
                  </div>
                  <div className="text-xs font-bold mt-0.5">{cap.title}</div>
                </button>
              );
            })}
          </div>

          {data.subSubmenus.map((cap) => (
            <div key={cap.id} id={cap.id} className="scroll-mt-28" />
          ))}

          <AiSalesCapabilityShowcase
            cap={selected}
            pattern="workflow-pipeline"
            allCaps={data.subSubmenus}
          />
        </div>
      </section>

      {/* 3. CONSULTATION CTA */}
      <section className="py-10 bg-slate-50 border-t border-[#E2E8F0]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-extrabold text-[#020617] font-heading">
              Compress sales cycles and improve forecast reliability.
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Audit late-stage deal slippage and qualification discipline with our revenue team.
            </p>
          </div>
          <Link
            to="/book-consultation"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold shrink-0"
          >
            <span>Book Deal Velocity Audit</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

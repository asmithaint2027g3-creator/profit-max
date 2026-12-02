import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  FileSearch,
  FolderOpen,
  GitBranch,
  LineChart,
  Users
} from 'lucide-react';
import { page03IntelligenceData } from './data/page03Intelligence';
import {
  GrowthScienceCapabilityShowcase,
  useGrowthScienceHashNavigation
} from './GrowthScienceCapabilityShowcase';

const FUNNEL_INVESTIGATION = [
  {
    id: 'entry',
    stage: 'Top-of-Funnel Entry',
    entryVolume: 'Volume by channel, campaign, and outbound segment',
    conversion: 'Lead-to-qualified acceptance rate',
    dropoff: 'Unqualified inquiries or mismatched ICP profiles',
    timeToProgress: 'Initial response and qualification latency',
    sourceContribution: 'Which channels generate qualified vs. noisy demand'
  },
  {
    id: 'mid',
    stage: 'Mid-Funnel Evaluation',
    entryVolume: 'Opportunities entering technical & business discovery',
    conversion: 'Discovery-to-proposal progression rate',
    dropoff: 'Single-threaded deals stalling after initial demo',
    timeToProgress: 'Days spent in evaluation and stakeholder alignment',
    sourceContribution: 'Co-sell, inbound, and outbound win-rate differences'
  },
  {
    id: 'late',
    stage: 'Late-Stage Decision',
    entryVolume: 'Deals with active commercial proposals',
    conversion: 'Proposal-to-closed-won realization rate',
    dropoff: 'Late pricing friction, competitor displacement, or slippage',
    timeToProgress: 'Procurement and legal turnaround duration',
    sourceContribution: 'Executive sponsor and champion engagement impact'
  }
];

const WIN_LOSS_EVIDENCE = [
  { label: 'Buyer Feedback', detail: 'Captured post-decision interviews and structured buyer notes.' },
  { label: 'Competitor Presence', detail: 'Where incumbent or challenger alternatives influenced evaluation.' },
  { label: 'Pricing Concerns', detail: 'Whether friction stemmed from price level, structure, or ROI clarity.' },
  { label: 'Decision Delays', detail: 'External freezes, budget cycles, or internal priority shifts.' },
  { label: 'Product Fit', detail: 'Capability gaps vs. misunderstood technical requirements.' },
  { label: 'Stakeholder Changes', detail: 'Champion departures or late procurement/finance entry.' }
];

export default function RevenueIntelligencePage() {
  const data = page03IntelligenceData;
  const { activeCapId, setActiveCapId } = useGrowthScienceHashNavigation(
    data,
    'Revenue Intelligence | Growth Science | ProfitMachines',
    'Investigate why commercial performance looks the way it does across funnel telemetry, buyer cohorts, attribution, and win/loss evidence.'
  );
  const selected = data.subSubmenus.find((s) => s.id === activeCapId) || data.subSubmenus[0];
  const [funnelId, setFunnelId] = useState<string>(FUNNEL_INVESTIGATION[0].id);
  const activeFunnel =
    FUNNEL_INVESTIGATION.find((f) => f.id === funnelId) || FUNNEL_INVESTIGATION[0];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. INVESTIGATION HERO: Editorial + Investigation Board */}
      <section className="bg-slate-50 border-b border-[#E2E8F0] pt-20 pb-10 sm:pt-24 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-5">
            <Link to="/growth-science" className="hover:text-[#020617]">
              Growth Science
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#2563EB] font-semibold">{data.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-8">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <FileSearch className="w-3.5 h-3.5" />
                <span>Commercial Performance Investigation Workspace</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-[#020617] tracking-tight font-heading mb-4 leading-[1.1]">
                Discover What Your Revenue Data Is Telling You
              </h1>
              <p className="text-base sm:text-lg text-slate-600 mb-6 leading-relaxed">
                Investigate why commercial performance looks the way it does by connecting funnel
                telemetry, cohort behavior, attribution evidence, and win/loss findings.
              </p>
              <a
                href="#investigation-files"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold"
              >
                <span>Open Investigation Case Files</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>

            {/* Connected Investigation Board */}
            <div className="lg:col-span-6 rounded-2xl bg-[#020617] text-white p-5 border border-slate-800 shadow-xl space-y-4">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#10B981]">
                Revenue Investigation Board
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                {['Data Source', 'Observed Pattern', 'Commercial Insight', 'Decision'].map(
                  (node, i) => (
                    <div
                      key={node}
                      className="p-2.5 rounded-xl bg-[#0F172A] border border-slate-800"
                    >
                      <div className="text-[10px] font-mono text-blue-400">0{i + 1}</div>
                      <div className="text-xs font-bold mt-0.5">{node}</div>
                    </div>
                  )
                )}
              </div>
              <div className="rounded-xl overflow-hidden border border-slate-800">
                <img
                  src="/images/growth-science/revenue-intelligence.jpg"
                  alt="Commercial performance investigation workspace"
                  className="w-full h-44 object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FUNNEL INVESTIGATION & ATTRIBUTION CAVEATS */}
      <section className="py-10 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1 flex items-center gap-1.5">
                <LineChart className="w-3.5 h-3.5" />
                <span>Funnel Investigation</span>
              </div>
              <h2 className="text-2xl font-extrabold text-[#020617] font-heading">
                Select a Funnel Stage to Inspect Investigation Dimensions
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {FUNNEL_INVESTIGATION.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFunnelId(f.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  f.id === activeFunnel.id
                    ? 'bg-[#020617] text-white border-[#020617]'
                    : 'bg-slate-50 text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                }`}
              >
                {f.stage}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { k: 'Entry Volume', v: activeFunnel.entryVolume },
              { k: 'Conversion', v: activeFunnel.conversion },
              { k: 'Drop-Off', v: activeFunnel.dropoff },
              { k: 'Time to Progress', v: activeFunnel.timeToProgress },
              { k: 'Source Contribution', v: activeFunnel.sourceContribution }
            ].map((item) => (
              <div key={item.k} className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0]">
                <div className="text-[10px] font-mono font-bold uppercase text-[#2563EB] mb-1">
                  {item.k}
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{item.v}</p>
              </div>
            ))}
          </div>

          {/* Buyer Behaviour & Attribution Caveat */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-slate-50 border border-[#E2E8F0] space-y-2">
              <div className="text-xs font-mono font-bold uppercase text-[#020617] flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#2563EB]" />
                <span>Buyer Behaviour Explorer</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Cohort and behavioral comparisons isolate how enterprise, mid-market, and
                product-led buyers differ in evaluation length, stakeholder count, and conversion.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2">
              <div className="text-xs font-mono font-bold uppercase text-amber-800 flex items-center gap-1.5">
                <GitBranch className="w-4 h-4" />
                <span>Attribution Journey &amp; Causation Limitations</span>
              </div>
              <p className="text-xs text-amber-950 leading-relaxed">
                Multi-touch journeys map observed interactions across marketing, sales, and product.
                Observed touchpoints show correlation—not automatic causation—and require controlled
                validation before major budget shifts.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. WIN/LOSS EVIDENCE ROOM & DEAL SLIP TIMELINE */}
      <section className="py-10 bg-[#020617] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div>
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#10B981] mb-1">
              Win/Loss Evidence Room &amp; Deal Slip Investigation
            </div>
            <h2 className="text-2xl font-extrabold font-heading text-white">
              Turn Qualitative &amp; Telemetry Evidence into Management Decisions
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {WIN_LOSS_EVIDENCE.map((ev) => (
              <div key={ev.label} className="p-4 rounded-xl bg-[#0F172A] border border-slate-800">
                <div className="text-xs font-bold text-blue-300 mb-1">{ev.label}</div>
                <p className="text-xs text-slate-300 leading-relaxed">{ev.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. EIGHT CAPABILITY INVESTIGATION FILES */}
      <section id="investigation-files" className="py-10 sm:py-12 bg-white scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1 flex items-center gap-1.5">
              <FolderOpen className="w-3.5 h-3.5" />
              <span>8 Investigation Case Files · Revenue Intelligence</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Open Any Case File to Inspect Question, Evidence, Method &amp; Decision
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
                      ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-md'
                      : 'bg-slate-50 text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  <div
                    className={`text-[10px] font-mono font-bold uppercase ${
                      isSelected ? 'text-blue-100' : 'text-[#2563EB]'
                    }`}
                  >
                    CASE FILE 0{idx + 1}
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
            mode="case-file"
            allCaps={data.subSubmenus}
            onSelectCap={setActiveCapId}
          />
        </div>
      </section>
    </div>
  );
}

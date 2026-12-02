import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, Target, Workflow, CheckCircle2 } from 'lucide-react';
import { page02AutonomousPipelineGeneration } from './data/page02AutonomousPipelineGeneration';
import {
  AiSalesCapabilityShowcase,
  useAiSalesHashNavigation
} from './AiSalesCapabilityShowcase';

export default function AutonomousPipelineGenerationPage() {
  const data = page02AutonomousPipelineGeneration;
  const { activeCapId, setActiveCapId } = useAiSalesHashNavigation(data);
  const selected = data.subSubmenus.find((s) => s.id === activeCapId) || data.subSubmenus[0];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. HERO: Asymmetric Image-Left / Copy-Right Pipeline Factory */}
      <section className="bg-slate-50 border-b border-[#E2E8F0] pt-20 pb-10 sm:pt-24 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-5">
            <Link to="/ai-native-sales" className="hover:text-[#020617]">
              AI-Native Sales
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#2563EB] font-semibold">{data.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Image-Left Factory Canvas */}
            <div className="lg:col-span-7 order-2 lg:order-1">
              <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#020617] shadow-xl">
                <div className="px-4 py-2.5 bg-[#0F172A] border-b border-slate-800 flex items-center justify-between text-[11px] font-mono">
                  <span className="text-blue-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <Workflow className="w-3.5 h-3.5" />
                    Autonomous Pipeline Factory · 8 Stages
                  </span>
                  <span className="text-[#10B981]">Continuous Discovery &amp; Routing</span>
                </div>
                <img
                  src="/images/demand-pulse-dashboard.png"
                  alt="Account discovery and lead qualification pipeline factory"
                  className="w-full h-auto aspect-video object-cover"
                />
                <div className="grid grid-cols-3 divide-x divide-slate-800 bg-[#020617] text-white text-center py-2.5 px-3">
                  <div>
                    <div className="text-[10px] font-mono uppercase text-slate-400">Stage 1–3</div>
                    <div className="text-xs font-bold text-white">Discover &amp; Enrich</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-mono uppercase text-slate-400">Stage 4–6</div>
                    <div className="text-xs font-bold text-blue-400">Score &amp; Sequence</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-mono uppercase text-slate-400">Stage 7–8</div>
                    <div className="text-xs font-bold text-[#10B981]">Book &amp; Hand Off</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Copy-Right */}
            <div className="lg:col-span-5 order-1 lg:order-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <Target className="w-3.5 h-3.5" />
                <span>Autonomous Prospecting &amp; Pipeline Factory</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-[#020617] tracking-tight font-heading mb-4 leading-[1.12]">
                {data.heroHeadline}
              </h1>
              <p className="text-base text-slate-600 mb-5 leading-relaxed">{data.heroSupporting}</p>
              <ul className="space-y-2 mb-6 text-xs text-slate-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span>Targets verified ICP accounts instead of unsegmented volume lists</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span>Enriches decision-makers &amp; trigger context before first outreach</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span>Delivers clean, zero-decay context directly into AE calendars</span>
                </li>
              </ul>
              <div className="flex flex-wrap gap-3">
                <a
                  href="#pipeline-factory"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold"
                >
                  <span>Inspect 8-Stage Stepper</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-100 text-[#020617] border border-[#E2E8F0] text-sm font-bold"
                >
                  <span>Book Consultation</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. WIDE PIPELINE GENERATION JOURNEY */}
      <section className="py-8 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">
              From Target Market Discovery to Clean Sales Handoff
            </h2>
            <span className="text-xs font-mono text-slate-500">4-Phase Execution Loop</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { step: '01 · Account Discovery', desc: 'Locate companies matching firmographic and technographic ICP fit.' },
              { step: '02 · Enrichment & Scoring', desc: 'Fill missing stakeholder context and verify active buying signals.' },
              { step: '03 · Multi-Channel Outreach', desc: 'Coordinate adaptive outreach and automated meeting scheduling.' },
              { step: '04 · Zero-Decay Handoff', desc: 'Route full account context directly to the assigned account owner.' }
            ].map((item) => (
              <div key={item.step} className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0]">
                <div className="text-xs font-mono font-bold text-[#2563EB] mb-1">{item.step}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. PIPELINE STEPPER (01-08 HORIZONTAL CONVEYOR) */}
      <section id="pipeline-factory" className="py-10 sm:py-12 bg-slate-50 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              Pipeline Stepper · 8 Connected Stages
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Walk Through Every Stage of Autonomous Pipeline Generation
            </h2>
          </div>

          {/* Horizontal Numbered Conveyor Belt */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 mb-6">
            {data.subSubmenus.map((cap, idx) => {
              const isSelected = cap.id === selected.id;
              return (
                <button
                  key={cap.id}
                  type="button"
                  onClick={() => setActiveCapId(cap.id)}
                  className={`relative text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#020617] text-white border-[#020617] shadow-md'
                      : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-[10px] font-mono font-bold ${
                        isSelected ? 'text-[#10B981]' : 'text-[#2563EB]'
                      }`}
                    >
                      STEP 0{idx + 1}
                    </span>
                  </div>
                  <div className="text-xs font-bold leading-snug line-clamp-2">{cap.title}</div>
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

      {/* 4. CONSULTATION CTA */}
      <section className="py-10 bg-white border-t border-[#E2E8F0]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-extrabold text-[#020617] font-heading">
              Build predictable qualified pipeline without manual prospecting bottlenecks.
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Design your autonomous account discovery, scoring, and AE handoff workflow.
            </p>
          </div>
          <Link
            to="/book-consultation"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold shrink-0"
          >
            <span>Book Pipeline Architecture Review</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

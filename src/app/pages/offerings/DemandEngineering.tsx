import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Zap, CheckCircle2, ChevronRight, ChevronDown, Target, Layers
} from 'lucide-react';
import { demandEngineeringData } from '../../../data/offerings/demandEngineeringData';
import { DemandEngineeringVisual } from '../../components/offerings/visuals/OfferingVisuals';
import OfferingsIntakeForm from '../../components/forms/OfferingsIntakeForm';
import {
  useCapabilityHashNavigation,
  CapabilityBusinessDetail,
  CategoryUsersAndKpis
} from '../../components/offerings/CapabilityExplorerUtils';

export default function DemandEngineering() {
  const data = demandEngineeringData;
  const { expandedCapId, setExpandedCapId, scrollToSection } = useCapabilityHashNavigation(data);
  const [journeyStage, setJourneyStage] = useState<number>(0);

  const navItems = [
    { id: 'demand-ecosystem', label: 'Demand Ecosystem' },
    { id: 'icp-targeting', label: 'ICP' },
    { id: 'buyer-journey', label: 'Buyer Journey' },
    { id: 'campaigns', label: 'Campaigns' },
    { id: 'capabilities', label: 'Pipeline' },
    { id: 'performance', label: 'Performance' }
  ];

  const journeyStages = [
    {
      stage: '01. Target Account Selection',
      question: 'Which accounts match our highest-value buyer profile?',
      action: 'Align sales and marketing around a shared target account list ranked by fit and timing.',
      output: 'Audited ICP & Target Account Tiering'
    },
    {
      stage: '02. Intent Signal Capture',
      question: 'Which target accounts are actively researching our problem space?',
      action: 'Combine first-party engagement with external buying signals to surface active demand early.',
      output: 'Prioritized Account Intent Queue'
    },
    {
      stage: '03. Multi-Channel Engagement',
      question: 'How do we reach buying committees with relevant commercial proof?',
      action: 'Coordinate tailored messaging across executive outreach, digital touchpoints, and content paths.',
      output: 'Coordinated Account-Based Campaigns'
    },
    {
      stage: '04. Qualification & Routing',
      question: 'How do we ensure only sales-ready opportunities reach account executives?',
      action: 'Apply consistent qualification thresholds and automated SLA routing with full account context.',
      output: 'Qualified Sales Pipeline'
    }
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans">
      {/* ── LIGHT EDITORIAL DEMAND ECOSYSTEM HERO ── */}
      <section id="demand-ecosystem" className="bg-slate-50 pt-20 pb-8 sm:pt-24 sm:pb-10 sm:pb-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-500 mb-5">
            <Link to="/offerings" className="hover:text-[#2563EB] transition-colors">Offerings</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[#2563EB] font-bold">{data.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-mono font-bold uppercase tracking-wider">
                <Zap className="w-3.5 h-3.5" />
                <span>Demand Ecosystem & Pipeline Generation</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight font-heading leading-[1.12]">
                Build Predictable, Qualified Pipeline From Target Accounts.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                Identify potential buyers, create focused demand across buying committees, and convert active intent into sales-accepted pipeline.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold transition-all shadow-md shadow-blue-600/20"
                >
                  <span>Book Consultation</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#buyer-journey"
                  onClick={(e) => scrollToSection(e, 'buyer-journey')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-sm font-bold transition-all"
                >
                  <span>Explore Buyer Journey</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-xl bg-white aspect-[16/10]">
                <img
                  src="/images/offerings/demand-engineering.jpg"
                  alt="Demand generation and multi-channel pipeline orchestration workflow"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── DEMAND-TO-PIPELINE FLOW & TARGET ACCOUNT ORCHESTRATION ── */}
      <section id="icp-targeting" className="py-8 sm:py-10 bg-white border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <DemandEngineeringVisual />
            </div>
            <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
              <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block">
                ICP & Target Account Orchestration
              </span>
              <h2 className="text-3xl font-extrabold text-slate-900 font-heading">
                Connect Target Accounts Directly to Sales Pipeline
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Instead of measuring demand by raw lead volume, we structure targeting, intent scoring, and channel orchestration around qualified pipeline creation.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {[
                  'Precision ICP & Account Tiering',
                  'Multi-Signal Buyer Intent Scoring',
                  'Coordinated ABM & Outbound Touchpoints',
                  'Disciplined Lead Qualification & Routing'
                ].map((point) => (
                  <div key={point} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                    <span className="text-xs font-bold text-slate-800">{point}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── INTERACTIVE BUYER JOURNEY & QUALIFICATION WORKFLOW ── */}
      <section id="buyer-journey" className="py-8 sm:py-10 bg-[#020617] text-white border-b border-slate-800 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <span className="text-xs font-mono font-bold text-blue-400 uppercase tracking-widest block mb-2">
              Interactive Buyer Journey
            </span>
            <h2 className="text-3xl font-extrabold text-white font-heading mb-3">
              From First Signal to Sales-Accepted Opportunity
            </h2>
            <p className="text-base text-slate-300">
              Select each stage of the demand lifecycle to see how ProfitMachines turns buyer research into qualified pipeline.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-6">
            {journeyStages.map((st, idx) => (
              <button
                key={st.stage}
                type="button"
                onClick={() => setJourneyStage(idx)}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  journeyStage === idx
                    ? 'bg-[#2563EB] border-[#2563EB] text-white shadow-lg'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-bold font-heading">{st.stage}</div>
              </button>
            ))}
          </div>

          <div className="p-6 sm:p-8 rounded-2xl bg-[#0F172A] border border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1">Core Question</div>
              <div className="text-base font-bold text-white">{journeyStages[journeyStage].question}</div>
            </div>
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-blue-400 mb-1">Orchestration Action</div>
              <p className="text-sm text-slate-300 leading-relaxed">{journeyStages[journeyStage].action}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-center">
              <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 mb-1">Stage Output</div>
              <div className="text-sm font-bold text-white">{journeyStages[journeyStage].output}</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CAMPAIGN & PIPELINE CAPABILITIES (2-COLUMN EXPANDABLE GRID, ALL 10 ANCHORS) ── */}
      <section id="campaigns" className="py-8 sm:py-10 bg-slate-50 border-b border-slate-200 scroll-mt-28">
        <div id="capabilities" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-28">
          <div className="max-w-3xl mb-6">
            <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block mb-2">
              Pipeline Generation Capabilities
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-heading mb-3">
              Ten Demand Engineering Capabilities
            </h2>
            <p className="text-base text-slate-600">
              Expand any capability card to review the problem solved, operational workflow, and business outcome.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {data.capabilities.map((cap, idx) => {
              const isExpanded = expandedCapId === cap.id;
              return (
                <div
                  key={cap.id}
                  id={cap.id}
                  className={`rounded-2xl border bg-white transition-all scroll-mt-32 ${
                    isExpanded ? 'lg:col-span-2 border-[#2563EB] shadow-lg ring-1 ring-blue-500/20' : 'border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedCapId(isExpanded ? '' : cap.id)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-mono font-bold flex items-center justify-center shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <div className="text-base font-bold text-slate-900 font-heading">{cap.title}</div>
                        <div className="text-xs text-slate-500 truncate">{cap.groupName}</div>
                      </div>
                    </div>
                    <ChevronDown className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${isExpanded ? 'rotate-180 text-[#2563EB]' : ''}`} />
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
      <section className="py-8 sm:py-10 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <CategoryUsersAndKpis data={data} theme="light" layoutStyle="executive-rows" />
        </div>
      </section>

      {/* ── PERFORMANCE & CONVERSION ── */}
      <section id="performance" className="py-8 sm:py-10 bg-white scroll-mt-28">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-6">
          <h2 className="text-3xl font-extrabold text-slate-900 font-heading mb-3">
            Build a Qualified Demand Engine
          </h2>
          <p className="text-base text-slate-600">
            Discuss your target account list, buyer intent coverage, and pipeline conversion goals with our team.
          </p>
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <OfferingsIntakeForm pageContext={data.title} defaultObjective={data.title} />
        </div>
      </section>
    </div>
  );
}

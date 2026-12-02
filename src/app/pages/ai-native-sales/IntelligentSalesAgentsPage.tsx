import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  ChevronRight,
  ShieldCheck,
  UserCheck,
  CheckCircle2,
  Cpu
} from 'lucide-react';
import { page04IntelligentSalesAgents } from './data/page04IntelligentSalesAgents';
import {
  AiSalesCapabilityShowcase,
  useAiSalesHashNavigation
} from './AiSalesCapabilityShowcase';

const APPROVAL_SIMULATOR = [
  {
    id: 'enrich',
    action: 'Account Research & Stakeholder Mapping',
    autonomy: 'Autonomous Execution',
    humanGate: 'Async Digest Visibility',
    auditRule: 'Every firmographic source and timestamp logged automatically in CRM.'
  },
  {
    id: 'draft',
    action: 'Personalized Executive Outreach Drafts',
    autonomy: 'AI Draft + Guardrail Check',
    humanGate: 'Rep Review / One-Click Approve',
    auditRule: 'Blocked from sending if brand tone, compliance, or claim check fails.'
  },
  {
    id: 'discount',
    action: 'Non-Standard Pricing or >15% Concession',
    autonomy: 'Policy Flag Only (Cannot Execute)',
    humanGate: 'Mandatory Deal Desk + VP Approval',
    auditRule: 'AI prepares margin impact brief; human approver holds final sign-off key.'
  },
  {
    id: 'contract',
    action: 'Custom Legal / MSA Redline Commitments',
    autonomy: 'Risk Extraction Only',
    humanGate: 'Mandatory Legal & Commercial Sign-Off',
    auditRule: 'Zero autonomous commitment authority on contractual clauses.'
  }
];

export default function IntelligentSalesAgentsPage() {
  const data = page04IntelligentSalesAgents;
  const { activeCapId, setActiveCapId } = useAiSalesHashNavigation(data);
  const selected = data.subSubmenus.find((s) => s.id === activeCapId) || data.subSubmenus[0];
  const [simId, setSimId] = useState<string>(APPROVAL_SIMULATOR[0].id);
  const activeSim = APPROVAL_SIMULATOR.find((s) => s.id === simId) || APPROVAL_SIMULATOR[0];

  const workforceLayers = [
    {
      layer: '01 · Agent Layer',
      role: 'Research, enrich, draft & monitor signals 24/7',
      accent: 'border-blue-500/40 bg-blue-500/10 text-blue-300'
    },
    {
      layer: '02 · Human Layer',
      role: 'Strategy, executive relationships & deal judgment',
      accent: 'border-emerald-500/40 bg-emerald-500/10 text-[#10B981]'
    },
    {
      layer: '03 · Approval Layer',
      role: 'Explicit permission gates on pricing, claims & commitments',
      accent: 'border-amber-500/40 bg-amber-500/10 text-amber-300'
    },
    {
      layer: '04 · Execution Layer',
      role: 'Verified CRM updates, handoffs & audit-logged actions',
      accent: 'border-slate-600 bg-slate-800/70 text-slate-200'
    }
  ];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. HERO: 4-Layer Workforce Command Architecture */}
      <section className="bg-[#020617] text-white pt-20 pb-10 sm:pt-24 sm:pb-12 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-5">
            <Link to="/ai-native-sales" className="hover:text-white">
              AI-Native Sales
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-blue-400 font-semibold">{data.title}</span>
          </div>

          {/* Top Command Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <Bot className="w-3.5 h-3.5" />
                <span>Agent Workforce Operations Center</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight font-heading mb-3 leading-[1.1]">
                {data.heroHeadline}
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
                {data.heroSupporting}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <a
                href="#agent-ops-lab"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold"
              >
                <span>Open Agent Directory</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <Link
                to="/book-consultation"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white border border-slate-700 text-sm font-bold"
              >
                <span>Book Consultation</span>
              </Link>
            </div>
          </div>

          {/* 4-Layer Workforce Architecture Diagram + Visual Command Frame */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {workforceLayers.map((item) => (
                <div
                  key={item.layer}
                  className={`p-4 rounded-2xl border ${item.accent} flex flex-col justify-between`}
                >
                  <div className="text-xs font-mono font-bold uppercase tracking-wider mb-2">
                    {item.layer}
                  </div>
                  <p className="text-sm text-white font-medium leading-snug">{item.role}</p>
                </div>
              ))}
            </div>
            <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-800 bg-[#0F172A] shadow-2xl">
              <img
                src="/images/hero-agentic-ai.png"
                alt="AI sales agent operations lab with human-in-the-loop governance"
                className="w-full h-full min-h-[220px] object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE AI-VS-HUMAN APPROVAL GATE SIMULATOR */}
      <section className="py-8 sm:py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
            <div>
              <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>Permission Boundaries &amp; Approval Gates</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">
                Inspect AI Autonomy vs. Mandatory Human Sign-Off
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 space-y-2">
              {APPROVAL_SIMULATOR.map((item) => {
                const isSelected = item.id === activeSim.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSimId(item.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#020617] text-white border-[#020617]'
                        : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                    }`}
                  >
                    <div className="text-xs font-bold">{item.action}</div>
                    <div
                      className={`text-[11px] font-mono mt-1 ${
                        isSelected ? 'text-[#10B981]' : 'text-slate-500'
                      }`}
                    >
                      {item.autonomy}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 p-6 rounded-2xl bg-white border border-[#E2E8F0] space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
                  <div className="text-[10px] font-mono font-bold uppercase text-[#2563EB] flex items-center gap-1 mb-1">
                    <Cpu className="w-3.5 h-3.5" />
                    <span>Agent Boundary</span>
                  </div>
                  <div className="text-sm font-bold text-[#020617]">{activeSim.autonomy}</div>
                </div>
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-[10px] font-mono font-bold uppercase text-emerald-700 flex items-center gap-1 mb-1">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Human Approval Gate</span>
                  </div>
                  <div className="text-sm font-bold text-[#020617]">{activeSim.humanGate}</div>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0]">
                  <div className="text-[10px] font-mono font-bold uppercase text-slate-600 flex items-center gap-1 mb-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                    <span>Governance Log</span>
                  </div>
                  <div className="text-xs text-slate-700 leading-relaxed">{activeSim.auditRule}</div>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#020617] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <span className="font-mono font-bold uppercase text-[#10B981]">
                  Runtime Enforcement
                </span>
                <span className="text-slate-300">
                  Role-scoped API tokens prevent agents from exceeding approved action thresholds.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. AGENT DIRECTORY + RESPONSIBILITY EXPLORER */}
      <section id="agent-ops-lab" className="py-10 sm:py-12 bg-white scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              Agent Directory · 8 Specialized Roles
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Inspect Each Agent’s Scope, Escalation Rules &amp; Deliverables
            </h2>
          </div>

          {/* 8-Card Agent Directory Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            {data.subSubmenus.map((cap, idx) => {
              const isSelected = cap.id === selected.id;
              return (
                <button
                  key={cap.id}
                  type="button"
                  onClick={() => setActiveCapId(cap.id)}
                  className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#020617] text-white border-[#2563EB] ring-2 ring-[#2563EB]/30 shadow-md'
                      : 'bg-slate-50 text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`text-[10px] font-mono font-bold uppercase ${
                        isSelected ? 'text-[#10B981]' : 'text-[#2563EB]'
                      }`}
                    >
                      AGENT 0{idx + 1}
                    </span>
                    <span
                      className={`text-[10px] font-mono ${
                        isSelected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {cap.badge}
                    </span>
                  </div>
                  <div className="text-sm font-bold leading-snug">{cap.title}</div>
                </button>
              );
            })}
          </div>

          {data.subSubmenus.map((cap) => (
            <div key={cap.id} id={cap.id} className="scroll-mt-28" />
          ))}

          <AiSalesCapabilityShowcase
            cap={selected}
            pattern="agent-lab"
            allCaps={data.subSubmenus}
          />
        </div>
      </section>

      {/* 4. CONSULTATION CTA */}
      <section className="py-10 bg-[#020617] text-white border-t border-slate-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-extrabold font-heading text-white">
              Deploy specialized sales agents without sacrificing governance.
            </h3>
            <p className="text-sm text-slate-400 mt-1">
              Design your human-in-the-loop approval thresholds and agent workforce architecture.
            </p>
          </div>
          <Link
            to="/book-consultation"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold shrink-0"
          >
            <span>Book Agent Architecture Review</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

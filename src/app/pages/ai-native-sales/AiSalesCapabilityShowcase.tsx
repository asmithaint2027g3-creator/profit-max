import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Database, GitBranch, Layers, ShieldCheck, Users } from 'lucide-react';
import { AiSalesCapabilityPageData, AiSalesSubSection } from './types';

export type AiSalesLayoutPattern =
  | 'signal-observatory'
  | 'workflow-pipeline'
  | 'conversation-studio'
  | 'agent-lab'
  | 'pricing-matrix'
  | 'lifecycle-command';

export function useAiSalesHashNavigation(data: AiSalesCapabilityPageData) {
  const location = useLocation();
  const [activeCapId, setActiveCapId] = useState<string>(data.subSubmenus[0]?.id || '');

  useEffect(() => {
    document.title = `${data.title} | AI-Native Sales | ProfitMachines`;
    if (location.hash) {
      const raw = location.hash.replace(/^#/, '');
      const decoded = decodeURIComponent(raw).toLowerCase();
      const match = data.subSubmenus.find((s) => s.id.toLowerCase() === decoded);
      if (match) {
        setActiveCapId(match.id);
      }
      const timer = setTimeout(() => {
        const el =
          document.getElementById(match ? match.id : raw) ||
          document.getElementById(decoded);
        if (el) {
          const y = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 105);
          window.scrollTo({ top: y, behavior: 'smooth' });
        }
      }, 150);
      return () => clearTimeout(timer);
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.pathname, location.hash, data]);

  useEffect(() => {
    const onHashNav = (e: Event) => {
      const ce = e as CustomEvent<{ path: string; hash: string }>;
      if (ce.detail?.hash) {
        const target = ce.detail.hash.toLowerCase();
        const match = data.subSubmenus.find((s) => s.id.toLowerCase() === target);
        if (match) setActiveCapId(match.id);
      }
    };
    window.addEventListener('pm:hash-navigate', onHashNav);
    return () => window.removeEventListener('pm:hash-navigate', onHashNav);
  }, [data]);

  return { activeCapId, setActiveCapId };
}

export function AiSalesCapabilityShowcase({
  cap,
  pattern,
  allCaps
}: {
  cap: AiSalesSubSection;
  pattern: AiSalesLayoutPattern;
  allCaps: AiSalesSubSection[];
}) {
  const related = allCaps.filter((c) => c.id !== cap.id).slice(0, 3);
  const infoList = Array.isArray(cap.informationUsed) ? cap.informationUsed.slice(0, 4) : [];
  const kpis = Array.isArray(cap.kpis) ? cap.kpis.slice(0, 3) : [];
  const visualItems = cap.visualData?.items || [];

  const footer = (
    <div className="pt-4 mt-2 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-bold text-slate-500 mr-1 flex items-center gap-1">
          <Layers className="w-3 h-3" /> Related:
        </span>
        {related.map((r) => (
          <a
            key={r.id}
            href={`#${r.id}`}
            className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-blue-50 text-[11px] font-semibold text-[#0F172A] hover:text-[#2563EB] transition-colors"
          >
            {r.title}
          </a>
        ))}
      </div>
      <Link
        to="/book-consultation"
        className="shrink-0 inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] hover:text-blue-700"
      >
        <span>Discuss {cap.title}</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );

  // 1. SIGNAL OBSERVATORY (Dark Signal Panel + Context & Measurements)
  if (pattern === 'signal-observatory') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-5 p-5 rounded-2xl bg-[#020617] text-white flex flex-col justify-between gap-4">
            <div>
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-400 mb-2 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5" />
                <span>Signals &amp; Information Analyzed</span>
              </div>
              <div className="space-y-1.5">
                {infoList.map((info, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-[#0F172A] border border-slate-800 text-xs text-slate-200 flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                    <span>{info}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="pt-3 border-t border-slate-800 text-xs text-slate-300">
              <span className="text-[10px] font-mono uppercase text-[#10B981] block mb-0.5">Human Oversight</span>
              {cap.humanOversight}
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="text-xs font-bold text-[#2563EB]">{cap.businessQuestion}</div>
              <p className="text-sm text-slate-700 leading-relaxed">{cap.description}</p>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{cap.howItWorks}</p>
            </div>
            {kpis.length > 0 && (
              <div className="pt-3 border-t border-slate-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-[#0F172A] uppercase tracking-wider">Key Measurements</span>
                  <span className="italic text-slate-500"></span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {kpis.map((k, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-xl bg-slate-50 border border-[#E2E8F0] flex flex-col justify-between gap-1.5"
                    >
                      <div className="text-xs font-bold text-[#020617]">{k.metric}</div>
                      <div className="text-lg font-extrabold text-[#2563EB] tracking-tight">{k.target}</div>
                      <p className="text-[11px] text-slate-600 leading-snug">{k.definition}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        {footer}
      </div>
    );
  }

  // 2. WORKFLOW PIPELINE (4-Stage Horizontal Execution Flow + Outcome Table)
  if (pattern === 'workflow-pipeline') {
    return (
      <div className="space-y-4">
        <div className="p-4 rounded-xl bg-slate-50 border-l-4 border-[#2563EB]">
          <div className="text-xs font-bold text-[#2563EB] mb-1">{cap.businessQuestion}</div>
          <p className="text-sm text-slate-700 leading-relaxed">{cap.businessProblem}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: '1. Data Inputs', body: infoList[0] || cap.description },
            { label: '2. AI Processing', body: cap.howItWorks },
            { label: '3. Workflow Support', body: cap.workflowSupport },
            { label: '4. Human Gate & Output', body: `${cap.humanOversight} — ${cap.outcomesSupported}` }
          ].map((col) => (
            <div key={col.label} className="p-3.5 rounded-xl bg-white border border-[#E2E8F0]">
              <div className="text-[10px] font-mono font-bold uppercase text-[#10B981] mb-1">{col.label}</div>
              <p className="text-xs text-slate-700 leading-relaxed">{col.body}</p>
            </div>
          ))}
        </div>

        {visualItems.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {visualItems.slice(0, 3).map((v, i) => (
              <div key={i} className="p-3 rounded-xl bg-[#0F172A] text-white">
                <div className="text-[10px] font-mono text-slate-400">{v.label}</div>
                <div className="text-sm font-bold text-[#10B981] mt-0.5">{v.value}</div>
                {v.detail && <div className="text-[11px] text-slate-300 mt-0.5">{v.detail}</div>}
              </div>
            ))}
          </div>
        )}
        {footer}
      </div>
    );
  }

  // 3. CONVERSATION STUDIO (Messaging & Interaction Split)
  if (pattern === 'conversation-studio') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 p-4 rounded-2xl bg-blue-50/50 border border-blue-200 space-y-3">
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#2563EB]">
              Buyer Conversation Context
            </div>
            <p className="text-sm font-semibold text-[#020617]">{cap.businessQuestion}</p>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{cap.howItWorks}</p>
            <div className="pt-2 border-t border-blue-200/70 text-xs text-slate-700">
              <strong className="text-[#020617]">Workflow Support:</strong> {cap.workflowSupport}
            </div>
          </div>

          <div className="lg:col-span-6 p-4 rounded-2xl bg-white border border-[#E2E8F0] space-y-3">
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-700">
              Context Inputs &amp; Governance
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {infoList.map((inf, i) => (
                <div key={i} className="p-2.5 rounded-lg bg-slate-50 border border-[#E2E8F0] text-xs text-slate-700">
                  {inf}
                </div>
              ))}
            </div>
            <div className="p-3 rounded-xl bg-slate-900 text-white text-xs">
              <span className="text-[#10B981] font-bold">Human Review: </span>
              {cap.humanOversight}
            </div>
          </div>
        </div>
        {footer}
      </div>
    );
  }

  // 4. AGENT LAB (Agent Execution + Explicit Human Approval Gate)
  if (pattern === 'agent-lab') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div className="p-4 rounded-xl bg-[#020617] text-white">
            <div className="text-[10px] font-mono font-bold uppercase text-blue-400 mb-1.5">
              Operational Need
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{cap.businessProblem}</p>
          </div>
          <div className="p-4 rounded-xl bg-white border border-[#E2E8F0]">
            <div className="text-[10px] font-mono font-bold uppercase text-[#2563EB] mb-1.5">
              What the Agent Assists With
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{cap.howItWorks}</p>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <div className="text-[10px] font-mono font-bold uppercase text-emerald-800 mb-1.5 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Human Approval &amp; Control
            </div>
            <p className="text-xs text-[#020617] font-medium leading-relaxed">{cap.humanOversight}</p>
          </div>
        </div>
        {footer}
      </div>
    );
  }

  // 5. PRICING MATRIX (Commercial Guardrail Table + Value Context)
  if (pattern === 'pricing-matrix') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 space-y-2.5">
            <div className="text-xs font-bold text-[#020617]">{cap.businessQuestion}</div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{cap.businessProblem}</p>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{cap.howItWorks}</p>
          </div>
          <div className="lg:col-span-7 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {kpis.map((k, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-xl bg-slate-50 border border-[#E2E8F0] flex flex-col justify-between gap-1.5"
                >
                  <div className="text-xs font-bold text-[#020617]">{k.metric}</div>
                  <div className="text-lg font-extrabold text-[#2563EB] tracking-tight">{k.target}</div>
                  <p className="text-[11px] text-slate-600 leading-snug">{k.definition}</p>
                </div>
              ))}
            </div>
            <div className="text-[10px] italic text-slate-500">
              
            </div>
          </div>
        </div>
        {footer}
      </div>
    );
  }

  // 6. LIFECYCLE COMMAND (Ecosystem / Customer Growth / GTM Telemetry)
  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-[#0F172A] text-white grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-7 space-y-2">
          <div className="text-[11px] font-mono font-bold uppercase text-[#10B981] flex items-center gap-1.5">
            <GitBranch className="w-3.5 h-3.5" />
            <span>{cap.badge || 'Connected Telemetry'}</span>
          </div>
          <div className="text-sm font-bold text-white">{cap.businessQuestion}</div>
          <p className="text-xs text-slate-300 leading-relaxed">{cap.howItWorks}</p>
        </div>
        <div className="lg:col-span-5 grid grid-cols-1 gap-2">
          <div className="p-3 rounded-xl bg-[#020617] border border-slate-800 text-xs">
            <span className="text-blue-400 font-bold block mb-0.5">Outcomes Supported</span>
            <span className="text-slate-300">{cap.outcomesSupported}</span>
          </div>
          <div className="p-3 rounded-xl bg-[#020617] border border-slate-800 text-xs">
            <span className="text-[#10B981] font-bold block mb-0.5">Governance &amp; Oversight</span>
            <span className="text-slate-300">{cap.humanOversight}</span>
          </div>
        </div>
      </div>
      {footer}
    </div>
  );
}

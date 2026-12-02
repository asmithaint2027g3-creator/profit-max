import React from 'react';
import { ArrowRight, CheckCircle2, GitBranch, Layers, ShieldCheck, TrendingUp, Users } from 'lucide-react';

interface Props {
  capabilityId: string;
  capabilityTitle: string;
}

/**
 * Renders a subject-appropriate architectural diagram for any of the 60 industry capabilities
 * so capability destinations vary in visual structure (relationship maps, timelines, matrices,
 * revenue bridges, and operating loops) rather than repeating one generic box.
 */
export function IndustryCapabilityDiagram({ capabilityId, capabilityTitle }: Props) {
  const id = capabilityId.toLowerCase();

  // 1. Stakeholder / Buying Committee / Executive Access Relationship Map
  if (
    id.includes('committee') ||
    id.includes('b2b-icp') ||
    id.includes('enterprise-account') ||
    id.includes('global-account')
  ) {
    return (
      <div className="p-4 rounded-xl bg-[#020617] text-white border border-slate-800">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            <span>Stakeholder Relationship Map</span>
          </span>
          <span className="text-[10px] font-mono text-[#10B981]">Multi-Threaded Consensus</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
          {[
            { role: 'Economic Buyer', focus: 'ROI & Capital Allocation' },
            { role: 'Technical Champion', focus: 'Architecture & Security' },
            { role: 'Operations Lead', focus: 'Workflow & Adoption' },
            { role: 'Procurement / Legal', focus: 'Terms & Risk Compliance' }
          ].map((node) => (
            <div key={node.role} className="p-2.5 rounded-lg bg-[#0F172A] border border-slate-800">
              <div className="text-xs font-bold text-white">{node.role}</div>
              <div className="text-[10px] text-slate-400 mt-0.5">{node.focus}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 2. Timeline / Sales Cycle / Time-to-Value / Payback
  if (
    id.includes('velocity') ||
    id.includes('prospecting') ||
    id.includes('onboarding') ||
    id.includes('churn-prevention') ||
    id.includes('first-customer')
  ) {
    return (
      <div className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0]">
        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2563EB] mb-3 flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Execution Progression Timeline — {capabilityTitle}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          {[
            { phase: 'Signal Intake', detail: 'Detect trigger & verify account fit' },
            { phase: 'Qualification', detail: 'Validate buyer urgency & scope' },
            { phase: 'Consensus Gate', detail: 'Align stakeholders & remove friction' },
            { phase: 'Realization', detail: 'Confirm measurable milestone' }
          ].map((step, i) => (
            <div key={step.phase} className="p-2.5 rounded-lg bg-white border border-[#E2E8F0] flex flex-col justify-between">
              <div className="text-[10px] font-mono font-bold text-[#10B981]">PHASE {i + 1}</div>
              <div className="text-xs font-bold text-[#020617] mt-0.5">{step.phase}</div>
              <div className="text-[11px] text-slate-600 mt-0.5">{step.detail}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 3. Pricing / Packaging / Value-Tier Comparison Matrix
  if (
    id.includes('pricing') ||
    id.includes('trial-to-paid') ||
    id.includes('abm-engagement') ||
    id.includes('deal-intelligence')
  ) {
    return (
      <div className="p-4 rounded-xl bg-white border border-[#E2E8F0]">
        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#0F172A] mb-3 flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-[#2563EB]" />
          <span>Commercial Value &amp; Margin Matrix</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 border border-[#E2E8F0]">
            <div className="font-bold text-[#020617]">Core Entry Tier</div>
            <div className="text-[11px] text-slate-600 mt-1">Fast activation, clear value metric, low friction</div>
          </div>
          <div className="p-3 rounded-lg bg-blue-50/60 border border-blue-200">
            <div className="font-bold text-[#2563EB]">Growth / Scale Tier</div>
            <div className="text-[11px] text-slate-700 mt-1">Multi-team workflows, expansion triggers, margin protection</div>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50/60 border border-emerald-200">
            <div className="font-bold text-emerald-700">Enterprise / Multi-Year</div>
            <div className="text-[11px] text-slate-700 mt-1">Custom governance, SLA commitments, NRR compounding</div>
          </div>
        </div>
      </div>
    );
  }

  // 3b. Startup Market Validation Experiment Board
  if (id.includes('market-validation') || id.includes('pmf') || id.includes('lean-demand')) {
    return (
      <div className="p-4 rounded-xl bg-[#020617] text-white border border-slate-800">
        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#10B981] mb-3">
          Market Validation Experiment Board — {capabilityTitle}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
          {[
            { col: 'Target Segment', note: 'Specific ICP cohort & urgency' },
            { col: 'Problem Hypothesis', note: 'Quantified operational friction' },
            { col: 'Demand Experiment', note: 'Focused outreach & willingness-to-pay' },
            { col: 'Buyer Evidence', note: 'Pilot commitment & conversion proof' }
          ].map((item) => (
            <div key={item.col} className="p-3 rounded-lg bg-[#0F172A] border border-slate-800">
              <div className="font-bold text-white">{item.col}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{item.note}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 4. ARR / NRR / Retention / LTV / Compounding Loop
  if (
    id.includes('saas-icp') ||
    id.includes('retention') ||
    id.includes('expansion') ||
    id.includes('plg') ||
    id.includes('arr') ||
    id.includes('clv') ||
    id.includes('retargeting')
  ) {
    return (
      <div className="p-4 rounded-xl bg-[#0F172A] text-white border border-slate-800">
        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#10B981] mb-3 flex items-center gap-1.5">
          <GitBranch className="w-3.5 h-3.5" />
          <span>Compounding Revenue &amp; Retention Loop</span>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 text-xs">
          {['Starting Base', 'Adoption & Value', 'Risk Interception', 'Expansion & Renewal'].map((node, idx, arr) => (
            <React.Fragment key={node}>
              <div className="flex-1 p-2.5 rounded-lg bg-[#020617] border border-slate-800 text-center">
                <div className="font-bold text-white">{node}</div>
              </div>
              {idx < arr.length - 1 && (
                <ArrowRight className="w-4 h-4 text-[#10B981] shrink-0 mx-auto rotate-90 sm:rotate-0" />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    );
  }

  // 5. Default: Governance & Commercial Operating Architecture
  return (
    <div className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0]">
      <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2563EB] mb-2.5 flex items-center gap-1.5">
        <ShieldCheck className="w-3.5 h-3.5" />
        <span>Commercial Operating Architecture</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0] flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-[#020617]">Signal &amp; Data Layer</div>
            <div className="text-[11px] text-slate-600">Unified CRM, intent, and commercial records</div>
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0] flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-[#020617]">Decision &amp; Playbook Layer</div>
            <div className="text-[11px] text-slate-600">Prioritized workflows and stage governance</div>
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0] flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-[#020617]">Measurement Layer</div>
            <div className="text-[11px] text-slate-600">Formula-driven KPIs and outcome telemetry</div>
          </div>
        </div>
      </div>
    </div>
  );
}

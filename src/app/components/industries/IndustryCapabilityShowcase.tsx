import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Compass, GitBranch, Layers, ShieldCheck, TrendingUp, Users } from 'lucide-react';
import { CapabilityItem } from '../../types/offeringsIndustries';
import { submenuKpisById } from '../../../data/offerings/submenuKpis';

export type CapabilityLayoutFamily =
  | 'committee-split'
  | 'timeline-progression'
  | 'editorial-matrix'
  | 'lifecycle-loop'
  | 'experiment-board'
  | 'revenue-bridge';

export function getCapabilityLayoutFamily(capId: string, index: number): CapabilityLayoutFamily {
  const id = capId.toLowerCase();
  if (id.includes('committee') || id.includes('b2b-icp') || id.includes('enterprise-account') || id.includes('global-account')) {
    return 'committee-split';
  }
  if (id.includes('velocity') || id.includes('onboarding') || id.includes('procurement') || id.includes('prospecting')) {
    return 'timeline-progression';
  }
  if (id.includes('retention') || id.includes('churn') || id.includes('plg') || id.includes('clv') || id.includes('retargeting')) {
    return 'lifecycle-loop';
  }
  if (id.includes('market-validation') || id.includes('pmf') || id.includes('first-customer') || id.includes('founder') || id.includes('pricing')) {
    return 'experiment-board';
  }
  if (id.includes('saas-icp') || id.includes('arr') || id.includes('forecast') || id.includes('revenue')) {
    return 'revenue-bridge';
  }
  const cycle: CapabilityLayoutFamily[] = [
    'editorial-matrix',
    'timeline-progression',
    'committee-split',
    'experiment-board',
    'lifecycle-loop',
    'revenue-bridge'
  ];
  return cycle[index % cycle.length];
}

export function IndustryCapabilityShowcase({
  cap,
  index = 0,
  allCapabilities = []
}: {
  cap: CapabilityItem;
  index?: number;
  allCapabilities?: CapabilityItem[];
}) {
  const family = getCapabilityLayoutFamily(cap.id, index);
  const kpiList = submenuKpisById[cap.id] || [];
  const related = allCapabilities.filter((c) => c.id !== cap.id).slice(0, 3);
  const steps = Array.isArray(cap.howItWorks) ? cap.howItWorks.slice(0, 4) : [];
  const deliverables = Array.isArray(cap.deliverables) ? cap.deliverables.slice(0, 4) : [];
  const ctaLink = cap.nextStepCta?.link && cap.nextStepCta.link !== '#consultation' ? cap.nextStepCta.link : '/book-consultation';

  const renderRelatedFooter = () => (
    <div className="pt-4 mt-2 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      {related.length > 0 && (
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
      )}
      <Link to={ctaLink} className="shrink-0 inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] hover:text-blue-700">
        <span>{cap.nextStepCta?.label || `Discuss ${cap.title}`}</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );

  // ── FAMILY 1: COMMITTEE SPLIT (Asymmetric Stakeholder Network + Editorial + Inline Measurement Rows) ──
  if (family === 'committee-split') {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 p-5 rounded-2xl bg-[#020617] text-white flex flex-col justify-between gap-4">
            <div>
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-400 mb-2 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                <span>Inside the Buying Decision</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { role: 'Economic Buyer', focus: 'ROI & Capital' },
                  { role: 'Technical Lead', focus: 'Security & Fit' },
                  { role: 'Operations', focus: 'Workflow Adoption' },
                  { role: 'Procurement', focus: 'Contract Terms' }
                ].map((n) => (
                  <div key={n.role} className="p-2.5 rounded-xl bg-[#0F172A] border border-slate-800">
                    <div className="text-xs font-bold text-white">{n.role}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{n.focus}</div>
                  </div>
                ))}
              </div>
            </div>
            {cap.illustrativeUseCase && (
              <div className="pt-3 border-t border-slate-800 text-xs text-slate-300 leading-relaxed">
                <span className="text-[10px] font-mono uppercase text-[#10B981] block mb-1">
                  Illustrative Scenario (Not an Actual Case Study)
                </span>
                <strong>{cap.illustrativeUseCase.targetUser}:</strong> {cap.illustrativeUseCase.scenario}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <h4 className="text-sm font-extrabold text-[#020617]">Why Deals Stall Without Stakeholder Clarity</h4>
              <p className="text-sm text-slate-700 leading-relaxed">{cap.businessChallenge}</p>
              <h4 className="text-sm font-extrabold text-[#2563EB] pt-1">How ProfitMachines Maps the Decision</h4>
              <p className="text-sm text-slate-700 leading-relaxed">{cap.whatProfitMachinesDoes}</p>
            </div>

            {kpiList.length > 0 && (
              <div className="border-t border-slate-200 pt-3 space-y-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-[#0F172A] uppercase tracking-wider">Key Performance Indicators</span>
                  <span className="italic text-slate-500"></span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {kpiList.map((k, i) => (
                    <div key={i} className="p-3 rounded-xl bg-slate-50 border border-[#E2E8F0] flex flex-col justify-between gap-1">
                      <span className="text-[11px] font-bold text-[#020617]">{k.name}</span>
                      <span className="text-lg font-extrabold text-[#2563EB]">{k.illustrativeValue}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        {renderRelatedFooter()}
      </div>
    );
  }

  // ── FAMILY 2: TIMELINE PROGRESSION (Horizontal Sequence + Deliverable Ledger) ──
  if (family === 'timeline-progression') {
    return (
      <div className="space-y-5">
        <div className="p-4 rounded-xl bg-slate-50 border-l-4 border-[#2563EB]">
          <div className="text-xs font-bold text-[#2563EB] mb-1">Where Momentum Slows Down</div>
          <p className="text-sm text-slate-700 leading-relaxed">{cap.businessChallenge}</p>
        </div>

        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-2.5 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>Execution Progression Sequence</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {steps.map((s, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-white border border-[#E2E8F0] flex flex-col justify-between">
                <div>
                  <div className="text-[10px] font-mono font-bold text-[#10B981] mb-1">MILESTONE 0{idx + 1}</div>
                  <p className="text-xs text-slate-700 leading-relaxed">{s}</p>
                </div>
                {deliverables[idx] && (
                  <div className="mt-2.5 pt-2 border-t border-slate-100 text-[11px] font-semibold text-[#020617] flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-[#10B981] shrink-0" />
                    <span>{deliverables[idx]}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div className="text-xs text-slate-700 leading-relaxed">
            <strong className="text-[#020617] block mb-1">Operational Improvement</strong>
            {cap.businessValue}
            {cap.illustrativeUseCase && (
              <p className="mt-2 text-slate-600">
                <em className="not-italic font-semibold text-[#0F172A]">Operational Scenario:</em>{' '}
                {cap.illustrativeUseCase.scenario}
              </p>
            )}
          </div>
          {kpiList.length > 0 && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {kpiList.map((k, i) => (
                  <div key={i} className="p-3 rounded-xl bg-slate-50 border border-[#E2E8F0] flex flex-col justify-between gap-1">
                    <div className="text-[11px] font-bold text-[#020617]">{k.name}</div>
                    <div className="text-lg font-extrabold text-[#2563EB]">{k.illustrativeValue}</div>
                  </div>
                ))}
              </div>
              <div className="text-[10px] italic text-slate-500">
                
              </div>
            </div>
          )}
        </div>
        {renderRelatedFooter()}
      </div>
    );
  }

  // ── FAMILY 3: EXPERIMENT BOARD (3-Column Hypothesis -> Method -> Evidence & Metrics) ──
  if (family === 'experiment-board') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#020617] text-white space-y-2.5">
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#10B981]">
              1. The Situation &amp; Hypothesis
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{cap.businessChallenge}</p>
            {cap.illustrativeUseCase && (
              <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                <span className="text-slate-300 font-semibold">Illustrative Scenario: </span>
                {cap.illustrativeUseCase.scenario}
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200 space-y-2.5">
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2563EB]">
              2. Validation &amp; Execution Method
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{cap.whatProfitMachinesDoes}</p>
            <div className="space-y-1 pt-1">
              {steps.map((s, i) => (
                <div key={i} className="text-[11px] text-slate-700 flex items-start gap-1.5">
                  <span className="font-mono font-bold text-[#2563EB]">{i + 1}.</span>
                  <span>{s}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] space-y-2.5">
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#0F172A]">
              3. Evidence &amp; Deliverables
            </div>
            <div className="space-y-1">
              {deliverables.map((d, i) => (
                <div key={i} className="flex items-start gap-1.5 text-xs text-slate-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                  <span>{d}</span>
                </div>
              ))}
            </div>
            {kpiList.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="text-[10px] italic text-slate-500"></div>
                <div className="grid grid-cols-1 gap-2">
                  {kpiList.map((k, i) => (
                    <div key={i} className="p-2.5 rounded-lg bg-slate-50 border border-[#E2E8F0] flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#020617]">{k.name}</span>
                      <span className="text-base font-extrabold text-[#2563EB] shrink-0">{k.illustrativeValue}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        {renderRelatedFooter()}
      </div>
    );
  }

  // ── FAMILY 4: LIFECYCLE LOOP (Retention / Churn / PLG / CLV) ──
  if (family === 'lifecycle-loop') {
    return (
      <div className="space-y-4">
        <div className="p-4 rounded-2xl bg-[#0F172A] text-white">
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#10B981] mb-3 flex items-center gap-1.5">
            <GitBranch className="w-3.5 h-3.5" />
            <span>Compounding Customer Lifecycle Loop</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            {['1. Activate Value', '2. Monitor Signals', '3. Intercept Risk', '4. Expand Account'].map((stage, i) => (
              <div key={stage} className="p-3 rounded-xl bg-[#020617] border border-slate-800">
                <div className="text-xs font-bold text-white">{stage}</div>
                <p className="text-[11px] text-slate-400 mt-1 leading-snug">{steps[i] || cap.businessValue}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          <div className="md:col-span-7 space-y-2">
            <h4 className="text-sm font-extrabold text-[#020617]">Why Customer Value Erodes</h4>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{cap.businessChallenge}</p>
            <h4 className="text-sm font-extrabold text-[#2563EB] pt-1">Turning Signals Into Retention &amp; Expansion</h4>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{cap.whatProfitMachinesDoes}</p>
          </div>
          <div className="md:col-span-5 grid grid-cols-1 gap-2.5">
            {kpiList.map((k, i) => (
              <div key={i} className="p-3.5 rounded-xl bg-slate-50 border border-[#E2E8F0] flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-[#020617]">{k.name}</span>
                <span className="text-lg font-extrabold text-[#2563EB] shrink-0">{k.illustrativeValue}</span>
              </div>
            ))}
            <div className="text-[10px] italic text-slate-500 text-right">
              
            </div>
          </div>
        </div>
        {renderRelatedFooter()}
      </div>
    );
  }

  // ── FAMILY 5: REVENUE BRIDGE (ARR / NRR / Forecasting / Economics) ──
  if (family === 'revenue-bridge') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 space-y-2.5">
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#2563EB]">
              How Recurring Revenue Moves
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{cap.businessChallenge}</p>
            <p className="text-sm text-slate-700 leading-relaxed">{cap.whatProfitMachinesDoes}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {deliverables.map((d, i) => (
                <span key={i} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800">
                  <CheckCircle2 className="w-3 h-3" /> {d}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 p-4 rounded-2xl bg-[#020617] text-white space-y-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-mono font-bold uppercase text-[#10B981]">Key Performance Indicators</span>
              <span className="italic text-slate-400"></span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {kpiList.map((k, i) => (
                <div key={i} className="p-3 rounded-xl bg-[#0F172A] border border-slate-800 flex flex-col justify-between gap-1.5">
                  <span className="text-xs font-bold text-white">{k.name}</span>
                  <span className="text-xl font-extrabold text-[#10B981]">{k.illustrativeValue}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        {renderRelatedFooter()}
      </div>
    );
  }

  // ── FAMILY 6: EDITORIAL MATRIX / LAYERED OPERATING ARCHITECTURE ──
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0]">
          <div className="text-[11px] font-mono font-bold uppercase text-[#2563EB] mb-1 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Signal &amp; Data Layer
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">{cap.businessChallenge}</p>
        </div>
        <div className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0]">
          <div className="text-[11px] font-mono font-bold uppercase text-[#0F172A] mb-1 flex items-center gap-1">
            <Compass className="w-3.5 h-3.5 text-[#2563EB]" /> Governance &amp; Workflow Layer
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">{cap.whatProfitMachinesDoes}</p>
        </div>
        <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200">
          <div className="text-[11px] font-mono font-bold uppercase text-emerald-800 mb-1">
            Commercial Output Layer
          </div>
          <p className="text-xs font-semibold text-[#020617] leading-relaxed mb-2">{cap.businessValue}</p>
          {deliverables.slice(0, 2).map((d, i) => (
            <div key={i} className="text-[11px] text-slate-700 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-[#10B981] shrink-0" />
              <span>{d}</span>
            </div>
          ))}
        </div>
      </div>

      {kpiList.length > 0 && (
        <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#0F172A]">
            <span className="uppercase tracking-wider">Key Performance Indicators</span>
            <span className="font-normal italic text-slate-500 text-[10px]">
              
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {kpiList.map((k, i) => (
              <div key={i} className="p-3 rounded-xl bg-slate-50 border border-[#E2E8F0] flex flex-col justify-between gap-1">
                <div className="text-xs font-bold text-[#020617]">{k.name}</div>
                <div className="text-lg font-extrabold text-[#2563EB]">{k.illustrativeValue}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      {renderRelatedFooter()}
    </div>
  );
}

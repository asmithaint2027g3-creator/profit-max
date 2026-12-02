import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  FileWarning,
  ShieldAlert,
  ShieldCheck
} from 'lucide-react';
import { page05LeakageRecoveryData } from './data/page05LeakageRecovery';
import {
  GrowthScienceCapabilityShowcase,
  useGrowthScienceHashNavigation
} from './GrowthScienceCapabilityShowcase';

const LEAKAGE_AREAS = [
  {
    id: 'margin',
    label: 'Margin',
    path: 'Compare gross margin across customer cohorts against cost-to-serve and onboarding effort.',
    validation: 'Finance & delivery cost verification required before repricing.'
  },
  {
    id: 'discounting',
    label: 'Discounting',
    path: 'Examine list price vs. approved discount vs. realized pocket price across sales reps.',
    validation: 'Deal-desk approval thresholds and floor-price sign-off.'
  },
  {
    id: 'sla',
    label: 'Contract Compliance',
    path: 'Audit SLA penalty clauses, service credits, and non-standard renewal caps.',
    validation: 'Legal & customer success contract review.'
  },
  {
    id: 'scope',
    label: 'Scope Creep',
    path: 'Compare contracted deliverables against actual hours and implementation scope delivered.',
    validation: 'Delivery lead confirmation and change-order governance.'
  },
  {
    id: 'unbilled',
    label: 'Unbilled Usage',
    path: 'Reconcile active product consumption or feature entitlements against billing records.',
    validation: 'Billing ops & customer notification before true-up.'
  },
  {
    id: 'payments',
    label: 'Payment Failures',
    path: 'Track involuntary churn from failed renewals, expired cards, or invoicing delays.',
    validation: 'Automated dunning + account-owner escalation.'
  },
  {
    id: 'partners',
    label: 'Partner Incentives',
    path: 'Verify channel rebates, referral payouts, and MDF claims against closed-won attribution.',
    validation: 'Channel finance & partner ops sign-off.'
  }
];

export default function RevenueLeakageRecoveryPage() {
  const data = page05LeakageRecoveryData;
  const { activeCapId, setActiveCapId } = useGrowthScienceHashNavigation(
    data,
    'Revenue Leakage & Recovery | Growth Science | ProfitMachines',
    'Examine where expected commercial value is lost across discounting, scope creep, unbilled usage, and churn.'
  );
  const selected = data.subSubmenus.find((s) => s.id === activeCapId) || data.subSubmenus[0];
  const [leakId, setLeakId] = useState<string>(LEAKAGE_AREAS[0].id);
  const activeLeak = LEAKAGE_AREAS.find((l) => l.id === leakId) || LEAKAGE_AREAS[0];

  const waterfallNodes = [
    { step: 'Potential Commercial Value', note: 'Baseline list / contracted value' },
    { step: '- Discounts', note: 'Unguided concessions & promos' },
    { step: '- Scope Gaps', note: 'Unpriced implementation & services' },
    { step: '- Billing Gaps', note: 'Unbilled overages & entitlement drift' },
    { step: '- Payment Losses', note: 'Failed collections & involuntary churn' },
    { step: '= Realized Revenue', note: 'Net collected commercial value' }
  ];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. REVENUE FORENSICS HERO: Conceptual Revenue Waterfall */}
      <section className="bg-[#0F172A] text-white pt-20 pb-10 sm:pt-24 sm:pb-12 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-5">
            <Link to="/growth-science" className="hover:text-white">
              Growth Science
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#10B981] font-semibold">{data.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center mb-8">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Revenue Forensics &amp; Recovery Audit</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight font-heading mb-4 leading-[1.1]">
                Find Where Commercial Value Is Being Lost
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed mb-6">
                Examine how discounting, scope gaps, unbilled usage, contract terms, and payment
                failures erode realized revenue—and establish governed workflows for recovery.
              </p>
              <a
                href="#leakage-audit-files"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold"
              >
                <span>Open Forensic Audit Files</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-slate-800 bg-[#020617] shadow-xl">
                <img
                  src="/images/growth-science/revenue-leakage-recovery.jpg"
                  alt="Revenue forensics waterfall and leakage recovery audit"
                  className="w-full h-56 object-cover"
                />
              </div>
            </div>
          </div>

          {/* Conceptual Revenue Waterfall */}
          <div className="rounded-2xl bg-[#020617] border border-slate-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#10B981]">
                Conceptual Revenue Waterfall
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {waterfallNodes.map((n, idx) => (
                <div
                  key={n.step}
                  className={`p-3.5 rounded-xl border ${
                    idx === 0 || idx === 5
                      ? 'bg-blue-500/10 border-blue-500/30'
                      : 'bg-[#0F172A] border-slate-800'
                  }`}
                >
                  <div className="text-xs font-bold text-white">{n.step}</div>
                  <div className="text-[11px] text-slate-400 mt-1">{n.note}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. SELECTABLE LEAKAGE INVESTIGATION MAP */}
      <section className="py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div>
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1 flex items-center gap-1.5">
              <FileWarning className="w-3.5 h-3.5" />
              <span>Leakage Investigation Map</span>
            </div>
            <h2 className="text-2xl font-extrabold text-[#020617] font-heading">
              Select a Leakage Category to Follow Its Audit Path
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {LEAKAGE_AREAS.map((area) => (
              <button
                key={area.id}
                type="button"
                onClick={() => setLeakId(area.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  area.id === activeLeak.id
                    ? 'bg-[#020617] text-white border-[#020617]'
                    : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                }`}
              >
                {area.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5 rounded-2xl bg-white border border-[#E2E8F0]">
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-[#2563EB] mb-1">
                Investigation Path · {activeLeak.label}
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{activeLeak.path}</p>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-[10px] font-mono font-bold uppercase text-emerald-800 flex items-center gap-1 mb-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Validation &amp; Authorization Requirement</span>
              </div>
              <p className="text-xs text-emerald-950 leading-relaxed">{activeLeak.validation}</p>
            </div>
          </div>

          {/* Governed Recovery Workflow */}
          <div className="p-5 rounded-2xl bg-[#020617] text-white">
            <div className="text-xs font-mono font-bold uppercase text-[#10B981] mb-3">
              Governed Recovery Workflow (Requires Validation &amp; Appropriate Authorization)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-center">
              {['01 Detect', '02 Validate', '03 Prioritize', '04 Approve', '05 Resolve', '06 Monitor'].map(
                (step) => (
                  <div
                    key={step}
                    className="p-3 rounded-xl bg-[#0F172A] border border-slate-800 text-xs font-bold"
                  >
                    {step}
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. EIGHT LEAKAGE & RECOVERY CAPABILITIES */}
      <section id="leakage-audit-files" className="py-10 sm:py-12 bg-white scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              8 Forensic Audit Modules · Revenue Leakage &amp; Recovery
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Inspect Every Audit Trail &amp; Leakage Remediation Control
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
                    AUDIT 0{idx + 1}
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
            mode="forensic-audit"
            allCaps={data.subSubmenus}
            onSelectCap={setActiveCapId}
          />
        </div>
      </section>
    </div>
  );
}

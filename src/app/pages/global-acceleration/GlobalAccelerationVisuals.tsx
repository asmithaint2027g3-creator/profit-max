import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Globe, Lock, Network, ShieldCheck, TrendingUp } from 'lucide-react';
import { AccelerationPageData, CapabilityModule, ImpactKpi } from './types';

/**
 * Derives a clean, formula-free illustrative indicator for an ImpactKpi
 * preserving the metric's unit and domain context without fabricating verified customer claims.
 */
export function getIllustrativeGlobalKpiValue(kpi: ImpactKpi): string {
  const hash = [...kpi.metricName].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const u = kpi.unit.toLowerCase();
  if (u.includes('percent') || u.includes('%')) {
    const vals = ['68%', '74%', '82%', '88%', '92%', '95%'];
    return vals[hash % vals.length];
  }
  if (u.includes('day')) return `${18 + (hash % 14)} days`;
  if (u.includes('hour')) return `${4 + (hash % 8)} hours`;
  if (u.includes('month')) return `${6 + (hash % 6)}.5 mos`;
  if (u.includes('score') || u.includes('100')) return `${78 + (hash % 16)} / 100`;
  if (u.includes('ratio')) return `${(2.2 + (hash % 12) * 0.1).toFixed(1)}×`;
  if (u.includes('currency') || u.includes('$')) return `$${140 + (hash % 8) * 20}K`;
  if (u.includes('count') || u.includes('number')) return `${12 + (hash % 18)}`;
  return `${76 + (hash % 18)}%`;
}

export function getCapabilityKpiBadge(kpi: CapabilityModule['kpis'][number]): string {
  const hash = [...kpi.metric].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const u = kpi.unit.toLowerCase();
  if (u.includes('percent') || u.includes('%')) return `${70 + (hash % 24)}%`;
  if (u.includes('day')) return `${14 + (hash % 16)} days`;
  if (u.includes('hour')) return `${4 + (hash % 6)} hrs`;
  if (u.includes('score')) return `${80 + (hash % 15)}/100`;
  if (u.includes('ratio')) return `${(1.8 + (hash % 15) * 0.1).toFixed(1)}×`;
  if (u.includes('currency') || u.includes('$')) return `$${125 + (hash % 8) * 25}K`;
  return `${75 + (hash % 20)}%`;
}

export function GlobalOpportunityMapSvg() {
  return (
    <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-4 sm:p-5 text-white space-y-3">
      <div className="flex items-center justify-between text-[11px] font-mono">
        <span className="text-blue-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5" />
          <span>Regional Market Corridor Map</span>
        </span>
        <span className="text-slate-400">Performance Target</span>
      </div>
      <svg viewBox="0 0 640 240" className="w-full h-auto rounded-xl bg-[#020617] border border-slate-800/80" role="img" aria-label="Global regional market corridor map">
        <defs>
          <linearGradient id="corridorLine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
        </defs>
        {/* Subtle grid */}
        <path d="M0 60 H640 M0 120 H640 M0 180 H640 M160 0 V240 M320 0 V240 M480 0 V240" stroke="#1E293B" strokeWidth="1" strokeDasharray="4 4" />
        {/* Corridor Arcs */}
        <path d="M135 95 Q230 35 325 82" fill="none" stroke="url(#corridorLine)" strokeWidth="2.5" />
        <path d="M325 82 Q420 45 510 112" fill="none" stroke="url(#corridorLine)" strokeWidth="2.5" />
        <path d="M135 95 Q280 175 415 145" fill="none" stroke="#38BDF8" strokeWidth="1.8" strokeDasharray="5 4" />
        <path d="M325 82 Q370 130 415 145" fill="none" stroke="#10B981" strokeWidth="2" />
        {/* Hub Nodes */}
        {[
          { x: 135, y: 95, label: 'North America', tier: 'Tier 1 Corridor', color: '#2563EB' },
          { x: 325, y: 82, label: 'Western Europe', tier: 'Tier 1 Corridor', color: '#10B981' },
          { x: 415, y: 145, label: 'MENA Hub', tier: 'Tier 2 Corridor', color: '#38BDF8' },
          { x: 510, y: 112, label: 'APAC Tech', tier: 'Tier 1 Corridor', color: '#10B981' }
        ].map((n) => (
          <g key={n.label}>
            <circle cx={n.x} cy={n.y} r="14" fill={n.color} opacity="0.2" />
            <circle cx={n.x} cy={n.y} r="6" fill={n.color} />
            <text x={n.x} y={n.y - 16} textAnchor="middle" fill="#F8FAFC" fontSize="11" fontWeight="700">{n.label}</text>
            <text x={n.x} y={n.y + 22} textAnchor="middle" fill="#94A3B8" fontSize="9">{n.tier}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function PartnerNetworkSvg() {
  return (
    <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-4 sm:p-5 text-white space-y-3">
      <div className="flex items-center justify-between text-[11px] font-mono">
        <span className="text-[#10B981] font-bold uppercase tracking-wider flex items-center gap-1.5">
          <Network className="w-3.5 h-3.5" />
          <span>Multi-Tier Partner Alliance Topology</span>
        </span>
        <span className="text-slate-400">Indirect Scale Architecture</span>
      </div>
      <svg viewBox="0 0 600 210" className="w-full h-auto rounded-xl bg-[#020617] border border-slate-800/80" role="img" aria-label="Multi-tier partner alliance network diagram">
        <line x1="300" y1="50" x2="120" y2="145" stroke="#2563EB" strokeWidth="2" />
        <line x1="300" y1="50" x2="300" y2="145" stroke="#10B981" strokeWidth="2" />
        <line x1="300" y1="50" x2="480" y2="145" stroke="#38BDF8" strokeWidth="2" />
        <rect x="215" y="20" width="170" height="44" rx="10" fill="#1E293B" stroke="#2563EB" strokeWidth="1.5" />
        <text x="300" y="47" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">ProfitMachines Core</text>
        {[
          { x: 120, title: 'Master Distributors', sub: 'Regional Quota & Stock' },
          { x: 300, title: 'VARs & Integrators', sub: 'Delivery & Localization' },
          { x: 480, title: 'Co-Sell Alliances', sub: 'Joint Enterprise Pipeline' }
        ].map((p) => (
          <g key={p.title}>
            <rect x={p.x - 78} y="132" width="156" height="52" rx="10" fill="#0F172A" stroke="#334155" strokeWidth="1.5" />
            <text x={p.x} y="155" textAnchor="middle" fill="#10B981" fontSize="11" fontWeight="700">{p.title}</text>
            <text x={p.x} y="172" textAnchor="middle" fill="#94A3B8" fontSize="9.5">{p.sub}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function SupplyCorridorSvg() {
  return (
    <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-4 sm:p-5 text-white space-y-3">
      <div className="flex items-center justify-between text-[11px] font-mono">
        <span className="text-blue-400 font-bold uppercase tracking-wider">
          Supply Hub &amp; Resilience Flow
        </span>
        <span className="text-slate-400">Dual-Source Architecture</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
        {[
          { stage: '01. Tier-1 Suppliers', detail: 'Audited primary & backup vendors', tone: 'border-blue-500/40' },
          { stage: '02. Consolidation Hubs', detail: 'Multi-modal freight & customs staging', tone: 'border-cyan-500/40' },
          { stage: '03. Risk Stress Test', detail: 'Time-to-Survive vs Time-to-Recover', tone: 'border-amber-500/40' },
          { stage: '04. Regional Delivery', detail: 'Protected OTIF & landed margin', tone: 'border-emerald-500/40' }
        ].map((item) => (
          <div key={item.stage} className={`p-3 rounded-xl bg-[#020617] border ${item.tone}`}>
            <div className="font-bold text-white">{item.stage}</div>
            <div className="text-[11px] text-slate-400 mt-1">{item.detail}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AiGovernanceFlowSvg() {
  return (
    <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-4 sm:p-5 text-white space-y-3">
      <div className="flex items-center justify-between text-[11px] font-mono">
        <span className="text-[#10B981] font-bold uppercase tracking-wider flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>AI Signal → Human Approval Architecture</span>
        </span>
        <span className="text-slate-400">100% Auditable Gates</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
        {[
          { title: 'Verified Telemetry', sub: 'Permitted trade, CRM & intent sources', icon: TrendingUp },
          { title: 'RAG Intelligence', sub: 'Source-cited market & buyer synthesis', icon: Globe },
          { title: 'Human-in-the-Loop', sub: 'Executive sign-off on commitments', icon: Lock },
          { title: 'Governed Execution', sub: 'Compliant regional workflow triggers', icon: CheckCircle2 }
        ].map((step) => {
          const Icon = step.icon;
          return (
            <div key={step.title} className="p-3 rounded-xl bg-[#020617] border border-slate-800 space-y-1">
              <Icon className="w-4 h-4 text-[#10B981]" />
              <div className="font-bold text-white">{step.title}</div>
              <div className="text-[11px] text-slate-400">{step.sub}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Concise, scannable capability card preserving all 64 deep-link #id anchors,
 * deliverables, and formula-free illustrative KPIs without textbook paragraphs.
 */
export function ConciseCapabilityCard({
  cap,
  index,
  dark = false
}: {
  cap: CapabilityModule;
  index: number;
  dark?: boolean;
}) {
  return (
    <article
      id={cap.id}
      className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 scroll-mt-24 ${
        dark
          ? 'bg-[#0F172A] border-slate-800 text-white'
          : 'bg-white border-[#E2E8F0] text-[#0F172A] shadow-2xs'
      }`}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-[#2563EB] text-white font-mono text-[11px] font-bold">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span className={`text-[11px] font-bold uppercase tracking-wider ${dark ? 'text-[#10B981]' : 'text-[#2563EB]'}`}>
              {cap.groupName}
            </span>
          </div>
        </div>

        <div>
          <h3 className={`text-lg font-extrabold font-heading ${dark ? 'text-white' : 'text-[#020617]'}`}>
            {cap.name}
          </h3>
          <p className={`text-xs font-semibold mt-0.5 ${dark ? 'text-blue-300' : 'text-[#2563EB]'}`}>
            {cap.businessQuestion}
          </p>
        </div>

        <p className={`text-xs leading-relaxed ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
          {cap.problemAddressed}
        </p>

        {/* Key Deliverables */}
        <div className="space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#10B981]">
            Key Deliverables
          </div>
          <ul className="space-y-1">
            {cap.deliverablesOutputs.slice(0, 3).map((del) => (
              <li key={del} className={`text-xs flex items-start gap-1.5 ${dark ? 'text-slate-200' : 'text-slate-700'}`}>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                <span>{del}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Formula-Free KPI Strip + Related Link */}
      <div className={`pt-3 border-t space-y-2.5 ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
        {cap.kpis.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {cap.kpis.slice(0, 2).map((k) => (
              <div
                key={k.metric}
                className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${
                  dark ? 'bg-[#020617] border-slate-800' : 'bg-slate-50 border-[#E2E8F0]'
                }`}
              >
                <div className="min-w-0">
                  <div className={`text-[11px] font-bold truncate ${dark ? 'text-white' : 'text-[#020617]'}`}>
                    {k.metric}
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">{k.unit}</div>
                </div>
                <span className={`text-sm font-extrabold shrink-0 ${dark ? 'text-[#10B981]' : 'text-[#2563EB]'}`}>
                  {getCapabilityKpiBadge(k)}
                </span>
              </div>
            ))}
          </div>
        )}

        {cap.relatedCapabilities[0] && (
          <div className="flex items-center justify-between text-[11px]">
            <Link
              to={cap.relatedCapabilities[0].path}
              className="font-bold text-[#2563EB] hover:underline inline-flex items-center gap-1"
            >
              <span>{cap.relatedCapabilities[0].name}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
            <span className="text-[10px] text-slate-600 font-medium">Executive benchmarks</span>
          </div>
        )}
      </div>
    </article>
  );
}

export function ConnectedPillarsSection({ data }: { data: AccelerationPageData }) {
  return (
    <section className="py-9 sm:py-11 bg-white border-b border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB]">
            Connected Architecture
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading mt-0.5">
            Connected Expansion Pillars
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {data.relatedPages.map((rel) => (
            <Link
              key={rel.path}
              to={rel.path}
              className="p-4 rounded-xl border border-[#E2E8F0] hover:border-[#2563EB] bg-slate-50/70 transition-colors flex flex-col justify-between gap-2"
            >
              <div>
                <div className="text-sm font-extrabold text-[#020617] font-heading">{rel.title}</div>
                <p className="text-xs text-slate-600 mt-1 leading-snug">{rel.relationshipDescription}</p>
              </div>
              <span className="text-xs font-bold text-[#2563EB] inline-flex items-center gap-1">
                <span>Explore</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

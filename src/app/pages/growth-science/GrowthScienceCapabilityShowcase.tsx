import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  FileSearch,
  Layers,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp
} from 'lucide-react';
import { GrowthCapabilityPageData, SubSubmenuSection } from './types';

export type GrowthVisualMode =
  | 'equation-lab'
  | 'case-file'
  | 'territory-studio'
  | 'forensic-audit'
  | 'package-blueprint'
  | 'control-command';

export function useGrowthScienceHashNavigation(
  data: GrowthCapabilityPageData,
  seoTitle?: string,
  seoDescription?: string
) {
  const location = useLocation();
  const subSubmenus = data.subSubmenus || [];
  const [activeCapId, setActiveCapId] = useState<string>(
    subSubmenus[0]?.id || subSubmenus[0]?.slug || ''
  );

  useEffect(() => {
    document.title = seoTitle || `${data.title} | Growth Science | ProfitMachines`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && (seoDescription || data.heroSupporting)) {
      metaDesc.setAttribute('content', seoDescription || data.heroSupporting);
    }

    const scrollToAnchor = (rawHash: string) => {
      const targetId = rawHash.replace(/^#/, '');
      if (!targetId) return;
      const match = subSubmenus.find(
        (s) =>
          s.id?.toLowerCase() === targetId.toLowerCase() ||
          s.slug?.toLowerCase() === targetId.toLowerCase()
      );
      if (match) {
        setActiveCapId(match.id);
      }
      setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          const y = el.getBoundingClientRect().top + window.scrollY - 105;
          window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        }
      }, 80);
    };

    if (location.hash) {
      scrollToAnchor(location.hash);
    }

    const handleCustomNav = (e: Event) => {
      const custom = e as CustomEvent<{ hash?: string }>;
      if (custom.detail?.hash) {
        scrollToAnchor(custom.detail.hash);
      }
    };

    window.addEventListener('pm:hash-navigate', handleCustomNav);
    return () => window.removeEventListener('pm:hash-navigate', handleCustomNav);
  }, [location.hash, data.title, data.heroSupporting, seoTitle, seoDescription]);

  return { activeCapId, setActiveCapId };
}

interface ShowcaseProps {
  cap: SubSubmenuSection;
  mode: GrowthVisualMode;
  allCaps: SubSubmenuSection[];
  onSelectCap?: (id: string) => void;
  domainRoute?: string;
}

export function GrowthScienceCapabilityShowcase({
  cap,
  mode,
  allCaps,
  onSelectCap
}: ShowcaseProps) {
  const related = allCaps.filter((c) => c.id !== cap.id).slice(0, 3);
  const topics = cap.topics || [];
  const kpis = cap.kpis || [];
  const metrics = cap.visualModel?.metrics || [];

  return (
    <div className="space-y-5">
      {/* Mode-Adaptive Header */}
      <div
        className={`rounded-2xl p-6 border ${
          mode === 'equation-lab' || mode === 'control-command'
            ? 'bg-[#020617] text-white border-slate-800'
            : mode === 'forensic-audit'
            ? 'bg-slate-900 text-white border-slate-700'
            : 'bg-white text-[#0F172A] border-[#E2E8F0] shadow-sm'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span
            className={`text-[11px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded-md ${
              mode === 'equation-lab' || mode === 'control-command' || mode === 'forensic-audit'
                ? 'bg-blue-500/15 text-[#10B981] border border-emerald-500/30'
                : 'bg-blue-50 text-[#2563EB] border border-blue-200'
            }`}
          >
            {mode === 'case-file'
              ? 'Investigation Case File'
              : mode === 'forensic-audit'
              ? 'Forensic Audit Record'
              : mode === 'package-blueprint'
              ? 'Commercial Architecture Blueprint'
              : mode === 'territory-studio'
              ? 'Opportunity Discovery Brief'
              : mode === 'equation-lab'
              ? 'Systems Mechanics Module'
              : 'Decision Control Module'}
          </span>
          <span className="text-[11px] font-mono opacity-75">
            {cap.visualModel?.caption || 'Analytical Capability Model'}
          </span>
        </div>

        <h3
          className={`text-xl sm:text-2xl font-extrabold font-heading mb-2 ${
            mode === 'equation-lab' || mode === 'control-command' || mode === 'forensic-audit'
              ? 'text-white'
              : 'text-[#020617]'
          }`}
        >
          {cap.title}
        </h3>
        <p
          className={`text-sm font-semibold mb-2 ${
            mode === 'equation-lab' || mode === 'control-command' || mode === 'forensic-audit'
              ? 'text-blue-300'
              : 'text-[#2563EB]'
          }`}
        >
          Core Business Question: {cap.businessQuestion}
        </p>
        <p
          className={`text-sm leading-relaxed ${
            mode === 'equation-lab' || mode === 'control-command' || mode === 'forensic-audit'
              ? 'text-slate-300'
              : 'text-slate-600'
          }`}
        >
          {cap.explanation}
        </p>

        {/* Analytical Model Strip (if present) */}
        {metrics.length > 0 && (
          <div className="mt-5 pt-4 border-t border-slate-700/40">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#10B981]">
                Analytical Model Components
              </span>
              <span className="text-[10px] font-mono opacity-75">
                
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {metrics.slice(0, 3).map((m) => (
                <div
                  key={m.label}
                  className={`p-3 rounded-xl border ${
                    mode === 'equation-lab' || mode === 'control-command' || mode === 'forensic-audit'
                      ? 'bg-[#0F172A] border-slate-800'
                      : 'bg-slate-50 border-[#E2E8F0]'
                  }`}
                >
                  <div className="text-[10px] font-mono uppercase opacity-75">{m.label}</div>
                  <div className="text-base font-extrabold font-mono mt-0.5">{m.value}</div>
                  {m.delta && (
                    <div className="text-[11px] font-mono text-[#10B981] mt-0.5">{m.delta}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Mode-Specific Breakdown of Analytical Topics (Data -> Method -> Decision) */}
      {topics.length > 0 && (
        <div
          className={`grid gap-3.5 ${
            mode === 'case-file' || mode === 'forensic-audit'
              ? 'grid-cols-1 md:grid-cols-2'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          }`}
        >
          {topics.map((t, i) => (
            <div
              key={t.title}
              className="p-4 rounded-xl bg-white border border-[#E2E8F0] flex flex-col justify-between space-y-3"
            >
              <div>
                <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase text-[#2563EB] mb-1">
                  <span>0{i + 1} · Component</span>
                  {mode === 'forensic-audit' ? (
                    <FileSearch className="w-3.5 h-3.5" />
                  ) : mode === 'package-blueprint' ? (
                    <Layers className="w-3.5 h-3.5" />
                  ) : (
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  )}
                </div>
                <h4 className="text-sm font-extrabold text-[#020617] mb-1.5">{t.title}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{t.description}</p>
              </div>
              <div className="space-y-2 pt-2 border-t border-slate-100 text-[11px]">
                <div>
                  <span className="font-bold text-[#020617] flex items-center gap-1">
                    <Database className="w-3 h-3 text-[#2563EB]" />
                    Information Used:
                  </span>
                  <span className="text-slate-600">{t.businessEvidence}</span>
                </div>
                <div>
                  <span className="font-bold text-[#020617] flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#10B981]" />
                    How It Works:
                  </span>
                  <span className="text-slate-600">{t.analysisProcess}</span>
                </div>
                <div>
                  <span className="font-bold text-emerald-700 flex items-center gap-1">
                    <Target className="w-3 h-3" />
                    Decision Supported:
                  </span>
                  <span className="text-slate-700">{t.decisionsEnabled}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Practical Use Case + Human Validation Gate */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {cap.useCase && (
          <div className="lg:col-span-8 p-5 rounded-2xl bg-slate-50 border border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-slate-500 mb-1">
                Business Situation
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{cap.useCase.situation}</p>
            </div>
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-[#2563EB] mb-1">
                Analytical Action
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{cap.useCase.action}</p>
            </div>
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-emerald-700 mb-1">
                Expected Deliverable / Impact
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{cap.useCase.outcome}</p>
            </div>
          </div>
        )}
        <div className="lg:col-span-4 p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col justify-between">
          <div>
            <div className="text-[10px] font-mono font-bold uppercase text-emerald-800 flex items-center gap-1.5 mb-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Human Validation &amp; Governance</span>
            </div>
            <p className="text-xs text-emerald-950 leading-relaxed">
              Analytical findings, pricing adjustments, and recovery actions require finance, RevOps,
              or commercial leadership validation before execution.
            </p>
          </div>
          <Link
            to="/book-consultation"
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] hover:underline"
          >
            <span>Discuss {cap.title}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Formula-Grounded KPI Reference (Illustrative Only) */}
      {kpis.length > 0 && (
        <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#020617] flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>Measurement Definitions &amp; Reference Targets</span>
            </div>
            <span className="text-[10px] font-mono text-slate-500">
              
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {kpis.map((k) => (
              <div key={k.name} className="p-3.5 rounded-xl bg-slate-50 border border-[#E2E8F0]">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-bold text-[#020617]">{k.name}</span>
                  <span className="text-[11px] font-mono font-bold text-[#2563EB]">{k.target}</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">{k.definition}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Related Capabilities */}
      {related.length > 0 && onSelectCap && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-mono font-bold uppercase text-slate-500 mr-1">
            Related Capabilities:
          </span>
          {related.map((rel) => (
            <button
              key={rel.id}
              type="button"
              onClick={() => onSelectCap(rel.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-xs font-semibold text-[#0F172A] hover:text-[#2563EB] border border-[#E2E8F0] transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-3 h-3 text-[#10B981]" />
              <span>{rel.title}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

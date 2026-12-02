import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Target, Users, Database, Compass } from 'lucide-react';
import { CapabilityItem, PageContentData } from '../../types/offeringsIndustries';
import { categoryKpiFrameworks, KpiFrameworkItem } from '../../../data/offerings/kpiFrameworks';
import { submenuKpisById } from '../../../data/offerings/submenuKpis';

const ALL_SUBMENU_KPIS = Object.values(submenuKpisById).flat();

function getIllustrativeKpiValue(kpi: KpiFrameworkItem): string {
  const lower = kpi.name.toLowerCase();
  const match = ALL_SUBMENU_KPIS.find((item) => item.name.toLowerCase() === lower);
  if (match?.illustrativeValue) return match.illustrativeValue;

  const hash = [...kpi.name].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const u = kpi.unit.toLowerCase();
  if (u.includes('percent') || u.includes('%')) {
    const vals = ['72%', '78%', '84%', '88%', '91%', '94%'];
    return vals[hash % vals.length];
  }
  if (u.includes('day')) return `${12 + (hash % 18)} days`;
  if (u.includes('hour')) return `${3 + (hash % 6)} hours`;
  if (u.includes('month')) return `${6 + (hash % 7)}.5 months`;
  if (u.includes('currency') || u.includes('$')) return `$${110 + (hash % 9) * 15}K`;
  if (u.includes('score') || u.includes('100')) return `${76 + (hash % 18)} / 100`;
  if (u.includes('ratio') && u.includes('1.00')) return `0.${72 + (hash % 22)}`;
  if (u.includes('ratio') || u.includes('multiple') || u.includes('index')) {
    return `${(2.4 + (hash % 14) * 0.1).toFixed(1)}×`;
  }
  return `${74 + (hash % 19)}%`;
}

/**
 * Shared hook that preserves all 80 Level 3 deep-link anchor IDs,
 * handles pm:hash-navigate events from Navigation, and smoothly scrolls to targets.
 */
export function useCapabilityHashNavigation(data: PageContentData) {
  const location = useLocation();
  const [expandedCapId, setExpandedCapId] = useState<string>(data.capabilities[0]?.id || '');

  useEffect(() => {
    document.title = `${data.title} | ProfitMachines Offerings`;
    if (location.hash) {
      const rawHash = location.hash.replace(/^#/, '');
      const hashId = decodeURIComponent(rawHash).toLowerCase();
      const match = data.capabilities.find((c) => c.id.toLowerCase() === hashId);
      if (match) {
        setExpandedCapId(match.id);
      }

      const timer = setTimeout(() => {
        const el =
          document.getElementById(match ? match.id : rawHash) ||
          document.getElementById(hashId);
        if (el) {
          const navOffset = 115;
          const elementPosition = el.getBoundingClientRect().top + window.scrollY;
          const offsetPosition = Math.max(0, elementPosition - navOffset);
          window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
        }
      }, 150);

      return () => clearTimeout(timer);
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.pathname, location.hash, data]);

  useEffect(() => {
    const handleHashEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ path: string; hash: string }>;
      if (customEvent.detail?.hash) {
        const hashId = customEvent.detail.hash.toLowerCase();
        const match = data.capabilities.find((c) => c.id.toLowerCase() === hashId);
        if (match) {
          setExpandedCapId(match.id);
        }
      }
    };
    window.addEventListener('pm:hash-navigate', handleHashEvent);
    return () => window.removeEventListener('pm:hash-navigate', handleHashEvent);
  }, [data]);

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    const el = document.getElementById(targetId);
    if (el) {
      const navOffset = 115;
      const elementPosition = el.getBoundingClientRect().top + window.scrollY;
      const offsetPosition = Math.max(0, elementPosition - navOffset);
      window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
      window.history.pushState(null, '', `#${targetId}`);
    }
  };

  return { expandedCapId, setExpandedCapId, scrollToSection };
}

/**
 * Concise, business-value-focused detail body for a Level 3 capability,
 * safely mapped to CapabilityItem fields.
 */
export function CapabilityBusinessDetail({ cap }: { cap: CapabilityItem }) {
  const [detailTab, setDetailTab] = useState<'overview' | 'methodology' | 'kpis'>('overview');
  const deliverablesList = Array.isArray(cap.deliverables) ? cap.deliverables.slice(0, 3) : [];
  const howItWorksList = Array.isArray(cap.howItWorks) ? cap.howItWorks.slice(0, 3) : [];
  const kpiList = submenuKpisById[cap.id] || [];
  const hasKpis = kpiList.length > 0 || (Array.isArray(cap.kpis) && cap.kpis.length > 0);

  return (
    <div className="space-y-4">
      {/* Progressive Disclosure Tabs (70/20/10 Visual Intelligence Model) */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={detailTab === 'overview'}
          onClick={() => setDetailTab('overview')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
            detailTab === 'overview'
              ? 'bg-[#020617] text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Overview &amp; Outcome
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={detailTab === 'methodology'}
          onClick={() => setDetailTab('methodology')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
            detailTab === 'methodology'
              ? 'bg-[#020617] text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Explore Methodology &amp; Deliverables
        </button>
        {hasKpis && (
          <button
            type="button"
            role="tab"
            aria-selected={detailTab === 'kpis'}
            onClick={() => setDetailTab('kpis')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              detailTab === 'kpis'
                ? 'bg-[#020617] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            KPI Definitions
          </button>
        )}
      </div>

      {detailTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-rose-600 mb-1">
              Business Challenge
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{cap.businessChallenge}</p>
          </div>
          <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200/70">
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2563EB] mb-1">
              What ProfitMachines Provides
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{cap.whatProfitMachinesDoes}</p>
          </div>
          <div className="md:col-span-2 p-4 rounded-xl bg-emerald-50/40 border border-emerald-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-700 mb-1 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" />
                <span>Supported Business Outcome</span>
              </div>
              <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                {cap.businessValue}
              </p>
            </div>
            {cap.nextStepCta && (
              <Link
                to={cap.nextStepCta.link || '/book-consultation'}
                className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold"
              >
                <span>{cap.nextStepCta.label || `Explore ${cap.title}`}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      )}

      {detailTab === 'methodology' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
            <div>
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 mb-2">
                How It Works
              </div>
              <div className="space-y-1.5">
                {howItWorksList.map((step, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                    <span className="font-mono font-bold text-[#2563EB] shrink-0">{idx + 1}.</span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            </div>

            {deliverablesList.length > 0 && (
              <div className="pt-2 border-t border-slate-100">
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Key Deliverables
                </div>
                <div className="space-y-1">
                  {deliverablesList.map((del, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                      <span>{del}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
            <div>
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2563EB] mb-1.5">
                Practical Use Case
              </div>
              {cap.illustrativeUseCase ? (
                <p className="text-xs text-slate-700 leading-relaxed">
                  <strong className="text-slate-900">{cap.illustrativeUseCase.targetUser}:</strong>{' '}
                  {cap.illustrativeUseCase.actionTaken}
                </p>
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed">{cap.businessValue}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Capability KPIs (shown on KPI tab) */}
      {detailTab === 'kpis' && hasKpis && (() => {
        return (
          <div className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#0F172A]">
                Key Performance KPIs
              </div>
              <span className="text-[11px] italic text-slate-500">
                
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {kpiList.length > 0
                ? kpiList.map((kpi, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-white border border-[#E2E8F0] shadow-2xs flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Target Benchmark
                        </div>
                        <div className="text-sm font-bold text-[#020617]">{kpi.name}</div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="text-2xl font-extrabold text-[#2563EB] tracking-tight">
                          {kpi.illustrativeValue}
                        </div>
                        {cap.kpis[idx]?.purpose && (
                          <p className="text-xs text-slate-600 leading-snug">
                            {cap.kpis[idx].purpose}
                          </p>
                        )}
                      </div>
                    </div>
                  ))
                : cap.kpis.slice(0, 3).map((kpi, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-white border border-[#E2E8F0] shadow-2xs flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-1">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Target Benchmark
                        </div>
                        <div className="text-sm font-bold text-[#020617]">{kpi.name}</div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="text-2xl font-extrabold text-[#2563EB] tracking-tight">
                          {74 + idx * 7}%
                        </div>
                        <p className="text-xs text-slate-600 leading-snug">{kpi.purpose}</p>
                      </div>
                    </div>
                  ))}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

/**
 * Target Users & Formula-Driven KPI Measurement Framework tailored to each category page's theme and layout style.
 */
export function CategoryUsersAndKpis({
  data,
  theme = 'light',
  layoutStyle = 'grouped-cards'
}: {
  data: PageContentData;
  theme?: 'light' | 'dark';
  layoutStyle?: 'grouped-cards' | 'formula-panels' | 'matrix-grid' | 'executive-rows';
}) {
  const isDark = theme === 'dark';
  const kpis: KpiFrameworkItem[] = categoryKpiFrameworks[data.slug] || [];
  const classifications = ['All', ...Array.from(new Set(kpis.map((k) => k.classification)))];
  const [selectedClass, setSelectedClass] = useState<string>('All');
  const [activeKpiIdx, setActiveKpiIdx] = useState<number>(0);

  const filteredKpis = selectedClass === 'All' ? kpis : kpis.filter((k) => k.classification === selectedClass);

  const badgeColors = (cls: string) => {
    if (isDark) {
      return 'bg-blue-950/70 text-blue-300 border-blue-800/70';
    }
    switch (cls) {
      case 'Financial & Retention':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Operational':
      case 'Productivity':
        return 'bg-slate-100 text-slate-800 border-slate-300';
      case 'Risk & Governance':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      default:
        return 'bg-blue-50 text-[#2563EB] border-blue-200';
    }
  };

  return (
    <div className="space-y-10">
      {/* Target Decision-Makers */}
      <div className={`p-6 rounded-2xl border ${isDark ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200 shadow-2xs'}`}>
        <div className={`flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider mb-4 ${isDark ? 'text-blue-400' : 'text-[#2563EB]'}`}>
          <Users className="w-4 h-4" />
          <span>Target Users & Decision-Makers</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <div className={`text-[11px] font-mono font-bold uppercase mb-1 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
              Primary Decision-Makers
            </div>
            <p className={`text-sm font-semibold leading-snug ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {data.targetAudience.primary}
            </p>
          </div>
          <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <div className={`text-[11px] font-mono font-bold uppercase mb-1 ${isDark ? 'text-blue-400' : 'text-[#2563EB]'}`}>
              Operational Leaders
            </div>
            <p className={`text-sm font-semibold leading-snug ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {data.targetAudience.secondary}
            </p>
          </div>
          <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <div className={`text-[11px] font-mono font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Executive Sponsors
            </div>
            <p className={`text-sm font-semibold leading-snug ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {data.targetAudience.executives}
            </p>
          </div>
        </div>
      </div>

      {/* KPI Measurement Framework */}
      {kpis.length > 0 && (
        <div className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <div className={`text-xs font-mono font-bold uppercase tracking-widest mb-1 ${isDark ? 'text-emerald-400' : 'text-[#2563EB]'}`}>
                KPI Measurement Framework
              </div>
              <h2 className={`text-2xl sm:text-3xl font-extrabold font-heading ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Core KPIs Governed in {data.title}
              </h2>
              <p className={`text-sm mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                Business Performance Indicators
              </p>
            </div>

            {/* Classification Filter Tabs */}
            <div className="flex flex-wrap gap-1.5">
              {classifications.map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => {
                    setSelectedClass(cls);
                    setActiveKpiIdx(0);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    selectedClass === cls
                      ? 'bg-[#2563EB] border-[#2563EB] text-white'
                      : isDark
                      ? 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-blue-400'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>
          </div>

          {/* Layout Variant 1: Split Analytical Master-Detail (formula-panels) */}
          {layoutStyle === 'formula-panels' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 space-y-2">
                {filteredKpis.map((kpi, idx) => {
                  const isSel = idx === activeKpiIdx;
                  return (
                    <button
                      key={kpi.name}
                      type="button"
                      onClick={() => setActiveKpiIdx(idx)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        isSel
                          ? 'bg-[#2563EB] border-[#2563EB] text-white shadow-md'
                          : isDark
                          ? 'bg-[#0F172A] border-slate-800 text-slate-200 hover:border-slate-600'
                          : 'bg-white border-slate-200 text-slate-900 hover:border-blue-400'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className={`text-[10px] font-mono uppercase tracking-wider ${isSel ? 'text-blue-200' : isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          {kpi.classification} · {kpi.unit}
                        </div>
                        <div className="text-sm font-bold truncate">{kpi.name}</div>
                      </div>
                      <ArrowRight className={`w-4 h-4 shrink-0 ${isSel ? 'text-white' : 'text-slate-400'}`} />
                    </button>
                  );
                })}
              </div>

              {filteredKpis[activeKpiIdx] && (() => {
                const k = filteredKpis[activeKpiIdx];
                return (
                  <div className={`lg:col-span-7 p-6 sm:p-8 rounded-2xl border space-y-5 ${isDark ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`text-[11px] font-mono font-bold uppercase px-2.5 py-0.5 rounded border ${badgeColors(k.classification)}`}>
                        {k.classification}
                      </span>
                      <span className={`text-xs font-mono font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                        Unit: {k.unit}
                      </span>
                    </div>
                    <div>
                      <h3 className={`text-2xl font-extrabold font-heading mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {k.name}
                      </h3>
                      <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                        {k.definition}
                      </p>
                    </div>
                    <div className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      <div>
                        <div className={`text-[10px] font-bold uppercase tracking-wider mb-0.5 ${isDark ? 'text-blue-400' : 'text-[#2563EB]'}`}>
                          Target KPI Value
                        </div>
                        <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          
                        </div>
                      </div>
                      <div className={`text-2xl sm:text-3xl font-extrabold tracking-tight shrink-0 ${isDark ? 'text-emerald-400' : 'text-[#2563EB]'}`}>
                        {getIllustrativeKpiValue(k)}
                      </div>
                    </div>
                    <div className="space-y-3 text-xs leading-relaxed">
                      <div className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                        <strong className={isDark ? 'text-white' : 'text-slate-900'}>Context: </strong>
                        {k.context}
                      </div>
                      <div className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                        <strong className={isDark ? 'text-white' : 'text-slate-900'}>Data Requirements: </strong>
                        {k.dataRequirements}
                      </div>
                      <div className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                        <strong className={isDark ? 'text-white' : 'text-slate-900'}>Decision Relevance: </strong>
                        {k.decisionRelevance}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : layoutStyle === 'executive-rows' ? (
            /* Layout Variant 2: Full-Width Analytical Rows */
            <div className="space-y-4">
              {filteredKpis.map((k) => (
                <div
                  key={k.name}
                  className={`p-5 sm:p-6 rounded-2xl border grid grid-cols-1 lg:grid-cols-12 gap-5 items-start ${
                    isDark ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200 shadow-2xs'
                  }`}
                >
                  <div className="lg:col-span-4 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${badgeColors(k.classification)}`}>
                        {k.classification}
                      </span>
                      <span className={`text-[11px] font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {k.unit}
                      </span>
                    </div>
                    <h3 className={`text-lg font-extrabold font-heading ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {k.name}
                    </h3>
                    <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      {k.definition}
                    </p>
                  </div>

                  <div className="lg:col-span-4">
                    <div className={`p-3.5 rounded-xl border h-full flex flex-col justify-between ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      <div>
                        <div className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${isDark ? 'text-blue-400' : 'text-[#2563EB]'}`}>
                          Target KPI Value
                        </div>
                        <div className={`text-2xl font-extrabold tracking-tight ${isDark ? 'text-emerald-400' : 'text-[#2563EB]'}`}>
                          {getIllustrativeKpiValue(k)}
                        </div>
                      </div>
                      <div className={`text-[11px] mt-2.5 pt-2 border-t ${isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-600'}`}>
                        <strong className={isDark ? 'text-slate-200' : 'text-slate-800'}>Data:</strong> {k.dataRequirements}
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-4 space-y-2 text-xs leading-relaxed">
                    <div className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                      <strong className={isDark ? 'text-white' : 'text-slate-900'}>Context: </strong>
                      {k.context}
                    </div>
                    <div className={isDark ? 'text-emerald-300' : 'text-emerald-800'}>
                      <strong>Decision Relevance: </strong>
                      {k.decisionRelevance}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Layout Variant 3 & 4: 2-Column Analytical Formula Cards (grouped-cards / matrix-grid) */
            <div className={`grid grid-cols-1 ${layoutStyle === 'matrix-grid' ? 'lg:grid-cols-2' : 'md:grid-cols-2'} gap-5`}>
              {filteredKpis.map((k) => (
                <div
                  key={k.name}
                  className={`p-5 sm:p-6 rounded-2xl border flex flex-col justify-between space-y-4 ${
                    isDark ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200 shadow-2xs'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded border ${badgeColors(k.classification)}`}>
                        {k.classification}
                      </span>
                      <span className={`text-[11px] font-mono font-semibold ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                        Unit: {k.unit}
                      </span>
                    </div>

                    <div>
                      <h3 className={`text-lg font-extrabold font-heading mb-1.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {k.name}
                      </h3>
                      <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                        {k.definition}
                      </p>
                    </div>

                    <div className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      <div>
                        <div className={`text-[10px] font-bold uppercase tracking-wider mb-0.5 ${isDark ? 'text-blue-400' : 'text-[#2563EB]'}`}>
                          Target KPI Value
                        </div>
                        <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          
                        </div>
                      </div>
                      <div className={`text-2xl font-extrabold tracking-tight shrink-0 ${isDark ? 'text-emerald-400' : 'text-[#2563EB]'}`}>
                        {getIllustrativeKpiValue(k)}
                      </div>
                    </div>
                  </div>

                  <div className={`pt-3 border-t space-y-2 text-xs leading-relaxed ${isDark ? 'border-slate-800 text-slate-300' : 'border-slate-100 text-slate-600'}`}>
                    <div>
                      <strong className={isDark ? 'text-white' : 'text-slate-900'}>Context: </strong>
                      {k.context}
                    </div>
                    <div className="flex items-start gap-1.5">
                      <Database className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                      <span>
                        <strong className={isDark ? 'text-white' : 'text-slate-900'}>Data: </strong>
                        {k.dataRequirements}
                      </span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                      <span>
                        <strong className={isDark ? 'text-white' : 'text-slate-900'}>Decision: </strong>
                        {k.decisionRelevance}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

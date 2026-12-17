import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  ChevronRight,
  Lightbulb,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';
import { formatCurrencyValue } from '../lib/currency';
import { evaluateDomainIntelligence, SharedDomainFilters } from '../lib/domainFilterEngine';
import { computeExecutiveOverviewState } from '../lib/executiveAnalyticsEngine';
import { detectStatisticalAnomalies } from '../lib/anomalyDetectionEngine';
import { ReportingPeriodFilterState, resolveReportingWindow } from '../lib/reportingPeriod';

interface AiIntelligencePanelProps {
  activeTab: string;
  activeLabel: string;
  workspace: any;
  velocityHistory: any[];
  dateFilter: ReportingPeriodFilterState;
  domainFilters: SharedDomainFilters;
  currency: string;
  isOpen: boolean;
  onToggle: () => void;
  onNavigate: (tab: string) => void;
}

type InsightItem = {
  tone: 'opportunity' | 'risk' | 'info';
  title: string;
  detail: string;
};

function resolveDomainKey(activeTab: string): 'crm' | 'marketing' | 'ads' | 'customer-intel' | 'revenue-profit' | 'ai-insights' | 'overview' {
  if (activeTab.startsWith('crm/')) return 'crm';
  if (activeTab.startsWith('marketing/')) return 'marketing';
  if (activeTab.startsWith('ads/')) return 'ads';
  if (activeTab.startsWith('customer-intel/')) return 'customer-intel';
  if (activeTab.startsWith('revenue-profit/')) return 'revenue-profit';
  if (activeTab.startsWith('ai-insights/')) return 'ai-insights';
  return 'overview';
}

export function AiIntelligencePanel({
  activeTab,
  activeLabel,
  workspace,
  velocityHistory,
  dateFilter,
  domainFilters,
  currency,
  isOpen,
  onToggle,
  onNavigate,
}: AiIntelligencePanelProps) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [qaHistory, setQaHistory] = useState<Array<{ q: string; a: string; source: string }>>([]);

  const isDemoMode = Boolean(workspace?.isDemoMode);
  const domainKey = resolveDomainKey(activeTab);

  const contextSummary = useMemo(() => {
    const manualHistory = Array.isArray(workspace?.manualHistory) ? workspace.manualHistory : [];
    const standardEntities = Array.isArray(workspace?.standardEntities) ? workspace.standardEntities : [];
    const resolvedWindow = resolveReportingWindow(dateFilter);

    const exec = computeExecutiveOverviewState({
      manualHistory,
      velocityHistory,
      standardEntities,
      resolvedWindow,
      currency,
    });

    const evalDomain: 'customer' | 'revenue' | 'crm' | 'marketing' | 'ads' | 'insights' =
      domainKey === 'customer-intel'
        ? 'customer'
        : domainKey === 'revenue-profit'
          ? 'revenue'
          : domainKey === 'ai-insights' || domainKey === 'overview'
            ? 'insights'
            : domainKey;
    const domainEval = evaluateDomainIntelligence({
      manualHistory,
      velocityHistory,
      standardEntities,
      filters: domainFilters,
      domain: evalDomain,
    });

    const insights: InsightItem[] = [];
    const recommendations: string[] = [];

    if (!exec.hasAnyData && standardEntities.length === 0) {
      insights.push({
        tone: 'info',
        title: 'Insufficient Connected Data',
        detail: 'Connect Google Sheets, GA4, CRM, or enter monthly financials to unlock grounded AI diagnostics.',
      });
      recommendations.push('Connect a CRM or Google Sheets source in Integration Centre.');
      return {
        headline: 'Awaiting verified business records for this reporting window.',
        windowLabel: resolvedWindow.label,
        insights,
        recommendations,
        metricsSnapshot: null as Record<string, string> | null,
      };
    }

    const rev = exec.current.totalRevenue;
    const gm = exec.current.grossMargin;
    const winRate = domainEval.crm.winRate;
    const churn = exec.current.monthlyChurn;
    const cac = exec.cohort.cac;
    const ltv = exec.cohort.ltv;
    const ltvCacRatio = cac && ltv && cac > 0 ? ltv / cac : null;

    if (domainKey === 'crm') {
      const pipe = domainEval.crm.openPipelineValue ?? 0;
      const openOpps = domainEval.crm.openOpportunities ?? 0;
      const leads = domainEval.crm.totalLeads ?? 0;
      const qual = domainEval.crm.qualifiedLeads ?? 0;
      const qualRate = leads > 0 ? (qual / leads) * 100 : null;
      insights.push({
        tone: winRate !== null && winRate >= 20 ? 'opportunity' : 'risk',
        title: winRate !== null ? `Win Rate at ${winRate.toFixed(1)}%` : 'Win Rate Data Not Available',
        detail:
          pipe > 0
            ? `Open pipeline is ${formatCurrencyValue(pipe, currency)} across ${openOpps} active deals.`
            : 'No open pipeline records found in the active window.',
      });
      if (qualRate !== null) {
        insights.push({
          tone: qualRate >= 35 ? 'opportunity' : 'risk',
          title: `Lead Qualification: ${qualRate.toFixed(1)}%`,
          detail: `${qual.toLocaleString()} qualified out of ${leads.toLocaleString()} leads.`,
        });
      }
      recommendations.push(
        qualRate !== null && qualRate < 40
          ? 'Focus SDR qualification on highest-converting lead sources in Lead Analytics.'
          : 'Prioritize late-stage pipeline acceleration in Pipeline & Deal Intelligence.'
      );
      return {
        headline: `CRM Intelligence evaluated ${leads.toLocaleString()} leads and ${openOpps} open opportunities.`,
        windowLabel: resolvedWindow.label,
        insights,
        recommendations,
        metricsSnapshot: {
          Pipeline: formatCurrencyValue(pipe, currency),
          'Win Rate': winRate !== null ? `${winRate.toFixed(1)}%` : 'N/A',
        },
      };
    }

    if (domainKey === 'marketing' || domainKey === 'ads') {
      const visitors = domainEval.analytics.trafficTrendsSeries.reduce((s, r) => s + Number(r.visitors || 0), 0);
      const webLeads = domainEval.crm.totalLeads ?? 0;
      const spend = domainEval.analytics.current.marketingSpend ?? 0;
      const roas = spend > 0 && rev !== null ? rev / spend : null;
      insights.push({
        tone: visitors > 0 || spend > 0 ? 'opportunity' : 'info',
        title:
          domainKey === 'ads'
            ? `Marketing / Ad Spend: ${formatCurrencyValue(spend, currency)}`
            : `Traffic: ${visitors.toLocaleString()} Visitors`,
        detail:
          domainKey === 'ads'
            ? roas !== null
              ? `Observed revenue-to-spend ratio is ${roas.toFixed(2)}x in the active window.`
              : 'Attributed campaign revenue is required to compute ROAS.'
            : `${webLeads.toLocaleString()} leads generated in the selected period.`,
      });
      recommendations.push(
        domainKey === 'ads'
          ? 'Reallocate budget toward top-ROAS channels in Attribution & Return.'
          : 'Inspect daily traffic spikes and top landing pages in Visitor Behaviour.'
      );
      return {
        headline: `Acquisition analysis across ${resolvedWindow.label}.`,
        windowLabel: resolvedWindow.label,
        insights,
        recommendations,
        metricsSnapshot: {
          Visitors: visitors.toLocaleString(),
          Spend: formatCurrencyValue(spend, currency),
        },
      };
    }

    if (domainKey === 'customer-intel') {
      insights.push({
        tone: churn !== null && churn <= 3 ? 'opportunity' : 'risk',
        title: churn !== null ? `Monthly Churn: ${churn.toFixed(1)}%` : 'Churn Data Not Available',
        detail:
          ltvCacRatio !== null
            ? `LTV:CAC ratio is ${ltvCacRatio.toFixed(1)}x (LTV ${formatCurrencyValue(ltv || 0, currency)} vs CAC ${formatCurrencyValue(cac || 0, currency)}).`
            : 'CAC and LTV inputs needed for unit-economics ratio.',
      });
      recommendations.push('Review cohort retention curves and expansion pockets to protect net revenue retention.');
      return {
        headline: `Customer unit economics and retention health for ${resolvedWindow.label}.`,
        windowLabel: resolvedWindow.label,
        insights,
        recommendations,
        metricsSnapshot: {
          'Monthly Churn': churn !== null ? `${churn.toFixed(1)}%` : 'N/A',
          'LTV:CAC': ltvCacRatio !== null ? `${ltvCacRatio.toFixed(1)}x` : 'N/A',
        },
      };
    }

    // Executive Overview, Revenue & Profitability, AI Insights, and Tools/Reports
    if (rev !== null) {
      insights.push({
        tone: exec.deltas.totalRevenue !== null && exec.deltas.totalRevenue >= 0 ? 'opportunity' : 'risk',
        title: `Revenue: ${formatCurrencyValue(rev, currency)}`,
        detail:
          exec.deltas.totalRevenue !== null
            ? `${exec.deltas.totalRevenue >= 0 ? '+' : ''}${exec.deltas.totalRevenue.toFixed(1)}% vs previous period.`
            : 'Single-period baseline recorded.',
      });
    }
    if (gm !== null) {
      insights.push({
        tone: gm >= 55 ? 'opportunity' : 'risk',
        title: `Gross Margin: ${gm.toFixed(1)}%`,
        detail: gm >= 55 ? 'Healthy unit margin supporting scalable GTM spend.' : 'Margin below 55% — review COGS and discounting.',
      });
    }
    if (ltvCacRatio !== null) {
      insights.push({
        tone: ltvCacRatio >= 3 ? 'opportunity' : 'risk',
        title: `LTV:CAC ${ltvCacRatio.toFixed(1)}x`,
        detail: ltvCacRatio >= 3 ? 'Above 3.0x enterprise benchmark.' : 'Below 3.0x benchmark — tighten CAC payback.',
      });
    }
    recommendations.push(
      'Inspect Revenue & Profitability Waterfall and Target Bullet Chart for margin and quota gaps.'
    );
    const anomalies = detectStatisticalAnomalies({
      manualHistory,
      trafficTrendSeries: exec.trafficTrendsSeries,
    });
    for (const anom of anomalies.slice(0, 2)) {
      insights.push({
        tone: anom.severity === 'high' ? 'risk' : 'info',
        title: `Statistical Signal: ${anom.metricName} (${anom.percentageDiff >= 0 ? '+' : ''}${anom.percentageDiff}%)`,
        detail: `${anom.comparisonPeriod} · ${anom.detectionMethod} (z=${anom.zScore}, ${anom.confidence} confidence). ${anom.suggestedInvestigation}`,
      });
    }
    return {
      headline: `Executive intelligence grounded in ${manualHistory.length} reporting period(s) and ${standardEntities.length} canonical records.`,
      windowLabel: resolvedWindow.label,
      insights,
      recommendations,
      metricsSnapshot: {
        Revenue: rev !== null ? formatCurrencyValue(rev, currency) : 'N/A',
        'Gross Margin': gm !== null ? `${gm.toFixed(1)}%` : 'N/A',
      },
    };
  }, [workspace, velocityHistory, dateFilter, domainFilters, currency, domainKey]);

  async function handleAsk(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;

    if (isDemoMode) {
      const m = workspace?.manualInput?.metrics || {};
      const rev = formatCurrencyValue(Number(m.totalRevenue || 0), currency);
      const gm = m.grossMargin ?? 'N/A';
      const winRate = m.winRate ?? 'N/A';
      const answer = `[DEMO DATA — ILLUSTRATIVE ONLY] For ${activeLabel} (${contextSummary.windowLabel}): Recognized revenue is ${rev}, Gross Margin is ${gm}%, and Win Rate is ${winRate}%. ${contextSummary.recommendations[0] || ''}`;
      setQaHistory((prev) => [{ q: trimmed, a: answer, source: 'Vihana Demo Dataset' }, ...prev]);
      setQuestion('');
      return;
    }

    setLoading(true);
    try {
      const res = await customerFetch('/api/customer?route=advisor', {
        method: 'POST',
        body: JSON.stringify({ question: `[Context: ${activeLabel}] ${trimmed}` }),
      });
      const json = await res.json();
      setQaHistory((prev) => [
        {
          q: trimmed,
          a: res.ok ? json.answer || 'No response returned.' : json.error || 'Advisor request failed.',
          source: 'Live Common Engine',
        },
        ...prev,
      ]);
      setQuestion('');
    } catch (err: any) {
      setQaHistory((prev) => [
        { q: trimmed, a: err?.message || 'Network error calling AI Advisor.', source: 'Error' },
        ...prev,
      ]);
    } finally {
      setLoading(false);
    }
  }

  if (!isOpen) {
    return null;
  }

  return (
    <aside
      aria-label="Contextual AI Intelligence Panel"
      className="fixed inset-y-0 right-0 z-40 flex w-80 flex-col border-l border-[#E2E8F0] bg-white shadow-xl xl:static xl:z-auto xl:w-[340px] xl:shrink-0 xl:shadow-none"
    >
      <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#020617] px-4 py-3.5 text-white">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2563EB] text-white">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <div>
            <div className="text-xs font-bold tracking-wide">AI Intelligence</div>
            <div className="truncate text-[10px] text-slate-300">{activeLabel}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggle}
          className="rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white"
          aria-label="Collapse AI Intelligence Panel"
          title="Collapse AI Panel"
        >
          <X className="h-4 w-4 xl:hidden" />
          <ChevronRight className="hidden h-4 w-4 xl:block" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {/* Provenance Badge */}
        <div
          className={`flex items-center justify-between rounded-lg border px-3 py-2 text-[11px] font-semibold ${
            isDemoMode
              ? 'border-amber-300 bg-amber-50 text-amber-900'
              : 'border-emerald-200 bg-[#ECFDF5] text-[#047857]'
          }`}
        >
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            {isDemoMode ? 'DEMO DATA — ILLUSTRATIVE ONLY' : 'LIVE VERIFIED DATA'}
          </span>
          <span className="text-[10px] opacity-80">{contextSummary.windowLabel}</span>
        </div>

        {/* Contextual Summary */}
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
          <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
            <Bot className="h-3.5 w-3.5" /> Contextual Summary
          </div>
          <p className="text-xs leading-relaxed text-[#0F172A]">{contextSummary.headline}</p>
          {contextSummary.metricsSnapshot && (
            <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-[#E2E8F0] pt-2.5">
              {Object.entries(contextSummary.metricsSnapshot).map(([k, v]) => (
                <div key={k} className="rounded-lg bg-white px-2.5 py-1.5 border border-[#E2E8F0]">
                  <div className="text-[10px] text-[#64748B]">{k}</div>
                  <div className="text-xs font-bold text-[#0F172A]">{v}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Risks & Opportunities */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            Signals &amp; Diagnostics
          </div>
          {contextSummary.insights.map((item, idx) => (
            <div
              key={idx}
              className={`rounded-xl border p-3 text-xs ${
                item.tone === 'opportunity'
                  ? 'border-emerald-200 bg-[#ECFDF5]/60'
                  : item.tone === 'risk'
                  ? 'border-amber-200 bg-amber-50/70'
                  : 'border-[#E2E8F0] bg-white'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold text-[#0F172A]">
                {item.tone === 'opportunity' ? (
                  <TrendingUp className="h-3.5 w-3.5 text-[#10B981]" />
                ) : item.tone === 'risk' ? (
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-[#2563EB]" />
                )}
                <span>{item.title}</span>
              </div>
              <p className="mt-1 leading-relaxed text-[#475569]">{item.detail}</p>
            </div>
          ))}
        </div>

        {/* Recommendations */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            Recommended Actions
          </div>
          {contextSummary.recommendations.map((rec, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2 rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs text-[#0F172A]"
            >
              <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
              <span className="leading-relaxed">{rec}</span>
            </div>
          ))}
          <button
            type="button"
            onClick={() => onNavigate('advisor')}
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-semibold text-[#2563EB] hover:border-[#2563EB] hover:bg-[#EFF6FF]"
          >
            Open Full AI Business Advisor →
          </button>
        </div>

        {/* Q&A History */}
        {qaHistory.length > 0 && (
          <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              Recent Answers
            </div>
            {qaHistory.map((item, idx) => (
              <div key={idx} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs space-y-1">
                <div className="font-semibold text-[#2563EB]">Q: {item.q}</div>
                <p className="leading-relaxed text-[#0F172A]">{item.a}</p>
                <div className="text-[10px] text-[#64748B]">Source: {item.source}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Question Input */}
      <form onSubmit={handleAsk} className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-3">
        <div className="flex gap-1.5">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={`Ask AI about ${activeLabel}...`}
            className="min-w-0 flex-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#2563EB] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="inline-flex items-center justify-center rounded-lg bg-[#2563EB] px-2.5 py-1.5 text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            aria-label="Send question"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>
    </aside>
  );
}

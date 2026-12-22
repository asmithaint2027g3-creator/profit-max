import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Info,
  Loader2,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';
import { ResolvedDateWindow } from '../lib/reportingPeriod';
import { SectionCard, StatCard, StatusBadge } from './ui/EnterpriseUI';

export interface DemandDiscoveryPanelProps {
  resolvedWindow: ResolvedDateWindow;
  currency: string;
  isDemoMode?: boolean;
  onNavigate?: (route: string) => void;
  fetchFn?: typeof customerFetch;
}

interface ScoringWeightsInput {
  firmographic: number;
  technographic: number;
  business_pain: number;
  commercial_economics: number;
}

const DEFAULT_SCORING_WEIGHTS: ScoringWeightsInput = {
  firmographic: 35,
  technographic: 15,
  business_pain: 20,
  commercial_economics: 30,
};

const WEIGHT_DIMENSION_META: Array<{
  key: keyof ScoringWeightsInput;
  label: string;
  description: string;
}> = [
  {
    key: 'firmographic',
    label: 'Firmographic',
    description: 'Industry, company size, revenue and geography.',
  },
  {
    key: 'technographic',
    label: 'Technographic',
    description: 'Technologies and software used by the company.',
  },
  {
    key: 'business_pain',
    label: 'Business Pain',
    description: 'Business challenges that our solution can address.',
  },
  {
    key: 'commercial_economics',
    label: 'Commercial Economics',
    description: 'Budget, deal value, ROI and commercial suitability.',
  },
];

export function DemandDiscoveryPanel({
  resolvedWindow,
  currency,
  isDemoMode = false,
  onNavigate,
  fetchFn = customerFetch,
}: DemandDiscoveryPanelProps) {
  const [inactivityThresholdDays, setInactivityThresholdDays] = useState<number>(90);
  const [showAdvancedWeights, setShowAdvancedWeights] = useState<boolean>(false);
  const [weights, setWeights] = useState<ScoringWeightsInput>({ ...DEFAULT_SCORING_WEIGHTS });

  const totalWeight =
    weights.firmographic +
    weights.technographic +
    weights.business_pain +
    weights.commercial_economics;
  const weightsValid =
    Object.values(weights).every((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0) &&
    Math.abs(totalWeight - 100) <= 1e-4;

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any | null>(null);

  async function handleRunAnalysis() {
    if (!Number.isInteger(inactivityThresholdDays) || inactivityThresholdDays < 1) {
      setError('Inactivity threshold must be a positive whole number of days (at least 1).');
      return;
    }
    if (!weightsValid) {
      setError(`ICP weights must total 100% (currently ${totalWeight}%). Please adjust or reset to defaults.`);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const reportingPeriod =
        resolvedWindow.preset === 'all_time'
          ? {
              preset: 'all_time',
              label: resolvedWindow.label || 'All Time',
              startDate: null,
              endDate: null,
            }
          : {
              preset: resolvedWindow.preset,
              label: resolvedWindow.label,
              startDate: resolvedWindow.startDate,
              endDate: resolvedWindow.endDate,
            };

      const res = await fetchFn('/api/customer?route=demand-discovery-analyze', {
        method: 'POST',
        body: JSON.stringify({
          reportingPeriod,
          currency,
          inactivityThresholdDays,
          scoringWeights: weights,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json?.error || `Demand Discovery analysis failed (HTTP ${res.status}).`);
        return;
      }
      setResult(json);
    } catch (err: any) {
      setError(err?.message || 'Network error while running Demand Discovery analysis.');
    } finally {
      setLoading(false);
    }
  }

  const classificationTone = (cls?: string) => {
    if (cls === 'VERIFIED_ACTUALS') return 'emerald' as const;
    if (cls === 'DEMO_DATA') return 'amber' as const;
    if (cls === 'PARTIAL_DATA') return 'blue' as const;
    return 'rose' as const;
  };

  const tierTone = (tier?: string) => {
    if (tier === 'HIGH') return 'emerald' as const;
    if (tier === 'MEDIUM') return 'blue' as const;
    if (tier === 'LOW') return 'amber' as const;
    return 'neutral' as const;
  };

  const prioritizedAccounts: any[] = Array.isArray(result?.prioritizedAccounts) ? result.prioritizedAccounts : [];
  const dormantAccounts: any[] = Array.isArray(result?.dormantAccounts) ? result.dormantAccounts : [];
  const closedLostCandidates: any[] = Array.isArray(result?.closedLostRevivalCandidates)
    ? result.closedLostRevivalCandidates
    : [];
  const dataGaps: any[] = Array.isArray(result?.dataGaps) ? result.dataGaps : [];
  const insights: any[] = Array.isArray(result?.insights) ? result.insights : [];

  const isDeterministicFallback =
    insights.length > 0 &&
    insights.every(
      (i) =>
        typeof i?.finding === 'string' &&
        (i.finding.startsWith('Verified ICP baseline') ||
          i.finding.startsWith('Detected ') ||
          i.finding.startsWith('Identified '))
    );

  return (
    <div className="space-y-4">
      <SectionCard
        title="Demand Discovery & ICP Precision Agent"
        subtitle="Tenant-isolated 4-layer ICP analysis, provisional account prioritization, dormant active pipeline detection, and closed-lost revival evaluation."
        badge={
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge tone="blue">Read-Only Analysis</StatusBadge>
            {(isDemoMode || result?.dataClassification === 'DEMO_DATA') && (
              <StatusBadge tone="amber">DEMO DATA — ILLUSTRATIVE ONLY</StatusBadge>
            )}
            {result?.dataClassification && (
              <StatusBadge tone={classificationTone(result.dataClassification)}>
                {result.dataClassification}
              </StatusBadge>
            )}
          </div>
        }
        actions={
          <button
            type="button"
            onClick={handleRunAnalysis}
            disabled={loading || !weightsValid}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            {loading ? 'Analyzing Tenant Data...' : result ? 'Re-run Analysis' : 'Run Demand Discovery'}
          </button>
        }
      >
        {/* A. ICP Configuration (Required vs Optional) */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wide text-[#0F172A]">
                Reporting Period & Currency
              </span>
              <StatusBadge tone="blue">Required</StatusBadge>
            </div>
            <p className="mt-1.5 text-xs font-semibold text-[#0F172A]">{resolvedWindow.label}</p>
            <p className="text-[11px] text-[#64748B]">
              Currency: {currency} · Server retrieves your authorized CRM & entity records automatically.
            </p>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="flex items-center justify-between">
              <label htmlFor="dd-inactivity-days" className="text-[11px] font-bold uppercase tracking-wide text-[#0F172A]">
                Dormant Threshold (Days)
              </label>
              <StatusBadge tone="neutral">Optional</StatusBadge>
            </div>
            <input
              id="dd-inactivity-days"
              type="number"
              min={1}
              step={1}
              value={inactivityThresholdDays}
              onChange={(e) => setInactivityThresholdDays(Math.max(1, Number(e.target.value) || 90))}
              className="mt-1.5 w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A]"
            />
            <p className="mt-1 text-[11px] text-[#64748B]">Default: 90 days of inactivity for open deals.</p>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wide text-[#0F172A]">
                4-Layer ICP Weights
              </span>
              <StatusBadge tone={weightsValid ? 'amber' : 'rose'}>
                {weightsValid ? `Total: ${totalWeight}% · Provisional` : `Total: ${totalWeight}% (Must be 100%)`}
              </StatusBadge>
            </div>
            <p className="mt-1.5 text-[11px] text-[#64748B]">
              Firmographic ({weights.firmographic}%), Technographic ({weights.technographic}%), Business Pain (
              {weights.business_pain}%), Commercial ({weights.commercial_economics}%).
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowAdvancedWeights((v) => !v)}
                className="text-[11px] font-semibold text-[#2563EB] hover:underline"
              >
                {showAdvancedWeights ? 'Hide Advanced ICP Weights' : 'Advanced ICP Weights'}
              </button>
              <button
                type="button"
                onClick={() => setWeights({ ...DEFAULT_SCORING_WEIGHTS })}
                className="text-[11px] font-semibold text-[#475569] hover:text-[#0F172A] hover:underline"
              >
                Reset to Default
              </button>
            </div>
          </div>
        </div>

        <p className="mt-3 text-[11px] text-[#64748B]">
          ICP weights define how important each characteristic is when identifying your ideal customers. You can use the
          recommended defaults or customise them based on your business priorities.
        </p>

        {!weightsValid && (
          <div className="mt-2 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              ICP weights must total 100% (currently {totalWeight}%). Adjust the percentages or click Reset to Default.
            </span>
          </div>
        )}

        {showAdvancedWeights && (
          <div className="mt-3 space-y-3 rounded-lg border border-amber-200 bg-amber-50/50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0F172A]">
                Advanced ICP Weights (Provisional — Pending Business Approval)
              </span>
              <span className={`text-xs font-bold ${weightsValid ? 'text-[#047857]' : 'text-rose-700'}`}>
                Total: {totalWeight}%
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {WEIGHT_DIMENSION_META.map(({ key, label, description }) => (
                <label key={key} className="block rounded-md border border-[#E2E8F0] bg-white p-2.5">
                  <span className="block text-[11px] font-bold text-[#0F172A]">{label} (%)</span>
                  <span className="mt-0.5 block text-[10px] text-[#64748B]">{description}</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={weights[key]}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const parsed = raw === '' ? 0 : Number(raw);
                      setWeights((prev) => ({
                        ...prev,
                        [key]: Number.isFinite(parsed) ? Math.max(0, Math.min(100, parsed)) : 0,
                      }));
                    }}
                    className="mt-1.5 w-full rounded border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-1 text-xs font-semibold text-[#0F172A]"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!result && !loading && !error && (
          <div className="mt-4 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-5 text-center">
            <Target className="mx-auto h-6 w-6 text-[#2563EB]" />
            <p className="mt-2 text-xs font-semibold text-[#0F172A]">
              Ready to analyze your authorized tenant accounts & historical opportunities
            </p>
            <p className="mt-1 text-[11px] text-[#64748B]">
              Click <strong>Run Demand Discovery</strong> to evaluate 4-layer ICP fit, dormant active deals, and
              closed-lost revival suitability without modifying CRM records.
            </p>
          </div>
        )}
      </SectionCard>

      {result && (
        <>
          {/* Summary KPIs */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Accounts Analyzed"
              value={String(prioritizedAccounts.length)}
              subtext={`Classification: ${result.dataClassification}`}
            />
            <StatCard
              label="Dormant Active Accounts"
              value={String(dormantAccounts.length)}
              subtext={`Inactive > ${inactivityThresholdDays} days`}
            />
            <StatCard
              label="Closed-Lost Revival"
              value={String(closedLostCandidates.length)}
              subtext="Evaluated separately from dormant"
            />
            <StatCard
              label="Scoring Policy"
              value={result?.icpProfile?.scoringConfigStatus === 'PENDING_BUSINESS_APPROVAL' ? 'Provisional' : 'Approved'}
              subtext={result?.icpProfile?.scoringConfigStatus || 'PENDING_BUSINESS_APPROVAL'}
            />
          </div>

          {/* 4-Layer ICP Dimension Results */}
          <SectionCard
            title="4-Layer ICP Profile"
            subtitle="Missing dimensions remain explicitly unavailable and are never treated as positive evidence."
            badge={
              result?.icpProfile?.scoringConfigStatus === 'PENDING_BUSINESS_APPROVAL' ? (
                <StatusBadge tone="amber">Pending Business Approval</StatusBadge>
              ) : undefined
            }
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-[#E2E8F0] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0F172A]">Firmographic Fit</span>
                  <StatusBadge tone={result?.icpProfile?.firmographic?.available ? 'emerald' : 'rose'}>
                    {result?.icpProfile?.firmographic?.available ? 'Available' : 'Unavailable'}
                  </StatusBadge>
                </div>
                <p className="mt-2 text-[11px] text-[#64748B]">
                  Industries:{' '}
                  {result?.icpProfile?.firmographic?.topIndustries?.length
                    ? result.icpProfile.firmographic.topIndustries.join(', ')
                    : 'Not available'}
                </p>
                <p className="mt-1 text-[11px] text-[#64748B]">
                  Geographies:{' '}
                  {result?.icpProfile?.firmographic?.topGeographies?.length
                    ? result.icpProfile.firmographic.topGeographies.join(', ')
                    : 'Not available'}
                </p>
              </div>

              <div className="rounded-lg border border-[#E2E8F0] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0F172A]">Technographic Fit</span>
                  <StatusBadge tone={result?.icpProfile?.technographic?.available ? 'emerald' : 'rose'}>
                    {result?.icpProfile?.technographic?.available ? 'Available' : 'Unavailable'}
                  </StatusBadge>
                </div>
                <p className="mt-2 text-[11px] text-[#64748B]">
                  Signals:{' '}
                  {result?.icpProfile?.technographic?.signals?.length
                    ? result.icpProfile.technographic.signals.join(', ')
                    : 'No technographic stack fields synced'}
                </p>
              </div>

              <div className="rounded-lg border border-[#E2E8F0] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0F172A]">Business Pain Fit</span>
                  <StatusBadge tone={result?.icpProfile?.businessPain?.available ? 'emerald' : 'rose'}>
                    {result?.icpProfile?.businessPain?.available ? 'Available' : 'Unavailable'}
                  </StatusBadge>
                </div>
                <p className="mt-2 text-[11px] text-[#64748B]">
                  Themes:{' '}
                  {result?.icpProfile?.businessPain?.themes?.length
                    ? result.icpProfile.businessPain.themes.join(', ')
                    : 'No pain_points or loss_reason synced'}
                </p>
              </div>

              <div className="rounded-lg border border-[#E2E8F0] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0F172A]">Commercial Economics</span>
                  <StatusBadge tone={result?.icpProfile?.commercialEconomics?.available ? 'emerald' : 'rose'}>
                    {result?.icpProfile?.commercialEconomics?.available ? 'Available' : 'Unavailable'}
                  </StatusBadge>
                </div>
                <p className="mt-2 text-[11px] text-[#64748B]">
                  Win Rate:{' '}
                  {result?.icpProfile?.commercialEconomics?.overallWinRatePct !== null &&
                  result?.icpProfile?.commercialEconomics?.overallWinRatePct !== undefined
                    ? `${result.icpProfile.commercialEconomics.overallWinRatePct}% (${result.icpProfile.commercialEconomics.closedSampleSize} closed)`
                    : 'Unavailable'}
                </p>
              </div>
            </div>
          </SectionCard>

          {/* Category 1: Prioritized / Suitable Accounts */}
          <SectionCard
            title="Suitable & Prioritized Accounts"
            subtitle="Scored strictly across available ICP layers. Provisional until scoring weights receive business approval."
            badge={<StatusBadge tone="blue">{prioritizedAccounts.length} Accounts</StatusBadge>}
          >
            {prioritizedAccounts.length === 0 ? (
              <p className="text-xs text-[#64748B]">No account records available for this tenant.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold uppercase text-[#64748B]">
                      <th className="py-2 pr-3">Account</th>
                      <th className="py-2 pr-3">Industry / Country</th>
                      <th className="py-2 pr-3">Fit Score</th>
                      <th className="py-2 pr-3">Tier</th>
                      <th className="py-2 pr-3">Evidence Layers</th>
                      <th className="py-2">Recommendation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {prioritizedAccounts.map((acc, idx) => (
                      <tr key={`${acc.accountName}-${idx}`}>
                        <td className="py-2 pr-3 font-semibold text-[#0F172A]">{acc.accountName}</td>
                        <td className="py-2 pr-3 text-[#64748B]">
                          {[acc.industry, acc.country].filter(Boolean).join(' · ') || '—'}
                        </td>
                        <td className="py-2 pr-3 font-semibold text-[#0F172A]">
                          {acc.fitScore !== null && acc.fitScore !== undefined ? `${acc.fitScore}/100` : 'Unscored'}
                        </td>
                        <td className="py-2 pr-3">
                          <StatusBadge tone={tierTone(acc.priorityTier)}>{acc.priorityTier}</StatusBadge>
                        </td>
                        <td className="py-2 pr-3 text-[#64748B]">
                          {Array.isArray(acc.availableLayersUsed) && acc.availableLayersUsed.length > 0
                            ? acc.availableLayersUsed.join(', ')
                            : 'None'}
                        </td>
                        <td className="py-2 text-[#475569]">{acc.recommendation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>

          {/* Category 2 & 3: Separate Dormant Active Accounts & Closed-Lost Revival Candidates */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SectionCard
              title="Dormant Active Accounts"
              subtitle="Open unclosed opportunities inactive beyond the configured threshold."
              badge={
                <StatusBadge tone="amber">
                  <Clock className="mr-1 h-3 w-3" /> {dormantAccounts.length}
                </StatusBadge>
              }
            >
              {dormantAccounts.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  No active open opportunities exceeded {inactivityThresholdDays} days of inactivity.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {dormantAccounts.map((d, idx) => (
                    <li key={`${d.accountName}-${idx}`} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0F172A]">{d.accountName}</span>
                        <StatusBadge tone="amber">{d.daysInactive}d inactive</StatusBadge>
                      </div>
                      <p className="mt-1 text-[11px] text-[#475569]">{d.recoveryReason}</p>
                      <p className="mt-1 text-[11px] text-[#64748B]">
                        Stage: {d.lastStage || 'Unknown'} · Deal Value:{' '}
                        {d.dealValue !== null && d.dealValue !== undefined ? `${currency} ${d.dealValue}` : 'Unavailable'}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard
              title="Closed-Lost Revival Candidates"
              subtitle="Evaluated separately from dormant active deals using recorded loss reasons."
              badge={
                <StatusBadge tone="blue">
                  <RotateCcw className="mr-1 h-3 w-3" /> {closedLostCandidates.length}
                </StatusBadge>
              }
            >
              {closedLostCandidates.length === 0 ? (
                <p className="text-xs text-[#64748B]">No closed-lost opportunities found for revival evaluation.</p>
              ) : (
                <ul className="space-y-2.5">
                  {closedLostCandidates.map((c, idx) => (
                    <li key={`${c.accountName}-${idx}`} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0F172A]">{c.accountName}</span>
                        <StatusBadge
                          tone={
                            c.revivalSuitability === 'HIGH'
                              ? 'emerald'
                              : c.revivalSuitability === 'NOT_SUITABLE'
                                ? 'rose'
                                : 'blue'
                          }
                        >
                          {c.revivalSuitability}
                        </StatusBadge>
                      </div>
                      <p className="mt-1 text-[11px] text-[#475569]">{c.evidenceSummary}</p>
                      <p className="mt-1 text-[11px] text-[#64748B]">
                        Loss Reason: {c.lossReason || 'Missing'} · Closed: {c.closedAt || 'Unknown'}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>

          {/* Insight Transparency & Data Gaps */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SectionCard
              title="Grounded Insights"
              subtitle="Every insight is schema-validated and traceable to tenant data."
              badge={
                insights.length === 0 ? (
                  <StatusBadge tone="rose">Unavailable</StatusBadge>
                ) : isDeterministicFallback ? (
                  <StatusBadge tone="neutral">
                    <ShieldCheck className="mr-1 h-3 w-3" /> Deterministic Fallback-Generated
                  </StatusBadge>
                ) : (
                  <StatusBadge tone="emerald">
                    <RefreshCw className="mr-1 h-3 w-3" /> AI-Generated (Schema-Validated)
                  </StatusBadge>
                )
              }
            >
              {insights.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  Insights are unavailable because no tenant account or opportunity data was found.
                </p>
              ) : (
                <ul className="space-y-3">
                  {insights.map((ins, idx) => (
                    <li key={idx} className="rounded-lg border border-[#E2E8F0] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0F172A]">{ins.area}</span>
                        <StatusBadge tone="blue">{ins.dataQualityQualification}</StatusBadge>
                      </div>
                      <p className="mt-1.5 text-xs text-[#0F172A]">{ins.finding}</p>
                      <p className="mt-1 text-[11px] text-[#64748B]">Evidence: {ins.supportingData}</p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-[#475569]">{ins.recommendedAction}</span>
                        {onNavigate && ins.recommendedRoute && (
                          <button
                            type="button"
                            onClick={() => onNavigate(ins.recommendedRoute)}
                            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:underline"
                          >
                            Open <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard
              title="Missing Information & Data Gaps"
              subtitle="Fields not present in connected sources remain unpopulated."
              badge={<StatusBadge tone={dataGaps.length > 0 ? 'amber' : 'emerald'}>{dataGaps.length} Gaps</StatusBadge>}
            >
              {dataGaps.length === 0 ? (
                <p className="text-xs text-[#047857]">All core ICP dimensions have supporting tenant evidence.</p>
              ) : (
                <ul className="space-y-2">
                  {dataGaps.map((g, idx) => (
                    <li key={idx} className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/50 p-2.5">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                      <div>
                        <p className="text-xs font-semibold text-[#0F172A]">
                          {g.dimension}: {Array.isArray(g.missingFields) ? g.missingFields.join(', ') : ''}
                        </p>
                        <p className="text-[11px] text-[#64748B]">{g.remediationHint}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
        </>
      )}
    </div>
  );
}

import React, { useState } from 'react';
import { ArrowRight, Info, Layers, TrendingDown, TrendingUp } from 'lucide-react';
import { formatCurrencyValue } from '../lib/currency';

interface AaarrrProps {
  activeMetrics: Record<string, number>;
  prevMetrics: Record<string, number> | null;
  latestVelocity: any;
  standardSummary: any;
  currency: string;
  activePeriodLabel: string;
  prevPeriodLabel: string | null;
}

interface StageCardData {
  id: 'acquisition' | 'activation' | 'retention' | 'referral' | 'revenue';
  title: string;
  unitKind: 'count' | 'pct' | 'currency' | 'unavailable';
  primaryValue: string;
  subMetrics: Array<{ label: string; value: string }>;
  deltaPct: number | null;
  missingSource: string | null;
  insight: string;
}

function pctChange(prev: number | undefined, curr: number | undefined): number | null {
  if (prev === undefined || curr === undefined || prev === 0) return null;
  return Number((((curr - prev) / prev) * 100).toFixed(1));
}

export function AaarrrFunnelSection({
  activeMetrics,
  prevMetrics,
  latestVelocity,
  standardSummary,
  currency,
  activePeriodLabel,
  prevPeriodLabel,
}: AaarrrProps) {
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);

  const entityCounts = standardSummary?.countsByEntity || {};
  const visitors = typeof latestVelocity?.currentVisitors === 'number' ? latestVelocity.currentVisitors : undefined;
  const leads =
    typeof latestVelocity?.currentLeads === 'number'
      ? latestVelocity.currentLeads
      : typeof activeMetrics.newLeads === 'number'
        ? activeMetrics.newLeads
        : entityCounts.leads > 0
          ? entityCounts.leads
          : undefined;
  const mqls = typeof latestVelocity?.currentMqls === 'number' ? latestVelocity.currentMqls : undefined;
  const sqls = typeof latestVelocity?.currentSqls === 'number' ? latestVelocity.currentSqls : undefined;
  const qualifiedOpps =
    typeof activeMetrics.opportunities === 'number'
      ? activeMetrics.opportunities
      : typeof latestVelocity?.qualifiedOpportunities === 'number'
        ? latestVelocity.qualifiedOpportunities
        : undefined;

  const monthlyChurn = typeof activeMetrics.monthlyChurn === 'number' ? activeMetrics.monthlyChurn : undefined;
  const retentionPct = monthlyChurn !== undefined ? Number((100 - monthlyChurn).toFixed(1)) : undefined;
  const prevChurn = typeof prevMetrics?.monthlyChurn === 'number' ? prevMetrics.monthlyChurn : undefined;
  const prevRetention = prevChurn !== undefined ? Number((100 - prevChurn).toFixed(1)) : undefined;

  const totalRevenue = typeof activeMetrics.totalRevenue === 'number' ? activeMetrics.totalRevenue : undefined;
  const prevRevenue = typeof prevMetrics?.totalRevenue === 'number' ? prevMetrics.totalRevenue : undefined;
  const newCustomers = typeof activeMetrics.newCustomers === 'number' ? activeMetrics.newCustomers : undefined;
  const arpaMonthly = typeof activeMetrics.arpaMonthly === 'number' ? activeMetrics.arpaMonthly : undefined;
  const revPerCustomer =
    totalRevenue !== undefined && newCustomers !== undefined && newCustomers > 0
      ? Math.round(totalRevenue / newCustomers)
      : undefined;

  const stages: StageCardData[] = [
    {
      id: 'acquisition',
      title: '1. Acquisition',
      unitKind: visitors !== undefined || leads !== undefined ? 'count' : 'unavailable',
      primaryValue:
        leads !== undefined
          ? `${leads.toLocaleString()} Leads`
          : visitors !== undefined
            ? `${visitors.toLocaleString()} Visitors`
            : 'Data not available',
      subMetrics: [
        { label: 'Website Visitors', value: visitors !== undefined ? visitors.toLocaleString() : 'Data not available' },
        { label: 'Leads Generated', value: leads !== undefined ? leads.toLocaleString() : 'Data not available' },
        { label: 'Channel Attribution', value: entityCounts.marketing_campaigns > 0 ? `${entityCounts.marketing_campaigns} campaigns` : 'Data not available' },
      ],
      deltaPct: pctChange(latestVelocity?.previousLeads, leads),
      missingSource:
        visitors === undefined && leads === undefined
          ? 'Missing: Five Velocity Metrics or CRM/Analytics lead & visitor imports.'
          : null,
      insight:
        leads !== undefined
          ? `Observed ${leads.toLocaleString()} leads in ${activePeriodLabel}.`
          : 'Import website analytics or lead records to track acquisition volume.',
    },
    {
      id: 'activation',
      title: '2. Activation',
      unitKind: mqls !== undefined || sqls !== undefined || qualifiedOpps !== undefined ? 'count' : 'unavailable',
      primaryValue:
        mqls !== undefined
          ? `${mqls.toLocaleString()} MQLs`
          : qualifiedOpps !== undefined
            ? `${qualifiedOpps.toLocaleString()} Qualified Opps`
            : 'Data not available',
      subMetrics: [
        { label: 'MQLs / SQLs', value: mqls !== undefined ? `${mqls.toLocaleString()} / ${sqls ?? 'N/A'}` : 'Data not available' },
        { label: 'Qualified Opportunities', value: qualifiedOpps !== undefined ? qualifiedOpps.toLocaleString() : 'Data not available' },
        { label: 'Product Activation / Demos', value: 'Data not available' },
      ],
      deltaPct: pctChange(prevMetrics?.opportunities, activeMetrics.opportunities),
      missingSource: 'Product activation & demo completion require product telemetry or CRM activity logs.',
      insight:
        qualifiedOpps !== undefined
          ? `${qualifiedOpps.toLocaleString()} qualified opportunities active in ${activePeriodLabel}.`
          : 'No qualification or activation telemetry recorded for this period.',
    },
    {
      id: 'retention',
      title: '3. Retention',
      unitKind: retentionPct !== undefined ? 'pct' : 'unavailable',
      primaryValue: retentionPct !== undefined ? `${retentionPct}% Retention` : 'Data not available',
      subMetrics: [
        { label: 'Implied Monthly Retention', value: retentionPct !== undefined ? `${retentionPct}% (100% − Churn)` : 'Data not available' },
        { label: 'Monthly Churn', value: monthlyChurn !== undefined ? `${monthlyChurn}%` : 'Data not available' },
        { label: 'Cohort Renewal Matrix', value: entityCounts.retention_renewals > 0 ? `${entityCounts.retention_renewals} cohorts` : 'Data not available' },
      ],
      deltaPct: pctChange(prevRetention, retentionPct),
      missingSource:
        entityCounts.retention_renewals > 0
          ? null
          : 'Longitudinal cohort renewals require retention_renewals CRM/billing records.',
      insight:
        retentionPct !== undefined
          ? `Implied monthly retention is ${retentionPct}% (derived from ${monthlyChurn}% monthly churn).`
          : 'Enter Monthly Churn (%) or connect retention cohorts.',
    },
    {
      id: 'referral',
      title: '4. Referral',
      unitKind: 'unavailable',
      primaryValue: 'Data not available',
      subMetrics: [
        { label: 'Customer Referrals', value: 'Data not available' },
        { label: 'Partner Referrals', value: 'Data not available' },
        { label: 'Referral Conversion Rate', value: 'Data not available' },
      ],
      deltaPct: null,
      missingSource: 'Missing: CRM lead_source referral tags or referral program tracking.',
      insight: 'ProfitMachines never infers referral volume from unrelated sales or revenue fields.',
    },
    {
      id: 'revenue',
      title: '5. Revenue',
      unitKind: totalRevenue !== undefined ? 'currency' : 'unavailable',
      primaryValue: totalRevenue !== undefined ? formatCurrencyValue(totalRevenue, currency) : 'Data not available',
      subMetrics: [
        { label: 'Period Revenue', value: totalRevenue !== undefined ? formatCurrencyValue(totalRevenue, currency) : 'Data not available' },
        { label: 'Monthly ARPA', value: arpaMonthly !== undefined ? formatCurrencyValue(arpaMonthly, currency) : 'Data not available' },
        { label: 'Revenue / New Customer', value: revPerCustomer !== undefined ? formatCurrencyValue(revPerCustomer, currency) : 'Data not available' },
      ],
      deltaPct: pctChange(prevRevenue, totalRevenue),
      missingSource: totalRevenue === undefined ? 'Missing: Confirmed totalRevenue for selected reporting period.' : null,
      insight:
        totalRevenue !== undefined
          ? `Confirmed ${formatCurrencyValue(totalRevenue, currency)} in ${activePeriodLabel}${
              newCustomers !== undefined ? ` across ${newCustomers} new customers` : ''
            }.`
          : 'Save or import confirmed revenue for this period.',
    },
  ];

  const selectedStage = stages.find((s) => s.id === selectedStageId) || null;

  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
            <Layers className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">Growth Lifecycle Intelligence — AAARRR Framework</h3>
            <p className="text-xs text-[#64748B]">
              Counts, percentages, and currency ({currency}) are strictly separated across {activePeriodLabel}. Unavailable metrics show &ldquo;Data not available&rdquo;.
            </p>
          </div>
        </div>
        <span className="rounded bg-[#F1F5F9] px-2.5 py-1 text-[10px] font-semibold text-[#0F172A]">
          TENANT-SCOPED · CLICK STAGE FOR DETAILS
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {stages.map((st, idx) => {
          const isSelected = selectedStageId === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setSelectedStageId(isSelected ? null : st.id)}
              className={`relative flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                isSelected
                  ? 'border-[#2563EB] bg-[#EFF6FF]/40 ring-1 ring-[#2563EB]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#2563EB]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-[#0F172A]">{st.title}</span>
                  {idx < stages.length - 1 && (
                    <ArrowRight className="hidden h-3.5 w-3.5 text-[#94A3B8] xl:block" />
                  )}
                </div>
                <div
                  className={`mt-1.5 text-base font-bold ${
                    st.unitKind === 'unavailable' ? 'text-[#64748B]' : 'text-[#020617]'
                  }`}
                >
                  {st.primaryValue}
                </div>
                {st.deltaPct !== null && (
                  <div
                    className={`mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold ${
                      st.deltaPct >= 0 ? 'text-[#10B981]' : 'text-[#DC2626]'
                    }`}
                  >
                    {st.deltaPct >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    {st.deltaPct >= 0 ? '+' : ''}
                    {st.deltaPct}% {prevPeriodLabel ? `vs ${prevPeriodLabel}` : 'vs prev'}
                  </div>
                )}
              </div>

              <div className="mt-3 space-y-1 border-t border-[#E2E8F0] pt-2 text-[11px]">
                {st.subMetrics.map((sm) => (
                  <div key={sm.label} className="flex items-center justify-between gap-2">
                    <span className="truncate text-[#64748B]">{sm.label}</span>
                    <span
                      className={`shrink-0 font-semibold ${
                        sm.value === 'Data not available' ? 'text-[#94A3B8]' : 'text-[#0F172A]'
                      }`}
                    >
                      {sm.value}
                    </span>
                  </div>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {selectedStage && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] p-3.5 text-xs">
          <div className="space-y-1">
            <div className="font-bold text-[#020617]">{selectedStage.title} — Stage Drill-Down</div>
            <p className="text-[#0F172A]">{selectedStage.insight}</p>
            {selectedStage.missingSource && (
              <p className="flex items-center gap-1.5 text-[#64748B]">
                <Info className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                <span>{selectedStage.missingSource}</span>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSelectedStageId(null)}
            className="rounded border border-[#CBD5E1] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0F172A]"
          >
            Close
          </button>
        </div>
      )}
    </section>
  );
}

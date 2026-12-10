import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  BarChart3,
  Building2,
  Calculator,
  Database,
  FileText,
  Info,
  Link2,
  RefreshCw,
  Sliders,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { CustomerSessionUser } from '../auth/pkceClient';
import { customerFetch } from '../auth/pkceClient';
import {
  formatCurrencyValue,
  formatKpiValue,
  getCurrencySymbol,
  SUPPORTED_CURRENCIES,
} from '../lib/currency';

interface Props {
  user: CustomerSessionUser;
  workspace: any;
  velocityHistory: any[];
  reportingPeriod: string;
  setReportingPeriod: (v: string) => void;
  currency: string;
  setCurrency: (v: string) => void;
  onNavigate: (tab: string) => void;
  onRefresh?: () => void;
}

const KPI_CATALOG: Array<{
  key: string;
  label: string;
  format: 'currency' | 'pct' | 'number' | 'days';
  formula: string;
}> = [
  { key: 'totalRevenue', label: 'Total Revenue', format: 'currency', formula: 'Confirmed period revenue' },
  { key: 'grossMargin', label: 'Contribution / Gross Margin', format: 'pct', formula: '((Revenue − COGS) / Revenue) × 100' },
  { key: 'marketingSpend', label: 'Marketing Spend', format: 'currency', formula: 'Confirmed marketing expenditure' },
  { key: 'salesSpend', label: 'Sales Spend', format: 'currency', formula: 'Confirmed sales expenditure' },
  { key: 'opportunities', label: 'Qualified Opportunities', format: 'number', formula: 'Count of qualified pipeline opportunities' },
  { key: 'winRate', label: 'Win Rate', format: 'pct', formula: '(Won Deals / Qualified Opportunities) × 100' },
  { key: 'acv', label: 'Average Deal Value (ACV)', format: 'currency', formula: 'Total Won Contract Value / Won Deals' },
  { key: 'cycleDays', label: 'Sales Cycle Length', format: 'days', formula: 'Mean days from qualification to close' },
  { key: 'newCustomers', label: 'New Customers Acquired', format: 'number', formula: 'Count of won deals / new customers' },
  { key: 'arpaMonthly', label: 'Monthly ARPA', format: 'currency', formula: 'Average monthly revenue per account' },
  { key: 'monthlyChurn', label: 'Monthly Churn', format: 'pct', formula: 'Monthly customer churn percentage' },
];

function growthPct(prev: number | null | undefined, curr: number | null | undefined): number | null {
  if (prev === null || prev === undefined || curr === null || curr === undefined || prev === 0) return null;
  return Number((((curr - prev) / prev) * 100).toFixed(1));
}

function InsufficientDataCard({
  title,
  badge,
  requirement,
  actionLabel,
  onAction,
}: {
  title: string;
  badge: string;
  requirement: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#0F172A]">{title}</h3>
          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-[#64748B]">{badge}</span>
        </div>
        <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
          <span>{requirement}</span>
        </div>
      </div>
      {actionLabel && onAction && (
        <div className="mt-3">
          <button
            type="button"
            onClick={onAction}
            className="text-xs font-semibold text-[#2563EB] hover:underline"
          >
            {actionLabel} →
          </button>
        </div>
      )}
    </div>
  );
}

export function ExecutiveDashboardView({
  user,
  workspace,
  velocityHistory,
  reportingPeriod,
  setReportingPeriod,
  currency,
  setCurrency,
  onNavigate,
  onRefresh,
}: Props) {
  const metrics = workspace?.manualInput?.metrics || {};
  const manualHistory: any[] = Array.isArray(workspace?.manualHistory) ? workspace.manualHistory : [];
  const availableKeys = Object.keys(metrics).filter((k) => typeof metrics[k] === 'number');
  const missingCatalog = KPI_CATALOG.filter((item) => metrics[item.key] === undefined);

  const [roleKey, setRoleKey] = useState<string>('ceo');
  const [rolePayload, setRolePayload] = useState<any>(null);
  const [roleLoading, setRoleLoading] = useState<boolean>(false);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [drilldownKpi, setDrilldownKpi] = useState<{
    label: string;
    value: string;
    formula: string;
    source: string;
    period: string;
    classification: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setRoleLoading(true);
    const activePeriod = workspace?.manualInput?.reportingPeriod || reportingPeriod;
    customerFetch(
      `/api/customer?route=role-dashboard&roleKey=${encodeURIComponent(roleKey)}&reportingPeriod=${encodeURIComponent(
        activePeriod
      )}&currency=${encodeURIComponent(currency)}`
    )
      .then(async (res) => {
        const json = await res.json();
        if (!active) return;
        if (!res.ok) {
          setRoleError(json.error || 'Role view restricted.');
        } else {
          setRoleError(null);
          setRolePayload(json.dashboard);
        }
      })
      .catch(() => {
        if (active) setRoleError('Unable to refresh executive role view.');
      })
      .finally(() => {
        if (active) setRoleLoading(false);
      });
    return () => {
      active = false;
    };
  }, [roleKey, workspace, reportingPeriod, currency]);

  const activePeriodLabel = workspace?.manualInput?.reportingPeriod || reportingPeriod;
  const activeClassification = workspace?.manualInput?.dataClassification === 'DEMO_DATA' ? 'DEMO' : 'ACTUAL';
  const currencySymbol = getCurrencySymbol(currency);

  const previousPeriodRecord = useMemo(() => {
    if (manualHistory.length < 2) return null;
    const idx = manualHistory.findIndex(
      (h) => String(h.reportingPeriod || '').toLowerCase() === String(activePeriodLabel).toLowerCase()
    );
    if (idx > 0) return manualHistory[idx - 1];
    if (idx === -1 && manualHistory.length >= 2) return manualHistory[manualHistory.length - 2];
    return null;
  }, [manualHistory, activePeriodLabel]);

  const latestVelocity = velocityHistory.length > 0 ? velocityHistory[velocityHistory.length - 1] : null;
  const hasAnyData = availableKeys.length > 0 || velocityHistory.length > 0 || manualHistory.length > 0;

  const welcomeName = user.fullName || user.userId;
  const companyDisplay =
    workspace?.manualInput?.companyName ||
    (workspace?.manualInput?.dataClassification === 'DEMO_DATA' ? 'Apex Growth Solutions (Demo)' : null) ||
    user.company ||
    'Company not configured';
  const lastRefresh =
    latestVelocity?.updatedAt ||
    workspace?.manualInput?.updatedAt ||
    null;

  // Derived Five Velocity summaries strictly from observed data
  const velocitySummaries = latestVelocity
    ? [
        {
          label: 'Traffic Velocity',
          val: latestVelocity.currentVisitors ?? null,
          growth: growthPct(latestVelocity.previousVisitors, latestVelocity.currentVisitors),
          unit: 'visitors',
        },
        {
          label: 'Lead Velocity',
          val: latestVelocity.currentLeads ?? null,
          growth: growthPct(latestVelocity.previousLeads, latestVelocity.currentLeads),
          unit: 'leads',
        },
        {
          label: 'MQL Velocity',
          val: latestVelocity.currentMqls ?? null,
          growth: growthPct(latestVelocity.previousMqls, latestVelocity.currentMqls),
          unit: 'MQLs',
        },
        {
          label: 'SQL Velocity',
          val: latestVelocity.currentSqls ?? null,
          growth: growthPct(latestVelocity.previousSqls, latestVelocity.currentSqls),
          unit: 'SQLs',
        },
        {
          label: 'Sales Velocity',
          val: latestVelocity.dailySalesVelocity ?? null,
          growth: null,
          unit: `${currency}/day`,
        },
      ]
    : [];

  // Funnel stages from observed data
  const funnelStages = latestVelocity
    ? [
        { stage: 'Traffic', count: latestVelocity.currentVisitors ?? null },
        { stage: 'Leads', count: latestVelocity.currentLeads ?? null },
        { stage: 'MQLs', count: latestVelocity.currentMqls ?? null },
        { stage: 'SQLs', count: latestVelocity.currentSqls ?? null },
        { stage: 'Opportunities', count: latestVelocity.qualifiedOpportunities ?? metrics.opportunities ?? null },
        { stage: 'Customers', count: metrics.newCustomers ?? null },
      ].filter((s) => s.count !== null)
    : [];

  // Chart 1: Multi-period Revenue Trend (>= 2 periods required)
  const revenueTrendData = useMemo(() => {
    return manualHistory
      .filter((r) => typeof r?.metrics?.totalRevenue === 'number')
      .map((r) => ({
        period: r.reportingPeriod,
        revenue: r.metrics.totalRevenue,
        grossMargin: typeof r.metrics.grossMargin === 'number' ? r.metrics.grossMargin : null,
      }));
  }, [manualHistory]);

  // Chart 2: Revenue vs Marketing & Sales Expenditure
  const revVsSpendData = useMemo(() => {
    if (manualHistory.length >= 2) {
      return manualHistory
        .filter(
          (r) =>
            typeof r?.metrics?.totalRevenue === 'number' ||
            typeof r?.metrics?.marketingSpend === 'number' ||
            typeof r?.metrics?.salesSpend === 'number'
        )
        .map((r) => ({
          period: r.reportingPeriod,
          revenue: r.metrics.totalRevenue ?? null,
          marketingSpend: r.metrics.marketingSpend ?? null,
          salesSpend: r.metrics.salesSpend ?? null,
        }));
    }
    if (
      typeof metrics.totalRevenue === 'number' ||
      typeof metrics.marketingSpend === 'number' ||
      typeof metrics.salesSpend === 'number'
    ) {
      return [
        {
          period: activePeriodLabel,
          revenue: metrics.totalRevenue ?? null,
          marketingSpend: metrics.marketingSpend ?? null,
          salesSpend: metrics.salesSpend ?? null,
        },
      ];
    }
    return [];
  }, [manualHistory, metrics, activePeriodLabel]);

  // Chart 3: Sales Opportunity & Win-Rate Performance
  const opportunityPerformanceData = useMemo(() => {
    const sourceRows = manualHistory.length >= 1 ? manualHistory : availableKeys.length > 0 ? [{ reportingPeriod: activePeriodLabel, metrics }] : [];
    return sourceRows
      .filter(
        (r) =>
          typeof r?.metrics?.opportunities === 'number' ||
          typeof r?.metrics?.newCustomers === 'number' ||
          typeof r?.metrics?.winRate === 'number'
      )
      .map((r) => ({
        period: r.reportingPeriod,
        opportunities: r.metrics.opportunities ?? null,
        wonDeals: r.metrics.newCustomers ?? null,
        winRate: r.metrics.winRate ?? null,
      }));
  }, [manualHistory, availableKeys.length, activePeriodLabel, metrics]);

  // Chart 4: Pipeline Estimate (explicitly labeled ESTIMATE when derived from opportunities * acv)
  const pipelineEstimateData = useMemo(() => {
    const sourceRows = manualHistory.length >= 1 ? manualHistory : availableKeys.length > 0 ? [{ reportingPeriod: activePeriodLabel, metrics }] : [];
    return sourceRows
      .map((r) => {
        const m = r.metrics || {};
        const actualPipeline = typeof m.pipelineValue === 'number' ? m.pipelineValue : null;
        const derivedPipeline =
          actualPipeline === null && typeof m.opportunities === 'number' && typeof m.acv === 'number'
            ? Math.round(m.opportunities * m.acv)
            : null;
        if (actualPipeline === null && derivedPipeline === null) return null;
        return {
          period: r.reportingPeriod,
          pipeline: actualPipeline ?? derivedPipeline,
          isDerived: actualPipeline === null,
          revenue: typeof m.totalRevenue === 'number' ? m.totalRevenue : null,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [manualHistory, availableKeys.length, activePeriodLabel, metrics]);

  // Chart 5: CAC vs LTV Comparison
  const cacLtvComputed = useMemo(() => {
    const smSpend =
      typeof metrics.salesMarketingSpend === 'number'
        ? metrics.salesMarketingSpend
        : typeof metrics.marketingSpend === 'number' && typeof metrics.salesSpend === 'number'
          ? metrics.marketingSpend + metrics.salesSpend
          : null;
    const missing: string[] = [];
    if (smSpend === null) missing.push('Marketing & Sales Spend');
    if (typeof metrics.newCustomers !== 'number' || metrics.newCustomers <= 0) missing.push('New Customers (> 0)');
    if (typeof metrics.arpaMonthly !== 'number') missing.push('Monthly ARPA');
    if (typeof metrics.grossMargin !== 'number') missing.push('Gross Margin (%)');
    if (typeof metrics.monthlyChurn !== 'number' || metrics.monthlyChurn <= 0) missing.push('Monthly Churn (> 0%)');

    if (missing.length > 0 || smSpend === null) {
      return { available: false as const, missing };
    }
    const cac = smSpend / metrics.newCustomers;
    const ltv = (metrics.arpaMonthly * (metrics.grossMargin / 100)) / (metrics.monthlyChurn / 100);
    const ratio = cac > 0 ? Number((ltv / cac).toFixed(2)) : null;
    const paybackMonths =
      metrics.arpaMonthly * (metrics.grossMargin / 100) > 0
        ? Number((cac / (metrics.arpaMonthly * (metrics.grossMargin / 100))).toFixed(1))
        : null;
    return {
      available: true as const,
      cac: Math.round(cac),
      ltv: Math.round(ltv),
      ratio,
      paybackMonths,
      chartData: [
        { metric: 'CAC', value: Math.round(cac) },
        { metric: 'LTV', value: Math.round(ltv) },
      ],
    };
  }, [metrics]);

  // Chart 6: Customer Acquisition & Retention
  const acquisitionRetentionData = useMemo(() => {
    const sourceRows = manualHistory.length >= 1 ? manualHistory : availableKeys.length > 0 ? [{ reportingPeriod: activePeriodLabel, metrics }] : [];
    return sourceRows
      .filter((r) => typeof r?.metrics?.newCustomers === 'number' || typeof r?.metrics?.monthlyChurn === 'number')
      .map((r) => ({
        period: r.reportingPeriod,
        newCustomers: r.metrics.newCustomers ?? null,
        retentionPct: typeof r.metrics.monthlyChurn === 'number' ? Number((100 - r.metrics.monthlyChurn).toFixed(1)) : null,
        churnPct: r.metrics.monthlyChurn ?? null,
      }));
  }, [manualHistory, availableKeys.length, activePeriodLabel, metrics]);

  // Chart 7: Marketing & Sales Efficiency
  const efficiencyData = useMemo(() => {
    const sourceRows = manualHistory.length >= 1 ? manualHistory : availableKeys.length > 0 ? [{ reportingPeriod: activePeriodLabel, metrics }] : [];
    return sourceRows
      .map((r) => {
        const m = r.metrics || {};
        const sm =
          typeof m.salesMarketingSpend === 'number'
            ? m.salesMarketingSpend
            : typeof m.marketingSpend === 'number' && typeof m.salesSpend === 'number'
              ? m.marketingSpend + m.salesSpend
              : null;
        if (sm === null || sm <= 0 || typeof m.totalRevenue !== 'number' || m.totalRevenue <= 0) return null;
        return {
          period: r.reportingPeriod,
          smPctOfRevenue: Number(((sm / m.totalRevenue) * 100).toFixed(1)),
          grossMarginPct: typeof m.grossMargin === 'number' ? m.grossMargin : null,
          revenuePerSmUnit: Number((m.totalRevenue / sm).toFixed(2)),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [manualHistory, availableKeys.length, activePeriodLabel, metrics]);

  // Chart 8: Revenue Forecasting (Strictly guarded: requires >= 3 historical revenue periods)
  const forecastSeries = useMemo(() => {
    if (revenueTrendData.length < 3) return null;
    const n = revenueTrendData.length;
    const xs = revenueTrendData.map((_, i) => i);
    const ys = revenueTrendData.map((d) => d.revenue);
    const sumX = xs.reduce((a, b) => a + b, 0);
    const sumY = ys.reduce((a, b) => a + b, 0);
    const sumXY = xs.reduce((a, x, i) => a + x * ys[i], 0);
    const sumXX = xs.reduce((a, x) => a + x * x, 0);
    const denom = n * sumXX - sumX * sumX;
    if (denom === 0) return null;
    const slope = (n * sumXY - sumX * sumY) / denom;
    const intercept = (sumY - slope * sumX) / n;
    const nextForecast = Math.max(0, Math.round(intercept + slope * n));
    return [
      ...revenueTrendData.map((d) => ({ period: d.period, actualRevenue: d.revenue, forecastRevenue: null as number | null })),
      { period: 'Next Period (Forecast)', actualRevenue: null as number | null, forecastRevenue: nextForecast },
    ];
  }, [revenueTrendData]);

  // Validated business insights strictly from observed data
  const insights: Array<{ tone: 'good' | 'warn' | 'info'; text: string }> = [];
  if (previousPeriodRecord && typeof metrics.totalRevenue === 'number' && typeof previousPeriodRecord.metrics?.totalRevenue === 'number') {
    const revG = growthPct(previousPeriodRecord.metrics.totalRevenue, metrics.totalRevenue);
    if (revG !== null) {
      insights.push({
        tone: revG >= 0 ? 'good' : 'warn',
        text: `Revenue ${revG >= 0 ? 'grew' : 'declined'} by ${Math.abs(revG)}% from ${previousPeriodRecord.reportingPeriod} (${formatCurrencyValue(
          previousPeriodRecord.metrics.totalRevenue,
          currency
        )}) to ${activePeriodLabel} (${formatCurrencyValue(metrics.totalRevenue, currency)}).`,
      });
    }
  }
  if (cacLtvComputed.available && cacLtvComputed.ratio !== null) {
    insights.push({
      tone: cacLtvComputed.ratio >= 3 ? 'good' : 'warn',
      text: `Unit economics in ${activePeriodLabel}: CAC is ${formatCurrencyValue(cacLtvComputed.cac, currency)} vs. LTV of ${formatCurrencyValue(
        cacLtvComputed.ltv,
        currency
      )} (${cacLtvComputed.ratio}:1 LTV:CAC${cacLtvComputed.paybackMonths !== null ? `, ${cacLtvComputed.paybackMonths} mo payback` : ''}).`,
    });
  }
  if (latestVelocity) {
    const leadG = growthPct(latestVelocity.previousLeads, latestVelocity.currentLeads);
    if (leadG !== null) {
      insights.push({
        tone: leadG >= 0 ? 'good' : 'warn',
        text: `Lead volume ${leadG >= 0 ? 'increased' : 'decreased'} by ${Math.abs(leadG)}% in ${latestVelocity.reportingPeriod} compared with the previous period.`,
      });
    }
  }
  if (missingCatalog.length > 0 && hasAnyData) {
    insights.push({
      tone: 'warn',
      text: `${missingCatalog.length} core revenue KPI inputs are still missing (${missingCatalog.slice(0, 3).map((m) => m.label).join(', ')}).`,
    });
  }

  return (
    <div className="space-y-6">
      {/* A. Welcome & Company Context */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-md bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold text-[#0F172A]">
              <Building2 className="h-3.5 w-3.5 text-[#2563EB]" />
              <span>{companyDisplay}</span>
            </div>
            {workspace?.manualInput?.dataClassification === 'DEMO_DATA' && (
              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                DEMO DATASET
              </span>
            )}
          </div>
          <h2 className="text-xl font-bold text-[#0F172A]">
            Welcome back, {welcomeName}
          </h2>
          <p className="text-xs text-[#64748B]">
            Executive Business Overview · Period: {activePeriodLabel} · Currency: {currency} ({currencySymbol}) · Last Refresh:{' '}
            {lastRefresh ? new Date(lastRefresh).toLocaleString() : 'No confirmed data yet'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={reportingPeriod}
            onChange={(e) => setReportingPeriod(e.target.value)}
            aria-label="Overview reporting period"
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#0F172A]"
          >
            <option value="Current Period">Current Period</option>
            {manualHistory.map((h) => (
              <option key={h.reportingPeriod} value={h.reportingPeriod}>
                {h.reportingPeriod}
              </option>
            ))}
            {!manualHistory.some((h) => h.reportingPeriod === 'Q4 2026') && <option value="Q4 2026">Q4 2026</option>}
            {!manualHistory.some((h) => h.reportingPeriod === 'FY 2026') && <option value="FY 2026">FY 2026</option>}
          </select>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            aria-label="Overview currency"
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#0F172A]"
          >
            {SUPPORTED_CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
              title="Refresh workspace data"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#2563EB]" />
              Refresh
            </button>
          )}
        </div>
      </section>

      {workspace?.dataQuality && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`rounded-full px-2.5 py-0.5 font-semibold ${
                workspace.dataQuality.freshnessStatus === 'FRESH'
                  ? 'bg-emerald-50 text-[#10B981]'
                  : workspace.dataQuality.freshnessStatus === 'STALE'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-slate-100 text-[#64748B]'
              }`}
            >
              Data Quality: {workspace.dataQuality.freshnessStatus}
            </span>
            <span className="font-medium text-[#0F172A]">
              Core KPI Completeness: {workspace.dataQuality.completenessPct}% ({workspace.dataQuality.corePresentCount}/
              {workspace.dataQuality.coreCount})
            </span>
            <span className="text-[#64748B]">
              Periods Stored: {manualHistory.length}
            </span>
            {workspace.dataQuality.connectedSources?.length > 0 && (
              <span className="text-[#64748B]">
                Sources: {workspace.dataQuality.connectedSources.join(', ')}
              </span>
            )}
          </div>
          {workspace.dataQuality.missingCoreMetrics?.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="font-semibold text-[#2563EB] hover:underline"
            >
              Complete {workspace.dataQuality.missingCoreMetrics.length} missing core input(s) →
            </button>
          )}
        </section>
      )}

      {/* Role-Based Executive Lens (Server-Authorized) */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">
              Role-Based Executive View {rolePayload ? `· ${rolePayload.roleLabel}` : ''}
            </h3>
            <p className="text-xs text-[#64748B]">
              {rolePayload?.roleFocus || 'Role views are enforced server-side against your authorized platform role.'}
            </p>
          </div>
          <select
            value={roleKey}
            onChange={(e) => setRoleKey(e.target.value)}
            aria-label="Executive role view"
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A]"
          >
            <option value="ceo">CEO / Founder</option>
            <option value="cfo">CFO</option>
            <option value="cro">CRO</option>
            <option value="cmo">CMO</option>
            <option value="revops">RevOps Leader</option>
            <option value="sales_manager">Sales Manager</option>
          </select>
        </div>
        {roleLoading && !rolePayload ? (
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
            Loading persisted executive KPIs...
          </div>
        ) : roleError ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            {roleError}
          </div>
        ) : (
          rolePayload?.kpis && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {rolePayload.kpis.map((kpi: any) => (
                <button
                  key={kpi.id}
                  type="button"
                  onClick={() =>
                    setDrilldownKpi({
                      label: kpi.name,
                      value: kpi.formattedValue,
                      formula: kpi.methodology || kpi.definition,
                      source: kpi.dataSource || 'Workspace',
                      period: kpi.reportingPeriod || activePeriodLabel,
                      classification: kpi.status === 'CALCULATED' ? activeClassification : 'MISSING_INPUTS',
                    })
                  }
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-left transition hover:border-[#2563EB]"
                >
                  <div className="text-[11px] font-medium text-[#64748B]">{kpi.name}</div>
                  <div className="mt-1 text-base font-bold text-[#0F172A]">{kpi.formattedValue}</div>
                  <div className="mt-0.5 text-[10px] text-[#64748B]">
                    {kpi.status === 'CALCULATED' ? kpi.reportingPeriod : `Missing: ${kpi.missingInputs.join(', ')}`}
                  </div>
                </button>
              ))}
            </div>
          )
        )}
      </section>

      {/* KPI Drill-Down Drawer */}
      {drilldownKpi && (
        <section className="rounded-xl border border-[#2563EB]/30 bg-[#EFF6FF] p-4 text-xs">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-bold text-[#0F172A]">
                KPI Drill-Down: {drilldownKpi.label} ({drilldownKpi.value})
              </div>
              <p className="mt-1 text-[#0F172A]">
                <strong>Methodology / Formula:</strong> {drilldownKpi.formula}
              </p>
              <p className="mt-0.5 text-[#64748B]">
                <strong>Source:</strong> {drilldownKpi.source} · <strong>Period:</strong> {drilldownKpi.period} ·{' '}
                <strong>Classification:</strong> {drilldownKpi.classification}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDrilldownKpi(null)}
              className="rounded border border-[#CBD5E1] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0F172A]"
            >
              Close
            </button>
          </div>
        </section>
      )}

      {/* H. Getting Started Panel */}
      {!hasAnyData ? (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
            <Database className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-bold text-[#0F172A]">No business data available yet.</h3>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-[#64748B]">
            Your workspace shows only validated actuals and confirmed calculations. Get started by entering manual
            metrics, uploading Excel/CSV files, or running tools and analytical models.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <button
              onClick={() => onNavigate('settings')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Sliders className="h-3.5 w-3.5" /> Enter Manual Business Data
            </button>
            <button
              onClick={() => onNavigate('revenue-intelligence')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <Activity className="h-3.5 w-3.5 text-[#2563EB]" /> Upload Velocity Excel/CSV
            </button>
            <button
              onClick={() => onNavigate('documents')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <FileText className="h-3.5 w-3.5 text-[#10B981]" /> Upload Financial Document
            </button>
            <button
              onClick={() => onNavigate('integrations')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <Link2 className="h-3.5 w-3.5 text-[#D97706]" /> Connect Integration
            </button>
            <button
              onClick={() => onNavigate('tools')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <Calculator className="h-3.5 w-3.5 text-[#0F172A]" /> Explore Business Tools
            </button>
            <button
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[#2563EB]" /> Explore Analytical Models
            </button>
          </div>
        </section>
      ) : (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3">
          <span className="text-xs font-semibold text-[#0F172A]">Quick Actions:</span>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => onNavigate('settings')} className="rounded-lg border border-[#E2E8F0] px-3 py-1 text-xs font-medium hover:bg-[#F8FAFC]">
              Update Manual Data
            </button>
            <button onClick={() => onNavigate('revenue-intelligence')} className="rounded-lg border border-[#E2E8F0] px-3 py-1 text-xs font-medium hover:bg-[#F8FAFC]">
              Five Velocity &amp; Revenue Gap
            </button>
            <button onClick={() => onNavigate('documents')} className="rounded-lg border border-[#E2E8F0] px-3 py-1 text-xs font-medium hover:bg-[#F8FAFC]">
              Upload Document
            </button>
            <button onClick={() => onNavigate('reports')} className="rounded-lg border border-[#E2E8F0] px-3 py-1 text-xs font-medium hover:bg-[#F8FAFC]">
              Generate Report
            </button>
          </div>
        </section>
      )}

      {/* B. Executive KPI Cards */}
      {availableKeys.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-[#0F172A]">Validated Executive KPIs ({activePeriodLabel})</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {KPI_CATALOG.filter((item) => metrics[item.key] !== undefined).map((item) => {
              const prevVal = previousPeriodRecord?.metrics?.[item.key];
              const delta = growthPct(prevVal, metrics[item.key]);
              const formatted = formatKpiValue(metrics[item.key], item.format, currency);
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    setDrilldownKpi({
                      label: item.label,
                      value: formatted,
                      formula: item.formula,
                      source: workspace?.manualInput?.source || 'Manual / Confirmed Inputs',
                      period: activePeriodLabel,
                      classification: activeClassification,
                    })
                  }
                  className="rounded-xl border border-[#E2E8F0] bg-white p-4 text-left transition hover:border-[#2563EB]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#64748B]">{item.label}</span>
                    <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#0F172A]">
                      {activeClassification}
                    </span>
                  </div>
                  <div className="mt-2 text-2xl font-bold text-[#0F172A]">{formatted}</div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-[#64748B]">
                    <span>Period: {activePeriodLabel}</span>
                    {delta !== null && (
                      <span className={delta >= 0 ? 'font-semibold text-[#10B981]' : 'font-semibold text-[#DC2626]'}>
                        {delta >= 0 ? '+' : ''}
                        {delta}% vs {previousPeriodRecord.reportingPeriod}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* C. Executive Performance & Financial Charts (8-Chart Suite) */}
      <section className="space-y-4">
        <div>
          <h3 className="text-sm font-bold text-[#0F172A]">
            Executive Business Performance Charts ({activePeriodLabel} · {currency})
          </h3>
          <p className="text-xs text-[#64748B]">
            All charts render strictly from validated workspace records. Missing inputs or insufficient historical periods are explicitly disclosed.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* 1. Revenue Performance Over Time */}
          {revenueTrendData.length >= 2 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0F172A]">1. Revenue Performance Over Time</h4>
                <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#0F172A]">
                  {activeClassification} · {revenueTrendData.length} PERIODS
                </span>
              </div>
              <p className="mb-3 text-xs text-[#64748B]">Chronological revenue and gross profit ({currency})</p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={revenueTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis yAxisId="curr" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis yAxisId="pct" orientation="right" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} unit="%" />
                    <Tooltip
                      formatter={(v: any, name: any) =>
                        String(name).includes('%') ? `${v}%` : formatCurrencyValue(Number(v), currency)
                      }
                    />
                    <Legend />
                    <Line yAxisId="curr" type="monotone" dataKey="revenue" name={`Total Revenue (${currencySymbol})`} stroke="#2563EB" strokeWidth={2.5} />
                    <Line yAxisId="pct" type="monotone" dataKey="grossMargin" name="Gross Margin (%)" stroke="#10B981" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <InsufficientDataCard
              title="1. Revenue Performance Over Time"
              badge="REQUIRES 2+ PERIODS"
              requirement={`Currently ${revenueTrendData.length} confirmed revenue period stored. Save at least 2 distinct reporting periods (e.g. October 2026 & November 2026) to plot a genuine historical revenue trend.`}
              actionLabel="Add another reporting period"
              onAction={() => onNavigate('settings')}
            />
          )}

          {/* 2. Revenue vs Marketing & Sales Expenditure */}
          {revVsSpendData.length > 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0F172A]">2. Revenue vs. Marketing &amp; Sales Expenditure</h4>
                <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#0F172A]">
                  {activeClassification}
                </span>
              </div>
              <p className="mb-3 text-xs text-[#64748B]">Commercial revenue against Marketing and Sales spend ({currency})</p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revVsSpendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip formatter={(v: any) => formatCurrencyValue(Number(v), currency)} />
                    <Legend />
                    <Bar dataKey="revenue" name="Total Revenue" fill="#0F172A" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="marketingSpend" name="Marketing Spend" fill="#2563EB" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="salesSpend" name="Sales Spend" fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <InsufficientDataCard
              title="2. Revenue vs. Marketing & Sales Expenditure"
              badge="MISSING INPUTS"
              requirement="Requires Total Revenue, Marketing Spend, or Sales Spend in your workspace."
              actionLabel="Enter commercial metrics"
              onAction={() => onNavigate('settings')}
            />
          )}

          {/* 3. Sales Opportunity & Win-Rate Performance */}
          {opportunityPerformanceData.length > 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0F172A]">3. Sales Opportunity &amp; Win-Rate Performance</h4>
                <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#0F172A]">
                  {activeClassification}
                </span>
              </div>
              <p className="mb-3 text-xs text-[#64748B]">Qualified opportunities, won deals, and win rate (%)</p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={opportunityPerformanceData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis yAxisId="count" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis yAxisId="pct" orientation="right" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} unit="%" />
                    <Tooltip
                      formatter={(v: any, name: any) =>
                        String(name).includes('%') ? `${v}%` : Number(v).toLocaleString()
                      }
                    />
                    <Legend />
                    <Bar yAxisId="count" dataKey="opportunities" name="Qualified Opportunities" fill="#2563EB" radius={[4, 4, 0, 0]} />
                    <Bar yAxisId="count" dataKey="wonDeals" name="Won Deals" fill="#10B981" radius={[4, 4, 0, 0]} />
                    <Bar yAxisId="pct" dataKey="winRate" name="Win Rate (%)" fill="#D97706" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <InsufficientDataCard
              title="3. Sales Opportunity & Win-Rate Performance"
              badge="MISSING INPUTS"
              requirement="Requires Qualified Opportunities, Won Deals, or Win Rate (%) inputs."
              actionLabel="Enter pipeline metrics"
              onAction={() => onNavigate('settings')}
            />
          )}

          {/* 4. Pipeline Estimate */}
          {pipelineEstimateData.length > 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0F172A]">4. Pipeline Value &amp; Revenue Coverage</h4>
                <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                  {pipelineEstimateData.some((d) => d.isDerived) ? 'ESTIMATE — Opportunities × ACV' : activeClassification}
                </span>
              </div>
              <p className="mb-3 text-xs text-[#64748B]">
                {pipelineEstimateData.some((d) => d.isDerived)
                  ? `Derived pipeline estimate (Qualified Opportunities × ACV) compared with Total Revenue (${currency})`
                  : `Observed pipeline value vs Total Revenue (${currency})`}
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pipelineEstimateData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip formatter={(v: any) => formatCurrencyValue(Number(v), currency)} />
                    <Legend />
                    <Bar dataKey="pipeline" name="Estimated Pipeline (Opp × ACV)" fill="#2563EB" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="revenue" name="Total Revenue" fill="#0F172A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <InsufficientDataCard
              title="4. Pipeline Value & Revenue Coverage"
              badge="MISSING INPUTS"
              requirement="Requires Pipeline Value, or both Qualified Opportunities and ACV to derive an estimate."
              actionLabel="Enter Opportunities & ACV"
              onAction={() => onNavigate('settings')}
            />
          )}

          {/* 5. CAC vs LTV Comparison */}
          {cacLtvComputed.available ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0F172A]">5. CAC vs. LTV Comparison ({activePeriodLabel})</h4>
                <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#10B981]">
                  DERIVED · LTV:CAC {cacLtvComputed.ratio ?? 'N/A'}:1
                </span>
              </div>
              <p className="mb-3 text-xs text-[#64748B]">
                CAC {formatCurrencyValue(cacLtvComputed.cac, currency)} vs. LTV {formatCurrencyValue(cacLtvComputed.ltv, currency)}
                {cacLtvComputed.paybackMonths !== null ? ` · Payback: ${cacLtvComputed.paybackMonths} mo` : ''}
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cacLtvComputed.chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip formatter={(v: any) => formatCurrencyValue(Number(v), currency)} />
                    <Bar dataKey="value" name={`Unit Value (${currencySymbol})`} fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <InsufficientDataCard
              title="5. CAC vs. LTV Comparison"
              badge="MISSING INPUTS"
              requirement={`Missing required unit-economics inputs: ${cacLtvComputed.missing.join(', ')}.`}
              actionLabel="Complete unit economics inputs"
              onAction={() => onNavigate('settings')}
            />
          )}

          {/* 6. Customer Acquisition & Retention */}
          {acquisitionRetentionData.length > 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0F172A]">6. Customer Acquisition &amp; Retention</h4>
                <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#0F172A]">
                  {activeClassification} / DERIVED
                </span>
              </div>
              <p className="mb-3 text-xs text-[#64748B]">New customers acquired vs. implied monthly retention (100% − churn %)</p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={acquisitionRetentionData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="newCustomers" name="New Customers" fill="#2563EB" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="retentionPct" name="Retention (%)" fill="#10B981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="churnPct" name="Monthly Churn (%)" fill="#DC2626" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <InsufficientDataCard
              title="6. Customer Acquisition & Retention"
              badge="MISSING INPUTS"
              requirement="Requires New Customers Acquired and Monthly Churn (%) inputs."
              actionLabel="Enter customer retention metrics"
              onAction={() => onNavigate('settings')}
            />
          )}

          {/* 7. Marketing & Sales Efficiency */}
          {efficiencyData.length > 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0F172A]">7. Marketing &amp; Sales Efficiency</h4>
                <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#0F172A]">
                  DERIVED EFFICIENCY
                </span>
              </div>
              <p className="mb-3 text-xs text-[#64748B]">S&amp;M Spend % of Revenue compared with Gross Margin (%)</p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={efficiencyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="smPctOfRevenue" name="S&M % of Revenue" fill="#D97706" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="grossMarginPct" name="Gross Margin (%)" fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <InsufficientDataCard
              title="7. Marketing & Sales Efficiency"
              badge="MISSING INPUTS"
              requirement="Requires Total Revenue and Marketing + Sales Spend (> 0) to compute S&M efficiency ratios."
              actionLabel="Enter revenue & spend metrics"
              onAction={() => onNavigate('settings')}
            />
          )}

          {/* 8. Revenue Forecasting (Strictly guarded >= 3 periods) */}
          {forecastSeries ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0F172A]">8. Revenue Forecasting</h4>
                <span className="rounded bg-purple-100 px-2 py-0.5 text-[10px] font-semibold text-purple-900">
                  FORECAST (LINEAR TREND)
                </span>
              </div>
              <p className="mb-3 text-xs text-[#64748B]">
                Actual revenue across {revenueTrendData.length} periods with next-period linear projection ({currency})
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={forecastSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip formatter={(v: any) => formatCurrencyValue(Number(v), currency)} />
                    <Legend />
                    <Line type="monotone" dataKey="actualRevenue" name="Actual Revenue" stroke="#2563EB" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="forecastRevenue" name="Projected Next Period" stroke="#7C3AED" strokeDasharray="5 5" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <InsufficientDataCard
              title="8. Revenue Forecasting"
              badge={`REQUIRES 3+ PERIODS · ${revenueTrendData.length}/3 AVAILABLE`}
              requirement={`Forecasting requires at least 3 historical reporting periods with valid revenue (${revenueTrendData.length}/3 available). ProfitMachines never fabricates projections from insufficient history.`}
              actionLabel="Add more reporting periods"
              onAction={() => onNavigate('settings')}
            />
          )}
        </div>
      </section>

      {/* E. Five Velocity Metrics Summary */}
      {velocitySummaries.length > 0 && (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">
                Five Velocity Metrics Summary ({latestVelocity.reportingPeriod})
              </h3>
              <p className="text-xs text-[#64748B]">
                Traffic, Lead, MQL, and SQL show period-over-period growth; Sales Velocity is measured in {currency}/day.
              </p>
            </div>
            <button
              onClick={() => onNavigate('revenue-intelligence')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Open Full Velocity Analytics <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {velocitySummaries.map((v) => (
              <div key={v.label} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#0F172A]">{v.label}</span>
                  {v.growth !== null &&
                    (v.growth >= 0 ? (
                      <TrendingUp className="h-3.5 w-3.5 text-[#10B981]" />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5 text-[#DC2626]" />
                    ))}
                </div>
                <div className="mt-1.5 text-lg font-bold text-[#0F172A]">
                  {v.val !== null
                    ? v.unit.endsWith('/day')
                      ? `${formatCurrencyValue(v.val, currency)} / day`
                      : Math.round(v.val).toLocaleString()
                    : 'Not provided'}
                </div>
                <div className="mt-0.5 text-[11px] text-[#64748B]">
                  {v.growth !== null
                    ? `${v.growth >= 0 ? '+' : ''}${v.growth}% PoP`
                    : v.unit.endsWith('/day')
                      ? 'Currency per day'
                      : 'No prior baseline'}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Velocity Historical & Funnel Charts */}
      {(velocityHistory.length > 0 || funnelStages.length > 0) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {velocityHistory.length > 0 && (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <h3 className="text-sm font-bold text-[#0F172A]">Velocity Historical Performance</h3>
              <p className="mb-3 text-xs text-[#64748B]">Confirmed reporting periods stored in your workspace</p>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={velocityHistory.map((r) => ({
                      period: r.reportingPeriod,
                      leads: r.currentLeads ?? null,
                      mqls: r.currentMqls ?? null,
                      sqls: r.currentSqls ?? null,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="leads" name="Leads" stroke="#2563EB" strokeWidth={2} />
                    <Line type="monotone" dataKey="mqls" name="MQLs" stroke="#10B981" strokeWidth={2} />
                    <Line type="monotone" dataKey="sqls" name="SQLs" stroke="#0F172A" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {funnelStages.length > 0 && (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <h3 className="text-sm font-bold text-[#0F172A]">
                Revenue Funnel ({latestVelocity?.reportingPeriod || activePeriodLabel})
              </h3>
              <p className="mb-3 text-xs text-[#64748B]">
                Traffic → Leads → MQLs → SQLs → Opportunities → Customers (observed counts only)
              </p>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={funnelStages}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Observed Count" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* G. Validated Business Insights */}
      {insights.length > 0 && (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-2.5">
          <h3 className="text-sm font-bold text-[#0F172A]">Data-Grounded Business Insights</h3>
          <div className="space-y-2">
            {insights.map((ins, i) => (
              <div
                key={i}
                className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                  ins.tone === 'warn'
                    ? 'border-amber-200 bg-amber-50 text-[#0F172A]'
                    : ins.tone === 'good'
                      ? 'border-emerald-200 bg-emerald-50 text-[#0F172A]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]'
                }`}
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                <span>{ins.text}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* F. Recent Activity */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#0F172A]">Recent Workspace Activity &amp; Provenance</h3>
          <button
            onClick={() => onNavigate('tools')}
            className="text-xs font-semibold text-[#2563EB] hover:underline"
          >
            Run Tools &amp; Models →
          </button>
        </div>
        {!workspace?.recentExecutions?.length && !workspace?.documentExtractions?.length && manualHistory.length === 0 ? (
          <p className="text-xs text-[#64748B]">
            No saved tool executions, model runs, or document uploads yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                  <th className="py-2 pr-4">Activity / Period</th>
                  <th className="py-2 pr-4">Output / Status</th>
                  <th className="py-2">Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {manualHistory.slice(-4).reverse().map((m: any, idx: number) => (
                  <tr key={`mh-${m.reportingPeriod}-${idx}`} className="border-b border-[#E2E8F0] last:border-0">
                    <td className="py-2 pr-4 font-semibold text-[#0F172A]">
                      Manual Input · {m.reportingPeriod} ({m.currency})
                    </td>
                    <td className="py-2 pr-4 text-[#10B981]">
                      {m.dataClassification === 'DEMO_DATA' ? 'DEMO_DATA' : m.status || 'CONFIRMED'}
                    </td>
                    <td className="py-2 text-[#64748B]">
                      {m.updatedAt ? new Date(m.updatedAt).toLocaleString() : 'Recent'}
                    </td>
                  </tr>
                ))}
                {(workspace?.recentExecutions || []).slice(0, 8).map((r: any, idx: number) => (
                  <tr key={r.id || idx} className="border-b border-[#E2E8F0] last:border-0">
                    <td className="py-2 pr-4 font-semibold text-[#0F172A]">{r.calculator_name}</td>
                    <td className="py-2 pr-4 text-[#10B981]">
                      {r.calculated_results?.primaryValue || r.calculated_results?.primaryResult?.value || 'Completed'}
                    </td>
                    <td className="py-2 text-[#64748B]">
                      {r.created_at ? new Date(r.created_at).toLocaleString() : 'Recent'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

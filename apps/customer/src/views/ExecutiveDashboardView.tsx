import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Database,
  DollarSign,
  Info,
  Layers,
  Lightbulb,
  Percent,
  RefreshCw,
  Sliders,
  Target,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { CustomerSessionUser } from '../auth/pkceClient';
import { customerFetch } from '../auth/pkceClient';
import { WebsiteTrafficSection } from '../components/WebsiteTrafficSection';
import { DomainChartCard } from '../components/DomainDashboardWidgets';
import { CalculationDetailsModal, ExecutiveDomainSections } from '../components/ExecutiveDomainSections';
import { formatCurrencyValue, getCurrencySymbol, SUPPORTED_CURRENCIES } from '../lib/currency';
import { computeExecutiveOverviewState } from '../lib/executiveAnalyticsEngine';
import { getMetricCalculationDetail } from '../lib/metricRegistry';
import {
  DEFAULT_REPORTING_FILTER,
  filterRecordsByWindow,
  MetricNature,
  REPORTING_PERIOD_OPTIONS,
  ReportingPeriodFilterState,
  ReportingPeriodPreset,
  resolveReportingWindow,
  validateCustomDateRange,
} from '../lib/reportingPeriod';

interface Props {
  user: CustomerSessionUser;
  workspace: any;
  velocityHistory: any[];
  reportingPeriod: string;
  setReportingPeriod: (v: string) => void;
  dateFilter?: ReportingPeriodFilterState;
  setDateFilter?: (v: ReportingPeriodFilterState) => void;
  currency: string;
  setCurrency: (v: string) => void;
  onNavigate: (tab: string) => void;
  onRefresh?: () => void;
}

const CHART_COLORS = ['#2563EB', '#10B981', '#0F172A', '#F59E0B', '#64748B'];

function growthPct(prev: number | null | undefined, curr: number | null | undefined): number | null {
  if (prev === null || prev === undefined || curr === null || curr === undefined || prev === 0) return null;
  return Number((((curr - prev) / prev) * 100).toFixed(1));
}

function MiniSparkline({ data, color = '#2563EB' }: { data: Array<{ v: number }>; color?: string }) {
  if (data.length < 2) {
    return <div className="mt-2 h-8 flex items-center text-[10px] text-[#94A3B8]">Single-period snapshot</div>;
  }
  const gradId = `spark-${color.replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <div className="mt-2 h-8 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 2 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.28} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="v"
            stroke={color}
            strokeWidth={2}
            fill={`url(#${gradId})`}
            dot={(props: any) => {
              if (props.index !== data.length - 1) return <g key={props.index} />;
              return <circle key={props.index} cx={props.cx} cy={props.cy} r={3} fill={color} stroke="#FFFFFF" strokeWidth={1.5} />;
            }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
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
    <div className="pm-card flex flex-col justify-between">
      <div>
        <div className="pm-card-header flex items-center justify-between gap-2">
          <h4 className="flex items-center gap-2 text-sm font-bold text-white">
            <BarChart3 className="h-4 w-4 text-[#A5B4FC]" />
            <span>{title}</span>
          </h4>
          <span className="pm-card-badge shrink-0">{badge}</span>
        </div>
        <div className="p-5">
          <div className="flex items-start gap-2.5 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" />
            <span>{requirement}</span>
          </div>
          {actionLabel && onAction && (
            <button type="button" onClick={onAction} className="mt-3 text-left text-xs font-semibold text-[#4F46E5] hover:underline">
              {actionLabel} →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function ExecutiveDashboardView({
  user,
  workspace,
  velocityHistory,
  reportingPeriod,
  setReportingPeriod,
  dateFilter,
  setDateFilter,
  currency,
  setCurrency,
  onNavigate,
  onRefresh,
}: Props) {
  const [localFilter, setLocalFilter] = useState<ReportingPeriodFilterState>(DEFAULT_REPORTING_FILTER);
  const activeFilter = dateFilter ?? localFilter;
  const updateFilter = setDateFilter ?? setLocalFilter;

  const resolvedWindow = useMemo(() => resolveReportingWindow(activeFilter), [activeFilter]);
  const customRangeCheck = useMemo(
    () =>
      activeFilter.preset === 'custom'
        ? validateCustomDateRange(activeFilter.customStart, activeFilter.customEnd)
        : { valid: true, error: null },
    [activeFilter]
  );
  const allManualHistory: any[] = Array.isArray(workspace?.manualHistory) ? workspace.manualHistory : [];
  const standardEntities: any[] = Array.isArray(workspace?.standardEntities) ? workspace.standardEntities : [];
  const analytics = useMemo(
    () =>
      computeExecutiveOverviewState({
        manualHistory: allManualHistory,
        velocityHistory,
        standardEntities,
        resolvedWindow,
        currency,
      }),
    [allManualHistory, velocityHistory, standardEntities, resolvedWindow, currency]
  );
  const manualHistory = useMemo(
    () => filterRecordsByWindow(allManualHistory, resolvedWindow.startDate, resolvedWindow.endDate),
    [allManualHistory, resolvedWindow.startDate, resolvedWindow.endDate]
  );
  const filteredVelocityHistory = useMemo(
    () => filterRecordsByWindow(velocityHistory, resolvedWindow.startDate, resolvedWindow.endDate),
    [velocityHistory, resolvedWindow.startDate, resolvedWindow.endDate]
  );

  const activeRecord =
    manualHistory.length > 0
      ? manualHistory[manualHistory.length - 1]
      : activeFilter.preset === 'all_time' && allManualHistory.length === 0
        ? workspace?.manualInput || null
        : null;
  const metrics = activeRecord?.metrics || {};
  const availableKeys = Object.keys(metrics).filter((k) => typeof metrics[k] === 'number');

  const [roleKey, setRoleKey] = useState<string>('ceo');
  const [inspectMetricId, setInspectMetricId] = useState<string | null>(null);
  const [rolePayload, setRolePayload] = useState<any>(null);
  const [roleLoading, setRoleLoading] = useState<boolean>(false);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [revIntelSummary, setRevIntelSummary] = useState<any>(null);
  const [drilldownKpi, setDrilldownKpi] = useState<{
    label: string;
    value: string;
    formula: string;
    source: string;
    period: string;
    classification: string;
  } | null>(null);

  const activePeriodLabel = activeRecord?.reportingPeriod || resolvedWindow.label;
  const activeClassification = activeRecord?.dataClassification === 'DEMO_DATA' ? 'DEMO' : 'ACTUAL';
  const currencySymbol = getCurrencySymbol(currency);

  useEffect(() => {
    let active = true;
    const activePeriod = activeRecord?.reportingPeriod || reportingPeriod;

    if (workspace?.isDemoMode) {
      setRoleLoading(false);
      setRoleError(null);
      const rev = analytics.current.totalRevenue;
      const gm = analytics.current.grossMargin;
      const gp = rev !== null && gm !== null ? Math.round(rev * (gm / 100)) : null;
      const cac = analytics.cohort.cac;
      const ltv = analytics.cohort.ltv;
      const pipe = analytics.snapshot.pipelineValue;
      const cov = analytics.snapshot.pipelineCoverage;
      const wr = analytics.cohort.winRate;
      const ret = analytics.cohort.retentionPct;

      const stageDist: Record<string, number> = {};
      for (const e of standardEntities) {
        if (e.entityType === 'opportunities' && e.payload?.opportunity_stage) {
          const st = String(e.payload.opportunity_stage);
          stageDist[st] = (stageDist[st] || 0) + 1;
        }
      }

      setRolePayload({
        roleLabel: `${roleKey.toUpperCase()} (Demo View)`,
        roleFocus: 'Computed from isolated Vihana Demo Dataset via centralized analytics engine.',
        kpis: [
          {
            id: 'rev',
            name: 'Recognized Revenue',
            formattedValue: rev !== null ? formatCurrencyValue(rev, currency) : 'Data not available',
            status: rev !== null ? 'CALCULATED' : 'MISSING_INPUTS',
            reportingPeriod: activePeriod,
            missingInputs: rev === null ? ['totalRevenue'] : [],
          },
          {
            id: 'gp',
            name: 'Gross Profit',
            formattedValue: gp !== null ? formatCurrencyValue(gp, currency) : 'Data not available',
            status: gp !== null ? 'CALCULATED' : 'MISSING_INPUTS',
            reportingPeriod: activePeriod,
            missingInputs: gp === null ? ['totalRevenue', 'grossMargin'] : [],
          },
          {
            id: 'pipe',
            name: 'Open Pipeline',
            formattedValue: pipe !== null ? formatCurrencyValue(pipe, currency) : 'Data not available',
            status: pipe !== null ? 'CALCULATED' : 'MISSING_INPUTS',
            reportingPeriod: activePeriod,
            missingInputs: pipe === null ? ['pipelineValue'] : [],
          },
          {
            id: 'cov',
            name: 'Pipeline Coverage',
            formattedValue: cov !== null ? `${cov}x` : 'Data not available',
            status: cov !== null ? 'CALCULATED' : 'MISSING_INPUTS',
            reportingPeriod: activePeriod,
            missingInputs: cov === null ? ['pipelineValue', 'totalRevenue'] : [],
          },
          {
            id: 'win',
            name: 'Win Rate',
            formattedValue: wr !== null ? `${wr}%` : 'Data not available',
            status: wr !== null ? 'CALCULATED' : 'MISSING_INPUTS',
            reportingPeriod: activePeriod,
            missingInputs: wr === null ? ['winRate'] : [],
          },
          {
            id: 'ltv_cac',
            name: 'LTV : CAC',
            formattedValue: ltv !== null && cac !== null && cac > 0 ? `${(ltv / cac).toFixed(1)}:1` : 'Data not available',
            status: ltv !== null && cac !== null ? 'CALCULATED' : 'MISSING_INPUTS',
            reportingPeriod: activePeriod,
            missingInputs: ltv === null || cac === null ? ['ltv', 'cac'] : [],
          },
          {
            id: 'ret',
            name: 'Customer Retention',
            formattedValue: ret !== null ? `${ret}%` : 'Data not available',
            status: ret !== null ? 'CALCULATED' : 'MISSING_INPUTS',
            reportingPeriod: activePeriod,
            missingInputs: ret === null ? ['monthlyChurn'] : [],
          },
        ],
      });

      setRevIntelSummary({
        pipelineIntelligence: {
          stageDistribution: stageDist,
        },
      });
      return;
    }

    setRoleLoading(true);
    Promise.all([
      customerFetch(
        `/api/customer?route=role-dashboard&roleKey=${encodeURIComponent(roleKey)}&reportingPeriod=${encodeURIComponent(
          activePeriod
        )}&currency=${encodeURIComponent(currency)}`
      ).then(async (r) => ({ ok: r.ok, json: await r.json() })),
      customerFetch(
        `/api/customer?route=revenue-intelligence-summary&reportingPeriod=${encodeURIComponent(activePeriod)}`
      ).then(async (r) => ({ ok: r.ok, json: await r.json() })),
    ])
      .then(([roleRes, riRes]) => {
        if (!active) return;
        if (!roleRes.ok) {
          setRoleError(roleRes.json.error || 'Role view restricted.');
        } else {
          setRoleError(null);
          setRolePayload(roleRes.json.dashboard);
        }
        if (riRes.ok && riRes.json?.summary) {
          setRevIntelSummary(riRes.json.summary);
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
  }, [roleKey, workspace, activeRecord?.reportingPeriod, reportingPeriod, currency, analytics, standardEntities]);

  const previousPeriodRecord = useMemo(() => {
    if (resolvedWindow.previousStartDate || resolvedWindow.previousEndDate) {
      const prevMatches = filterRecordsByWindow(
        allManualHistory,
        resolvedWindow.previousStartDate,
        resolvedWindow.previousEndDate
      );
      if (prevMatches.length > 0) return prevMatches[prevMatches.length - 1];
    }
    if (allManualHistory.length < 2) return null;
    const idx = allManualHistory.findIndex(
      (h) => String(h.reportingPeriod || '').toLowerCase() === String(activePeriodLabel).toLowerCase()
    );
    if (idx > 0) return allManualHistory[idx - 1];
    if (idx === -1 && allManualHistory.length >= 2) return allManualHistory[allManualHistory.length - 2];
    return null;
  }, [allManualHistory, resolvedWindow.previousStartDate, resolvedWindow.previousEndDate, activePeriodLabel]);

  const prevMetrics = previousPeriodRecord?.metrics || null;
  const latestVelocity =
    filteredVelocityHistory.length > 0 ? filteredVelocityHistory[filteredVelocityHistory.length - 1] : null;
  const hasAnyData = availableKeys.length > 0 || filteredVelocityHistory.length > 0 || manualHistory.length > 0;

  const companyDisplay =
    activeRecord?.companyName ||
    (activeRecord?.dataClassification === 'DEMO_DATA' ? 'Apex Growth Solutions (Demo)' : null) ||
    user.company ||
    'Workspace';
  const lastRefresh = latestVelocity?.updatedAt || activeRecord?.updatedAt || null;

  // Derived Pipeline & Coverage
  const pipelineVal =
    typeof metrics.pipelineValue === 'number'
      ? metrics.pipelineValue
      : typeof metrics.opportunities === 'number' && typeof metrics.acv === 'number'
        ? Math.round(metrics.opportunities * metrics.acv)
        : null;
  const prevPipelineVal =
    typeof prevMetrics?.pipelineValue === 'number'
      ? prevMetrics.pipelineValue
      : typeof prevMetrics?.opportunities === 'number' && typeof prevMetrics?.acv === 'number'
        ? Math.round(prevMetrics.opportunities * prevMetrics.acv)
        : null;
  const pipelineCoverage =
    pipelineVal !== null && typeof metrics.totalRevenue === 'number' && metrics.totalRevenue > 0
      ? Number((pipelineVal / metrics.totalRevenue).toFixed(2))
      : null;
  const prevCoverage =
    prevPipelineVal !== null && typeof prevMetrics?.totalRevenue === 'number' && prevMetrics.totalRevenue > 0
      ? Number((prevPipelineVal / prevMetrics.totalRevenue).toFixed(2))
      : null;
  const retentionPct =
    typeof metrics.monthlyChurn === 'number' ? Number((100 - metrics.monthlyChurn).toFixed(1)) : null;
  const prevRetentionPct =
    typeof prevMetrics?.monthlyChurn === 'number' ? Number((100 - prevMetrics.monthlyChurn).toFixed(1)) : null;

  const effectiveRev = analytics.current.totalRevenue ?? (typeof metrics.totalRevenue === 'number' ? metrics.totalRevenue : null);
  const effectivePipe = analytics.snapshot.pipelineValue ?? pipelineVal;
  const effectiveCov = analytics.snapshot.pipelineCoverage ?? pipelineCoverage;
  const effectiveWinRate = analytics.cohort.winRate ?? (typeof metrics.winRate === 'number' ? metrics.winRate : null);

  // Six Executive KPI Cards
  const sixKpiCards: Array<{
    id: string;
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    nature: MetricNature;
    value: string;
    delta: number | null;
    subtitle: string;
    formula: string;
    spark: Array<{ v: number }>;
    color: string;
  }> = [
    {
      id: 'rev',
      title: 'Revenue Performance',
      icon: DollarSign,
      nature: 'PERIOD',
      value: effectiveRev !== null ? formatCurrencyValue(effectiveRev, currency) : 'Data not available',
      delta: analytics.deltas.totalRevenue ?? growthPct(prevMetrics?.totalRevenue, metrics.totalRevenue),
      subtitle: resolvedWindow.previousLabel ? `vs ${resolvedWindow.previousLabel}` : activePeriodLabel,
      formula: 'Confirmed revenue recognized in reporting period.',
      spark: analytics.revenueTrendSeries.map((r) => ({ v: r.revenue })),
      color: '#2563EB',
    },
    {
      id: 'pipe',
      title: 'Pipeline Value',
      icon: Target,
      nature: 'SNAPSHOT',
      value: effectivePipe !== null ? formatCurrencyValue(effectivePipe, currency) : 'Data not available',
      delta: analytics.deltas.pipelineValue ?? growthPct(prevPipelineVal, pipelineVal),
      subtitle: typeof metrics.pipelineValue === 'number' ? 'CRM open pipeline' : 'ESTIMATE (Opp × ACV)',
      formula: typeof metrics.pipelineValue === 'number' ? 'Confirmed open pipeline.' : 'Qualified Opportunities × ACV.',
      spark: manualHistory
        .filter((r) => typeof r.metrics?.opportunities === 'number' && typeof r.metrics?.acv === 'number')
        .map((r) => ({ v: r.metrics.opportunities * r.metrics.acv })),
      color: '#2563EB',
    },
    {
      id: 'cov',
      title: 'Pipeline Coverage',
      icon: Layers,
      nature: 'SNAPSHOT',
      value: effectiveCov !== null ? `${effectiveCov}x` : 'Data not available',
      delta: analytics.deltas.pipelineCoverage ?? growthPct(prevCoverage, pipelineCoverage),
      subtitle: 'Pipeline ÷ Revenue ratio',
      formula: 'Active/Estimated Pipeline Value ÷ Confirmed Period Revenue.',
      spark: manualHistory
        .filter((r) => typeof r.metrics?.opportunities === 'number' && typeof r.metrics?.acv === 'number' && r.metrics?.totalRevenue > 0)
        .map((r) => ({ v: (r.metrics.opportunities * r.metrics.acv) / r.metrics.totalRevenue })),
      color: '#10B981',
    },
    {
      id: 'fcst',
      title: 'Forecast Accuracy',
      icon: CheckCircle2,
      nature: 'COHORT',
      value: 'Data not available',
      delta: null,
      subtitle: 'Requires prior forecast vs actual',
      formula: '1 − |Actual − Forecast| / Actual for a completed period.',
      spark: [],
      color: '#64748B',
    },
    {
      id: 'conv',
      title: 'Sales Conversion',
      icon: Percent,
      nature: 'COHORT',
      value: effectiveWinRate !== null ? `${effectiveWinRate}%` : 'Data not available',
      delta: analytics.deltas.winRate ?? growthPct(prevMetrics?.winRate, metrics.winRate),
      subtitle: typeof metrics.opportunities === 'number' ? `${metrics.opportunities} qualified opps` : 'Eligible opportunity cohort',
      formula: '(Won Deals / Qualified Opportunities) × 100.',
      spark: manualHistory.filter((r) => typeof r.metrics?.winRate === 'number').map((r) => ({ v: r.metrics.winRate })),
      color: '#10B981',
    },
    {
      id: 'ret',
      title: 'Customer Retention',
      icon: Users,
      nature: 'COHORT',
      value: retentionPct !== null ? `${retentionPct}%` : 'Data not available',
      delta: growthPct(prevRetentionPct, retentionPct),
      subtitle: typeof metrics.monthlyChurn === 'number' ? `Implied (100% − ${metrics.monthlyChurn}% churn)` : 'Requires churn/cohort input',
      formula: '100% − Monthly Churn % (derived until cohort renewal matrix is connected).',
      spark: manualHistory
        .filter((r) => typeof r.metrics?.monthlyChurn === 'number')
        .map((r) => ({ v: 100 - r.metrics.monthlyChurn })),
      color: '#10B981',
    },
  ];

  // Row 1 Chart A: Revenue Performance Trend (dynamic granularity across manual + Google Sheets)
  const revenueTrendData = analytics.revenueTrendSeries;

  // Row 1 Chart B: Pipeline Distribution (from date-filtered CRM entities or revenueIntelligenceSummary)
  const pipelineDistributionData = useMemo(() => {
    if (analytics.pipelineDistribution.length > 0) return analytics.pipelineDistribution;
    const dist = revIntelSummary?.pipelineIntelligence?.stageDistribution || {};
    return Object.entries(dist)
      .filter(([, count]) => Number(count) > 0)
      .map(([name, value]) => ({ name, value: Number(value) }));
  }, [analytics.pipelineDistribution, revIntelSummary]);

  // Row 1 Chart C: Sales Conversion Funnel (Leads -> Qualified -> Opportunities -> Proposal -> Won)
  const salesFunnelRows = useMemo(() => {
    const stageDist = revIntelSummary?.pipelineIntelligence?.stageDistribution || {};
    const proposalCount = typeof stageDist.Proposal === 'number' ? stageDist.Proposal : null;
    const leads = typeof latestVelocity?.currentLeads === 'number' ? latestVelocity.currentLeads : null;
    const qualified =
      typeof latestVelocity?.currentSqls === 'number'
        ? latestVelocity.currentSqls
        : typeof latestVelocity?.currentMqls === 'number'
          ? latestVelocity.currentMqls
          : null;
    const opps =
      typeof metrics.opportunities === 'number'
        ? metrics.opportunities
        : typeof latestVelocity?.qualifiedOpportunities === 'number'
          ? latestVelocity.qualifiedOpportunities
          : null;
    const won = typeof metrics.newCustomers === 'number' ? metrics.newCustomers : null;
    return [
      { stage: 'Leads', count: leads },
      { stage: 'Qualified', count: qualified },
      { stage: 'Opportunities', count: opps },
      { stage: 'Proposal', count: proposalCount },
      { stage: 'Won', count: won },
    ];
  }, [revIntelSummary, latestVelocity, metrics]);

  // Row 2 Section A: Five Velocity Summaries
  const velocitySummaries = latestVelocity
    ? [
        { label: 'Traffic', val: latestVelocity.currentVisitors ?? null, growth: growthPct(latestVelocity.previousVisitors, latestVelocity.currentVisitors), unit: 'visitors' },
        { label: 'Leads', val: latestVelocity.currentLeads ?? null, growth: growthPct(latestVelocity.previousLeads, latestVelocity.currentLeads), unit: 'leads' },
        { label: 'MQL', val: latestVelocity.currentMqls ?? null, growth: growthPct(latestVelocity.previousMqls, latestVelocity.currentMqls), unit: 'MQLs' },
        { label: 'SQL', val: latestVelocity.currentSqls ?? null, growth: growthPct(latestVelocity.previousSqls, latestVelocity.currentSqls), unit: 'SQLs' },
        { label: 'Sales / Day', val: latestVelocity.dailySalesVelocity ?? null, growth: null, unit: `${currency}/day` },
      ]
    : [];

  // Row 2 Section C: Quarterly Business Performance Overview (Q1-Q4 where records exist)
  const quarterlyPerformance = useMemo(() => {
    const qMap = new Map<string, { quarter: string; revenue: number; pipeline: number }>();
    for (const r of manualHistory) {
      const p = String(r.reportingPeriod || '').toLowerCase();
      let q = '';
      if (p.includes('jan') || p.includes('feb') || p.includes('mar') || p.startsWith('q1')) q = 'Q1';
      else if (p.includes('apr') || p.includes('may') || p.includes('jun') || p.startsWith('q2')) q = 'Q2';
      else if (p.includes('jul') || p.includes('aug') || p.includes('sep') || p.startsWith('q3')) q = 'Q3';
      else if (p.includes('oct') || p.includes('nov') || p.includes('dec') || p.startsWith('q4')) q = 'Q4';
      if (!q) continue;
      const rev = typeof r.metrics?.totalRevenue === 'number' ? r.metrics.totalRevenue : 0;
      const pip =
        typeof r.metrics?.pipelineValue === 'number'
          ? r.metrics.pipelineValue
          : typeof r.metrics?.opportunities === 'number' && typeof r.metrics?.acv === 'number'
            ? r.metrics.opportunities * r.metrics.acv
            : 0;
      const cur = qMap.get(q) || { quarter: q, revenue: 0, pipeline: 0 };
      cur.revenue += rev;
      cur.pipeline = Math.max(cur.pipeline, pip);
      qMap.set(q, cur);
    }
    return Array.from(qMap.values());
  }, [manualHistory]);

  // Customer & Revenue Performance: CAC vs LTV + Revenue vs Spend (driven by central analytics engine: Sheets + Manual)
  const cacLtvComputed = useMemo(() => {
    if (analytics.cohort.cac !== null && analytics.cohort.ltv !== null && analytics.cacLtvSeries.length > 0) {
      return {
        available: true as const,
        cac: analytics.cohort.cac,
        ltv: analytics.cohort.ltv,
        ratio: analytics.cohort.ltvCacRatio,
        chartData: analytics.cacLtvSeries,
      };
    }
    const missing: string[] = [];
    if (analytics.current.salesMarketingSpend === null) missing.push('Marketing & Sales Spend');
    if (analytics.current.newCustomers === null || analytics.current.newCustomers <= 0) missing.push('New Customers (> 0)');
    if (analytics.current.arpaMonthly === null) missing.push('Monthly ARPA');
    if (analytics.current.grossMargin === null) missing.push('Gross Margin (%)');
    if (analytics.current.monthlyChurn === null || analytics.current.monthlyChurn <= 0) missing.push('Monthly Churn (> 0%)');
    return { available: false as const, missing };
  }, [analytics]);

  const revVsSpendData = analytics.revVsSpendSeries;

  // Key Insight Banner text (strictly grounded in verified data)
  const keyInsightText = useMemo(() => {
    const revDelta = growthPct(prevMetrics?.totalRevenue, metrics.totalRevenue);
    if (revDelta !== null && previousPeriodRecord) {
      return `Revenue ${revDelta >= 0 ? 'increased' : 'decreased'} by ${Math.abs(revDelta)}% in ${activePeriodLabel} (${formatCurrencyValue(
        metrics.totalRevenue,
        currency
      )}) compared with ${previousPeriodRecord.reportingPeriod} (${formatCurrencyValue(prevMetrics.totalRevenue, currency)})${
        cacLtvComputed.available && cacLtvComputed.ratio ? `, with an LTV:CAC ratio of ${cacLtvComputed.ratio}:1.` : '.'
      }`;
    }
    if (typeof metrics.totalRevenue === 'number') {
      return `Confirmed ${formatCurrencyValue(metrics.totalRevenue, currency)} in ${activePeriodLabel}. Add a comparable historical period to unlock period-over-period revenue trend insights.`;
    }
    return 'Connect Google Sheets, Zoho CRM, or confirm manual business metrics in Settings to generate data-grounded executive insights.';
  }, [prevMetrics, metrics, previousPeriodRecord, activePeriodLabel, currency, cacLtvComputed]);

  return (
    <div className="space-y-5">
      {/* 1. Executive Overview Hero Banner (Deep Navy Gradient) */}
      <section className="pm-hero-banner relative overflow-hidden px-6 py-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-52 w-80 rounded-full opacity-30"
          style={{
            background: 'radial-gradient(circle, rgba(22, 185, 213, 0.85) 0%, rgba(16, 185, 129, 0.45) 45%, rgba(6, 26, 53, 0) 75%)',
          }}
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-block rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#A5B4FC]">
              WELCOME TO PROFITMACHINES
            </span>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
              <h2 className="text-2xl font-bold tracking-tight text-white">Executive Overview</h2>
              <span className="hidden h-5 w-px bg-white/25 sm:inline-block" />
              <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                <Building2 className="h-3 w-3 text-[#A5B4FC]" /> {companyDisplay}
              </span>
              {activeRecord?.dataClassification === 'DEMO_DATA' && (
                <span className="rounded-full bg-[#F59E0B] px-2.5 py-0.5 text-[10px] font-bold text-[#061A35]">
                  DEMO DATASET
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-200/90">Turn insights into measurable revenue growth.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              aria-label="Overview currency"
              className="rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-xs focus:outline-none"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code} className="text-[#0F172A]">
                  {c.label}
                </option>
              ))}
            </select>
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#A5B4FC]" /> Refresh
              </button>
            )}
            <span className="text-[11px] text-slate-200/90">
              Last Updated: {lastRefresh ? new Date(lastRefresh).toLocaleString() : 'No data yet'}
            </span>
          </div>
        </div>
      </section>

      {/* 2. Global Reporting Period Filter (Directly Below Title & Above All KPIs) */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white px-5 py-3.5 shadow-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs font-bold text-[#0F172A]">Reporting Period:</label>
            <select
              value={activeFilter.preset}
              onChange={(e) => updateFilter({ ...activeFilter, preset: e.target.value as ReportingPeriodPreset })}
              aria-label="Global reporting period filter"
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A]"
            >
              {REPORTING_PERIOD_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {activeFilter.preset === 'custom' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="date"
                  value={activeFilter.customStart}
                  onChange={(e) => updateFilter({ ...activeFilter, customStart: e.target.value })}
                  aria-label="Custom start date"
                  className="rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 text-xs text-[#0F172A]"
                />
                <span className="text-xs text-[#64748B]">to</span>
                <input
                  type="date"
                  value={activeFilter.customEnd}
                  onChange={(e) => updateFilter({ ...activeFilter, customEnd: e.target.value })}
                  aria-label="Custom end date"
                  className="rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 text-xs text-[#0F172A]"
                />
              </div>
            )}
            {resolvedWindow.isPartial && resolvedWindow.partialTag && (
              <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-bold text-[#2563EB]">
                {resolvedWindow.partialTag}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
            <span>
              <strong className="text-[#0F172A]">Window:</strong>{' '}
              {resolvedWindow.startDate ? `${resolvedWindow.startDate} → ${resolvedWindow.endDate}` : `All Time (to ${resolvedWindow.endDate})`}
            </span>
            <button
              type="button"
              onClick={() => {
                updateFilter(DEFAULT_REPORTING_FILTER);
                setReportingPeriod('Current Period');
              }}
              className="rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] px-2.5 py-1 text-xs font-medium text-[#0F172A] hover:bg-[#E2E8F0]"
            >
              Reset to Default
            </button>
          </div>
        </div>

        {!customRangeCheck.valid && customRangeCheck.error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-[#DC2626]">
            {customRangeCheck.error}
          </div>
        )}

        {!analytics.hasAnyData && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            No confirmed records match the selected date window ({resolvedWindow.label}). Select <strong>All Time</strong> or connect Google Sheets.
          </div>
        )}
      </section>

      {/* 3. Four Primary Executive KPI Cards (One Horizontal Row on Desktop) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {sixKpiCards
          .filter((c) => ['rev', 'pipe', 'cov', 'conv'].includes(c.id))
          .map((card) => {
            const Icon = card.icon;
            const styleMap: Record<string, { iconBg: string; iconText: string; badgeBg: string; badgeText: string; spark: string }> = {
              rev: { iconBg: 'bg-[#EEF2FF]', iconText: 'text-[#4F46E5]', badgeBg: 'bg-[#EEF2FF]', badgeText: 'text-[#4F46E5]', spark: '#4F46E5' },
              pipe: { iconBg: 'bg-[#F3E8FF]', iconText: 'text-[#7C3AED]', badgeBg: 'bg-[#F3E8FF]', badgeText: 'text-[#7C3AED]', spark: '#7C3AED' },
              cov: { iconBg: 'bg-[#ECFDF5]', iconText: 'text-[#10B981]', badgeBg: 'bg-[#ECFDF5]', badgeText: 'text-[#059669]', spark: '#10B981' },
              conv: { iconBg: 'bg-[#FEF3C7]', iconText: 'text-[#D97706]', badgeBg: 'bg-[#FEF3C7]', badgeText: 'text-[#B45309]', spark: '#F59E0B' },
            };
            const st = styleMap[card.id] || styleMap.rev;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() =>
                  setDrilldownKpi({
                    label: card.title,
                    value: card.value,
                    formula: card.formula,
                    source: activeRecord?.source || 'Workspace',
                    period: activePeriodLabel,
                    classification: `${card.nature} · ${activeClassification}`,
                  })
                }
                className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 text-left shadow-xs transition hover:border-[#4F46E5] hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${st.iconBg} ${st.iconText}`}>
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <div className="text-[11.5px] font-medium text-[#64748B]">{card.title}</div>
                        <div className={`text-xl font-bold tracking-tight ${card.value === 'Data not available' ? 'text-[#94A3B8]' : 'text-[#0F172A]'}`}>
                          {card.value}
                        </div>
                      </div>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold ${st.badgeBg} ${st.badgeText}`}>
                      {card.nature}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5 pl-12 text-[11px]">
                    {card.delta !== null ? (
                      <span className={card.delta >= 0 ? 'font-bold text-[#10B981]' : 'font-bold text-[#DC2626]'}>
                        {card.delta >= 0 ? '↗ +' : '↘ '}
                        {card.delta}%
                      </span>
                    ) : null}
                    <span className="truncate text-[#64748B]">{card.subtitle}</span>
                  </div>
                </div>
                <MiniSparkline data={card.spark} color={st.spark} />
              </button>
            );
          })}
      </section>

      {drilldownKpi && (
        <section className="flex items-start justify-between gap-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 text-xs">
          <div>
            <div className="font-bold text-[#020617]">
              KPI Drill-Down: {drilldownKpi.label} ({drilldownKpi.value})
            </div>
            <p className="mt-1 text-[#0F172A]">
              <strong>Methodology:</strong> {drilldownKpi.formula}
            </p>
            <p className="mt-0.5 text-[#64748B]">
              <strong>Source:</strong> {drilldownKpi.source} · <strong>Period:</strong> {drilldownKpi.period} ·{' '}
              <strong>Type:</strong> {drilldownKpi.classification}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDrilldownKpi(null)}
            className="rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A]"
          >
            Close
          </button>
        </section>
      )}

      {/* 4. First Chart Row — Three Columns with Dark Navy Headers */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Chart A: Revenue Performance Trend */}
        {revenueTrendData.length >= 2 ? (
          <div className="pm-card">
            <div className="pm-card-header flex items-center justify-between gap-2">
              <div>
                <h4 className="flex items-center gap-2 text-sm font-bold text-white">
                  <BarChart3 className="h-4 w-4 text-[#A5B4FC]" />
                  Revenue Performance Trend
                </h4>
                <p className="mt-0.5 text-[11px] text-slate-300">Confirmed revenue ({currency}) &amp; gross margin (%)</p>
              </div>
              <span className="pm-card-badge shrink-0">{revenueTrendData.length} Periods</span>
            </div>
            <div className="p-4">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={revenueTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fontSize: 10, fill: '#64748B' }} />
                    <YAxis yAxisId="curr" tick={{ fontSize: 10, fill: '#64748B' }} />
                    <YAxis yAxisId="pct" orientation="right" domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748B' }} unit="%" />
                    <Tooltip formatter={(v: any, name: any) => (String(name).includes('%') ? `${v}%` : formatCurrencyValue(Number(v), currency))} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Line yAxisId="curr" type="monotone" dataKey="revenue" name={`Revenue (${currencySymbol})`} stroke="#4F46E5" strokeWidth={2.5} dot={{ r: 4 }} />
                    <Line yAxisId="pct" type="monotone" dataKey="grossMargin" name="Gross Margin (%)" stroke="#10B981" strokeWidth={2.2} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        ) : (
          <InsufficientDataCard
            title="Revenue Performance Trend"
            badge="Requires 2+ Periods"
            requirement={`Currently ${revenueTrendData.length} revenue period in active window. Store 2+ periods to plot a genuine trend.`}
            actionLabel="Add reporting period"
            onAction={() => onNavigate('settings')}
          />
        )}

        {/* Chart B: Pipeline Distribution (Donut) */}
        {pipelineDistributionData.length > 0 ? (
          <div className="pm-card">
            <div className="pm-card-header flex items-center justify-between gap-2">
              <div>
                <h4 className="flex items-center gap-2 text-sm font-bold text-white">
                  <Target className="h-4 w-4 text-[#A5B4FC]" />
                  Pipeline Distribution
                </h4>
                <p className="mt-0.5 text-[11px] text-slate-300">
                  Total: {pipelineVal !== null ? formatCurrencyValue(pipelineVal, currency) : 'N/A'}
                </p>
              </div>
              <span className="pm-card-badge shrink-0">CRM Stages</span>
            </div>
            <div className="p-4">
              <div className="relative h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pipelineDistributionData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={2}>
                      {pipelineDistributionData.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-6 text-center">
                  <span className="text-base font-bold text-[#0F172A]">
                    {pipelineCoverage !== null ? `${pipelineCoverage}x` : formatCurrencyValue(pipelineVal || 0, currency)}
                  </span>
                  <span className="text-[10px] font-medium text-[#64748B]">
                    {pipelineCoverage !== null ? 'Coverage' : 'Pipeline'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <InsufficientDataCard
            title="Pipeline Distribution"
            badge="Data Not Available"
            requirement="Stage-level pipeline donut requires CRM opportunity stage records (Discovery, Qualified, Proposal, Negotiation) via Zoho, Salesforce, or Pipedrive."
            actionLabel="Connect CRM"
            onAction={() => onNavigate('integrations/crm')}
          />
        )}

        {/* Chart C: Sales Conversion Funnel */}
        <div className="pm-card">
          <div className="pm-card-header flex items-center justify-between gap-2">
            <div>
              <h4 className="flex items-center gap-2 text-sm font-bold text-white">
                <Layers className="h-4 w-4 text-[#A5B4FC]" />
                Sales Conversion Funnel
              </h4>
              <p className="mt-0.5 text-[11px] text-slate-300">Leads → Qualified → Opportunities → Proposal → Won</p>
            </div>
            <span className="pm-card-badge shrink-0">Actual Counts</span>
          </div>
          <div className="space-y-1.5 p-5">
            {salesFunnelRows.map((row, idx) => {
              const prevCount = idx > 0 ? salesFunnelRows[idx - 1].count : null;
              const conv =
                row.count !== null && prevCount !== null && prevCount > 0
                  ? `${((row.count / prevCount) * 100).toFixed(1)}% conv`
                  : null;
              const funnelPalette = ['#4F46E5', '#6366F1', '#2DD4BF', '#CBD5E1', '#10B981'];
              const topW = Math.max(36, 100 - idx * 14);
              const botW = Math.max(24, 100 - (idx + 1) * 14);
              const topLeft = (100 - topW) / 2;
              const topRight = 100 - topLeft;
              const botLeft = (100 - botW) / 2;
              const botRight = 100 - botLeft;
              return (
                <div key={row.stage} className="grid grid-cols-12 items-center gap-3 text-xs">
                  <div className="col-span-5">
                    <div
                      className="h-7 w-full transition-all"
                      style={{
                        backgroundColor: row.count !== null ? funnelPalette[idx % funnelPalette.length] : '#E2E8F0',
                        clipPath: `polygon(${topLeft}% 0%, ${topRight}% 0%, ${botRight}% 100%, ${botLeft}% 100%)`,
                      }}
                    />
                  </div>
                  <div className="col-span-4 truncate font-semibold text-[#0F172A]">{row.stage}</div>
                  <div className="col-span-3 text-right text-[#64748B]">
                    {row.count !== null ? (
                      <>
                        <strong className="text-[#0F172A]">{row.count.toLocaleString()}</strong>
                        {conv ? <span className="block text-[10px]">{conv}</span> : null}
                      </>
                    ) : (
                      <span className="text-[10px] text-[#94A3B8]">—</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Second Chart Row — Three Columns */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Section A: Five Velocity Metrics */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[#0F172A]">Five Velocity Metrics</h4>
              <button
                type="button"
                onClick={() => onNavigate('revenue-intelligence')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
              >
                View Details <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            <p className="mb-3 text-xs text-[#64748B]">
              {latestVelocity ? `Period: ${latestVelocity.reportingPeriod}` : 'No velocity records in active date window'}
            </p>
            {velocitySummaries.length > 0 ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {velocitySummaries.map((v) => (
                  <div key={v.label} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                    <div className="text-[11px] font-medium text-[#64748B]">{v.label}</div>
                    <div className="mt-1 text-sm font-bold text-[#020617]">
                      {v.val !== null
                        ? v.unit.endsWith('/day')
                          ? `${formatCurrencyValue(v.val, currency)}/d`
                          : Math.round(v.val).toLocaleString()
                        : 'N/A'}
                    </div>
                    {v.growth !== null && (
                      <div className={`text-[10px] font-semibold ${v.growth >= 0 ? 'text-[#10B981]' : 'text-[#DC2626]'}`}>
                        {v.growth >= 0 ? '+' : ''}
                        {v.growth}% PoP
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
                Data not available for the selected date window.
              </div>
            )}
          </div>
        </div>

        {/* Section B: Revenue by Business Segment */}
        <InsufficientDataCard
          title="Revenue by Business Segment"
          badge="DATA NOT AVAILABLE"
          requirement={`Segment breakdown (Enterprise, Mid-Market, SMB) requires account/segment attribution records. Total confirmed revenue: ${
            typeof metrics.totalRevenue === 'number' ? formatCurrencyValue(metrics.totalRevenue, currency) : 'N/A'
          }.`}
          actionLabel="Import CRM accounts"
          onAction={() => onNavigate('integrations')}
        />

        {/* Section C: Business Performance Overview (Quarterly Grouped BarChart) */}
        {quarterlyPerformance.length > 0 ? (
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[#0F172A]">Business Performance Overview</h4>
              <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#2563EB]">QUARTERLY</span>
            </div>
            <p className="mb-3 text-xs text-[#64748B]">Confirmed Revenue vs Pipeline Estimate ({currency})</p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={quarterlyPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="quarter" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                  <Tooltip formatter={(v: any) => formatCurrencyValue(Number(v), currency)} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="revenue" name="Revenue" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pipeline" name="Pipeline (Est.)" fill="#10B981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <InsufficientDataCard
            title="Business Performance Overview"
            badge="NO QUARTERLY DATA"
            requirement="Quarterly Revenue vs Pipeline comparison requires stored monthly or quarterly records in the active date window."
            actionLabel="Enter period metrics"
            onAction={() => onNavigate('settings')}
          />
        )}
      </section>

      {/* 6. Website Traffic & Acquisition Performance (from WEBSITE_TRAFFIC_DATA) */}
      <WebsiteTrafficSection
        analytics={analytics}
        periodLabel={resolvedWindow.label}
        prevPeriodLabel={resolvedWindow.previousLabel}
        onNavigate={onNavigate}
      />

      {/* 7. Commercial Unit Economics & Forecasting */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            id: 'mkt_spend',
            title: 'Marketing Expenditure',
            nature: 'PERIOD' as MetricNature,
            value:
              analytics.current.marketingSpend !== null
                ? formatCurrencyValue(analytics.current.marketingSpend, currency)
                : 'Data not available',
            delta: analytics.deltas.marketingSpend,
            subtitle: resolvedWindow.previousLabel ? `vs ${resolvedWindow.previousLabel}` : resolvedWindow.label,
          },
          {
            id: 'cac',
            title: 'Customer Acquisition Cost',
            nature: 'COHORT' as MetricNature,
            value:
              analytics.cohort.cac !== null
                ? formatCurrencyValue(analytics.cohort.cac, currency)
                : 'Data not available',
            delta: analytics.deltas.cac,
            subtitle: 'S&M Spend ÷ New Customers',
          },
          {
            id: 'ltv',
            title: 'Customer Lifetime Value',
            nature: 'COHORT' as MetricNature,
            value:
              analytics.cohort.ltv !== null
                ? formatCurrencyValue(analytics.cohort.ltv, currency)
                : 'Data not available',
            delta: analytics.deltas.ltv,
            subtitle: analytics.cohort.ltvCacRatio ? `LTV:CAC ${analytics.cohort.ltvCacRatio}:1` : 'ARPA × Margin ÷ Churn',
          },
          {
            id: 'ret',
            title: 'Customer Retention',
            nature: 'COHORT' as MetricNature,
            value:
              analytics.cohort.retentionPct !== null
                ? `${analytics.cohort.retentionPct}%`
                : 'Data not available',
            delta: analytics.deltas.retentionPct,
            subtitle: resolvedWindow.previousLabel ? `vs ${resolvedWindow.previousLabel}` : resolvedWindow.label,
          },
        ].map((card) => (
          <div
            key={card.id}
            className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#64748B]">{card.title}</span>
              <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[9px] font-semibold text-[#64748B]">
                {card.nature}
              </span>
            </div>
            <div
              className={`mt-1.5 text-lg font-bold ${
                card.value === 'Data not available' ? 'text-[#94A3B8]' : 'text-[#020617]'
              }`}
            >
              {card.value}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-[11px]">
              {card.delta !== null && (
                <span className={card.delta >= 0 ? 'font-semibold text-[#10B981]' : 'font-semibold text-[#DC2626]'}>
                  {card.delta >= 0 ? `+${card.delta}%` : `${card.delta}%`}
                </span>
              )}
              <span className="truncate text-[#64748B]">{card.subtitle}</span>
            </div>
          </div>
        ))}
      </section>

      {/* Revenue Forecasting (Anchored to Reporting End Date) */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-[#0F172A]">Revenue Forecasting</h4>
            <p className="text-xs text-[#64748B]">{analytics.forecastNote}</p>
          </div>
          <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[10px] font-semibold text-[#2563EB]">
            ANCHORED TO {resolvedWindow.endDate || 'LATEST'}
          </span>
        </div>
        {analytics.forecastAvailable ? (
          <div className="mt-3 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.forecastSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="period" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                <Tooltip formatter={(v: any) => formatCurrencyValue(Number(v), currency)} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line type="monotone" dataKey="historicalActual" name="Historical Actuals" stroke="#0F172A" strokeWidth={2} connectNulls />
                <Line type="monotone" dataKey="currentActual" name="Current Period Actual" stroke="#2563EB" strokeWidth={2.5} connectNulls />
                <Line type="monotone" dataKey="futureForecast" name="Projected Forecast" stroke="#10B981" strokeDasharray="5 5" strokeWidth={2} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-xs text-[#64748B]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
            <span>{analytics.forecastNote}</span>
          </div>
        )}
      </section>

      {/* 7b. Customer & Revenue Performance (Retention + Forecast + Expenditure + CAC/LTV) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {sixKpiCards
          .filter((c) => ['ret', 'fcst'].includes(c.id))
          .map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() =>
                  setDrilldownKpi({
                    label: card.title,
                    value: card.value,
                    formula: card.formula,
                    source: activeRecord?.source || 'Workspace',
                    period: activePeriodLabel,
                    classification: `${card.nature} · ${activeClassification}`,
                  })
                }
                className="flex items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-4 text-left shadow-xs transition hover:border-[#2563EB]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-xs font-medium text-[#64748B]">{card.title}</div>
                      <div className={`text-lg font-bold ${card.value === 'Data not available' ? 'text-[#94A3B8]' : 'text-[#020617]'}`}>
                        {card.value}
                      </div>
                    </div>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] pl-10">
                    {card.delta !== null ? (
                      <span className={card.delta >= 0 ? 'font-semibold text-[#10B981]' : 'font-semibold text-[#DC2626]'}>
                        {card.delta >= 0 ? '↗ +' : '↘ '}
                        {card.delta}%
                      </span>
                    ) : null}
                    <span className="truncate text-[#64748B]">{card.subtitle}</span>
                  </div>
                </div>
                <div className="w-28 shrink-0">
                  <MiniSparkline data={card.spark} color={card.color} />
                </div>
              </button>
            );
          })}
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {revVsSpendData.length > 0 ? (
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h4 className="text-sm font-bold text-[#0F172A]">Revenue vs. Marketing &amp; Sales Expenditure</h4>
            <p className="mb-3 text-xs text-[#64748B]">Commercial revenue against S&amp;M spend ({currency})</p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revVsSpendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                  <Tooltip formatter={(v: any) => formatCurrencyValue(Number(v), currency)} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="revenue" name="Total Revenue" fill="#0F172A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="marketingSpend" name="Marketing Spend" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="salesSpend" name="Sales Spend" fill="#10B981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <InsufficientDataCard
            title="Revenue vs. Marketing & Sales Expenditure"
            badge="MISSING INPUTS"
            requirement="Requires Total Revenue, Marketing Spend, or Sales Spend in the active window."
            actionLabel="Enter commercial metrics"
            onAction={() => onNavigate('settings')}
          />
        )}

        {cacLtvComputed.available ? (
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[#0F172A]">CAC vs. LTV Comparison ({activePeriodLabel})</h4>
              <span className="rounded bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#047857]">
                LTV:CAC {cacLtvComputed.ratio ?? 'N/A'}:1
              </span>
            </div>
            <p className="mb-3 text-xs text-[#64748B]">
              CAC {formatCurrencyValue(cacLtvComputed.cac, currency)} vs. LTV {formatCurrencyValue(cacLtvComputed.ltv, currency)}
            </p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cacLtvComputed.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                  <Tooltip formatter={(v: any) => formatCurrencyValue(Number(v), currency)} />
                  <Bar dataKey="value" name={`Unit Value (${currencySymbol})`} fill="#10B981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <InsufficientDataCard
            title="CAC vs. LTV Comparison"
            badge="MISSING INPUTS"
            requirement={`Missing required unit-economics inputs: ${cacLtvComputed.missing.join(', ')}.`}
            actionLabel="Complete unit economics"
            onAction={() => onNavigate('settings')}
          />
        )}
      </section>

      {/* Role-Based Executive View (Server-Authorized) */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-3">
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
            <option value="business_analyst">Business Analyst</option>
            <option value="sales_rep">Sales Representative</option>
            <option value="csm">Customer Success Manager</option>
            <option value="website_analyst">Website Analyst</option>
          </select>
        </div>
        {roleLoading && !rolePayload ? (
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#64748B]">Loading persisted executive KPIs...</div>
        ) : roleError ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">{roleError}</div>
        ) : (
          rolePayload?.kpis && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {rolePayload.kpis.map((kpi: any) => (
                <div key={kpi.id} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div className="text-[11px] font-medium text-[#64748B]">{kpi.name}</div>
                  <div className="mt-1 text-base font-bold text-[#0F172A]">{kpi.formattedValue}</div>
                  <div className="mt-0.5 text-[10px] text-[#64748B]">
                    {kpi.status === 'CALCULATED' ? kpi.reportingPeriod : `Missing: ${kpi.missingInputs.join(', ')}`}
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </section>

      {!hasAnyData && (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 text-center shadow-xs">
          <Database className="mx-auto mb-2 h-7 w-7 text-[#2563EB]" />
          <h3 className="text-sm font-bold text-[#0F172A]">No business data available for this selection.</h3>
          <p className="mt-1 text-xs text-[#64748B]">
            Enter manual metrics, upload documents, or connect CRM/Sheets integrations to populate your workspace.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button onClick={() => onNavigate('settings')} className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white">
              <Sliders className="h-3.5 w-3.5" /> Enter Manual Data
            </button>
            <button onClick={() => onNavigate('tools')} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0F172A]">
              <BarChart3 className="h-3.5 w-3.5 text-[#2563EB]" /> Open Tools
            </button>
          </div>
        </section>
      )}

      {/* 7B. Executive Analytical Intelligence (7 Multi-Domain Charts) */}
      {hasAnyData && (
        <section className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <DomainChartCard
              title="Revenue & Profitability Waterfall"
              subtitle="Recognized Revenue → Direct Costs → Gross Profit → Commercial Spend"
              badge="Waterfall"
              type="waterfall"
              currency={currency}
              series={[{ key: 'value', label: 'Amount', isCurrency: true }]}
              emptyHint="Requires totalRevenue and grossMargin in active window."
              data={(() => {
                const rev = analytics.current.totalRevenue;
                const gm = analytics.current.grossMargin;
                const spend = analytics.current.salesMarketingSpend;
                if (rev === null || gm === null) return [];
                const gp = Math.round(rev * (gm / 100));
                const out: any[] = [
                  { name: 'Revenue', value: rev, kind: 'start' },
                  { name: 'Direct Cost', value: -(rev - gp), kind: 'delta' },
                  { name: 'Gross Profit', value: gp, kind: 'total' },
                ];
                if (spend !== null) {
                  out.push({ name: 'Mktg+Sales', value: -spend, kind: 'delta' });
                  out.push({ name: 'Contribution', value: gp - spend, kind: 'total' });
                }
                return out;
              })()}
            />

            <DomainChartCard
              title="Revenue Contribution Treemap"
              subtitle="Deal value & revenue share by Product / Region"
              badge="Treemap"
              type="treemap"
              currency={currency}
              series={[{ key: 'value', label: 'Value', isCurrency: true }]}
              emptyHint="Connect CRM deals or sheets with product_name / region."
              data={(() => {
                const map = new Map<string, number>();
                for (const e of standardEntities) {
                  if (e.entityType !== 'opportunities') continue;
                  const k = String(e.payload?.product_name || e.payload?.region || e.payload?.opportunity_stage || '').trim();
                  const v = Number(e.payload?.deal_value || 0);
                  if (k && v > 0) map.set(k, (map.get(k) || 0) + v);
                }
                return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
              })()}
            />

            <DomainChartCard
              title="Revenue Journey Sankey"
              subtitle="Lead Source → Opportunity Stage / Outcome flow"
              badge="Sankey"
              type="sankey"
              currency={currency}
              series={[{ key: 'value', label: 'Deals' }]}
              emptyHint="Requires CRM opportunities with lead_source and opportunity_stage."
              data={(() => {
                const map = new Map<string, { source: string; target: string; value: number }>();
                for (const e of standardEntities) {
                  if (e.entityType !== 'opportunities') continue;
                  const src = String(e.payload?.lead_source || '').trim();
                  const tgt = String(e.payload?.opportunity_stage || '').trim();
                  if (!src || !tgt) continue;
                  const k = `${src}::${tgt}`;
                  const cur = map.get(k) || { source: src, target: tgt, value: 0 };
                  cur.value += 1;
                  map.set(k, cur);
                }
                return Array.from(map.values());
              })()}
            />

            <DomainChartCard
              title="Customer Cohort Retention Heatmap"
              subtitle="Retention % & Churn % across stored reporting periods"
              badge="Cohort Heatmap"
              type="heatmap"
              currency={currency}
              series={[{ key: 'value', label: 'Rate %' }]}
              emptyHint="Requires monthlyChurn across reporting periods."
              data={(() => {
                const cells: Array<{ row: string; col: string; value: number; displayValue: string }> = [];
                for (const rec of manualHistory.slice(-6)) {
                  const ch = rec.metrics?.monthlyChurn;
                  if (typeof ch !== 'number') continue;
                  const ret = Number((100 - ch).toFixed(1));
                  cells.push({ row: 'Retention %', col: rec.reportingPeriod, value: ret, displayValue: `${ret}%` });
                  cells.push({ row: 'Churn %', col: rec.reportingPeriod, value: ch, displayValue: `${ch}%` });
                }
                return cells;
              })()}
            />

            <DomainChartCard
              title="Revenue Forecast Fan Chart"
              subtitle="Historical actuals + projected confidence band"
              badge="Forecast Fan"
              type="forecast_fan"
              currency={currency}
              series={[{ key: 'actual', label: 'Revenue', isCurrency: true }]}
              emptyHint="Requires 2+ historical revenue periods."
              data={(() => {
                if (revenueTrendData.length < 2) return [];
                const last = revenueTrendData[revenueTrendData.length - 1].revenue;
                const prev = revenueTrendData[revenueTrendData.length - 2].revenue;
                const step = last - prev;
                const spread = Math.max(Math.abs(step) * 0.6, last * 0.08);
                const out = revenueTrendData.map((s) => ({
                  period: s.period,
                  actual: s.revenue as number | null,
                  forecast: null as number | null,
                  low: null as number | null,
                  high: null as number | null,
                }));
                const p1 = Math.max(0, Math.round(last + step));
                const p2 = Math.max(0, Math.round(last + step * 2));
                out.push({ period: 'Next +1', actual: null, forecast: p1, low: Math.max(0, Math.round(p1 - spread)), high: Math.round(p1 + spread) });
                out.push({ period: 'Next +2', actual: null, forecast: p2, low: Math.max(0, Math.round(p2 - spread * 1.4)), high: Math.round(p2 + spread * 1.4) });
                return out;
              })()}
            />

            <DomainChartCard
              title="CLV vs CAC Quadrant"
              subtitle="Period unit economics trajectory (CAC vs LTV)"
              badge="Quadrant"
              type="scatter"
              xLabel="CAC"
              yLabel="LTV"
              currency={currency}
              series={[{ key: 'x', label: 'CAC', isCurrency: true }, { key: 'y', label: 'LTV', isCurrency: true }]}
              emptyHint="Requires spend, newCustomers, arpaMonthly, grossMargin, and monthlyChurn."
              data={(() => {
                const pts: Array<{ name: string; x: number; y: number; z: number }> = [];
                for (const rec of manualHistory) {
                  const m = rec.metrics || {};
                  const sp = (m.marketingSpend ?? 0) + (m.salesSpend ?? 0);
                  if (sp > 0 && m.newCustomers > 0 && m.arpaMonthly > 0 && m.grossMargin > 0 && m.monthlyChurn > 0) {
                    const cacVal = Math.round(sp / m.newCustomers);
                    const ltvVal = Math.round((m.arpaMonthly * (m.grossMargin / 100)) / (m.monthlyChurn / 100));
                    pts.push({ name: rec.reportingPeriod, x: cacVal, y: ltvVal, z: m.totalRevenue || 100 });
                  }
                }
                return pts;
              })()}
            />
          </div>

          <DomainChartCard
            title="Revenue Target Bullet Chart"
            subtitle="Actual Recognized Revenue vs Target Revenue"
            badge="Bullet"
            type="bullet"
            currency={currency}
            series={[{ key: 'actual', label: 'Actual Revenue', isCurrency: true }]}
            emptyHint="Requires totalRevenue and targetRevenue."
            data={(() => {
              const rev = effectiveRev;
              const tgt = typeof metrics.targetRevenue === 'number' ? metrics.targetRevenue : null;
              if (rev === null || tgt === null) return [];
              return [{ label: `${activePeriodLabel} Revenue vs Target`, actual: rev, target: tgt, max: Math.max(rev, tgt) * 1.15 }];
            })()}
          />
        </section>
      )}

      {/* 8. Domain Sections: Marketing, Profitability, Unified Funnel & Data Quality/Integration Status */}
      <ExecutiveDomainSections
        analytics={analytics}
        currency={currency}
        periodLabel={resolvedWindow.label}
        integrations={Array.isArray(workspace?.integrations) ? workspace.integrations : []}
        onNavigate={onNavigate}
        onInspectMetric={(id) => setInspectMetricId(id)}
      />

      {/* 9. Bottom Key Insights & Growth Banner (Matching Reference Layout) */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="pm-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-2 border-b border-[#EEF3FA] pb-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
              <Lightbulb className="h-4 w-4 text-[#4F46E5]" />
              <span>Key Insights</span>
            </h3>
            <span className="text-[11px] font-medium text-[#64748B]">{resolvedWindow.label}</span>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#ECFDF5] text-[#10B981]">
                <TrendingUp className="h-4.5 w-4.5" />
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Revenue Growth</div>
                <div className="text-lg font-bold text-[#0F172A]">
                  {(() => {
                    const d = growthPct(prevMetrics?.totalRevenue, metrics.totalRevenue);
                    return d !== null ? `${d >= 0 ? '+' : ''}${d}%` : '—';
                  })()}
                </div>
                <div className="text-[10px] text-[#64748B]">vs previous period</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F3E8FF] text-[#7C3AED]">
                <Target className="h-4.5 w-4.5" />
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Pipeline Strength</div>
                <div className="text-lg font-bold text-[#0F172A]">
                  {pipelineCoverage !== null ? `${pipelineCoverage}x` : '—'}
                </div>
                <div className="text-[10px] text-[#64748B]">pipeline coverage</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-[#4F46E5]">
                <CheckCircle2 className="h-4.5 w-4.5" />
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Conversion Rate</div>
                <div className="text-lg font-bold text-[#0F172A]">
                  {typeof metrics.winRate === 'number' ? `${metrics.winRate}%` : '—'}
                </div>
                <div className="text-[10px] text-[#64748B]">win rate performance</div>
              </div>
            </div>
          </div>
          <p className="mt-4 rounded-xl bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#334155]">
            {analytics.insights[0] || keyInsightText}
          </p>
        </div>

        <div className="pm-growth-banner flex flex-col justify-between p-6">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-white">
              <TrendingUp className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-lg font-bold text-white">Unlock Greater Growth</h3>
            <p className="mt-1 text-xs text-white/90">
              Explore advanced analytics, AI insights and revenue transformation strategies.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#4F46E5] shadow-sm transition hover:bg-[#EEF2FF]"
            >
              Explore Analytics <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      <CalculationDetailsModal
        detail={
          inspectMetricId
            ? getMetricCalculationDetail(inspectMetricId, analytics, resolvedWindow, currency, lastRefresh)
            : null
        }
        onClose={() => setInspectMetricId(null)}
      />
    </div>
  );
}

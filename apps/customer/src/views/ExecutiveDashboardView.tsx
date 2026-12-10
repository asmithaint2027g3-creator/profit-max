import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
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
  Link2,
  Sliders,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { CustomerSessionUser } from '../auth/pkceClient';
import { customerFetch } from '../auth/pkceClient';

interface Props {
  user: CustomerSessionUser;
  workspace: any;
  velocityHistory: any[];
  reportingPeriod: string;
  setReportingPeriod: (v: string) => void;
  currency: string;
  setCurrency: (v: string) => void;
  onNavigate: (tab: string) => void;
}

const KPI_CATALOG: Array<{ key: string; label: string; format: 'currency' | 'pct' | 'number' | 'days' }> = [
  { key: 'totalRevenue', label: 'Total Revenue', format: 'currency' },
  { key: 'grossMargin', label: 'Contribution / Gross Margin', format: 'pct' },
  { key: 'marketingSpend', label: 'Marketing Spend', format: 'currency' },
  { key: 'salesSpend', label: 'Sales Spend', format: 'currency' },
  { key: 'opportunities', label: 'Qualified Opportunities', format: 'number' },
  { key: 'winRate', label: 'Win Rate', format: 'pct' },
  { key: 'acv', label: 'Average Deal Value (ACV)', format: 'currency' },
  { key: 'cycleDays', label: 'Sales Cycle Length', format: 'days' },
  { key: 'newCustomers', label: 'New Customers Acquired', format: 'number' },
  { key: 'monthlyChurn', label: 'Monthly Churn', format: 'pct' },
];

function formatValue(val: number, fmt: 'currency' | 'pct' | 'number' | 'days', currency: string): string {
  if (fmt === 'currency') {
    const sym = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
    return `${sym}${Math.round(val).toLocaleString('en-US')}`;
  }
  if (fmt === 'pct') return `${val}%`;
  if (fmt === 'days') return `${val} days`;
  return val.toLocaleString('en-US');
}

function growthPct(prev: number | null | undefined, curr: number | null | undefined): number | null {
  if (prev === null || prev === undefined || curr === null || curr === undefined || prev === 0) return null;
  return Number((((curr - prev) / prev) * 100).toFixed(1));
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
}: Props) {
  const metrics = workspace?.manualInput?.metrics || {};
  const availableKeys = Object.keys(metrics).filter((k) => typeof metrics[k] === 'number');
  const missingCatalog = KPI_CATALOG.filter((item) => metrics[item.key] === undefined);

  const [roleKey, setRoleKey] = useState<string>('ceo');
  const [rolePayload, setRolePayload] = useState<any>(null);
  const [roleError, setRoleError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    customerFetch(`/api/customer?route=role-dashboard&roleKey=${encodeURIComponent(roleKey)}`)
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
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [roleKey, workspace]);

  const latestVelocity = velocityHistory.length > 0 ? velocityHistory[velocityHistory.length - 1] : null;
  const hasAnyData = availableKeys.length > 0 || velocityHistory.length > 0;

  const welcomeName = user.fullName || user.userId;
  const companyDisplay = user.company || 'Company not configured';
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
          unit: 'USD/day',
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

  // Validated business insights strictly from observed data
  const insights: Array<{ tone: 'good' | 'warn' | 'info'; text: string }> = [];
  if (latestVelocity) {
    const leadG = growthPct(latestVelocity.previousLeads, latestVelocity.currentLeads);
    if (leadG !== null) {
      insights.push({
        tone: leadG >= 0 ? 'good' : 'warn',
        text: `Lead volume ${leadG >= 0 ? 'increased' : 'decreased'} by ${Math.abs(leadG)}% in ${latestVelocity.reportingPeriod} compared with the previous period.`,
      });
    }
    if (latestVelocity.currentMqls && latestVelocity.currentSqls && latestVelocity.currentMqls > 0) {
      const ratio = ((latestVelocity.currentSqls / latestVelocity.currentMqls) * 100).toFixed(1);
      insights.push({
        tone: 'info',
        text: `Same-period MQL-to-SQL ratio in ${latestVelocity.reportingPeriod} is ${ratio}%.`,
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
          <div className="inline-flex items-center gap-2 rounded-md bg-[#DBEAFE] px-2.5 py-0.5 text-xs font-semibold text-[#172554]">
            <Building2 className="h-3.5 w-3.5 text-[#2563EB]" />
            <span>{companyDisplay}</span>
          </div>
          <h2 className="text-xl font-bold text-[#172554]">
            Welcome back, {welcomeName}
          </h2>
          <p className="text-xs text-[#64748B]">
            Executive Business Overview · Period: {workspace?.manualInput?.reportingPeriod || reportingPeriod} · Last Refresh:{' '}
            {lastRefresh ? new Date(lastRefresh).toLocaleString() : 'No confirmed data yet'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={reportingPeriod}
            onChange={(e) => setReportingPeriod(e.target.value)}
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#172033]"
          >
            <option value="Current Period">Current Period</option>
            <option value="Q4 2026">Q4 2026</option>
            <option value="FY 2026">FY 2026</option>
          </select>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#172033]"
          >
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
          </select>
        </div>
      </section>

      {workspace?.dataQuality && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`rounded-full px-2.5 py-0.5 font-semibold ${
                workspace.dataQuality.freshnessStatus === 'FRESH'
                  ? 'bg-emerald-50 text-[#059669]'
                  : workspace.dataQuality.freshnessStatus === 'STALE'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-slate-100 text-[#64748B]'
              }`}
            >
              Data Quality: {workspace.dataQuality.freshnessStatus}
            </span>
            <span className="font-medium text-[#14284B]">
              Core KPI Completeness: {workspace.dataQuality.completenessPct}% ({workspace.dataQuality.corePresentCount}/
              {workspace.dataQuality.coreCount})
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
            <h3 className="text-sm font-bold text-[#14284B]">
              Role-Based Executive View {rolePayload ? `· ${rolePayload.roleLabel}` : ''}
            </h3>
            <p className="text-xs text-[#64748B]">
              {rolePayload?.roleFocus || 'Role views are enforced server-side against your authorized platform role.'}
            </p>
          </div>
          <select
            value={roleKey}
            onChange={(e) => setRoleKey(e.target.value)}
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#14284B]"
          >
            <option value="ceo">CEO / Founder</option>
            <option value="cfo">CFO</option>
            <option value="cro">CRO</option>
            <option value="cmo">CMO</option>
            <option value="revops">RevOps Leader</option>
            <option value="sales_manager">Sales Manager</option>
          </select>
        </div>
        {roleError ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            {roleError}
          </div>
        ) : (
          rolePayload?.kpis && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {rolePayload.kpis.map((kpi: any) => (
                <div key={kpi.id} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div className="text-[11px] font-medium text-[#64748B]">{kpi.name}</div>
                  <div className="mt-1 text-base font-bold text-[#14284B]">{kpi.formattedValue}</div>
                  <div className="mt-0.5 text-[10px] text-[#64748B]">
                    {kpi.status === 'CALCULATED' ? kpi.reportingPeriod : `Missing: ${kpi.missingInputs.join(', ')}`}
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </section>

      {/* H. Getting Started Panel (Prominent when empty, compact when data exists) */}
      {!hasAnyData ? (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#DBEAFE] text-[#2563EB]">
            <Database className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-bold text-[#172554]">No business data available yet.</h3>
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#172033] hover:bg-[#F8FAFC]"
            >
              <Activity className="h-3.5 w-3.5 text-[#2563EB]" /> Upload Velocity Excel/CSV
            </button>
            <button
              onClick={() => onNavigate('documents')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#172033] hover:bg-[#F8FAFC]"
            >
              <FileText className="h-3.5 w-3.5 text-[#059669]" /> Upload Financial Document
            </button>
            <button
              onClick={() => onNavigate('integrations')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#172033] hover:bg-[#F8FAFC]"
            >
              <Link2 className="h-3.5 w-3.5 text-[#D97706]" /> Connect Integration
            </button>
            <button
              onClick={() => onNavigate('tools')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#172033] hover:bg-[#F8FAFC]"
            >
              <Calculator className="h-3.5 w-3.5 text-[#172554]" /> Explore Business Tools
            </button>
            <button
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#172033] hover:bg-[#F8FAFC]"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[#2563EB]" /> Explore Analytical Models
            </button>
          </div>
        </section>
      ) : (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3">
          <span className="text-xs font-semibold text-[#172554]">Quick Actions:</span>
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
          <h3 className="text-sm font-bold text-[#172554]">Validated Executive KPIs</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {KPI_CATALOG.filter((item) => metrics[item.key] !== undefined).map((item) => (
              <div key={item.key} className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#64748B]">{item.label}</span>
                  <span className="rounded bg-[#DBEAFE] px-2 py-0.5 text-[10px] font-semibold text-[#172554]">
                    ACTUAL
                  </span>
                </div>
                <div className="mt-2 text-2xl font-bold text-[#172033]">
                  {formatValue(metrics[item.key], item.format, currency)}
                </div>
                <div className="mt-1 text-[11px] text-[#64748B]">
                  Period: {workspace?.manualInput?.reportingPeriod || reportingPeriod}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* E. Five Velocity Metrics Summary */}
      {velocitySummaries.length > 0 && (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#172554]">
                Five Velocity Metrics Summary ({latestVelocity.reportingPeriod})
              </h3>
              <p className="text-xs text-[#64748B]">
                Traffic, Lead, MQL, and SQL show period-over-period growth; Sales Velocity is measured in USD/day.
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
                  <span className="text-xs font-semibold text-[#172033]">{v.label}</span>
                  {v.growth !== null &&
                    (v.growth >= 0 ? (
                      <TrendingUp className="h-3.5 w-3.5 text-[#059669]" />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5 text-[#DC2626]" />
                    ))}
                </div>
                <div className="mt-1.5 text-lg font-bold text-[#172554]">
                  {v.val !== null
                    ? v.unit === 'USD/day'
                      ? `$${Math.round(v.val).toLocaleString()} / day`
                      : Math.round(v.val).toLocaleString()
                    : 'Not provided'}
                </div>
                <div className="mt-0.5 text-[11px] text-[#64748B]">
                  {v.growth !== null
                    ? `${v.growth >= 0 ? '+' : ''}${v.growth}% PoP`
                    : v.unit === 'USD/day'
                      ? 'Currency per day'
                      : 'No prior baseline'}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* C & D. Revenue Performance Charts & Funnel */}
      {(velocityHistory.length > 0 || funnelStages.length > 0) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {velocityHistory.length > 0 && (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <h3 className="text-sm font-bold text-[#172554]">Velocity Historical Performance</h3>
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
                    <Line type="monotone" dataKey="mqls" name="MQLs" stroke="#059669" strokeWidth={2} />
                    <Line type="monotone" dataKey="sqls" name="SQLs" stroke="#172554" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {funnelStages.length > 0 && (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <h3 className="text-sm font-bold text-[#172554]">
                Revenue Funnel ({latestVelocity?.reportingPeriod || reportingPeriod})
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
          <h3 className="text-sm font-bold text-[#172554]">Data-Grounded Business Insights</h3>
          <div className="space-y-2">
            {insights.map((ins, i) => (
              <div
                key={i}
                className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                  ins.tone === 'warn'
                    ? 'border-amber-200 bg-amber-50 text-[#172033]'
                    : ins.tone === 'good'
                      ? 'border-emerald-200 bg-emerald-50 text-[#172033]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#172033]'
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
          <h3 className="text-sm font-bold text-[#172554]">Recent Workspace Activity &amp; Provenance</h3>
          <button
            onClick={() => onNavigate('tools')}
            className="text-xs font-semibold text-[#2563EB] hover:underline"
          >
            Run Tools &amp; Models →
          </button>
        </div>
        {!workspace?.recentExecutions?.length && !workspace?.documentExtractions?.length ? (
          <p className="text-xs text-[#64748B]">
            No saved tool executions, model runs, or document uploads yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                  <th className="py-2 pr-4">Activity / Engine</th>
                  <th className="py-2 pr-4">Output / Status</th>
                  <th className="py-2">Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {(workspace?.recentExecutions || []).slice(0, 8).map((r: any, idx: number) => (
                  <tr key={r.id || idx} className="border-b border-[#E2E8F0] last:border-0">
                    <td className="py-2 pr-4 font-semibold text-[#172033]">{r.calculator_name}</td>
                    <td className="py-2 pr-4 text-[#059669]">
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

import React, { useMemo, useState } from 'react';
import {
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
import { AlertTriangle, Info, Layers, ShieldCheck, TrendingUp } from 'lucide-react';
import { CalculationDetailsModal } from '../components/ExecutiveDomainSections';
import { SharedFilterBar } from '../components/SharedFilterBar';
import { WebsiteTrafficSection } from '../components/WebsiteTrafficSection';
import { computeAaarrrAssessment } from '../lib/aaarrrFunnelEngine';
import { formatCurrencyValue } from '../lib/currency';
import { evaluateDomainIntelligence, SharedDomainFilters } from '../lib/domainFilterEngine';
import { getMetricCalculationDetail } from '../lib/metricRegistry';
import { findRouteLabel } from '../lib/navigationSchema';

const PALETTE = ['#2563EB', '#10B981', '#0F172A', '#38BDF8', '#F59E0B', '#64748B'];

function KpiCard({
  label,
  value,
  badge,
  sub,
  onDetails,
}: {
  label: string;
  value: string;
  badge: string;
  sub?: string;
  onDetails?: () => void;
}) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[#64748B]">{label}</span>
          <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[9px] font-bold text-[#64748B]">{badge}</span>
        </div>
        <div className={`mt-1.5 text-lg font-bold ${value === 'Data not available' ? 'text-[#94A3B8]' : 'text-[#020617]'}`}>
          {value}
        </div>
        {sub && <div className="mt-0.5 text-[11px] text-[#64748B]">{sub}</div>}
      </div>
      {onDetails && (
        <button type="button" onClick={onDetails} className="mt-2 text-left text-[11px] font-semibold text-[#2563EB] hover:underline">
          View Calculation Details →
        </button>
      )}
    </div>
  );
}

export function DomainIntelligenceView({
  routeId,
  workspace,
  velocityHistory,
  filters,
  setFilters,
  onNavigate,
}: {
  routeId: string;
  workspace: any;
  velocityHistory: any[];
  filters: SharedDomainFilters;
  setFilters: React.Dispatch<React.SetStateAction<SharedDomainFilters>>;
  onNavigate: (tab: string) => void;
}) {
  const domain: 'crm' | 'marketing' | 'ads' | 'customer' | 'revenue' | 'insights' = routeId.startsWith('crm/')
    ? 'crm'
    : routeId.startsWith('marketing/')
      ? 'marketing'
      : routeId.startsWith('ads/')
        ? 'ads'
        : routeId.startsWith('customer-intel/')
          ? 'customer'
          : routeId.startsWith('revenue-profit/')
            ? 'revenue'
            : 'insights';

  const [inspectMetricId, setInspectMetricId] = useState<string | null>(null);
  const [showDrilldown, setShowDrilldown] = useState(false);

  const evaluation = useMemo(
    () =>
      evaluateDomainIntelligence({
        manualHistory: Array.isArray(workspace?.manualHistory) ? workspace.manualHistory : [],
        velocityHistory: Array.isArray(velocityHistory) ? velocityHistory : [],
        standardEntities: Array.isArray(workspace?.standardEntities) ? workspace.standardEntities : [],
        filters,
        domain,
      }),
    [workspace, velocityHistory, filters, domain]
  );

  const aaarrr = useMemo(
    () =>
      computeAaarrrAssessment({
        manualHistory: Array.isArray(workspace?.manualHistory) ? workspace.manualHistory : [],
        velocityHistory: Array.isArray(velocityHistory) ? velocityHistory : [],
        standardEntities: Array.isArray(workspace?.standardEntities) ? workspace.standardEntities : [],
        resolvedWindow: evaluation.resolvedWindow,
        currency: filters.currency,
      }),
    [workspace, velocityHistory, evaluation.resolvedWindow, filters.currency]
  );

  const { analytics, crm, resolvedWindow } = evaluation;
  const curr = filters.currency;
  const routeTitle = findRouteLabel(routeId);

  return (
    <div className="space-y-5">
      {/* Domain Page Header — Deep Navy Hero Matching Reference */}
      <section
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#0F2C52] px-6 py-5 text-white shadow-md"
        style={{
          background:
            'linear-gradient(110deg, #061A35 0%, #0A2E63 55%, #0F58A8 84%, #109E8C 100%)',
        }}
      >
        <div>
          <span className="inline-block rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7DD3FC]">
            Revenue Intelligence Workspace
          </span>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-white">{routeTitle}</h2>
          <p className="mt-0.5 text-xs text-slate-200">
            Granularity: {analytics.granularity.toUpperCase()} · {evaluation.matchingEntities.length} matching entities in window
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowDrilldown((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
          >
            <Layers className="h-3.5 w-3.5 text-[#7DD3FC]" />
            {showDrilldown ? 'Hide Underlying Records' : `Drill Down (${evaluation.matchingEntities.length})`}
          </button>
        </div>
      </section>

      {/* Shared Filter Bar */}
      <SharedFilterBar domain={domain} filters={filters} setFilters={setFilters} evaluation={evaluation} />

      {/* ── CRM INTELLIGENCE ─────────────────────────────────────────────── */}
      {domain === 'crm' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <KpiCard
              label="Total Leads"
              value={crm.totalLeads !== null ? crm.totalLeads.toLocaleString() : 'Data not available'}
              badge="PERIOD"
            />
            <KpiCard
              label="Qualified Leads"
              value={crm.qualifiedLeads !== null ? crm.qualifiedLeads.toLocaleString() : 'Data not available'}
              badge="COHORT"
              sub={crm.leadConversionRate !== null ? `${crm.leadConversionRate}% lead conv` : undefined}
            />
            <KpiCard
              label="Open Pipeline Value"
              value={crm.openPipelineValue !== null ? formatCurrencyValue(crm.openPipelineValue, curr) : 'Data not available'}
              badge="SNAPSHOT"
              sub={crm.openOpportunities !== null ? `${crm.openOpportunities} open opps` : undefined}
              onDetails={() => setInspectMetricId('pipeline_value')}
            />
            <KpiCard
              label="Win Rate"
              value={crm.winRate !== null ? `${crm.winRate}%` : 'Data not available'}
              badge="COHORT"
              sub={crm.lossRate !== null ? `Loss rate: ${crm.lossRate}%` : undefined}
              onDetails={() => setInspectMetricId('win_rate')}
            />
            <KpiCard
              label="Average Deal Value"
              value={crm.avgDealValue !== null ? formatCurrencyValue(crm.avgDealValue, curr) : 'Data not available'}
              badge="COHORT"
              sub={crm.avgSalesCycle !== null ? `Avg cycle: ${crm.avgSalesCycle}d` : undefined}
            />
            <KpiCard
              label="Sales Velocity"
              value={crm.salesVelocity !== null ? `${formatCurrencyValue(crm.salesVelocity, curr)}/day` : 'Data not available'}
              badge="COHORT"
              sub="(Opps × ACV × Win%) ÷ Cycle"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Stage Distribution */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
              <h3 className="text-sm font-bold text-[#0F172A]">Pipeline Stage Distribution</h3>
              <p className="mb-3 text-xs text-[#64748B]">Open &amp; active CRM stages in {resolvedWindow.label}</p>
              {crm.stageDistribution.length > 0 ? (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={crm.stageDistribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748B' }} />
                      <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="count" name="Deals" fill="#2563EB" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="value" name={`Value (${curr})`} fill="#10B981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
                  No CRM opportunity stage records in this window. Connect Zoho/Salesforce/HubSpot or a CRM Google Sheet.
                </div>
              )}
            </div>

            {/* Lead Source / Salesperson Performance */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
              <h3 className="text-sm font-bold text-[#0F172A]">
                {routeId.includes('lead-source') ? 'Lead Source Performance' : 'Salesperson & Team Performance'}
              </h3>
              <p className="mb-3 text-xs text-[#64748B]">Attributed pipeline &amp; deal counts</p>
              {(routeId.includes('lead-source') ? crm.leadSourcePerformance : crm.salespersonPerformance).length > 0 ? (
                <div className="max-h-56 overflow-y-auto">
                  <table className="min-w-full divide-y divide-[#E2E8F0] text-xs">
                    <thead className="bg-[#F8FAFC]">
                      <tr>
                        <th className="px-2.5 py-1.5 text-left">{routeId.includes('lead-source') ? 'Lead Source' : 'Owner'}</th>
                        <th className="px-2.5 py-1.5 text-right">Records</th>
                        <th className="px-2.5 py-1.5 text-right">Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {(routeId.includes('lead-source') ? crm.leadSourcePerformance : crm.salespersonPerformance).map((row: any, i) => (
                        <tr key={i}>
                          <td className="px-2.5 py-1.5 font-medium text-[#0F172A]">{row.source || row.owner}</td>
                          <td className="px-2.5 py-1.5 text-right">{row.leads ?? row.deals}</td>
                          <td className="px-2.5 py-1.5 text-right">{formatCurrencyValue(row.value, curr)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
                  Requires Lead Source or Sales Owner columns in your CRM / Google Sheet data.
                </div>
              )}
            </div>
          </div>

          {/* Deal Aging & Stalled Opportunities */}
          <div className="overflow-hidden rounded-2xl border border-[#DCE5F2] bg-white shadow-xs">
            <div className="flex items-center justify-between gap-2 bg-[#061A35] px-5 py-3.5 text-white">
              <h3 className="text-sm font-bold tracking-wide">Deal Aging &amp; Stalled Opportunities (&gt; 30 Days)</h3>
              <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#7DD3FC]">
                {crm.dealAgingRows.length} Records
              </span>
            </div>
            <div className="p-5">
            {crm.dealAgingRows.length > 0 ? (
              <div className="mt-3 overflow-x-auto">
                <table className="min-w-full divide-y divide-[#E2E8F0] text-xs">
                  <thead className="bg-[#F8FAFC]">
                    <tr>
                      <th className="px-2.5 py-1.5 text-left">Deal / Lead</th>
                      <th className="px-2.5 py-1.5 text-left">Owner</th>
                      <th className="px-2.5 py-1.5 text-left">Stage</th>
                      <th className="px-2.5 py-1.5 text-right">Value</th>
                      <th className="px-2.5 py-1.5 text-right">Days Open</th>
                      <th className="px-2.5 py-1.5 text-center">Risk</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {crm.dealAgingRows.map((d) => (
                      <tr key={d.id}>
                        <td className="px-2.5 py-1.5 font-medium text-[#0F172A]">{d.name}</td>
                        <td className="px-2.5 py-1.5 text-[#64748B]">{d.owner}</td>
                        <td className="px-2.5 py-1.5">{d.stage}</td>
                        <td className="px-2.5 py-1.5 text-right">{d.value !== null ? formatCurrencyValue(d.value, curr) : '—'}</td>
                        <td className="px-2.5 py-1.5 text-right">{d.daysOpen !== null ? `${d.daysOpen}d` : '—'}</td>
                        <td className="px-2.5 py-1.5 text-center">
                          {d.stalled ? (
                            <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-[#DC2626]">STALLED</span>
                          ) : (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#10B981]">ACTIVE</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-[#64748B]">No open opportunity aging records in this window.</p>
            )}
            </div>
          </div>
        </div>
      )}

      {/* ── MARKETING INTELLIGENCE ───────────────────────────────────────── */}
      {domain === 'marketing' && (
        <WebsiteTrafficSection
          analytics={analytics}
          periodLabel={resolvedWindow.label}
          prevPeriodLabel={resolvedWindow.previousLabel}
          onNavigate={onNavigate}
        />
      )}

      {/* ── ADS & SOCIAL INTELLIGENCE ────────────────────────────────────── */}
      {domain === 'ads' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <KpiCard
              label="Campaign Spend"
              value={analytics.current.marketingSpend !== null ? formatCurrencyValue(analytics.current.marketingSpend, curr) : 'Data not available'}
              badge="PERIOD"
              onDetails={() => setInspectMetricId('marketing_spend')}
            />
            <KpiCard
              label="Impressions"
              value={analytics.current.impressions !== null ? analytics.current.impressions.toLocaleString() : 'Data not available'}
              badge="PERIOD"
              onDetails={() => setInspectMetricId('ctr')}
            />
            <KpiCard
              label="Clicks / CTR"
              value={analytics.current.clicks !== null ? `${analytics.current.clicks.toLocaleString()}${analytics.cohort.ctr !== null ? ` (${analytics.cohort.ctr}%)` : ''}` : 'Data not available'}
              badge="COHORT"
              onDetails={() => setInspectMetricId('ctr')}
            />
            <KpiCard
              label="CPC / CPL"
              value={analytics.cohort.cpc !== null ? `${formatCurrencyValue(analytics.cohort.cpc, curr)} / ${analytics.cohort.cpl !== null ? formatCurrencyValue(analytics.cohort.cpl, curr) : 'N/A'}` : 'Data not available'}
              badge="PERIOD"
              onDetails={() => setInspectMetricId('cpc')}
            />
            <KpiCard
              label="Attributed Revenue"
              value={analytics.current.attributedRevenue !== null ? formatCurrencyValue(analytics.current.attributedRevenue, curr) : 'Data not available'}
              badge="PERIOD"
            />
            <KpiCard
              label="ROAS"
              value={analytics.cohort.roas !== null ? `${analytics.cohort.roas}x` : 'Data not available'}
              badge="COHORT"
              sub="Requires Attributed Revenue + Spend"
              onDetails={() => setInspectMetricId('roas')}
            />
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-[#0F172A]">Campaign Spend, Clicks &amp; Attributed Revenue</h3>
            {analytics.marketingSeries.length > 0 ? (
              <div className="mt-3 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.marketingSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fontSize: 10, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="spend" name={`Spend (${curr})`} fill="#2563EB" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="attributedRevenue" name={`Attributed Revenue (${curr})`} fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#64748B]">
                No Marketing/Ads campaign records in this window. Connect Google Sheets (`MARKETING_DATA`) to populate campaign performance.
              </p>
            )}
          </div>
        </div>
      )}

      {/* ── CUSTOMER INTELLIGENCE ────────────────────────────────────────── */}
      {domain === 'customer' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <KpiCard label="Active Customers" value={analytics.snapshot.activeCustomers !== null ? analytics.snapshot.activeCustomers.toLocaleString() : 'Data not available'} badge="SNAPSHOT" />
            <KpiCard label="New Customers" value={analytics.current.newCustomers !== null ? analytics.current.newCustomers.toLocaleString() : 'Data not available'} badge="PERIOD" />
            <KpiCard label="Repeat Customers" value={analytics.current.repeatCustomers !== null ? analytics.current.repeatCustomers.toLocaleString() : 'Data not available'} badge="COHORT" />
            <KpiCard label="Retention Rate" value={analytics.cohort.retentionPct !== null ? `${analytics.cohort.retentionPct}%` : 'Data not available'} badge="COHORT" onDetails={() => setInspectMetricId('retention_rate')} />
            <KpiCard label="Customer LTV" value={analytics.cohort.ltv !== null ? formatCurrencyValue(analytics.cohort.ltv, curr) : 'Data not available'} badge="COHORT" onDetails={() => setInspectMetricId('ltv')} />
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-[#0F172A]">Customer Acquisition &amp; Retention Trend</h3>
            {analytics.customerAcqRetSeries.length > 0 ? (
              <div className="mt-3 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.customerAcqRetSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fontSize: 10, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Line type="monotone" dataKey="newCustomers" name="New Customers" stroke="#2563EB" strokeWidth={2} />
                    <Line type="monotone" dataKey="retentionPct" name="Retention (%)" stroke="#10B981" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#64748B]">Requires customer acquisition &amp; churn/renewal records in the active window.</p>
            )}
          </div>
        </div>
      )}

      {/* ── REVENUE & PROFITABILITY ──────────────────────────────────────── */}
      {domain === 'revenue' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <KpiCard label="Recognized Revenue" value={analytics.current.totalRevenue !== null ? formatCurrencyValue(analytics.current.totalRevenue, curr) : 'Data not available'} badge="PERIOD" onDetails={() => setInspectMetricId('total_revenue')} />
            <KpiCard label="Gross Profit" value={analytics.cohort.grossProfit !== null ? formatCurrencyValue(analytics.cohort.grossProfit, curr) : 'Data not available'} badge="PERIOD" onDetails={() => setInspectMetricId('gross_profit')} />
            <KpiCard label="Gross Margin" value={analytics.current.grossMargin !== null ? `${analytics.current.grossMargin}%` : 'Data not available'} badge="COHORT" onDetails={() => setInspectMetricId('gross_margin')} />
            <KpiCard label="Operating Expenses" value={analytics.current.operatingExpenses !== null ? formatCurrencyValue(analytics.current.operatingExpenses, curr) : 'Data not available'} badge="PERIOD" />
            <KpiCard label="S&M Expenditure" value={analytics.current.salesMarketingSpend !== null ? formatCurrencyValue(analytics.current.salesMarketingSpend, curr) : 'Data not available'} badge="PERIOD" />
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-[#0F172A]">
              {routeId.includes('forecast') ? 'Actual vs. Forecast Revenue' : 'Revenue, Gross Profit & Expenses Trend'}
            </h3>
            {(routeId.includes('forecast') ? analytics.forecastAvailable : analytics.profitabilitySeries.length > 0) ? (
              <div className="mt-3 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {routeId.includes('forecast') ? (
                    <LineChart data={analytics.forecastSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="period" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(v: any) => formatCurrencyValue(Number(v), curr)} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Line type="monotone" dataKey="historicalActual" name="Historical Actuals" stroke="#0F172A" strokeWidth={2} connectNulls />
                      <Line type="monotone" dataKey="currentActual" name="Current Actual" stroke="#2563EB" strokeWidth={2.5} connectNulls />
                      <Line type="monotone" dataKey="futureForecast" name="Projected Forecast" stroke="#10B981" strokeDasharray="5 5" strokeWidth={2} connectNulls />
                    </LineChart>
                  ) : (
                    <BarChart data={analytics.profitabilitySeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="period" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(v: any) => formatCurrencyValue(Number(v), curr)} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="revenue" name="Revenue" fill="#0F172A" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="grossProfit" name="Gross Profit" fill="#10B981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="operatingExpenses" name="S&M Spend" fill="#2563EB" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#64748B]">{analytics.forecastNote}</p>
            )}
          </div>
        </div>
      )}

      {/* ── AI REVENUE INSIGHTS ──────────────────────────────────────────── */}
      {domain === 'insights' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#2563EB]" />
              <h3 className="text-sm font-bold text-[#0F172A]">Data-Grounded Revenue Intelligence Insights</h3>
            </div>
            <ul className="space-y-2 text-xs text-[#0F172A]">
              {analytics.insights.map((ins, i) => (
                <li key={i} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  {ins}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-[#0F172A]">Conversion Bottlenecks &amp; Recommended Actions</h3>
            {aaarrr.bottlenecks.recommendations.map((rec) => (
              <div key={rec.id} className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                <div>
                  <div className="font-bold text-[#020617]">{rec.title}</div>
                  <p className="text-[#334155]">{rec.rationale}</p>
                  <p className="mt-0.5 text-[11px] text-[#64748B]"><strong>Evidence:</strong> {rec.metricEvidence}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Underlying Records Drill-Down Table */}
      {showDrilldown && (
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0F172A]">Underlying Canonical Records ({evaluation.matchingEntities.length})</h3>
            <span className="inline-flex items-center gap-1 text-[11px] text-[#10B981]">
              <ShieldCheck className="h-3.5 w-3.5" /> Tenant-Scoped &amp; Deduplicated
            </span>
          </div>
          {evaluation.matchingEntities.length > 0 ? (
            <div className="max-h-64 overflow-y-auto">
              <table className="min-w-full divide-y divide-[#E2E8F0] text-xs">
                <thead className="bg-[#F8FAFC]">
                  <tr>
                    <th className="px-2.5 py-1.5 text-left">Record ID</th>
                    <th className="px-2.5 py-1.5 text-left">Entity Type</th>
                    <th className="px-2.5 py-1.5 text-left">Provider</th>
                    <th className="px-2.5 py-1.5 text-left">Period / Date</th>
                    <th className="px-2.5 py-1.5 text-left">Key Values</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {evaluation.matchingEntities.slice(0, 50).map((e) => (
                    <tr key={e.id || e.providerRecordId}>
                      <td className="px-2.5 py-1.5 font-mono text-[10px] text-[#64748B]">{e.providerRecordId}</td>
                      <td className="px-2.5 py-1.5 font-medium text-[#0F172A]">{e.entityType}</td>
                      <td className="px-2.5 py-1.5 text-[#64748B]">{e.provider}</td>
                      <td className="px-2.5 py-1.5 text-[#64748B]">{e.payload?.event_date || e.reportingPeriod || '—'}</td>
                      <td className="px-2.5 py-1.5 text-[#334155] truncate max-w-[260px]">
                        {JSON.stringify(e.payload)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-[#64748B]">No canonical entities match the active filter selection.</p>
          )}
        </section>
      )}

      <CalculationDetailsModal
        detail={
          inspectMetricId
            ? getMetricCalculationDetail(inspectMetricId, analytics, resolvedWindow, curr, null)
            : null
        }
        onClose={() => setInspectMetricId(null)}
      />
    </div>
  );
}

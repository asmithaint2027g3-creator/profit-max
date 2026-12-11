import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Database, Info, Link2, ShieldCheck, X } from 'lucide-react';
import { formatCurrencyValue } from '../lib/currency';
import type { ExecutiveAnalyticsOutput } from '../lib/executiveAnalyticsEngine';
import type { MetricCalculationDetail } from '../lib/metricRegistry';

export function CalculationDetailsModal({
  detail,
  onClose,
}: {
  detail: MetricCalculationDetail | null;
  onClose: () => void;
}) {
  if (!detail) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/45 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[10px] font-bold text-[#2563EB]">
                {detail.domain} · {detail.metricType}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  detail.calculationStatus === 'CALCULATED'
                    ? 'bg-emerald-50 text-[#10B981]'
                    : detail.calculationStatus === 'ESTIMATED'
                      ? 'bg-amber-50 text-amber-800'
                      : 'bg-slate-100 text-[#64748B]'
                }`}
              >
                {detail.calculationStatus}
              </span>
            </div>
            <h3 className="mt-1.5 text-base font-bold text-[#020617]">{detail.metricName}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close calculation details"
            className="rounded-lg p-1 text-[#64748B] hover:bg-[#F1F5F9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5 text-xs text-[#0F172A]">
          <div>
            <span className="font-bold text-[#64748B]">Business Definition:</span> {detail.businessDefinition}
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="font-bold text-[#0F172A]">Formula</div>
            <div className="mt-0.5 text-[#334155]">{detail.formula}</div>
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#E2E8F0] pt-2 text-[11px]">
              <div>
                <span className="text-[#64748B]">Numerator:</span> <strong>{detail.numerator}</strong>
              </div>
              <div>
                <span className="text-[#64748B]">Denominator:</span> <strong>{detail.denominator}</strong>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <span className="text-[#64748B]">Selected Period:</span> <strong>{detail.selectedPeriod}</strong>
            </div>
            <div>
              <span className="text-[#64748B]">Comparison Period:</span> <strong>{detail.comparisonPeriod}</strong>
            </div>
            <div>
              <span className="text-[#64748B]">Source Integration:</span> <strong>{detail.sourceIntegration}</strong>
            </div>
            <div>
              <span className="text-[#64748B]">Records Used:</span> <strong>{detail.recordsUsed}</strong>
            </div>
            <div className="col-span-2">
              <span className="text-[#64748B]">Data Freshness:</span> <strong>{detail.dataFreshness}</strong>
            </div>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-[11px] text-amber-900">
            <strong>Known Limitations:</strong> {detail.knownLimitations}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ExecutiveDomainSections({
  analytics,
  currency,
  periodLabel,
  integrations,
  onNavigate,
  onInspectMetric,
}: {
  analytics: ExecutiveAnalyticsOutput;
  currency: string;
  periodLabel: string;
  integrations: any[];
  onNavigate: (tab: string) => void;
  onInspectMetric: (metricId: string) => void;
}) {
  const { current, cohort } = analytics;

  return (
    <div className="space-y-5">
      {/* Revenue Breakdown: Product, Region & Salesperson */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {[
          { title: 'Revenue by Product', data: analytics.revenueByProductSeries, emptyMsg: 'Requires Product / Line Item mapped on Sales/Revenue records.' },
          { title: 'Revenue by Region', data: analytics.revenueByRegionSeries, emptyMsg: 'Requires Country / Region mapped on Sales/Revenue records.' },
          { title: 'Revenue by Salesperson', data: analytics.revenueBySalespersonSeries, emptyMsg: 'Requires Owner / Rep Name mapped on Sales/Revenue records.' },
        ].map((blk) => (
          <div key={blk.title} className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0F172A]">{blk.title}</h3>
              {blk.data.length === 0 && (
                <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[10px] font-semibold text-[#64748B]">
                  UNAVAILABLE
                </span>
              )}
            </div>
            {blk.data.length > 0 ? (
              <div className="mt-3 h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={blk.data.slice(0, 8)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" tick={{ fontSize: 10, fill: '#64748B' }} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: '#0F172A' }} width={80} />
                    <Tooltip formatter={(v: any) => formatCurrencyValue(Number(v), currency)} />
                    <Bar dataKey="revenue" name="Revenue" fill="#2563EB" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                <span>{blk.emptyMsg}</span>
              </div>
            )}
          </div>
        ))}
      </section>

      {/* Marketing Performance Analytics */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#0F172A]">Marketing Performance Analytics</h3>
            <p className="text-xs text-[#64748B]">
              Campaign Spend, Impressions, Clicks, CTR, CPC, CPL &amp; ROAS ({periodLabel})
            </p>
          </div>
          <button
            type="button"
            onClick={() => onInspectMetric('marketing_spend')}
            className="text-xs font-semibold text-[#2563EB] hover:underline"
          >
            View Calculation Details
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { id: 'marketing_spend', label: 'Marketing Spend', val: current.marketingSpend !== null ? formatCurrencyValue(current.marketingSpend, currency) : 'Data not available' },
            { id: 'ctr', label: 'Impressions', val: current.impressions !== null ? current.impressions.toLocaleString() : 'Data not available' },
            { id: 'ctr', label: 'Clicks / CTR', val: current.clicks !== null ? `${current.clicks.toLocaleString()}${cohort.ctr !== null ? ` (${cohort.ctr}%)` : ''}` : 'Data not available' },
            { id: 'cpc', label: 'Cost per Click (CPC)', val: cohort.cpc !== null ? formatCurrencyValue(cohort.cpc, currency) : 'Data not available' },
            { id: 'cpl', label: 'Cost per Lead (CPL)', val: cohort.cpl !== null ? formatCurrencyValue(cohort.cpl, currency) : 'Data not available' },
            { id: 'roas', label: 'ROAS', val: cohort.roas !== null ? `${cohort.roas}x` : 'Data not available' },
          ].map((k, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onInspectMetric(k.id)}
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-left hover:border-[#2563EB]"
            >
              <div className="text-[11px] font-medium text-[#64748B]">{k.label}</div>
              <div className={`mt-1 text-sm font-bold ${k.val === 'Data not available' ? 'text-[#94A3B8]' : 'text-[#020617]'}`}>
                {k.val}
              </div>
            </button>
          ))}
        </div>

        {analytics.marketingSeries.length > 0 ? (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.marketingSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="period" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="spend" name={`Spend (${currency})`} fill="#2563EB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="clicks" name="Clicks" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex items-start gap-2 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
            <span>Connect a Marketing Performance Google Sheet (`MARKETING_DATA`) with Impressions, Clicks, and Spend to render campaign charts.</span>
          </div>
        )}
      </section>

      {/* Profitability & Business Efficiency + Customer Analytics */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0F172A]">Profitability &amp; Business Efficiency</h3>
            <button
              type="button"
              onClick={() => onInspectMetric('gross_profit')}
              className="text-[11px] font-semibold text-[#2563EB] hover:underline"
            >
              Calculation Details
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
              <div className="text-[10px] text-[#64748B]">Gross Profit</div>
              <div className="mt-0.5 font-bold text-[#020617]">
                {cohort.grossProfit !== null ? formatCurrencyValue(cohort.grossProfit, currency) : 'Data not available'}
              </div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
              <div className="text-[10px] text-[#64748B]">Gross Margin</div>
              <div className="mt-0.5 font-bold text-[#020617]">
                {current.grossMargin !== null ? `${current.grossMargin}%` : 'Data not available'}
              </div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
              <div className="text-[10px] text-[#64748B]">LTV:CAC Ratio</div>
              <div className="mt-0.5 font-bold text-[#10B981]">
                {cohort.ltvCacRatio !== null ? `${cohort.ltvCacRatio}:1` : 'Data not available'}
              </div>
            </div>
          </div>
          {analytics.profitabilitySeries.length > 0 ? (
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.profitabilitySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="period" tick={{ fontSize: 10, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                  <Tooltip formatter={(v: any) => formatCurrencyValue(Number(v), currency)} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="revenue" name="Revenue" fill="#0F172A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="grossProfit" name="Gross Profit" fill="#10B981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="operatingExpenses" name="S&M Expenses" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="text-xs text-[#64748B]">Requires Revenue and Gross Margin % in the selected window.</div>
          )}
        </div>

        {/* Unified Funnel & Conversion Analytics */}
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-3">
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">Unified Funnel &amp; Conversion Analytics</h3>
            <p className="text-xs text-[#64748B]">
              Website Visitors → Leads → Qualified Leads → Opportunities → Won Customers ({periodLabel})
            </p>
          </div>
          <div className="space-y-2">
            {analytics.unifiedFunnelRows.map((row, idx) => (
              <div
                key={row.stage}
                className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-[#0F172A]">
                    {idx + 1}. {row.stage}
                  </span>
                  <span className="block text-[10px] text-[#64748B]">
                    {row.conversionPct !== null
                      ? `${row.conversionPct}% conv · ${row.dropOffPct}% drop-off (vs ${row.denominatorLabel})`
                      : `Denominator: ${row.denominatorLabel}`}
                  </span>
                </div>
                <span className={`font-bold ${row.count !== null ? 'text-[#020617]' : 'text-[#94A3B8]'}`}>
                  {row.count !== null ? row.count.toLocaleString() : 'Data not available'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Data Quality & Integration Status */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#10B981]" />
            <h3 className="text-sm font-bold text-[#0F172A]">Data Quality &amp; Integration Status</h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('integrations')}
            className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#2563EB] hover:bg-[#EFF6FF]"
          >
            <Link2 className="h-3.5 w-3.5" /> Manage Integrations
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {integrations.map((prov) => {
            const st = prov.connectionStatus || 'DISCONNECTED';
            const badge =
              st === 'CONNECTED'
                ? 'bg-emerald-50 text-[#10B981]'
                : st === 'RECONNECT_REQUIRED' || st === 'ERROR'
                  ? 'bg-rose-50 text-[#DC2626]'
                  : st === 'AWAITING_OAUTH_CREDENTIALS'
                    ? 'bg-amber-50 text-amber-800'
                    : 'bg-slate-100 text-[#64748B]';
            return (
              <div key={prov.key} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-[#0F172A] truncate">{prov.name}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${badge}`}>{st}</span>
                </div>
                <div className="mt-1.5 text-[11px] text-[#64748B]">
                  Records: <strong className="text-[#0F172A]">{prov.importedRecordCount ?? 0}</strong>
                </div>
                <div className="text-[10px] text-[#64748B] truncate">
                  Last sync: {prov.lastSuccessfulSyncAt ? new Date(prov.lastSuccessfulSyncAt).toLocaleString() : 'Never'}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-[#E2E8F0] pt-2.5 text-[11px] text-[#64748B]">
          <span className="inline-flex items-center gap-1">
            <Database className="h-3.5 w-3.5 text-[#2563EB]" />
            <strong>Records Evaluated in Window:</strong> {analytics.recordsEvaluatedCount}
          </span>
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
            <strong>Active Sources:</strong> {analytics.dataSourcesUsed.length > 0 ? analytics.dataSourcesUsed.join(', ') : 'None'}
          </span>
        </div>
      </section>
    </div>
  );
}

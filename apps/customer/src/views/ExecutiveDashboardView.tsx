import React from 'react';
import { AlertCircle, ArrowRight, Database, FileText, Link2, Sliders } from 'lucide-react';

interface WorkspaceState {
  manualInput: {
    reportingPeriod: string;
    currency: string;
    metrics: Record<string, number>;
    updatedAt: string;
    status: string;
  } | null;
  recentExecutions: any[];
  documentExtractions: any[];
  integrations: any[];
}

interface Props {
  workspace: WorkspaceState | null;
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

export function ExecutiveDashboardView({
  workspace,
  reportingPeriod,
  setReportingPeriod,
  currency,
  setCurrency,
  onNavigate,
}: Props) {
  const metrics = workspace?.manualInput?.metrics || {};
  const availableKeys = Object.keys(metrics).filter((k) => typeof metrics[k] === 'number');
  const missingCatalog = KPI_CATALOG.filter((item) => metrics[item.key] === undefined);

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
        <div>
          <h1 className="text-xl font-semibold text-[#0F172A]">Executive Business Overview</h1>
          <p className="text-sm text-[#64748B]">
            Real-data-driven KPIs with full provenance. No sample or fabricated metrics are ever displayed.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={reportingPeriod}
            onChange={(e) => setReportingPeriod(e.target.value)}
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-sm text-[#0F172A]"
          >
            <option value="Current Period">Current Period</option>
            <option value="Q4 2026">Q4 2026</option>
            <option value="FY 2026">FY 2026</option>
          </select>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-sm text-[#0F172A]"
          >
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
          </select>
        </div>
      </div>

      {/* Empty State when no customer data exists */}
      {availableKeys.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center shadow-xs">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB]">
            <Database className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-semibold text-[#0F172A]">No business data available yet.</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[#64748B]">
            Connect a CRM/Google Sheet, upload and confirm a financial document (CSV, XLSX, PDF), or enter your
            business metrics manually to populate your validated Executive Dashboard.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => onNavigate('settings')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Sliders className="h-4 w-4" /> Enter Manual Data
            </button>
            <button
              onClick={() => onNavigate('documents')}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <FileText className="h-4 w-4 text-[#7C3AED]" /> Upload Document
            </button>
            <button
              onClick={() => onNavigate('integrations')}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <Link2 className="h-4 w-4 text-[#059669]" /> Connect Integration
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Validated KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {KPI_CATALOG.filter((item) => metrics[item.key] !== undefined).map((item) => (
              <div key={item.key} className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#64748B]">{item.label}</span>
                  <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#2563EB]">
                    ACTUAL DATA
                  </span>
                </div>
                <div className="mt-2 text-2xl font-bold text-[#0F172A]">
                  {formatValue(metrics[item.key], item.format, currency)}
                </div>
                <div className="mt-1 text-xs text-[#64748B]">
                  Period: {workspace?.manualInput?.reportingPeriod || reportingPeriod}
                </div>
              </div>
            ))}
          </div>

          {/* Partial Data Disclosure */}
          {missingCatalog.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-[#0F172A]">
                    Partial Data Available — {missingCatalog.length} Core Metrics Not Yet Provided
                  </h3>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Missing inputs are never fabricated: {missingCatalog.map((m) => m.label).join(', ')}.
                  </p>
                  <button
                    onClick={() => onNavigate('settings')}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    Provide missing metrics <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Recent Validated Executions */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#0F172A]">Recent Calculation & Model Provenance</h2>
          <button
            onClick={() => onNavigate('tools')}
            className="text-xs font-medium text-[#2563EB] hover:underline"
          >
            Run Tools & Models →
          </button>
        </div>
        {!workspace?.recentExecutions?.length ? (
          <p className="text-sm text-[#64748B]">
            No saved tool or model executions yet. Run any tool or enabled model to record traceable outputs.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                  <th className="py-2 pr-4">Tool / Model</th>
                  <th className="py-2 pr-4">Result</th>
                  <th className="py-2">Executed At</th>
                </tr>
              </thead>
              <tbody>
                {workspace.recentExecutions.slice(0, 8).map((r, idx) => (
                  <tr key={r.id || idx} className="border-b border-[#E2E8F0] last:border-0">
                    <td className="py-2 pr-4 font-medium text-[#0F172A]">{r.calculator_name}</td>
                    <td className="py-2 pr-4 text-[#059669]">
                      {r.calculated_results?.primaryValue || r.calculated_results?.primaryResult?.value || 'Completed'}
                    </td>
                    <td className="py-2 text-xs text-[#64748B]">
                      {r.created_at ? new Date(r.created_at).toLocaleString() : 'Just now'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

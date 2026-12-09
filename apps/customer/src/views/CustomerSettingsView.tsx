import React, { useEffect, useState } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
import { customerFetch, CustomerSessionUser } from '../auth/pkceClient';

const METRIC_FIELDS = [
  { key: 'totalRevenue', label: 'Total Revenue', unit: 'currency' },
  { key: 'grossMargin', label: 'Contribution / Gross Margin', unit: '%' },
  { key: 'marketingSpend', label: 'Marketing Expenditure', unit: 'currency' },
  { key: 'salesSpend', label: 'Sales Expenditure', unit: 'currency' },
  { key: 'salesMarketingSpend', label: 'Combined S&M Spend', unit: 'currency' },
  { key: 'opportunities', label: 'Qualified Opportunities', unit: 'count' },
  { key: 'newCustomers', label: 'Won Deals / New Customers', unit: 'count' },
  { key: 'winRate', label: 'Win Rate', unit: '%' },
  { key: 'acv', label: 'Average Deal Value (ACV)', unit: 'currency' },
  { key: 'cycleDays', label: 'Sales Cycle Length', unit: 'days' },
  { key: 'arpaMonthly', label: 'Monthly ARPA', unit: 'currency' },
  { key: 'monthlyChurn', label: 'Monthly Churn', unit: '%' },
];

export function CustomerSettingsView({
  user,
  workspace,
  onSaved,
}: {
  user: CustomerSessionUser;
  workspace: any;
  onSaved: () => void;
}) {
  const [reportingPeriod, setReportingPeriod] = useState('Current Period');
  const [currency, setCurrency] = useState('USD');
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (workspace?.manualInput) {
      setReportingPeriod(workspace.manualInput.reportingPeriod || 'Current Period');
      setCurrency(workspace.manualInput.currency || 'USD');
      const next: Record<string, string> = {};
      for (const [k, v] of Object.entries(workspace.manualInput.metrics || {})) {
        next[k] = String(v);
      }
      setValues(next);
    }
  }, [workspace]);

  async function handleSave(status: 'DRAFT' | 'CONFIRMED') {
    setSaving(true);
    setNotice(null);
    try {
      const res = await customerFetch('/api/customer?route=manual-inputs', {
        method: 'POST',
        body: JSON.stringify({
          reportingPeriod,
          currency,
          status,
          metrics: values,
        }),
      });
      if (res.ok) {
        setNotice(status === 'CONFIRMED' ? 'Business metrics confirmed and synced to dashboard.' : 'Draft saved.');
        onSaved();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <h1 className="text-xl font-semibold text-[#0F172A]">Dynamic Manual Business Input</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Enter only metrics you actually observe. Unfilled metrics stay blank and are never fabricated.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#64748B]">Reporting Period</span>
            <input
              type="text"
              value={reportingPeriod}
              onChange={(e) => setReportingPeriod(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#64748B]">Currency</span>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
            >
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </label>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {METRIC_FIELDS.map((f) => (
            <label key={f.key} className="block space-y-1">
              <span className="text-xs font-medium text-[#0F172A]">
                {f.label} <span className="text-[#64748B]">({f.unit})</span>
              </span>
              <input
                type="number"
                value={values[f.key] ?? ''}
                onChange={(e) => setValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
                placeholder="Not provided"
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A]"
              />
            </label>
          ))}
        </div>

        {notice && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-[#059669]">
            <CheckCircle2 className="h-4 w-4" /> {notice}
          </div>
        )}

        <div className="mt-5 flex justify-end gap-3">
          <button
            onClick={() => handleSave('DRAFT')}
            disabled={saving}
            className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            Save Draft
          </button>
          <button
            onClick={() => handleSave('CONFIRMED')}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Save className="h-3.5 w-3.5" /> Confirm & Update Dashboard
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <h2 className="text-base font-semibold text-[#0F172A]">Authenticated Account</h2>
        <div className="mt-2 text-sm text-[#64748B]">
          Signed in as <strong className="text-[#0F172A]">{user.email}</strong> ({user.role})
        </div>
      </div>
    </div>
  );
}

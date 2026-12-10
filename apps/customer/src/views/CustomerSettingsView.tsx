import React, { useEffect, useState } from 'react';
import { Building2, CheckCircle2, Save, ShieldCheck } from 'lucide-react';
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
  const [fullName, setFullName] = useState(user.fullName || '');
  const [company, setCompany] = useState(user.company || '');
  const [jobTitle, setJobTitle] = useState(user.jobTitle || '');
  const [industry, setIndustry] = useState(user.industry || '');
  const [country, setCountry] = useState(user.country || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);

  const [reportingPeriod, setReportingPeriod] = useState('Current Period');
  const [currency, setCurrency] = useState('USD');
  const [values, setValues] = useState<Record<string, string>>({});
  const [savingMetrics, setSavingMetrics] = useState(false);
  const [metricsNotice, setMetricsNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFullName(user.fullName || '');
    setCompany(user.company || '');
    setJobTitle(user.jobTitle || '');
    setIndustry(user.industry || '');
    setCountry(user.country || '');
  }, [user]);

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

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileNotice(null);
    setError(null);
    try {
      const res = await customerFetch('/api/customer?route=profile', {
        method: 'PATCH',
        body: JSON.stringify({ fullName, company, jobTitle, industry, country }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to update company profile.');
      } else {
        setProfileNotice('Personal and company profile updated and persisted.');
        onSaved();
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSaveMetrics(status: 'DRAFT' | 'CONFIRMED') {
    setSavingMetrics(true);
    setMetricsNotice(null);
    setError(null);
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
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to save manual business inputs.');
      } else {
        setMetricsNotice(
          status === 'CONFIRMED' ? 'Business metrics confirmed and synced to Overview.' : 'Draft saved.'
        );
        onSaved();
      }
    } finally {
      setSavingMetrics(false);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-[#DC2626]">
          {error}
        </div>
      )}

      {/* Personal & Company Profile */}
      <form onSubmit={handleSaveProfile} className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#2563EB]" />
            <h2 className="text-base font-bold text-[#172554]">Personal &amp; Company Profile</h2>
          </div>
          <span className="rounded bg-[#DBEAFE] px-2.5 py-0.5 text-[11px] font-semibold text-[#172554]">
            {user.role}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#64748B]">Full Name</span>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Registered name"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#172033]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#64748B]">Company Name</span>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Your organization"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#172033]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#64748B]">Job Title</span>
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. VP Revenue Operations"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#172033]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#64748B]">Industry</span>
            <input
              type="text"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="e.g. B2B SaaS"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#172033]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#64748B]">Country / Geography</span>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="e.g. United States"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#172033]"
            />
          </label>
          <div className="space-y-1">
            <span className="text-xs font-medium text-[#64748B]">Registered Email</span>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#64748B]">
              {user.email}
            </div>
          </div>
        </div>

        {profileNotice && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-[#059669]">
            <CheckCircle2 className="h-4 w-4" /> {profileNotice}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#172554] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-950"
          >
            <Save className="h-3.5 w-3.5" /> {savingProfile ? 'Saving Profile...' : 'Save Company Profile'}
          </button>
        </div>
      </form>

      {/* Dynamic Manual Business Data Input */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#172554]">Dynamic Manual Business Input</h2>
          <p className="mt-1 text-xs text-[#64748B]">
            Enter only observed actuals. Unfilled fields stay empty and are never fabricated.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
              <option value="INR">INR (₹)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {METRIC_FIELDS.map((f) => (
            <label key={f.key} className="block space-y-1">
              <span className="text-xs font-medium text-[#172033]">
                {f.label} <span className="text-[#64748B]">({f.unit})</span>
              </span>
              <input
                type="number"
                value={values[f.key] ?? ''}
                onChange={(e) => setValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
                placeholder="Not provided"
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#172033]"
              />
            </label>
          ))}
        </div>

        {metricsNotice && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-[#059669]">
            <CheckCircle2 className="h-4 w-4" /> {metricsNotice}
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button
            onClick={() => handleSaveMetrics('DRAFT')}
            disabled={savingMetrics}
            className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#172033] hover:bg-[#F8FAFC]"
          >
            Save Draft
          </button>
          <button
            onClick={() => handleSaveMetrics('CONFIRMED')}
            disabled={savingMetrics}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Save className="h-3.5 w-3.5" /> Confirm &amp; Update Dashboard
          </button>
        </div>
      </div>

      {/* Security & Session */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-[#172554]">
          <ShieldCheck className="h-4 w-4 text-[#059669]" /> Security &amp; Session Governance
        </div>
        <p className="mt-1 text-xs text-[#64748B]">
          Authenticated via ProfitMachines Central Auth (PKCE S256), HttpOnly JWT session cookie, and double-submit
          CSRF validation (`pm_csrf_token`).
        </p>
      </div>
    </div>
  );
}

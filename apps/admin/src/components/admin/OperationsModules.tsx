import React, { useState } from 'react';
import { adminFetch } from '../../auth/pkceClient';
import { HorizontalBreakdown, KpiCard, TrendBarChart } from './AdminCharts';

export function ApplicationsMonitoringModule({ appHealth }: { appHealth: any }) {
  if (!appHealth) {
    return (
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-8 text-center text-xs text-slate-500">
        Probing live application deployments...
      </div>
    );
  }

  const counts = appHealth.entitlementCounts || {};

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {(appHealth.deployments || []).map((d: any) => (
          <div key={d.name} className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-[#020617]">{d.name}</div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  d.healthy ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                }`}
              >
                {d.healthy ? `Healthy (${d.statusCode})` : `Unhealthy (${d.statusCode})`}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 font-mono truncate">{d.url}</div>
            <div className="flex justify-between text-[11px] text-slate-600 pt-1 border-t border-slate-100">
              <span>Latency: <strong>{d.latencyMs}ms</strong></span>
              <span>
                Active Users:{' '}
                <strong>
                  {d.name.includes('Tools')
                    ? counts.tools
                    : d.name.includes('Analytics')
                      ? counts.analytics
                      : d.name.includes('Admin')
                        ? counts.admin
                        : counts.digitalPresence}
                </strong>
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-3">
        <h3 className="text-xs font-bold text-[#020617]">Recent Application &amp; Auth Errors</h3>
        <div className="divide-y divide-slate-100 text-xs">
          {(appHealth.recentErrors || []).map((err: any) => (
            <div key={err.id} className="py-2 flex justify-between gap-3">
              <div>
                <span className="font-semibold text-rose-700">{err.event_name}</span>
                <span className="text-slate-500 ml-2">{err.event_category}</span>
              </div>
              <span className="font-mono text-[11px] text-slate-400">
                {String(err.created_at || '').slice(0, 19)}
              </span>
            </div>
          ))}
          {(appHealth.recentErrors || []).length === 0 && (
            <div className="py-4 text-slate-400">No recent application errors logged.</div>
          )}
        </div>
      </div>
    </div>
  );
}

export function EngineAnalyticsModule({
  title,
  data,
  filterValue,
  userFilter,
  onFilterChange,
  onUserFilterChange,
}: {
  title: string;
  data: any;
  filterValue: string;
  userFilter: string;
  onFilterChange: (v: string) => void;
  onUserFilterChange: (v: string) => void;
}) {
  if (!data) {
    return (
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-8 text-center text-xs text-slate-500">
        Loading {title} telemetry...
      </div>
    );
  }

  const s = data.summary || {};

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 flex flex-wrap gap-3 items-center justify-between">
        <div className="text-xs font-bold text-[#020617]">
          {title} ({data.catalogCount} Configured)
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={filterValue}
            onChange={(e) => onFilterChange(e.target.value)}
            placeholder="Filter by name..."
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-300"
          />
          <input
            value={userFilter}
            onChange={(e) => onUserFilterChange(e.target.value)}
            placeholder="Filter by User ID..."
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-300"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard label="Total Executions" value={s.totalExecutions} tone="blue" />
        <KpiCard label="Successful" value={s.successfulExecutions} tone="emerald" />
        <KpiCard label="Incomplete / Failed" value={s.failedExecutions} tone="rose" />
        <KpiCard label="Unique Users" value={s.uniqueUsers} />
        <KpiCard label="Most Used" value={s.mostUsed?.count ?? 0} sub={s.mostUsed?.name || 'None'} />
        <KpiCard label="Least Used" value={s.leastUsed?.count ?? 0} sub={s.leastUsed?.name || 'None'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <TrendBarChart
          title="Daily Execution Trend"
          color="#2563EB"
          data={(data.dailyTrend || []).map((d: any) => ({ label: d.date, value: d.count }))}
        />
        <HorizontalBreakdown
          title="Item-Wise Usage"
          color="#10B981"
          items={(data.usageBreakdown || []).map((u: any) => ({ name: u.name, value: u.count }))}
        />
        <HorizontalBreakdown
          title="User-Wise Usage"
          color="#0F172A"
          items={(data.userBreakdown || []).map((u: any) => ({ name: u.userId, value: u.count }))}
        />
      </div>

      <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-x-auto">
        <div className="p-4 border-b border-[#E2E8F0] text-xs font-bold text-[#020617]">
          Recent Execution History
        </div>
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b border-[#E2E8F0] text-slate-600">
            <tr>
              <th className="text-left px-4 py-2">Execution Name</th>
              <th className="text-left px-4 py-2">User / Visitor ID</th>
              <th className="text-left px-4 py-2">Status</th>
              <th className="text-left px-4 py-2">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data.recentRuns || []).map((r: any) => (
              <tr key={r.id}>
                <td className="px-4 py-2 font-medium text-[#020617]">{r.name}</td>
                <td className="px-4 py-2 font-mono text-[11px]">{r.userId}</td>
                <td className="px-4 py-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      r.status === 'Success'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {r.status}
                  </span>
                </td>
                <td className="px-4 py-2 font-mono text-[11px] text-slate-500">
                  {String(r.createdAt || '').slice(0, 19)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function LeadsOperationsModule({
  dataset,
  data,
  onDatasetChange,
  onRefresh,
  onMessage,
  onError,
}: {
  dataset: 'leads' | 'consultations' | 'diagnostics' | 'partners' | 'careers';
  data: any;
  onDatasetChange: (d: 'leads' | 'consultations' | 'diagnostics' | 'partners' | 'careers') => void;
  onRefresh: () => void;
  onMessage: (m: string) => void;
  onError: (e: string) => void;
}) {
  const [search, setSearch] = useState('');
  const records = (data?.records || []).filter((r: any) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      String(r.full_name || '').toLowerCase().includes(q) ||
      String(r.email || '').toLowerCase().includes(q) ||
      String(r.submission_id || '').toLowerCase().includes(q)
    );
  });

  async function updateStatus(id: string, status: string) {
    onError('');
    onMessage('');
    const res = await adminFetch(`/api/admin/leads?dataset=${dataset}`, {
      method: 'PATCH',
      body: JSON.stringify({ id, status }),
    });
    const json = await res.json();
    if (!res.ok) {
      onError(json.error || 'Failed to update status');
      return;
    }
    onMessage(`Record ${id} updated to ${status}.`);
    onRefresh();
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['leads', 'Business Leads'],
              ['consultations', 'Consultations'],
              ['diagnostics', 'Diagnostics'],
              ['partners', 'Partner Apps'],
              ['careers', 'Career Apps'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => onDatasetChange(k)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                dataset === k ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, or ID..."
          className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 w-60"
        />
      </div>

      <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b border-[#E2E8F0] text-slate-600">
            <tr>
              <th className="text-left px-4 py-2.5">Submission / ID</th>
              <th className="text-left px-4 py-2.5">Contact</th>
              <th className="text-left px-4 py-2.5">Details / Source</th>
              <th className="text-left px-4 py-2.5">Date</th>
              <th className="text-left px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {records.map((r: any) => (
              <tr key={r.id}>
                <td className="px-4 py-2.5 font-mono text-[11px]">{r.submission_id || r.id}</td>
                <td className="px-4 py-2.5">
                  <div className="font-semibold text-[#020617]">{r.full_name || r.primary_leakage_area || 'Record'}</div>
                  <div className="text-[11px] text-slate-500">{r.email || r.interest_area || ''}</div>
                </td>
                <td className="px-4 py-2.5 text-slate-600">
                  {r.source || r.partner_type || r.role_applied || r.preferred_date || r.score || '-'}
                </td>
                <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">
                  {String(r.created_at || '').slice(0, 10)}
                </td>
                <td className="px-4 py-2.5">
                  {['leads', 'partners', 'careers'].includes(dataset) ? (
                    <select
                      value={r.status || 'new'}
                      onChange={(e) => updateStatus(r.id, e.target.value)}
                      className="px-2 py-1 rounded border border-slate-300 bg-white text-[11px]"
                    >
                      <option value="new">New</option>
                      <option value="in_progress">In Progress</option>
                      <option value="contacted">Contacted</option>
                      <option value="qualified">Qualified</option>
                      <option value="converted">Converted</option>
                      <option value="closed">Closed</option>
                    </select>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-semibold">
                      Recorded
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {records.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  No records found in this dataset.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

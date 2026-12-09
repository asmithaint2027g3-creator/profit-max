import React, { useState } from 'react';
import { adminFetch } from '../../auth/pkceClient';
import { KpiCard } from './AdminCharts';

export function InfrastructureIntegrationsModule({
  integrations,
  onFlushQueue,
}: {
  integrations: any;
  onFlushQueue: () => void;
}) {
  if (!integrations) {
    return (
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-8 text-center text-xs text-slate-500">
        Checking Supabase, Redis Cloud, and Google Sheets health...
      </div>
    );
  }

  const q = integrations.queueSummary || {};

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(integrations.integrations || []).map((item: any) => (
          <div key={item.name} className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#020617]">{item.name}</div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  item.status === 'Connected'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {item.status}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">{item.dataSource}</p>
            <div className="text-[11px] text-slate-600 pt-1 border-t border-slate-100 flex justify-between">
              <span>Latency: <strong>{item.latencyMs !== null ? `${item.latencyMs}ms` : 'N/A'}</strong></span>
              <span>Configured: <strong>{item.configured ? 'Yes' : 'No'}</strong></span>
            </div>
            {item.error && <div className="text-[11px] text-rose-600">{item.error}</div>}
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-bold text-[#020617]">Google Sheets Delivery Queue</h3>
            <p className="text-[11px] text-slate-500">
              Durable retry queue for independent Google Sheets telemetry sink.
            </p>
          </div>
          <button
            type="button"
            onClick={onFlushQueue}
            className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold"
          >
            Flush Pending Queue
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <KpiCard label="Delivered" value={q.delivered ?? 0} tone="emerald" />
          <KpiCard label="Pending" value={q.pending ?? 0} tone="amber" />
          <KpiCard label="Failed" value={q.failed ?? 0} tone="rose" />
        </div>
      </div>

      {/* Customer-Owned Integrations (Masked Operational Summary Only) */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-3">
        <div>
          <h3 className="text-xs font-bold text-[#0F172A]">Customer-Owned Integrations (Operational Summary)</h3>
          <p className="text-[11px] text-[#64748B]">
            Aggregate connection &amp; sync health per tenant. OAuth tokens, refresh tokens, and private CRM records are never exposed.
          </p>
        </div>
        {(integrations.customerIntegrations || []).length === 0 ? (
          <div className="text-xs text-[#64748B]">No customer-connected external integrations recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                  <th className="py-2 pr-4">Tenant (Masked)</th>
                  <th className="py-2 pr-4">Provider</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Records</th>
                  <th className="py-2">Last Sync</th>
                </tr>
              </thead>
              <tbody>
                {(integrations.customerIntegrations || []).map((ci: any) => (
                  <tr key={ci.id} className="border-b border-[#E2E8F0] last:border-0">
                    <td className="py-2 pr-4 font-mono text-[#0F172A]">{ci.tenantMasked}</td>
                    <td className="py-2 pr-4 font-medium">{ci.providerKey}</td>
                    <td className="py-2 pr-4">{ci.connectionStatus}</td>
                    <td className="py-2 pr-4">{ci.importedRecordCount}</td>
                    <td className="py-2 text-[#64748B]">{ci.lastSuccessfulSyncAt || 'Never'}</td>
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

export function SecurityAuditModule({ logs }: { logs: any[] }) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');

  const filtered = logs.filter((l) => {
    if (category !== 'ALL' && !String(l.event_category || '').toLowerCase().includes(category.toLowerCase())) {
      return false;
    }
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      String(l.event_name || '').toLowerCase().includes(q) ||
      String(l.event_category || '').toLowerCase().includes(q) ||
      String(l.metadata?.actorUserId || l.metadata?.actorId || '').toLowerCase().includes(q)
    );
  });

  function downloadCsv() {
    const header = ['id', 'event_name', 'event_category', 'actor', 'created_at'];
    const lines = [
      header.join(','),
      ...filtered.map((l) =>
        [
          l.id,
          `"${String(l.event_name || '').replace(/"/g, '""')}"`,
          `"${String(l.event_category || '').replace(/"/g, '""')}"`,
          `"${String(l.metadata?.actorUserId || l.metadata?.actorId || '').replace(/"/g, '""')}"`,
          l.created_at,
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `profitmachines-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search action, actor, or category..."
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 w-64"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
          >
            <option value="ALL">All Event Categories</option>
            <option value="security">Security</option>
            <option value="admin">Admin Actions</option>
            <option value="auth">Authentication</option>
          </select>
        </div>
        <button
          type="button"
          onClick={downloadCsv}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50"
        >
          Export Filtered CSV
        </button>
      </div>

      <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b border-[#E2E8F0] text-slate-600">
            <tr>
              <th className="text-left px-4 py-2.5">Event Action</th>
              <th className="text-left px-4 py-2.5">Category</th>
              <th className="text-left px-4 py-2.5">Actor</th>
              <th className="text-left px-4 py-2.5">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-2 font-semibold text-[#020617]">{l.event_name}</td>
                <td className="px-4 py-2">{l.event_category}</td>
                <td className="px-4 py-2 font-mono text-[11px] text-slate-600">
                  {l.metadata?.actorUserId || l.metadata?.actorId || '-'}
                </td>
                <td className="px-4 py-2 font-mono text-[11px] text-slate-500">
                  {String(l.created_at || '').slice(0, 19)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const REPORT_TYPES = [
  { id: 'users', label: 'User Registration Report' },
  { id: 'permissions', label: 'User Permissions Report' },
  { id: 'tools', label: 'Business Tools Usage Report' },
  { id: 'models', label: 'Analytical Models Usage Report' },
  { id: 'leads', label: 'Leads & Enquiries Report' },
  { id: 'consultations', label: 'Consultation Requests Report' },
  { id: 'admin_activity', label: 'Admin Activity Report' },
  { id: 'security', label: 'Security & Audit Report' },
];

export function ReportsExportsModule({
  range,
  onMessage,
  onError,
}: {
  range: string;
  onMessage: (m: string) => void;
  onError: (e: string) => void;
}) {
  const [history, setHistory] = useState<Array<{ name: string; by: string; at: string; count: number }>>([]);
  const [busy, setBusy] = useState<string | null>(null);

  async function generateReport(typeId: string, label: string, format: 'csv' | 'pdf') {
    setBusy(typeId);
    onError('');
    onMessage('');
    try {
      const res = await adminFetch(`/api/admin/analytics?section=export&type=${encodeURIComponent(typeId)}&range=${encodeURIComponent(range)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Report export failed');

      const rows: any[] = Array.isArray(json.rows) ? json.rows : [];
      setHistory((prev) => [
        { name: label, by: json.generatedBy || 'SUPER_ADMIN', at: json.generatedAt, count: rows.length },
        ...prev,
      ]);

      if (format === 'csv') {
        const keys = rows.length > 0 ? Object.keys(rows[0]) : ['empty'];
        const csvLines = [
          keys.join(','),
          ...rows.map((r) =>
            keys.map((k) => `"${String(r[k] ?? '').replace(/"/g, '""')}"`).join(',')
          ),
        ];
        const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `profitmachines-${typeId}-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
      } else {
        window.print();
      }
      onMessage(`Generated ${label} (${rows.length} records) and logged in audit trail.`);
    } catch (e: any) {
      onError(e?.message || 'Report export failed');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {REPORT_TYPES.map((rep) => (
          <div key={rep.id} className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-3">
            <div className="text-xs font-bold text-[#020617]">{rep.label}</div>
            <div className="text-[11px] text-slate-500">Range: {range}</div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy === rep.id}
                onClick={() => generateReport(rep.id, rep.label, 'csv')}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#2563EB] text-white text-[11px] font-semibold disabled:opacity-50"
              >
                Export CSV
              </button>
              <button
                type="button"
                disabled={busy === rep.id}
                onClick={() => generateReport(rep.id, rep.label, 'pdf')}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-[11px] font-semibold"
              >
                Print PDF
              </button>
            </div>
          </div>
        ))}
      </div>

      {history.length > 0 && (
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-2">
          <h3 className="text-xs font-bold text-[#020617]">Session Export History</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {history.map((h, i) => (
              <div key={i} className="py-2 flex justify-between">
                <span><strong>{h.name}</strong> ({h.count} rows) — by {h.by}</span>
                <span className="font-mono text-[11px] text-slate-400">{h.at.slice(0, 19)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function SystemSettingsModule({
  settingsData,
  onRefresh,
  onMessage,
  onError,
}: {
  settingsData: any;
  onRefresh: () => void;
  onMessage: (m: string) => void;
  onError: (e: string) => void;
}) {
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [sessionTtlHours, setSessionTtlHours] = useState('168');
  const [retentionDays, setRetentionDays] = useState('365');

  async function saveSetting(key: string, value: Record<string, unknown>) {
    onError('');
    onMessage('');
    const res = await adminFetch('/api/admin/governance?section=settings', {
      method: 'PUT',
      body: JSON.stringify({ settingKey: key, settingValue: value }),
    });
    const json = await res.json();
    if (!res.ok) {
      onError(json.error || 'Failed to save setting');
      return;
    }
    onMessage(`Saved setting "${key}" and logged in audit trail.`);
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-4 max-w-2xl">
        <h2 className="text-sm font-bold text-[#020617]">System Configuration &amp; Security Policies</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <label className="flex items-center gap-2 p-3 rounded-lg border border-slate-200">
            <input
              type="checkbox"
              checked={maintenanceMode}
              onChange={(e) => setMaintenanceMode(e.target.checked)}
            />
            <span>Enable Maintenance Mode Notice</span>
          </label>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Session Lifetime (hours)</label>
            <input
              value={sessionTtlHours}
              onChange={(e) => setSessionTtlHours(e.target.value)}
              className="w-full px-3 py-1.5 rounded border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Audit Retention (days)</label>
            <input
              value={retentionDays}
              onChange={(e) => setRetentionDays(e.target.value)}
              className="w-full px-3 py-1.5 rounded border border-slate-300"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            saveSetting('platform_security_policy', {
              maintenanceMode,
              sessionTtlHours: Number(sessionTtlHours) || 168,
              retentionDays: Number(retentionDays) || 365,
            })
          }
          className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold"
        >
          Save Platform Policy
        </button>
      </div>

      <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-3">
        <h3 className="text-xs font-bold text-[#020617]">Persisted Settings &amp; Environment Status</h3>
        <pre className="text-[11px] bg-slate-50 p-4 rounded-lg border border-slate-200 overflow-x-auto">
          {JSON.stringify(settingsData || {}, null, 2)}
        </pre>
      </div>
    </div>
  );
}

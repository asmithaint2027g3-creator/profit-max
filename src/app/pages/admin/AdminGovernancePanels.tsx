import React, { useState } from 'react';
import { Lock, Plus, Search, ShieldAlert, X } from 'lucide-react';
import {
  adminMutateFetch,
  ChartCard,
  ComparisonBarChart,
  ConversionFunnelChart,
  DataSourceBanner,
  DistributionDonutChart,
  exportRowsToCsv,
  KpiCard,
  TrendLineChart,
} from './AdminChartsAndToolbar';

export function WebsiteAnalyticsPanel({ data, loading }: { data: any; loading?: boolean }) {
  const s = data?.summary || {};
  const charts = data?.charts || {};
  const topPages: any[] = charts.topPages || [];
  const leastPages: any[] = charts.leastVisitedPages || [];

  return (
    <div className="space-y-4">
      <DataSourceBanner configured={data?.configured} dataSource={data?.dataSource} />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard label="Total Page Views" value={s.pageViews} tone="blue" loading={loading} />
        <KpiCard label="Unique Visitors" value={s.uniqueVisitors} tone="emerald" loading={loading} />
        <KpiCard label="CTA Interactions" value={s.ctaClicks} tone="blue" loading={loading} />
        <KpiCard label="Calculator Runs" value={s.calculatorRuns} tone="emerald" loading={loading} />
        <KpiCard label="Inbound Leads" value={s.leads} tone="blue" loading={loading} />
        <KpiCard label="Consultations" value={s.consultations} tone="emerald" loading={loading} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Daily Traffic & CTA Interactions" empty={!charts.dailyTraffic?.length} loading={loading}>
          <TrendLineChart data={charts.dailyTraffic || []} dataKey="pageViews" secondaryKey="ctaClicks" />
        </ChartCard>
        <ChartCard title="Page-to-Consultation Funnel" empty={!charts.conversionFunnel?.length} loading={loading}>
          <ConversionFunnelChart stages={charts.conversionFunnel || []} />
        </ChartCard>
        <ChartCard title="Top Visited Pages" empty={!topPages.length} loading={loading}>
          <ComparisonBarChart data={topPages.slice(0, 8)} xKey="path" yKey="pageViews" />
        </ChartCard>
        <ChartCard title="Lead Device Distribution" subtitle="Derived from collected lead user-agent headers" empty={!charts.deviceDistribution?.length} loading={loading}>
          <DistributionDonutChart data={charts.deviceDistribution || []} />
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200 text-xs font-bold text-[#020617]">
            Page Performance (Most Visited)
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3.5 py-2">Page Path</th>
                <th className="px-3.5 py-2">Views</th>
                <th className="px-3.5 py-2">CTA Clicks</th>
                <th className="px-3.5 py-2">CTR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {topPages.map((p) => {
                const ctr = p.pageViews > 0 ? `${Math.round((p.ctaClicks / p.pageViews) * 100)}%` : '0%';
                return (
                  <tr key={p.path}>
                    <td className="px-3.5 py-2 font-mono text-[11px]">{p.path}</td>
                    <td className="px-3.5 py-2 font-semibold">{p.pageViews}</td>
                    <td className="px-3.5 py-2">{p.ctaClicks}</td>
                    <td className="px-3.5 py-2 text-slate-500">{ctr}</td>
                  </tr>
                );
              })}
              {topPages.length === 0 && (
                <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">No page view events recorded.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200 text-xs font-bold text-[#020617]">
            Least Visited Pages & Browser Breakdown
          </div>
          <div className="p-4 space-y-3">
            <div className="space-y-1.5 text-xs">
              {leastPages.slice(0, 5).map((p) => (
                <div key={p.path} className="flex items-center justify-between border-b border-slate-100 pb-1">
                  <span className="font-mono text-[11px] text-slate-700 truncate">{p.path}</span>
                  <span className="font-semibold text-[#020617]">{p.pageViews} views</span>
                </div>
              ))}
              {leastPages.length === 0 && <div className="text-slate-400">No page data in selected range.</div>}
            </div>
            {(charts.browserDistribution || []).length > 0 && (
              <div className="pt-2 border-t border-slate-200">
                <div className="text-[11px] font-bold uppercase text-slate-500 mb-2">Browsers (Leads)</div>
                <div className="flex flex-wrap gap-2">
                  {charts.browserDistribution.map((b: any) => (
                    <span key={b.name} className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700">
                      {b.name}: {b.value}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ContentManagementPanel({ data, onReload }: { data: any; onReload: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [contentKey, setContentKey] = useState('');
  const [title, setTitle] = useState('');
  const [contentType, setContentType] = useState('Announcement');
  const [status, setStatus] = useState('Draft');
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);

  const items: any[] = data?.items || [];
  const published = items.filter((i) => i.status === 'Published').length;
  const draft = items.filter((i) => i.status === 'Draft').length;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await adminMutateFetch('/api/admin/governance?section=content', {
        method: 'POST',
        body: JSON.stringify({ contentKey, title, contentType, status, body }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to create content item');
      setShowForm(false);
      setContentKey('');
      setTitle('');
      setBody('');
      onReload();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <DataSourceBanner configured={data?.configured} dataSource={data?.dataSource} />
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700"
        >
          <Plus className="w-3.5 h-3.5" /> Add Content Item
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <KpiCard label="Total Content Items" value={items.length} tone="blue" />
        <KpiCard label="Published" value={published} tone="emerald" />
        <KpiCard label="Drafts" value={draft} tone="amber" />
      </div>

      {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2 text-xs text-red-800">{error}</div>}

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          <input required placeholder="Content Key (e.g. hero-banner-q4)" value={contentKey} onChange={(e) => setContentKey(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          <input required placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          <select value={contentType} onChange={(e) => setContentType(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-xs">
            <option value="Announcement">Announcement</option>
            <option value="Page Metadata">Page Metadata</option>
            <option value="Release Note">Release Note</option>
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-xs">
            <option value="Draft">Draft</option>
            <option value="Published">Published</option>
            <option value="Archived">Archived</option>
          </select>
          <textarea placeholder="Body / Content" value={body} onChange={(e) => setBody(e.target.value)} className="md:col-span-2 border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          <div className="md:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-1.5 text-xs bg-[#2563EB] text-white rounded-lg font-semibold">Save Content</button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
            <tr>
              <th className="px-3.5 py-2.5">Title & Key</th>
              <th className="px-3.5 py-2.5">Type</th>
              <th className="px-3.5 py-2.5">Status</th>
              <th className="px-3.5 py-2.5">Updated By</th>
              <th className="px-3.5 py-2.5">Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => (
              <tr key={item.id}>
                <td className="px-3.5 py-2.5">
                  <div className="font-semibold text-[#020617]">{item.title}</div>
                  <div className="text-[11px] font-mono text-slate-500">{item.content_key}</div>
                </td>
                <td className="px-3.5 py-2.5">{item.content_type}</td>
                <td className="px-3.5 py-2.5">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    item.status === 'Published' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                  }`}>
                    {item.status}
                  </span>
                </td>
                <td className="px-3.5 py-2.5 text-slate-600">{item.updated_by || '—'}</td>
                <td className="px-3.5 py-2.5 text-slate-500">{item.updated_at ? new Date(item.updated_at).toLocaleString() : '—'}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No managed content items yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function RolesPermissionsPanel({ data }: { data: any }) {
  const roles: any[] = data?.roles || [];
  const roleDistribution: any[] = data?.roleDistribution || [];
  const roleHistory: any[] = data?.roleChangeHistory || [];
  const securityEvents: any[] = data?.securityEvents || [];

  const totalAdmins = roles
    .filter((r) => r.role !== 'USER')
    .reduce((sum, r) => sum + Number(r.userCount || 0), 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard label="Total Administrators" value={totalAdmins} tone="blue" />
        <KpiCard label="Defined RBAC Roles" value={roles.length} tone="emerald" />
        <KpiCard label="Role Change Events" value={roleHistory.length} tone="amber" />
        <KpiCard label="Security / Access Events" value={securityEvents.length} tone={securityEvents.length > 0 ? 'red' : 'neutral'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Account Distribution by Role" empty={!roleDistribution.some((r) => r.value > 0)}>
          <DistributionDonutChart data={roleDistribution} />
        </ChartCard>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
            <ShieldAlert className="w-4 h-4 text-[#2563EB]" /> Recent Role & Security Audit
          </div>
          <div className="divide-y divide-slate-100 text-xs max-h-52 overflow-y-auto">
            {[...roleHistory, ...securityEvents].slice(0, 8).map((ev) => (
              <div key={ev.id} className="py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-[#020617] truncate">{ev.event_name}</div>
                  <div className="text-[11px] text-slate-500 truncate">
                    Actor: {ev.metadata?.actorId || ev.metadata?.actor_user_id || '—'} · Target: {ev.metadata?.targetRecordId || ev.metadata?.target_id || '—'}
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">{new Date(ev.created_at).toLocaleString()}</span>
              </div>
            ))}
            {roleHistory.length === 0 && securityEvents.length === 0 && (
              <div className="py-8 text-center text-slate-400">No role changes or security events recorded yet.</div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
          <Lock className="w-4 h-4 text-[#2563EB]" /> Authoritative Backend RBAC Matrix
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {roles.map((r) => (
            <div key={r.role} className="border border-slate-200 rounded-lg p-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-[#020617]">{r.role}</span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-semibold text-slate-700">
                  {r.userCount ?? 0} users
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {(r.permissions || []).map((p: string) => (
                  <span key={p} className="px-1.5 py-0.5 rounded bg-blue-50 text-[#2563EB] text-[10px] font-medium">
                    {p}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const AUDIT_CATEGORIES = [
  { id: 'ALL', label: 'All Events' },
  { id: 'user_registrations', label: 'Registrations' },
  { id: 'user_login_logs', label: 'User Logins' },
  { id: 'admin_login_logs', label: 'Admin Logins' },
  { id: 'admin_activity_logs', label: 'Admin Actions' },
  { id: 'role_permission_logs', label: 'Role Changes' },
  { id: 'security_logs', label: 'Security' },
  { id: 'application_logs', label: 'Applications' },
  { id: 'system_error_logs', label: 'System Errors' },
];

export function AuditLogsPanel({
  data,
  onFilter,
}: {
  data: any;
  onFilter: (params: { category?: string; search?: string; outcome?: string; page?: number }) => void;
}) {
  const [category, setCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [outcome, setOutcome] = useState('ALL');
  const [selectedLog, setSelectedLog] = useState<any | null>(null);

  const logs: any[] = data?.logs || [];

  return (
    <div className="space-y-4">
      <DataSourceBanner configured={data?.configured} dataSource={data?.dataSource} />

      <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {AUDIT_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCategory(c.id);
                onFilter({ category: c.id, search, outcome, page: 1 });
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                category === c.id ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search actor ID, event name, or event ID..."
              className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs"
            />
          </div>
          <select value={outcome} onChange={(e) => setOutcome(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs">
            <option value="ALL">All Outcomes</option>
            <option value="SUCCESS">SUCCESS</option>
            <option value="FAILURE">FAILURE</option>
            <option value="DENIED">DENIED</option>
          </select>
          <button
            type="button"
            onClick={() => onFilter({ category, search, outcome, page: 1 })}
            className="px-3.5 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={() => exportRowsToCsv('profitmachines-audit-logs.csv', logs)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="px-3.5 py-2.5">Event</th>
                <th className="px-3.5 py-2.5">Category</th>
                <th className="px-3.5 py-2.5">Actor</th>
                <th className="px-3.5 py-2.5">Outcome</th>
                <th className="px-3.5 py-2.5">Timestamp</th>
                <th className="px-3.5 py-2.5">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => {
                const m = log.metadata || {};
                const resStatus = m.outcome || m.result || 'RECORDED';
                return (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="px-3.5 py-2.5 font-semibold text-[#020617]">{log.event_name}</td>
                    <td className="px-3.5 py-2.5 text-slate-600">{log.event_category}</td>
                    <td className="px-3.5 py-2.5 text-slate-700">{m.actorId || m.actor_user_id || m.visitor_id || '—'}</td>
                    <td className="px-3.5 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        resStatus === 'SUCCESS' ? 'bg-emerald-50 text-emerald-700' : resStatus === 'FAILURE' || resStatus === 'DENIED' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {resStatus}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-500">{new Date(log.created_at).toLocaleString()}</td>
                    <td className="px-3.5 py-2.5">
                      <button type="button" onClick={() => setSelectedLog(log)} className="px-2 py-1 rounded border border-slate-300 text-[11px] font-semibold hover:bg-slate-100">
                        Details
                      </button>
                    </td>
                  </tr>
                );
              })}
              {logs.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No audit logs match the selected filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedLog && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 flex justify-end">
          <div className="w-full max-w-md bg-white h-full overflow-y-auto p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#020617]">{selectedLog.event_name}</h3>
                <p className="text-xs text-slate-500">{selectedLog.event_category}</p>
              </div>
              <button type="button" onClick={() => setSelectedLog(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <pre className="text-[11px] bg-slate-50 border border-slate-200 rounded-lg p-3 overflow-x-auto">
              {JSON.stringify(selectedLog, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

export function PlatformSettingsPanel({ data, onReload }: { data: any; onReload: () => void }) {
  const policy = data?.platformPolicy || {};
  const settings: any[] = data?.settings || [];
  const history: any[] = data?.configHistory || [];
  const [settingKey, setSettingKey] = useState('');
  const [settingJson, setSettingJson] = useState('{"enabled": true}');
  const [msg, setMsg] = useState<string | null>(null);

  const saveSetting = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      const parsed = JSON.parse(settingJson);
      const res = await adminMutateFetch('/api/admin/governance?section=settings', {
        method: 'PATCH',
        body: JSON.stringify({ settingKey, settingValue: parsed }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update setting');
      setMsg('Setting saved and audited.');
      setSettingKey('');
      onReload();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  return (
    <div className="space-y-4">
      <DataSourceBanner configured={data?.configured} dataSource={data?.dataSource} />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard label="Session TTL (Redis)" value={`${policy.redisSessionTtlDays ?? 7} days`} tone="emerald" />
        <KpiCard label="JWT Access TTL" value={`${policy.accessTokenTtlSeconds ?? 900}s`} tone="blue" />
        <KpiCard label="Bootstrap Completed" value={policy.bootstrapCompleted ? 'Yes' : 'Sheets Mode'} tone="blue" />
        <KpiCard label="Pending Sheets Queue" value={policy.pendingSheetsQueue ?? 0} tone={policy.pendingSheetsQueue > 0 ? 'amber' : 'emerald'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5 text-xs">
          <h3 className="font-bold uppercase tracking-wider text-slate-600">Authentication & Security Policy (Read-Only)</h3>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-slate-50 p-2.5 rounded-lg"><span className="text-slate-500 block">JWT Issuer</span><span className="font-semibold">{policy.jwtIssuer || 'profitmachines-auth'}</span></div>
            <div className="bg-slate-50 p-2.5 rounded-lg"><span className="text-slate-500 block">JWT Audience</span><span className="font-semibold">{policy.jwtAudience || 'profitmachines-client'}</span></div>
            <div className="bg-slate-50 p-2.5 rounded-lg"><span className="text-slate-500 block">Redis Session Guard</span><span className="font-semibold text-emerald-700">{policy.redisConfigured ? 'Enforced' : 'Not Configured'}</span></div>
            <div className="bg-slate-50 p-2.5 rounded-lg"><span className="text-slate-500 block">Email Verification</span><span className="font-semibold text-emerald-700">6-Digit OTP Active</span></div>
          </div>
        </div>

        <form onSubmit={saveSetting} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5 text-xs">
          <h3 className="font-bold uppercase tracking-wider text-slate-600">Update Non-Secret Platform Setting</h3>
          {msg && <div className="rounded bg-blue-50 border border-blue-200 px-3 py-1.5 text-blue-900">{msg}</div>}
          <input required placeholder="Setting Key (e.g. registration_policy)" value={settingKey} onChange={(e) => setSettingKey(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" />
          <textarea rows={2} value={settingJson} onChange={(e) => setSettingJson(e.target.value)} className="w-full font-mono border border-slate-300 rounded-lg px-3 py-1.5" />
          <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#2563EB] text-white font-semibold hover:bg-blue-700">
            Save Setting
          </button>
        </form>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
        <h3 className="font-bold uppercase tracking-wider text-slate-600">Stored Settings & Change History</h3>
        {settings.map((s) => (
          <div key={s.setting_key} className="flex items-center justify-between border-b border-slate-100 py-1.5">
            <span className="font-semibold">{s.setting_key}</span>
            <span className="font-mono text-slate-600">{JSON.stringify(s.setting_value)}</span>
          </div>
        ))}
        {settings.length === 0 && <div className="text-slate-400 py-2">No custom platform_settings overrides stored yet.</div>}
        {history.length > 0 && (
          <div className="pt-2 text-[11px] text-slate-500">
            Last setting change: {history[0]?.metadata?.target_id || '—'} at {new Date(history[0].created_at).toLocaleString()}
          </div>
        )}
      </div>
    </div>
  );
}

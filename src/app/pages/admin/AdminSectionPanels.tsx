import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Boxes,
  CheckCircle2,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  Shield,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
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

export { adminMutateFetch, DataSourceBanner, getCsrfTokenFromCookie } from './AdminChartsAndToolbar';

export function OverviewPanel({
  data,
  comparePrevious,
  loading,
  onNavigateTab,
}: {
  data: any;
  comparePrevious: boolean;
  loading?: boolean;
  onNavigateTab: (tab: any) => void;
}) {
  const m = data?.metrics || {};
  const pm = data?.previousMetrics || {};
  const charts = data?.charts || {};
  const widgets = data?.widgets || {};

  return (
    <div className="space-y-4">
      <DataSourceBanner configured={data?.configured} dataSource={data?.dataSource} />

      {/* Executive KPI Grid with Drill-Down */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <KpiCard label="Total Registered Users" value={m.totalUsers} tone="blue" loading={loading} onClick={() => onNavigateTab('users')} />
        <KpiCard label="Verified Users" value={m.verifiedUsers} tone="emerald" loading={loading} onClick={() => onNavigateTab('users')} />
        <KpiCard label="Active Users" value={m.activeUsers} tone="emerald" loading={loading} onClick={() => onNavigateTab('users')} />
        <KpiCard label="Suspended Users" value={m.suspendedUsers} tone={m.suspendedUsers > 0 ? 'red' : 'neutral'} loading={loading} onClick={() => onNavigateTab('users')} />
        <KpiCard label="Total Administrators" value={m.totalAdmins} tone="blue" loading={loading} onClick={() => onNavigateTab('roles')} />
        <KpiCard label="Total Leads" value={m.totalLeads} previousValue={pm.totalLeads} showCompare={comparePrevious} tone="blue" loading={loading} onClick={() => onNavigateTab('leads')} />
        <KpiCard label="Total Consultations" value={m.consultationRequests} previousValue={pm.consultationRequests} showCompare={comparePrevious} tone="emerald" loading={loading} onClick={() => onNavigateTab('enquiries')} />
        <KpiCard label="Total Applications" value={m.registeredApplications} tone="blue" loading={loading} onClick={() => onNavigateTab('applications')} />
        <KpiCard label="Website Page Views" value={m.websiteTrafficEvents} previousValue={pm.websiteTrafficEvents} showCompare={comparePrevious} tone="blue" loading={loading} onClick={() => onNavigateTab('analytics')} />
        <KpiCard label="CTA Interactions" value={m.ctaInteractions} previousValue={pm.ctaInteractions} showCompare={comparePrevious} tone="emerald" loading={loading} onClick={() => onNavigateTab('analytics')} />
      </div>

      {/* Primary BI Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard
          title="Website Traffic & CTA Trends"
          subtitle="Daily page views (blue) vs CTA interactions (emerald)"
          empty={!charts.trafficTrend?.length}
          loading={loading}
        >
          <TrendLineChart data={charts.trafficTrend || []} dataKey="pageViews" secondaryKey="ctaClicks" />
        </ChartCard>

        <ChartCard
          title="Lead Generation Trend"
          subtitle="Daily inbound leads in selected period"
          empty={!charts.leadTrend?.length}
          loading={loading}
        >
          <TrendLineChart data={charts.leadTrend || []} dataKey="count" color="#10B981" />
        </ChartCard>

        <ChartCard
          title="User Registration Growth"
          subtitle="Daily verified registrations"
          empty={!charts.registrationTrend?.length}
          loading={loading}
        >
          <TrendLineChart data={charts.registrationTrend || []} dataKey="count" color="#2563EB" />
        </ChartCard>

        <ChartCard
          title="Conversion Funnel"
          subtitle="Page Views → CTA Clicks → Leads → Consultations"
          empty={!charts.conversionFunnel?.length}
          loading={loading}
        >
          <ConversionFunnelChart stages={charts.conversionFunnel || []} />
        </ChartCard>
      </div>

      {/* Operational Command Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">Recent Registrations</h3>
            <button type="button" onClick={() => onNavigateTab('users')} className="text-xs font-semibold text-[#2563EB] hover:underline">
              View all
            </button>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {(widgets.recentRegistrations || []).slice(0, 5).map((u: any) => (
              <div key={u.id} className="py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-[#020617] truncate">{u.full_name || u.user_id}</div>
                  <div className="text-slate-500 truncate">{u.email}</div>
                </div>
                <span className="px-2 py-0.5 rounded bg-blue-50 text-[#2563EB] font-semibold text-[10px] shrink-0">
                  {u.role}
                </span>
              </div>
            ))}
            {(!widgets.recentRegistrations || widgets.recentRegistrations.length === 0) && (
              <div className="py-6 text-center text-slate-400">No registrations yet.</div>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">Recent Leads</h3>
            <button type="button" onClick={() => onNavigateTab('leads')} className="text-xs font-semibold text-[#2563EB] hover:underline">
              View all
            </button>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {(widgets.recentLeads || []).slice(0, 5).map((l: any) => (
              <div key={l.id} className="py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-[#020617] truncate">{l.full_name}</div>
                  <div className="text-slate-500 truncate">{l.source || l.submission_type}</div>
                </div>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px] uppercase shrink-0">
                  {l.status}
                </span>
              </div>
            ))}
            {(!widgets.recentLeads || widgets.recentLeads.length === 0) && (
              <div className="py-6 text-center text-slate-400">No leads in selected period.</div>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">Security & Queue Status</h3>
            <button type="button" onClick={() => onNavigateTab('integrations')} className="text-xs font-semibold text-[#2563EB] hover:underline">
              System health
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 mb-3">
            <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
              <div className="text-[11px] text-slate-500">Security Events</div>
              <div className="text-lg font-bold text-[#020617]">{m.securityEvents ?? 0}</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
              <div className="text-[11px] text-slate-500">Pending Sheets Queue</div>
              <div className="text-lg font-bold text-[#020617]">{m.sheetsPendingQueue ?? 0}</div>
            </div>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {(widgets.recentAdminActivity || []).slice(0, 4).map((ev: any) => (
              <div key={ev.id} className="py-1.5 flex items-center justify-between gap-2">
                <span className="font-medium text-slate-800 truncate">{ev.event_name}</span>
                <span className="text-[11px] text-slate-400 shrink-0">
                  {new Date(ev.created_at).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const ROLES = [
  'SUPER_ADMIN',
  'ADMIN',
  'OPERATIONS_MANAGER',
  'SALES_MANAGER',
  'CONTENT_MANAGER',
  'ANALYST',
  'USER',
];

export function UsersPanel({
  data,
  currentUserRole,
  onReload,
}: {
  data: any;
  currentUserRole: string;
  onReload: (params?: { search?: string; role?: string; status?: string; page?: number }) => void;
}) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'created_at' | 'full_name' | 'role'>('created_at');
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const users: any[] = data?.users || [];
  const analytics = data?.analytics || {};
  const availableApps: any[] = data?.availableApplications || [];

  const sortedUsers = useMemo(() => {
    return [...users].sort((a, b) => {
      if (sortBy === 'full_name') return String(a.full_name || '').localeCompare(String(b.full_name || ''));
      if (sortBy === 'role') return String(a.role || '').localeCompare(String(b.role || ''));
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
  }, [users, sortBy]);

  const updateUser = async (targetUserId: string, patch: { role?: string; accountStatus?: string }) => {
    setBusyId(targetUserId);
    setFeedback(null);
    try {
      const res = await adminMutateFetch('/api/admin/users', {
        method: 'PATCH',
        body: JSON.stringify({ targetUserId, ...patch }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Update failed');
      setFeedback('User updated successfully.');
      onReload({ search, role: roleFilter, status: statusFilter });
    } catch (e: any) {
      setFeedback(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const toggleAppAccess = async (userUuid: string, applicationId: string, granted: boolean) => {
    setBusyId(userUuid);
    setFeedback(null);
    try {
      const res = await adminMutateFetch('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          action: granted ? 'revoke_app_access' : 'grant_app_access',
          targetUserId: userUuid,
          applicationId,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update application access');
      setFeedback(granted ? 'Application access revoked.' : 'Application access granted.');
      onReload({ search, role: roleFilter, status: statusFilter });
    } catch (e: any) {
      setFeedback(e.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <DataSourceBanner configured={data?.configured} dataSource={data?.dataSource} />

      {/* User Intelligence Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <ChartCard title="Registration Trend" empty={!analytics.registrationTrend?.length}>
          <TrendLineChart data={analytics.registrationTrend || []} dataKey="count" color="#2563EB" />
        </ChartCard>
        <ChartCard title="Login Activity Trend" empty={!analytics.loginActivityTrend?.length}>
          <TrendLineChart data={analytics.loginActivityTrend || []} dataKey="count" color="#10B981" />
        </ChartCard>
        <ChartCard title="Verification & Status" empty={!analytics.verificationBreakdown?.length}>
          <DistributionDonutChart data={analytics.statusBreakdown || analytics.verificationBreakdown || []} />
        </ChartCard>
      </div>

      {/* Filters & Export */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by User ID, name, email, or company..."
            className="w-full pl-9 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs"
          />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs">
          <option value="ALL">All Roles</option>
          {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs">
          <option value="ALL">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Pending">Pending</option>
          <option value="Suspended">Suspended</option>
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs">
          <option value="created_at">Sort: Newest</option>
          <option value="full_name">Sort: Name</option>
          <option value="role">Sort: Role</option>
        </select>
        <button
          type="button"
          onClick={() => onReload({ search, role: roleFilter, status: statusFilter, page: 1 })}
          className="px-3.5 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700"
        >
          Apply
        </button>
        <button
          type="button"
          onClick={() => exportRowsToCsv('profitmachines-users.csv', sortedUsers)}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Export CSV
        </button>
      </div>

      {feedback && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs text-blue-900">
          {feedback}
        </div>
      )}

      {/* User Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="px-3.5 py-2.5">User ID & Name</th>
                <th className="px-3.5 py-2.5">Company</th>
                <th className="px-3.5 py-2.5">Verified</th>
                <th className="px-3.5 py-2.5">Role</th>
                <th className="px-3.5 py-2.5">Status</th>
                <th className="px-3.5 py-2.5">Apps</th>
                <th className="px-3.5 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedUsers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-3.5 py-2.5">
                    <div className="font-semibold text-[#020617]">{u.full_name}</div>
                    <div className="text-[11px] text-slate-500">{u.email} · {u.user_id}</div>
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-700">{u.company || '—'}</td>
                  <td className="px-3.5 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${u.email_verified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                      {u.email_verified ? 'Verified' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5">
                    <select
                      value={u.role}
                      disabled={busyId === u.id || (u.role === 'SUPER_ADMIN' && currentUserRole !== 'SUPER_ADMIN')}
                      onChange={(e) => updateUser(u.id, { role: e.target.value })}
                      className="border border-slate-300 rounded px-2 py-1 text-[11px] bg-white"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r} disabled={r === 'SUPER_ADMIN' && currentUserRole !== 'SUPER_ADMIN'}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      u.account_status === 'Active' ? 'bg-emerald-50 text-emerald-700' : u.account_status === 'Suspended' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
                    }`}>
                      {u.account_status}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-600">{(u.applications || []).length}</td>
                  <td className="px-3.5 py-2.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedUser(u)}
                      className="px-2 py-1 rounded border border-slate-300 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Details
                    </button>
                    {u.account_status === 'Active' ? (
                      <button
                        type="button"
                        disabled={busyId === u.id}
                        onClick={() => updateUser(u.id, { accountStatus: 'Suspended' })}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-red-200 text-red-700 hover:bg-red-50 text-[11px]"
                      >
                        <UserX className="w-3 h-3" /> Suspend
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === u.id}
                        onClick={() => updateUser(u.id, { accountStatus: 'Active' })}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-emerald-200 text-emerald-700 hover:bg-emerald-50 text-[11px]"
                      >
                        <UserCheck className="w-3 h-3" /> Activate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {sortedUsers.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No matching users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Detail & Application Access Drawer */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 flex justify-end">
          <div className="w-full max-w-md bg-white h-full overflow-y-auto p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#020617]">{selectedUser.full_name}</h3>
                <p className="text-xs text-slate-500">{selectedUser.user_id} · {selectedUser.email}</p>
              </div>
              <button type="button" onClick={() => setSelectedUser(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-lg"><span className="text-slate-500 block">Company</span><span className="font-semibold">{selectedUser.company || '—'}</span></div>
              <div className="bg-slate-50 p-2.5 rounded-lg"><span className="text-slate-500 block">Industry</span><span className="font-semibold">{selectedUser.industry || '—'}</span></div>
              <div className="bg-slate-50 p-2.5 rounded-lg"><span className="text-slate-500 block">Registered</span><span className="font-semibold">{selectedUser.created_at ? new Date(selectedUser.created_at).toLocaleDateString() : '—'}</span></div>
              <div className="bg-slate-50 p-2.5 rounded-lg"><span className="text-slate-500 block">Last Login</span><span className="font-semibold">{selectedUser.last_login_at ? new Date(selectedUser.last_login_at).toLocaleString() : 'Never'}</span></div>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Application Access</h4>
              <div className="space-y-2">
                {availableApps.map((app) => {
                  const granted = (selectedUser.applications || []).some((a: any) => a.applicationId === app.id);
                  return (
                    <div key={app.id} className="flex items-center justify-between border border-slate-200 rounded-lg px-3 py-2 text-xs">
                      <div>
                        <div className="font-semibold text-[#020617]">{app.name}</div>
                        <div className="text-[11px] text-slate-500">{app.status}</div>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === selectedUser.id}
                        onClick={() => toggleAppAccess(selectedUser.id, app.id, granted)}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                          granted ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-blue-50 text-[#2563EB] border border-blue-200'
                        }`}
                      >
                        {granted ? 'Revoke' : 'Grant'}
                      </button>
                    </div>
                  );
                })}
                {availableApps.length === 0 && (
                  <div className="text-xs text-slate-400">No applications registered yet.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ApplicationsPanel({ data, onReload }: { data: any; onReload: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [appUrl, setAppUrl] = useState('');
  const [category, setCategory] = useState('Enterprise Platform');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const summary = data?.summary || {};
  const charts = data?.charts || {};
  const apps: any[] = data?.applications || [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await adminMutateFetch('/api/admin/applications', {
        method: 'POST',
        body: JSON.stringify({ name, slug, appUrl, category, description }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to register application');
      setShowForm(false);
      setName('');
      setSlug('');
      setAppUrl('');
      setDescription('');
      onReload();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const toggleStatus = async (app: any) => {
    const nextStatus = app.status === 'Active' ? 'Disabled' : 'Active';
    try {
      const res = await adminMutateFetch('/api/admin/applications', {
        method: 'PATCH',
        body: JSON.stringify({ id: app.id, status: nextStatus }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || 'Failed to update application');
      }
      onReload();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DataSourceBanner configured={data?.configured} dataSource={data?.dataSource} />
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Register Application
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard label="Total Applications" value={summary.totalApplications} tone="blue" />
        <KpiCard label="Active Apps" value={summary.activeApplications} tone="emerald" />
        <KpiCard label="Restricted Apps" value={summary.restrictedApplications} tone="amber" />
        <KpiCard label="Unique Assigned Users" value={summary.uniqueAssignedUsers} tone="blue" />
        <KpiCard label="Calculator Runs" value={summary.calculatorExecutions} tone="emerald" />
        <KpiCard label="Diagnostic Runs" value={summary.diagnosticRuns} tone="blue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ChartCard title="Calculator Executions" empty={!charts.calculatorTrend?.length}>
          <TrendLineChart data={charts.calculatorTrend || []} dataKey="count" color="#2563EB" />
        </ChartCard>
        <ChartCard title="Diagnostic Usage" empty={!charts.diagnosticTrend?.length}>
          <TrendLineChart data={charts.diagnosticTrend || []} dataKey="count" color="#10B981" />
        </ChartCard>
        <ChartCard title="Top Calculators" empty={!charts.topCalculators?.length}>
          <ComparisonBarChart data={charts.topCalculators || []} xKey="name" yKey="count" />
        </ChartCard>
      </div>

      {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2 text-xs text-red-800">{error}</div>}

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          <input required placeholder="Application Name" value={name} onChange={(e) => setName(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          <input required placeholder="Slug (e.g. revenue-engine)" value={slug} onChange={(e) => setSlug(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          <input required placeholder="App URL (/workspace or https://...)" value={appUrl} onChange={(e) => setAppUrl(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          <input placeholder="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          <textarea placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} className="md:col-span-2 border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          <div className="md:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-1.5 text-xs bg-[#2563EB] text-white rounded-lg font-semibold">Save Application</button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
            <tr>
              <th className="px-3.5 py-2.5">Application</th>
              <th className="px-3.5 py-2.5">Category</th>
              <th className="px-3.5 py-2.5">Status</th>
              <th className="px-3.5 py-2.5">Users</th>
              <th className="px-3.5 py-2.5">Usage</th>
              <th className="px-3.5 py-2.5">Access</th>
              <th className="px-3.5 py-2.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {apps.map((app) => (
              <tr key={app.id} className="hover:bg-slate-50">
                <td className="px-3.5 py-2.5">
                  <div className="font-semibold text-[#020617] flex items-center gap-1.5">
                    <Boxes className="w-3.5 h-3.5 text-[#2563EB]" />
                    {app.name}
                  </div>
                  <a href={app.app_url} target="_blank" rel="noreferrer" className="text-[11px] text-[#2563EB] inline-flex items-center gap-1 hover:underline">
                    {app.app_url} <ExternalLink className="w-3 h-3" />
                  </a>
                </td>
                <td className="px-3.5 py-2.5 text-slate-600">{app.category}</td>
                <td className="px-3.5 py-2.5">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${app.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    {app.status}
                  </span>
                </td>
                <td className="px-3.5 py-2.5 font-semibold">{app.uniqueUsers ?? 0}</td>
                <td className="px-3.5 py-2.5">{app.usageCount ?? 0}</td>
                <td className="px-3.5 py-2.5 text-[11px] text-slate-600">{(app.allowed_roles || []).join(', ')}</td>
                <td className="px-3.5 py-2.5">
                  <button type="button" onClick={() => toggleStatus(app)} className="px-2.5 py-1 rounded border border-slate-300 text-[11px] font-semibold hover:bg-slate-100">
                    {app.status === 'Active' ? 'Disable' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
            {apps.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">No applications registered yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function LeadsEnquiriesPanel({
  data,
  dataset,
  onDatasetChange,
  onReload,
}: {
  data: any;
  dataset: string;
  onDatasetChange: (ds: string) => void;
  onReload: (params?: { search?: string; status?: string; dataset?: string }) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);

  const analytics = data?.analytics || {};
  const summary = analytics.summary || {};
  const records: any[] = data?.records || [];

  const updateStatus = async (id: string, status: string) => {
    await adminMutateFetch(`/api/admin/leads?dataset=${encodeURIComponent(dataset)}`, {
      method: 'PATCH',
      body: JSON.stringify({ id, status }),
    });
    onReload({ search, status: statusFilter, dataset });
  };

  return (
    <div className="space-y-4">
      <DataSourceBanner configured={data?.configured} dataSource={data?.dataSource} />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard label="Total Leads" value={summary.totalLeads} tone="blue" />
        <KpiCard label="New Leads" value={summary.newLeads} tone="amber" />
        <KpiCard label="Qualified" value={summary.qualifiedLeads} tone="emerald" />
        <KpiCard label="Converted" value={summary.convertedLeads} tone="emerald" />
        <KpiCard label="Consultations" value={summary.consultations} tone="blue" />
        <KpiCard label="Diagnostics" value={summary.diagnostics} tone="blue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ChartCard title="Lead Generation Trend" empty={!analytics.leadTrend?.length}>
          <TrendLineChart data={analytics.leadTrend || []} dataKey="count" color="#2563EB" />
        </ChartCard>
        <ChartCard title="Lead Source Distribution" empty={!analytics.sourceDistribution?.length}>
          <DistributionDonutChart data={analytics.sourceDistribution || []} />
        </ChartCard>
        <ChartCard title="Lead Status Funnel" empty={!analytics.statusFunnel?.length}>
          <ConversionFunnelChart stages={analytics.statusFunnel || []} />
        </ChartCard>
      </div>

      {/* Dataset Tabs + Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center gap-2">
        {[
          { id: 'leads', label: 'Inbound Leads' },
          { id: 'consultations', label: 'Consultations' },
          { id: 'diagnostics', label: 'Diagnostics' },
          { id: 'partners', label: 'Partner Apps' },
          { id: 'careers', label: 'Careers' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              onDatasetChange(t.id);
              onReload({ dataset: t.id, search, status: statusFilter });
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              dataset === t.id ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}

        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email..."
            className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs">
          <option value="ALL">All Statuses</option>
          {['new', 'contacted', 'qualified', 'in_progress', 'converted', 'closed'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => onReload({ dataset, search, status: statusFilter })}
          className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold"
        >
          Filter
        </button>
        <button
          type="button"
          onClick={() => exportRowsToCsv(`profitmachines-${dataset}.csv`, records)}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Export CSV
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="px-3.5 py-2.5">Contact / ID</th>
                <th className="px-3.5 py-2.5">Company / Industry</th>
                <th className="px-3.5 py-2.5">Source / Detail</th>
                <th className="px-3.5 py-2.5">Status</th>
                <th className="px-3.5 py-2.5">Created</th>
                <th className="px-3.5 py-2.5">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-3.5 py-2.5">
                    <div className="font-semibold text-[#020617]">{r.full_name || r.submission_id || r.id}</div>
                    <div className="text-[11px] text-slate-500">{r.email || '—'}</div>
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-700">{r.company_name || r.industry || '—'}</td>
                  <td className="px-3.5 py-2.5 text-slate-700">{r.source || r.interest_area || r.role_applied || r.primary_leakage_area || '—'}</td>
                  <td className="px-3.5 py-2.5">
                    {['leads', 'partners', 'careers'].includes(dataset) ? (
                      <select
                        value={r.status || 'new'}
                        onChange={(e) => updateStatus(r.id, e.target.value)}
                        className="border border-slate-300 rounded px-2 py-1 text-[11px] bg-white"
                      >
                        {['new', 'contacted', 'qualified', 'in_progress', 'converted', 'closed'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">Recorded</span>
                    )}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-500">{r.created_at ? new Date(r.created_at).toLocaleString() : '—'}</td>
                  <td className="px-3.5 py-2.5">
                    <button type="button" onClick={() => setSelectedRecord(r)} className="px-2 py-1 rounded border border-slate-300 text-[11px] font-semibold hover:bg-slate-100">
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
              {records.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedRecord && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 flex justify-end">
          <div className="w-full max-w-md bg-white h-full overflow-y-auto p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-[#020617]">Record Details</h3>
              <button type="button" onClick={() => setSelectedRecord(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <pre className="text-[11px] bg-slate-50 border border-slate-200 rounded-lg p-3 overflow-x-auto">
              {JSON.stringify(selectedRecord, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

export function IntegrationsPanel({ data, onReload }: { data: any; onReload?: () => void }) {
  const [flushing, setFlushing] = useState(false);
  const [flushMsg, setFlushMsg] = useState<string | null>(null);
  const integrations: any[] = data?.integrations || [];
  const queue = data?.queueSummary || { pending: 0, failed: 0, delivered: 0, recentErrors: [] };

  const handleFlushQueue = async () => {
    setFlushing(true);
    setFlushMsg(null);
    try {
      const res = await adminMutateFetch('/api/admin/governance?section=flush-sheets-queue', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Queue flush failed');
      setFlushMsg(`Processed ${json.processed}: ${json.delivered} delivered, ${json.failed} failed.`);
      onReload?.();
    } catch (e: any) {
      setFlushMsg(e.message);
    } finally {
      setFlushing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-500">
          {data?.checkedAt ? `Last server-side health check: ${new Date(data.checkedAt).toLocaleString()}` : 'Live integration monitoring'}
        </div>
        <button
          type="button"
          disabled={flushing}
          onClick={handleFlushQueue}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${flushing ? 'animate-spin' : ''}`} />
          Retry Pending Sheets Queue
        </button>
      </div>

      {flushMsg && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs text-blue-900">{flushMsg}</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {integrations.map((item) => {
          const healthy = item.status === 'Connected' || item.status === 'Configured';
          return (
            <div key={item.name} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Shield className="w-4 h-4 text-[#2563EB] shrink-0" />
                  <h4 className="text-xs font-bold text-[#020617] truncate">{item.name}</h4>
                </div>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                  healthy ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                }`}>
                  {healthy ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                  {item.status}
                </span>
              </div>
              <p className="text-[11px] text-slate-600">{item.dataSource}</p>
              {typeof item.latencyMs === 'number' && (
                <p className="text-[11px] text-slate-500">Response latency: <span className="font-semibold text-[#020617]">{item.latencyMs} ms</span></p>
              )}
              {item.error && <p className="text-[11px] text-red-600">{item.error}</p>}
            </div>
          );
        })}
      </div>

      {/* Sheets Delivery Queue Health */}
      <div className="grid grid-cols-3 gap-3">
        <KpiCard label="Sheets Queue: Delivered" value={queue.delivered} tone="emerald" />
        <KpiCard label="Sheets Queue: Pending" value={queue.pending} tone={queue.pending > 0 ? 'amber' : 'neutral'} />
        <KpiCard label="Sheets Queue: Failed" value={queue.failed} tone={queue.failed > 0 ? 'red' : 'neutral'} />
      </div>

      {queue.recentErrors?.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200 text-xs font-bold text-[#020617]">
            Pending / Failed Sheets Deliveries
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3.5 py-2">Event ID</th>
                <th className="px-3.5 py-2">Tab</th>
                <th className="px-3.5 py-2">Status</th>
                <th className="px-3.5 py-2">Attempts</th>
                <th className="px-3.5 py-2">Last Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {queue.recentErrors.map((err: any) => (
                <tr key={err.id}>
                  <td className="px-3.5 py-2 font-mono text-[11px]">{err.event_id}</td>
                  <td className="px-3.5 py-2">{err.tab_name}</td>
                  <td className="px-3.5 py-2">{err.status}</td>
                  <td className="px-3.5 py-2">{err.attempts}</td>
                  <td className="px-3.5 py-2 text-red-600 truncate max-w-xs">{err.last_error || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

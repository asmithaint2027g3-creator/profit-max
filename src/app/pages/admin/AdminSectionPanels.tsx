import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Plus,
  RefreshCw,
  Search,
  Shield,
  UserCheck,
  UserX,
  ExternalLink,
} from 'lucide-react';

export function getCsrfTokenFromCookie(): string | null {
  if (typeof document === 'undefined' || !document.cookie) return null;
  const pairs = document.cookie.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = decodeURIComponent(pair.slice(0, idx).trim());
    if (key === 'pm_csrf_token') {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

async function adminMutateFetch(
  url: string,
  method: 'POST' | 'PATCH',
  body: Record<string, any>
): Promise<Response> {
  const csrfToken = getCsrfTokenFromCookie();
  if (!csrfToken) {
    throw new Error('Missing CSRF security token. Please sign in again to refresh your session.');
  }

  return fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken,
    },
    credentials: 'include',
    body: JSON.stringify(body),
  });
}

export function DataSourceBanner({
  configured,
  dataSource,
  error,
}: {
  configured?: boolean;
  dataSource?: string;
  error?: string | null;
}) {
  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 flex items-center gap-2.5">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }
  if (configured === false) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Database className="w-4 h-4 shrink-0 text-amber-700" />
          <span>
            <strong>Data source not connected.</strong> Configure <code>SUPABASE_URL</code> and{' '}
            <code>SUPABASE_SERVICE_ROLE_KEY</code> on Vercel to load live records.
          </span>
        </div>
      </div>
    );
  }
  if (dataSource) {
    return (
      <div className="text-xs text-slate-500 flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-emerald-500" />
        <span>Connected Source: {dataSource}</span>
      </div>
    );
  }
  return null;
}

export function OverviewPanel({
  data,
  loading,
  range,
  setRange,
  customFrom,
  setCustomFrom,
  customTo,
  setCustomTo,
  onRefresh,
}: {
  data: any;
  loading: boolean;
  range: string;
  setRange: (r: string) => void;
  customFrom: string;
  setCustomFrom: (v: string) => void;
  customTo: string;
  setCustomTo: (v: string) => void;
  onRefresh: () => void;
}) {
  const m = data?.metrics || null;
  const cards = [
    { label: 'Total Registered Users', value: m?.totalUsers },
    { label: 'New Registrations', value: m?.newRegistrations },
    { label: 'Active Users', value: m?.activeUsers },
    { label: 'Pending Registrations', value: m?.pendingRegistrations },
    { label: 'Total Leads', value: m?.totalLeads },
    { label: 'New Enquiries', value: m?.newEnquiries },
    { label: 'Consultation Requests', value: m?.consultationRequests },
    { label: 'Diagnostic Requests', value: m?.diagnosticRequests },
    { label: 'Website Traffic Events', value: m?.websiteTrafficEvents },
    { label: 'Registered Applications', value: m?.registeredApplications },
    { label: 'Active Applications', value: m?.activeApplications },
  ];

  const leadTrend = data?.charts?.leadTrend || [];
  const statusDist = data?.charts?.leadStatusDistribution || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-slate-200 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'today', label: 'Today' },
            { id: '7d', label: 'Last 7 days' },
            { id: '30d', label: 'Last 30 days' },
            { id: '90d', label: 'Last 90 days' },
            { id: 'custom', label: 'Custom' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                range === opt.id
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
          {range === 'custom' && (
            <div className="flex items-center gap-2 ml-2">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs"
              />
              <span className="text-xs text-slate-500">to</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs"
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          {data?.refreshedAt && (
            <span className="text-xs text-slate-500">
              Refreshed: {new Date(data.refreshedAt).toLocaleTimeString()}
            </span>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#020617] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <DataSourceBanner configured={data?.configured} dataSource={data?.dataSource} error={data?.error} />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-xs font-medium text-slate-500 mb-1.5">{c.label}</div>
            <div className="text-2xl font-extrabold text-[#020617]">
              {c.value === null || c.value === undefined ? '—' : c.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-bold text-[#020617] mb-4">Lead Generation Trend</h3>
          {leadTrend.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-sm text-slate-500">
              No records available for selected date range.
            </div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={leadTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" stroke="#2563EB" fill="#dbeafe" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-bold text-[#020617] mb-4">Lead Status Distribution</h3>
          {statusDist.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-sm text-slate-500">
              No records available for selected date range.
            </div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusDist}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#2563EB" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-bold text-[#020617] mb-3">Recent Platform Activity</h3>
        {!data?.recentActivity?.length ? (
          <p className="text-sm text-slate-500">No records available.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.recentActivity.slice(0, 8).map((ev: any) => (
              <div key={ev.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                <div>
                  <span className="font-semibold text-[#020617]">{ev.event_name}</span>
                  <span className="ml-2 px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    {ev.event_category}
                  </span>
                </div>
                <span className="text-slate-500 shrink-0">
                  {new Date(ev.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function UsersPanel({
  data,
  currentUserId,
  currentUserRole,
  onReload,
  onSearchChange,
}: {
  data: any;
  currentUserId: string;
  currentUserRole: string;
  onReload: (params?: { search?: string; role?: string; status?: string }) => void;
  onSearchChange?: (s: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [confirmTarget, setConfirmTarget] = useState<{
    user: any;
    nextRole?: string;
    nextStatus?: string;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const users = data?.users || [];
  const isSuperAdmin = currentUserRole === 'SUPER_ADMIN';

  const applyUpdate = async () => {
    if (!confirmTarget) return;
    setBusy(true);
    setActionError(null);
    try {
      const res = await adminMutateFetch('/api/admin/users', 'PATCH', {
        targetUserId: confirmTarget.user.id,
        role: confirmTarget.nextRole,
        accountStatus: confirmTarget.nextStatus,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Update failed');
      setConfirmTarget(null);
      onReload({ search, role: roleFilter, status: statusFilter });
    } catch (e: any) {
      setActionError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <DataSourceBanner configured={data?.configured} dataSource={data?.dataSource} error={data?.error} />

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, user ID, or company..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              onSearchChange?.(e.target.value);
            }}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
        >
          <option value="ALL">All Roles</option>
          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
          <option value="ADMIN">ADMIN</option>
          <option value="OPERATIONS_MANAGER">OPERATIONS_MANAGER</option>
          <option value="SALES_MANAGER">SALES_MANAGER</option>
          <option value="CONTENT_MANAGER">CONTENT_MANAGER</option>
          <option value="ANALYST">ANALYST</option>
          <option value="USER">USER</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
        >
          <option value="ALL">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Pending">Pending</option>
          <option value="Suspended">Suspended</option>
        </select>
        <button
          type="button"
          onClick={() => onReload({ search, role: roleFilter, status: statusFilter })}
          className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 cursor-pointer"
        >
          Filter
        </button>
      </div>

      {actionError && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">
          {actionError}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        {users.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No records available.</div>
        ) : (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Last Login</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u: any) => {
                const isSelf = u.user_id === currentUserId;
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#020617]">{u.full_name}</div>
                      <div className="text-xs text-slate-500">
                        @{u.user_id} · {u.email}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{u.company || '—'}</td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-[#2563EB] border border-blue-200">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          u.account_status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {u.account_status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      {u.last_login_at ? new Date(u.last_login_at).toLocaleString() : 'Never'}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      {!isSelf && isSuperAdmin && u.role !== 'ADMIN' && u.role !== 'SUPER_ADMIN' && (
                        <button
                          type="button"
                          onClick={() => setConfirmTarget({ user: u, nextRole: 'ADMIN' })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer"
                        >
                          <Shield className="w-3.5 h-3.5" />
                          <span>Promote to Admin</span>
                        </button>
                      )}
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmTarget({
                              user: u,
                              nextStatus: u.account_status === 'Active' ? 'Suspended' : 'Active',
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          {u.account_status === 'Active' ? (
                            <>
                              <UserX className="w-3.5 h-3.5 text-rose-600" />
                              <span>Suspend</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Activate</span>
                            </>
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {confirmTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-[#020617]">Confirm Administrative Action</h3>
            <p className="text-sm text-slate-600">
              {confirmTarget.nextRole
                ? `Promote @${confirmTarget.user.user_id} (${confirmTarget.user.email}) to ${confirmTarget.nextRole}? This action is recorded in the immutable audit log.`
                : `Change account status for @${confirmTarget.user.user_id} to ${confirmTarget.nextStatus}?`}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyUpdate}
                disabled={busy}
                className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 cursor-pointer"
              >
                {busy ? 'Applying...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ApplicationsPanel({ data, onReload }: { data: any; onReload: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    slug: '',
    appUrl: '',
    category: 'Enterprise Platform',
    description: '',
  });
  const [error, setError] = useState<string | null>(null);

  const apps = data?.applications || [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await adminMutateFetch('/api/admin/applications', 'POST', form);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to register application');
        return;
      }
      setShowForm(false);
      setForm({ name: '', slug: '', appUrl: '', category: 'Enterprise Platform', description: '' });
      onReload();
    } catch (err: any) {
      setError(err.message || 'Failed to register application');
    }
  };

  const toggleStatus = async (app: any) => {
    setError(null);
    try {
      const res = await adminMutateFetch('/api/admin/applications', 'PATCH', {
        id: app.id,
        status: app.status === 'Active' ? 'Disabled' : 'Active',
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError(json.error || 'Failed to update application status');
        return;
      }
      onReload();
    } catch (err: any) {
      setError(err.message || 'Failed to update application status');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <DataSourceBanner configured={data?.configured} dataSource={data?.dataSource} error={data?.error} />
        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Register Application</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              placeholder="Application Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              required
              placeholder="Slug (e.g. revops-suite)"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              required
              placeholder="URL (e.g. https://app.profitmachines.ai)"
              value={form.appUrl}
              onChange={(e) => setForm({ ...form, appUrl: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <input
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-semibold cursor-pointer"
          >
            Save Application
          </button>
        </form>
      )}

      {apps.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No records available. Register a ProfitMachines web application to manage access and status.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {apps.map((app: any) => (
            <div key={app.id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#2563EB] uppercase">{app.category}</div>
                  <h3 className="text-base font-bold text-[#020617]">{app.name}</h3>
                  <p className="text-xs text-slate-600 mt-1">{app.description || '—'}</p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                    app.status === 'Active'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {app.status}
                </span>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                <a
                  href={app.app_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#2563EB] hover:underline inline-flex items-center gap-1"
                >
                  <span>{app.app_url}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => toggleStatus(app)}
                  className="px-3 py-1 rounded-lg border border-slate-300 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {app.status === 'Active' ? 'Disable' : 'Enable'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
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
  onDatasetChange: (d: string) => void;
  onReload: () => void;
}) {
  const [updateError, setUpdateError] = useState<string | null>(null);
  const records = data?.records || [];

  const updateStatus = async (id: string, status: string) => {
    setUpdateError(null);
    try {
      const res = await adminMutateFetch(
        `/api/admin/leads?dataset=${encodeURIComponent(dataset)}`,
        'PATCH',
        { id, status }
      );
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setUpdateError(json.error || 'Failed to update status');
        return;
      }
      onReload();
    } catch (err: any) {
      setUpdateError(err.message || 'Failed to update status');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'leads', label: 'Inbound Leads' },
            { id: 'consultations', label: 'Consultations' },
            { id: 'diagnostics', label: 'Diagnostics' },
            { id: 'partners', label: 'Partners' },
            { id: 'careers', label: 'Careers' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onDatasetChange(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                dataset === tab.id
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <DataSourceBanner configured={data?.configured} dataSource={data?.dataSource} error={data?.error} />
      </div>

      {updateError && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">
          {updateError}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        {records.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No records available.</div>
        ) : (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3 px-4">Contact / Record</th>
                <th className="py-3 px-4">Type / Source</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.map((r: any) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#020617]">
                      {r.full_name || r.primary_leakage_area || r.interest_area || r.id}
                    </div>
                    <div className="text-xs text-slate-500">{r.email || r.primary_challenge || ''}</div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    {r.submission_type || r.partner_type || r.role_applied || dataset}
                    {r.source ? ` · ${r.source}` : ''}
                  </td>
                  <td className="py-3 px-4">
                    {r.status ? (
                      <select
                        value={r.status}
                        onChange={(e) => updateStatus(r.id, e.target.value)}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold"
                      >
                        {['new', 'contacted', 'qualified', 'in_progress', 'converted', 'closed'].map(
                          (st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          )
                        )}
                      </select>
                    ) : (
                      <span className="text-xs text-slate-500">Linked</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500">
                    {r.created_at ? new Date(r.created_at).toLocaleString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function IntegrationsPanel({ data }: { data: any }) {
  const integrations = data?.integrations || [];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {integrations.map((intg: any) => (
          <div key={intg.name} className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#020617]">{intg.name}</h3>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                  intg.status === 'Connected' || intg.status === 'Configured'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{intg.status}</span>
              </span>
            </div>
            <p className="text-xs text-slate-600">{intg.dataSource}</p>
            {intg.error && <p className="text-xs text-rose-600">{intg.error}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

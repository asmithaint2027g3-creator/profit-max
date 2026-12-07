import React, { useState } from 'react';
import { X } from 'lucide-react';
import { adminFetch } from '../../auth/pkceClient';

const NINE_TOOLS = [
  'tool-01', 'tool-02', 'tool-03', 'tool-04', 'tool-05', 'tool-06', 'tool-07', 'tool-08', 'tool-09',
];
const TWENTY_FIVE_MODELS = Array.from({ length: 25 }, (_, i) => `model-${String(i + 1).padStart(2, '0')}`);

export function UsersModule({
  users,
  onRefresh,
  onMessage,
  onError,
}: {
  users: any[];
  onRefresh: () => void;
  onMessage: (msg: string) => void;
  onError: (err: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [appFilter, setAppFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'created_at' | 'full_name' | 'last_login_at'>('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [detailLoading, setDetailLoading] = useState(false);
  const [userDetail, setUserDetail] = useState<any>(null);
  const [editName, setEditName] = useState('');
  const [editCompany, setEditCompany] = useState('');

  async function patchUser(targetUserId: string, body: Record<string, unknown>, msg: string) {
    onError('');
    onMessage('');
    const res = await adminFetch('/api/admin/users', {
      method: 'PATCH',
      body: JSON.stringify({ targetUserId, ...body }),
    });
    const json = await res.json();
    if (!res.ok) {
      onError(json.error || 'Update failed');
      return false;
    }
    onMessage(msg);
    onRefresh();
    return true;
  }

  async function openDetail(id: string) {
    setDetailLoading(true);
    onError('');
    try {
      const res = await adminFetch(`/api/admin/users?detailId=${encodeURIComponent(id)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load user profile');
      setUserDetail(json);
      setEditName(json.profile?.full_name || '');
      setEditCompany(json.profile?.company || '');
    } catch (e: any) {
      onError(e?.message || 'Unable to load user profile');
    } finally {
      setDetailLoading(false);
    }
  }

  const filtered = users
    .filter((u) => {
      if (statusFilter !== 'ALL' && u.account_status !== statusFilter) return false;
      if (appFilter === 'tools' && !u.tools_access) return false;
      if (appFilter === 'analytics' && !u.analytics_access) return false;
      if (appFilter === 'admin' && !u.admin_access) return false;
      if (appFilter === 'none' && (u.tools_access || u.analytics_access || u.admin_access)) return false;
      if (!search) return true;
      const q = search.toLowerCase();
      return (
        String(u.full_name || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q) ||
        String(u.user_id || '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const av = String(a[sortBy] || '');
      const bv = String(b[sortBy] || '');
      return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
    });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-2 items-center">
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search name, email, or User ID..."
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 w-60"
          />
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Suspended">Suspended</option>
          </select>
          <select
            value={appFilter}
            onChange={(e) => { setAppFilter(e.target.value); setPage(1); }}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
          >
            <option value="ALL">All App Access</option>
            <option value="tools">Tools Authorized</option>
            <option value="analytics">Analytics Authorized</option>
            <option value="admin">Admin Authorized</option>
            <option value="none">No App Access</option>
          </select>
          <select
            value={`${sortBy}:${sortDir}`}
            onChange={(e) => {
              const [sb, sd] = e.target.value.split(':') as any;
              setSortBy(sb);
              setSortDir(sd);
            }}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
          >
            <option value="created_at:desc">Newest Registered</option>
            <option value="created_at:asc">Oldest Registered</option>
            <option value="last_login_at:desc">Latest Login</option>
            <option value="full_name:asc">Name A–Z</option>
          </select>
        </div>
        <div className="text-xs text-slate-500">
          Showing {paged.length} of {filtered.length} users
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b border-[#E2E8F0] text-slate-600">
            <tr>
              <th className="text-left px-4 py-2.5">User ID &amp; Name</th>
              <th className="text-left px-4 py-2.5">Email</th>
              <th className="text-left px-4 py-2.5">Role</th>
              <th className="text-left px-4 py-2.5">Registered / Last Login</th>
              <th className="text-left px-4 py-2.5">Status</th>
              <th className="text-left px-4 py-2.5">Applications</th>
              <th className="text-right px-4 py-2.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paged.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-2.5">
                  <div className="font-semibold text-[#020617]">{u.full_name}</div>
                  <div className="text-[11px] text-slate-500 font-mono">{u.user_id}</div>
                </td>
                <td className="px-4 py-2.5 text-slate-700">{u.email}</td>
                <td className="px-4 py-2.5">
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-semibold">
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-[11px] text-slate-500 font-mono">
                  <div>Reg: {String(u.created_at || '').slice(0, 10)}</div>
                  <div>Login: {u.last_login_at ? String(u.last_login_at).slice(0, 10) : 'Never'}</div>
                </td>
                <td className="px-4 py-2.5">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      u.account_status === 'Active'
                        ? 'bg-emerald-50 text-emerald-700'
                        : u.account_status === 'Suspended'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {u.account_status}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  <div className="flex flex-wrap gap-1">
                    {u.tools_access && (
                      <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[#2563EB] text-[10px] font-semibold">
                        Tools
                      </span>
                    )}
                    {u.analytics_access && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-[#10B981] text-[10px] font-semibold">
                        Analytics
                      </span>
                    )}
                    {u.admin_access && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold">
                        Admin
                      </span>
                    )}
                    {!u.tools_access && !u.analytics_access && !u.admin_access && (
                      <span className="text-[10px] text-slate-400">None</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-2.5 text-right space-x-1.5 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => openDetail(u.id)}
                    className="px-2 py-1 rounded border border-[#2563EB] text-[#2563EB] text-[11px] font-semibold hover:bg-blue-50"
                  >
                    Profile
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      patchUser(
                        u.id,
                        { accountStatus: u.account_status === 'Suspended' ? 'Active' : 'Suspended' },
                        `Account status updated.`
                      )
                    }
                    className="px-2 py-1 rounded border border-slate-300 text-[11px] font-semibold hover:bg-slate-100"
                  >
                    {u.account_status === 'Suspended' ? 'Reactivate' : 'Suspend'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-xs text-slate-600">
        <span>Page {page} of {totalPages}</span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1 rounded border border-slate-300 disabled:opacity-40 bg-white"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1 rounded border border-slate-300 disabled:opacity-40 bg-white"
          >
            Next
          </button>
        </div>
      </div>

      {/* Individual User Profile Drawer */}
      {(userDetail || detailLoading) && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex justify-end">
          <div className="w-full max-w-2xl bg-white h-full overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h2 className="text-base font-bold text-[#020617]">
                  {detailLoading ? 'Loading User Profile...' : userDetail?.profile?.full_name}
                </h2>
                <p className="text-xs text-slate-500 font-mono">
                  {userDetail?.profile?.user_id} · {userDetail?.profile?.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUserDetail(null)}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {userDetail && (
              <>
                {/* Edit Permitted Info */}
                <div className="bg-slate-50 rounded-xl border border-[#E2E8F0] p-4 space-y-3">
                  <div className="text-xs font-bold text-[#020617]">Account &amp; Registration Details</div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Full Name</label>
                      <input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Company</label>
                      <input
                        value={editCompany}
                        onChange={(e) => setEditCompany(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white"
                      />
                    </div>
                    <div>Role: <strong>{userDetail.profile.role}</strong></div>
                    <div>Status: <strong>{userDetail.profile.account_status}</strong></div>
                    <div>Registered: <strong>{String(userDetail.profile.created_at || '').slice(0, 19)}</strong></div>
                    <div>Last Login: <strong>{userDetail.profile.last_login_at ? String(userDetail.profile.last_login_at).slice(0, 19) : 'Never'}</strong></div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      patchUser(
                        userDetail.profile.id,
                        { fullName: editName, company: editCompany },
                        'User profile details updated.'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold"
                  >
                    Save Profile Details
                  </button>
                </div>

                {/* Runs & Documents */}
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl border border-[#E2E8F0] p-3">
                    <div className="text-[11px] text-slate-500">Tool Runs</div>
                    <div className="text-lg font-bold">{userDetail.toolRuns?.length || 0}</div>
                  </div>
                  <div className="rounded-xl border border-[#E2E8F0] p-3">
                    <div className="text-[11px] text-slate-500">Model Runs</div>
                    <div className="text-lg font-bold">{userDetail.modelRuns?.length || 0}</div>
                  </div>
                  <div className="rounded-xl border border-[#E2E8F0] p-3">
                    <div className="text-[11px] text-slate-500">Documents</div>
                    <div className="text-lg font-bold">{userDetail.documents?.length || 0}</div>
                  </div>
                </div>

                {/* Login History */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#020617]">Login &amp; Permission History</div>
                  <div className="max-h-48 overflow-y-auto border border-[#E2E8F0] rounded-xl divide-y divide-slate-100 text-xs">
                    {[...(userDetail.loginHistory || []), ...(userDetail.permissionHistory || [])]
                      .slice(0, 15)
                      .map((ev: any) => (
                        <div key={ev.id} className="px-3 py-2 flex justify-between">
                          <span className="font-medium">{ev.event_name}</span>
                          <span className="text-slate-400 font-mono">{String(ev.created_at || '').slice(0, 19)}</span>
                        </div>
                      ))}
                    {(userDetail.loginHistory || []).length + (userDetail.permissionHistory || []).length === 0 && (
                      <div className="px-3 py-4 text-slate-400 text-center">No recorded history.</div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function PermissionsMatrixModule({
  users,
  onRefresh,
  onMessage,
  onError,
}: {
  users: any[];
  onRefresh: () => void;
  onMessage: (msg: string) => void;
  onError: (err: string) => void;
}) {
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const selectedUser = users.find((u) => u.id === selectedUserId) || users[0] || null;
  const currentTools: string[] = Array.isArray(selectedUser?.permissionRecord?.tool_permissions)
    ? selectedUser.permissionRecord.tool_permissions
    : [];
  const currentModels: string[] = Array.isArray(selectedUser?.permissionRecord?.model_permissions)
    ? selectedUser.permissionRecord.model_permissions
    : [];

  async function updatePerm(targetId: string, patch: Record<string, unknown>) {
    onError('');
    onMessage('');
    const res = await adminFetch('/api/admin/users', {
      method: 'PATCH',
      body: JSON.stringify({ targetUserId: targetId, ...patch }),
    });
    const json = await res.json();
    if (!res.ok) {
      onError(json.error || 'Permission update failed');
      return;
    }
    onMessage('Permissions updated and audited.');
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-x-auto">
        <div className="p-4 border-b border-[#E2E8F0]">
          <h2 className="text-sm font-bold text-[#020617]">Application Entitlements Matrix</h2>
          <p className="text-xs text-slate-500">
            Backend-enforced access across Digital Presence, Tools, Analytics, and Admin Console.
          </p>
        </div>
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b border-[#E2E8F0] text-slate-600">
            <tr>
              <th className="text-left px-4 py-2.5">User</th>
              <th className="text-left px-4 py-2.5">Role</th>
              <th className="text-center px-4 py-2.5">Tools App</th>
              <th className="text-center px-4 py-2.5">Analytics App</th>
              <th className="text-center px-4 py-2.5">Admin Console</th>
              <th className="text-left px-4 py-2.5">Granted By / Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.slice(0, 50).map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-2.5">
                  <div className="font-semibold text-[#020617]">{u.full_name}</div>
                  <div className="text-[11px] text-slate-500">{u.email}</div>
                </td>
                <td className="px-4 py-2.5 font-mono text-[11px]">{u.role}</td>
                <td className="px-4 py-2.5 text-center">
                  <button
                    type="button"
                    onClick={() => updatePerm(u.id, { toolsAccess: !u.tools_access })}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                      u.tools_access ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {u.tools_access ? 'Granted' : 'Revoked'}
                  </button>
                </td>
                <td className="px-4 py-2.5 text-center">
                  <button
                    type="button"
                    onClick={() => updatePerm(u.id, { analyticsAccess: !u.analytics_access })}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                      u.analytics_access ? 'bg-[#10B981] text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {u.analytics_access ? 'Granted' : 'Revoked'}
                  </button>
                </td>
                <td className="px-4 py-2.5 text-center">
                  <button
                    type="button"
                    onClick={() => updatePerm(u.id, { adminAccess: !u.admin_access })}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                      u.admin_access ? 'bg-[#020617] text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {u.admin_access ? 'Granted' : 'Revoked'}
                  </button>
                </td>
                <td className="px-4 py-2.5 text-[11px] text-slate-500 font-mono">
                  {u.permissionRecord?.granted_by || 'system'} ·{' '}
                  {String(u.permissionRecord?.updated_at || u.updated_at || '').slice(0, 10)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Granular 9-Tool & 25-Model Permissions */}
      {selectedUser && (
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#020617]">
                Granular Tool (9) &amp; Model (25) Permissions
              </h3>
              <p className="text-xs text-slate-500">
                Assign individual tool or analytical model scopes for a selected user.
              </p>
            </div>
            <select
              value={selectedUser.id}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name} ({u.user_id})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700">9 Business Tools</div>
            <div className="flex flex-wrap gap-2">
              {NINE_TOOLS.map((t) => {
                const active = currentTools.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      const next = active ? currentTools.filter((x) => x !== t) : [...currentTools, t];
                      updatePerm(selectedUser.id, { toolPermissions: next });
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border ${
                      active
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'bg-white text-slate-600 border-slate-300'
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700">25 Analytical Models</div>
            <div className="flex flex-wrap gap-1.5">
              {TWENTY_FIVE_MODELS.map((m) => {
                const active = currentModels.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      const next = active ? currentModels.filter((x) => x !== m) : [...currentModels, m];
                      updatePerm(selectedUser.id, { modelPermissions: next });
                    }}
                    className={`px-2 py-1 rounded text-[11px] font-mono border ${
                      active
                        ? 'bg-[#10B981] text-white border-[#10B981]'
                        : 'bg-white text-slate-600 border-slate-300'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminControlModule({
  users,
  onRefresh,
  onMessage,
  onError,
}: {
  users: any[];
  onRefresh: () => void;
  onMessage: (msg: string) => void;
  onError: (err: string) => void;
}) {
  const [userId, setUserId] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('ADMIN');
  const [toolsAccess, setToolsAccess] = useState(false);
  const [analyticsAccess, setAnalyticsAccess] = useState(false);

  const admins = users.filter((u) => u.role !== 'USER');

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    onError('');
    onMessage('');
    const res = await adminFetch('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify({
        action: 'create_admin',
        userId,
        email,
        fullName,
        password,
        role,
        toolsAccess,
        analyticsAccess,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      onError(json.error || 'Failed to create Admin account');
      return;
    }
    onMessage(`Authorized Admin created: ${json.userId} (${json.role})`);
    setUserId('');
    setEmail('');
    setFullName('');
    setPassword('');
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreateAdmin}
        className="bg-white rounded-xl border border-[#E2E8F0] p-6 max-w-2xl space-y-4"
      >
        <div>
          <h2 className="text-sm font-bold text-[#020617]">Create Authorized Administrator Account</h2>
          <p className="text-xs text-slate-500">
            Super Admin only. Public registration is disabled for all administrative roles.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <input
            required
            placeholder="User ID (e.g. ops_admin)"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg"
          />
          <input
            required
            type="email"
            placeholder="Work Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg"
          />
          <input
            required
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ADMIN">Platform Admin (ADMIN)</option>
            <option value="OPERATIONS_MANAGER">User &amp; Ops Admin (OPERATIONS_MANAGER)</option>
            <option value="SALES_MANAGER">Sales &amp; CRM Admin (SALES_MANAGER)</option>
            <option value="CONTENT_MANAGER">Content Admin (CONTENT_MANAGER)</option>
            <option value="ANALYST">Analyst Admin (ANALYST)</option>
          </select>
        </div>
        <input
          required
          type="password"
          minLength={10}
          placeholder="Initial Strong Password (min 10 chars)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
        />
        <div className="flex gap-5 text-xs">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={toolsAccess} onChange={(e) => setToolsAccess(e.target.checked)} />
            <span>Grant Tools Access</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={analyticsAccess} onChange={(e) => setAnalyticsAccess(e.target.checked)} />
            <span>Grant Analytics Access</span>
          </label>
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold">
          Create Authorized Admin
        </button>
      </form>

      <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-x-auto">
        <div className="p-4 border-b border-[#E2E8F0]">
          <h3 className="text-sm font-bold text-[#020617]">Active Administrator Directory ({admins.length})</h3>
        </div>
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b border-[#E2E8F0] text-slate-600">
            <tr>
              <th className="text-left px-4 py-2.5">Admin ID &amp; Name</th>
              <th className="text-left px-4 py-2.5">Email</th>
              <th className="text-left px-4 py-2.5">Admin Role</th>
              <th className="text-left px-4 py-2.5">Status</th>
              <th className="text-left px-4 py-2.5">Created / Last Login</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {admins.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-2.5">
                  <div className="font-semibold text-[#020617]">{a.full_name}</div>
                  <div className="text-[11px] font-mono text-slate-500">{a.user_id}</div>
                </td>
                <td className="px-4 py-2.5">{a.email}</td>
                <td className="px-4 py-2.5">
                  <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold">
                    {a.role}
                  </span>
                </td>
                <td className="px-4 py-2.5">{a.account_status}</td>
                <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">
                  {String(a.created_at || '').slice(0, 10)} /{' '}
                  {a.last_login_at ? String(a.last_login_at).slice(0, 10) : 'Never'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

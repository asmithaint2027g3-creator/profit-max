import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Lock,
  LogOut,
  RefreshCw,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { adminFetch, AdminSessionUser, logoutAdmin } from '../auth/pkceClient';

type SuperAdminTab =
  | 'overview'
  | 'users'
  | 'admin-creation'
  | 'monitoring'
  | 'audit'
  | 'settings';

interface Props {
  user: AdminSessionUser;
}

export function SuperAdminDashboard({ user }: Props) {
  const [tab, setTab] = useState<SuperAdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [settingsData, setSettingsData] = useState<any>(null);
  const [search, setSearch] = useState('');

  // Create Admin state (Super Admin only)
  const [newUserId, setNewUserId] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState('ADMIN');
  const [newToolsAccess, setNewToolsAccess] = useState(false);
  const [newAnalyticsAccess, setNewAnalyticsAccess] = useState(false);

  const loadTab = useCallback(async (activeTab: SuperAdminTab) => {
    setLoading(true);
    setError(null);
    try {
      if (activeTab === 'overview' || activeTab === 'monitoring') {
        const res = await adminFetch('/api/admin/overview?range=30d');
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load platform overview');
        setOverview(json);
      } else if (activeTab === 'users' || activeTab === 'admin-creation') {
        const res = await adminFetch('/api/admin/users?pageSize=100');
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load users');
        setUsers(Array.isArray(json.users) ? json.users : []);
      } else if (activeTab === 'audit') {
        const res = await adminFetch('/api/admin/governance?section=audit');
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load audit logs');
        setAuditLogs(Array.isArray(json.logs) ? json.logs : []);
      } else if (activeTab === 'settings') {
        const res = await adminFetch('/api/admin/governance?section=settings');
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load system settings');
        setSettingsData(json);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to load section.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Super Admin Console | ProfitMachines';
    loadTab(tab);
  }, [tab, loadTab]);

  async function updateEntitlements(targetId: string, patch: Record<string, unknown>) {
    setError(null);
    setNotice(null);
    const res = await adminFetch('/api/admin/users', {
      method: 'PATCH',
      body: JSON.stringify({ targetUserId: targetId, ...patch }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Update failed');
      return;
    }
    setNotice('User permissions updated and audited.');
    loadTab(tab);
  }

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const res = await adminFetch('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify({
        action: 'create_admin',
        userId: newUserId,
        email: newEmail,
        fullName: newFullName,
        password: newPassword,
        role: newRole,
        toolsAccess: newToolsAccess,
        analyticsAccess: newAnalyticsAccess,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Failed to create Admin account');
      return;
    }
    setNotice(`Authorized Admin account created: ${json.userId} (${json.role})`);
    setNewUserId('');
    setNewEmail('');
    setNewFullName('');
    setNewPassword('');
    loadTab('admin-creation');
  }

  const filteredUsers = users.filter((u) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      String(u.user_id || '').toLowerCase().includes(q) ||
      String(u.email || '').toLowerCase().includes(q) ||
      String(u.full_name || '').toLowerCase().includes(q)
    );
  });

  const navItems: Array<{ id: SuperAdminTab; label: string; icon: any }> = [
    { id: 'overview', label: 'Platform Overview', icon: Activity },
    { id: 'users', label: 'User & App Permissions', icon: Users },
    { id: 'admin-creation', label: 'Admin Account Control', icon: UserPlus },
    { id: 'monitoring', label: 'Platform Monitoring', icon: ShieldCheck },
    { id: 'audit', label: 'Security & Audit Logs', icon: Lock },
    { id: 'settings', label: 'System Configuration', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="w-64 bg-[#020617] text-white flex flex-col justify-between shrink-0">
        <div>
          <div className="h-16 px-5 border-b border-slate-800 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#2563EB] flex items-center justify-center font-extrabold text-xs">
              PM
            </div>
            <div>
              <div className="text-sm font-bold">Super Admin</div>
              <div className="text-[10px] text-emerald-400 font-semibold">HIGHEST AUTHORITY</div>
            </div>
          </div>
          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium ${
                    tab === item.id ? 'bg-[#2563EB] text-white' : 'text-slate-300 hover:bg-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-slate-800 space-y-2 text-xs">
          <div className="px-2 text-slate-400 truncate">{user.email || user.userId}</div>
          <button
            type="button"
            onClick={logoutAdmin}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-700 hover:bg-slate-900 text-slate-200 font-semibold"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-500">ProfitMachines Admin Console · Super Admin Dashboard</div>
            <h1 className="text-sm font-bold text-[#020617]">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => loadTab(tab)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </header>

        <main className="p-6 max-w-7xl w-full mx-auto space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800">
              {error}
            </div>
          )}
          {notice && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800">
              {notice}
            </div>
          )}

          {(tab === 'overview' || tab === 'monitoring') && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-xs text-slate-500">Total Platform Users</div>
                <div className="text-2xl font-bold mt-1">{overview?.metrics?.totalUsers ?? '—'}</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-xs text-slate-500">Active Accounts</div>
                <div className="text-2xl font-bold text-emerald-700 mt-1">
                  {overview?.metrics?.activeUsers ?? '—'}
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-xs text-slate-500">Admin Accounts</div>
                <div className="text-2xl font-bold text-[#2563EB] mt-1">
                  {overview?.metrics?.totalAdmins ?? '—'}
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-xs text-slate-500">Calculator &amp; Model Runs</div>
                <div className="text-2xl font-bold mt-1">{overview?.metrics?.calculatorRuns ?? '—'}</div>
              </div>
            </div>
          )}

          {(tab === 'users' || tab === 'admin-creation') && (
            <div className="space-y-4">
              {tab === 'admin-creation' && (
                <form
                  onSubmit={handleCreateAdmin}
                  className="bg-white rounded-xl border border-slate-200 p-5 space-y-3"
                >
                  <h2 className="text-sm font-bold">Create &amp; Authorize New Admin Account (Super Admin Only)</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <input
                      type="text"
                      required
                      value={newUserId}
                      onChange={(e) => setNewUserId(e.target.value)}
                      placeholder="Admin User ID (e.g. pm_admin_ops)"
                      className="rounded-lg border border-slate-300 px-3 py-2"
                    />
                    <input
                      type="email"
                      required
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="Business Email"
                      className="rounded-lg border border-slate-300 px-3 py-2"
                    />
                    <input
                      type="text"
                      required
                      value={newFullName}
                      onChange={(e) => setNewFullName(e.target.value)}
                      placeholder="Full Name"
                      className="rounded-lg border border-slate-300 px-3 py-2"
                    />
                    <input
                      type="password"
                      required
                      minLength={10}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Initial Password (min 10 chars)"
                      className="rounded-lg border border-slate-300 px-3 py-2"
                    />
                    <select
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value)}
                      className="rounded-lg border border-slate-300 px-3 py-2 bg-white"
                    >
                      <option value="ADMIN">ADMIN</option>
                      <option value="OPERATIONS_MANAGER">OPERATIONS_MANAGER</option>
                      <option value="SALES_MANAGER">SALES_MANAGER</option>
                      <option value="CONTENT_MANAGER">CONTENT_MANAGER</option>
                      <option value="ANALYST">ANALYST</option>
                      <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                    </select>
                    <div className="flex items-center gap-4 px-2">
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={newToolsAccess}
                          onChange={(e) => setNewToolsAccess(e.target.checked)}
                        />
                        Tools Access
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={newAnalyticsAccess}
                          onChange={(e) => setNewAnalyticsAccess(e.target.checked)}
                        />
                        Analytics Access
                      </label>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold"
                  >
                    Authorize &amp; Create Admin
                  </button>
                </form>
              )}

              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-3">
                  <h3 className="text-sm font-bold">Users &amp; Application Permissions ({filteredUsers.length})</h3>
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search user ID, name, or email..."
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs w-64"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600">
                        <th className="py-2.5 px-3">User</th>
                        <th className="py-2.5 px-3">Role</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Admin Access</th>
                        <th className="py-2.5 px-3">Tools Access</th>
                        <th className="py-2.5 px-3">Analytics Access</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.map((u) => (
                        <tr key={u.id}>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold">{u.full_name || u.user_id}</div>
                            <div className="text-[11px] text-slate-500">{u.email}</div>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px]">{u.role}</td>
                          <td className="py-2.5 px-3">
                            <button
                              type="button"
                              onClick={() =>
                                updateEntitlements(u.id, {
                                  accountStatus: u.account_status === 'Active' ? 'Suspended' : 'Active',
                                })
                              }
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                                u.account_status === 'Active'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {u.account_status}
                            </button>
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="checkbox"
                              checked={Boolean(u.admin_access)}
                              onChange={(e) => updateEntitlements(u.id, { adminAccess: e.target.checked })}
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="checkbox"
                              checked={Boolean(u.tools_access)}
                              onChange={(e) => updateEntitlements(u.id, { toolsAccess: e.target.checked })}
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="checkbox"
                              checked={Boolean(u.analytics_access)}
                              onChange={(e) => updateEntitlements(u.id, { analyticsAccess: e.target.checked })}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'audit' && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 text-xs">
              <h3 className="text-sm font-bold">Security &amp; Audit Logs ({auditLogs.length})</h3>
              {auditLogs.slice(0, 25).map((l: any, idx: number) => (
                <div key={l.id || idx} className="py-2 border-b border-slate-100 flex justify-between">
                  <span>
                    <strong>{l.event_name || l.eventName}</strong> · {l.actor_user_id || l.actorUserId}
                  </span>
                  <span className="text-slate-400">{l.created_at || l.timestamp}</span>
                </div>
              ))}
            </div>
          )}

          {tab === 'settings' && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 text-xs space-y-2">
              <h3 className="text-sm font-bold">Platform System Configuration</h3>
              <pre className="bg-slate-900 text-slate-100 p-3 rounded-lg overflow-x-auto text-[11px]">
                {JSON.stringify(settingsData || {}, null, 2)}
              </pre>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

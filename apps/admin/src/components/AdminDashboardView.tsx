import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Boxes,
  Inbox,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Users,
} from 'lucide-react';
import { adminFetch, AdminSessionUser, logoutAdmin } from '../auth/pkceClient';
import { WorkManagementCentre } from './admin/WorkManagementCentre';
import { ProfitPoolMonitorPanel } from './admin/ProfitPoolMonitorPanel';

type AdminTab = 'overview' | 'users' | 'requests' | 'work-management' | 'profit-pool-monitor' | 'apps';

interface Props {
  user: AdminSessionUser;
  role: string;
}

export function AdminDashboardView({ user, role }: Props) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [apps, setApps] = useState<any[]>([]);

  const loadTab = useCallback(async (activeTab: AdminTab) => {
    setLoading(true);
    setError(null);
    try {
      if (activeTab === 'overview') {
        const res = await adminFetch('/api/admin/overview?range=30d');
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load overview');
        setOverview(json);
      } else if (activeTab === 'users') {
        const res = await adminFetch('/api/admin/users?pageSize=50');
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load assigned users');
        setUsers(Array.isArray(json.users) ? json.users : []);
      } else if (activeTab === 'requests') {
        const res = await adminFetch('/api/admin/leads?dataset=consultations');
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load registration & access requests');
        setLeads(Array.isArray(json.records) ? json.records : []);
      } else if (activeTab === 'apps') {
        const res = await adminFetch('/api/admin/applications');
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load applications');
        setApps(Array.isArray(json.applications) ? json.applications : []);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to load section.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Admin Dashboard | ProfitMachines';
    loadTab(tab);
  }, [tab, loadTab]);

  async function toggleUserAppAccess(targetId: string, field: 'toolsAccess' | 'analyticsAccess', value: boolean) {
    setError(null);
    setNotice(null);
    const res = await adminFetch('/api/admin/users', {
      method: 'PATCH',
      body: JSON.stringify({ targetUserId: targetId, [field]: value }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Action denied');
      return;
    }
    setNotice('User application permission updated.');
    loadTab('users');
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: any }> = [
    { id: 'overview', label: 'Admin Overview', icon: LayoutDashboard },
    { id: 'users', label: 'Assigned User Management', icon: Users },
    { id: 'requests', label: 'Registration & Requests', icon: Inbox },
    { id: 'work-management', label: 'Work Management & Jira', icon: BarChart3 },
    { id: 'profit-pool-monitor', label: 'Profit Pool Monitor', icon: Activity },
    { id: 'apps', label: 'Permitted App Monitoring', icon: Boxes },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      <aside className="w-64 bg-white border-r border-[#E2E8F0] flex flex-col justify-between shrink-0">
        <div>
          <div className="h-16 px-5 border-b border-[#E2E8F0] flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg border border-[#E2E8F0] bg-white p-0.5 flex items-center justify-center overflow-hidden">
              <img
                src="/brand-icon.png"
                alt="ProfitMachines Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="text-sm font-bold text-[#0F172A]">Admin Console</div>
              <div className="text-[10px] text-[#2563EB] font-semibold">{role}</div>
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
                    tab === item.id
                      ? 'bg-[#EFF6FF] text-[#2563EB] font-semibold'
                      : 'text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-[#E2E8F0] space-y-2 text-xs">
          <div className="px-2 text-[#64748B] truncate">{user.email || user.userId}</div>
          <button
            type="button"
            onClick={logoutAdmin}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-slate-100 text-[#0F172A] font-semibold"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-500">ProfitMachines Admin Console · Restricted Admin Scope</div>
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

          {tab === 'overview' && (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-xs text-slate-500">Active Users</div>
                <div className="text-2xl font-bold mt-1">{overview?.metrics?.activeUsers ?? '—'}</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-xs text-slate-500">Pending Registrations</div>
                <div className="text-2xl font-bold text-amber-700 mt-1">
                  {overview?.metrics?.pendingUsers ?? '—'}
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-xs text-slate-500">Recent Enquiries</div>
                <div className="text-2xl font-bold text-[#2563EB] mt-1">
                  {overview?.metrics?.newEnquiries ?? '—'}
                </div>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-200 text-sm font-bold">
                Assigned User Management (Standard Users)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600">
                      <th className="py-2.5 px-3">User</th>
                      <th className="py-2.5 px-3">Role</th>
                      <th className="py-2.5 px-3">Tools Access</th>
                      <th className="py-2.5 px-3">Analytics Access</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users
                      .filter((u) => String(u.role).toUpperCase() === 'USER')
                      .map((u) => (
                        <tr key={u.id}>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold">{u.full_name || u.user_id}</div>
                            <div className="text-[11px] text-slate-500">{u.email}</div>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px]">{u.role}</td>
                          <td className="py-2.5 px-3">
                            <input
                              type="checkbox"
                              checked={Boolean(u.tools_access)}
                              onChange={(e) => toggleUserAppAccess(u.id, 'toolsAccess', e.target.checked)}
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="checkbox"
                              checked={Boolean(u.analytics_access)}
                              onChange={(e) =>
                                toggleUserAppAccess(u.id, 'analyticsAccess', e.target.checked)
                              }
                            />
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'requests' && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 text-xs space-y-2">
              <h3 className="text-sm font-bold">Consultations &amp; Access Requests ({leads.length})</h3>
              {leads.slice(0, 20).map((r: any, idx: number) => (
                <div key={r.id || idx} className="py-2 border-b border-slate-100 flex justify-between">
                  <span>
                    <strong>{r.full_name || r.name || r.email}</strong> · {r.company || 'N/A'}
                  </span>
                  <span className="text-slate-400">{r.created_at}</span>
                </div>
              ))}
            </div>
          )}

          {tab === 'work-management' && <WorkManagementCentre />}
          {tab === 'profit-pool-monitor' && <ProfitPoolMonitorPanel />}

          {tab === 'apps' && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm">
                <BarChart3 className="w-4 h-4 text-[#2563EB]" />
                Permitted Applications ({apps.length})
              </div>
              {apps.map((a: any) => (
                <div key={a.id} className="py-2 border-b border-slate-100 flex justify-between">
                  <span className="font-semibold">{a.name}</span>
                  <span className="text-slate-500">{a.status}</span>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

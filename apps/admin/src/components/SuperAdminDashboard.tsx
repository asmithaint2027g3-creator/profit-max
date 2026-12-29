import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Boxes,
  Calculator,
  FileSpreadsheet,
  FileText,
  Inbox,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  Server,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { adminFetch, AdminSessionUser, logoutAdmin } from '../auth/pkceClient';
import { OverviewModule } from './admin/OverviewModule';
import { ContentManagementModule } from './admin/ContentManagementModule';
import { AdminControlModule, PermissionsMatrixModule, UsersModule } from './admin/UsersAndPermissionsModule';
import { ApplicationsMonitoringModule, EngineAnalyticsModule, LeadsOperationsModule } from './admin/OperationsModules';
import { InfrastructureIntegrationsModule, ReportsExportsModule, SecurityAuditModule, SystemSettingsModule } from './admin/GovernanceAndInfraModules';
import { WorkManagementCentre } from './admin/WorkManagementCentre';
import { ProfitPoolMonitorPanel } from './admin/ProfitPoolMonitorPanel';

type ControlTab =
  | 'overview'
  | 'users'
  | 'permissions'
  | 'admin-control'
  | 'applications'
  | 'tools-analytics'
  | 'models-analytics'
  | 'work-management'
  | 'profit-pool-monitor'
  | 'leads'
  | 'content'
  | 'infra'
  | 'audit'
  | 'reports'
  | 'settings';

interface Props {
  user: AdminSessionUser;
}

export function SuperAdminDashboard({ user }: Props) {
  const [tab, setTab] = useState<ControlTab>('overview');
  const [range, setRange] = useState<string>('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [appHealth, setAppHealth] = useState<any>(null);
  const [toolsData, setToolsData] = useState<any>(null);
  const [modelsData, setModelsData] = useState<any>(null);
  const [toolFilter, setToolFilter] = useState('');
  const [modelFilter, setModelFilter] = useState('');
  const [engineUserFilter, setEngineUserFilter] = useState('');
  const [leadDataset, setLeadDataset] = useState<'leads' | 'consultations' | 'diagnostics' | 'partners' | 'careers'>('leads');
  const [leadsData, setLeadsData] = useState<any>(null);
  const [integrations, setIntegrations] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [settingsData, setSettingsData] = useState<any>(null);
  const [contentData, setContentData] = useState<any>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [globalQuery, setGlobalQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  const rangeQuery =
    range === 'custom' && customFrom && customTo
      ? `range=custom&from=${encodeURIComponent(customFrom)}&to=${encodeURIComponent(customTo)}`
      : `range=${encodeURIComponent(range)}`;

  const loadTab = useCallback(
    async (activeTab: ControlTab) => {
      setLoading(true);
      setError(null);
      try {
        if (activeTab === 'overview') {
          const res = await adminFetch(`/api/admin/overview?${rangeQuery}`);
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Failed to load overview');
          setOverview(json);
        } else if (activeTab === 'users' || activeTab === 'permissions' || activeTab === 'admin-control') {
          const res = await adminFetch(`/api/admin/users?pageSize=100&${rangeQuery}`);
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Failed to load users');
          setUsers(Array.isArray(json.users) ? json.users : []);
        } else if (activeTab === 'applications') {
          const res = await adminFetch('/api/admin/analytics?section=app-health');
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Failed to check application health');
          setAppHealth(json);
        } else if (activeTab === 'tools-analytics') {
          const res = await adminFetch(
            `/api/admin/analytics?section=tools&${rangeQuery}&tool=${encodeURIComponent(toolFilter)}&user=${encodeURIComponent(engineUserFilter)}`
          );
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Failed to load tools analytics');
          setToolsData(json);
        } else if (activeTab === 'models-analytics') {
          const res = await adminFetch(
            `/api/admin/analytics?section=models&${rangeQuery}&tool=${encodeURIComponent(modelFilter)}&user=${encodeURIComponent(engineUserFilter)}`
          );
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Failed to load model analytics');
          setModelsData(json);
        } else if (activeTab === 'leads') {
          const res = await adminFetch(`/api/admin/leads?dataset=${leadDataset}&${rangeQuery}`);
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Failed to load records');
          setLeadsData(json);
        } else if (activeTab === 'content') {
          const res = await adminFetch('/api/admin/content');
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Failed to load content catalog');
          setContentData(json);
        } else if (activeTab === 'infra') {
          const res = await adminFetch('/api/admin/governance?section=integrations');
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Failed to check infrastructure');
          setIntegrations(json);
        } else if (activeTab === 'audit') {
          const res = await adminFetch(`/api/admin/governance?section=audit&${rangeQuery}`);
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Failed to load audit logs');
          setAuditLogs(Array.isArray(json.logs) ? json.logs : []);
        } else if (activeTab === 'settings') {
          const res = await adminFetch('/api/admin/governance?section=settings');
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Failed to load settings');
          setSettingsData(json);
        }
      } catch (err: any) {
        setError(err?.message || 'Unable to load section.');
      } finally {
        setLoading(false);
      }
    },
    [rangeQuery, toolFilter, modelFilter, engineUserFilter, leadDataset]
  );

  useEffect(() => {
    document.title = 'Super Admin Control Centre | ProfitMachines';
    loadTab(tab);
  }, [tab, loadTab]);

  useEffect(() => {
    adminFetch('/api/admin/analytics?section=notifications')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j && Array.isArray(j.notifications)) setNotifications(j.notifications);
      })
      .catch(() => {});
  }, []);

  async function runGlobalSearch(q: string) {
    setGlobalQuery(q);
    if (q.trim().length < 2) {
      setSearchResults(null);
      return;
    }
    const res = await adminFetch(`/api/admin/analytics?section=search&q=${encodeURIComponent(q.trim())}`);
    if (res.ok) setSearchResults(await res.json());
  }

  async function flushQueue() {
    setError(null);
    setNotice(null);
    const res = await adminFetch('/api/admin/governance?section=integrations', {
      method: 'POST',
      body: JSON.stringify({ action: 'flush_sheets_queue' }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Queue flush failed');
      return;
    }
    setNotice('Flushed pending Google Sheets delivery queue.');
    loadTab('infra');
  }

  const navGroups: Array<{ group: string; items: Array<{ id: ControlTab; label: string; icon: any }> }> = [
    {
      group: 'Control Centre',
      items: [{ id: 'overview', label: 'Platform Overview', icon: LayoutDashboard }],
    },
    {
      group: 'Identity & Access',
      items: [
        { id: 'users', label: 'Users & Accounts', icon: Users },
        { id: 'permissions', label: 'Permissions Matrix', icon: KeyRound },
        { id: 'admin-control', label: 'Admin Control', icon: UserPlus },
      ],
    },
    {
      group: 'Apps & Engines',
      items: [
        { id: 'applications', label: 'Applications Health', icon: Boxes },
        { id: 'tools-analytics', label: '9 Business Tools', icon: Calculator },
        { id: 'models-analytics', label: '25 Analytical Models', icon: BarChart3 },
        { id: 'work-management', label: 'Work Management & Jira', icon: Inbox },
        { id: 'profit-pool-monitor', label: 'Profit Pool Monitor', icon: Activity },
      ],
    },
    {
      group: 'Business Operations',
      items: [
        { id: 'leads', label: 'Leads & Enquiries', icon: Inbox },
        { id: 'content', label: 'Content Management', icon: FileText },
      ],
    },
    {
      group: 'Infra, Security & Governance',
      items: [
        { id: 'infra', label: 'Infra & Integrations', icon: Server },
        { id: 'audit', label: 'Security & Audit Logs', icon: Lock },
        { id: 'reports', label: 'Reports & Exports', icon: FileSpreadsheet },
        { id: 'settings', label: 'System Configuration', icon: Settings },
      ],
    },
  ];

  const activeGroup =
    navGroups.find((g) => g.items.some((i) => i.id === tab))?.group || 'Control Centre';
  const activeTitle =
    navGroups.flatMap((g) => g.items).find((i) => i.id === tab)?.label || 'Platform Overview';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      {/* Light Enterprise Sidebar */}
      <aside
        className={`${
          mobileNavOpen ? 'fixed inset-y-0 left-0 z-50 flex' : 'hidden'
        } w-64 bg-white border-r border-[#E2E8F0] flex-col justify-between shrink-0 lg:flex`}
      >
        <div>
          <div className="h-16 px-5 border-b border-[#E2E8F0] flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg border border-[#E2E8F0] bg-white p-0.5 flex items-center justify-center overflow-hidden">
                <img
                  src="/brand-icon.png"
                  alt="ProfitMachines Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div className="text-sm font-bold text-[#0F172A] leading-tight">ProfitMachines</div>
                <div className="text-[10px] text-[#2563EB] font-semibold">ENTERPRISE ADMIN</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden text-xs text-[#64748B]"
            >
              Close
            </button>
          </div>

          <nav className="p-3 space-y-4">
            {navGroups.map((g) => (
              <div key={g.group} className="space-y-1">
                <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                  {g.group}
                </div>
                {g.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setTab(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        tab === item.id
                          ? 'bg-[#EFF6FF] text-[#2563EB] font-semibold'
                          : 'text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-[#E2E8F0] space-y-3">
          <div className="text-[11px] text-[#64748B]">
            <div className="text-[#0F172A] font-semibold truncate">{user.userId}</div>
            <div className="truncate">{user.email}</div>
          </div>
          <button
            type="button"
            onClick={() => logoutAdmin()}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-slate-100 text-xs font-semibold text-[#0F172A]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#E2E8F0] px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-[#E2E8F0] text-[#0F172A]"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <ShieldCheck className="w-4 h-4 text-[#2563EB] shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] font-medium text-[#64748B] truncate">
                Admin Console / {activeGroup}
              </div>
              <h1 className="text-sm font-bold text-[#0F172A] truncate">{activeTitle}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 relative">
            {/* Global Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                value={globalQuery}
                onChange={(e) => runGlobalSearch(e.target.value)}
                placeholder="Global search..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 w-48 focus:w-64 transition-all"
              />
              {searchResults && (
                <div className="absolute right-0 mt-1 w-80 bg-white border border-[#E2E8F0] rounded-xl shadow-xl p-3 z-40 text-xs space-y-2">
                  <div className="flex justify-between font-bold text-[#020617]">
                    <span>Search Results</span>
                    <button type="button" onClick={() => setSearchResults(null)} className="text-slate-400">
                      Close
                    </button>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Users: {searchResults.users?.length || 0} · Leads: {searchResults.leads?.length || 0} · Apps:{' '}
                    {searchResults.applications?.length || 0}
                  </div>
                  {(searchResults.users || []).slice(0, 4).map((u: any) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => { setTab('users'); setSearchResults(null); }}
                      className="block w-full text-left px-2 py-1 rounded hover:bg-slate-50"
                    >
                      User: <strong>{u.full_name}</strong> ({u.user_id})
                    </button>
                  ))}
                  {(searchResults.leads || []).slice(0, 4).map((l: any) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => { setTab('leads'); setSearchResults(null); }}
                      className="block w-full text-left px-2 py-1 rounded hover:bg-slate-50"
                    >
                      Lead: <strong>{l.full_name}</strong> ({l.status})
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Date Filter */}
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
            >
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="custom">Custom Range</option>
            </select>
            {range === 'custom' && (
              <div className="flex items-center gap-1">
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="px-2 py-1 text-xs border border-slate-300 rounded"
                />
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="px-2 py-1 text-xs border border-slate-300 rounded"
                />
              </div>
            )}

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((o) => !o)}
                className="p-2 rounded-lg border border-slate-300 bg-white relative"
                title="System Notifications"
              >
                <Bell className="w-3.5 h-3.5 text-slate-700" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[9px] flex items-center justify-center font-bold">
                    {notifications.length > 9 ? '9+' : notifications.length}
                  </span>
                )}
              </button>
              {notificationsOpen && (
                <div className="absolute right-0 mt-1 w-80 bg-white border border-[#E2E8F0] rounded-xl shadow-xl p-3 z-40 text-xs space-y-2 max-h-80 overflow-y-auto">
                  <div className="font-bold text-[#020617]">System &amp; Security Alerts</div>
                  {notifications.length === 0 ? (
                    <div className="text-slate-400 py-3 text-center">No active alerts.</div>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.id} className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                        <div className="font-semibold text-[#020617]">{n.title}</div>
                        <div className="text-[11px] text-slate-500">{n.detail}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => loadTab(tab)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </header>

        <main className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-900">
              {error}
            </div>
          )}
          {notice && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
              {notice}
            </div>
          )}

          {tab === 'overview' && (
            <OverviewModule overview={overview} onNavigate={(t) => setTab(t as ControlTab)} />
          )}
          {tab === 'users' && (
            <UsersModule
              users={users}
              onRefresh={() => loadTab('users')}
              onMessage={(m) => setNotice(m || null)}
              onError={(e) => setError(e || null)}
            />
          )}
          {tab === 'permissions' && (
            <PermissionsMatrixModule
              users={users}
              onRefresh={() => loadTab('permissions')}
              onMessage={(m) => setNotice(m || null)}
              onError={(e) => setError(e || null)}
            />
          )}
          {tab === 'admin-control' && (
            <AdminControlModule
              users={users}
              onRefresh={() => loadTab('admin-control')}
              onMessage={(m) => setNotice(m || null)}
              onError={(e) => setError(e || null)}
            />
          )}
          {tab === 'applications' && <ApplicationsMonitoringModule appHealth={appHealth} />}
          {tab === 'work-management' && <WorkManagementCentre />}
          {tab === 'profit-pool-monitor' && <ProfitPoolMonitorPanel />}
          {tab === 'tools-analytics' && (
            <EngineAnalyticsModule
              title="9 Business Tools Analytics"
              data={toolsData}
              filterValue={toolFilter}
              userFilter={engineUserFilter}
              onFilterChange={setToolFilter}
              onUserFilterChange={setEngineUserFilter}
            />
          )}
          {tab === 'models-analytics' && (
            <EngineAnalyticsModule
              title="25 Analytical Models Monitoring"
              data={modelsData}
              filterValue={modelFilter}
              userFilter={engineUserFilter}
              onFilterChange={setModelFilter}
              onUserFilterChange={setEngineUserFilter}
            />
          )}
          {tab === 'leads' && (
            <LeadsOperationsModule
              dataset={leadDataset}
              data={leadsData}
              onDatasetChange={setLeadDataset}
              onRefresh={() => loadTab('leads')}
              onMessage={(m) => setNotice(m || null)}
              onError={(e) => setError(e || null)}
            />
          )}
          {tab === 'content' && (
            <ContentManagementModule
              contentData={contentData}
              onRefresh={() => loadTab('content')}
              setNotice={setNotice}
              setError={setError}
            />
          )}
          {tab === 'infra' && (
            <InfrastructureIntegrationsModule integrations={integrations} onFlushQueue={flushQueue} />
          )}
          {tab === 'audit' && <SecurityAuditModule logs={auditLogs} />}
          {tab === 'reports' && (
            <ReportsExportsModule
              range={range}
              onMessage={(m) => setNotice(m || null)}
              onError={(e) => setError(e || null)}
            />
          )}
          {tab === 'settings' && (
            <SystemSettingsModule
              settingsData={settingsData}
              onRefresh={() => loadTab('settings')}
              onMessage={(m) => setNotice(m || null)}
              onError={(e) => setError(e || null)}
            />
          )}
        </main>
      </div>
    </div>
  );
}

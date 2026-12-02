import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Boxes,
  FileText,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Plug,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  ApplicationsPanel,
  DataSourceBanner,
  IntegrationsPanel,
  LeadsEnquiriesPanel,
  OverviewPanel,
  UsersPanel,
} from './AdminSectionPanels';

type AdminTab =
  | 'overview'
  | 'users'
  | 'applications'
  | 'leads'
  | 'enquiries'
  | 'analytics'
  | 'content'
  | 'roles'
  | 'integrations'
  | 'audit'
  | 'settings';

const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'User Management', icon: Users },
  { id: 'applications', label: 'Application Management', icon: Boxes },
  { id: 'leads', label: 'Lead Management', icon: BarChart3 },
  { id: 'enquiries', label: 'Enquiries & Consultations', icon: Inbox },
  { id: 'analytics', label: 'Website Analytics', icon: Activity },
  { id: 'content', label: 'Content Management', icon: FileText },
  { id: 'roles', label: 'Roles & Permissions', icon: Lock },
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'audit', label: 'Activity & Audit Logs', icon: ShieldCheck },
  { id: 'settings', label: 'Platform Settings', icon: Settings },
];

export default function AdminDashboard() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [range, setRange] = useState('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [leadDataset, setLeadDataset] = useState('leads');

  const [overviewData, setOverviewData] = useState<any>(null);
  const [usersData, setUsersData] = useState<any>(null);
  const [appsData, setAppsData] = useState<any>(null);
  const [leadsData, setLeadsData] = useState<any>(null);
  const [govData, setGovData] = useState<any>(null);

  const loadSection = useCallback(
    async (activeTab: AdminTab, extra?: Record<string, string>) => {
      setLoading(true);
      try {
        if (activeTab === 'overview') {
          const qs = new URLSearchParams({ range, ...(customFrom ? { from: customFrom } : {}), ...(customTo ? { to: customTo } : {}) });
          const r = await fetch(`/api/admin/overview?${qs}`, { credentials: 'include' });
          setOverviewData(await r.json());
        } else if (activeTab === 'users') {
          const qs = new URLSearchParams(extra || {});
          const r = await fetch(`/api/admin/users?${qs}`, { credentials: 'include' });
          setUsersData(await r.json());
        } else if (activeTab === 'applications') {
          const r = await fetch('/api/admin/applications', { credentials: 'include' });
          setAppsData(await r.json());
        } else if (activeTab === 'leads' || activeTab === 'enquiries') {
          const ds = extra?.dataset || (activeTab === 'enquiries' && leadDataset === 'leads' ? 'consultations' : leadDataset);
          const r = await fetch(`/api/admin/leads?dataset=${encodeURIComponent(ds)}`, { credentials: 'include' });
          setLeadsData(await r.json());
        } else {
          const r = await fetch(`/api/admin/governance?section=${encodeURIComponent(activeTab)}`, {
            credentials: 'include',
          });
          setGovData(await r.json());
        }
      } catch (err: any) {
        console.error('[AdminDashboard] Load error:', err);
      } finally {
        setLoading(false);
      }
    },
    [range, customFrom, customTo, leadDataset]
  );

  useEffect(() => {
    document.title = 'Admin Dashboard | ProfitMachines';
    loadSection(tab);
  }, [tab, loadSection]);

  const currentNav = NAV_ITEMS.find((n) => n.id === tab) || NAV_ITEMS[0];

  const handleLogout = () => {
    logout();
    navigate('/sign-in', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-[#020617] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Collapsible Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#020617] text-white flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="h-16 px-5 border-b border-slate-800 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#2563EB] flex items-center justify-center font-extrabold text-xs">
                PM
              </div>
              <span className="font-bold text-sm tracking-tight">ProfitMachines Admin</span>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    if (item.id === 'enquiries' && leadDataset === 'leads') {
                      setLeadDataset('consultations');
                    }
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2563EB] text-white'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-slate-800">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-rose-300 hover:bg-rose-500/10 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div>
              <div className="text-[11px] text-slate-500">Admin / {currentNav.label}</div>
              <h1 className="text-base sm:text-lg font-bold text-[#020617]">{currentNav.label}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-bold">
              {role}
            </span>
            <span className="hidden sm:inline text-xs font-semibold text-slate-700">
              {user?.fullName || user?.userId}
            </span>
          </div>
        </header>

        <main className="p-4 sm:p-6 flex-1">
          {tab === 'overview' && (
            <OverviewPanel
              data={overviewData}
              loading={loading}
              range={range}
              setRange={setRange}
              customFrom={customFrom}
              setCustomFrom={setCustomFrom}
              customTo={customTo}
              setCustomTo={setCustomTo}
              onRefresh={() => loadSection('overview')}
            />
          )}

          {tab === 'users' && (
            <UsersPanel
              data={usersData}
              currentUserId={user?.userId || ''}
              currentUserRole={role}
              onReload={(params) => loadSection('users', params as any)}
            />
          )}

          {tab === 'applications' && (
            <ApplicationsPanel data={appsData} onReload={() => loadSection('applications')} />
          )}

          {(tab === 'leads' || tab === 'enquiries') && (
            <LeadsEnquiriesPanel
              data={leadsData}
              dataset={leadDataset}
              onDatasetChange={(d) => {
                setLeadDataset(d);
                loadSection(tab, { dataset: d });
              }}
              onReload={() => loadSection(tab, { dataset: leadDataset })}
            />
          )}

          {tab === 'integrations' && <IntegrationsPanel data={govData} />}

          {tab === 'roles' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(govData?.roles || []).map((r: any) => (
                <div key={r.role} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                  <div className="text-sm font-bold text-[#020617]">{r.role}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(r.permissions || []).length === 0 ? (
                      <span className="text-xs text-slate-500">Standard Workspace Access Only</span>
                    ) : (
                      r.permissions.map((p: string) => (
                        <span
                          key={p}
                          className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-mono"
                        >
                          {p}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'analytics' && (
            <div className="space-y-4">
              <DataSourceBanner configured={govData?.configured} dataSource={govData?.dataSource} />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <div className="text-xs text-slate-500">Page Views (Tracked)</div>
                  <div className="text-2xl font-extrabold text-[#020617]">
                    {govData?.summary?.pageViews ?? '—'}
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <div className="text-xs text-slate-500">CTA Interactions</div>
                  <div className="text-2xl font-extrabold text-[#020617]">
                    {govData?.summary?.ctaClicks ?? '—'}
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <div className="text-xs text-slate-500">Calculator Runs</div>
                  <div className="text-2xl font-extrabold text-[#020617]">
                    {govData?.summary?.calculatorRuns ?? '—'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'audit' && (
            <div className="space-y-4">
              <DataSourceBanner configured={govData?.configured} dataSource={govData?.dataSource} />
              <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                {(govData?.logs || []).length === 0 ? (
                  <div className="p-6 text-sm text-slate-500">No records available.</div>
                ) : (
                  govData.logs.map((log: any) => (
                    <div key={log.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                      <div>
                        <span className="font-bold text-[#020617]">{log.event_name}</span>
                        <span className="ml-2 text-slate-500">{JSON.stringify(log.metadata)}</span>
                      </div>
                      <span className="text-slate-500 shrink-0">
                        {new Date(log.created_at).toLocaleString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {(tab === 'content' || tab === 'settings') && (
            <div className="space-y-4">
              <DataSourceBanner configured={govData?.configured} dataSource={govData?.dataSource} />
              <div className="bg-white rounded-xl border border-slate-200 p-6 text-sm text-slate-600">
                {(govData?.items || govData?.settings || []).length === 0
                  ? 'No records available.'
                  : `${(govData?.items || govData?.settings).length} record(s) loaded from Supabase.`}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

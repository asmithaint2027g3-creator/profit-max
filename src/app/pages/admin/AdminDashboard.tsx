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
  Share2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AnalyticsToolbar } from './AdminChartsAndToolbar';
import {
  ApplicationsPanel,
  IntegrationsPanel,
  LeadsEnquiriesPanel,
  OverviewPanel,
  UsersPanel,
} from './AdminSectionPanels';
import {
  AuditLogsPanel,
  ContentManagementPanel,
  PlatformSettingsPanel,
  RolesPermissionsPanel,
  WebsiteAnalyticsPanel,
} from './AdminGovernancePanels';
import { LinkedInGrowthPanel } from './LinkedInGrowthPanel';

export type AdminTab =
  | 'overview'
  | 'users'
  | 'applications'
  | 'leads'
  | 'enquiries'
  | 'linkedin-growth'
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
  { id: 'linkedin-growth', label: 'LinkedIn Page Growth', icon: Share2 },
  { id: 'analytics', label: 'Website Analytics', icon: Activity },
  { id: 'content', label: 'Content Management', icon: FileText },
  { id: 'roles', label: 'Roles & Permissions', icon: Lock },
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'audit', label: 'Activity & Audit Logs', icon: ShieldCheck },
  { id: 'settings', label: 'Platform Settings', icon: Settings },
];

const TOOLBAR_TABS = new Set<AdminTab>([
  'overview',
  'users',
  'applications',
  'leads',
  'enquiries',
  'analytics',
  'audit',
]);

export default function AdminDashboard() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [range, setRange] = useState('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [comparePrevious, setComparePrevious] = useState(true);
  const [leadDataset, setLeadDataset] = useState('leads');
  const [lastRefreshed, setLastRefreshed] = useState<string | undefined>(undefined);

  const [overviewData, setOverviewData] = useState<any>(null);
  const [usersData, setUsersData] = useState<any>(null);
  const [appsData, setAppsData] = useState<any>(null);
  const [leadsData, setLeadsData] = useState<any>(null);
  const [govData, setGovData] = useState<any>(null);
  const [linkedinGrowthData, setLinkedinGrowthData] = useState<any>(null);

  const loadSection = useCallback(
    async (activeTab: AdminTab, extra?: Record<string, string>) => {
      setLoading(true);
      setLoadError(null);
      const baseRange = {
        range,
        ...(customFrom ? { from: customFrom } : {}),
        ...(customTo ? { to: customTo } : {}),
      };
      try {
        let res: Response;
        if (activeTab === 'overview') {
          res = await fetch(`/api/admin/overview?${new URLSearchParams(baseRange)}`, { credentials: 'include' });
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Failed to load overview');
          setOverviewData(json);
        } else if (activeTab === 'users') {
          const qs = new URLSearchParams({ ...baseRange, ...(extra || {}) });
          res = await fetch(`/api/admin/users?${qs}`, { credentials: 'include' });
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Failed to load users');
          setUsersData(json);
        } else if (activeTab === 'applications') {
          res = await fetch(`/api/admin/applications?${new URLSearchParams(baseRange)}`, { credentials: 'include' });
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Failed to load applications');
          setAppsData(json);
        } else if (activeTab === 'leads' || activeTab === 'enquiries') {
          const ds = extra?.dataset || (activeTab === 'enquiries' && leadDataset === 'leads' ? 'consultations' : leadDataset);
          const qs = new URLSearchParams({ ...baseRange, ...(extra || {}), dataset: ds });
          res = await fetch(`/api/admin/leads?${qs}`, { credentials: 'include' });
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Failed to load leads');
          setLeadsData(json);
        } else if (activeTab === 'linkedin-growth') {
          res = await fetch('/api/admin/linkedin-growth', { credentials: 'include' });
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Failed to load LinkedIn Page Growth');
          setLinkedinGrowthData(json);
        } else {
          const qs = new URLSearchParams({ ...baseRange, ...(extra || {}), section: activeTab });
          res = await fetch(`/api/admin/governance?${qs}`, { credentials: 'include' });
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || `Failed to load ${activeTab}`);
          setGovData(json);
        }
        setLastRefreshed(new Date().toISOString());
      } catch (err: any) {
        setLoadError(err?.message || 'Unable to load dashboard section.');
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
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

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
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    active ? 'bg-[#2563EB] text-white' : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-slate-800 space-y-2">
          <Link
            to="/workspace"
            className="block w-full text-center px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200"
          >
            User Workspace
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-700 hover:bg-slate-900 text-xs font-semibold text-slate-300"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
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
              <h1 className="text-sm sm:text-base font-bold text-[#020617]">{currentNav.label}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#2563EB] text-[11px] font-bold border border-blue-200">
              {role || 'USER'}
            </span>
            <span className="hidden sm:inline text-xs font-medium text-slate-600">
              {user?.fullName || user?.userId}
            </span>
          </div>
        </header>

        <main className="p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-4">
          {TOOLBAR_TABS.has(tab) && (
            <AnalyticsToolbar
              range={range}
              onRangeChange={setRange}
              customFrom={customFrom}
              customTo={customTo}
              onCustomFromChange={setCustomFrom}
              onCustomToChange={setCustomTo}
              comparePrevious={comparePrevious}
              onCompareChange={setComparePrevious}
              onRefresh={() => loadSection(tab)}
              refreshedAt={lastRefreshed}
              loading={loading}
            />
          )}

          {loadError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800">
              {loadError}
            </div>
          )}

          {tab === 'overview' && (
            <OverviewPanel
              data={overviewData}
              comparePrevious={comparePrevious}
              loading={loading}
              onNavigateTab={(nextTab) => setTab(nextTab)}
            />
          )}
          {tab === 'users' && (
            <UsersPanel
              data={usersData}
              currentUserRole={role || 'USER'}
              onReload={(p) =>
                loadSection('users', {
                  ...(p?.search ? { search: p.search } : {}),
                  ...(p?.role ? { role: p.role } : {}),
                  ...(p?.status ? { status: p.status } : {}),
                })
              }
            />
          )}
          {tab === 'applications' && (
            <ApplicationsPanel data={appsData} onReload={() => loadSection('applications')} />
          )}
          {(tab === 'leads' || tab === 'enquiries') && (
            <LeadsEnquiriesPanel
              data={leadsData}
              dataset={leadDataset}
              onDatasetChange={setLeadDataset}
              onReload={(p) =>
                loadSection(tab, {
                  ...(p?.dataset ? { dataset: p.dataset } : {}),
                  ...(p?.search ? { search: p.search } : {}),
                  ...(p?.status ? { status: p.status } : {}),
                })
              }
            />
          )}
          {tab === 'linkedin-growth' && (
            <LinkedInGrowthPanel
              data={linkedinGrowthData}
              loading={loading}
              onReload={() => loadSection('linkedin-growth')}
            />
          )}
          {tab === 'analytics' && <WebsiteAnalyticsPanel data={govData} loading={loading} />}
          {tab === 'content' && (
            <ContentManagementPanel data={govData} onReload={() => loadSection('content')} />
          )}
          {tab === 'roles' && <RolesPermissionsPanel data={govData} />}
          {tab === 'integrations' && (
            <IntegrationsPanel data={govData} onReload={() => loadSection('integrations')} />
          )}
          {tab === 'audit' && (
            <AuditLogsPanel
              data={govData}
              onFilter={(p) =>
                loadSection('audit', {
                  ...(p.category ? { category: p.category } : {}),
                  ...(p.search ? { search: p.search } : {}),
                  ...(p.outcome ? { outcome: p.outcome } : {}),
                })
              }
            />
          )}
          {tab === 'settings' && (
            <PlatformSettingsPanel data={govData} onReload={() => loadSection('settings')} />
          )}
        </main>
      </div>
    </div>
  );
}

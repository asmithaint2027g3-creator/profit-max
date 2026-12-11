import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  Building2,
  Calculator,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  FileUp,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  completePkceCallback,
  customerFetch,
  fetchSessionState,
  logoutCustomer,
  SessionState,
  startPkceLogin,
} from './auth/pkceClient';
import { CustomerSignInPage } from './components/CustomerSignInPage';
import { CUSTOMER_TOOLS_SCHEMA } from './data/toolsSchema';
import { ANALYTICAL_MODEL_SCHEMAS } from './lib/modelSchemas';
import { ExecutiveDashboardView } from './views/ExecutiveDashboardView';
import {
  DEFAULT_REPORTING_FILTER,
  ReportingPeriodFilterState,
} from './lib/reportingPeriod';
import { RevenueIntelligenceView } from './views/RevenueIntelligenceView';
import { ToolsDiagnosticsView } from './views/ToolsDiagnosticsView';
import { AnalyticsModelsView } from './views/AnalyticsModelsView';
import { DocumentIntelligenceView } from './views/DocumentIntelligenceView';
import { BusinessAdvisorView } from './views/BusinessAdvisorView';
import { IntegrationsView } from './views/IntegrationsView';
import { ReportsView } from './views/ReportsView';
import { AccessManagementView } from './views/AccessManagementView';
import { CustomerSettingsView } from './views/CustomerSettingsView';

const NAV_ITEMS = [
  { id: 'overview', label: 'Executive Overview', icon: LayoutDashboard, group: 'Executive Overview' },
  { id: 'revenue-intelligence', label: 'Revenue Intelligence', icon: Activity, group: 'Revenue Transformation' },
  { id: 'tools', label: 'Tools & Calculators', icon: Calculator, group: 'Tools & Diagnostics' },
  { id: 'analytics', label: 'Analytics & Models', icon: BarChart3, group: 'Analytics & AI' },
  { id: 'advisor', label: 'AI Business Advisor', icon: Bot, group: 'Analytics & AI' },
  { id: 'documents', label: 'Document Intelligence', icon: FileUp, group: 'Document Intelligence' },
  { id: 'integrations', label: 'CRM & Sheets Integrations', icon: Link2, group: 'Integrations' },
  { id: 'reports', label: 'Reports & Insights', icon: FileText, group: 'Reports & Administration' },
  { id: 'access', label: 'Access Management', icon: ShieldCheck, group: 'Reports & Administration' },
  { id: 'settings', label: 'Profile & Settings', icon: Settings, group: 'Reports & Administration' },
] as const;

const NAV_GROUPS = [
  'Executive Overview',
  'Revenue Transformation',
  'Tools & Diagnostics',
  'Analytics & AI',
  'Document Intelligence',
  'Integrations',
  'Reports & Administration',
] as const;

const VALID_TABS = new Set(NAV_ITEMS.map((i) => i.id));

function resolveTabFromLocation(): string {
  const pathSeg = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (pathSeg.startsWith('tools/')) return 'tools';
  if (VALID_TABS.has(pathSeg as any)) return pathSeg;
  const sp = new URLSearchParams(window.location.search);
  if (sp.get('tool')) return 'tools';
  if (sp.get('model')) return 'analytics';
  return 'overview';
}

export default function App() {
  const [session, setSession] = useState<SessionState | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeTab, setActiveTabState] = useState<string>(() => resolveTabFromLocation());
  const [workspace, setWorkspace] = useState<any>(null);
  const [velocityHistory, setVelocityHistory] = useState<any[]>([]);
  const [reportingPeriod, setReportingPeriod] = useState('Current Period');
  const [dateFilter, setDateFilter] = useState<ReportingPeriodFilterState>(DEFAULT_REPORTING_FILTER);
  const [currency, setCurrency] = useState('USD');

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  function setActiveTab(tabId: string) {
    setActiveTabState(tabId);
    setMobileMenuOpen(false);
    const nextPath = tabId === 'overview' ? '/' : `/${tabId}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  }

  async function loadWorkspace(periodOverride?: string) {
    try {
      const targetPeriod = periodOverride ?? reportingPeriod;
      const periodQuery =
        targetPeriod && targetPeriod !== 'Current Period'
          ? `&reportingPeriod=${encodeURIComponent(targetPeriod)}`
          : '';
      const [wsRes, velRes] = await Promise.all([
        customerFetch(`/api/customer?route=workspace-state${periodQuery}`),
        customerFetch('/api/customer?route=velocity-history'),
      ]);
      if (wsRes.ok) {
        const wsJson = await wsRes.json();
        setWorkspace(wsJson);
        if (wsJson?.manualInput?.currency) {
          setCurrency(String(wsJson.manualInput.currency).toUpperCase());
        }
        if (!periodOverride && wsJson?.manualInput?.reportingPeriod) {
          setReportingPeriod(String(wsJson.manualInput.reportingPeriod));
        }
      }
      if (velRes.ok) {
        const vJson = await velRes.json();
        setVelocityHistory(Array.isArray(vJson.records) ? vJson.records : []);
      }
    } catch {
      // Handled gracefully
    }
  }

  async function refreshSessionAndWorkspace() {
    const s = await fetchSessionState();
    setSession(s);
    if (s.authenticated) {
      await loadWorkspace();
    }
  }

  useEffect(() => {
    let mounted = true;
    async function boot() {
      if (window.location.pathname === '/auth/callback') {
        const sp = new URLSearchParams(window.location.search);
        const code = sp.get('code');
        const state = sp.get('state');
        if (code) {
          const done = await completePkceCallback(code, state);
          if (!done.ok && mounted) {
            setAuthError(done.error || 'Authentication callback failed.');
            setLoadingAuth(false);
            return;
          }
          window.history.replaceState({}, '', '/');
          setActiveTabState('overview');
        }
      }
      const handlePop = () => setActiveTabState(resolveTabFromLocation());
      window.addEventListener('popstate', handlePop);
      const s = await fetchSessionState();
      if (!mounted) return;
      setSession(s);
      setLoadingAuth(false);
      if (s.authenticated) {
        loadWorkspace();
      }
      return () => window.removeEventListener('popstate', handlePop);
    }
    boot();
    return () => {
      mounted = false;
    };
  }, []);

  const searchHits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const toolHits = CUSTOMER_TOOLS_SCHEMA.filter((t) => t.name.toLowerCase().includes(q)).map((t) => ({
      label: `${t.code}: ${t.name}`,
      category: 'Tool',
      tab: 'tools',
    }));
    const modelHits = ANALYTICAL_MODEL_SCHEMAS.filter((m) => m.name.toLowerCase().includes(q)).map((m) => ({
      label: `Model ${m.modelNumber}: ${m.name}`,
      category: 'Model',
      tab: 'analytics',
    }));
    return [...toolHits, ...modelHits].slice(0, 8);
  }, [searchQuery]);

  const realNotifications = useMemo(() => {
    const list: Array<{ title: string; detail: string; tab: string }> = [];
    const pendingDocs = (workspace?.documentExtractions || []).filter(
      (d: any) => d.extraction_status === 'PENDING_CONFIRMATION'
    );
    if (pendingDocs.length > 0) {
      list.push({
        title: `${pendingDocs.length} Document Extraction(s) Awaiting Confirmation`,
        detail: pendingDocs[0].filename,
        tab: 'documents',
      });
    }
    const hasManual = Object.keys(workspace?.manualInput?.metrics || {}).length > 0;
    if (!hasManual && velocityHistory.length === 0) {
      list.push({
        title: 'Workspace Data Setup Needed',
        detail: 'Enter manual metrics or upload a CSV/Excel sheet to unlock KPIs.',
        tab: 'settings',
      });
    }
    return list;
  }, [workspace, velocityHistory]);

  if (loadingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FB] text-sm text-[#64748B]">
        Verifying ProfitMachines workspace session...
      </div>
    );
  }

  if (!session?.authenticated || !session.user) {
    return (
      <CustomerSignInPage
        authError={authError}
        onSignIn={startPkceLogin}
        onRetry={async () => {
          setAuthError(null);
          setLoadingAuth(true);
          const s = await fetchSessionState();
          setSession(s);
          setLoadingAuth(false);
          if (s.authenticated) loadWorkspace();
        }}
      />
    );
  }

  const hasCustomerAccess =
    session.entitlements.toolsAccess ||
    session.entitlements.analyticsAccess ||
    session.entitlements.adminAccess;

  if (!hasCustomerAccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FB] p-6">
        <div className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-8 text-center shadow-xs">
          <ShieldAlert className="mx-auto h-10 w-10 text-[#D97706]" />
          <h1 className="mt-3 text-lg font-bold text-[#172033]">Access Not Entitled</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Your account ({session.user.email}) does not currently have Customer Intelligence entitlement.
          </p>
          <button
            onClick={() => logoutCustomer()}
            className="mt-5 rounded-lg border border-[#E2E8F0] px-4 py-2 text-sm font-medium text-[#172033]"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const activeNav = NAV_ITEMS.find((i) => i.id === activeTab) || NAV_ITEMS[0];
  const displayName = session.user.fullName || session.user.userId;
  const displayCompany = session.user.company || 'Company not set';

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Left Navigation Sidebar */}
      <aside
        className={`${
          mobileMenuOpen ? 'fixed inset-y-0 left-0 z-50 flex' : 'hidden'
        } ${sidebarCollapsed ? 'w-[72px]' : 'w-64'} shrink-0 flex-col border-r border-[#E2E8F0] bg-white transition-all lg:flex`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E2E8F0] bg-white p-0.5">
              <img
                src="/brand-icon.png"
                alt="ProfitMachines Logo"
                className="h-full w-full object-contain"
              />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-[#020617]">ProfitMachines</div>
                <div className="truncate text-[11px] text-[#64748B]">Revenue Intelligence</div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden rounded-md p-1 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] lg:inline-flex"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="text-[#64748B] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-3 overflow-y-auto p-2.5">
          {NAV_GROUPS.map((grp) => (
            <div key={grp} className="space-y-0.5">
              {!sidebarCollapsed && (
                <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">{grp}</div>
              )}
              {NAV_ITEMS.filter((i) => i.group === grp).map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    title={item.label}
                    className={`flex w-full items-center ${sidebarCollapsed ? 'justify-center px-2' : 'gap-2.5 px-3'} rounded-lg py-1.5 text-xs transition ${
                      active
                        ? 'border border-[#BFDBFE] bg-[#EFF6FF] font-semibold text-[#020617]'
                        : 'text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#2563EB]' : ''}`} />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="border-t border-[#E2E8F0] p-3 space-y-3">
          {!sidebarCollapsed && (
            <div className="rounded-xl border border-[#DBEAFE] bg-gradient-to-br from-[#F0F7FF] to-[#ECFDF5] p-3.5 text-center">
              <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#10B981] shadow-xs">
                <Activity className="h-4 w-4" />
              </div>
              <div className="text-xs font-bold leading-snug text-[#0F172A]">
                Drive Growth with AI-Powered Insights
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('advisor')}
                className="mt-2.5 inline-flex items-center gap-1 rounded-full border border-[#BFDBFE] bg-white px-3 py-1 text-[11px] font-semibold text-[#2563EB] hover:bg-[#EFF6FF]"
              >
                Explore More →
              </button>
            </div>
          )}
          {!sidebarCollapsed && (
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                <span className="truncate">{displayCompany}</span>
              </div>
              <div className="mt-0.5 truncate text-[11px] text-[#64748B]">{session.user.email}</div>
            </div>
          )}
          <button
            onClick={() => logoutCustomer()}
            title="Sign Out"
            className={`${sidebarCollapsed ? 'mx-auto flex justify-center' : 'inline-flex'} items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#DC2626]`}
          >
            <LogOut className="h-3.5 w-3.5" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Application Header */}
        <header className="flex h-16 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white px-5 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#172033] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="text-[11px] text-[#64748B]">
                ProfitMachines / Workspace / {activeNav.label}
              </div>
              <h1 className="truncate text-base font-bold text-[#0F172A]">{activeNav.label}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Global Search */}
            <div className="relative hidden md:block">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[#64748B]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search across ProfitMachines..."
                className="w-64 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pr-4 pl-8 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              />
              {searchHits.length > 0 && (
                <div className="absolute right-0 z-40 mt-1 w-72 rounded-xl border border-[#E2E8F0] bg-white p-2 shadow-lg">
                  {searchHits.map((hit, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setActiveTab(hit.tab);
                        setSearchQuery('');
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-[#F8FAFC]"
                    >
                      <span className="truncate font-medium text-[#172033]">{hit.label}</span>
                      <span className="ml-2 shrink-0 text-[10px] text-[#2563EB]">{hit.category}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Reporting Period */}
            <select
              value={reportingPeriod}
              onChange={(e) => {
                const next = e.target.value;
                setReportingPeriod(next);
                loadWorkspace(next);
              }}
              className="hidden rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#172033] sm:block"
            >
              <option value="Current Period">Current Period</option>
              {(workspace?.manualHistory || []).map((h: any) => (
                <option key={h.reportingPeriod} value={h.reportingPeriod}>
                  {h.reportingPeriod}
                </option>
              ))}
              {!((workspace?.manualHistory || []).some((h: any) => h.reportingPeriod === 'Q4 2026')) && (
                <option value="Q4 2026">Q4 2026</option>
              )}
              {!((workspace?.manualHistory || []).some((h: any) => h.reportingPeriod === 'FY 2026')) && (
                <option value="FY 2026">FY 2026</option>
              )}
            </select>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative rounded-lg border border-[#E2E8F0] bg-white p-2 text-[#64748B] hover:text-[#172033]"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {realNotifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#2563EB] text-[10px] font-bold text-white">
                    {realNotifications.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 z-40 mt-1 w-72 rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-lg">
                  <div className="mb-2 text-xs font-bold text-[#172033]">Workspace Notifications</div>
                  {realNotifications.length === 0 ? (
                    <p className="text-xs text-[#64748B]">All workspace data and confirmations are up to date.</p>
                  ) : (
                    <div className="space-y-2">
                      {realNotifications.map((n, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setActiveTab(n.tab);
                            setNotifOpen(false);
                          }}
                          className="block w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2 text-left hover:border-[#2563EB]"
                        >
                          <div className="text-xs font-semibold text-[#172033]">{n.title}</div>
                          <div className="text-[11px] text-[#64748B]">{n.detail}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* User Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((o) => !o)}
                className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] py-1 pr-3 pl-1.5 text-xs font-medium text-[#0F172A]"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2563EB] text-[10px] font-bold text-white">
                  {displayName.slice(0, 2).toUpperCase()}
                </span>
                <span className="hidden max-w-[120px] truncate font-semibold sm:inline">{displayName}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
              </button>
              {profileMenuOpen && (
                <div className="absolute right-0 z-40 mt-1 w-60 rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-lg">
                  <div className="border-b border-[#E2E8F0] pb-2">
                    <div className="text-xs font-bold text-[#172033]">{displayName}</div>
                    <div className="text-[11px] text-[#2563EB]">{displayCompany}</div>
                    <div className="text-[11px] text-[#64748B]">{session.user.email}</div>
                  </div>
                  <div className="mt-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('settings');
                        setProfileMenuOpen(false);
                      }}
                      className="block w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-[#172033] hover:bg-[#F8FAFC]"
                    >
                      Profile &amp; Company Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => logoutCustomer()}
                      className="block w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-[#DC2626] hover:bg-rose-50"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-5 lg:p-7">
          {activeTab === 'overview' && (
            <ExecutiveDashboardView
              user={session.user}
              workspace={workspace}
              velocityHistory={velocityHistory}
              reportingPeriod={reportingPeriod}
              setReportingPeriod={(next) => {
                setReportingPeriod(next);
                loadWorkspace(next);
              }}
              dateFilter={dateFilter}
              setDateFilter={setDateFilter}
              currency={currency}
              setCurrency={setCurrency}
              onNavigate={setActiveTab}
              onRefresh={() => loadWorkspace()}
            />
          )}
          {activeTab === 'revenue-intelligence' && (
            <RevenueIntelligenceView onUpdated={loadWorkspace} />
          )}
          {activeTab === 'tools' && (
            <ToolsDiagnosticsView
              onExecuted={loadWorkspace}
              workspace={workspace}
              velocityHistory={velocityHistory}
              dateFilter={dateFilter}
              setDateFilter={setDateFilter}
              currency={currency}
              setCurrency={setCurrency}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'analytics' && <AnalyticsModelsView onExecuted={loadWorkspace} />}
          {activeTab === 'documents' && <DocumentIntelligenceView onConfirmed={loadWorkspace} />}
          {activeTab === 'advisor' && <BusinessAdvisorView />}
          {activeTab === 'integrations' && (
            <IntegrationsView
              integrations={workspace?.integrations || []}
              onUpdated={loadWorkspace}
            />
          )}
          {activeTab === 'reports' && (
            <ReportsView workspace={workspace} onSaved={loadWorkspace} />
          )}
          {activeTab === 'access' && (
            <AccessManagementView
              user={session.user}
              workspace={workspace}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'settings' && (
            <CustomerSettingsView
              user={session.user}
              workspace={workspace}
              onSaved={refreshSessionAndWorkspace}
            />
          )}
        </main>
      </div>
    </div>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  Briefcase,
  Building2,
  Calculator,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  FileText,
  FileUp,
  Home,
  LayoutDashboard,
  Link2,
  ListChecks,
  LogOut,
  Megaphone,
  Menu,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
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
import { DomainIntelligenceView } from './views/DomainIntelligenceView';
import { ReportsView } from './views/ReportsView';
import { WorkflowManagementView } from './views/WorkflowManagementView';
import { AccessManagementView } from './views/AccessManagementView';
import { CustomerSettingsView } from './views/CustomerSettingsView';
import {
  ALL_VALID_ROUTE_IDS,
  findRouteLabel,
  findSectionForRoute,
  resolveCanonicalRoute,
  REVENUE_INTELLIGENCE_SECTIONS,
} from './lib/navigationSchema';
import { DEFAULT_SHARED_DOMAIN_FILTERS, SharedDomainFilters } from './lib/domainFilterEngine';
import { AiIntelligencePanel } from './components/AiIntelligencePanel';
import {
  generateVihanaDemoDataset,
  isVihanaDemoUser,
  resolveVihanaDemoActive,
} from './lib/vihanaDemoGenerator';

const SECTION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  crm: Briefcase,
  marketing: TrendingUp,
  ads: Megaphone,
  'customer-intel': Users,
  'revenue-profit': DollarSign,
  'ai-insights': Sparkles,
  integrations: Link2,
  'workspace-tools': Calculator,
  workflow: ListChecks,
  'admin-ops': FileText,
};

function resolveTabFromLocation(): string {
  const pathSeg = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (pathSeg.startsWith('tools/')) return 'tools';
  if (ALL_VALID_ROUTE_IDS.has(pathSeg)) return resolveCanonicalRoute(pathSeg);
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
  const [domainFilters, setDomainFilters] = useState<SharedDomainFilters>(DEFAULT_SHARED_DOMAIN_FILTERS);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>(() => {
    const initialSection = findSectionForRoute(resolveTabFromLocation());
    return initialSection ? { [initialSection]: true } : {};
  });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [aiPanelOpen, setAiPanelOpen] = useState(true);
  const [demoOverride, setDemoOverride] = useState<'on' | 'off' | null>(() => {
    try {
      const stored = window.sessionStorage.getItem('pm_vihana_demo_mode');
      return stored === '1' ? 'on' : stored === '0' ? 'off' : null;
    } catch {
      return null;
    }
  });
  const [demoSeed, setDemoSeed] = useState(20261215);

  const isVihanaAccount = Boolean(session?.authenticated) && isVihanaDemoUser(session?.user?.userId);
  const effectiveDemoMode = resolveVihanaDemoActive(
    Boolean(session?.authenticated),
    session?.user?.userId,
    demoOverride
  );

  function setDemoMode(next: boolean | ((prev: boolean) => boolean)) {
    const resolved = typeof next === 'function' ? next(effectiveDemoMode) : next;
    const nextOverride: 'on' | 'off' | null = isVihanaAccount ? (resolved ? 'on' : 'off') : null;
    setDemoOverride(nextOverride);
    try {
      if (isVihanaAccount) {
        window.sessionStorage.setItem('pm_vihana_demo_mode', resolved ? '1' : '0');
      } else {
        window.sessionStorage.removeItem('pm_vihana_demo_mode');
      }
    } catch {
      // Ignore storage errors
    }
  }

  useEffect(() => {
    if (!session) return;
    if (!session.authenticated || !isVihanaDemoUser(session.user?.userId)) {
      setDemoOverride(null);
      try {
        window.sessionStorage.removeItem('pm_vihana_demo_mode');
      } catch {
        // Ignore storage errors
      }
    }
  }, [session?.authenticated, session?.user?.userId]);

  function handleLogout() {
    setDemoOverride(null);
    try {
      window.sessionStorage.removeItem('pm_vihana_demo_mode');
    } catch {
      // Ignore storage errors
    }
    return logoutCustomer();
  }

  const demoDataset = useMemo(
    () => (effectiveDemoMode ? generateVihanaDemoDataset(session?.user?.userId, demoSeed) : null),
    [effectiveDemoMode, session?.user?.userId, demoSeed]
  );

  const effectiveWorkspace = useMemo(() => {
    if (!demoDataset) return workspace;
    return {
      ...(workspace || {}),
      isDemoMode: true,
      manualInput: demoDataset.manualHistory[demoDataset.manualHistory.length - 1] || null,
      manualHistory: demoDataset.manualHistory,
      standardEntities: demoDataset.standardEntities,
      dataQuality: demoDataset.dataQuality,
      recentExecutions: demoDataset.recentExecutions,
      documentExtractions: demoDataset.documentExtractions,
      reports: demoDataset.reports,
      demoSyncHistory: demoDataset.demoSyncHistory,
      demoRevenueIntelligence: demoDataset.demoRevenueIntelligence,
    };
  }, [workspace, demoDataset]);

  const effectiveVelocityHistory = useMemo(
    () => (demoDataset ? demoDataset.velocityHistory : velocityHistory),
    [demoDataset, velocityHistory]
  );

  useEffect(() => {
    if (demoDataset) setCurrency('INR');
  }, [demoDataset]);

  useEffect(() => {
    setDomainFilters((prev) => {
      if (prev.dateFilter === dateFilter && prev.currency === currency) return prev;
      return { ...prev, dateFilter, currency };
    });
  }, [dateFilter, currency]);

  function handleDomainFiltersChange(updater: React.SetStateAction<SharedDomainFilters>) {
    setDomainFilters((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (next.dateFilter !== dateFilter) setDateFilter(next.dateFilter);
      if (next.currency !== currency) setCurrency(next.currency);
      return next;
    });
  }

  function setActiveTab(tabId: string) {
    const resolved = resolveCanonicalRoute(tabId);
    setActiveTabState(resolved);
    setMobileMenuOpen(false);
    const ownerSection = findSectionForRoute(resolved);
    if (ownerSection) {
      setExpandedSections((prev) => ({ ...prev, [ownerSection]: true }));
    }
    const nextPath = resolved === 'overview' ? '/' : `/${resolved}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  }

  function toggleSidebarSection(sectionId: string) {
    setExpandedSections((prev) => ({ ...prev, [sectionId]: !prev[sectionId] }));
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
        if (wsJson?.manualInput?.currency && !effectiveDemoMode) {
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
    const handlePop = () => setActiveTabState(resolveTabFromLocation());
    window.addEventListener('popstate', handlePop);

    async function boot() {
      try {
        if (window.location.pathname === '/auth/callback') {
          const sp = new URLSearchParams(window.location.search);
          const code = sp.get('code');
          const state = sp.get('state');
          if (code) {
            const done = await completePkceCallback(code, state);
            window.history.replaceState({}, '', '/');
            if (!done.ok && mounted) {
              const existingSession = await fetchSessionState();
              if (existingSession.authenticated) {
                setSession(existingSession);
                setActiveTabState('overview');
                loadWorkspace();
                return;
              }
              setAuthError(done.error || 'Authentication callback failed.');
              return;
            }
            setActiveTabState('overview');
          } else {
            window.history.replaceState({}, '', '/');
          }
        }
        const s = await fetchSessionState();
        if (!mounted) return;
        setSession(s);
        if (s.authenticated) {
          loadWorkspace();
        }
      } catch (err: any) {
        if (mounted) {
          setAuthError(err?.message || 'Unable to verify session. Please sign in again.');
        }
      } finally {
        if (mounted) {
          setLoadingAuth(false);
        }
      }
    }
    boot();
    return () => {
      mounted = false;
      window.removeEventListener('popstate', handlePop);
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
            onClick={() => handleLogout()}
            className="mt-5 rounded-lg border border-[#E2E8F0] px-4 py-2 text-sm font-medium text-[#172033]"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const activeRouteLabel = findRouteLabel(activeTab);
  const activeSectionId = findSectionForRoute(activeTab);
  const displayName = session.user.fullName || session.user.userId;
  const displayCompany = session.user.company || 'Company not set';

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Left Navigation Sidebar — Deep Navy (#020617) */}
      <aside
        className={`${
          mobileMenuOpen ? 'fixed inset-y-0 left-0 z-50 flex' : 'hidden'
        } ${sidebarCollapsed ? 'w-[72px]' : 'w-60'} shrink-0 flex-col border-r border-[#0F172A] bg-[#020617] text-white transition-all lg:flex`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/15 bg-white p-0.5 shadow-sm">
              <img
                src="/brand-icon.png"
                alt="ProfitMachines Logo"
                className="h-full w-full object-contain"
              />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="truncate text-sm font-bold tracking-wide text-white">ProfitMachines</div>
                <div className="truncate text-[10.5px] font-medium text-[#A5B4FC]">Revenue Intelligence</div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white lg:inline-flex"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="text-slate-300 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="pm-sidebar-scroll flex-1 space-y-1.5 overflow-y-auto p-2.5">
          {REVENUE_INTELLIGENCE_SECTIONS.map((sec) => {
            const Icon = SECTION_ICONS[sec.id] || LayoutDashboard;
            if (sec.directTab) {
              const isActive = activeTab === sec.directTab;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveTab(sec.directTab!)}
                  title={sec.label}
                  className={`flex w-full items-center ${sidebarCollapsed ? 'justify-center px-2' : 'gap-2.5 px-3'} rounded-lg py-2 text-xs transition ${
                    isActive
                      ? 'bg-[#2563EB] font-semibold text-white shadow-sm shadow-[#2563EB]/30'
                      : 'font-medium text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-[#60A5FA]'}`} />
                  {!sidebarCollapsed && <span className="truncate">{sec.label}</span>}
                </button>
              );
            }

            const isExpanded = Boolean(expandedSections[sec.id]);
            const hasActiveChild = activeSectionId === sec.id;

            return (
              <div key={sec.id} className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    if (sidebarCollapsed) {
                      setSidebarCollapsed(false);
                      setExpandedSections((prev) => ({ ...prev, [sec.id]: true }));
                    } else {
                      toggleSidebarSection(sec.id);
                    }
                  }}
                  title={sec.label}
                  aria-expanded={isExpanded}
                  className={`flex w-full items-center ${sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-3'} rounded-lg py-2 text-xs transition ${
                    hasActiveChild
                      ? 'bg-white/12 font-semibold text-white'
                      : 'font-medium text-slate-200 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon className={`h-4 w-4 shrink-0 ${hasActiveChild ? 'text-[#38BDF8]' : 'text-slate-400'}`} />
                    {!sidebarCollapsed && <span className="truncate">{sec.label}</span>}
                  </span>
                  {!sidebarCollapsed && (
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${
                        isExpanded ? 'rotate-0' : '-rotate-90'
                      }`}
                    />
                  )}
                </button>
                {!sidebarCollapsed && isExpanded && (
                  <div className="ml-3.5 space-y-0.5 border-l border-white/15 pl-2.5">
                    {sec.items.map((item) => {
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActiveTab(item.id)}
                          title={item.label}
                          className={`flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-[11.5px] transition ${
                            isActive
                              ? 'bg-[#2563EB] font-semibold text-white shadow-sm'
                              : 'text-slate-300 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-white/10 p-3">
          {!sidebarCollapsed && (
            <div className="rounded-xl border border-[#6366F1]/30 bg-gradient-to-br from-[#111A2E] via-[#1E1B4B] to-[#312E81] p-3.5 text-center shadow-inner">
              <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-[#38BDF8]">
                <TrendingUp className="h-4 w-4" />
              </div>
              <div className="text-xs font-bold leading-snug text-white">
                Turn Revenue Opportunities Into Measurable Growth.
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('advisor')}
                className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1 text-[11px] font-bold text-[#061A35] shadow-sm transition hover:bg-[#EBF2FE]"
              >
                Explore Analytics →
              </button>
            </div>
          )}
          {!sidebarCollapsed && (
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                <span className="truncate">{displayCompany}</span>
              </div>
              <div className="mt-0.5 truncate text-[11px] text-slate-400">{session.user.email}</div>
            </div>
          )}
          <button
            onClick={() => handleLogout()}
            title="Sign Out"
            className={`${sidebarCollapsed ? 'mx-auto flex justify-center' : 'inline-flex'} items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-rose-300`}
          >
            <LogOut className="h-3.5 w-3.5" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Application Header */}
        <header className="flex min-h-[72px] items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white px-5 py-2.5 lg:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#0F172A] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
                <Home className="h-3 w-3 text-[#64748B]" />
                <span>ProfitMachines</span>
                <span>›</span>
                <span className="truncate font-semibold text-[#0F172A]">{activeRouteLabel}</span>
              </div>
              <h1 className="truncate text-xl font-bold tracking-tight text-[#0F172A]">{activeRouteLabel}</h1>
              <p className="truncate text-[11px] text-[#64748B]">Turn insights into measurable revenue growth.</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isVihanaAccount && (
              <button
                type="button"
                onClick={() => setDemoMode((v) => !v)}
                className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                  effectiveDemoMode
                    ? 'border-amber-300 bg-amber-100 text-amber-900 hover:bg-amber-200'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#4F46E5]'
                }`}
                title="Switch between Live Data Mode and Vihana-only Demo Data Mode"
              >
                {effectiveDemoMode ? 'DEMO DATA (Switch to Live)' : 'LIVE DATA (Enable Demo)'}
              </button>
            )}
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

            {/* AI Intelligence Toggle */}
            <button
              type="button"
              onClick={() => setAiPanelOpen((o) => !o)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                aiPanelOpen
                  ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]'
                  : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#2563EB]'
              }`}
              title={aiPanelOpen ? 'Hide AI Intelligence Panel' : 'Show AI Intelligence Panel'}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">AI Panel</span>
            </button>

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
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B1221] text-[10px] font-bold text-white">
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
                      onClick={() => handleLogout()}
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

        <div className="flex min-w-0 flex-1">
          <main className="mx-auto w-full max-w-7xl flex-1 p-5 lg:p-6">
          {isVihanaAccount && effectiveDemoMode && demoDataset && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950">
              <span>
                <strong>DEMO DATA — ILLUSTRATIVE ONLY</strong> · Vihana Tenant (<code>{demoDataset.tenantId}</code>) · Seed #
                {demoDataset.seed} · Isolated from live production records.
              </span>
              <button
                type="button"
                onClick={() => setDemoMode(false)}
                className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#0F172A] shadow-xs hover:bg-amber-100"
              >
                Exit Demo Mode
              </button>
            </div>
          )}
          {activeTab === 'overview' && (
            <ExecutiveDashboardView
              key={effectiveDemoMode ? `demo-${demoSeed}` : 'live'}
              user={session.user}
              workspace={effectiveWorkspace}
              velocityHistory={effectiveVelocityHistory}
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
            <RevenueIntelligenceView onUpdated={loadWorkspace} workspace={effectiveWorkspace} />
          )}
          {activeTab === 'tools' && (
            <ToolsDiagnosticsView
              onExecuted={loadWorkspace}
              workspace={effectiveWorkspace}
              velocityHistory={effectiveVelocityHistory}
              dateFilter={dateFilter}
              setDateFilter={setDateFilter}
              currency={currency}
              setCurrency={setCurrency}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'analytics' && (
            <AnalyticsModelsView onExecuted={loadWorkspace} workspace={effectiveWorkspace} />
          )}
          {activeTab === 'documents' && (
            <DocumentIntelligenceView onConfirmed={loadWorkspace} workspace={effectiveWorkspace} />
          )}
          {activeTab === 'advisor' && <BusinessAdvisorView workspace={effectiveWorkspace} />}
          {(activeTab === 'integrations' || activeTab.startsWith('integrations/')) && (
            <IntegrationsView
              integrations={workspace?.integrations || []}
              onUpdated={loadWorkspace}
              activeSection={activeTab}
              onNavigate={setActiveTab}
              isDemoMode={effectiveDemoMode}
              demoSyncHistory={demoDataset?.demoSyncHistory}
            />
          )}
          {(activeTab.startsWith('crm/') ||
            activeTab.startsWith('marketing/') ||
            activeTab.startsWith('ads/') ||
            activeTab.startsWith('customer-intel/') ||
            activeTab.startsWith('revenue-profit/') ||
            activeTab.startsWith('ai-insights/')) && (
            <DomainIntelligenceView
              key={effectiveDemoMode ? `demo-${demoSeed}-${activeTab}` : `live-${activeTab}`}
              routeId={activeTab}
              workspace={effectiveWorkspace}
              velocityHistory={effectiveVelocityHistory}
              filters={domainFilters}
              setFilters={handleDomainFiltersChange}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'reports' && (
            <ReportsView workspace={effectiveWorkspace} onSaved={loadWorkspace} />
          )}
          {activeTab.startsWith('workflow') && (
            <WorkflowManagementView activeRoute={activeTab} onNavigate={setActiveTab} />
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
              workspace={effectiveWorkspace}
              onSaved={refreshSessionAndWorkspace}
              demoControl={
                isVihanaAccount
                  ? {
                      demoMode: effectiveDemoMode,
                      setDemoMode,
                      demoSeed,
                      regenerateDemo: () => setDemoSeed((s) => s + 1),
                      resetDemo: () => setDemoSeed(20261215),
                      demoDataset,
                    }
                  : undefined
              }
            />
          )}
        </main>
          <AiIntelligencePanel
            activeTab={activeTab}
            activeLabel={activeRouteLabel}
            workspace={effectiveWorkspace}
            velocityHistory={effectiveVelocityHistory}
            dateFilter={dateFilter}
            domainFilters={domainFilters}
            currency={currency}
            isOpen={aiPanelOpen}
            onToggle={() => setAiPanelOpen((o) => !o)}
            onNavigate={setActiveTab}
          />
        </div>
      </div>
    </div>
  );
}

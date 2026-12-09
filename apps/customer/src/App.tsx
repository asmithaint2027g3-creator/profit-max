import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  Calculator,
  FileText,
  FileUp,
  LayoutDashboard,
  Link2,
  LogOut,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import {
  completePkceCallback,
  customerFetch,
  fetchSessionState,
  logoutCustomer,
  SessionState,
  startPkceLogin,
} from './auth/pkceClient';
import { ExecutiveDashboardView } from './views/ExecutiveDashboardView';
import { RevenueIntelligenceView } from './views/RevenueIntelligenceView';
import { ToolsDiagnosticsView } from './views/ToolsDiagnosticsView';
import { AnalyticsModelsView } from './views/AnalyticsModelsView';
import { DocumentIntelligenceView } from './views/DocumentIntelligenceView';
import { BusinessAdvisorView } from './views/BusinessAdvisorView';
import { IntegrationsView } from './views/IntegrationsView';
import { ReportsView } from './views/ReportsView';
import { CustomerSettingsView } from './views/CustomerSettingsView';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'revenue-intelligence', label: 'Revenue Intelligence', icon: Activity },
  { id: 'tools', label: 'Tools & Diagnostics', icon: Calculator },
  { id: 'analytics', label: 'Analytics & Models', icon: BarChart3 },
  { id: 'documents', label: 'Document Intelligence', icon: FileUp },
  { id: 'advisor', label: 'AI Business Advisor', icon: Bot },
  { id: 'integrations', label: 'Integrations', icon: Link2 },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const;

const VALID_TABS = new Set(NAV_ITEMS.map((i) => i.id));

function resolveTabFromLocation(): string {
  const pathSeg = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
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
  const [reportingPeriod, setReportingPeriod] = useState('Current Period');
  const [currency, setCurrency] = useState('USD');

  function setActiveTab(tabId: string) {
    setActiveTabState(tabId);
    const nextPath = tabId === 'overview' ? '/' : `/${tabId}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  }

  async function loadWorkspace() {
    try {
      const res = await customerFetch('/api/customer?route=workspace-state');
      if (res.ok) {
        setWorkspace(await res.json());
      }
    } catch {
      // Handled gracefully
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
    }
    boot();
    return () => {
      mounted = false;
    };
  }, []);

  if (loadingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-[#64748B]">
        Verifying ProfitMachines workspace session...
      </div>
    );
  }

  if (!session?.authenticated || !session.user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-[#0F172A]">ProfitMachines Customer Intelligence</h1>
          <p className="mt-2 text-sm text-[#64748B]">
            Sign in with your ProfitMachines account to access your unified Revenue Intelligence workspace.
          </p>
          {authError && <p className="mt-3 text-xs text-rose-600">{authError}</p>}
          <button
            onClick={() => startPkceLogin()}
            className="mt-6 w-full rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Sign In via Central Auth
          </button>
        </div>
      </div>
    );
  }

  const hasCustomerAccess =
    session.entitlements.toolsAccess ||
    session.entitlements.analyticsAccess ||
    session.entitlements.adminAccess;

  if (!hasCustomerAccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm">
          <ShieldAlert className="mx-auto h-10 w-10 text-amber-600" />
          <h1 className="mt-3 text-lg font-bold text-[#0F172A]">Access Not Entitled</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Your account ({session.user.email}) does not currently have Customer Intelligence entitlement.
          </p>
          <button
            onClick={() => logoutCustomer()}
            className="mt-5 rounded-lg border border-[#E2E8F0] px-4 py-2 text-sm font-medium text-[#0F172A]"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E2E8F0] bg-white lg:flex">
        <div className="border-b border-[#E2E8F0] px-5 py-4">
          <div className="text-sm font-bold text-[#0F172A]">ProfitMachines</div>
          <div className="text-xs text-[#64748B]">Revenue Intelligence Workspace</div>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-[#EFF6FF] text-[#2563EB]'
                    : 'text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="border-t border-[#E2E8F0] p-4">
          <div className="truncate text-xs font-medium text-[#0F172A]">{session.user.email}</div>
          <button
            onClick={() => logoutCustomer()}
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#0F172A]"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        {/* Mobile Top Nav */}
        <header className="flex items-center justify-between border-b border-[#E2E8F0] bg-white px-4 py-3 lg:hidden">
          <span className="text-sm font-bold text-[#0F172A]">ProfitMachines</span>
          <select
            value={activeTab}
            onChange={(e) => setActiveTab(e.target.value)}
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs"
          >
            {NAV_ITEMS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-5 lg:p-8">
          {activeTab === 'overview' && (
            <ExecutiveDashboardView
              workspace={workspace}
              reportingPeriod={reportingPeriod}
              setReportingPeriod={setReportingPeriod}
              currency={currency}
              setCurrency={setCurrency}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'revenue-intelligence' && <RevenueIntelligenceView />}
          {activeTab === 'tools' && <ToolsDiagnosticsView onExecuted={loadWorkspace} />}
          {activeTab === 'analytics' && <AnalyticsModelsView onExecuted={loadWorkspace} />}
          {activeTab === 'documents' && <DocumentIntelligenceView onConfirmed={loadWorkspace} />}
          {activeTab === 'advisor' && <BusinessAdvisorView />}
          {activeTab === 'integrations' && (
            <IntegrationsView integrations={workspace?.integrations || []} />
          )}
          {activeTab === 'reports' && (
            <ReportsView workspace={workspace} onSaved={loadWorkspace} />
          )}
          {activeTab === 'settings' && (
            <CustomerSettingsView
              user={session.user}
              workspace={workspace}
              onSaved={loadWorkspace}
            />
          )}
        </main>
      </div>
    </div>
  );
}

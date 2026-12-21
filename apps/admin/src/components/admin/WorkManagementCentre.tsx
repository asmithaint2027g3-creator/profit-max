import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Kanban,
  Link2,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Unlink,
  X,
} from 'lucide-react';
import { adminFetch } from '../../auth/pkceClient';
import { BusinessWorkflowBuilderPanel } from './BusinessWorkflowBuilderPanel';

type SubTab =
  | 'overview'
  | 'incoming'
  | 'all'
  | 'board'
  | 'templates'
  | 'assign'
  | 'monitoring'
  | 'verification'
  | 'jira'
  | 'sync';

const STATUS_STYLE: Record<string, string> = {
  SUBMITTED: 'bg-slate-100 text-slate-700',
  UNDER_ADMIN_REVIEW: 'bg-blue-50 text-[#2563EB]',
  MORE_INFO_REQUIRED: 'bg-amber-50 text-amber-800',
  APPROVED: 'bg-indigo-50 text-indigo-700',
  REJECTED: 'bg-rose-50 text-rose-700',
  ASSIGNED: 'bg-sky-50 text-sky-700',
  IN_PROGRESS: 'bg-blue-100 text-[#1D4ED8]',
  ON_HOLD: 'bg-amber-50 text-amber-700',
  BLOCKED: 'bg-rose-100 text-rose-800',
  UNDER_REVIEW: 'bg-purple-50 text-purple-700',
  COMPLETED: 'bg-emerald-50 text-[#047857]',
};

export function WorkManagementCentre() {
  const [subTab, setSubTab] = useState<SubTab>('overview');
  const [requests, setRequests] = useState<any[]>([]);
  const [jiraState, setJiraState] = useState<any>(null);
  const [jiraProjects, setJiraProjects] = useState<any[]>([]);
  const [jiraIssueTypes, setJiraIssueTypes] = useState<any[]>([]);
  const [syncEvents, setSyncEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [tenantFilter, setTenantFilter] = useState('ALL');

  // Detail drawer state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<any | null>(null);
  const [actionReason, setActionReason] = useState('');
  const [assignName, setAssignName] = useState('');
  const [assigneeAccountId, setAssigneeAccountId] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [commentVisibility, setCommentVisibility] = useState<'CUSTOMER_VISIBLE' | 'INTERNAL_ONLY'>('CUSTOMER_VISIBLE');

  // Jira config form
  const [projKey, setProjKey] = useState('');
  const [issueTypeId, setIssueTypeId] = useState('');

  const loadData = useCallback(async (discoverJira = false) => {
    setLoading(true);
    setError(null);
    try {
      const [reqRes, jiraRes, syncRes] = await Promise.all([
        adminFetch('/api/admin/workflow?section=requests'),
        adminFetch(`/api/admin/workflow?section=jira${discoverJira ? '&discover=1' : ''}`),
        adminFetch('/api/admin/workflow?section=sync-events'),
      ]);
      if (reqRes.ok) {
        const j = await reqRes.json();
        setRequests(Array.isArray(j.requests) ? j.requests : []);
      }
      if (jiraRes.ok) {
        const jj = await jiraRes.json();
        setJiraState(jj.jira || null);
        setJiraProjects(Array.isArray(jj.projects) ? jj.projects : []);
        setJiraIssueTypes(Array.isArray(jj.issueTypes) ? jj.issueTypes : []);
        if (jj.jira?.selectedProjectKey) setProjKey(jj.jira.selectedProjectKey);
        if (jj.jira?.selectedIssueTypeId) setIssueTypeId(jj.jira.selectedIssueTypeId);
      }
      if (syncRes.ok) {
        const sj = await syncRes.json();
        setSyncEvents(Array.isArray(sj.events) ? sj.events : []);
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to load Work Management Centre.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  async function openDetail(id: string) {
    setSelectedId(id);
    setDetail(null);
    const res = await adminFetch(`/api/admin/workflow?section=detail&id=${encodeURIComponent(id)}`);
    if (res.ok) {
      setDetail(await res.json());
    }
  }

  async function runWorkflowAction(payload: Record<string, any>, successMsg: string) {
    setError(null);
    setNotice(null);
    const res = await adminFetch('/api/admin/workflow', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.success === false) {
      setError(json.error || 'Action failed.');
      return null;
    }
    setNotice(successMsg);
    setActionReason('');
    await loadData(false);
    if (selectedId) await openDetail(selectedId);
    return json;
  }

  async function handleJiraConnect() {
    setError(null);
    const res = await adminFetch('/api/admin/workflow', {
      method: 'POST',
      body: JSON.stringify({ action: 'jira_connect' }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.authorizeUrl) {
      setError(j.error || 'Unable to start Jira OAuth.');
      return;
    }
    window.location.href = j.authorizeUrl;
  }

  async function handleSaveJiraConfig(e: React.FormEvent) {
    e.preventDefault();
    const proj = jiraProjects.find((p) => p.key === projKey);
    const it = jiraIssueTypes.find((t) => t.id === issueTypeId);
    await runWorkflowAction(
      {
        action: 'jira_config',
        selectedProjectKey: projKey,
        selectedProjectName: proj?.name || projKey,
        selectedIssueTypeId: issueTypeId,
        selectedIssueTypeName: it?.name || issueTypeId,
      },
      'Official Jira project and issue type saved.'
    );
  }

  async function handlePostComment(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || !commentBody.trim()) return;
    const res = await runWorkflowAction(
      { action: 'comment', workRequestId: selectedId, body: commentBody.trim(), visibility: commentVisibility },
      `Posted ${commentVisibility === 'INTERNAL_ONLY' ? 'internal' : 'customer-visible'} comment.`
    );
    if (res) setCommentBody('');
  }

  async function handleDownloadAttachment(attId: string) {
    const res = await adminFetch(`/api/admin/workflow?section=attachment&id=${encodeURIComponent(attId)}`);
    if (!res.ok) return;
    const j = await res.json();
    const att = j.attachment;
    if (!att?.contentBase64) return;
    const link = document.createElement('a');
    link.href = `data:${att.mimeType};base64,${att.contentBase64}`;
    link.download = att.filename;
    link.click();
  }

  const tenants = useMemo(() => Array.from(new Set(requests.map((r) => r.tenantId))).sort(), [requests]);

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (subTab === 'incoming' && !['SUBMITTED', 'UNDER_ADMIN_REVIEW', 'MORE_INFO_REQUIRED'].includes(r.status)) {
        return false;
      }
      if (tenantFilter !== 'ALL' && r.tenantId !== tenantFilter) return false;
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (q && !`${r.requestCode} ${r.title} ${r.tenantId} ${r.jiraIssueKey || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [requests, subTab, tenantFilter, statusFilter, search]);

  const stats = useMemo(() => {
    const incoming = requests.filter((r) => ['SUBMITTED', 'UNDER_ADMIN_REVIEW', 'MORE_INFO_REQUIRED'].includes(r.status)).length;
    const active = requests.filter((r) => ['APPROVED', 'ASSIGNED', 'IN_PROGRESS', 'ON_HOLD', 'BLOCKED'].includes(r.status)).length;
    const review = requests.filter((r) => r.status === 'UNDER_REVIEW').length;
    const completed = requests.filter((r) => r.status === 'COMPLETED').length;
    const jiraLinked = requests.filter((r) => Boolean(r.jiraIssueKey)).length;
    return { total: requests.length, incoming, active, review, completed, jiraLinked };
  }, [requests]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[#020617] px-6 py-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-block rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#60A5FA]">
              Admin Work Management Centre
            </span>
            <h2 className="mt-1 text-xl font-bold">Customer Work Requests &amp; Official Jira Orchestration</h2>
            <p className="text-xs text-slate-300">
              Review tenant requests, approve &amp; create Jira issues, manage delivery, and monitor Jira synchronisation.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadData(subTab === 'jira')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {[
            { id: 'overview', label: 'Work Overview' },
            { id: 'incoming', label: `Incoming (${stats.incoming})` },
            { id: 'all', label: `All Requests (${stats.total})` },
            { id: 'board', label: 'Workflow Board' },
            { id: 'templates', label: 'Templates & Builder' },
            { id: 'assign', label: 'Assign to Tenant' },
            { id: 'monitoring', label: 'Workflow Monitoring' },
            { id: 'verification', label: 'Verification Queue' },
            { id: 'jira', label: 'Jira Integration Settings' },
            { id: 'sync', label: `Jira Sync Monitor (${syncEvents.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSubTab(t.id as SubTab);
                if (t.id === 'jira') void loadData(true);
              }}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                subTab === t.id ? 'bg-[#2563EB] text-white' : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="flex-1">{error}</span>
          <button type="button" onClick={() => setError(null)} className="underline">Dismiss</button>
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
          <span className="flex-1">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="underline">Dismiss</button>
        </div>
      )}

      {(subTab === 'templates' || subTab === 'assign' || subTab === 'monitoring' || subTab === 'verification') && (
        <BusinessWorkflowBuilderPanel
          mode={subTab}
          onNotice={(msg) => setNotice(msg)}
          onError={(msg) => setError(msg)}
        />
      )}

      {subTab === 'overview' && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
          {[
            { label: 'Total Requests', val: stats.total },
            { label: 'Incoming / Review', val: stats.incoming },
            { label: 'Active Delivery', val: stats.active },
            { label: 'Ready for Final Review', val: stats.review },
            { label: 'Completed', val: stats.completed },
            { label: 'Linked to Jira', val: stats.jiraLinked },
          ].map((c) => (
            <div key={c.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="text-[11px] font-medium text-slate-500">{c.label}</div>
              <div className="mt-1 text-2xl font-bold text-slate-900">{c.val}</div>
            </div>
          ))}
        </div>
      )}

      {(subTab === 'overview' || subTab === 'incoming' || subTab === 'all') && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search code, title, tenant, Jira key..."
                  className="rounded-lg border border-slate-200 py-1.5 pr-3 pl-8 text-xs"
                />
              </div>
              <select
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All Tenants</option>
                {tenants.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All Statuses</option>
                {Object.keys(STATUS_STYLE).map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <span className="text-xs text-slate-500">{filteredRequests.length} request(s)</span>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold">Code</th>
                  <th className="px-3 py-2 text-left font-semibold">Tenant</th>
                  <th className="px-3 py-2 text-left font-semibold">Title</th>
                  <th className="px-3 py-2 text-left font-semibold">Priority</th>
                  <th className="px-3 py-2 text-left font-semibold">Status</th>
                  <th className="px-3 py-2 text-left font-semibold">Jira Issue</th>
                  <th className="px-3 py-2 text-right font-semibold">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-slate-500">No work requests found.</td>
                  </tr>
                ) : (
                  filteredRequests.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-mono font-semibold">{r.requestCode}</td>
                      <td className="px-3 py-2 font-medium text-slate-700">{r.tenantId}</td>
                      <td className="px-3 py-2 font-medium text-slate-900">{r.title}</td>
                      <td className="px-3 py-2">{r.priority}</td>
                      <td className="px-3 py-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_STYLE[r.status] || ''}`}>
                          {r.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono text-[#2563EB]">{r.jiraIssueKey || '—'}</td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => void openDetail(r.id)}
                          className="rounded border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] hover:bg-blue-50"
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'board' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {[
            { label: 'Incoming', statuses: ['SUBMITTED', 'UNDER_ADMIN_REVIEW', 'MORE_INFO_REQUIRED'] },
            { label: 'Approved / Assigned', statuses: ['APPROVED', 'ASSIGNED'] },
            { label: 'In Progress / Blocked', statuses: ['IN_PROGRESS', 'ON_HOLD', 'BLOCKED'] },
            { label: 'Final Review', statuses: ['UNDER_REVIEW'] },
            { label: 'Closed', statuses: ['COMPLETED', 'REJECTED'] },
          ].map((col) => {
            const items = requests.filter((r) => col.statuses.includes(r.status));
            return (
              <div key={col.label} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                  <span className="flex items-center gap-1.5"><Kanban className="h-3.5 w-3.5 text-[#2563EB]" /> {col.label}</span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] border">{items.length}</span>
                </div>
                {items.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => void openDetail(r.id)}
                    className="block w-full rounded-lg border border-slate-200 bg-white p-3 text-left text-xs hover:border-[#2563EB]"
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span className="font-mono font-semibold">{r.requestCode}</span>
                      <span>{r.tenantId}</span>
                    </div>
                    <div className="mt-1 font-semibold text-slate-900">{r.title}</div>
                    {r.jiraIssueKey && <div className="mt-1 font-mono text-[10px] text-[#2563EB]">{r.jiraIssueKey}</div>}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'jira' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Settings className="h-4 w-4 text-[#2563EB]" /> Official ProfitMachines Jira Integration (Admin-Only)
              </h3>
              <p className="text-xs text-slate-500">
                Connects ProfitMachines&apos; official Jira Cloud site via server-side Atlassian OAuth 2.0. Customers never see Jira tokens or projects.
              </p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${
              jiraState?.connectionStatus === 'CONNECTED' ? 'bg-emerald-50 text-[#047857]' : 'bg-slate-100 text-slate-700'
            }`}>
              {jiraState?.connectionStatus || 'DISCONNECTED'}
            </span>
          </div>

          {jiraState && !jiraState.credentialsConfigured && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              Missing Jira OAuth env vars: {(jiraState.missingEnvVars || []).join(', ')}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {jiraState?.connectionStatus !== 'CONNECTED' ? (
              <button
                type="button"
                onClick={() => void handleJiraConnect()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <Link2 className="h-3.5 w-3.5" /> Connect Official Jira Account
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => void loadData(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Discover Projects &amp; Issue Types
                </button>
                <button
                  type="button"
                  onClick={() => void runWorkflowAction({ action: 'jira_disconnect' }, 'Disconnected official Jira account.')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
                >
                  <Unlink className="h-3.5 w-3.5" /> Disconnect
                </button>
              </>
            )}
          </div>

          {jiraState?.connectionStatus === 'CONNECTED' && (
            <form onSubmit={handleSaveJiraConfig} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 md:grid-cols-2 text-xs">
              <div>
                <div className="text-slate-500">Connected Jira Site</div>
                <div className="font-semibold text-slate-900">{jiraState.siteName || jiraState.cloudId || 'Site Connected'}</div>
              </div>
              <div>
                <div className="text-slate-500">Webhook Endpoint</div>
                <div className="font-mono text-[11px] text-slate-700">/api/admin/jira-webhook</div>
              </div>
              <label className="block space-y-1">
                <span className="font-semibold">Default Jira Project</span>
                <select value={projKey} onChange={(e) => setProjKey(e.target.value)} className="w-full rounded border bg-white px-2.5 py-1.5">
                  <option value="">Select Project...</option>
                  {jiraProjects.map((p) => <option key={p.key} value={p.key}>{p.name} ({p.key})</option>)}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="font-semibold">Default Issue Type</span>
                <select value={issueTypeId} onChange={(e) => setIssueTypeId(e.target.value)} className="w-full rounded border bg-white px-2.5 py-1.5">
                  <option value="">Select Issue Type...</option>
                  {jiraIssueTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </label>
              <div className="md:col-span-2 flex justify-end">
                <button type="submit" className="rounded-lg bg-[#2563EB] px-4 py-1.5 font-semibold text-white">
                  Save Jira Configuration
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {subTab === 'sync' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-[#2563EB]" /> Jira Synchronisation Monitor
            </h3>
            <button
              type="button"
              onClick={() => void runWorkflowAction({ action: 'jira_reconcile' }, 'Jira reconciliation completed.')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Reconcile Linked Issues
            </button>
          </div>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold">Event</th>
                  <th className="px-3 py-2 text-left font-semibold">Jira Key</th>
                  <th className="px-3 py-2 text-left font-semibold">Status</th>
                  <th className="px-3 py-2 text-left font-semibold">Error</th>
                  <th className="px-3 py-2 text-left font-semibold">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {syncEvents.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-500">No Jira sync events recorded yet.</td></tr>
                ) : (
                  syncEvents.map((ev) => (
                    <tr key={ev.id}>
                      <td className="px-3 py-2 font-medium">{ev.eventType}</td>
                      <td className="px-3 py-2 font-mono">{ev.jiraIssueKey || '—'}</td>
                      <td className="px-3 py-2 font-semibold">{ev.status}</td>
                      <td className="px-3 py-2 text-rose-700">{ev.errorMessage || '—'}</td>
                      <td className="px-3 py-2 text-slate-500">{new Date(ev.createdAt).toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Admin Request Review & Control Drawer */}
      {selectedId && detail?.request && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
          <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b bg-[#020617] px-5 py-4 text-white">
              <div>
                <div className="text-[11px] font-mono text-[#60A5FA]">
                  {detail.request.requestCode} · Tenant: {detail.request.tenantId}
                  {detail.request.jiraIssueKey ? ` · Jira: ${detail.request.jiraIssueKey}` : ''}
                </div>
                <h3 className="text-base font-bold">{detail.request.title}</h3>
              </div>
              <button type="button" onClick={() => setSelectedId(null)} className="rounded p-1 text-slate-300 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="font-bold text-slate-900">Customer Requirement</div>
                <p className="mt-1 whitespace-pre-wrap text-slate-700">{detail.request.description}</p>
              </div>

              {/* Admin Controls */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="font-bold text-slate-900">Admin Actions &amp; Transitions</div>
                <input
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  placeholder="Reason / note (required for Reject or Request Clarification)..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={assignName}
                    onChange={(e) => setAssignName(e.target.value)}
                    placeholder="Internal Assignee Name"
                    className="rounded-lg border border-slate-200 px-3 py-1.5"
                  />
                  <input
                    value={assigneeAccountId}
                    onChange={(e) => setAssigneeAccountId(e.target.value)}
                    placeholder="Jira Assignee Account ID (optional)"
                    className="rounded-lg border border-slate-200 px-3 py-1.5"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['SUBMITTED', 'MORE_INFO_REQUIRED'].includes(detail.request.status) && (
                    <button
                      type="button"
                      onClick={() => void runWorkflowAction({ action: 'transition', workRequestId: detail.request.id, toStatus: 'UNDER_ADMIN_REVIEW' }, 'Moved to Admin Review.')}
                      className="rounded bg-slate-700 px-2.5 py-1 font-semibold text-white"
                    >
                      Start Review
                    </button>
                  )}
                  {['SUBMITTED', 'UNDER_ADMIN_REVIEW'].includes(detail.request.status) && (
                    <>
                      <button
                        type="button"
                        onClick={() => void runWorkflowAction({ action: 'approve_and_create_jira', workRequestId: detail.request.id, reason: actionReason || 'Approved by Admin', assigneeAccountId: assigneeAccountId || undefined }, 'Approved request & processed Jira issue.')}
                        className="rounded bg-[#2563EB] px-2.5 py-1 font-semibold text-white"
                      >
                        Approve &amp; Create Jira Issue
                      </button>
                      <button
                        type="button"
                        onClick={() => void runWorkflowAction({ action: 'transition', workRequestId: detail.request.id, toStatus: 'MORE_INFO_REQUIRED', reason: actionReason }, 'Requested customer clarification.')}
                        className="rounded bg-amber-600 px-2.5 py-1 font-semibold text-white"
                      >
                        Request Info
                      </button>
                      <button
                        type="button"
                        onClick={() => void runWorkflowAction({ action: 'transition', workRequestId: detail.request.id, toStatus: 'REJECTED', reason: actionReason }, 'Rejected request.')}
                        className="rounded bg-rose-600 px-2.5 py-1 font-semibold text-white"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {detail.request.status === 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => void runWorkflowAction({ action: 'transition', workRequestId: detail.request.id, toStatus: 'ASSIGNED', assignedToName: assignName || 'Delivery Team' }, 'Assigned work.')}
                      className="rounded bg-sky-600 px-2.5 py-1 font-semibold text-white"
                    >
                      Assign Work
                    </button>
                  )}
                  {detail.request.status === 'APPROVED' && !detail.request.jiraIssueKey && (
                    <button
                      type="button"
                      onClick={() => void runWorkflowAction({ action: 'create_jira_issue', workRequestId: detail.request.id, assigneeAccountId: assigneeAccountId || undefined }, 'Created Jira issue.')}
                      className="inline-flex items-center gap-1 rounded border border-[#2563EB] px-2.5 py-1 font-semibold text-[#2563EB]"
                    >
                      <ExternalLink className="h-3 w-3" /> Create Jira Issue
                    </button>
                  )}
                  {detail.request.status === 'UNDER_REVIEW' && (
                    <>
                      <button
                        type="button"
                        onClick={() => void runWorkflowAction({ action: 'transition', workRequestId: detail.request.id, toStatus: 'COMPLETED', reason: actionReason || 'Final completion approved by Admin' }, 'Marked request Completed.')}
                        className="rounded bg-[#10B981] px-2.5 py-1 font-semibold text-white"
                      >
                        Approve Final Completion
                      </button>
                      <button
                        type="button"
                        onClick={() => void runWorkflowAction({ action: 'transition', workRequestId: detail.request.id, toStatus: 'IN_PROGRESS', reason: actionReason || 'Returned for changes' }, 'Returned to In Progress.')}
                        className="rounded bg-amber-600 px-2.5 py-1 font-semibold text-white"
                      >
                        Return for Changes
                      </button>
                    </>
                  )}
                  {['REJECTED', 'COMPLETED'].includes(detail.request.status) && (
                    <button
                      type="button"
                      onClick={() => void runWorkflowAction({ action: 'transition', workRequestId: detail.request.id, toStatus: 'UNDER_ADMIN_REVIEW', reason: actionReason || 'Reopened by Admin' }, 'Reopened request.')}
                      className="rounded border border-slate-300 px-2.5 py-1 font-semibold text-slate-700"
                    >
                      Reopen
                    </button>
                  )}
                </div>
              </div>

              {/* Attachments */}
              {detail.attachments?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-bold text-slate-900">Attachments</div>
                  {detail.attachments.map((a: any) => (
                    <div key={a.id} className="flex items-center justify-between rounded border px-3 py-1.5">
                      <span>{a.filename}</span>
                      <button type="button" onClick={() => void handleDownloadAttachment(a.id)} className="inline-flex items-center gap-1 font-semibold text-[#2563EB]">
                        <Download className="h-3.5 w-3.5" /> Download
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Comments */}
              <div className="space-y-2">
                <div className="font-bold text-slate-900">Comments (Customer-Visible &amp; Internal)</div>
                {(detail.comments || []).map((c: any) => (
                  <div key={c.id} className={`rounded-lg border p-2.5 ${c.visibility === 'INTERNAL_ONLY' ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-slate-50'}`}>
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span className="font-bold text-slate-900">{c.authorRole} · {c.visibility}</span>
                      <span>{new Date(c.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="mt-1 text-slate-800">{c.body}</p>
                  </div>
                ))}
                <form onSubmit={handlePostComment} className="flex flex-wrap gap-2">
                  <select
                    value={commentVisibility}
                    onChange={(e) => setCommentVisibility(e.target.value as any)}
                    className="rounded-lg border px-2 py-1.5 text-xs"
                  >
                    <option value="CUSTOMER_VISIBLE">Customer Visible</option>
                    <option value="INTERNAL_ONLY">Internal Only</option>
                  </select>
                  <input
                    value={commentBody}
                    onChange={(e) => setCommentBody(e.target.value)}
                    placeholder="Add comment..."
                    className="flex-1 rounded-lg border px-3 py-1.5 text-xs"
                  />
                  <button type="submit" className="rounded-lg bg-[#2563EB] px-3 py-1.5 font-semibold text-white">Post</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

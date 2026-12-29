import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  GitBranch,
  Layers,
  RefreshCw,
  Search,
} from 'lucide-react';
import { adminFetch } from '../../auth/pkceClient';

export interface ProfitPoolMonitorPanelProps {
  fetchFn?: typeof adminFetch;
}

function statusBadgeClass(status?: string) {
  if (status === 'COMPLETED') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (status === 'FAILED') return 'bg-rose-50 text-rose-700 border-rose-200';
  if (status === 'RUNNING') return 'bg-blue-50 text-blue-700 border-blue-200';
  if (status === 'UNAVAILABLE' || status === 'SKIPPED_NO_VERIFIED_INPUTS') {
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }
  return 'bg-slate-100 text-slate-600 border-slate-200';
}

function formatMs(ms?: number) {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) return '—';
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function ProfitPoolMonitorPanel({ fetchFn = adminFetch }: ProfitPoolMonitorPanelProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedExecId, setSelectedExecId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [agentFilter, setAgentFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [inspectedActivity, setInspectedActivity] = useState<any>(null);

  async function loadMonitor() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchFn('/api/admin?route=profit-pool-monitor');
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setError(json?.error || `Failed to load monitor data (HTTP ${res.status}).`);
        return;
      }
      setData(json);
      if (Array.isArray(json.executions) && json.executions.length > 0 && !selectedExecId) {
        setSelectedExecId(json.executions[0].id);
      }
    } catch (err: any) {
      setError(err?.message || 'Network error loading Profit Pool monitor.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadMonitor();
  }, []);

  const executions: any[] = Array.isArray(data?.executions) ? data.executions : [];
  const filteredExecutions = useMemo(() => {
    if (statusFilter === 'ALL') return executions;
    return executions.filter((e) => e.status === statusFilter);
  }, [executions, statusFilter]);

  const selectedExecution = useMemo(() => {
    return executions.find((e) => e.id === selectedExecId) || filteredExecutions[0] || null;
  }, [executions, filteredExecutions, selectedExecId]);

  const filteredActivities = useMemo(() => {
    const list: any[] = selectedExecution?.activities || [];
    return list.filter((a) => {
      if (agentFilter !== 'ALL' && a.parentAgentId !== agentFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          String(a.activityId).toLowerCase().includes(q) ||
          String(a.activityName).toLowerCase().includes(q) ||
          String(a.executionMethod).toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [selectedExecution, agentFilter, searchQuery]);

  const overview = data?.overview || {
    totalExecutions: 0,
    completedExecutions: 0,
    runningExecutions: 0,
    failedExecutions: 0,
    partiallyCompletedExecutions: 0,
    totalAgents: 8,
    totalActivities: 49,
    averageDurationMs: 0,
    unavailableIntegrations: 0,
  };

  const dagDefinition: Array<{ id: string; deps: string[]; required?: boolean }> = Array.isArray(data?.dagDefinition)
    ? data.dagDefinition
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Profit Pool Discovery — 8-Agent & 49-Activity Monitor</h2>
          <p className="text-xs text-slate-500">
            Operational DAG telemetry, agent/activity execution status, and evidence traceability across tenants.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadMonitor()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Monitor
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Overview KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Total Executions', value: overview.totalExecutions },
          { label: 'Completed / Running', value: `${overview.completedExecutions} / ${overview.runningExecutions}` },
          { label: 'Failed / Partial', value: `${overview.failedExecutions} / ${overview.partiallyCompletedExecutions}` },
          { label: 'Agents / Activities', value: `${overview.totalAgents} / ${overview.totalActivities}` },
          { label: 'Avg Duration / Unavail', value: `${formatMs(overview.averageDurationMs)} · ${overview.unavailableIntegrations}` },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="text-[11px] font-medium text-slate-500">{kpi.label}</div>
            <div className="mt-1 text-base font-bold text-slate-900">{kpi.value}</div>
          </div>
        ))}
      </div>

      {/* Execution Selector */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-slate-900">Persisted Workflow Executions ({filteredExecutions.length})</div>
          <select
            aria-label="Filter executions by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="RUNNING">RUNNING</option>
            <option value="FAILED">FAILED</option>
            <option value="PARTIAL_FAILURE">PARTIAL_FAILURE</option>
          </select>
        </div>

        {filteredExecutions.length === 0 ? (
          <div className="text-xs text-slate-500 py-3">No persisted Profit Pool Discovery executions found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-2 font-semibold">Execution</th>
                  <th className="p-2 font-semibold">Tenant</th>
                  <th className="p-2 font-semibold">Website</th>
                  <th className="p-2 font-semibold">Mode</th>
                  <th className="p-2 font-semibold">Status</th>
                  <th className="p-2 font-semibold">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredExecutions.map((exec) => (
                  <tr
                    key={exec.id}
                    onClick={() => setSelectedExecId(exec.id)}
                    className={`cursor-pointer hover:bg-slate-50 ${
                      selectedExecution?.id === exec.id ? 'bg-blue-50/50' : ''
                    }`}
                  >
                    <td className="p-2 font-mono text-[11px]">{exec.executionId || exec.id}</td>
                    <td className="p-2">{exec.tenantId}</td>
                    <td className="p-2">{exec.websiteUrl || '—'}</td>
                    <td className="p-2 uppercase">{exec.mode}</td>
                    <td className="p-2">
                      <span className={`inline-block px-2 py-0.5 rounded border text-[10px] font-semibold ${statusBadgeClass(exec.status)}`}>
                        {exec.status}
                      </span>
                    </td>
                    <td className="p-2">{formatMs(exec.totalDurationMs)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* DAG Execution Visualisation */}
      {dagDefinition.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <GitBranch className="w-4 h-4 text-blue-600" />
            Live DAG Dependency Graph
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {dagDefinition.map((node) => {
              const agentState = selectedExecution?.agents?.find((a: any) => a.agentId === node.id);
              const status = agentState?.status || 'PENDING';
              return (
                <div key={node.id} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{node.id}</span>
                    <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusBadgeClass(status)}`}>
                      {status}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-600">
                    Deps: {node.deps.length > 0 ? node.deps.join(', ') : 'Root'}
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-500">
                    {node.required ? 'Required' : 'Optional / Conditional'} · {formatMs(agentState?.durationMs)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 8-Agent Execution View */}
      {selectedExecution && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <Layers className="w-4 h-4 text-blue-600" />
            8-Agent Execution Breakdown
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-2 font-semibold">Agent</th>
                  <th className="p-2 font-semibold">Status</th>
                  <th className="p-2 font-semibold">Total</th>
                  <th className="p-2 font-semibold">Completed</th>
                  <th className="p-2 font-semibold">Failed</th>
                  <th className="p-2 font-semibold">Skipped</th>
                  <th className="p-2 font-semibold">Duration</th>
                  <th className="p-2 font-semibold">Retries</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {(selectedExecution.agents || []).map((a: any) => (
                  <tr key={a.agentId}>
                    <td className="p-2 font-semibold text-slate-900">
                      {a.agentId} · {a.agentName}
                    </td>
                    <td className="p-2">
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusBadgeClass(a.status)}`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="p-2">{a.totalActivities}</td>
                    <td className="p-2 text-emerald-700 font-semibold">{a.completedActivities}</td>
                    <td className="p-2 text-rose-700 font-semibold">{a.failedActivities}</td>
                    <td className="p-2 text-slate-600">{a.skippedActivities}</td>
                    <td className="p-2">{formatMs(a.durationMs)}</td>
                    <td className="p-2">{a.retryCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 49-Activity Execution View */}
      {selectedExecution && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <Activity className="w-4 h-4 text-blue-600" />
              49-Activity Execution Table ({filteredActivities.length})
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter activity..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-2.5 py-1 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <select
                aria-label="Filter activities by agent"
                value={agentFilter}
                onChange={(e) => setAgentFilter(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="ALL">All Agents (A1–A8)</option>
                {['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8'].map((id) => (
                  <option key={id} value={id}>{id}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[380px]">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 sticky top-0">
                <tr>
                  <th className="p-2 font-semibold">Activity ID</th>
                  <th className="p-2 font-semibold">Name</th>
                  <th className="p-2 font-semibold">Agent</th>
                  <th className="p-2 font-semibold">Method</th>
                  <th className="p-2 font-semibold">Status</th>
                  <th className="p-2 font-semibold">Duration</th>
                  <th className="p-2 font-semibold">Retries</th>
                  <th className="p-2 font-semibold">Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredActivities.map((act: any) => (
                  <tr
                    key={act.activityId}
                    onClick={() => setInspectedActivity(act)}
                    className="cursor-pointer hover:bg-slate-50"
                  >
                    <td className="p-2 font-mono font-semibold">{act.activityId}</td>
                    <td className="p-2">{act.activityName}</td>
                    <td className="p-2">{act.parentAgentId}</td>
                    <td className="p-2 text-[11px] text-slate-600">{act.executionMethod}</td>
                    <td className="p-2">
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusBadgeClass(act.status)}`}>
                        {act.status}
                      </span>
                    </td>
                    <td className="p-2">{formatMs(act.durationMs)}</td>
                    <td className="p-2">{act.retryCount}</td>
                    <td className="p-2 text-rose-700">{act.errorSummary || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {inspectedActivity && (
            <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-3 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">
                  Activity Inspector: {inspectedActivity.activityId} — {inspectedActivity.activityName}
                </span>
                <button
                  type="button"
                  onClick={() => setInspectedActivity(null)}
                  className="text-slate-500 hover:text-slate-900 font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="text-slate-700">
                Classification: {inspectedActivity.classification} · Method: {inspectedActivity.executionMethod}
              </div>
              <div className="text-slate-600">
                Started: {inspectedActivity.startedAt || '—'} · Completed: {inspectedActivity.completedAt || '—'} · Duration:{' '}
                {formatMs(inspectedActivity.durationMs)}
              </div>
              {inspectedActivity.errorSummary && (
                <div className="text-rose-700">Error: {inspectedActivity.errorSummary}</div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

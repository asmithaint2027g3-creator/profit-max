import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Bell,
  CheckCircle2,
  Clock,
  FileUp,
  Lock,
  Play,
  RefreshCw,
  Send,
  ShieldCheck,
  Target,
  X,
} from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';

function safeInternalStatusLabel(status: string): { label: string; cls: string } {
  if (status === 'COMPLETED' || status === 'APPROVED') {
    return { label: 'Completed', cls: 'bg-emerald-50 text-[#047857]' };
  }
  if (status === 'SUBMITTED_FOR_REVIEW' || status === 'PENDING_ADMIN_VERIFICATION') {
    return { label: 'Under Admin Verification', cls: 'bg-amber-50 text-amber-800' };
  }
  if (status === 'IN_PROGRESS') {
    return { label: 'In Progress', cls: 'bg-blue-50 text-[#2563EB]' };
  }
  if (status === 'BLOCKED' || status === 'REJECTED') {
    return { label: 'In Progress (Review)', cls: 'bg-amber-50 text-amber-700' };
  }
  return { label: 'Planned', cls: 'bg-slate-100 text-slate-700' };
}

function customerTaskBadge(status: string): string {
  switch (status) {
    case 'COMPLETED':
    case 'APPROVED':
      return 'bg-emerald-100 text-emerald-800';
    case 'SUBMITTED_FOR_REVIEW':
    case 'PENDING_ADMIN_VERIFICATION':
      return 'bg-purple-50 text-purple-700';
    case 'IN_PROGRESS':
      return 'bg-blue-100 text-[#1D4ED8]';
    case 'REJECTED':
    case 'BLOCKED':
      return 'bg-rose-100 text-rose-800';
    case 'LOCKED':
      return 'bg-slate-100 text-slate-500';
    default:
      return 'bg-sky-50 text-sky-700';
  }
}

export function CustomerBusinessWorkflowsPanel({
  onNavigate,
  notifications,
}: {
  onNavigate: (tab: string) => void;
  notifications: any[];
}) {
  const [instances, setInstances] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<any | null>(null);
  const [activeStageFilter, setActiveStageFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(false);
  const [syncingKpis, setSyncingKpis] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Customer task modal state
  const [activeTask, setActiveTask] = useState<any | null>(null);
  const [taskNote, setTaskNote] = useState('');
  const [evidenceFile, setEvidenceFile] = useState<{
    filename: string;
    mimeType: string;
    sizeBytes: number;
    contentBase64: string;
  } | null>(null);
  const [submittingTask, setSubmittingTask] = useState(false);

  const loadInstances = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await customerFetch('/api/customer?route=workflow-instances');
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || 'Failed to load assigned workflows.');
      } else {
        setInstances(Array.isArray(j.instances) ? j.instances : []);
      }
    } catch (e: any) {
      setError(e?.message || 'Network error loading assigned workflows.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    setSelectedId(id);
    setLoading(true);
    setError(null);
    try {
      const res = await customerFetch(`/api/customer?route=workflow-instance-detail&id=${encodeURIComponent(id)}`);
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || 'Failed to load workflow execution details.');
      } else {
        setDetail(j);
        setActiveStageFilter('ALL');
      }
    } catch (e: any) {
      setError(e?.message || 'Network error loading workflow details.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInstances();
  }, [loadInstances]);

  async function handleSyncKpis() {
    if (!selectedId) return;
    setSyncingKpis(true);
    setError(null);
    try {
      const res = await customerFetch('/api/customer?route=workflow-instance-kpi-sync', {
        method: 'POST',
        body: JSON.stringify({ instanceId: selectedId }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || 'Failed to refresh workflow KPIs.');
      } else {
        setNotice('Workflow KPIs refreshed from your live workspace metrics.');
        await loadDetail(selectedId);
      }
    } catch (e: any) {
      setError(e?.message || 'Network error refreshing KPIs.');
    } finally {
      setSyncingKpis(false);
    }
  }

  function handleSelectEvidenceFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Evidence file must be 2 MB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const contentBase64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      setEvidenceFile({
        filename: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        contentBase64,
      });
    };
    reader.readAsDataURL(file);
  }

  async function handleDownloadEvidence(taskId: string, attachmentId: string, filename: string) {
    try {
      const res = await customerFetch(
        `/api/customer?route=workflow-instance-task-evidence&taskId=${encodeURIComponent(taskId)}&attachmentId=${encodeURIComponent(attachmentId)}`
      );
      const j = await res.json();
      if (!res.ok || !j.evidence?.contentBase64) {
        setError(j.error || 'Failed to download evidence.');
        return;
      }
      const bin = atob(j.evidence.contentBase64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blob = new Blob([bytes], { type: j.evidence.mimeType || 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || j.evidence.filename || 'evidence';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      setError(e?.message || 'Failed to download evidence.');
    }
  }

  async function handleCustomerTaskAction(action: 'START' | 'SUBMIT' | 'APPROVE') {
    if (!activeTask || !selectedId) return;
    setSubmittingTask(true);
    setError(null);
    try {
      if (evidenceFile && evidenceFile.contentBase64) {
        const upRes = await customerFetch('/api/customer?route=workflow-instance-task-evidence', {
          method: 'POST',
          body: JSON.stringify({
            taskId: activeTask.id,
            filename: evidenceFile.filename,
            mimeType: evidenceFile.mimeType,
            contentBase64: evidenceFile.contentBase64,
          }),
        });
        const upJson = await upRes.json();
        if (!upRes.ok) {
          setError(upJson.error || 'Failed to upload evidence file.');
          return;
        }
      }

      const submissionPayload: Record<string, unknown> = {};
      if (taskNote.trim()) submissionPayload.customerNote = taskNote.trim();
      if (evidenceFile) {
        submissionPayload.evidenceAttachment = {
          filename: evidenceFile.filename,
          mimeType: evidenceFile.mimeType,
          sizeBytes: evidenceFile.sizeBytes,
        };
      }

      const res = await customerFetch('/api/customer?route=workflow-instance-task-update', {
        method: 'POST',
        body: JSON.stringify({
          taskId: activeTask.id,
          action,
          submissionPayload,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || 'Failed to update task.');
      } else {
        setNotice(
          action === 'START'
            ? 'Task marked In Progress.'
            : action === 'APPROVE'
              ? 'Customer sign-off recorded.'
              : 'Task submitted for Admin review.'
        );
        setActiveTask(null);
        setTaskNote('');
        setEvidenceFile(null);
        await loadDetail(selectedId);
      }
    } catch (e: any) {
      setError(e?.message || 'Network error updating task.');
    } finally {
      setSubmittingTask(false);
    }
  }

  const workflowNotifications = useMemo(
    () =>
      notifications.filter((n) =>
        String(n.eventKey || '').startsWith('WORKFLOW_') || String(n.title || '').toLowerCase().includes('workflow')
      ),
    [notifications]
  );

  const stageNames = useMemo(() => {
    if (!detail?.worklists) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const wl of detail.worklists) {
      if (!seen.has(wl.stageName)) {
        seen.add(wl.stageName);
        out.push(wl.stageName);
      }
    }
    return out;
  }, [detail]);

  const kpiCards = useMemo(() => {
    if (!detail?.instance) return [];
    const targets: any[] = Array.isArray(detail.instance.kpiTargetsJson) ? detail.instance.kpiTargetsJson : [];
    const snaps: any[] = Array.isArray(detail.kpiSnapshots) ? detail.kpiSnapshots : [];
    return targets.map((t) => {
      const latest = snaps.find((s) => s.metricId === t.metricId);
      const current = latest?.currentValue ?? null;
      const target = t.targetValue ?? latest?.targetValue ?? null;
      const pct =
        current !== null && target !== null && target > 0 ? Math.min(100, Math.round((current / target) * 100)) : null;
      return {
        metricId: t.metricId,
        label: t.label || t.metricId,
        unit: t.unit || latest?.unit || 'count',
        baseline: latest?.baselineValue ?? null,
        target,
        current,
        progressPct: pct,
        capturedAt: latest?.capturedAt || null,
      };
    });
  }, [detail]);

  return (
    <div className="space-y-4">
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

      {/* 1. MY ASSIGNED WORKFLOWS LIST */}
      {!selectedId && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white p-4">
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">My Assigned Business Workflows</h3>
              <p className="text-xs text-[#64748B]">
                Structured revenue &amp; growth workflows assigned to your workspace by ProfitMachines Admin.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadInstances()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>

          {workflowNotifications.length > 0 && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-xs text-[#0F172A]">
              <div className="mb-1 flex items-center gap-1.5 font-bold text-[#2563EB]">
                <Bell className="h-3.5 w-3.5" /> Recent Workflow Updates
              </div>
              <div className="space-y-1">
                {workflowNotifications.slice(0, 3).map((n) => (
                  <div key={n.id} className="text-[11px] text-[#334155]">
                    <strong>{n.title}:</strong> {n.message}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            {instances.map((inst) => (
              <div
                key={inst.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition hover:border-[#2563EB]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-[#2563EB]">
                      {inst.status}
                    </span>
                    <span className="font-mono text-[11px] text-[#64748B]">{inst.instanceCode}</span>
                  </div>
                  <h4 className="mt-2 text-base font-bold text-[#0F172A]">{inst.name}</h4>
                  <p className="mt-0.5 text-xs font-semibold text-[#2563EB]">Objective: {inst.businessObjective}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-[#F8FAFC] p-2.5 text-[11px] text-[#64748B]">
                    <div>Start: <strong className="text-[#0F172A]">{inst.startedAt ? String(inst.startedAt).slice(0, 10) : '—'}</strong></div>
                    <div>Target Due: <strong className="text-[#0F172A]">{inst.dueDate || 'Not set'}</strong></div>
                    <div>Target KPIs: <strong className="text-[#0F172A]">{Array.isArray(inst.kpiTargetsJson) ? inst.kpiTargetsJson.length : 0}</strong></div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void loadDetail(inst.id)}
                  className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Open Workflow Execution →
                </button>
              </div>
            ))}
            {instances.length === 0 && !loading && (
              <div className="col-span-2 rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center text-xs text-[#64748B]">
                No business workflows have been assigned to your workspace yet. Your ProfitMachines Admin will assign workflows here.
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. WORKFLOW EXECUTION VIEW & KPI OUTCOMES */}
      {selectedId && detail && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
            <div>
              <button
                type="button"
                onClick={() => {
                  setSelectedId(null);
                  setDetail(null);
                }}
                className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Assigned Workflows
              </button>
              <h3 className="text-base font-bold text-[#0F172A]">{detail.instance.name}</h3>
              <p className="text-xs text-[#64748B]">
                Objective: <strong>{detail.instance.businessObjective}</strong> · Status: <strong>{detail.instance.status}</strong>
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <div className="rounded-lg bg-[#F8FAFC] px-3 py-1.5 border border-[#E2E8F0]">
                Progress:{' '}
                <strong>
                  {(detail.tasks || []).filter((t: any) => t.status === 'COMPLETED').length}/{(detail.tasks || []).length} tasks
                </strong>
              </div>
              <button
                type="button"
                onClick={() => void handleSyncKpis()}
                disabled={syncingKpis}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-1.5 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <BarChart3 className="h-3.5 w-3.5" /> {syncingKpis ? 'Refreshing...' : 'Refresh Live KPIs'}
              </button>
            </div>
          </div>

          {/* 5. BUSINESS OUTCOME & KPI VIEW */}
          {kpiCards.length > 0 && (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                  <Target className="h-4 w-4 text-[#2563EB]" /> Business Outcome &amp; KPI Tracking
                </h4>
                <span className="text-[11px] text-[#64748B]">Powered by ProfitMachines Canonical Analytics</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {kpiCards.map((kpi) => (
                  <div key={kpi.metricId} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs">
                    <div className="font-bold text-[#0F172A]">{kpi.label}</div>
                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="text-lg font-bold text-[#2563EB]">
                        {kpi.current !== null ? kpi.current.toLocaleString() : 'Data not available'}
                      </span>
                      <span className="text-[11px] text-[#64748B]">
                        Target: {kpi.target !== null ? kpi.target.toLocaleString() : '—'} ({kpi.unit})
                      </span>
                    </div>
                    {kpi.progressPct !== null && (
                      <div className="mt-2">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                          <div className="h-full bg-[#10B981]" style={{ width: `${kpi.progressPct}%` }} />
                        </div>
                        <div className="mt-1 text-[10px] text-[#64748B]">{kpi.progressPct}% of target</div>
                      </div>
                    )}
                    <div className="mt-1 text-[10px] text-[#94A3B8]">
                      Updated: {kpi.capturedAt ? new Date(kpi.capturedAt).toLocaleDateString() : 'Not synced yet'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STAGE FILTER PILLS */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveStageFilter('ALL')}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                activeStageFilter === 'ALL' ? 'bg-[#020617] text-white' : 'bg-white border border-[#E2E8F0] text-[#0F172A]'
              }`}
            >
              All Stages ({stageNames.length})
            </button>
            {stageNames.map((stName) => (
              <button
                key={stName}
                type="button"
                onClick={() => setActiveStageFilter(stName)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  activeStageFilter === stName ? 'bg-[#2563EB] text-white' : 'bg-white border border-[#E2E8F0] text-[#0F172A]'
                }`}
              >
                {stName}
              </button>
            ))}
          </div>

          {/* WORKLISTS & TASKS */}
          <div className="space-y-3">
            {(detail.worklists || [])
              .filter((wl: any) => activeStageFilter === 'ALL' || wl.stageName === activeStageFilter)
              .map((wl: any) => {
                const wlTasks = (detail.tasks || []).filter((t: any) => t.worklistId === wl.id);
                const doneCount = wlTasks.filter((t: any) => t.status === 'COMPLETED').length;
                return (
                  <div key={wl.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#F1F5F9] pb-3">
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                          Stage: {wl.stageName}
                        </div>
                        <h4 className="text-sm font-bold text-[#0F172A]">{wl.name}</h4>
                        {wl.description && <p className="text-xs text-[#64748B]">{wl.description}</p>}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        {(wl.classifications || []).map((c: string) => (
                          <span key={c} className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 font-semibold text-[#2563EB]">
                            {c.replace(/_/g, ' ')}
                          </span>
                        ))}
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 font-bold text-[#0F172A]">
                          {doneCount}/{wlTasks.length} Done
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {wlTasks.map((tk: any) => {
                        const isCustomerTask = tk.assigneeType === 'CUSTOMER';
                        const isLocked = tk.status === 'LOCKED';
                        const internalBadge = safeInternalStatusLabel(tk.status);
                        const canCustomerAct =
                          (isCustomerTask && !isLocked && tk.status !== 'COMPLETED' && tk.status !== 'SUBMITTED_FOR_REVIEW') ||
                          (!isCustomerTask && tk.approvalRule === 'CUSTOMER_SIGNOFF' && tk.status === 'SUBMITTED_FOR_REVIEW');

                        return (
                          <div
                            key={tk.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                {isLocked && <Lock className="h-3.5 w-3.5 text-slate-400" />}
                                <span className="font-bold text-[#0F172A]">{tk.title}</span>
                                <span className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold border border-[#E2E8F0] text-[#64748B]">
                                  {isCustomerTask ? 'Your Action' : 'ProfitMachines Team'}
                                </span>
                                {tk.slaBreached && (
                                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                                    SLA Escalated
                                  </span>
                                )}
                              </div>
                              {tk.description && <p className="text-[11px] text-[#64748B]">{tk.description}</p>}
                              {tk.submissionPayloadJson?.rejectionReason && (
                                <p className="text-[11px] font-medium text-rose-700">
                                  Admin Feedback: {tk.submissionPayloadJson.rejectionReason}
                                </p>
                              )}
                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#64748B]">
                                {tk.dueAt && (
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="h-3 w-3" /> Due {new Date(tk.dueAt).toLocaleDateString()}
                                  </span>
                                )}
                                {tk.linkedModuleRoute && (
                                  <button
                                    type="button"
                                    onClick={() => onNavigate(tk.linkedModuleRoute)}
                                    className="inline-flex items-center gap-0.5 font-semibold text-[#2563EB] hover:underline"
                                  >
                                    Open {tk.linkedModuleRoute} <ArrowUpRight className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                  isCustomerTask ? customerTaskBadge(tk.status) : internalBadge.cls
                                }`}
                              >
                                {isCustomerTask ? tk.status.replace(/_/g, ' ') : internalBadge.label}
                              </span>

                              {canCustomerAct && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveTask(tk);
                                    setTaskNote(String(tk.submissionPayloadJson?.customerNote || ''));
                                  }}
                                  className="rounded-lg bg-[#2563EB] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1D4ED8]"
                                >
                                  {tk.approvalRule === 'CUSTOMER_SIGNOFF' && tk.status === 'SUBMITTED_FOR_REVIEW'
                                    ? 'Review & Sign Off'
                                    : 'Open Task'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* CUSTOMER TASK EXECUTION MODAL */}
      {activeTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl space-y-4 text-xs">
            <div className="flex items-start justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#2563EB]">
                  {activeTask.approvalRule !== 'NONE' ? `Approval: ${activeTask.approvalRule}` : 'Customer Task'}
                </span>
                <h4 className="mt-1 text-base font-bold text-[#0F172A]">{activeTask.title}</h4>
              </div>
              <button type="button" onClick={() => setActiveTask(null)} className="rounded p-1 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>

            {activeTask.description && <p className="text-[#475569]">{activeTask.description}</p>}

            {activeTask.linkedModuleRoute && (
              <button
                type="button"
                onClick={() => {
                  setActiveTask(null);
                  onNavigate(activeTask.linkedModuleRoute);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 font-semibold text-[#2563EB]"
              >
                Go to Linked Module ({activeTask.linkedModuleRoute}) <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}

            <label className="block space-y-1">
              <span className="font-semibold text-[#0F172A]">Submission Notes / Required Information</span>
              <textarea
                rows={3}
                value={taskNote}
                onChange={(e) => setTaskNote(e.target.value)}
                placeholder="Enter details, findings, or confirmation notes..."
                className="w-full rounded-lg border border-[#CBD5E1] p-2.5"
              />
            </label>

            <label className="block space-y-1">
              <span className="font-semibold text-[#0F172A]">Attach Supporting Evidence (Optional)</span>
              <div className="flex items-center gap-2">
                <input type="file" onChange={handleSelectEvidenceFile} className="text-[11px]" />
                {evidenceFile && <span className="text-[11px] text-[#10B981] font-semibold">{evidenceFile.filename} ({Math.round(evidenceFile.sizeBytes / 1024)} KB)</span>}
              </div>
              {Array.isArray(activeTask.submissionPayloadJson?.evidenceAttachments) &&
                activeTask.submissionPayloadJson.evidenceAttachments.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <p className="text-[11px] font-semibold text-[#64748B]">Uploaded Evidence Files:</p>
                    {activeTask.submissionPayloadJson.evidenceAttachments.map((ev: any) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => void handleDownloadEvidence(activeTask.id, ev.id, ev.filename)}
                        className="mr-2 inline-flex items-center gap-1 rounded border border-[#CBD5E1] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#2563EB] hover:bg-blue-50"
                      >
                        {ev.filename} ({Math.round((ev.sizeBytes || 0) / 1024)} KB)
                      </button>
                    ))}
                  </div>
                )}
            </label>

            <div className="flex flex-wrap justify-end gap-2 border-t border-[#E2E8F0] pt-3">
              {activeTask.assigneeType === 'CUSTOMER' && activeTask.status === 'PENDING' && (
                <button
                  type="button"
                  disabled={submittingTask}
                  onClick={() => void handleCustomerTaskAction('START')}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-semibold text-[#0F172A]"
                >
                  <Play className="h-3.5 w-3.5" /> Save In Progress
                </button>
              )}
              {activeTask.approvalRule === 'CUSTOMER_SIGNOFF' ? (
                <button
                  type="button"
                  disabled={submittingTask}
                  onClick={() => void handleCustomerTaskAction('APPROVE')}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] px-4 py-1.5 font-semibold text-white hover:bg-emerald-700"
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> Confirm &amp; Sign Off
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submittingTask}
                  onClick={() => void handleCustomerTaskAction('SUBMIT')}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-4 py-1.5 font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  <Send className="h-3.5 w-3.5" /> Submit for Review
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

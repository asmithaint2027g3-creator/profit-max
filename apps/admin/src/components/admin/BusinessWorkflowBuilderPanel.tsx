import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  GitBranch,
  Layers,
  ListChecks,
  Play,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
  Users,
  XCircle,
} from 'lucide-react';
import { adminFetch } from '../../auth/pkceClient';

export const ALL_WORKLIST_CLASSIFICATIONS = [
  'GROUP_BASED',
  'ROLE_BASED',
  'DEPENDENCY_BASED',
  'APPROVAL_BASED',
  'EXCEPTION_BASED',
  'TIME_BASED',
  'PRIORITY_BASED',
  'SLA_BASED',
  'EVENT_TRIGGERED',
  'RECURRING',
] as const;

const MODULE_ROUTE_OPTIONS = [
  { value: '', label: 'None' },
  { value: 'crm/lead-analytics', label: 'CRM → Lead Analytics' },
  { value: 'crm/pipeline-deal-intelligence', label: 'CRM → Pipeline & Deal Intelligence' },
  { value: 'crm/sales-performance', label: 'CRM → Sales Performance' },
  { value: 'crm/forecast-win-loss', label: 'CRM → Forecast & Win/Loss' },
  { value: 'crm/lead-to-revenue-attribution', label: 'CRM → Lead-to-Revenue Attribution' },
  { value: 'marketing/traffic-acquisition', label: 'Marketing → Traffic & Acquisition' },
  { value: 'marketing/visitor-behaviour-landing', label: 'Marketing → Visitor Behaviour & Landing Pages' },
  { value: 'ads/attribution-return', label: 'Ads → Attribution & Return' },
  { value: 'customer-intel/overview-segmentation', label: 'Customer → Overview & Segmentation' },
  { value: 'tools/aaarrr-growth-funnel', label: 'Tools → AAARRR Growth Funnel' },
  { value: 'integrations/crm', label: 'Integrations → CRM' },
  { value: 'documents', label: 'Document Intelligence' },
  { value: 'reports', label: 'Reports & Insights' },
];

const METRIC_OPTIONS = [
  'total_leads',
  'lead_qualification_rate',
  'qualified_pipeline_value',
  'sales_conversion_rate',
  'total_recognized_revenue',
  'total_revenue',
  'pipeline_value',
  'win_rate',
];

const TEMPLATE_STATUS_BADGE: Record<string, string> = {
  DRAFT: 'bg-amber-50 text-amber-800 border-amber-200',
  PUBLISHED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  ARCHIVED: 'bg-slate-100 text-slate-600 border-slate-200',
};

const TASK_STATUS_BADGE: Record<string, string> = {
  LOCKED: 'bg-slate-100 text-slate-600',
  PENDING: 'bg-blue-50 text-[#2563EB]',
  IN_PROGRESS: 'bg-indigo-50 text-indigo-700',
  SUBMITTED_FOR_REVIEW: 'bg-purple-50 text-purple-700',
  PENDING_ADMIN_VERIFICATION: 'bg-amber-50 text-amber-800',
  APPROVED: 'bg-emerald-50 text-emerald-700',
  REJECTED: 'bg-rose-50 text-rose-700',
  BLOCKED: 'bg-rose-100 text-rose-800',
  COMPLETED: 'bg-emerald-100 text-emerald-800',
};

export type BuilderMode = 'templates' | 'assign' | 'monitoring' | 'verification';

interface DraftTask {
  taskKey: string;
  taskOrder: number;
  title: string;
  description: string;
  assigneeType: 'INTERNAL_TEAM' | 'CUSTOMER';
  assigneeRole: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  slaHours: number | '';
  dependsOnTaskKeys: string[];
  approvalRule: 'NONE' | 'ADMIN_APPROVAL' | 'CUSTOMER_SIGNOFF';
  syncToJira: boolean;
  linkedModuleRoute: string;
  linkedMetricIds: string[];
}

interface DraftWorklist {
  worklistOrder: number;
  name: string;
  description: string;
  classifications: string[];
  assignedGroup: string;
  assignedRole: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  slaHours: number | '';
  recurrenceCron: string;
  eventTriggerKey: string;
  tasks: DraftTask[];
}

interface DraftStage {
  stageOrder: number;
  name: string;
  description: string;
  entryCriteria: string;
  exitCriteria: string;
  worklists: DraftWorklist[];
}

function emptyDraftTask(order: number): DraftTask {
  return {
    taskKey: `task_${Date.now().toString(36)}_${order}`,
    taskOrder: order,
    title: '',
    description: '',
    assigneeType: 'CUSTOMER',
    assigneeRole: '',
    priority: 'MEDIUM',
    slaHours: 48,
    dependsOnTaskKeys: [],
    approvalRule: 'NONE',
    syncToJira: false,
    linkedModuleRoute: '',
    linkedMetricIds: [],
  };
}

function emptyDraftWorklist(order: number): DraftWorklist {
  return {
    worklistOrder: order,
    name: '',
    description: '',
    classifications: ['ROLE_BASED'],
    assignedGroup: '',
    assignedRole: '',
    priority: 'MEDIUM',
    slaHours: 48,
    recurrenceCron: '',
    eventTriggerKey: '',
    tasks: [emptyDraftTask(1)],
  };
}

function emptyDraftStage(order: number): DraftStage {
  return {
    stageOrder: order,
    name: `Stage ${order}`,
    description: '',
    entryCriteria: '',
    exitCriteria: '',
    worklists: [emptyDraftWorklist(1)],
  };
}

export function BusinessWorkflowBuilderPanel({
  mode,
  onNotice,
  onError,
}: {
  mode: BuilderMode;
  onNotice: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [templates, setTemplates] = useState<any[]>([]);
  const [monitoring, setMonitoring] = useState<any[]>([]);
  const [queue, setQueue] = useState<any[]>([]);
  const [tenants, setTenants] = useState<Array<{ tenantId: string; label: string }>>([]);

  // Builder state
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);
  const [tplKey, setTplKey] = useState('');
  const [tplName, setTplName] = useState('');
  const [tplObjective, setTplObjective] = useState('Increase sales revenue');
  const [tplDesc, setTplDesc] = useState('');
  const [tplKpis, setTplKpis] = useState<Array<{ metricId: string; label: string; unit: string; targetValue: number | null }>>([
    { metricId: 'total_leads', label: 'Total Leads Generated', unit: 'count', targetValue: 200 },
  ]);
  const [stages, setStages] = useState<DraftStage[]>([emptyDraftStage(1)]);

  // Assignment state
  const [selectedTplId, setSelectedTplId] = useState('');
  const [assignTenantId, setAssignTenantId] = useState('');
  const [assignStartDate, setAssignStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [assignDueDate, setAssignDueDate] = useState('');
  const [assignKpis, setAssignKpis] = useState<Array<{ metricId: string; label: string; unit: string; targetValue: number | null }>>([]);
  const [assignedConfirmation, setAssignedConfirmation] = useState<any | null>(null);

  // Monitoring inspection
  const [inspectedInstance, setInspectedInstance] = useState<any | null>(null);
  const [verifyNotes, setVerifyNotes] = useState<Record<string, string>>({});

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [tplRes, monRes, qRes, usrRes] = await Promise.all([
        adminFetch('/api/admin/workflow?section=templates'),
        adminFetch('/api/admin/workflow?section=monitoring'),
        adminFetch('/api/admin/workflow?section=verification-queue'),
        adminFetch('/api/admin/users'),
      ]);
      if (tplRes.ok) {
        const tj = await tplRes.json();
        setTemplates(Array.isArray(tj.templates) ? tj.templates : []);
      }
      if (monRes.ok) {
        const mj = await monRes.json();
        setMonitoring(Array.isArray(mj.monitoring) ? mj.monitoring : []);
      }
      if (qRes.ok) {
        const qj = await qRes.json();
        setQueue(Array.isArray(qj.queue) ? qj.queue : []);
      }
      if (usrRes.ok) {
        const uj = await usrRes.json();
        const usersList = Array.isArray(uj.users) ? uj.users : [];
        const tMap = new Map<string, string>();
        for (const u of usersList) {
          const tid = String(u.tenant_id || u.tenantId || '').trim();
          if (tid && !tMap.has(tid)) {
            tMap.set(tid, `${tid}${u.display_name || u.email ? ` (${u.display_name || u.email})` : ''}`);
          }
        }
        setTenants(Array.from(tMap.entries()).map(([tenantId, label]) => ({ tenantId, label })));
      }
    } catch (e: any) {
      onError(e?.message || 'Failed to load business workflows.');
    } finally {
      setLoading(false);
    }
  }, [onError]);

  useEffect(() => {
    void loadAll();
  }, [loadAll, mode]);

  const publishedTemplates = useMemo(() => templates.filter((t) => t.status === 'PUBLISHED'), [templates]);

  const allTaskKeysInBuilder = useMemo(() => {
    const keys: Array<{ taskKey: string; title: string }> = [];
    for (const s of stages) {
      for (const w of s.worklists) {
        for (const t of w.tasks) {
          if (t.taskKey.trim()) keys.push({ taskKey: t.taskKey.trim(), title: t.title || t.taskKey });
        }
      }
    }
    return keys;
  }, [stages]);

  async function handleSeedDemandDiscovery() {
    const res = await adminFetch('/api/admin/workflow', {
      method: 'POST',
      body: JSON.stringify({ action: 'seed_demand_discovery' }),
    });
    const j = await res.json();
    if (!res.ok) return onError(j.error || 'Failed to seed Demand Discovery template.');
    onNotice(`Demand Discovery template ready (${j.template?.status || 'PUBLISHED'}).`);
    await loadAll();
  }

  function startNewBuilder() {
    setEditingTemplateId(null);
    setTplKey(`wf_${Date.now().toString(36)}`);
    setTplName('');
    setTplObjective('Increase sales revenue');
    setTplDesc('');
    setTplKpis([{ metricId: 'total_leads', label: 'Total Leads Generated', unit: 'count', targetValue: 200 }]);
    setStages([emptyDraftStage(1)]);
    setShowBuilder(true);
  }

  async function openEditBuilder(templateId: string) {
    const res = await adminFetch(`/api/admin/workflow?section=template-detail&id=${encodeURIComponent(templateId)}`);
    const j = await res.json();
    if (!res.ok) return onError(j.error || 'Failed to load template detail.');
    setEditingTemplateId(j.template.id);
    setTplKey(j.template.key);
    setTplName(j.template.name);
    setTplObjective(j.template.businessObjective);
    setTplDesc(j.template.description || '');
    setTplKpis(Array.isArray(j.template.targetKpisJson) ? j.template.targetKpisJson : []);
    const builtStages: DraftStage[] = (j.stages || []).map((st: any) => ({
      stageOrder: st.stageOrder,
      name: st.name,
      description: st.description || '',
      entryCriteria: st.entryCriteria || '',
      exitCriteria: st.exitCriteria || '',
      worklists: (j.worklists || [])
        .filter((w: any) => w.stageId === st.id)
        .map((w: any) => ({
          worklistOrder: w.worklistOrder,
          name: w.name,
          description: w.description || '',
          classifications: Array.isArray(w.classifications) && w.classifications.length > 0 ? w.classifications : ['ROLE_BASED'],
          assignedGroup: w.assignedGroup || '',
          assignedRole: w.assignedRole || '',
          priority: w.priority || 'MEDIUM',
          slaHours: w.slaHours ?? '',
          recurrenceCron: w.recurrenceCron || '',
          eventTriggerKey: w.eventTriggerKey || '',
          tasks: (j.tasks || [])
            .filter((tk: any) => tk.worklistId === w.id)
            .map((tk: any) => ({
              taskKey: tk.taskKey,
              taskOrder: tk.taskOrder,
              title: tk.title,
              description: tk.description || '',
              assigneeType: tk.assigneeType,
              assigneeRole: tk.assigneeRole || '',
              priority: tk.priority || 'MEDIUM',
              slaHours: tk.slaHours ?? '',
              dependsOnTaskKeys: Array.isArray(tk.dependsOnTaskKeys) ? tk.dependsOnTaskKeys : [],
              approvalRule: tk.approvalRule || 'NONE',
              syncToJira: Boolean(tk.syncToJira),
              linkedModuleRoute: tk.linkedModuleRoute || '',
              linkedMetricIds: Array.isArray(tk.linkedMetricIds) ? tk.linkedMetricIds : [],
            })),
        })),
    }));
    setStages(builtStages.length > 0 ? builtStages : [emptyDraftStage(1)]);
    setShowBuilder(true);
  }

  async function saveTemplateBuilder() {
    const normalizedStages = stages.map((st, sIdx) => ({
      stageOrder: sIdx + 1,
      name: st.name.trim() || `Stage ${sIdx + 1}`,
      description: st.description || null,
      entryCriteria: st.entryCriteria || null,
      exitCriteria: st.exitCriteria || null,
      worklists: st.worklists.map((wl, wIdx) => ({
        worklistOrder: wIdx + 1,
        name: wl.name.trim() || `Worklist ${wIdx + 1}`,
        description: wl.description || null,
        classifications: wl.classifications.length > 0 ? wl.classifications : ['ROLE_BASED'],
        assignedGroup: wl.assignedGroup || null,
        assignedRole: wl.assignedRole || null,
        priority: wl.priority,
        slaHours: wl.slaHours === '' ? null : Number(wl.slaHours),
        recurrenceCron: wl.recurrenceCron || null,
        eventTriggerKey: wl.eventTriggerKey || null,
        tasks: wl.tasks.map((tk, tIdx) => ({
          taskKey: tk.taskKey.trim() || `task_${sIdx + 1}_${wIdx + 1}_${tIdx + 1}`,
          taskOrder: tIdx + 1,
          title: tk.title.trim() || `Task ${tIdx + 1}`,
          description: tk.description || null,
          assigneeType: tk.assigneeType,
          assigneeRole: tk.assigneeRole || null,
          priority: tk.priority,
          slaHours: tk.slaHours === '' ? null : Number(tk.slaHours),
          dependsOnTaskKeys: tk.dependsOnTaskKeys,
          approvalRule: tk.approvalRule,
          syncToJira: tk.assigneeType === 'INTERNAL_TEAM' ? tk.syncToJira : false,
          linkedModuleRoute: tk.linkedModuleRoute || null,
          linkedMetricIds: tk.linkedMetricIds,
        })),
      })),
    }));

    const payload = editingTemplateId
      ? {
          action: 'update_template',
          templateId: editingTemplateId,
          name: tplName,
          businessObjective: tplObjective,
          description: tplDesc || null,
          targetKpis: tplKpis,
          stages: normalizedStages,
        }
      : {
          action: 'create_template',
          key: tplKey,
          name: tplName,
          businessObjective: tplObjective,
          description: tplDesc || null,
          targetKpis: tplKpis,
          stages: normalizedStages,
        };

    const res = await adminFetch('/api/admin/workflow', { method: 'POST', body: JSON.stringify(payload) });
    const j = await res.json();
    if (!res.ok) return onError(j.error || 'Failed to save workflow template.');
    onNotice(`Template "${j.template?.name}" saved.`);
    setShowBuilder(false);
    await loadAll();
  }

  async function runTemplateAction(action: 'publish_template' | 'archive_template' | 'version_template', templateId: string) {
    const res = await adminFetch('/api/admin/workflow', {
      method: 'POST',
      body: JSON.stringify({ action, templateId }),
    });
    const j = await res.json();
    if (!res.ok) return onError(j.error || `Failed to run ${action}.`);
    onNotice(`Template updated (${j.template?.status} v${j.template?.version}).`);
    await loadAll();
  }

  async function handleSelectAssignTemplate(templateId: string) {
    setSelectedTplId(templateId);
    const found = templates.find((t) => t.id === templateId);
    if (found && Array.isArray(found.targetKpisJson)) {
      setAssignKpis(found.targetKpisJson.map((k: any) => ({ ...k })));
    } else {
      setAssignKpis([]);
    }
  }

  async function handleAssignToTenant() {
    if (!selectedTplId || !assignTenantId.trim()) {
      return onError('Select a published template and a customer tenant.');
    }
    const res = await adminFetch('/api/admin/workflow', {
      method: 'POST',
      body: JSON.stringify({
        action: 'assign_template',
        templateId: selectedTplId,
        tenantId: assignTenantId.trim(),
        startDate: assignStartDate || null,
        dueDate: assignDueDate || null,
        kpiTargets: assignKpis,
      }),
    });
    const j = await res.json();
    if (!res.ok) return onError(j.error || 'Failed to assign workflow to tenant.');
    setAssignedConfirmation(j);
    onNotice(`Assigned "${j.instance?.name}" (${j.instance?.instanceCode}) to tenant ${j.instance?.tenantId}.`);
    await loadAll();
  }

  async function openInstanceInspection(instanceId: string) {
    const res = await adminFetch(`/api/admin/workflow?section=instance-detail&id=${encodeURIComponent(instanceId)}`);
    const j = await res.json();
    if (!res.ok) return onError(j.error || 'Failed to load workflow instance detail.');
    setInspectedInstance(j);
  }

  async function handleEvaluateSlas() {
    const res = await adminFetch('/api/admin/workflow', {
      method: 'POST',
      body: JSON.stringify({ action: 'evaluate_slas' }),
    });
    const j = await res.json();
    if (!res.ok) return onError(j.error || 'SLA evaluation failed.');
    onNotice(`SLA check complete: ${j.breachedTaskIds?.length || 0} breached, ${j.escalatedCount || 0} escalated.`);
    await loadAll();
  }

  async function handleVerifyOrReject(taskId: string, decision: 'VERIFY' | 'REJECT') {
    const note = (verifyNotes[taskId] || '').trim();
    if (decision === 'REJECT' && !note) {
      return onError('Please enter a rejection reason before rejecting a submission.');
    }
    const payload =
      decision === 'VERIFY'
        ? { action: 'verify_instance_task', taskId }
        : { action: 'update_instance_task', taskId, taskAction: 'REJECT', note };

    const res = await adminFetch('/api/admin/workflow', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const j = await res.json();
    if (!res.ok) return onError(j.error || 'Failed to process verification action.');
    onNotice(decision === 'VERIFY' ? 'Task verified and marked COMPLETED.' : 'Task rejected with feedback.');
    await loadAll();
  }

  return (
    <div className="space-y-4">
      {/* 1 & 2. TEMPLATES & VISUAL WORKFLOW BUILDER */}
      {mode === 'templates' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4">
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">Business Workflow Templates (Admin-Only)</h3>
              <p className="text-xs text-[#64748B]">
                Hierarchy: Business Objective → Workflow → Stages → Worklists (10 Classifications) → Tasks (Customer &amp; Internal Jira PROF).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSeedDemandDiscovery}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#2563EB]" /> Seed Demand Discovery
              </button>
              <button
                type="button"
                onClick={startNewBuilder}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <Plus className="h-3.5 w-3.5" /> New Workflow Template
              </button>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {templates.map((tpl) => (
              <div key={tpl.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${TEMPLATE_STATUS_BADGE[tpl.status] || ''}`}>
                        {tpl.status}
                      </span>
                      <span className="text-[11px] font-mono text-[#64748B]">v{tpl.version} · {tpl.key}</span>
                    </div>
                    <h4 className="mt-1 text-sm font-bold text-[#0F172A]">{tpl.name}</h4>
                    <p className="text-xs font-medium text-[#2563EB]">Objective: {tpl.businessObjective}</p>
                    {tpl.description && <p className="mt-1 text-xs text-[#64748B]">{tpl.description}</p>}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#F1F5F9] pt-3">
                  {tpl.status === 'DRAFT' && (
                    <>
                      <button
                        type="button"
                        onClick={() => void openEditBuilder(tpl.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] hover:bg-slate-50"
                      >
                        <Edit3 className="h-3 w-3" /> Edit Builder
                      </button>
                      <button
                        type="button"
                        onClick={() => void runTemplateAction('publish_template', tpl.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                      >
                        <UploadCloud className="h-3 w-3" /> Publish
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => void runTemplateAction('version_template', tpl.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] hover:bg-slate-50"
                  >
                    <Copy className="h-3 w-3" /> New Version
                  </button>
                  {tpl.status !== 'ARCHIVED' && (
                    <button
                      type="button"
                      onClick={() => void runTemplateAction('archive_template', tpl.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <Archive className="h-3 w-3" /> Archive
                    </button>
                  )}
                </div>
              </div>
            ))}
            {templates.length === 0 && !loading && (
              <div className="col-span-2 rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center text-xs text-[#64748B]">
                No workflow templates yet. Click <strong>Seed Demand Discovery</strong> or <strong>New Workflow Template</strong> to start.
              </div>
            )}
          </div>

          {/* VISUAL WORKFLOW BUILDER MODAL / PANEL */}
          {showBuilder && (
            <div className="rounded-2xl border-2 border-[#2563EB] bg-white p-5 shadow-lg space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#2563EB]">
                    Visual Workflow Hierarchy Builder
                  </span>
                  <h4 className="text-base font-bold text-[#0F172A]">
                    {editingTemplateId ? 'Edit Draft Workflow Template' : 'Create Business Workflow Template'}
                  </h4>
                </div>
                <button type="button" onClick={() => setShowBuilder(false)} className="rounded-lg border border-[#E2E8F0] px-2.5 py-1 text-xs">
                  Close
                </button>
              </div>

              {/* Business Objective & Workflow Header */}
              <div className="grid gap-3 md:grid-cols-3 text-xs">
                <div>
                  <label className="font-semibold text-[#0F172A]">Business Objective *</label>
                  <input
                    value={tplObjective}
                    onChange={(e) => setTplObjective(e.target.value)}
                    placeholder="e.g., Increase sales revenue"
                    className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#0F172A]">Workflow Name *</label>
                  <input
                    value={tplName}
                    onChange={(e) => setTplName(e.target.value)}
                    placeholder="e.g., Demand Discovery"
                    className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#0F172A]">Template Key *</label>
                  <input
                    value={tplKey}
                    disabled={Boolean(editingTemplateId)}
                    onChange={(e) => setTplKey(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-slate-50 px-2.5 py-1.5 font-mono"
                  />
                </div>
              </div>

              <div className="text-xs">
                <label className="font-semibold text-[#0F172A]">Description</label>
                <input
                  value={tplDesc}
                  onChange={(e) => setTplDesc(e.target.value)}
                  placeholder="Workflow scope and expected business outcomes..."
                  className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5"
                />
              </div>

              {/* Target KPIs */}
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0F172A]">Target Business KPIs (metricRegistry)</span>
                  <button
                    type="button"
                    onClick={() => setTplKpis((k) => [...k, { metricId: 'total_leads', label: 'New Metric', unit: 'count', targetValue: 100 }])}
                    className="text-[11px] font-semibold text-[#2563EB] hover:underline"
                  >
                    + Add KPI
                  </button>
                </div>
                {tplKpis.map((kpi, kIdx) => (
                  <div key={kIdx} className="grid grid-cols-12 gap-2">
                    <select
                      value={kpi.metricId}
                      onChange={(e) =>
                        setTplKpis((arr) => arr.map((x, i) => (i === kIdx ? { ...x, metricId: e.target.value } : x)))
                      }
                      className="col-span-4 rounded-lg border border-[#CBD5E1] bg-white px-2 py-1"
                    >
                      {METRIC_OPTIONS.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                    <input
                      value={kpi.label}
                      onChange={(e) =>
                        setTplKpis((arr) => arr.map((x, i) => (i === kIdx ? { ...x, label: e.target.value } : x)))
                      }
                      placeholder="Display label"
                      className="col-span-4 rounded-lg border border-[#CBD5E1] bg-white px-2 py-1"
                    />
                    <input
                      type="number"
                      value={kpi.targetValue ?? ''}
                      onChange={(e) =>
                        setTplKpis((arr) =>
                          arr.map((x, i) => (i === kIdx ? { ...x, targetValue: e.target.value ? Number(e.target.value) : null } : x))
                        )
                      }
                      placeholder="Target"
                      className="col-span-3 rounded-lg border border-[#CBD5E1] bg-white px-2 py-1"
                    />
                    <button
                      type="button"
                      onClick={() => setTplKpis((arr) => arr.filter((_, i) => i !== kIdx))}
                      className="col-span-1 text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Stages -> Worklists -> Tasks */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0F172A]">Stages → Worklists → Tasks</span>
                  <button
                    type="button"
                    onClick={() => setStages((s) => [...s, emptyDraftStage(s.length + 1)])}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] px-2.5 py-1 text-xs font-semibold text-[#0F172A]"
                  >
                    <Plus className="h-3 w-3" /> Add Stage
                  </button>
                </div>

                {stages.map((st, sIdx) => (
                  <div key={sIdx} className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1">
                        <span className="rounded bg-[#020617] px-2 py-0.5 text-[10px] font-bold text-white">Stage {sIdx + 1}</span>
                        <input
                          value={st.name}
                          onChange={(e) =>
                            setStages((arr) => arr.map((x, i) => (i === sIdx ? { ...x, name: e.target.value } : x)))
                          }
                          placeholder="Stage Name"
                          className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 font-semibold"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setStages((arr) =>
                              arr.map((x, i) =>
                                i === sIdx ? { ...x, worklists: [...x.worklists, emptyDraftWorklist(x.worklists.length + 1)] } : x
                              )
                            )
                          }
                          className="text-[11px] font-semibold text-[#2563EB] hover:underline"
                        >
                          + Add Worklist
                        </button>
                        {stages.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setStages((arr) => arr.filter((_, i) => i !== sIdx))}
                            className="text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {st.worklists.map((wl, wIdx) => (
                      <div key={wIdx} className="ml-3 rounded-xl border border-[#E2E8F0] bg-white p-3 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                              Worklist {sIdx + 1}.{wIdx + 1}
                            </span>
                            <input
                              value={wl.name}
                              onChange={(e) =>
                                setStages((arr) =>
                                  arr.map((s, si) =>
                                    si !== sIdx
                                      ? s
                                      : {
                                          ...s,
                                          worklists: s.worklists.map((w, wi) =>
                                            wi === wIdx ? { ...w, name: e.target.value } : w
                                          ),
                                        }
                                  )
                                )
                              }
                              placeholder="Worklist Name (e.g., ICP Development)"
                              className="rounded-lg border border-[#CBD5E1] px-2.5 py-1 font-semibold"
                            />
                            <select
                              value={wl.priority}
                              onChange={(e) =>
                                setStages((arr) =>
                                  arr.map((s, si) =>
                                    si !== sIdx
                                      ? s
                                      : {
                                          ...s,
                                          worklists: s.worklists.map((w, wi) =>
                                            wi === wIdx ? { ...w, priority: e.target.value as any } : w
                                          ),
                                        }
                                  )
                                )
                              }
                              className="rounded-lg border border-[#CBD5E1] px-2 py-1"
                            >
                              <option value="LOW">LOW</option>
                              <option value="MEDIUM">MEDIUM</option>
                              <option value="HIGH">HIGH</option>
                              <option value="URGENT">URGENT</option>
                            </select>
                            <input
                              type="number"
                              value={wl.slaHours}
                              onChange={(e) =>
                                setStages((arr) =>
                                  arr.map((s, si) =>
                                    si !== sIdx
                                      ? s
                                      : {
                                          ...s,
                                          worklists: s.worklists.map((w, wi) =>
                                            wi === wIdx ? { ...w, slaHours: e.target.value ? Number(e.target.value) : '' } : w
                                          ),
                                        }
                                  )
                                )
                              }
                              placeholder="SLA (hrs)"
                              className="w-24 rounded-lg border border-[#CBD5E1] px-2 py-1"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setStages((arr) =>
                                arr.map((s, si) =>
                                  si !== sIdx
                                    ? s
                                    : {
                                        ...s,
                                        worklists: s.worklists.map((w, wi) =>
                                          wi === wIdx ? { ...w, tasks: [...w.tasks, emptyDraftTask(w.tasks.length + 1)] } : w
                                        ),
                                      }
                                )
                              )
                            }
                            className="text-[11px] font-semibold text-[#2563EB] hover:underline"
                          >
                            + Add Task
                          </button>
                        </div>

                        {/* Multi-Classification Tags (All 10 supported) */}
                        <div>
                          <div className="mb-1 text-[10px] font-bold uppercase text-[#64748B]">
                            Worklist Classifications (Select 1 or more)
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {ALL_WORKLIST_CLASSIFICATIONS.map((cls) => {
                              const active = wl.classifications.includes(cls);
                              return (
                                <button
                                  key={cls}
                                  type="button"
                                  onClick={() =>
                                    setStages((arr) =>
                                      arr.map((s, si) =>
                                        si !== sIdx
                                          ? s
                                          : {
                                              ...s,
                                              worklists: s.worklists.map((w, wi) => {
                                                if (wi !== wIdx) return w;
                                                const next = active
                                                  ? w.classifications.filter((c) => c !== cls)
                                                  : [...w.classifications, cls];
                                                return { ...w, classifications: next.length > 0 ? next : [cls] };
                                              }),
                                            }
                                      )
                                    )
                                  }
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                                    active
                                      ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]'
                                      : 'border-[#E2E8F0] bg-white text-[#64748B]'
                                  }`}
                                >
                                  {cls}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                          <input
                            value={wl.assignedGroup}
                            onChange={(e) =>
                              setStages((arr) =>
                                arr.map((s, si) =>
                                  si !== sIdx
                                    ? s
                                    : {
                                        ...s,
                                        worklists: s.worklists.map((w, wi) =>
                                          wi === wIdx ? { ...w, assignedGroup: e.target.value } : w
                                        ),
                                      }
                                )
                              )
                            }
                            placeholder="Assigned Group"
                            className="rounded-lg border border-[#CBD5E1] px-2 py-1"
                          />
                          <input
                            value={wl.assignedRole}
                            onChange={(e) =>
                              setStages((arr) =>
                                arr.map((s, si) =>
                                  si !== sIdx
                                    ? s
                                    : {
                                        ...s,
                                        worklists: s.worklists.map((w, wi) =>
                                          wi === wIdx ? { ...w, assignedRole: e.target.value } : w
                                        ),
                                      }
                                )
                              )
                            }
                            placeholder="Assigned Role"
                            className="rounded-lg border border-[#CBD5E1] px-2 py-1"
                          />
                          <input
                            value={wl.recurrenceCron}
                            onChange={(e) =>
                              setStages((arr) =>
                                arr.map((s, si) =>
                                  si !== sIdx
                                    ? s
                                    : {
                                        ...s,
                                        worklists: s.worklists.map((w, wi) =>
                                          wi === wIdx ? { ...w, recurrenceCron: e.target.value } : w
                                        ),
                                      }
                                )
                              )
                            }
                            placeholder="Recurrence cron (optional)"
                            className="rounded-lg border border-[#CBD5E1] px-2 py-1 font-mono"
                          />
                          <input
                            value={wl.eventTriggerKey}
                            onChange={(e) =>
                              setStages((arr) =>
                                arr.map((s, si) =>
                                  si !== sIdx
                                    ? s
                                    : {
                                        ...s,
                                        worklists: s.worklists.map((w, wi) =>
                                          wi === wIdx ? { ...w, eventTriggerKey: e.target.value } : w
                                        ),
                                      }
                                )
                              )
                            }
                            placeholder="Event trigger key"
                            className="rounded-lg border border-[#CBD5E1] px-2 py-1 font-mono"
                          />
                        </div>

                        {/* Tasks inside Worklist */}
                        <div className="space-y-2 border-t border-[#F1F5F9] pt-2">
                          {wl.tasks.map((tk, tIdx) => (
                            <div key={tIdx} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 space-y-2">
                              <div className="grid grid-cols-12 gap-2">
                                <input
                                  value={tk.taskKey}
                                  onChange={(e) =>
                                    setStages((arr) =>
                                      arr.map((s, si) =>
                                        si !== sIdx
                                          ? s
                                          : {
                                              ...s,
                                              worklists: s.worklists.map((w, wi) =>
                                                wi !== wIdx
                                                  ? w
                                                  : {
                                                      ...w,
                                                      tasks: w.tasks.map((t, ti) =>
                                                        ti === tIdx ? { ...t, taskKey: e.target.value } : t
                                                      ),
                                                    }
                                              ),
                                            }
                                      )
                                    )
                                  }
                                  placeholder="task_key"
                                  className="col-span-3 rounded border border-[#CBD5E1] bg-white px-2 py-1 font-mono"
                                />
                                <input
                                  value={tk.title}
                                  onChange={(e) =>
                                    setStages((arr) =>
                                      arr.map((s, si) =>
                                        si !== sIdx
                                          ? s
                                          : {
                                              ...s,
                                              worklists: s.worklists.map((w, wi) =>
                                                wi !== wIdx
                                                  ? w
                                                  : {
                                                      ...w,
                                                      tasks: w.tasks.map((t, ti) =>
                                                        ti === tIdx ? { ...t, title: e.target.value } : t
                                                      ),
                                                    }
                                              ),
                                            }
                                      )
                                    )
                                  }
                                  placeholder="Task title"
                                  className="col-span-5 rounded border border-[#CBD5E1] bg-white px-2 py-1"
                                />
                                <select
                                  value={tk.assigneeType}
                                  onChange={(e) =>
                                    setStages((arr) =>
                                      arr.map((s, si) =>
                                        si !== sIdx
                                          ? s
                                          : {
                                              ...s,
                                              worklists: s.worklists.map((w, wi) =>
                                                wi !== wIdx
                                                  ? w
                                                  : {
                                                      ...w,
                                                      tasks: w.tasks.map((t, ti) =>
                                                        ti === tIdx
                                                          ? { ...t, assigneeType: e.target.value as any, syncToJira: e.target.value === 'INTERNAL_TEAM' }
                                                          : t
                                                      ),
                                                    }
                                              ),
                                            }
                                      )
                                    )
                                  }
                                  className="col-span-2 rounded border border-[#CBD5E1] bg-white px-2 py-1"
                                >
                                  <option value="CUSTOMER">CUSTOMER</option>
                                  <option value="INTERNAL_TEAM">INTERNAL_TEAM</option>
                                </select>
                                <select
                                  value={tk.approvalRule}
                                  onChange={(e) =>
                                    setStages((arr) =>
                                      arr.map((s, si) =>
                                        si !== sIdx
                                          ? s
                                          : {
                                              ...s,
                                              worklists: s.worklists.map((w, wi) =>
                                                wi !== wIdx
                                                  ? w
                                                  : {
                                                      ...w,
                                                      tasks: w.tasks.map((t, ti) =>
                                                        ti === tIdx ? { ...t, approvalRule: e.target.value as any } : t
                                                      ),
                                                    }
                                              ),
                                            }
                                      )
                                    )
                                  }
                                  className="col-span-2 rounded border border-[#CBD5E1] bg-white px-2 py-1"
                                >
                                  <option value="NONE">No Approval</option>
                                  <option value="ADMIN_APPROVAL">ADMIN_APPROVAL</option>
                                  <option value="CUSTOMER_SIGNOFF">CUSTOMER_SIGNOFF</option>
                                </select>
                              </div>

                              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                                <select
                                  value={tk.linkedModuleRoute}
                                  onChange={(e) =>
                                    setStages((arr) =>
                                      arr.map((s, si) =>
                                        si !== sIdx
                                          ? s
                                          : {
                                              ...s,
                                              worklists: s.worklists.map((w, wi) =>
                                                wi !== wIdx
                                                  ? w
                                                  : {
                                                      ...w,
                                                      tasks: w.tasks.map((t, ti) =>
                                                        ti === tIdx ? { ...t, linkedModuleRoute: e.target.value } : t
                                                      ),
                                                    }
                                              ),
                                            }
                                      )
                                    )
                                  }
                                  className="rounded border border-[#CBD5E1] bg-white px-2 py-1"
                                >
                                  {MODULE_ROUTE_OPTIONS.map((m) => (
                                    <option key={m.value} value={m.value}>{m.label}</option>
                                  ))}
                                </select>

                                <select
                                  value=""
                                  onChange={(e) => {
                                    const dep = e.target.value;
                                    if (!dep) return;
                                    setStages((arr) =>
                                      arr.map((s, si) =>
                                        si !== sIdx
                                          ? s
                                          : {
                                              ...s,
                                              worklists: s.worklists.map((w, wi) =>
                                                wi !== wIdx
                                                  ? w
                                                  : {
                                                      ...w,
                                                      tasks: w.tasks.map((t, ti) =>
                                                        ti === tIdx && !t.dependsOnTaskKeys.includes(dep)
                                                          ? { ...t, dependsOnTaskKeys: [...t.dependsOnTaskKeys, dep] }
                                                          : t
                                                      ),
                                                    }
                                              ),
                                            }
                                      )
                                    );
                                  }}
                                  className="rounded border border-[#CBD5E1] bg-white px-2 py-1"
                                >
                                  <option value="">+ Add dependency...</option>
                                  {allTaskKeysInBuilder
                                    .filter((k) => k.taskKey !== tk.taskKey)
                                    .map((k) => (
                                      <option key={k.taskKey} value={k.taskKey}>
                                        {k.taskKey} ({k.title})
                                      </option>
                                    ))}
                                </select>

                                {tk.dependsOnTaskKeys.map((d) => (
                                  <span key={d} className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-[10px]">
                                    Depends: {d}
                                  </span>
                                ))}

                                {tk.assigneeType === 'INTERNAL_TEAM' && (
                                  <label className="inline-flex items-center gap-1 font-semibold text-[#0F172A]">
                                    <input
                                      type="checkbox"
                                      checked={tk.syncToJira}
                                      onChange={(e) =>
                                        setStages((arr) =>
                                          arr.map((s, si) =>
                                            si !== sIdx
                                              ? s
                                              : {
                                                  ...s,
                                                  worklists: s.worklists.map((w, wi) =>
                                                    wi !== wIdx
                                                      ? w
                                                      : {
                                                          ...w,
                                                          tasks: w.tasks.map((t, ti) =>
                                                            ti === tIdx ? { ...t, syncToJira: e.target.checked } : t
                                                          ),
                                                        }
                                                  ),
                                                }
                                          )
                                        )
                                      }
                                    />
                                    Sync to Jira (PROF)
                                  </label>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-3">
                <button
                  type="button"
                  onClick={() => setShowBuilder(false)}
                  className="rounded-lg border border-[#CBD5E1] px-4 py-1.5 text-xs font-semibold text-[#0F172A]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void saveTemplateBuilder()}
                  className="rounded-lg bg-[#2563EB] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Save Draft Template
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* 3. CUSTOMER TENANT ASSIGNMENT */}
      {mode === 'assign' && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">Assign Published Workflow to Customer Tenant</h3>
            <p className="text-xs text-[#64748B]">
              Clones stages, worklists, task dependencies, SLAs, and KPI targets into a tenant-isolated workflow instance.
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-2 text-xs">
            <div>
              <label className="font-semibold text-[#0F172A]">Published Workflow Template *</label>
              <select
                value={selectedTplId}
                onChange={(e) => void handleSelectAssignTemplate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2"
              >
                <option value="">Select published template...</option>
                {publishedTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} (v{t.version}) — {t.businessObjective}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-[#0F172A]">Customer Tenant *</label>
              <div className="mt-1 flex gap-2">
                {tenants.length > 0 && (
                  <select
                    value={assignTenantId}
                    onChange={(e) => setAssignTenantId(e.target.value)}
                    className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2"
                  >
                    <option value="">Select tenant...</option>
                    {tenants.map((t) => (
                      <option key={t.tenantId} value={t.tenantId}>{t.label}</option>
                    ))}
                  </select>
                )}
                <input
                  value={assignTenantId}
                  onChange={(e) => setAssignTenantId(e.target.value)}
                  placeholder="Or enter tenant_id (e.g., Vihaana_V)"
                  className="flex-1 rounded-lg border border-[#CBD5E1] px-2.5 py-2"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-[#0F172A]">Start Date</label>
              <input
                type="date"
                value={assignStartDate}
                onChange={(e) => setAssignStartDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2"
              />
            </div>

            <div>
              <label className="font-semibold text-[#0F172A]">Target Due Date</label>
              <input
                type="date"
                value={assignDueDate}
                onChange={(e) => setAssignDueDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2"
              />
            </div>
          </div>

          {assignKpis.length > 0 && (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2 text-xs">
              <div className="font-bold text-[#0F172A]">Tenant KPI Targets</div>
              <div className="grid gap-2 md:grid-cols-2">
                {assignKpis.map((kpi, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2">
                    <span className="font-medium text-[#0F172A]">{kpi.label} ({kpi.unit})</span>
                    <input
                      type="number"
                      value={kpi.targetValue ?? ''}
                      onChange={(e) =>
                        setAssignKpis((arr) =>
                          arr.map((x, i) => (i === idx ? { ...x, targetValue: e.target.value ? Number(e.target.value) : null } : x))
                        )
                      }
                      className="w-28 rounded border border-[#CBD5E1] px-2 py-1 text-right"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => void handleAssignToTenant()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Send className="h-3.5 w-3.5" /> Assign Workflow to Tenant
            </button>
          </div>

          {assignedConfirmation && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
              <div className="font-bold">Workflow Instance Assigned: {assignedConfirmation.instance?.instanceCode}</div>
              <div className="mt-1">
                Tenant: <strong>{assignedConfirmation.instance?.tenantId}</strong> · Objective:{' '}
                <strong>{assignedConfirmation.instance?.businessObjective}</strong> · Worklists:{' '}
                <strong>{assignedConfirmation.worklists?.length || 0}</strong> · Tasks:{' '}
                <strong>{assignedConfirmation.tasks?.length || 0}</strong>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. WORKFLOW MONITORING */}
      {mode === 'monitoring' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E2E8F0] bg-white p-4">
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">Cross-Tenant Workflow Monitoring</h3>
              <p className="text-xs text-[#64748B]">Track stage progress, SLA breaches, blocked tasks, and live KPI targets.</p>
            </div>
            <button
              type="button"
              onClick={() => void handleEvaluateSlas()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
            >
              <Clock className="h-3.5 w-3.5" /> Run SLA Breach Check
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#E2E8F0] bg-white">
            <table className="min-w-full divide-y divide-[#E2E8F0] text-xs">
              <thead className="bg-[#F8FAFC]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-bold text-[#0F172A]">Instance</th>
                  <th className="px-4 py-2.5 text-left font-bold text-[#0F172A]">Tenant</th>
                  <th className="px-4 py-2.5 text-left font-bold text-[#0F172A]">Current Stage</th>
                  <th className="px-4 py-2.5 text-left font-bold text-[#0F172A]">Tasks</th>
                  <th className="px-4 py-2.5 text-left font-bold text-[#0F172A]">SLA / Blocked</th>
                  <th className="px-4 py-2.5 text-right font-bold text-[#0F172A]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3FA]">
                {monitoring.map((m) => (
                  <tr key={m.instance.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-2.5">
                      <div className="font-bold text-[#0F172A]">{m.instance.name}</div>
                      <div className="text-[11px] font-mono text-[#64748B]">{m.instance.instanceCode}</div>
                    </td>
                    <td className="px-4 py-2.5 font-medium">{m.instance.tenantId}</td>
                    <td className="px-4 py-2.5">{m.currentStageName}</td>
                    <td className="px-4 py-2.5">
                      {m.completedTasks}/{m.totalTasks} done ({m.pendingTasks} open)
                    </td>
                    <td className="px-4 py-2.5">
                      {m.slaBreachedTasks > 0 || m.overdueTasks > 0 ? (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                          {m.slaBreachedTasks} SLA / {m.overdueTasks} Overdue
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">On Track</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => void openInstanceInspection(m.instance.id)}
                        className="rounded-lg border border-[#CBD5E1] px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] hover:bg-blue-50"
                      >
                        Inspect Hierarchy
                      </button>
                    </td>
                  </tr>
                ))}
                {monitoring.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                      No assigned business workflow instances yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {inspectedInstance && (
            <div className="rounded-2xl border border-[#2563EB] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                <div>
                  <h4 className="text-sm font-bold text-[#0F172A]">
                    {inspectedInstance.instance?.name} — {inspectedInstance.instance?.tenantId}
                  </h4>
                  <p className="text-xs text-[#64748B]">Objective: {inspectedInstance.instance?.businessObjective}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await adminFetch('/api/admin/workflow', {
                        method: 'POST',
                        body: JSON.stringify({ action: 'sync_instance_jira', instanceId: inspectedInstance.instance?.id }),
                      });
                      const j = await res.json();
                      if (!res.ok) return onError(j.error || 'Jira sync failed.');
                      onNotice(`Jira sync complete: ${j.synced?.length || 0} synced, ${j.errors?.length || 0} errors.`);
                      await openInstanceInspection(inspectedInstance.instance?.id);
                    }}
                    className="rounded-lg bg-[#2563EB] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    Sync Eligible Tasks to Jira (PROF)
                  </button>
                  <button type="button" onClick={() => setInspectedInstance(null)} className="text-xs text-[#64748B] underline">
                    Close
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                {(inspectedInstance.worklists || []).map((wl: any) => (
                  <div key={wl.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-bold text-[#0F172A]">
                        {wl.stageName} › {wl.name}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(wl.classifications || []).map((c: string) => (
                          <span key={c} className="rounded-full bg-white px-2 py-0.5 text-[9.5px] font-semibold text-[#2563EB] border border-blue-200">
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {(inspectedInstance.tasks || [])
                        .filter((t: any) => t.worklistId === wl.id)
                        .map((t: any) => (
                          <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-1.5 text-xs border border-[#E2E8F0]">
                            <div>
                              <span className="font-semibold text-[#0F172A]">{t.title}</span>{' '}
                              <span className="text-[10px] text-[#64748B]">({t.assigneeType})</span>
                            </div>
                            <div className="flex items-center gap-2">
                              {t.jiraIssueKey && (
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px]">{t.jiraIssueKey}</span>
                              )}
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${TASK_STATUS_BADGE[t.status] || ''}`}>
                                {t.status}
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. ADMIN VERIFICATION QUEUE */}
      {mode === 'verification' && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
            <h3 className="text-sm font-bold text-[#0F172A]">Admin Verification &amp; Approval Queue</h3>
            <p className="text-xs text-[#64748B]">
              Inspect customer submissions and internal Jira-completed tasks (`PENDING_ADMIN_VERIFICATION`). Admin verification is required before completing.
            </p>
          </div>

          {queue.map((item) => {
            const tk = item.task;
            return (
              <div key={tk.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${TASK_STATUS_BADGE[tk.status] || ''}`}>
                        {tk.status}
                      </span>
                      <span className="font-mono text-[11px] text-[#64748B]">{item.instanceCode} · {tk.tenantId}</span>
                      {tk.jiraIssueKey && (
                        <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-bold text-[#2563EB]">
                          Jira: {tk.jiraIssueKey} ({tk.jiraStatus || 'Synced'})
                        </span>
                      )}
                    </div>
                    <h4 className="mt-1 text-sm font-bold text-[#0F172A]">{tk.title}</h4>
                    <p className="text-[11px] text-[#64748B]">
                      {item.instanceName} › {item.stageName} › {item.worklistName} · Owner: {tk.assigneeType} · Rule: {tk.approvalRule}
                    </p>
                  </div>
                </div>

                {tk.submissionPayloadJson && Object.keys(tk.submissionPayloadJson).length > 0 && (
                  <div className="space-y-1.5">
                    <pre className="overflow-x-auto rounded-lg bg-[#F8FAFC] p-2.5 text-[11px] text-[#0F172A] border border-[#E2E8F0]">
                      {JSON.stringify(
                        {
                          ...tk.submissionPayloadJson,
                          ...(Array.isArray(tk.submissionPayloadJson.evidenceAttachments)
                            ? {
                                evidenceAttachments: tk.submissionPayloadJson.evidenceAttachments.map((ev: any) => ({
                                  id: ev.id,
                                  filename: ev.filename,
                                  mimeType: ev.mimeType,
                                  sizeBytes: ev.sizeBytes,
                                  uploadedAt: ev.uploadedAt,
                                })),
                              }
                            : {}),
                        },
                        null,
                        2
                      )}
                    </pre>
                    {Array.isArray(tk.submissionPayloadJson.evidenceAttachments) &&
                      tk.submissionPayloadJson.evidenceAttachments.map((ev: any) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={async () => {
                            const res = await adminFetch(
                              `/api/admin/workflow?section=task-evidence&taskId=${encodeURIComponent(tk.id)}&attachmentId=${encodeURIComponent(ev.id)}`
                            );
                            const j = await res.json();
                            if (!res.ok || !j.evidence?.contentBase64) return;
                            const bin = atob(j.evidence.contentBase64);
                            const bytes = new Uint8Array(bin.length);
                            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
                            const blob = new Blob([bytes], { type: j.evidence.mimeType || 'application/octet-stream' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = j.evidence.filename || ev.filename || 'evidence';
                            a.click();
                            URL.revokeObjectURL(url);
                          }}
                          className="mr-2 inline-flex items-center gap-1 rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[11px] font-semibold text-[#2563EB] hover:bg-blue-50"
                        >
                          Download {ev.filename}
                        </button>
                      ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={verifyNotes[tk.id] || ''}
                    onChange={(e) => setVerifyNotes((n) => ({ ...n, [tk.id]: e.target.value }))}
                    placeholder="Verification note or rejection reason..."
                    className="flex-1 rounded-lg border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={() => void handleVerifyOrReject(tk.id, 'VERIFY')}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" /> Verify &amp; Complete
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleVerifyOrReject(tk.id, 'REJECT')}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              </div>
            );
          })}

          {queue.length === 0 && !loading && (
            <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center text-xs text-[#64748B]">
              No tasks currently awaiting Admin verification or approval.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

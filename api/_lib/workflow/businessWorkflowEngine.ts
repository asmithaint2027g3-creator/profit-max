import crypto from 'node:crypto';
import { getSupabaseAdminConfig, isSupabaseConfigured, sbInsert, sbSelect, sbUpdate } from '../supabase-admin.js';
import { createWorkflowNotification } from './workflowEngine.js';

export const WORKLIST_CLASSIFICATIONS = [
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

export type WorklistClassification = (typeof WORKLIST_CLASSIFICATIONS)[number];
export type TemplateStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type TaskAssigneeType = 'INTERNAL_TEAM' | 'CUSTOMER';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type ApprovalRule = 'NONE' | 'ADMIN_APPROVAL' | 'CUSTOMER_SIGNOFF';
export type InstanceStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'CANCELLED';
export type WorklistInstanceStatus = 'LOCKED' | 'PENDING' | 'IN_PROGRESS' | 'UNDER_REVIEW' | 'COMPLETED' | 'BLOCKED';
export type TaskInstanceStatus =
  | 'LOCKED'
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'SUBMITTED_FOR_REVIEW'
  | 'PENDING_ADMIN_VERIFICATION'
  | 'APPROVED'
  | 'REJECTED'
  | 'BLOCKED'
  | 'COMPLETED';
export type JiraSyncStatus = 'NOT_SYNCED' | 'SYNCING' | 'SYNCED' | 'FAILED';

export interface TargetKpiSpec {
  metricId: string;
  label: string;
  unit: string;
  targetValue: number | null;
}

export interface WorkflowTemplateRecord {
  id: string;
  key: string;
  name: string;
  businessObjective: string;
  description: string | null;
  version: number;
  status: TemplateStatus;
  targetKpisJson: TargetKpiSpec[];
  createdByAdminId: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowTemplateStageRecord {
  id: string;
  templateId: string;
  stageOrder: number;
  name: string;
  description: string | null;
  entryCriteria: string | null;
  exitCriteria: string | null;
  createdAt: string;
}

export interface WorkflowTemplateWorklistRecord {
  id: string;
  templateId: string;
  stageId: string;
  worklistOrder: number;
  name: string;
  description: string | null;
  classifications: WorklistClassification[];
  assignedGroup: string | null;
  assignedRole: string | null;
  priority: TaskPriority;
  slaHours: number | null;
  recurrenceCron: string | null;
  eventTriggerKey: string | null;
  createdAt: string;
}

export interface WorkflowTemplateTaskRecord {
  id: string;
  templateId: string;
  stageId: string;
  worklistId: string;
  taskKey: string;
  taskOrder: number;
  title: string;
  description: string | null;
  assigneeType: TaskAssigneeType;
  assigneeRole: string | null;
  priority: TaskPriority;
  slaHours: number | null;
  dependsOnTaskKeys: string[];
  approvalRule: ApprovalRule;
  syncToJira: boolean;
  linkedModuleRoute: string | null;
  linkedMetricIds: string[];
  createdAt: string;
}

export interface WorkflowInstanceRecord {
  id: string;
  instanceCode: string;
  tenantId: string;
  templateId: string;
  businessObjective: string;
  name: string;
  status: InstanceStatus;
  assignedByAdminId: string;
  dueDate: string | null;
  jiraProjectKey: string;
  jiraEpicKey: string | null;
  kpiTargetsJson: TargetKpiSpec[];
  startedAt: string;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowInstanceWorklistRecord {
  id: string;
  instanceId: string;
  tenantId: string;
  templateWorklistId: string | null;
  stageName: string;
  stageOrder: number;
  worklistOrder: number;
  name: string;
  description: string | null;
  classifications: WorklistClassification[];
  assignedGroup: string | null;
  assignedRole: string | null;
  status: WorklistInstanceStatus;
  slaHours: number | null;
  dueAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowInstanceTaskRecord {
  id: string;
  instanceId: string;
  worklistId: string;
  tenantId: string;
  templateTaskId: string | null;
  taskKey: string;
  taskOrder: number;
  title: string;
  description: string | null;
  assigneeType: TaskAssigneeType;
  assignedToUserId: string | null;
  assignedToName: string | null;
  priority: TaskPriority;
  status: TaskInstanceStatus;
  dependsOnTaskIds: string[];
  approvalRule: ApprovalRule;
  approvedByUserId: string | null;
  approvedAt: string | null;
  dueAt: string | null;
  slaBreached: boolean;
  linkedModuleRoute: string | null;
  linkedMetricIds: string[];
  submissionPayloadJson: Record<string, unknown>;
  syncToJira: boolean;
  jiraSyncStatus: JiraSyncStatus;
  jiraIssueId: string | null;
  jiraIssueKey: string | null;
  jiraProjectKey: string | null;
  jiraStatus: string | null;
  jiraLastSyncedAt: string | null;
  verifiedByAdminId: string | null;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface WorkflowKpiSnapshotRecord {
  id: string;
  instanceId: string;
  tenantId: string;
  metricId: string;
  baselineValue: number | null;
  targetValue: number | null;
  currentValue: number | null;
  unit: string;
  capturedAt: string;
}

// In-memory fallback store for tests and non-Supabase local dev
const memTemplates = new Map<string, WorkflowTemplateRecord>();
const memStages = new Map<string, WorkflowTemplateStageRecord>();
const memTemplateWorklists = new Map<string, WorkflowTemplateWorklistRecord>();
const memTemplateTasks = new Map<string, WorkflowTemplateTaskRecord>();
const memInstances = new Map<string, WorkflowInstanceRecord>();
const memInstanceWorklists = new Map<string, WorkflowInstanceWorklistRecord>();
const memInstanceTasks = new Map<string, WorkflowInstanceTaskRecord>();
const memKpiSnapshots = new Map<string, WorkflowKpiSnapshotRecord>();
const memKpiSnapshotOrder = new Map<string, number>();
let memKpiSnapshotSeq = 0;
let lastSnapshotMs = 0;

function nextMonotonicSnapshotIso(): string {
  const nowMs = Date.now();
  lastSnapshotMs = nowMs > lastSnapshotMs ? nowMs : lastSnapshotMs + 1;
  return new Date(lastSnapshotMs).toISOString();
}

function recordMemKpiSnapshot(snap: WorkflowKpiSnapshotRecord): void {
  memKpiSnapshots.set(snap.id, snap);
  memKpiSnapshotOrder.set(snap.id, ++memKpiSnapshotSeq);
}

export function clearBusinessWorkflowMemoryForTest(): void {
  memTemplates.clear();
  memStages.clear();
  memTemplateWorklists.clear();
  memTemplateTasks.clear();
  memInstances.clear();
  memInstanceWorklists.clear();
  memInstanceTasks.clear();
  memKpiSnapshots.clear();
  memKpiSnapshotOrder.clear();
  memKpiSnapshotSeq = 0;
  lastSnapshotMs = 0;
}

function nowIso(): string {
  return new Date().toISOString();
}

function addHoursIso(baseIso: string, hours: number | null | undefined): string | null {
  if (!hours || !Number.isFinite(hours) || hours <= 0) return null;
  const ms = new Date(baseIso).getTime();
  if (!Number.isFinite(ms)) return null;
  return new Date(ms + hours * 3600 * 1000).toISOString();
}

function validateClassifications(raw: unknown): WorklistClassification[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const validSet = new Set<string>(WORKLIST_CLASSIFICATIONS);
  const out: WorklistClassification[] = [];
  for (const item of raw) {
    const val = String(item || '').trim().toUpperCase();
    if (!validSet.has(val)) return null;
    if (!out.includes(val as WorklistClassification)) out.push(val as WorklistClassification);
  }
  return out.length > 0 ? out : null;
}

function assertAdmin(actorScope: 'ADMIN' | 'CUSTOMER'): { ok: false; status: number; error: string } | null {
  if (actorScope !== 'ADMIN') {
    return { ok: false, status: 403, error: 'Forbidden: Only Admin may create, modify, publish, or assign workflows.' };
  }
  return null;
}

function mapTemplateRow(r: any): WorkflowTemplateRecord {
  return {
    id: r.id,
    key: r.key,
    name: r.name,
    businessObjective: r.business_objective,
    description: r.description ?? null,
    version: Number(r.version || 1),
    status: r.status,
    targetKpisJson: Array.isArray(r.target_kpis_json) ? r.target_kpis_json : [],
    createdByAdminId: r.created_by_admin_id,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapStageRow(r: any): WorkflowTemplateStageRecord {
  return {
    id: r.id,
    templateId: r.template_id,
    stageOrder: Number(r.stage_order),
    name: r.name,
    description: r.description ?? null,
    entryCriteria: r.entry_criteria ?? null,
    exitCriteria: r.exit_criteria ?? null,
    createdAt: r.created_at,
  };
}

function mapTemplateWorklistRow(r: any): WorkflowTemplateWorklistRecord {
  return {
    id: r.id,
    templateId: r.template_id,
    stageId: r.stage_id,
    worklistOrder: Number(r.worklist_order),
    name: r.name,
    description: r.description ?? null,
    classifications: Array.isArray(r.classifications) ? r.classifications : ['ROLE_BASED'],
    assignedGroup: r.assigned_group ?? null,
    assignedRole: r.assigned_role ?? null,
    priority: r.priority || 'MEDIUM',
    slaHours: r.sla_hours !== null && r.sla_hours !== undefined ? Number(r.sla_hours) : null,
    recurrenceCron: r.recurrence_cron ?? null,
    eventTriggerKey: r.event_trigger_key ?? null,
    createdAt: r.created_at,
  };
}

function mapTemplateTaskRow(r: any): WorkflowTemplateTaskRecord {
  return {
    id: r.id,
    templateId: r.template_id,
    stageId: r.stage_id,
    worklistId: r.worklist_id,
    taskKey: r.task_key,
    taskOrder: Number(r.task_order),
    title: r.title,
    description: r.description ?? null,
    assigneeType: r.assignee_type,
    assigneeRole: r.assignee_role ?? null,
    priority: r.priority || 'MEDIUM',
    slaHours: r.sla_hours !== null && r.sla_hours !== undefined ? Number(r.sla_hours) : null,
    dependsOnTaskKeys: Array.isArray(r.depends_on_task_keys) ? r.depends_on_task_keys : [],
    approvalRule: r.approval_rule || 'NONE',
    syncToJira: Boolean(r.sync_to_jira),
    linkedModuleRoute: r.linked_module_route ?? null,
    linkedMetricIds: Array.isArray(r.linked_metric_ids) ? r.linked_metric_ids : [],
    createdAt: r.created_at,
  };
}

function mapInstanceRow(r: any): WorkflowInstanceRecord {
  return {
    id: r.id,
    instanceCode: r.instance_code,
    tenantId: r.tenant_id,
    templateId: r.template_id,
    businessObjective: r.business_objective,
    name: r.name,
    status: r.status,
    assignedByAdminId: r.assigned_by_admin_id,
    dueDate: r.due_date ?? null,
    jiraProjectKey: r.jira_project_key || 'PROF',
    jiraEpicKey: r.jira_epic_key ?? null,
    kpiTargetsJson: Array.isArray(r.kpi_targets_json) ? r.kpi_targets_json : [],
    startedAt: r.started_at,
    completedAt: r.completed_at ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapInstanceWorklistRow(r: any): WorkflowInstanceWorklistRecord {
  return {
    id: r.id,
    instanceId: r.instance_id,
    tenantId: r.tenant_id,
    templateWorklistId: r.template_worklist_id ?? null,
    stageName: r.stage_name,
    stageOrder: Number(r.stage_order),
    worklistOrder: Number(r.worklist_order),
    name: r.name,
    description: r.description ?? null,
    classifications: Array.isArray(r.classifications) ? r.classifications : ['ROLE_BASED'],
    assignedGroup: r.assigned_group ?? null,
    assignedRole: r.assigned_role ?? null,
    status: r.status,
    slaHours: r.sla_hours !== null && r.sla_hours !== undefined ? Number(r.sla_hours) : null,
    dueAt: r.due_at ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapInstanceTaskRow(r: any): WorkflowInstanceTaskRecord {
  return {
    id: r.id,
    instanceId: r.instance_id,
    worklistId: r.worklist_id,
    tenantId: r.tenant_id,
    templateTaskId: r.template_task_id ?? null,
    taskKey: r.task_key,
    taskOrder: Number(r.task_order),
    title: r.title,
    description: r.description ?? null,
    assigneeType: r.assignee_type,
    assignedToUserId: r.assigned_to_user_id ?? null,
    assignedToName: r.assigned_to_name ?? null,
    priority: r.priority || 'MEDIUM',
    status: r.status,
    dependsOnTaskIds: Array.isArray(r.depends_on_task_ids) ? r.depends_on_task_ids : [],
    approvalRule: r.approval_rule || 'NONE',
    approvedByUserId: r.approved_by_user_id ?? null,
    approvedAt: r.approved_at ?? null,
    dueAt: r.due_at ?? null,
    slaBreached: Boolean(r.sla_breached),
    linkedModuleRoute: r.linked_module_route ?? null,
    linkedMetricIds: Array.isArray(r.linked_metric_ids) ? r.linked_metric_ids : [],
    submissionPayloadJson: r.submission_payload_json && typeof r.submission_payload_json === 'object' ? r.submission_payload_json : {},
    syncToJira: Boolean(r.sync_to_jira),
    jiraSyncStatus: r.jira_sync_status || 'NOT_SYNCED',
    jiraIssueId: r.jira_issue_id ?? null,
    jiraIssueKey: r.jira_issue_key ?? null,
    jiraProjectKey: r.jira_project_key ?? null,
    jiraStatus: r.jira_status ?? null,
    jiraLastSyncedAt: r.jira_last_synced_at ?? null,
    verifiedByAdminId: r.verified_by_admin_id ?? null,
    verifiedAt: r.verified_at ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    completedAt: r.completed_at ?? null,
  };
}

function mapKpiSnapshotRow(r: any): WorkflowKpiSnapshotRecord {
  return {
    id: r.id,
    instanceId: r.instance_id,
    tenantId: r.tenant_id,
    metricId: r.metric_id,
    baselineValue: r.baseline_value !== null && r.baseline_value !== undefined ? Number(r.baseline_value) : null,
    targetValue: r.target_value !== null && r.target_value !== undefined ? Number(r.target_value) : null,
    currentValue: r.current_value !== null && r.current_value !== undefined ? Number(r.current_value) : null,
    unit: r.unit || 'count',
    capturedAt: r.captured_at,
  };
}

export interface CreateTemplateInput {
  actorScope: 'ADMIN' | 'CUSTOMER';
  adminUserId: string;
  key: string;
  name: string;
  businessObjective: string;
  description?: string | null;
  targetKpis?: TargetKpiSpec[];
  stages: Array<{
    stageOrder: number;
    name: string;
    description?: string | null;
    entryCriteria?: string | null;
    exitCriteria?: string | null;
    worklists: Array<{
      worklistOrder: number;
      name: string;
      description?: string | null;
      classifications: WorklistClassification[];
      assignedGroup?: string | null;
      assignedRole?: string | null;
      priority?: TaskPriority;
      slaHours?: number | null;
      recurrenceCron?: string | null;
      eventTriggerKey?: string | null;
      tasks: Array<{
        taskKey: string;
        taskOrder: number;
        title: string;
        description?: string | null;
        assigneeType: TaskAssigneeType;
        assigneeRole?: string | null;
        priority?: TaskPriority;
        slaHours?: number | null;
        dependsOnTaskKeys?: string[];
        approvalRule?: ApprovalRule;
        syncToJira?: boolean;
        linkedModuleRoute?: string | null;
        linkedMetricIds?: string[];
      }>;
    }>;
  }>;
}

export async function createWorkflowTemplate(
  input: CreateTemplateInput
): Promise<{ ok: true; template: WorkflowTemplateRecord } | { ok: false; status: number; error: string }> {
  const guard = assertAdmin(input.actorScope);
  if (guard) return guard;

  const key = String(input.key || '').trim();
  const name = String(input.name || '').trim();
  const businessObjective = String(input.businessObjective || '').trim();
  if (!key || !name || !businessObjective) {
    return { ok: false, status: 400, error: 'key, name, and businessObjective are required.' };
  }
  if (!Array.isArray(input.stages) || input.stages.length === 0) {
    return { ok: false, status: 400, error: 'At least one stage is required.' };
  }

  for (const st of input.stages) {
    for (const wl of st.worklists || []) {
      const cls = validateClassifications(wl.classifications);
      if (!cls) {
        return { ok: false, status: 400, error: `Invalid or empty worklist classifications on "${wl.name}".` };
      }
    }
  }

  const ts = nowIso();
  const templateId = crypto.randomUUID();

  if (isSupabaseConfigured()) {
    const existing = await sbSelect('workflow_templates', `key=eq.${encodeURIComponent(key)}&limit=1`);
    if (existing.ok && Array.isArray(existing.data) && existing.data.length > 0) {
      return { ok: false, status: 409, error: `Template key "${key}" already exists.` };
    }
    const insT = await sbInsert('workflow_templates', {
      id: templateId,
      key,
      name,
      business_objective: businessObjective,
      description: input.description || null,
      version: 1,
      status: 'DRAFT',
      target_kpis_json: input.targetKpis || [],
      created_by_admin_id: input.adminUserId,
      created_at: ts,
      updated_at: ts,
    });
    if (!insT.ok) return { ok: false, status: 500, error: insT.error || 'Failed to insert workflow template.' };

    for (const st of input.stages) {
      const stageId = crypto.randomUUID();
      await sbInsert('workflow_template_stages', {
        id: stageId,
        template_id: templateId,
        stage_order: st.stageOrder,
        name: st.name,
        description: st.description || null,
        entry_criteria: st.entryCriteria || null,
        exit_criteria: st.exitCriteria || null,
        created_at: ts,
      });
      for (const wl of st.worklists || []) {
        const worklistId = crypto.randomUUID();
        const cls = validateClassifications(wl.classifications)!;
        await sbInsert('workflow_template_worklists', {
          id: worklistId,
          template_id: templateId,
          stage_id: stageId,
          worklist_order: wl.worklistOrder,
          name: wl.name,
          description: wl.description || null,
          classifications: cls,
          assigned_group: wl.assignedGroup || null,
          assigned_role: wl.assignedRole || null,
          priority: wl.priority || 'MEDIUM',
          sla_hours: wl.slaHours ?? null,
          recurrence_cron: wl.recurrenceCron || null,
          event_trigger_key: wl.eventTriggerKey || null,
          created_at: ts,
        });
        for (const tk of wl.tasks || []) {
          await sbInsert('workflow_template_tasks', {
            id: crypto.randomUUID(),
            template_id: templateId,
            stage_id: stageId,
            worklist_id: worklistId,
            task_key: tk.taskKey,
            task_order: tk.taskOrder,
            title: tk.title,
            description: tk.description || null,
            assignee_type: tk.assigneeType,
            assignee_role: tk.assigneeRole || null,
            priority: tk.priority || 'MEDIUM',
            sla_hours: tk.slaHours ?? null,
            depends_on_task_keys: tk.dependsOnTaskKeys || [],
            approval_rule: tk.approvalRule || 'NONE',
            sync_to_jira: tk.assigneeType === 'INTERNAL_TEAM' ? Boolean(tk.syncToJira) : false,
            linked_module_route: tk.linkedModuleRoute || null,
            linked_metric_ids: tk.linkedMetricIds || [],
            created_at: ts,
          });
        }
      }
    }
    return { ok: true, template: mapTemplateRow(insT.data?.[0] || { id: templateId, key, name, business_objective: businessObjective, version: 1, status: 'DRAFT', target_kpis_json: input.targetKpis || [], created_by_admin_id: input.adminUserId, created_at: ts, updated_at: ts }) };
  }

  for (const t of memTemplates.values()) {
    if (t.key === key) return { ok: false, status: 409, error: `Template key "${key}" already exists.` };
  }

  const template: WorkflowTemplateRecord = {
    id: templateId,
    key,
    name,
    businessObjective,
    description: input.description || null,
    version: 1,
    status: 'DRAFT',
    targetKpisJson: input.targetKpis || [],
    createdByAdminId: input.adminUserId,
    createdAt: ts,
    updatedAt: ts,
  };
  memTemplates.set(templateId, template);

  for (const st of input.stages) {
    const stageId = crypto.randomUUID();
    memStages.set(stageId, {
      id: stageId,
      templateId,
      stageOrder: st.stageOrder,
      name: st.name,
      description: st.description || null,
      entryCriteria: st.entryCriteria || null,
      exitCriteria: st.exitCriteria || null,
      createdAt: ts,
    });
    for (const wl of st.worklists || []) {
      const worklistId = crypto.randomUUID();
      const cls = validateClassifications(wl.classifications)!;
      memTemplateWorklists.set(worklistId, {
        id: worklistId,
        templateId,
        stageId,
        worklistOrder: wl.worklistOrder,
        name: wl.name,
        description: wl.description || null,
        classifications: cls,
        assignedGroup: wl.assignedGroup || null,
        assignedRole: wl.assignedRole || null,
        priority: wl.priority || 'MEDIUM',
        slaHours: wl.slaHours ?? null,
        recurrenceCron: wl.recurrenceCron || null,
        eventTriggerKey: wl.eventTriggerKey || null,
        createdAt: ts,
      });
      for (const tk of wl.tasks || []) {
        const taskId = crypto.randomUUID();
        memTemplateTasks.set(taskId, {
          id: taskId,
          templateId,
          stageId,
          worklistId,
          taskKey: tk.taskKey,
          taskOrder: tk.taskOrder,
          title: tk.title,
          description: tk.description || null,
          assigneeType: tk.assigneeType,
          assigneeRole: tk.assigneeRole || null,
          priority: tk.priority || 'MEDIUM',
          slaHours: tk.slaHours ?? null,
          dependsOnTaskKeys: tk.dependsOnTaskKeys || [],
          approvalRule: tk.approvalRule || 'NONE',
          syncToJira: tk.assigneeType === 'INTERNAL_TEAM' ? Boolean(tk.syncToJira) : false,
          linkedModuleRoute: tk.linkedModuleRoute || null,
          linkedMetricIds: tk.linkedMetricIds || [],
          createdAt: ts,
        });
      }
    }
  }
  return { ok: true, template };
}

export async function listWorkflowTemplates(params?: { status?: TemplateStatus }): Promise<WorkflowTemplateRecord[]> {
  if (isSupabaseConfigured()) {
    const q = params?.status
      ? `status=eq.${encodeURIComponent(params.status)}&order=updated_at.desc`
      : 'order=updated_at.desc';
    const res = await sbSelect('workflow_templates', q);
    if (res.ok && Array.isArray(res.data)) return res.data.map(mapTemplateRow);
    return [];
  }
  let rows = Array.from(memTemplates.values());
  if (params?.status) rows = rows.filter((t) => t.status === params.status);
  return rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getWorkflowTemplateDetail(templateId: string): Promise<{
  template: WorkflowTemplateRecord;
  stages: WorkflowTemplateStageRecord[];
  worklists: WorkflowTemplateWorklistRecord[];
  tasks: WorkflowTemplateTaskRecord[];
} | null> {
  if (isSupabaseConfigured()) {
    const tRes = await sbSelect('workflow_templates', `id=eq.${encodeURIComponent(templateId)}&limit=1`);
    if (!tRes.ok || !Array.isArray(tRes.data) || tRes.data.length === 0) return null;
    const [sRes, wRes, tkRes] = await Promise.all([
      sbSelect('workflow_template_stages', `template_id=eq.${encodeURIComponent(templateId)}&order=stage_order.asc`),
      sbSelect('workflow_template_worklists', `template_id=eq.${encodeURIComponent(templateId)}&order=worklist_order.asc`),
      sbSelect('workflow_template_tasks', `template_id=eq.${encodeURIComponent(templateId)}&order=task_order.asc`),
    ]);
    return {
      template: mapTemplateRow(tRes.data[0]),
      stages: Array.isArray(sRes.data) ? sRes.data.map(mapStageRow) : [],
      worklists: Array.isArray(wRes.data) ? wRes.data.map(mapTemplateWorklistRow) : [],
      tasks: Array.isArray(tkRes.data) ? tkRes.data.map(mapTemplateTaskRow) : [],
    };
  }
  const template = memTemplates.get(templateId);
  if (!template) return null;
  return {
    template,
    stages: Array.from(memStages.values()).filter((s) => s.templateId === templateId).sort((a, b) => a.stageOrder - b.stageOrder),
    worklists: Array.from(memTemplateWorklists.values()).filter((w) => w.templateId === templateId).sort((a, b) => a.worklistOrder - b.worklistOrder),
    tasks: Array.from(memTemplateTasks.values()).filter((tk) => tk.templateId === templateId).sort((a, b) => a.taskOrder - b.taskOrder),
  };
}

export async function updateWorkflowTemplate(params: {
  actorScope: 'ADMIN' | 'CUSTOMER';
  templateId: string;
  name?: string;
  businessObjective?: string;
  description?: string | null;
  targetKpis?: TargetKpiSpec[];
  stages?: CreateTemplateInput['stages'];
}): Promise<{ ok: true; template: WorkflowTemplateRecord } | { ok: false; status: number; error: string }> {
  const guard = assertAdmin(params.actorScope);
  if (guard) return guard;

  const detail = await getWorkflowTemplateDetail(params.templateId);
  if (!detail) return { ok: false, status: 404, error: 'Workflow template not found.' };
  if (detail.template.status !== 'DRAFT') {
    return { ok: false, status: 409, error: 'Only DRAFT templates can be edited in place. Create a new version instead.' };
  }

  if (params.stages) {
    if (!Array.isArray(params.stages) || params.stages.length === 0) {
      return { ok: false, status: 400, error: 'At least one stage is required.' };
    }
    for (const st of params.stages) {
      for (const wl of st.worklists || []) {
        const cls = validateClassifications(wl.classifications);
        if (!cls) {
          return { ok: false, status: 400, error: `Invalid or empty worklist classifications on "${wl.name}".` };
        }
      }
    }
  }

  const ts = nowIso();
  const nextName = params.name?.trim() || detail.template.name;
  const nextObj = params.businessObjective?.trim() || detail.template.businessObjective;
  const nextDesc = params.description !== undefined ? params.description : detail.template.description;
  const nextKpis = params.targetKpis !== undefined ? params.targetKpis : detail.template.targetKpisJson;

  if (isSupabaseConfigured()) {
    const upd = await sbUpdate('workflow_templates', `id=eq.${encodeURIComponent(params.templateId)}`, {
      name: nextName,
      business_objective: nextObj,
      description: nextDesc,
      target_kpis_json: nextKpis,
      updated_at: ts,
    });
    if (!upd.ok) return { ok: false, status: 500, error: upd.error || 'Failed to update template.' };

    if (params.stages) {
      const cfg = getSupabaseAdminConfig();
      if (cfg) {
        await fetch(`${cfg.url}/rest/v1/workflow_template_stages?template_id=eq.${encodeURIComponent(params.templateId)}`, {
          method: 'DELETE',
          headers: {
            apikey: cfg.serviceKey,
            Authorization: `Bearer ${cfg.serviceKey}`,
          },
        });
      }
      for (const st of params.stages) {
        const stageId = crypto.randomUUID();
        await sbInsert('workflow_template_stages', {
          id: stageId,
          template_id: params.templateId,
          stage_order: st.stageOrder,
          name: st.name,
          description: st.description || null,
          entry_criteria: st.entryCriteria || null,
          exit_criteria: st.exitCriteria || null,
          created_at: ts,
        });
        for (const wl of st.worklists || []) {
          const worklistId = crypto.randomUUID();
          const cls = validateClassifications(wl.classifications)!;
          await sbInsert('workflow_template_worklists', {
            id: worklistId,
            template_id: params.templateId,
            stage_id: stageId,
            worklist_order: wl.worklistOrder,
            name: wl.name,
            description: wl.description || null,
            classifications: cls,
            assigned_group: wl.assignedGroup || null,
            assigned_role: wl.assignedRole || null,
            priority: wl.priority || 'MEDIUM',
            sla_hours: wl.slaHours ?? null,
            recurrence_cron: wl.recurrenceCron || null,
            event_trigger_key: wl.eventTriggerKey || null,
            created_at: ts,
          });
          for (const tk of wl.tasks || []) {
            await sbInsert('workflow_template_tasks', {
              id: crypto.randomUUID(),
              template_id: params.templateId,
              stage_id: stageId,
              worklist_id: worklistId,
              task_key: tk.taskKey,
              task_order: tk.taskOrder,
              title: tk.title,
              description: tk.description || null,
              assignee_type: tk.assigneeType,
              assignee_role: tk.assigneeRole || null,
              priority: tk.priority || 'MEDIUM',
              sla_hours: tk.slaHours ?? null,
              depends_on_task_keys: tk.dependsOnTaskKeys || [],
              approval_rule: tk.approvalRule || 'NONE',
              sync_to_jira: tk.assigneeType === 'INTERNAL_TEAM' ? Boolean(tk.syncToJira) : false,
              linked_module_route: tk.linkedModuleRoute || null,
              linked_metric_ids: tk.linkedMetricIds || [],
              created_at: ts,
            });
          }
        }
      }
    }
    return { ok: true, template: mapTemplateRow(upd.data?.[0] || { ...detail.template, name: nextName, business_objective: nextObj, description: nextDesc, target_kpis_json: nextKpis, updated_at: ts }) };
  }

  const updated: WorkflowTemplateRecord = {
    ...detail.template,
    name: nextName,
    businessObjective: nextObj,
    description: nextDesc,
    targetKpisJson: nextKpis,
    updatedAt: ts,
  };
  memTemplates.set(params.templateId, updated);

  if (params.stages) {
    for (const [k, s] of memStages.entries()) if (s.templateId === params.templateId) memStages.delete(k);
    for (const [k, w] of memTemplateWorklists.entries()) if (w.templateId === params.templateId) memTemplateWorklists.delete(k);
    for (const [k, t] of memTemplateTasks.entries()) if (t.templateId === params.templateId) memTemplateTasks.delete(k);

    for (const st of params.stages) {
      const stageId = crypto.randomUUID();
      memStages.set(stageId, {
        id: stageId,
        templateId: params.templateId,
        stageOrder: st.stageOrder,
        name: st.name,
        description: st.description || null,
        entryCriteria: st.entryCriteria || null,
        exitCriteria: st.exitCriteria || null,
        createdAt: ts,
      });
      for (const wl of st.worklists || []) {
        const worklistId = crypto.randomUUID();
        const cls = validateClassifications(wl.classifications)!;
        memTemplateWorklists.set(worklistId, {
          id: worklistId,
          templateId: params.templateId,
          stageId,
          worklistOrder: wl.worklistOrder,
          name: wl.name,
          description: wl.description || null,
          classifications: cls,
          assignedGroup: wl.assignedGroup || null,
          assignedRole: wl.assignedRole || null,
          priority: wl.priority || 'MEDIUM',
          slaHours: wl.slaHours ?? null,
          recurrenceCron: wl.recurrenceCron || null,
          eventTriggerKey: wl.eventTriggerKey || null,
          createdAt: ts,
        });
        for (const tk of wl.tasks || []) {
          const taskId = crypto.randomUUID();
          memTemplateTasks.set(taskId, {
            id: taskId,
            templateId: params.templateId,
            stageId,
            worklistId,
            taskKey: tk.taskKey,
            taskOrder: tk.taskOrder,
            title: tk.title,
            description: tk.description || null,
            assigneeType: tk.assigneeType,
            assigneeRole: tk.assigneeRole || null,
            priority: tk.priority || 'MEDIUM',
            slaHours: tk.slaHours ?? null,
            dependsOnTaskKeys: tk.dependsOnTaskKeys || [],
            approvalRule: tk.approvalRule || 'NONE',
            syncToJira: tk.assigneeType === 'INTERNAL_TEAM' ? Boolean(tk.syncToJira) : false,
            linkedModuleRoute: tk.linkedModuleRoute || null,
            linkedMetricIds: tk.linkedMetricIds || [],
            createdAt: ts,
          });
        }
      }
    }
  }
  return { ok: true, template: updated };
}

export async function publishWorkflowTemplate(params: {
  actorScope: 'ADMIN' | 'CUSTOMER';
  templateId: string;
}): Promise<{ ok: true; template: WorkflowTemplateRecord } | { ok: false; status: number; error: string }> {
  const guard = assertAdmin(params.actorScope);
  if (guard) return guard;

  const detail = await getWorkflowTemplateDetail(params.templateId);
  if (!detail) return { ok: false, status: 404, error: 'Workflow template not found.' };
  if (detail.stages.length === 0 || detail.worklists.length === 0 || detail.tasks.length === 0) {
    return { ok: false, status: 400, error: 'Template must have at least 1 stage, 1 worklist, and 1 task before publishing.' };
  }

  const ts = nowIso();
  if (isSupabaseConfigured()) {
    const upd = await sbUpdate('workflow_templates', `id=eq.${encodeURIComponent(params.templateId)}`, {
      status: 'PUBLISHED',
      updated_at: ts,
    });
    if (!upd.ok) return { ok: false, status: 500, error: upd.error || 'Failed to publish template.' };
    return { ok: true, template: mapTemplateRow(upd.data?.[0] || { ...detail.template, status: 'PUBLISHED', updated_at: ts }) };
  }

  const updated: WorkflowTemplateRecord = { ...detail.template, status: 'PUBLISHED', updatedAt: ts };
  memTemplates.set(params.templateId, updated);
  return { ok: true, template: updated };
}

export async function archiveWorkflowTemplate(params: {
  actorScope: 'ADMIN' | 'CUSTOMER';
  templateId: string;
}): Promise<{ ok: true; template: WorkflowTemplateRecord } | { ok: false; status: number; error: string }> {
  const guard = assertAdmin(params.actorScope);
  if (guard) return guard;

  const detail = await getWorkflowTemplateDetail(params.templateId);
  if (!detail) return { ok: false, status: 404, error: 'Workflow template not found.' };

  const ts = nowIso();
  if (isSupabaseConfigured()) {
    const upd = await sbUpdate('workflow_templates', `id=eq.${encodeURIComponent(params.templateId)}`, {
      status: 'ARCHIVED',
      updated_at: ts,
    });
    if (!upd.ok) return { ok: false, status: 500, error: upd.error || 'Failed to archive template.' };
    return { ok: true, template: mapTemplateRow(upd.data?.[0] || { ...detail.template, status: 'ARCHIVED', updated_at: ts }) };
  }

  const updated: WorkflowTemplateRecord = { ...detail.template, status: 'ARCHIVED', updatedAt: ts };
  memTemplates.set(params.templateId, updated);
  return { ok: true, template: updated };
}

export async function createNewTemplateVersion(params: {
  actorScope: 'ADMIN' | 'CUSTOMER';
  adminUserId: string;
  templateId: string;
}): Promise<{ ok: true; template: WorkflowTemplateRecord } | { ok: false; status: number; error: string }> {
  const guard = assertAdmin(params.actorScope);
  if (guard) return guard;

  const detail = await getWorkflowTemplateDetail(params.templateId);
  if (!detail) return { ok: false, status: 404, error: 'Source workflow template not found.' };

  const nextVersion = detail.template.version + 1;
  const baseKey = detail.template.key.replace(/_v\d+$/, '');
  const newKey = `${baseKey}_v${nextVersion}`;

  const created = await createWorkflowTemplate({
    actorScope: 'ADMIN',
    adminUserId: params.adminUserId,
    key: newKey,
    name: detail.template.name,
    businessObjective: detail.template.businessObjective,
    description: detail.template.description,
    targetKpis: detail.template.targetKpisJson,
    stages: detail.stages.map((st) => ({
      stageOrder: st.stageOrder,
      name: st.name,
      description: st.description,
      entryCriteria: st.entryCriteria,
      exitCriteria: st.exitCriteria,
      worklists: detail.worklists
        .filter((w) => w.stageId === st.id)
        .map((w) => ({
          worklistOrder: w.worklistOrder,
          name: w.name,
          description: w.description,
          classifications: w.classifications,
          assignedGroup: w.assignedGroup,
          assignedRole: w.assignedRole,
          priority: w.priority,
          slaHours: w.slaHours,
          recurrenceCron: w.recurrenceCron,
          eventTriggerKey: w.eventTriggerKey,
          tasks: detail.tasks
            .filter((tk) => tk.worklistId === w.id)
            .map((tk) => ({
              taskKey: tk.taskKey,
              taskOrder: tk.taskOrder,
              title: tk.title,
              description: tk.description,
              assigneeType: tk.assigneeType,
              assigneeRole: tk.assigneeRole,
              priority: tk.priority,
              slaHours: tk.slaHours,
              dependsOnTaskKeys: tk.dependsOnTaskKeys,
              approvalRule: tk.approvalRule,
              syncToJira: tk.syncToJira,
              linkedModuleRoute: tk.linkedModuleRoute,
              linkedMetricIds: tk.linkedMetricIds,
            })),
        })),
    })),
  });
  if (!created.ok) return created;

  // Set incremented version number
  if (isSupabaseConfigured()) {
    await sbUpdate('workflow_templates', `id=eq.${encodeURIComponent(created.template.id)}`, { version: nextVersion });
  } else {
    created.template.version = nextVersion;
    memTemplates.set(created.template.id, created.template);
  }
  return created;
}

export async function assignWorkflowTemplateToTenant(params: {
  actorScope: 'ADMIN' | 'CUSTOMER';
  adminUserId: string;
  templateId: string;
  tenantId: string;
  startDate?: string | null;
  dueDate?: string | null;
  kpiTargets?: TargetKpiSpec[];
}): Promise<
  | {
      ok: true;
      instance: WorkflowInstanceRecord;
      worklists: WorkflowInstanceWorklistRecord[];
      tasks: WorkflowInstanceTaskRecord[];
    }
  | { ok: false; status: number; error: string }
> {
  const guard = assertAdmin(params.actorScope);
  if (guard) return guard;

  const tenantId = String(params.tenantId || '').trim();
  if (!tenantId) return { ok: false, status: 400, error: 'tenantId is required.' };

  const detail = await getWorkflowTemplateDetail(params.templateId);
  if (!detail) return { ok: false, status: 404, error: 'Workflow template not found.' };
  if (detail.template.status !== 'PUBLISHED') {
    return { ok: false, status: 409, error: 'Only PUBLISHED workflow templates can be assigned to customer tenants.' };
  }

  const ts = nowIso();
  const startedAt = params.startDate ? new Date(params.startDate).toISOString() : ts;
  const instanceId = crypto.randomUUID();
  const instanceCode = `WF-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

  const instance: WorkflowInstanceRecord = {
    id: instanceId,
    instanceCode,
    tenantId,
    templateId: detail.template.id,
    businessObjective: detail.template.businessObjective,
    name: detail.template.name,
    status: 'ACTIVE',
    assignedByAdminId: params.adminUserId,
    dueDate: params.dueDate || null,
    jiraProjectKey: 'PROF',
    jiraEpicKey: null,
    kpiTargetsJson: Array.isArray(params.kpiTargets) && params.kpiTargets.length > 0 ? params.kpiTargets : detail.template.targetKpisJson,
    startedAt,
    completedAt: null,
    createdAt: ts,
    updatedAt: ts,
  };

  // Pre-allocate task UUIDs by taskKey so dependsOnTaskKeys resolve deterministically
  const keyToTaskId = new Map<string, string>();
  for (const tk of detail.tasks) {
    keyToTaskId.set(tk.taskKey, crypto.randomUUID());
  }

  const stageById = new Map(detail.stages.map((s) => [s.id, s]));
  const clonedWorklists: WorkflowInstanceWorklistRecord[] = [];
  const clonedTasks: WorkflowInstanceTaskRecord[] = [];

  for (const wl of detail.worklists) {
    const st = stageById.get(wl.stageId);
    const wlId = crypto.randomUUID();
    const wlDue = addHoursIso(ts, wl.slaHours);
    const wlTasks = detail.tasks.filter((tk) => tk.worklistId === wl.id);
    const allLocked = wlTasks.length > 0 && wlTasks.every((tk) => tk.dependsOnTaskKeys.length > 0);

    clonedWorklists.push({
      id: wlId,
      instanceId,
      tenantId,
      templateWorklistId: wl.id,
      stageName: st?.name || 'Stage',
      stageOrder: st?.stageOrder || 1,
      worklistOrder: wl.worklistOrder,
      name: wl.name,
      description: wl.description,
      classifications: wl.classifications,
      assignedGroup: wl.assignedGroup,
      assignedRole: wl.assignedRole,
      status: allLocked ? 'LOCKED' : 'PENDING',
      slaHours: wl.slaHours,
      dueAt: wlDue,
      createdAt: ts,
      updatedAt: ts,
    });

    for (const tk of wlTasks) {
      const taskId = keyToTaskId.get(tk.taskKey)!;
      const depIds = tk.dependsOnTaskKeys
        .map((k) => keyToTaskId.get(k))
        .filter((v): v is string => Boolean(v));
      const tkDue = addHoursIso(ts, tk.slaHours ?? wl.slaHours);
      clonedTasks.push({
        id: taskId,
        instanceId,
        worklistId: wlId,
        tenantId,
        templateTaskId: tk.id,
        taskKey: tk.taskKey,
        taskOrder: tk.taskOrder,
        title: tk.title,
        description: tk.description,
        assigneeType: tk.assigneeType,
        assignedToUserId: null,
        assignedToName: null,
        priority: tk.priority,
        status: depIds.length > 0 ? 'LOCKED' : 'PENDING',
        dependsOnTaskIds: depIds,
        approvalRule: tk.approvalRule,
        approvedByUserId: null,
        approvedAt: null,
        dueAt: tkDue,
        slaBreached: false,
        linkedModuleRoute: tk.linkedModuleRoute,
        linkedMetricIds: tk.linkedMetricIds,
        submissionPayloadJson: {},
        syncToJira: tk.syncToJira,
        jiraSyncStatus: 'NOT_SYNCED',
        jiraIssueId: null,
        jiraIssueKey: null,
        jiraProjectKey: null,
        jiraStatus: null,
        jiraLastSyncedAt: null,
        verifiedByAdminId: null,
        verifiedAt: null,
        createdAt: ts,
        updatedAt: ts,
        completedAt: null,
      });
    }
  }

  if (isSupabaseConfigured()) {
    const insI = await sbInsert('workflow_instances', {
      id: instance.id,
      instance_code: instance.instanceCode,
      tenant_id: instance.tenantId,
      template_id: instance.templateId,
      business_objective: instance.businessObjective,
      name: instance.name,
      status: instance.status,
      assigned_by_admin_id: instance.assignedByAdminId,
      due_date: instance.dueDate,
      jira_project_key: instance.jiraProjectKey,
      kpi_targets_json: instance.kpiTargetsJson,
      started_at: instance.startedAt,
      created_at: ts,
      updated_at: ts,
    });
    if (!insI.ok) return { ok: false, status: 500, error: insI.error || 'Failed to create workflow instance.' };

    for (const wl of clonedWorklists) {
      await sbInsert('workflow_instance_worklists', {
        id: wl.id,
        instance_id: wl.instanceId,
        tenant_id: wl.tenantId,
        template_worklist_id: wl.templateWorklistId,
        stage_name: wl.stageName,
        stage_order: wl.stageOrder,
        worklist_order: wl.worklistOrder,
        name: wl.name,
        description: wl.description,
        classifications: wl.classifications,
        assigned_group: wl.assignedGroup,
        assigned_role: wl.assignedRole,
        status: wl.status,
        sla_hours: wl.slaHours,
        due_at: wl.dueAt,
        created_at: ts,
        updated_at: ts,
      });
    }
    for (const tk of clonedTasks) {
      await sbInsert('workflow_instance_tasks', {
        id: tk.id,
        instance_id: tk.instanceId,
        worklist_id: tk.worklistId,
        tenant_id: tk.tenantId,
        template_task_id: tk.templateTaskId,
        task_key: tk.taskKey,
        task_order: tk.taskOrder,
        title: tk.title,
        description: tk.description,
        assignee_type: tk.assigneeType,
        priority: tk.priority,
        status: tk.status,
        depends_on_task_ids: tk.dependsOnTaskIds,
        approval_rule: tk.approvalRule,
        due_at: tk.dueAt,
        sla_breached: tk.slaBreached,
        linked_module_route: tk.linkedModuleRoute,
        linked_metric_ids: tk.linkedMetricIds,
        submission_payload_json: tk.submissionPayloadJson,
        sync_to_jira: tk.syncToJira,
        jira_sync_status: tk.jiraSyncStatus,
        created_at: ts,
        updated_at: ts,
      });
    }
    const snapTs = nextMonotonicSnapshotIso();
    for (const kpi of instance.kpiTargetsJson) {
      await sbInsert('workflow_kpi_snapshots', {
        id: crypto.randomUUID(),
        instance_id: instance.id,
        tenant_id: tenantId,
        metric_id: kpi.metricId,
        baseline_value: null,
        target_value: kpi.targetValue,
        current_value: null,
        unit: kpi.unit,
        captured_at: snapTs,
      });
    }
  } else {
    memInstances.set(instance.id, instance);
    for (const wl of clonedWorklists) memInstanceWorklists.set(wl.id, wl);
    for (const tk of clonedTasks) memInstanceTasks.set(tk.id, tk);
    const snapTs = nextMonotonicSnapshotIso();
    for (const kpi of instance.kpiTargetsJson) {
      const snapId = crypto.randomUUID();
      recordMemKpiSnapshot({
        id: snapId,
        instanceId: instance.id,
        tenantId,
        metricId: kpi.metricId,
        baselineValue: null,
        targetValue: kpi.targetValue,
        currentValue: null,
        unit: kpi.unit,
        capturedAt: snapTs,
      });
    }
  }

  await createWorkflowNotification({
    recipientScope: 'CUSTOMER',
    tenantId,
    workRequestId: null,
    eventKey: 'WORKFLOW_ASSIGNED',
    dedupeKey: `wf_assigned:${instance.id}:${tenantId}`,
    title: `New Workflow Assigned: ${instance.name}`,
    message: `Business Objective: ${instance.businessObjective}. ${clonedWorklists.length} worklists and ${clonedTasks.length} tasks ready.`,
  });

  return { ok: true, instance, worklists: clonedWorklists, tasks: clonedTasks };
}

export function evaluateWorklistClassifications(
  worklist: WorkflowInstanceWorklistRecord,
  tasks: WorkflowInstanceTaskRecord[],
  now = new Date()
): {
  classifications: WorklistClassification[];
  isDependencyLocked: boolean;
  requiresApproval: boolean;
  hasException: boolean;
  isSlaBreached: boolean;
  isTimeWindowActive: boolean;
  isRecurring: boolean;
  isEventTriggered: boolean;
  routingLabel: string;
  priorityRank: number;
} {
  const cls = worklist.classifications || [];
  const isDependencyLocked =
    cls.includes('DEPENDENCY_BASED') && tasks.length > 0 && tasks.every((t) => t.status === 'LOCKED');
  const requiresApproval =
    cls.includes('APPROVAL_BASED') || tasks.some((t) => t.approvalRule !== 'NONE');
  const hasException =
    cls.includes('EXCEPTION_BASED') &&
    tasks.some((t) => t.status === 'BLOCKED' || t.status === 'REJECTED' || t.slaBreached);
  const nowMs = now.getTime();
  const isSlaBreached =
    cls.includes('SLA_BASED') &&
    ((worklist.dueAt !== null && new Date(worklist.dueAt).getTime() < nowMs && worklist.status !== 'COMPLETED') ||
      tasks.some((t) => t.slaBreached));
  const isTimeWindowActive = cls.includes('TIME_BASED') && worklist.dueAt !== null;
  const isRecurring = cls.includes('RECURRING');
  const isEventTriggered = cls.includes('EVENT_TRIGGERED');

  const routingParts: string[] = [];
  if (cls.includes('GROUP_BASED') && worklist.assignedGroup) routingParts.push(`Group: ${worklist.assignedGroup}`);
  if (cls.includes('ROLE_BASED') && worklist.assignedRole) routingParts.push(`Role: ${worklist.assignedRole}`);

  const priorityWeights: Record<TaskPriority, number> = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
  const maxPriority = tasks.reduce((acc, t) => Math.max(acc, priorityWeights[t.priority] || 2), 2);

  return {
    classifications: cls,
    isDependencyLocked,
    requiresApproval,
    hasException,
    isSlaBreached,
    isTimeWindowActive,
    isRecurring,
    isEventTriggered,
    routingLabel: routingParts.join(' · ') || 'General',
    priorityRank: cls.includes('PRIORITY_BASED') ? maxPriority : 2,
  };
}

async function getInstanceTasks(instanceId: string): Promise<WorkflowInstanceTaskRecord[]> {
  if (isSupabaseConfigured()) {
    const res = await sbSelect('workflow_instance_tasks', `instance_id=eq.${encodeURIComponent(instanceId)}&order=task_order.asc`);
    return res.ok && Array.isArray(res.data) ? res.data.map(mapInstanceTaskRow) : [];
  }
  return Array.from(memInstanceTasks.values())
    .filter((t) => t.instanceId === instanceId)
    .sort((a, b) => a.taskOrder - b.taskOrder);
}

async function getInstanceWorklists(instanceId: string): Promise<WorkflowInstanceWorklistRecord[]> {
  if (isSupabaseConfigured()) {
    const res = await sbSelect('workflow_instance_worklists', `instance_id=eq.${encodeURIComponent(instanceId)}&order=stage_order.asc,worklist_order.asc`);
    return res.ok && Array.isArray(res.data) ? res.data.map(mapInstanceWorklistRow) : [];
  }
  return Array.from(memInstanceWorklists.values())
    .filter((w) => w.instanceId === instanceId)
    .sort((a, b) => a.stageOrder - b.stageOrder || a.worklistOrder - b.worklistOrder);
}

async function persistTaskUpdate(task: WorkflowInstanceTaskRecord): Promise<void> {
  if (isSupabaseConfigured()) {
    await sbUpdate('workflow_instance_tasks', `id=eq.${encodeURIComponent(task.id)}`, {
      status: task.status,
      priority: task.priority,
      sla_breached: task.slaBreached,
      submission_payload_json: task.submissionPayloadJson,
      approved_by_user_id: task.approvedByUserId,
      approved_at: task.approvedAt,
      verified_by_admin_id: task.verifiedByAdminId,
      verified_at: task.verifiedAt,
      jira_sync_status: task.jiraSyncStatus,
      jira_issue_id: task.jiraIssueId,
      jira_issue_key: task.jiraIssueKey,
      jira_project_key: task.jiraProjectKey,
      jira_status: task.jiraStatus,
      jira_last_synced_at: task.jiraLastSyncedAt,
      completed_at: task.completedAt,
      updated_at: task.updatedAt,
    });
  } else {
    memInstanceTasks.set(task.id, task);
  }
}

async function recomputeDependenciesAndRollups(instanceId: string): Promise<void> {
  const ts = nowIso();
  const tasks = await getInstanceTasks(instanceId);
  const byId = new Map(tasks.map((t) => [t.id, t]));

  // Unlock eligible LOCKED tasks whose dependencies are all COMPLETED
  for (const tk of tasks) {
    if (tk.status !== 'LOCKED') continue;
    const allDone = tk.dependsOnTaskIds.every((depId) => byId.get(depId)?.status === 'COMPLETED');
    if (allDone) {
      tk.status = 'PENDING';
      tk.updatedAt = ts;
      await persistTaskUpdate(tk);
    }
  }

  // Recompute worklist statuses
  const worklists = await getInstanceWorklists(instanceId);
  for (const wl of worklists) {
    const wlTasks = tasks.filter((t) => t.worklistId === wl.id);
    if (wlTasks.length === 0) continue;
    let nextStatus: WorklistInstanceStatus = 'PENDING';
    if (wlTasks.every((t) => t.status === 'COMPLETED')) nextStatus = 'COMPLETED';
    else if (wlTasks.every((t) => t.status === 'LOCKED')) nextStatus = 'LOCKED';
    else if (wlTasks.some((t) => t.status === 'BLOCKED' || t.status === 'REJECTED')) nextStatus = 'BLOCKED';
    else if (wlTasks.some((t) => t.status === 'SUBMITTED_FOR_REVIEW' || t.status === 'PENDING_ADMIN_VERIFICATION')) nextStatus = 'UNDER_REVIEW';
    else if (wlTasks.some((t) => t.status === 'IN_PROGRESS' || t.status === 'COMPLETED')) nextStatus = 'IN_PROGRESS';

    if (nextStatus !== wl.status) {
      wl.status = nextStatus;
      wl.updatedAt = ts;
      if (isSupabaseConfigured()) {
        await sbUpdate('workflow_instance_worklists', `id=eq.${encodeURIComponent(wl.id)}`, { status: nextStatus, updated_at: ts });
      } else {
        memInstanceWorklists.set(wl.id, wl);
      }
    }
  }

  // Roll up workflow instance completion
  if (tasks.length > 0 && tasks.every((t) => t.status === 'COMPLETED')) {
    if (isSupabaseConfigured()) {
      await sbUpdate('workflow_instances', `id=eq.${encodeURIComponent(instanceId)}`, {
        status: 'COMPLETED',
        completed_at: ts,
        updated_at: ts,
      });
    } else {
      const inst = memInstances.get(instanceId);
      if (inst) {
        inst.status = 'COMPLETED';
        inst.completedAt = ts;
        inst.updatedAt = ts;
        memInstances.set(instanceId, inst);
      }
    }
  }
}

export async function updateInstanceTaskProgress(params: {
  taskId: string;
  actorScope: 'ADMIN' | 'CUSTOMER';
  actorUserId: string;
  tenantId?: string;
  action: 'START' | 'SUBMIT' | 'APPROVE' | 'REJECT' | 'COMPLETE' | 'BLOCK';
  submissionPayload?: Record<string, unknown>;
  note?: string;
}): Promise<{ ok: true; task: WorkflowInstanceTaskRecord } | { ok: false; status: number; error: string }> {
  let task: WorkflowInstanceTaskRecord | null = null;
  if (isSupabaseConfigured()) {
    const res = await sbSelect('workflow_instance_tasks', `id=eq.${encodeURIComponent(params.taskId)}&limit=1`);
    if (res.ok && Array.isArray(res.data) && res.data.length > 0) task = mapInstanceTaskRow(res.data[0]);
  } else {
    task = memInstanceTasks.get(params.taskId) || null;
  }

  if (!task) return { ok: false, status: 404, error: 'Workflow task not found.' };
  if (params.actorScope === 'CUSTOMER') {
    if (!params.tenantId || task.tenantId !== params.tenantId) {
      return { ok: false, status: 403, error: 'Forbidden: Cross-tenant task access denied.' };
    }
    if (task.assigneeType === 'INTERNAL_TEAM' && params.action !== 'APPROVE' && params.action !== 'REJECT') {
      return { ok: false, status: 403, error: 'Forbidden: Customers cannot modify internal execution tasks.' };
    }
  }
  if (task.status === 'LOCKED') {
    return { ok: false, status: 409, error: 'Task is LOCKED until prerequisite dependencies are completed.' };
  }

  const ts = nowIso();
  const payload = params.submissionPayload
    ? { ...task.submissionPayloadJson, ...params.submissionPayload }
    : { ...task.submissionPayloadJson };
  if (params.note) {
    if (params.action === 'REJECT') {
      payload.rejectionReason = params.note;
      payload.rejectedAt = ts;
    } else {
      payload.verificationNote = params.note;
    }
  }
  task.submissionPayloadJson = payload;
  task.updatedAt = ts;

  if (params.action === 'START') {
    task.status = 'IN_PROGRESS';
  } else if (params.action === 'BLOCK') {
    task.status = 'BLOCKED';
  } else if (params.action === 'REJECT') {
    if (params.actorScope !== 'ADMIN' && task.approvalRule !== 'CUSTOMER_SIGNOFF') {
      return { ok: false, status: 403, error: 'Forbidden: Only Admin can reject this task.' };
    }
    task.status = 'REJECTED';
  } else if (params.action === 'SUBMIT') {
    if (task.approvalRule === 'ADMIN_APPROVAL') {
      task.status = 'SUBMITTED_FOR_REVIEW';
    } else if (task.approvalRule === 'CUSTOMER_SIGNOFF' && params.actorScope === 'ADMIN') {
      task.status = 'SUBMITTED_FOR_REVIEW';
    } else if (task.assigneeType === 'INTERNAL_TEAM' && task.syncToJira && params.actorScope !== 'ADMIN') {
      task.status = 'PENDING_ADMIN_VERIFICATION';
    } else if (task.approvalRule === 'NONE') {
      task.status = 'COMPLETED';
      task.completedAt = ts;
    } else {
      task.status = 'SUBMITTED_FOR_REVIEW';
    }
  } else if (params.action === 'APPROVE' || params.action === 'COMPLETE') {
    if (task.approvalRule === 'ADMIN_APPROVAL' && params.actorScope !== 'ADMIN') {
      return { ok: false, status: 403, error: 'Forbidden: Admin approval is required to complete this task.' };
    }
    if (task.approvalRule === 'CUSTOMER_SIGNOFF' && params.actorScope === 'CUSTOMER') {
      task.approvedByUserId = params.actorUserId;
      task.approvedAt = ts;
      task.status = 'COMPLETED';
      task.completedAt = ts;
    } else if (params.actorScope === 'ADMIN') {
      task.approvedByUserId = params.actorUserId;
      task.approvedAt = ts;
      task.verifiedByAdminId = params.actorUserId;
      task.verifiedAt = ts;
      task.status = 'COMPLETED';
      task.completedAt = ts;
    } else if (task.approvalRule === 'NONE') {
      task.status = 'COMPLETED';
      task.completedAt = ts;
    } else {
      return { ok: false, status: 403, error: 'Approval gate cannot be bypassed.' };
    }
  }

  await persistTaskUpdate(task);
  await recomputeDependenciesAndRollups(task.instanceId);
  return { ok: true, task };
}

export async function verifyAndCompleteTask(params: {
  actorScope: 'ADMIN' | 'CUSTOMER';
  adminUserId: string;
  taskId: string;
}): Promise<{ ok: true; task: WorkflowInstanceTaskRecord } | { ok: false; status: number; error: string }> {
  const guard = assertAdmin(params.actorScope);
  if (guard) return guard;
  return updateInstanceTaskProgress({
    taskId: params.taskId,
    actorScope: 'ADMIN',
    actorUserId: params.adminUserId,
    action: 'COMPLETE',
  });
}

export async function evaluateAndEscalateWorkflowSlas(params?: {
  tenantId?: string;
  now?: Date;
}): Promise<{ breachedTaskIds: string[]; escalatedCount: number }> {
  const ref = params?.now || new Date();
  const refMs = ref.getTime();
  const ts = ref.toISOString();

  let tasks: WorkflowInstanceTaskRecord[] = [];
  if (isSupabaseConfigured()) {
    const q = params?.tenantId
      ? `tenant_id=eq.${encodeURIComponent(params.tenantId)}&status=neq.COMPLETED`
      : 'status=neq.COMPLETED';
    const res = await sbSelect('workflow_instance_tasks', q);
    tasks = res.ok && Array.isArray(res.data) ? res.data.map(mapInstanceTaskRow) : [];
  } else {
    tasks = Array.from(memInstanceTasks.values()).filter(
      (t) => t.status !== 'COMPLETED' && (!params?.tenantId || t.tenantId === params.tenantId)
    );
  }

  const breachedTaskIds: string[] = [];
  let escalatedCount = 0;

  for (const tk of tasks) {
    if (!tk.dueAt || tk.status === 'COMPLETED' || tk.status === 'APPROVED') continue;
    const dueMs = new Date(tk.dueAt).getTime();
    if (!Number.isFinite(dueMs) || dueMs >= refMs) continue;

    breachedTaskIds.push(tk.id);
    if (!tk.slaBreached) {
      tk.slaBreached = true;
      if (tk.priority === 'LOW') tk.priority = 'MEDIUM';
      else if (tk.priority === 'MEDIUM') tk.priority = 'HIGH';
      else if (tk.priority === 'HIGH') tk.priority = 'URGENT';
      tk.updatedAt = ts;
      await persistTaskUpdate(tk);
      escalatedCount++;

      await createWorkflowNotification({
        recipientScope: 'ADMIN',
        tenantId: tk.tenantId,
        workRequestId: null,
        eventKey: 'WORKFLOW_TASK_SLA_BREACHED',
        dedupeKey: `wf_sla_admin:${tk.id}`,
        title: `SLA Breached: ${tk.title}`,
        message: `Task ${tk.taskKey} for tenant ${tk.tenantId} passed its SLA deadline and was escalated to ${tk.priority}.`,
      });
    }
  }

  return { breachedTaskIds, escalatedCount };
}

export async function syncWorkflowKpiSnapshots(params: {
  instanceId: string;
  tenantId: string;
  metricValues: Record<string, number | null>;
  capturedAtOverride?: string;
}): Promise<WorkflowKpiSnapshotRecord[]> {
  const ts = params.capturedAtOverride || nextMonotonicSnapshotIso();
  let instance: WorkflowInstanceRecord | null = null;
  if (isSupabaseConfigured()) {
    const res = await sbSelect('workflow_instances', `id=eq.${encodeURIComponent(params.instanceId)}&tenant_id=eq.${encodeURIComponent(params.tenantId)}&limit=1`);
    if (res.ok && Array.isArray(res.data) && res.data.length > 0) instance = mapInstanceRow(res.data[0]);
  } else {
    const found = memInstances.get(params.instanceId);
    if (found && found.tenantId === params.tenantId) instance = found;
  }
  if (!instance) return [];

  const snapshots: WorkflowKpiSnapshotRecord[] = [];
  for (const target of instance.kpiTargetsJson) {
    const val = params.metricValues[target.metricId];
    const snap: WorkflowKpiSnapshotRecord = {
      id: crypto.randomUUID(),
      instanceId: instance.id,
      tenantId: instance.tenantId,
      metricId: target.metricId,
      baselineValue: null,
      targetValue: target.targetValue,
      currentValue: typeof val === 'number' && Number.isFinite(val) ? val : null,
      unit: target.unit,
      capturedAt: ts,
    };
    if (isSupabaseConfigured()) {
      await sbInsert('workflow_kpi_snapshots', {
        id: snap.id,
        instance_id: snap.instanceId,
        tenant_id: snap.tenantId,
        metric_id: snap.metricId,
        baseline_value: snap.baselineValue,
        target_value: snap.targetValue,
        current_value: snap.currentValue,
        unit: snap.unit,
        captured_at: snap.capturedAt,
      });
    } else {
      recordMemKpiSnapshot(snap);
    }
    snapshots.push(snap);
  }
  return snapshots;
}

export async function listWorkflowInstances(params: {
  actorScope: 'ADMIN' | 'CUSTOMER';
  tenantId?: string;
}): Promise<WorkflowInstanceRecord[]> {
  if (params.actorScope === 'CUSTOMER' && !params.tenantId) return [];
  if (isSupabaseConfigured()) {
    const q =
      params.actorScope === 'CUSTOMER'
        ? `tenant_id=eq.${encodeURIComponent(params.tenantId!)}&order=updated_at.desc`
        : params.tenantId
          ? `tenant_id=eq.${encodeURIComponent(params.tenantId)}&order=updated_at.desc`
          : 'order=updated_at.desc';
    const res = await sbSelect('workflow_instances', q);
    return res.ok && Array.isArray(res.data) ? res.data.map(mapInstanceRow) : [];
  }
  let rows = Array.from(memInstances.values());
  if (params.actorScope === 'CUSTOMER') rows = rows.filter((r) => r.tenantId === params.tenantId);
  else if (params.tenantId) rows = rows.filter((r) => r.tenantId === params.tenantId);
  return rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getWorkflowInstanceDetail(params: {
  instanceId: string;
  actorScope: 'ADMIN' | 'CUSTOMER';
  tenantId?: string;
}): Promise<{
  instance: WorkflowInstanceRecord;
  worklists: Array<WorkflowInstanceWorklistRecord & { classificationMeta: ReturnType<typeof evaluateWorklistClassifications> }>;
  tasks: WorkflowInstanceTaskRecord[];
  kpiSnapshots: WorkflowKpiSnapshotRecord[];
} | null> {
  let instance: WorkflowInstanceRecord | null = null;
  if (isSupabaseConfigured()) {
    const res = await sbSelect('workflow_instances', `id=eq.${encodeURIComponent(params.instanceId)}&limit=1`);
    if (res.ok && Array.isArray(res.data) && res.data.length > 0) instance = mapInstanceRow(res.data[0]);
  } else {
    instance = memInstances.get(params.instanceId) || null;
  }
  if (!instance) return null;
  if (params.actorScope === 'CUSTOMER' && instance.tenantId !== params.tenantId) return null;

  const [worklists, tasks] = await Promise.all([
    getInstanceWorklists(instance.id),
    getInstanceTasks(instance.id),
  ]);

  let kpiSnapshots: WorkflowKpiSnapshotRecord[] = [];
  if (isSupabaseConfigured()) {
    const kRes = await sbSelect('workflow_kpi_snapshots', `instance_id=eq.${encodeURIComponent(instance.id)}&order=captured_at.desc`);
    kpiSnapshots = kRes.ok && Array.isArray(kRes.data) ? kRes.data.map(mapKpiSnapshotRow) : [];
  } else {
    kpiSnapshots = Array.from(memKpiSnapshots.values())
      .filter((k) => k.instanceId === instance!.id)
      .sort((a, b) => {
        const tDiff = new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime();
        if (tDiff !== 0) return tDiff;
        return (memKpiSnapshotOrder.get(b.id) ?? 0) - (memKpiSnapshotOrder.get(a.id) ?? 0);
      });
  }

  const enrichedWorklists = worklists.map((wl) => ({
    ...wl,
    classificationMeta: evaluateWorklistClassifications(
      wl,
      tasks.filter((t) => t.worklistId === wl.id)
    ),
  }));

  if (params.actorScope === 'CUSTOMER') {
    const safeInstance: WorkflowInstanceRecord = { ...instance, jiraEpicKey: null };
    const safeTasks = tasks.map((t) => ({
      ...t,
      jiraIssueId: null,
      jiraIssueKey: null,
      jiraProjectKey: null,
      jiraStatus: null,
      jiraSyncStatus: 'NOT_SYNCED' as JiraSyncStatus,
      verifiedByAdminId: null,
    }));
    return { instance: safeInstance, worklists: enrichedWorklists, tasks: safeTasks, kpiSnapshots };
  }

  return { instance, worklists: enrichedWorklists, tasks, kpiSnapshots };
}

// Task-level Jira PROF synchronization preparation (Admin/Internal only)
export async function getInstanceTaskById(taskId: string): Promise<WorkflowInstanceTaskRecord | null> {
  if (isSupabaseConfigured()) {
    const res = await sbSelect('workflow_instance_tasks', `id=eq.${encodeURIComponent(taskId)}&limit=1`);
    return res.ok && Array.isArray(res.data) && res.data.length > 0 ? mapInstanceTaskRow(res.data[0]) : null;
  }
  return memInstanceTasks.get(taskId) || null;
}

export async function setTaskJiraSyncStatus(taskId: string, status: JiraSyncStatus): Promise<void> {
  const task = await getInstanceTaskById(taskId);
  if (!task) return;
  task.jiraSyncStatus = status;
  task.updatedAt = nowIso();
  await persistTaskUpdate(task);
}

export async function prepareEligibleJiraTasksForInstance(instanceId: string): Promise<WorkflowInstanceTaskRecord[]> {
  const tasks = await getInstanceTasks(instanceId);
  return tasks.filter(
    (t) =>
      t.assigneeType === 'INTERNAL_TEAM' &&
      t.syncToJira &&
      t.status !== 'LOCKED' &&
      (t.jiraSyncStatus === 'NOT_SYNCED' || t.jiraSyncStatus === 'FAILED') &&
      !t.jiraIssueKey
  );
}

export async function linkTaskToJiraIssue(params: {
  taskId: string;
  jiraIssueId: string;
  jiraIssueKey: string;
  jiraProjectKey?: string;
}): Promise<{ ok: true; task: WorkflowInstanceTaskRecord } | { ok: false; status: number; error: string }> {
  let task: WorkflowInstanceTaskRecord | null = null;
  if (isSupabaseConfigured()) {
    const res = await sbSelect('workflow_instance_tasks', `id=eq.${encodeURIComponent(params.taskId)}&limit=1`);
    if (res.ok && Array.isArray(res.data) && res.data.length > 0) task = mapInstanceTaskRow(res.data[0]);
  } else {
    task = memInstanceTasks.get(params.taskId) || null;
  }
  if (!task) return { ok: false, status: 404, error: 'Task not found.' };
  if (task.jiraIssueKey) {
    return { ok: false, status: 409, error: `Task already linked to Jira issue ${task.jiraIssueKey}. Duplicate creation blocked.` };
  }

  const ts = nowIso();
  task.jiraIssueId = params.jiraIssueId;
  task.jiraIssueKey = params.jiraIssueKey;
  task.jiraProjectKey = params.jiraProjectKey || 'PROF';
  task.jiraSyncStatus = 'SYNCED';
  task.jiraStatus = 'To Do';
  task.jiraLastSyncedAt = ts;
  task.updatedAt = ts;
  await persistTaskUpdate(task);
  return { ok: true, task };
}

export async function handleJiraTaskStatusSync(params: {
  jiraIssueKey?: string;
  jiraIssueId?: string;
  jiraStatus: string;
}): Promise<{ ok: boolean; task?: WorkflowInstanceTaskRecord }> {
  let task: WorkflowInstanceTaskRecord | null = null;
  if (isSupabaseConfigured()) {
    if (params.jiraIssueKey) {
      const res = await sbSelect('workflow_instance_tasks', `jira_issue_key=eq.${encodeURIComponent(params.jiraIssueKey)}&limit=1`);
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) task = mapInstanceTaskRow(res.data[0]);
    }
    if (!task && params.jiraIssueId) {
      const res = await sbSelect('workflow_instance_tasks', `jira_issue_id=eq.${encodeURIComponent(params.jiraIssueId)}&limit=1`);
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) task = mapInstanceTaskRow(res.data[0]);
    }
  } else {
    task =
      Array.from(memInstanceTasks.values()).find(
        (t) =>
          (params.jiraIssueKey && t.jiraIssueKey === params.jiraIssueKey) ||
          (params.jiraIssueId && t.jiraIssueId === params.jiraIssueId)
      ) || null;
  }
  if (!task) return { ok: false };

  const ts = nowIso();
  const normalized = params.jiraStatus.trim().toLowerCase();
  task.jiraStatus = params.jiraStatus;
  task.jiraLastSyncedAt = ts;
  task.updatedAt = ts;

  if (normalized.includes('done') || normalized.includes('closed') || normalized.includes('resolved')) {
    // Admin verification gate: never auto-close customer-facing work without Admin verification
    if (task.status !== 'COMPLETED') {
      task.status = 'PENDING_ADMIN_VERIFICATION';
      await createWorkflowNotification({
        recipientScope: 'ADMIN',
        tenantId: task.tenantId,
        workRequestId: null,
        eventKey: 'JIRA_TASK_READY_FOR_VERIFICATION',
        dedupeKey: `jira_verify:${task.id}:${ts.slice(0, 13)}`,
        title: `Verify Jira Task: ${task.title}`,
        message: `${task.jiraIssueKey || params.jiraIssueKey} moved to "${params.jiraStatus}" in Jira. Admin verification is required before completing.`,
      });
    }
  } else if (normalized.includes('block') || normalized.includes('hold')) {
    if (task.status !== 'COMPLETED') task.status = 'BLOCKED';
  } else if (normalized.includes('progress') || normalized.includes('review')) {
    if (task.status === 'PENDING' || task.status === 'BLOCKED') task.status = 'IN_PROGRESS';
  } else if (normalized.includes('to do') || normalized.includes('open') || normalized.includes('reopen')) {
    if (task.status !== 'COMPLETED' && task.status !== 'LOCKED') task.status = 'PENDING';
  }

  await persistTaskUpdate(task);
  await recomputeDependenciesAndRollups(task.instanceId);
  return { ok: true, task };
}

// Seed the complete Demand Discovery Workflow Template
export async function seedDemandDiscoveryTemplate(adminUserId: string): Promise<{
  ok: true;
  template: WorkflowTemplateRecord;
} | { ok: false; status: number; error: string }> {
  const existing = (await listWorkflowTemplates()).find((t) => t.key === 'demand_discovery_v1');
  if (existing) return { ok: true, template: existing };

  const created = await createWorkflowTemplate({
    actorScope: 'ADMIN',
    adminUserId,
    key: 'demand_discovery_v1',
    name: 'Demand Discovery',
    businessObjective: 'Increase sales revenue',
    description: 'End-to-end Demand Discovery workflow from Business & Offering Definition through Sales Handoff and Performance Measurement.',
    targetKpis: [
      { metricId: 'total_leads', label: 'Total Leads Generated', unit: 'count', targetValue: 200 },
      { metricId: 'lead_qualification_rate', label: 'Lead Qualification Rate', unit: '%', targetValue: 35 },
      { metricId: 'qualified_pipeline_value', label: 'Qualified Pipeline Value', unit: 'currency', targetValue: 500000 },
      { metricId: 'sales_conversion_rate', label: 'Sales Conversion Rate', unit: '%', targetValue: 25 },
      { metricId: 'total_recognized_revenue', label: 'Total Recognized Revenue', unit: 'currency', targetValue: 150000 },
    ],
    stages: [
      {
        stageOrder: 1,
        name: 'Foundation',
        description: 'Define business offering and ideal customer profile.',
        worklists: [
          {
            worklistOrder: 1,
            name: 'Business & Offering Definition',
            classifications: ['GROUP_BASED', 'APPROVAL_BASED', 'TIME_BASED'],
            assignedGroup: 'Strategy & RevOps',
            priority: 'HIGH',
            slaHours: 48,
            tasks: [
              {
                taskKey: 'dd_upload_offering',
                taskOrder: 1,
                title: 'Upload offering & pricing documentation',
                description: 'Objective: Provide current product/service catalog and pricing tiers. Completion: Upload PDF/CSV/XLSX offering doc and submit for RevOps review.',
                assigneeType: 'CUSTOMER',
                priority: 'HIGH',
                slaHours: 24,
                approvalRule: 'NONE',
                syncToJira: false,
                linkedModuleRoute: 'documents',
              },
              {
                taskKey: 'dd_define_value_prop',
                taskOrder: 2,
                title: 'Define core value proposition & margin tiers',
                description: 'Objective: Formalize commercial value drivers and margin floors. Completion: Approved value-tier matrix ready for ICP modeling.',
                assigneeType: 'INTERNAL_TEAM',
                assigneeRole: 'RevOps Architect',
                priority: 'HIGH',
                slaHours: 48,
                dependsOnTaskKeys: ['dd_upload_offering'],
                approvalRule: 'ADMIN_APPROVAL',
                syncToJira: true,
                linkedModuleRoute: 'analytics',
              },
            ],
          },
          {
            worklistOrder: 2,
            name: 'ICP Development',
            classifications: ['ROLE_BASED', 'DEPENDENCY_BASED', 'APPROVAL_BASED'],
            assignedRole: 'Growth Strategist',
            priority: 'HIGH',
            slaHours: 72,
            tasks: [
              {
                taskKey: 'dd_build_icp',
                taskOrder: 1,
                title: 'Build 4-layer ICP precision profile',
                description: 'Objective: Construct Firmographic, Technographic, Business Pain, and Commercial Economics ICP profile. Completion: 4-layer profile published.',
                assigneeType: 'INTERNAL_TEAM',
                assigneeRole: 'Growth Strategist',
                priority: 'HIGH',
                slaHours: 48,
                dependsOnTaskKeys: ['dd_define_value_prop'],
                approvalRule: 'NONE',
                syncToJira: true,
                linkedModuleRoute: 'customer-intel/overview-segmentation',
              },
              {
                taskKey: 'dd_confirm_icp',
                taskOrder: 2,
                title: 'Customer sign-off on target ICP criteria',
                description: 'Objective: Review and approve the 4-layer ICP criteria and provisional weights. Completion: Customer sign-off recorded.',
                assigneeType: 'CUSTOMER',
                priority: 'HIGH',
                slaHours: 24,
                dependsOnTaskKeys: ['dd_build_icp'],
                approvalRule: 'CUSTOMER_SIGNOFF',
                syncToJira: false,
                linkedModuleRoute: 'ai-insights/growth-opportunities',
              },
            ],
          },
        ],
      },
      {
        stageOrder: 2,
        name: 'Discovery',
        description: 'Map market footprint and discover buyer pain triggers.',
        worklists: [
          {
            worklistOrder: 1,
            name: 'Market Discovery',
            classifications: ['GROUP_BASED', 'SLA_BASED'],
            assignedGroup: 'Market Intelligence',
            priority: 'MEDIUM',
            slaHours: 72,
            tasks: [
              {
                taskKey: 'dd_geo_market_audit',
                taskOrder: 1,
                title: 'Audit geographical lead coverage & whitespace',
                description: 'Objective: Identify regional lead density and underserved ICP markets. Completion: Geo whitespace summary verified.',
                assigneeType: 'INTERNAL_TEAM',
                priority: 'MEDIUM',
                slaHours: 72,
                dependsOnTaskKeys: ['dd_confirm_icp'],
                approvalRule: 'NONE',
                syncToJira: true,
                linkedModuleRoute: 'crm/lead-analytics',
                linkedMetricIds: ['total_leads'],
              },
            ],
          },
          {
            worklistOrder: 2,
            name: 'Customer Discovery',
            classifications: ['ROLE_BASED', 'EVENT_TRIGGERED', 'SLA_BASED'],
            assignedRole: 'Customer Insights Lead',
            eventTriggerKey: 'CRM_CONNECTED',
            priority: 'HIGH',
            slaHours: 72,
            tasks: [
              {
                taskKey: 'dd_connect_sources',
                taskOrder: 1,
                title: 'Connect CRM and Website Traffic data sources',
                description: 'Objective: Authorize CRM (HubSpot/Zoho/Salesforce/Pipedrive) and GA4/Clarity. Completion: Synced data confirmed and submitted.',
                assigneeType: 'CUSTOMER',
                priority: 'URGENT',
                slaHours: 24,
                approvalRule: 'NONE',
                syncToJira: false,
                linkedModuleRoute: 'integrations/crm',
              },
              {
                taskKey: 'dd_buying_triggers',
                taskOrder: 2,
                title: 'Synthesize buyer pain & operational triggers',
                description: 'Objective: Extract recurring loss reasons, dormant patterns, and buyer pain triggers. Completion: Trigger brief verified.',
                assigneeType: 'INTERNAL_TEAM',
                priority: 'HIGH',
                slaHours: 48,
                dependsOnTaskKeys: ['dd_connect_sources'],
                approvalRule: 'NONE',
                syncToJira: true,
                linkedModuleRoute: 'ai-insights/growth-opportunities',
              },
            ],
          },
        ],
      },
      {
        stageOrder: 3,
        name: 'Qualification',
        description: 'Analyze intent signals and enforce MQL/SQL qualification.',
        worklists: [
          {
            worklistOrder: 1,
            name: 'Interest & Intent Analysis',
            classifications: ['EVENT_TRIGGERED', 'TIME_BASED', 'EXCEPTION_BASED'],
            eventTriggerKey: 'TRAFFIC_SPIKE_OR_DROP',
            priority: 'HIGH',
            slaHours: 48,
            tasks: [
              {
                taskKey: 'dd_intent_pages',
                taskOrder: 1,
                title: 'Analyze high-intent landing pages & conversion drop-offs',
                description: 'Objective: Evaluate visitor behavior on high-intent pages (/pricing, /demo). Completion: Landing page conversion report completed.',
                assigneeType: 'INTERNAL_TEAM',
                priority: 'HIGH',
                slaHours: 48,
                dependsOnTaskKeys: ['dd_connect_sources'],
                approvalRule: 'NONE',
                syncToJira: true,
                linkedModuleRoute: 'marketing/visitor-behaviour-landing',
              },
            ],
          },
          {
            worklistOrder: 2,
            name: 'Lead Qualification',
            classifications: ['ROLE_BASED', 'DEPENDENCY_BASED', 'PRIORITY_BASED', 'SLA_BASED'],
            assignedRole: 'Sales Operations',
            priority: 'URGENT',
            slaHours: 48,
            tasks: [
              {
                taskKey: 'dd_lead_qual_rules',
                taskOrder: 1,
                title: 'Verify lead qualification criteria & response SLA',
                description: 'Objective: Validate MQL-to-SQL criteria and response SLAs. Completion: Admin approval of qualification rules.',
                assigneeType: 'INTERNAL_TEAM',
                priority: 'URGENT',
                slaHours: 48,
                dependsOnTaskKeys: ['dd_geo_market_audit', 'dd_intent_pages'],
                approvalRule: 'ADMIN_APPROVAL',
                syncToJira: true,
                linkedModuleRoute: 'crm/lead-analytics',
                linkedMetricIds: ['lead_qualification_rate'],
              },
            ],
          },
        ],
      },
      {
        stageOrder: 4,
        name: 'Validation',
        description: 'Validate demand economics and execute sales handoff.',
        worklists: [
          {
            worklistOrder: 1,
            name: 'Demand Validation',
            classifications: ['APPROVAL_BASED', 'DEPENDENCY_BASED', 'PRIORITY_BASED'],
            priority: 'HIGH',
            slaHours: 48,
            tasks: [
              {
                taskKey: 'dd_aaarrr_check',
                taskOrder: 1,
                title: 'Run AAARRR growth funnel & ROAS attribution review',
                description: 'Objective: Validate funnel unit economics and qualified pipeline value. Completion: Admin approval of funnel validation.',
                assigneeType: 'INTERNAL_TEAM',
                priority: 'HIGH',
                slaHours: 48,
                dependsOnTaskKeys: ['dd_lead_qual_rules'],
                approvalRule: 'ADMIN_APPROVAL',
                syncToJira: true,
                linkedModuleRoute: 'tools/aaarrr-growth-funnel',
                linkedMetricIds: ['qualified_pipeline_value'],
              },
            ],
          },
          {
            worklistOrder: 2,
            name: 'Sales Handoff',
            classifications: ['ROLE_BASED', 'DEPENDENCY_BASED', 'SLA_BASED'],
            assignedRole: 'Sales Manager',
            priority: 'URGENT',
            slaHours: 24,
            tasks: [
              {
                taskKey: 'dd_sales_handoff',
                taskOrder: 1,
                title: 'Assign qualified pipeline & verify sales handoff SLA',
                description: 'Objective: Confirm sales team acceptance of qualified accounts and pipeline SLAs. Completion: Handoff confirmation submitted.',
                assigneeType: 'CUSTOMER',
                priority: 'URGENT',
                slaHours: 24,
                dependsOnTaskKeys: ['dd_aaarrr_check'],
                approvalRule: 'NONE',
                syncToJira: false,
                linkedModuleRoute: 'crm/pipeline-deal-intelligence',
                linkedMetricIds: ['sales_conversion_rate'],
              },
            ],
          },
        ],
      },
      {
        stageOrder: 5,
        name: 'Measurement',
        description: 'Recurring revenue & velocity measurement.',
        worklists: [
          {
            worklistOrder: 1,
            name: 'Performance Measurement',
            classifications: ['RECURRING', 'TIME_BASED', 'GROUP_BASED'],
            assignedGroup: 'Executive & RevOps',
            recurrenceCron: '0 9 1 * *',
            priority: 'MEDIUM',
            slaHours: 72,
            tasks: [
              {
                taskKey: 'dd_monthly_scorecard',
                taskOrder: 1,
                title: 'Review monthly attributed won revenue vs target',
                description: 'Objective: Reconcile recognized revenue and conversion rate against Demand Discovery KPI targets. Completion: Scorecard reviewed.',
                assigneeType: 'INTERNAL_TEAM',
                priority: 'MEDIUM',
                slaHours: 72,
                dependsOnTaskKeys: ['dd_sales_handoff'],
                approvalRule: 'NONE',
                syncToJira: true,
                linkedModuleRoute: 'crm/lead-to-revenue-attribution',
                linkedMetricIds: ['total_recognized_revenue'],
              },
            ],
          },
        ],
      },
    ],
  });

  if (!created.ok) return created;
  return publishWorkflowTemplate({ actorScope: 'ADMIN', templateId: created.template.id });
}

export async function listWorkflowMonitoringOverview(): Promise<
  Array<{
    instance: WorkflowInstanceRecord;
    totalWorklists: number;
    completedWorklists: number;
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
    blockedTasks: number;
    overdueTasks: number;
    slaBreachedTasks: number;
    currentStageName: string;
    kpiSnapshots: WorkflowKpiSnapshotRecord[];
  }>
> {
  const instances = await listWorkflowInstances({ actorScope: 'ADMIN' });
  const nowMs = Date.now();
  const out = [];

  for (const inst of instances) {
    const detail = await getWorkflowInstanceDetail({ instanceId: inst.id, actorScope: 'ADMIN' });
    if (!detail) continue;
    const totalTasks = detail.tasks.length;
    const completedTasks = detail.tasks.filter((t) => t.status === 'COMPLETED').length;
    const blockedTasks = detail.tasks.filter((t) => t.status === 'BLOCKED' || t.status === 'REJECTED').length;
    const pendingTasks = detail.tasks.filter((t) => !['COMPLETED', 'BLOCKED', 'REJECTED'].includes(t.status)).length;
    const slaBreachedTasks = detail.tasks.filter((t) => t.slaBreached).length;
    const overdueTasks = detail.tasks.filter(
      (t) => t.status !== 'COMPLETED' && t.dueAt !== null && new Date(t.dueAt).getTime() < nowMs
    ).length;

    const activeWl = detail.worklists.find((w) => w.status !== 'COMPLETED') || detail.worklists[detail.worklists.length - 1];
    out.push({
      instance: inst,
      totalWorklists: detail.worklists.length,
      completedWorklists: detail.worklists.filter((w) => w.status === 'COMPLETED').length,
      totalTasks,
      completedTasks,
      pendingTasks,
      blockedTasks,
      overdueTasks,
      slaBreachedTasks,
      currentStageName: activeWl?.stageName || 'Completed',
      kpiSnapshots: detail.kpiSnapshots,
    });
  }
  return out;
}

export async function listVerificationQueueTasks(): Promise<
  Array<{
    task: WorkflowInstanceTaskRecord;
    instanceName: string;
    instanceCode: string;
    worklistName: string;
    stageName: string;
  }>
> {
  const instances = await listWorkflowInstances({ actorScope: 'ADMIN' });
  const queue = [];
  for (const inst of instances) {
    const detail = await getWorkflowInstanceDetail({ instanceId: inst.id, actorScope: 'ADMIN' });
    if (!detail) continue;
    const wlById = new Map(detail.worklists.map((w) => [w.id, w]));
    for (const tk of detail.tasks) {
      if (tk.status === 'SUBMITTED_FOR_REVIEW' || tk.status === 'PENDING_ADMIN_VERIFICATION') {
        const wl = wlById.get(tk.worklistId);
        queue.push({
          task: tk,
          instanceName: inst.name,
          instanceCode: inst.instanceCode,
          worklistName: wl?.name || 'Worklist',
          stageName: wl?.stageName || 'Stage',
        });
      }
    }
  }
  return queue;
}

const EVIDENCE_ALLOWED_MIMES = new Set([
  'application/pdf',
  'text/csv',
  'text/plain',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'application/json',
  'image/png',
  'image/jpeg',
]);
const MAX_EVIDENCE_BYTES = 2 * 1024 * 1024;

export interface WorkflowTaskEvidenceRecord {
  id: string;
  taskId: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  uploadedByUserId: string;
  uploadedAt: string;
  contentBase64?: string;
}

/**
 * Store validated evidence file on a Customer-owned workflow_instance_task.
 * Enforces tenant isolation, MIME allowlist, and 2 MB size cap.
 */
export async function uploadInstanceTaskEvidence(params: {
  taskId: string;
  actorScope: 'CUSTOMER' | 'ADMIN';
  actorUserId: string;
  tenantId?: string;
  filename: string;
  mimeType: string;
  contentBase64: string;
}): Promise<{ ok: true; evidence: Omit<WorkflowTaskEvidenceRecord, 'contentBase64'> } | { ok: false; status: number; error: string }> {
  const existing = await getInstanceTaskById(params.taskId);
  if (!existing) {
    return { ok: false, status: 404, error: 'Workflow task not found.' };
  }
  if (params.actorScope === 'CUSTOMER') {
    if (!params.tenantId || existing.tenantId !== params.tenantId) {
      return { ok: false, status: 404, error: 'Workflow task not found.' };
    }
    if (existing.assigneeType !== 'CUSTOMER') {
      return { ok: false, status: 403, error: 'Forbidden: Customers cannot upload evidence to internal team tasks.' };
    }
  }

  const filename = String(params.filename || '').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  const mimeType = String(params.mimeType || 'application/octet-stream').trim();
  if (!filename) {
    return { ok: false, status: 400, error: 'Valid filename is required.' };
  }
  if (!EVIDENCE_ALLOWED_MIMES.has(mimeType)) {
    return { ok: false, status: 400, error: `Unsupported evidence file type: ${mimeType}` };
  }

  const rawB64 = String(params.contentBase64 || '').replace(/^data:[^;]+;base64,/, '');
  const buf = Buffer.from(rawB64, 'base64');
  if (buf.length === 0 || buf.length > MAX_EVIDENCE_BYTES) {
    return { ok: false, status: 400, error: 'Evidence file must be between 1 byte and 2 MB.' };
  }

  const uploadedAt = nowIso();
  const evidenceRecord: WorkflowTaskEvidenceRecord = {
    id: crypto.randomUUID(),
    taskId: existing.id,
    filename,
    mimeType,
    sizeBytes: buf.length,
    uploadedByUserId: params.actorUserId,
    uploadedAt,
    contentBase64: rawB64,
  };

  const prevPayload = existing.submissionPayloadJson && typeof existing.submissionPayloadJson === 'object'
    ? { ...existing.submissionPayloadJson }
    : {};
  const prevList = Array.isArray(prevPayload.evidenceAttachments) ? prevPayload.evidenceAttachments : [];
  const nextPayload = {
    ...prevPayload,
    evidenceAttachments: [...prevList, evidenceRecord],
  };

  if (isSupabaseConfigured()) {
    const upd = await sbUpdate('workflow_instance_tasks', `id=eq.${encodeURIComponent(existing.id)}`, {
      submission_payload_json: nextPayload,
      updated_at: uploadedAt,
    });
    if (!upd.ok) {
      return { ok: false, status: 500, error: upd.error || 'Failed to persist task evidence.' };
    }
  } else {
    memInstanceTasks.set(existing.id, {
      ...existing,
      submissionPayloadJson: nextPayload,
      updatedAt: uploadedAt,
    });
  }

  const { contentBase64: _omit, ...safeEvidence } = evidenceRecord;
  return { ok: true, evidence: safeEvidence };
}

export async function getInstanceTaskEvidenceForDownload(params: {
  taskId: string;
  attachmentId: string;
  actorScope: 'CUSTOMER' | 'ADMIN';
  tenantId?: string;
}): Promise<WorkflowTaskEvidenceRecord | null> {
  const existing = await getInstanceTaskById(params.taskId);
  if (!existing) return null;
  if (params.actorScope === 'CUSTOMER' && (!params.tenantId || existing.tenantId !== params.tenantId)) {
    return null;
  }
  const list = Array.isArray(existing.submissionPayloadJson?.evidenceAttachments)
    ? (existing.submissionPayloadJson.evidenceAttachments as WorkflowTaskEvidenceRecord[])
    : [];
  return list.find((item) => item.id === params.attachmentId) || null;
}

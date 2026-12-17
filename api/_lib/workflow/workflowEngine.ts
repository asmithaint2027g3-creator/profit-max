import crypto from 'node:crypto';
import { isSupabaseConfigured, sbInsert, sbSelect, sbUpdate } from '../supabase-admin.js';

export type WorkRequestPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type WorkRequestStatus =
  | 'SUBMITTED'
  | 'UNDER_ADMIN_REVIEW'
  | 'MORE_INFO_REQUIRED'
  | 'APPROVED'
  | 'REJECTED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'ON_HOLD'
  | 'BLOCKED'
  | 'UNDER_REVIEW'
  | 'COMPLETED';

export type CommentVisibility = 'CUSTOMER_VISIBLE' | 'INTERNAL_ONLY';

export interface WorkRequestRecord {
  id: string;
  requestCode: string;
  tenantId: string;
  createdByUserId: string;
  workflowKey: string;
  title: string;
  description: string;
  category: string;
  priority: WorkRequestPriority;
  status: WorkRequestStatus;
  dueDate: string | null;
  assignedToUserId: string | null;
  assignedToName: string | null;
  rejectionReason: string | null;
  clarificationNote: string | null;
  jiraIssueId: string | null;
  jiraIssueKey: string | null;
  jiraProjectKey: string | null;
  jiraLastSyncedAt: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface WorkRequestStatusHistoryRecord {
  id: string;
  workRequestId: string;
  tenantId: string;
  fromStatus: WorkRequestStatus | null;
  toStatus: WorkRequestStatus;
  actorUserId: string;
  actorRole: string;
  reason: string | null;
  source: 'CUSTOMER' | 'ADMIN' | 'JIRA_WEBHOOK' | 'SYSTEM';
  createdAt: string;
}

export interface WorkRequestCommentRecord {
  id: string;
  workRequestId: string;
  tenantId: string;
  authorUserId: string;
  authorRole: string;
  visibility: CommentVisibility;
  body: string;
  jiraCommentId: string | null;
  createdAt: string;
}

export interface WorkRequestAttachmentRecord {
  id: string;
  workRequestId: string;
  tenantId: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  contentBase64: string | null;
  uploadedByUserId: string;
  jiraAttachmentId: string | null;
  createdAt: string;
}

export interface WorkflowNotificationRecord {
  id: string;
  recipientScope: 'CUSTOMER' | 'ADMIN';
  tenantId: string;
  workRequestId: string | null;
  eventKey: string;
  dedupeKey: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export const STANDARD_WORKFLOW_STAGES: WorkRequestStatus[] = [
  'SUBMITTED',
  'UNDER_ADMIN_REVIEW',
  'MORE_INFO_REQUIRED',
  'APPROVED',
  'REJECTED',
  'ASSIGNED',
  'IN_PROGRESS',
  'ON_HOLD',
  'BLOCKED',
  'UNDER_REVIEW',
  'COMPLETED',
];

export const ALLOWED_TRANSITIONS: Record<
  WorkRequestStatus,
  Array<{ to: WorkRequestStatus; roles: Array<'CUSTOMER' | 'ADMIN' | 'JIRA_WEBHOOK'>; requiresReason?: boolean }>
> = {
  SUBMITTED: [
    { to: 'UNDER_ADMIN_REVIEW', roles: ['ADMIN'] },
    { to: 'APPROVED', roles: ['ADMIN'] },
    { to: 'REJECTED', roles: ['ADMIN'], requiresReason: true },
    { to: 'MORE_INFO_REQUIRED', roles: ['ADMIN'], requiresReason: true },
  ],
  UNDER_ADMIN_REVIEW: [
    { to: 'MORE_INFO_REQUIRED', roles: ['ADMIN'], requiresReason: true },
    { to: 'APPROVED', roles: ['ADMIN'] },
    { to: 'REJECTED', roles: ['ADMIN'], requiresReason: true },
  ],
  MORE_INFO_REQUIRED: [
    { to: 'UNDER_ADMIN_REVIEW', roles: ['CUSTOMER', 'ADMIN'] },
    { to: 'REJECTED', roles: ['ADMIN'], requiresReason: true },
  ],
  APPROVED: [
    { to: 'ASSIGNED', roles: ['ADMIN'] },
    { to: 'IN_PROGRESS', roles: ['ADMIN', 'JIRA_WEBHOOK'] },
    { to: 'ON_HOLD', roles: ['ADMIN', 'JIRA_WEBHOOK'] },
    { to: 'UNDER_REVIEW', roles: ['ADMIN', 'JIRA_WEBHOOK'] },
  ],
  REJECTED: [
    { to: 'UNDER_ADMIN_REVIEW', roles: ['ADMIN', 'CUSTOMER'] }, // Reopen
  ],
  ASSIGNED: [
    { to: 'IN_PROGRESS', roles: ['ADMIN', 'JIRA_WEBHOOK'] },
    { to: 'ON_HOLD', roles: ['ADMIN', 'JIRA_WEBHOOK'] },
    { to: 'BLOCKED', roles: ['ADMIN', 'JIRA_WEBHOOK'] },
    { to: 'UNDER_REVIEW', roles: ['ADMIN', 'JIRA_WEBHOOK'] },
  ],
  IN_PROGRESS: [
    { to: 'ON_HOLD', roles: ['ADMIN', 'JIRA_WEBHOOK'] },
    { to: 'BLOCKED', roles: ['ADMIN', 'JIRA_WEBHOOK'] },
    { to: 'UNDER_REVIEW', roles: ['ADMIN', 'JIRA_WEBHOOK'] },
  ],
  ON_HOLD: [
    { to: 'IN_PROGRESS', roles: ['ADMIN', 'JIRA_WEBHOOK'] },
    { to: 'BLOCKED', roles: ['ADMIN', 'JIRA_WEBHOOK'] },
    { to: 'UNDER_REVIEW', roles: ['ADMIN', 'JIRA_WEBHOOK'] },
  ],
  BLOCKED: [
    { to: 'IN_PROGRESS', roles: ['ADMIN', 'JIRA_WEBHOOK'] },
    { to: 'ON_HOLD', roles: ['ADMIN', 'JIRA_WEBHOOK'] },
    { to: 'UNDER_REVIEW', roles: ['ADMIN', 'JIRA_WEBHOOK'] },
  ],
  UNDER_REVIEW: [
    { to: 'COMPLETED', roles: ['ADMIN'] }, // Final completion requires explicit Admin approval (never JIRA_WEBHOOK)
    { to: 'IN_PROGRESS', roles: ['ADMIN', 'JIRA_WEBHOOK'] }, // Return for changes
  ],
  COMPLETED: [
    { to: 'UNDER_ADMIN_REVIEW', roles: ['ADMIN'] }, // Reopen
  ],
};

const MAX_ATTACHMENT_BYTES = 2 * 1024 * 1024; // 2 MB per attachment
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'text/csv',
  'application/json',
  'image/png',
  'image/jpeg',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

// In-memory stores (used when Supabase is unconfigured in local/test runs)
const memRequests = new Map<string, WorkRequestRecord>();
const memHistory: WorkRequestStatusHistoryRecord[] = [];
const memComments: WorkRequestCommentRecord[] = [];
const memAttachments: WorkRequestAttachmentRecord[] = [];
const memNotifications: WorkflowNotificationRecord[] = [];
let seqCounter = 1;

export function clearWorkflowMemoryStoresForTest(): void {
  memRequests.clear();
  memHistory.length = 0;
  memComments.length = 0;
  memAttachments.length = 0;
  memNotifications.length = 0;
  seqCounter = 1;
}

function mapDbRequest(r: any): WorkRequestRecord {
  return {
    id: r.id,
    requestCode: r.request_code,
    tenantId: r.tenant_id,
    createdByUserId: r.created_by_user_id,
    workflowKey: r.workflow_key || 'standard_v1',
    title: r.title,
    description: r.description,
    category: r.category || 'General',
    priority: (r.priority || 'MEDIUM') as WorkRequestPriority,
    status: (r.status || 'SUBMITTED') as WorkRequestStatus,
    dueDate: r.due_date || null,
    assignedToUserId: r.assigned_to_user_id || null,
    assignedToName: r.assigned_to_name || null,
    rejectionReason: r.rejection_reason || null,
    clarificationNote: r.clarification_note || null,
    jiraIssueId: r.jira_issue_id || null,
    jiraIssueKey: r.jira_issue_key || null,
    jiraProjectKey: r.jira_project_key || null,
    jiraLastSyncedAt: r.jira_last_synced_at || null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    completedAt: r.completed_at || null,
  };
}

export async function createWorkflowNotification(input: {
  recipientScope: 'CUSTOMER' | 'ADMIN';
  tenantId: string;
  workRequestId: string | null;
  eventKey: string;
  dedupeKey: string;
  title: string;
  message: string;
}): Promise<WorkflowNotificationRecord | null> {
  if (memNotifications.some((n) => n.dedupeKey === input.dedupeKey)) {
    return null;
  }
  const nowIso = new Date().toISOString();
  const rec: WorkflowNotificationRecord = {
    id: crypto.randomUUID(),
    recipientScope: input.recipientScope,
    tenantId: input.tenantId,
    workRequestId: input.workRequestId,
    eventKey: input.eventKey,
    dedupeKey: input.dedupeKey,
    title: input.title,
    message: input.message,
    isRead: false,
    createdAt: nowIso,
  };

  if (isSupabaseConfigured()) {
    const res = await sbInsert<any[]>('workflow_notifications', {
      recipient_scope: rec.recipientScope,
      tenant_id: rec.tenantId,
      work_request_id: rec.workRequestId,
      event_key: rec.eventKey,
      dedupe_key: rec.dedupeKey,
      title: rec.title,
      message: rec.message,
      is_read: false,
      created_at: nowIso,
    });
    if (!res.ok) {
      // Unique violation (409) means duplicate prevented
      return null;
    }
    const row = Array.isArray(res.data) ? res.data[0] : null;
    if (row) rec.id = row.id;
  } else {
    memNotifications.unshift(rec);
  }
  return rec;
}

export async function listWorkflowNotifications(params: {
  recipientScope: 'CUSTOMER' | 'ADMIN';
  tenantId?: string;
}): Promise<WorkflowNotificationRecord[]> {
  if (isSupabaseConfigured()) {
    const filter =
      params.recipientScope === 'CUSTOMER' && params.tenantId
        ? `?recipient_scope=eq.CUSTOMER&tenant_id=eq.${encodeURIComponent(params.tenantId)}&order=created_at.desc&limit=50`
        : `?recipient_scope=eq.${params.recipientScope}&order=created_at.desc&limit=50`;
    const res = await sbSelect<any[]>('workflow_notifications', filter);
    if (res.ok && Array.isArray(res.data)) {
      return res.data.map((r) => ({
        id: r.id,
        recipientScope: r.recipient_scope,
        tenantId: r.tenant_id,
        workRequestId: r.work_request_id || null,
        eventKey: r.event_key,
        dedupeKey: r.dedupe_key,
        title: r.title,
        message: r.message,
        isRead: Boolean(r.is_read),
        createdAt: r.created_at,
      }));
    }
  }
  return memNotifications
    .filter((n) => {
      if (n.recipientScope !== params.recipientScope) return false;
      if (params.recipientScope === 'CUSTOMER' && n.tenantId !== params.tenantId) return false;
      return true;
    })
    .slice(0, 50);
}

export async function markNotificationRead(params: {
  id: string;
  recipientScope: 'CUSTOMER' | 'ADMIN';
  tenantId?: string;
}): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const filter =
      params.recipientScope === 'CUSTOMER' && params.tenantId
        ? `?id=eq.${encodeURIComponent(params.id)}&recipient_scope=eq.CUSTOMER&tenant_id=eq.${encodeURIComponent(params.tenantId)}`
        : `?id=eq.${encodeURIComponent(params.id)}&recipient_scope=eq.${params.recipientScope}`;
    const res = await sbUpdate('workflow_notifications', filter, { is_read: true });
    return res.ok;
  }
  const found = memNotifications.find(
    (n) =>
      n.id === params.id &&
      n.recipientScope === params.recipientScope &&
      (params.recipientScope !== 'CUSTOMER' || n.tenantId === params.tenantId)
  );
  if (!found) return false;
  found.isRead = true;
  return true;
}

export async function createWorkRequest(input: {
  tenantId: string;
  userId: string;
  title: string;
  description: string;
  category?: string;
  priority?: WorkRequestPriority;
  dueDate?: string | null;
}): Promise<{ ok: true; request: WorkRequestRecord } | { ok: false; status: number; error: string }> {
  const title = String(input.title || '').trim();
  const description = String(input.description || '').trim();
  if (title.length < 3 || title.length > 200) {
    return { ok: false, status: 400, error: 'Title must be between 3 and 200 characters.' };
  }
  if (description.length < 5 || description.length > 10000) {
    return { ok: false, status: 400, error: 'Description must be between 5 and 10,000 characters.' };
  }

  const priority: WorkRequestPriority = (['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(String(input.priority || '').toUpperCase())
    ? String(input.priority).toUpperCase()
    : 'MEDIUM') as WorkRequestPriority;
  const category = String(input.category || 'General').trim().slice(0, 60) || 'General';
  const dueDate = input.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(input.dueDate) ? input.dueDate : null;
  const nowIso = new Date().toISOString();
  const code = `PM-REQ-${String(seqCounter++).padStart(4, '0')}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  const rec: WorkRequestRecord = {
    id: crypto.randomUUID(),
    requestCode: code,
    tenantId: input.tenantId,
    createdByUserId: input.userId,
    workflowKey: 'standard_v1',
    title,
    description,
    category,
    priority,
    status: 'SUBMITTED',
    dueDate,
    assignedToUserId: null,
    assignedToName: null,
    rejectionReason: null,
    clarificationNote: null,
    jiraIssueId: null,
    jiraIssueKey: null,
    jiraProjectKey: null,
    jiraLastSyncedAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    completedAt: null,
  };

  if (isSupabaseConfigured()) {
    const dbRes = await sbInsert<any[]>('work_requests', {
      request_code: rec.requestCode,
      tenant_id: rec.tenantId,
      created_by_user_id: rec.createdByUserId,
      workflow_key: rec.workflowKey,
      title: rec.title,
      description: rec.description,
      category: rec.category,
      priority: rec.priority,
      status: rec.status,
      due_date: rec.dueDate,
      created_at: nowIso,
      updated_at: nowIso,
    });
    if (!dbRes.ok || !Array.isArray(dbRes.data) || !dbRes.data[0]) {
      return { ok: false, status: 500, error: dbRes.error || 'Failed to persist work request.' };
    }
    Object.assign(rec, mapDbRequest(dbRes.data[0]));

    await sbInsert('work_request_status_history', {
      work_request_id: rec.id,
      tenant_id: rec.tenantId,
      from_status: null,
      to_status: 'SUBMITTED',
      actor_user_id: input.userId,
      actor_role: 'CUSTOMER',
      reason: 'Customer submitted work request.',
      source: 'CUSTOMER',
      created_at: nowIso,
    }).catch(() => {});
  } else {
    memRequests.set(rec.id, rec);
    memHistory.push({
      id: crypto.randomUUID(),
      workRequestId: rec.id,
      tenantId: rec.tenantId,
      fromStatus: null,
      toStatus: 'SUBMITTED',
      actorUserId: input.userId,
      actorRole: 'CUSTOMER',
      reason: 'Customer submitted work request.',
      source: 'CUSTOMER',
      createdAt: nowIso,
    });
  }

  await createWorkflowNotification({
    recipientScope: 'ADMIN',
    tenantId: rec.tenantId,
    workRequestId: rec.id,
    eventKey: 'REQUEST_SUBMITTED',
    dedupeKey: `req_submitted:${rec.id}`,
    title: `New Work Request ${rec.requestCode}`,
    message: `${rec.tenantId} submitted "${rec.title}" (${rec.priority}).`,
  });

  return { ok: true, request: rec };
}

export async function listWorkRequests(params: {
  tenantId?: string; // Mandatory for customer; optional filter for admin
  status?: string;
  priority?: string;
}): Promise<WorkRequestRecord[]> {
  let rows: WorkRequestRecord[] = [];
  if (isSupabaseConfigured()) {
    const clauses: string[] = ['order=updated_at.desc', 'limit=200'];
    if (params.tenantId) clauses.push(`tenant_id=eq.${encodeURIComponent(params.tenantId)}`);
    if (params.status && params.status !== 'ALL') clauses.push(`status=eq.${encodeURIComponent(params.status)}`);
    if (params.priority && params.priority !== 'ALL') clauses.push(`priority=eq.${encodeURIComponent(params.priority)}`);
    const res = await sbSelect<any[]>('work_requests', `?${clauses.join('&')}`);
    if (res.ok && Array.isArray(res.data)) {
      rows = res.data.map(mapDbRequest);
    }
  } else {
    rows = Array.from(memRequests.values())
      .filter((r) => {
        if (params.tenantId && r.tenantId !== params.tenantId) return false;
        if (params.status && params.status !== 'ALL' && r.status !== params.status) return false;
        if (params.priority && params.priority !== 'ALL' && r.priority !== params.priority) return false;
        return true;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  return rows;
}

export async function getWorkRequestById(params: {
  id: string;
  tenantId?: string; // When provided, strictly enforces tenant ownership
}): Promise<WorkRequestRecord | null> {
  if (isSupabaseConfigured()) {
    const filter = params.tenantId
      ? `?id=eq.${encodeURIComponent(params.id)}&tenant_id=eq.${encodeURIComponent(params.tenantId)}&limit=1`
      : `?id=eq.${encodeURIComponent(params.id)}&limit=1`;
    const res = await sbSelect<any[]>('work_requests', filter);
    if (res.ok && Array.isArray(res.data) && res.data[0]) {
      return mapDbRequest(res.data[0]);
    }
    return null;
  }
  const found = memRequests.get(params.id) || null;
  if (!found) return null;
  if (params.tenantId && found.tenantId !== params.tenantId) return null;
  return found;
}

export async function getWorkRequestDetail(params: {
  id: string;
  actorScope: 'CUSTOMER' | 'ADMIN';
  tenantId?: string;
}) {
  const req = await getWorkRequestById({
    id: params.id,
    tenantId: params.actorScope === 'CUSTOMER' ? params.tenantId : undefined,
  });
  if (!req) return null;

  let history: WorkRequestStatusHistoryRecord[] = [];
  let comments: WorkRequestCommentRecord[] = [];
  let attachments: Array<Omit<WorkRequestAttachmentRecord, 'contentBase64'>> = [];

  if (isSupabaseConfigured()) {
    const [hRes, cRes, aRes] = await Promise.all([
      sbSelect<any[]>('work_request_status_history', `?work_request_id=eq.${encodeURIComponent(req.id)}&order=created_at.asc`),
      sbSelect<any[]>(
        'work_request_comments',
        `?work_request_id=eq.${encodeURIComponent(req.id)}${params.actorScope === 'CUSTOMER' ? '&visibility=eq.CUSTOMER_VISIBLE' : ''}&order=created_at.asc`
      ),
      sbSelect<any[]>(
        'work_request_attachments',
        `?work_request_id=eq.${encodeURIComponent(req.id)}&select=id,work_request_id,tenant_id,filename,mime_type,size_bytes,uploaded_by_user_id,jira_attachment_id,created_at&order=created_at.asc`
      ),
    ]);
    if (hRes.ok && Array.isArray(hRes.data)) {
      history = hRes.data.map((h) => ({
        id: h.id,
        workRequestId: h.work_request_id,
        tenantId: h.tenant_id,
        fromStatus: h.from_status,
        toStatus: h.to_status,
        actorUserId: h.actor_user_id,
        actorRole: h.actor_role,
        reason: h.reason,
        source: h.source,
        createdAt: h.created_at,
      }));
    }
    if (cRes.ok && Array.isArray(cRes.data)) {
      comments = cRes.data.map((c) => ({
        id: c.id,
        workRequestId: c.work_request_id,
        tenantId: c.tenant_id,
        authorUserId: c.author_user_id,
        authorRole: c.author_role,
        visibility: c.visibility,
        body: c.body,
        jiraCommentId: c.jira_comment_id,
        createdAt: c.created_at,
      }));
    }
    if (aRes.ok && Array.isArray(aRes.data)) {
      attachments = aRes.data.map((a) => ({
        id: a.id,
        workRequestId: a.work_request_id,
        tenantId: a.tenant_id,
        filename: a.filename,
        mimeType: a.mime_type,
        sizeBytes: a.size_bytes,
        uploadedByUserId: a.uploaded_by_user_id,
        jiraAttachmentId: a.jira_attachment_id,
        createdAt: a.created_at,
      }));
    }
  } else {
    history = memHistory.filter((h) => h.workRequestId === req.id);
    comments = memComments.filter(
      (c) => c.workRequestId === req.id && (params.actorScope === 'ADMIN' || c.visibility === 'CUSTOMER_VISIBLE')
    );
    attachments = memAttachments
      .filter((a) => a.workRequestId === req.id)
      .map(({ contentBase64: _drop, ...rest }) => rest);
  }

  // Never expose internal Jira metadata/IDs beyond safe customer fields
  const safeRequest =
    params.actorScope === 'CUSTOMER'
      ? {
          ...req,
          jiraIssueId: null,
          jiraIssueKey: null,
          jiraProjectKey: null,
        }
      : req;

  return { request: safeRequest, history, comments, attachments };
}

export async function transitionWorkRequest(params: {
  id: string;
  toStatus: WorkRequestStatus;
  actorScope: 'CUSTOMER' | 'ADMIN' | 'JIRA_WEBHOOK';
  actorUserId: string;
  actorRole: string;
  tenantId?: string;
  reason?: string;
  assignedToUserId?: string | null;
  assignedToName?: string | null;
  priority?: WorkRequestPriority;
  dueDate?: string | null;
}): Promise<{ ok: true; request: WorkRequestRecord } | { ok: false; status: number; error: string }> {
  const existing = await getWorkRequestById({
    id: params.id,
    tenantId: params.actorScope === 'CUSTOMER' ? params.tenantId : undefined,
  });
  if (!existing) {
    return { ok: false, status: 404, error: 'Work request not found.' };
  }

  if (existing.status === params.toStatus) {
    return { ok: true, request: existing };
  }

  const rule = (ALLOWED_TRANSITIONS[existing.status] || []).find(
    (t) => t.to === params.toStatus && t.roles.includes(params.actorScope)
  );
  if (!rule) {
    return {
      ok: false,
      status: 403,
      error: `Transition ${existing.status} -> ${params.toStatus} is not permitted for ${params.actorScope}.`,
    };
  }

  const reason = String(params.reason || '').trim();
  if (rule.requiresReason && !reason) {
    return { ok: false, status: 400, error: `A reason is required when moving to ${params.toStatus}.` };
  }

  const nowIso = new Date().toISOString();
  const patch: Record<string, unknown> = {
    status: params.toStatus,
    updated_at: nowIso,
  };
  if (params.toStatus === 'REJECTED') patch.rejection_reason = reason;
  if (params.toStatus === 'MORE_INFO_REQUIRED') patch.clarification_note = reason;
  if (params.assignedToUserId !== undefined) patch.assigned_to_user_id = params.assignedToUserId;
  if (params.assignedToName !== undefined) patch.assigned_to_name = params.assignedToName;
  if (params.priority) patch.priority = params.priority;
  if (params.dueDate !== undefined) patch.due_date = params.dueDate;
  if (params.toStatus === 'COMPLETED') patch.completed_at = nowIso;

  if (isSupabaseConfigured()) {
    const upd = await sbUpdate<any[]>('work_requests', `?id=eq.${encodeURIComponent(existing.id)}`, patch);
    if (!upd.ok) {
      return { ok: false, status: 500, error: upd.error || 'Failed to update work request.' };
    }
    await sbInsert('work_request_status_history', {
      work_request_id: existing.id,
      tenant_id: existing.tenantId,
      from_status: existing.status,
      to_status: params.toStatus,
      actor_user_id: params.actorUserId,
      actor_role: params.actorRole,
      reason: reason || null,
      source: params.actorScope,
      created_at: nowIso,
    }).catch(() => {});
  } else {
    existing.status = params.toStatus;
    existing.updatedAt = nowIso;
    if (params.toStatus === 'REJECTED') existing.rejectionReason = reason;
    if (params.toStatus === 'MORE_INFO_REQUIRED') existing.clarificationNote = reason;
    if (params.assignedToUserId !== undefined) existing.assignedToUserId = params.assignedToUserId;
    if (params.assignedToName !== undefined) existing.assignedToName = params.assignedToName;
    if (params.priority) existing.priority = params.priority;
    if (params.dueDate !== undefined) existing.dueDate = params.dueDate;
    if (params.toStatus === 'COMPLETED') existing.completedAt = nowIso;
    memHistory.push({
      id: crypto.randomUUID(),
      workRequestId: existing.id,
      tenantId: existing.tenantId,
      fromStatus: existing.status,
      toStatus: params.toStatus,
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      reason: reason || null,
      source: params.actorScope,
      createdAt: nowIso,
    });
  }

  // Trigger deduplicated notifications for key workflow events
  const notifMap: Partial<Record<WorkRequestStatus, { scope: 'CUSTOMER' | 'ADMIN'; title: string; msg: string }>> = {
    APPROVED: { scope: 'CUSTOMER', title: `Request ${existing.requestCode} Approved`, msg: `"${existing.title}" has been approved by ProfitMachines.` },
    REJECTED: { scope: 'CUSTOMER', title: `Request ${existing.requestCode} Rejected`, msg: `"${existing.title}" was rejected: ${reason}` },
    MORE_INFO_REQUIRED: { scope: 'CUSTOMER', title: `Clarification Needed: ${existing.requestCode}`, msg: reason },
    ASSIGNED: { scope: 'CUSTOMER', title: `Work Assigned: ${existing.requestCode}`, msg: `"${existing.title}" has been assigned to our delivery team.` },
    IN_PROGRESS: { scope: 'CUSTOMER', title: `Work Started: ${existing.requestCode}`, msg: `Work is now in progress on "${existing.title}".` },
    BLOCKED: { scope: 'CUSTOMER', title: `Work Blocked: ${existing.requestCode}`, msg: `"${existing.title}" is currently blocked.` },
    UNDER_REVIEW: { scope: 'ADMIN', title: `Ready for Final Review: ${existing.requestCode}`, msg: `"${existing.title}" is ready for Admin completion approval.` },
    COMPLETED: { scope: 'CUSTOMER', title: `Work Completed: ${existing.requestCode}`, msg: `"${existing.title}" has been completed and approved.` },
  };
  const n = notifMap[params.toStatus];
  if (n) {
    await createWorkflowNotification({
      recipientScope: n.scope,
      tenantId: existing.tenantId,
      workRequestId: existing.id,
      eventKey: `STATUS_${params.toStatus}`,
      dedupeKey: `status:${existing.id}:${params.toStatus}:${nowIso.slice(0, 16)}`,
      title: n.title,
      message: n.msg,
    });
  }

  const updated = await getWorkRequestById({ id: existing.id });
  return { ok: true, request: updated || existing };
}

export async function addWorkRequestComment(params: {
  workRequestId: string;
  actorScope: 'CUSTOMER' | 'ADMIN' | 'JIRA_WEBHOOK';
  actorUserId: string;
  actorRole: string;
  tenantId?: string;
  body: string;
  visibility?: CommentVisibility;
  jiraCommentId?: string | null;
}): Promise<{ ok: true; comment: WorkRequestCommentRecord } | { ok: false; status: number; error: string }> {
  const req = await getWorkRequestById({
    id: params.workRequestId,
    tenantId: params.actorScope === 'CUSTOMER' ? params.tenantId : undefined,
  });
  if (!req) {
    return { ok: false, status: 404, error: 'Work request not found.' };
  }
  const body = String(params.body || '').trim();
  if (!body || body.length > 5000) {
    return { ok: false, status: 400, error: 'Comment body must be between 1 and 5,000 characters.' };
  }

  // Customers can ONLY post CUSTOMER_VISIBLE comments
  const visibility: CommentVisibility =
    params.actorScope === 'CUSTOMER' ? 'CUSTOMER_VISIBLE' : params.visibility || 'CUSTOMER_VISIBLE';
  const nowIso = new Date().toISOString();

  if (params.jiraCommentId) {
    const dup = memComments.find(
      (c) => c.workRequestId === req.id && c.jiraCommentId === params.jiraCommentId
    );
    if (dup) return { ok: true, comment: dup };
  }

  const rec: WorkRequestCommentRecord = {
    id: crypto.randomUUID(),
    workRequestId: req.id,
    tenantId: req.tenantId,
    authorUserId: params.actorUserId,
    authorRole: params.actorRole,
    visibility,
    body,
    jiraCommentId: params.jiraCommentId || null,
    createdAt: nowIso,
  };

  if (isSupabaseConfigured()) {
    const res = await sbInsert<any[]>('work_request_comments', {
      work_request_id: rec.workRequestId,
      tenant_id: rec.tenantId,
      author_user_id: rec.authorUserId,
      author_role: rec.authorRole,
      visibility: rec.visibility,
      body: rec.body,
      jira_comment_id: rec.jiraCommentId,
      created_at: nowIso,
    });
    if (!res.ok || !Array.isArray(res.data) || !res.data[0]) {
      return { ok: false, status: 500, error: res.error || 'Failed to save comment.' };
    }
    rec.id = res.data[0].id;
  } else {
    memComments.push(rec);
  }

  return { ok: true, comment: rec };
}

export async function addWorkRequestAttachment(params: {
  workRequestId: string;
  actorScope: 'CUSTOMER' | 'ADMIN';
  actorUserId: string;
  tenantId?: string;
  filename: string;
  mimeType: string;
  contentBase64: string;
}): Promise<{ ok: true; attachment: Omit<WorkRequestAttachmentRecord, 'contentBase64'> } | { ok: false; status: number; error: string }> {
  const req = await getWorkRequestById({
    id: params.workRequestId,
    tenantId: params.actorScope === 'CUSTOMER' ? params.tenantId : undefined,
  });
  if (!req) {
    return { ok: false, status: 404, error: 'Work request not found.' };
  }

  const filename = String(params.filename || '').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  const mimeType = String(params.mimeType || 'application/octet-stream').trim();
  if (!filename) {
    return { ok: false, status: 400, error: 'Valid filename is required.' };
  }
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return { ok: false, status: 400, error: `Unsupported attachment file type: ${mimeType}` };
  }

  const buf = Buffer.from(String(params.contentBase64 || ''), 'base64');
  if (buf.length === 0 || buf.length > MAX_ATTACHMENT_BYTES) {
    return { ok: false, status: 400, error: 'Attachment must be between 1 byte and 2 MB.' };
  }

  const nowIso = new Date().toISOString();
  const rec: WorkRequestAttachmentRecord = {
    id: crypto.randomUUID(),
    workRequestId: req.id,
    tenantId: req.tenantId,
    filename,
    mimeType,
    sizeBytes: buf.length,
    contentBase64: params.contentBase64,
    uploadedByUserId: params.actorUserId,
    jiraAttachmentId: null,
    createdAt: nowIso,
  };

  if (isSupabaseConfigured()) {
    const res = await sbInsert<any[]>('work_request_attachments', {
      work_request_id: rec.workRequestId,
      tenant_id: rec.tenantId,
      filename: rec.filename,
      mime_type: rec.mimeType,
      size_bytes: rec.sizeBytes,
      content_base64: rec.contentBase64,
      uploaded_by_user_id: rec.uploadedByUserId,
      created_at: nowIso,
    });
    if (!res.ok || !Array.isArray(res.data) || !res.data[0]) {
      return { ok: false, status: 500, error: res.error || 'Failed to save attachment.' };
    }
    rec.id = res.data[0].id;
  } else {
    memAttachments.push(rec);
  }

  const { contentBase64: _drop, ...safe } = rec;
  return { ok: true, attachment: safe };
}

export async function getWorkRequestAttachmentForDownload(params: {
  attachmentId: string;
  actorScope: 'CUSTOMER' | 'ADMIN';
  tenantId?: string;
}): Promise<WorkRequestAttachmentRecord | null> {
  if (isSupabaseConfigured()) {
    const filter =
      params.actorScope === 'CUSTOMER' && params.tenantId
        ? `?id=eq.${encodeURIComponent(params.attachmentId)}&tenant_id=eq.${encodeURIComponent(params.tenantId)}&limit=1`
        : `?id=eq.${encodeURIComponent(params.attachmentId)}&limit=1`;
    const res = await sbSelect<any[]>('work_request_attachments', filter);
    if (res.ok && Array.isArray(res.data) && res.data[0]) {
      const a = res.data[0];
      return {
        id: a.id,
        workRequestId: a.work_request_id,
        tenantId: a.tenant_id,
        filename: a.filename,
        mimeType: a.mime_type,
        sizeBytes: a.size_bytes,
        contentBase64: a.content_base64,
        uploadedByUserId: a.uploaded_by_user_id,
        jiraAttachmentId: a.jira_attachment_id,
        createdAt: a.created_at,
      };
    }
    return null;
  }
  const found = memAttachments.find((a) => a.id === params.attachmentId) || null;
  if (!found) return null;
  if (params.actorScope === 'CUSTOMER' && found.tenantId !== params.tenantId) return null;
  return found;
}

export async function linkJiraIssueToRequest(params: {
  workRequestId: string;
  jiraIssueId: string;
  jiraIssueKey: string;
  jiraProjectKey: string;
}): Promise<void> {
  const nowIso = new Date().toISOString();
  if (isSupabaseConfigured()) {
    await sbUpdate('work_requests', `?id=eq.${encodeURIComponent(params.workRequestId)}`, {
      jira_issue_id: params.jiraIssueId,
      jira_issue_key: params.jiraIssueKey,
      jira_project_key: params.jiraProjectKey,
      jira_last_synced_at: nowIso,
      updated_at: nowIso,
    });
  } else {
    const req = memRequests.get(params.workRequestId);
    if (req) {
      req.jiraIssueId = params.jiraIssueId;
      req.jiraIssueKey = params.jiraIssueKey;
      req.jiraProjectKey = params.jiraProjectKey;
      req.jiraLastSyncedAt = nowIso;
      req.updatedAt = nowIso;
    }
  }
}

export async function findWorkRequestByJiraKey(jiraIssueKey: string): Promise<WorkRequestRecord | null> {
  if (isSupabaseConfigured()) {
    const res = await sbSelect<any[]>(
      'work_requests',
      `?jira_issue_key=eq.${encodeURIComponent(jiraIssueKey)}&limit=1`
    );
    if (res.ok && Array.isArray(res.data) && res.data[0]) {
      return mapDbRequest(res.data[0]);
    }
    return null;
  }
  for (const r of memRequests.values()) {
    if (r.jiraIssueKey === jiraIssueKey) return r;
  }
  return null;
}

export async function checkOverdueWorkRequests(): Promise<number> {
  const today = new Date().toISOString().slice(0, 10);
  const all = await listWorkRequests({});
  let count = 0;
  for (const r of all) {
    if (!r.dueDate || r.status === 'COMPLETED' || r.status === 'REJECTED') continue;
    if (r.dueDate < today) {
      count++;
      await createWorkflowNotification({
        recipientScope: 'ADMIN',
        tenantId: r.tenantId,
        workRequestId: r.id,
        eventKey: 'REQUEST_OVERDUE',
        dedupeKey: `overdue:${r.id}:${today}`,
        title: `Overdue Request: ${r.requestCode}`,
        message: `"${r.title}" was due ${r.dueDate} and is currently ${r.status}.`,
      });
    }
  }
  return count;
}

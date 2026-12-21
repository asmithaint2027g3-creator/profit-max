import crypto from 'node:crypto';
import { decryptTokenPayload, encryptTokenPayload } from '../customer-handlers/tokenCrypto.js';
import { getRedisClient } from '../redis.js';
import { isSupabaseConfigured, sbInsert, sbSelect, sbUpsert } from '../supabase-admin.js';
import {
  addWorkRequestComment,
  createWorkflowNotification,
  findWorkRequestByJiraKey,
  getWorkRequestById,
  linkJiraIssueToRequest,
  transitionWorkRequest,
  type WorkRequestStatus,
} from './workflowEngine.js';
import {
  getInstanceTaskById,
  getWorkflowInstanceDetail,
  handleJiraTaskStatusSync,
  linkTaskToJiraIssue,
  prepareEligibleJiraTasksForInstance,
  setTaskJiraSyncStatus,
} from './businessWorkflowEngine.js';

export type FetchLike = typeof fetch;

export const DEFAULT_JIRA_STATUS_MAPPINGS: Record<string, WorkRequestStatus> = {
  'to do': 'ASSIGNED',
  backlog: 'ASSIGNED',
  'in progress': 'IN_PROGRESS',
  'on hold': 'ON_HOLD',
  blocked: 'BLOCKED',
  'in review': 'UNDER_REVIEW',
  // Critical rule: Jira Done -> UNDER_REVIEW so Admin preserves final approval before COMPLETED
  done: 'UNDER_REVIEW',
};

export interface StoredJiraAdminTokens {
  access_token: string;
  refresh_token?: string;
  expiry_date: number;
  scope?: string;
}

export interface JiraAdminConnectionState {
  connectionStatus: 'DISCONNECTED' | 'CONNECTED' | 'RECONNECT_REQUIRED' | 'ERROR';
  credentialsConfigured: boolean;
  missingEnvVars: string[];
  connectedByUserId: string | null;
  cloudId: string | null;
  siteName: string | null;
  siteUrl: string | null;
  selectedProjectKey: string | null;
  selectedProjectName: string | null;
  selectedIssueTypeId: string | null;
  selectedIssueTypeName: string | null;
  statusMappings: Record<string, WorkRequestStatus>;
  lastSyncAt: string | null;
  lastError: string | null;
  encryptedTokens: string | null;
}

export interface JiraSyncEventRecord {
  id: string;
  workRequestId: string | null;
  jiraIssueKey: string | null;
  eventType: string;
  idempotencyKey: string;
  status: 'SUCCESS' | 'FAILED' | 'SKIPPED';
  payloadSummary: Record<string, unknown>;
  errorMessage: string | null;
  attempts: number;
  createdAt: string;
}

const JIRA_STATE_TTL_SECONDS = 600;
const memJiraStates = new Map<string, { state: string; adminUserId: string; expiresAt: number }>();
let memJiraConn: JiraAdminConnectionState | null = null;
const memJiraEvents: JiraSyncEventRecord[] = [];
let jiraRefreshLock: Promise<{ ok: true; accessToken: string } | { ok: false; error: string }> | null = null;

export function clearJiraMemoryStoresForTest(): void {
  memJiraStates.clear();
  memJiraConn = null;
  memJiraEvents.length = 0;
  jiraRefreshLock = null;
}

export function getJiraCredentialStatus(): { credentialsConfigured: boolean; missingEnvVars: string[] } {
  const required = ['JIRA_CLIENT_ID', 'JIRA_CLIENT_SECRET', 'JIRA_REDIRECT_URI', 'INTEGRATION_TOKEN_ENCRYPTION_KEY'];
  const missingEnvVars = required.filter((k) => !process.env[k]?.trim());
  return { credentialsConfigured: missingEnvVars.length === 0, missingEnvVars };
}

export async function createJiraAdminOAuthState(adminUserId: string): Promise<string> {
  const state = crypto.randomBytes(32).toString('base64url');
  const rec = { state, adminUserId, expiresAt: Date.now() + JIRA_STATE_TTL_SECONDS * 1000 };
  memJiraStates.set(state, rec);
  if (process.env.REDIS_URL) {
    try {
      const redis = await getRedisClient();
      await redis.set(`oauth_state:jira_admin:${state}`, JSON.stringify(rec), { EX: JIRA_STATE_TTL_SECONDS });
    } catch {
      // Memory fallback already set
    }
  }
  return state;
}

export async function consumeJiraAdminOAuthState(
  state: string,
  expectedAdminUserId: string
): Promise<{ valid: true } | { valid: false; reason: string }> {
  if (!state || state.length < 16) return { valid: false, reason: 'invalid_state' };
  let rec: { state: string; adminUserId: string; expiresAt: number } | null = null;
  if (process.env.REDIS_URL) {
    try {
      const redis = await getRedisClient();
      const raw = await redis.get(`oauth_state:jira_admin:${state}`);
      if (raw) {
        await redis.del(`oauth_state:jira_admin:${state}`);
        rec = JSON.parse(raw);
      }
    } catch {
      // Fall back to memory
    }
  }
  if (!rec) rec = memJiraStates.get(state) || null;
  memJiraStates.delete(state);

  if (!rec) return { valid: false, reason: 'state_not_found_or_replayed' };
  if (Date.now() > rec.expiresAt) return { valid: false, reason: 'state_expired' };
  if (rec.adminUserId !== expectedAdminUserId) return { valid: false, reason: 'admin_mismatch' };
  return { valid: true };
}

export function buildJiraAuthorizeUrl(state: string): { url: string | null; missingEnvVars: string[] } {
  const cred = getJiraCredentialStatus();
  if (!cred.credentialsConfigured) return { url: null, missingEnvVars: cred.missingEnvVars };
  const scopes = encodeURIComponent(
    'read:jira-work write:jira-work read:jira-user offline_access'
  );
  const url =
    `https://auth.atlassian.com/authorize?audience=api.atlassian.com` +
    `&client_id=${encodeURIComponent(process.env.JIRA_CLIENT_ID!)}` +
    `&scope=${scopes}` +
    `&redirect_uri=${encodeURIComponent(process.env.JIRA_REDIRECT_URI!)}` +
    `&state=${encodeURIComponent(state)}` +
    `&response_type=code&prompt=consent`;
  return { url, missingEnvVars: [] };
}

export async function exchangeJiraAuthCode(
  code: string,
  fetchImpl: FetchLike = fetch
): Promise<{ ok: true; tokens: StoredJiraAdminTokens; site?: { id: string; name: string; url: string } } | { ok: false; error: string }> {
  const cred = getJiraCredentialStatus();
  if (!cred.credentialsConfigured) {
    return { ok: false, error: `Missing Jira env vars: ${cred.missingEnvVars.join(', ')}` };
  }
  const tokenRes = await fetchImpl('https://auth.atlassian.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      client_id: process.env.JIRA_CLIENT_ID,
      client_secret: process.env.JIRA_CLIENT_SECRET,
      code,
      redirect_uri: process.env.JIRA_REDIRECT_URI,
    }),
  });
  const tokenJson: any = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenJson.access_token) {
    return { ok: false, error: tokenJson.error_description || tokenJson.error || `Jira OAuth error (${tokenRes.status})` };
  }

  let site: { id: string; name: string; url: string } | undefined;
  try {
    const resRes = await fetchImpl('https://api.atlassian.com/oauth/token/accessible-resources', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}`, Accept: 'application/json' },
    });
    const sites: any = await resRes.json().catch(() => []);
    if (Array.isArray(sites) && sites[0]?.id) {
      site = { id: String(sites[0].id), name: String(sites[0].name || 'Jira Site'), url: String(sites[0].url || '') };
    }
  } catch {
    // Site selection can be completed in settings
  }

  return {
    ok: true,
    tokens: {
      access_token: String(tokenJson.access_token),
      refresh_token: tokenJson.refresh_token ? String(tokenJson.refresh_token) : undefined,
      expiry_date: Date.now() + Number(tokenJson.expires_in || 3600) * 1000,
      scope: tokenJson.scope ? String(tokenJson.scope) : undefined,
    },
    site,
  };
}

export async function getJiraAdminConnectionState(): Promise<JiraAdminConnectionState> {
  const cred = getJiraCredentialStatus();
  if (isSupabaseConfigured()) {
    const res = await sbSelect<any[]>('jira_admin_connections', '?id=eq.official_jira&limit=1');
    if (res.ok && Array.isArray(res.data) && res.data[0]) {
      const r = res.data[0];
      return {
        connectionStatus: r.connection_status || 'DISCONNECTED',
        credentialsConfigured: cred.credentialsConfigured,
        missingEnvVars: cred.missingEnvVars,
        connectedByUserId: r.connected_by_user_id || null,
        cloudId: r.cloud_id || null,
        siteName: r.site_name || null,
        siteUrl: r.site_url || null,
        selectedProjectKey: r.selected_project_key || null,
        selectedProjectName: r.selected_project_name || null,
        selectedIssueTypeId: r.selected_issue_type_id || null,
        selectedIssueTypeName: r.selected_issue_type_name || null,
        statusMappings:
          r.status_mappings && Object.keys(r.status_mappings).length > 0
            ? r.status_mappings
            : { ...DEFAULT_JIRA_STATUS_MAPPINGS },
        lastSyncAt: r.last_sync_at || null,
        lastError: r.last_error || null,
        encryptedTokens: r.encrypted_tokens || null,
      };
    }
  }

  if (memJiraConn) {
    return { ...memJiraConn, credentialsConfigured: cred.credentialsConfigured, missingEnvVars: cred.missingEnvVars };
  }
  return {
    connectionStatus: 'DISCONNECTED',
    credentialsConfigured: cred.credentialsConfigured,
    missingEnvVars: cred.missingEnvVars,
    connectedByUserId: null,
    cloudId: null,
    siteName: null,
    siteUrl: null,
    selectedProjectKey: null,
    selectedProjectName: null,
    selectedIssueTypeId: null,
    selectedIssueTypeName: null,
    statusMappings: { ...DEFAULT_JIRA_STATUS_MAPPINGS },
    lastSyncAt: null,
    lastError: null,
    encryptedTokens: null,
  };
}

export async function saveJiraAdminConnection(params: {
  adminUserId: string;
  tokens?: StoredJiraAdminTokens;
  cloudId?: string | null;
  siteName?: string | null;
  siteUrl?: string | null;
  selectedProjectKey?: string | null;
  selectedProjectName?: string | null;
  selectedIssueTypeId?: string | null;
  selectedIssueTypeName?: string | null;
  statusMappings?: Record<string, WorkRequestStatus>;
  connectionStatus?: JiraAdminConnectionState['connectionStatus'];
  lastError?: string | null;
}): Promise<JiraAdminConnectionState> {
  const prev = await getJiraAdminConnectionState();
  let encryptedTokens = prev.encryptedTokens;
  if (params.tokens) {
    let merged = params.tokens;
    if (prev.encryptedTokens) {
      try {
        const old = decryptTokenPayload<StoredJiraAdminTokens>(prev.encryptedTokens);
        merged = { ...old, ...params.tokens, refresh_token: params.tokens.refresh_token || old.refresh_token };
      } catch {
        // Ignore corrupt previous token
      }
    }
    encryptedTokens = encryptTokenPayload(merged);
  }

  const next: JiraAdminConnectionState = {
    ...prev,
    connectionStatus: params.connectionStatus || (encryptedTokens ? 'CONNECTED' : prev.connectionStatus),
    connectedByUserId: params.adminUserId || prev.connectedByUserId,
    encryptedTokens,
    cloudId: params.cloudId !== undefined ? params.cloudId : prev.cloudId,
    siteName: params.siteName !== undefined ? params.siteName : prev.siteName,
    siteUrl: params.siteUrl !== undefined ? params.siteUrl : prev.siteUrl,
    selectedProjectKey: params.selectedProjectKey !== undefined ? params.selectedProjectKey : prev.selectedProjectKey,
    selectedProjectName: params.selectedProjectName !== undefined ? params.selectedProjectName : prev.selectedProjectName,
    selectedIssueTypeId: params.selectedIssueTypeId !== undefined ? params.selectedIssueTypeId : prev.selectedIssueTypeId,
    selectedIssueTypeName: params.selectedIssueTypeName !== undefined ? params.selectedIssueTypeName : prev.selectedIssueTypeName,
    statusMappings: params.statusMappings || prev.statusMappings || { ...DEFAULT_JIRA_STATUS_MAPPINGS },
    lastError: params.lastError !== undefined ? params.lastError : null,
  };

  memJiraConn = next;
  if (isSupabaseConfigured()) {
    await sbUpsert(
      'jira_admin_connections',
      {
        id: 'official_jira',
        connected_by_user_id: next.connectedByUserId || 'admin',
        connection_status: next.connectionStatus,
        encrypted_tokens: next.encryptedTokens,
        cloud_id: next.cloudId,
        site_name: next.siteName,
        site_url: next.siteUrl,
        selected_project_key: next.selectedProjectKey,
        selected_project_name: next.selectedProjectName,
        selected_issue_type_id: next.selectedIssueTypeId,
        selected_issue_type_name: next.selectedIssueTypeName,
        status_mappings: next.statusMappings,
        last_sync_at: next.lastSyncAt,
        last_error: next.lastError,
        updated_at: new Date().toISOString(),
      },
      'id'
    );
  }
  return next;
}

export async function disconnectJiraAdmin(adminUserId: string): Promise<void> {
  memJiraConn = {
    ...(await getJiraAdminConnectionState()),
    connectionStatus: 'DISCONNECTED',
    encryptedTokens: null,
    lastError: null,
  };
  if (isSupabaseConfigured()) {
    await sbUpsert(
      'jira_admin_connections',
      {
        id: 'official_jira',
        connected_by_user_id: adminUserId,
        connection_status: 'DISCONNECTED',
        encrypted_tokens: null,
        last_error: null,
        updated_at: new Date().toISOString(),
      },
      'id'
    );
  }
}

export async function getValidJiraAccessToken(
  fetchImpl: FetchLike = fetch
): Promise<{ ok: true; accessToken: string } | { ok: false; error: string }> {
  if (jiraRefreshLock) return jiraRefreshLock;

  jiraRefreshLock = (async () => {
    const st = await getJiraAdminConnectionState();
    if (!st.encryptedTokens || st.connectionStatus === 'DISCONNECTED') {
      return { ok: false as const, error: 'Official Jira integration is not connected.' };
    }
    let tokens: StoredJiraAdminTokens;
    try {
      tokens = decryptTokenPayload<StoredJiraAdminTokens>(st.encryptedTokens);
    } catch {
      return { ok: false as const, error: 'Stored Jira credentials are invalid.' };
    }
    if (Date.now() < (tokens.expiry_date || 0) - 60_000 && tokens.access_token) {
      return { ok: true as const, accessToken: tokens.access_token };
    }
    if (!tokens.refresh_token) {
      await saveJiraAdminConnection({
        adminUserId: st.connectedByUserId || 'admin',
        connectionStatus: 'RECONNECT_REQUIRED',
        lastError: 'Jira session expired; Admin reconnect required.',
      });
      return { ok: false as const, error: 'Jira session expired; reconnect required.' };
    }
    const res = await fetchImpl('https://auth.atlassian.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'refresh_token',
        client_id: process.env.JIRA_CLIENT_ID || '',
        client_secret: process.env.JIRA_CLIENT_SECRET || '',
        refresh_token: tokens.refresh_token,
      }),
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || !json.access_token) {
      const msg = json.error_description || json.error || 'Jira token refresh failed.';
      await saveJiraAdminConnection({
        adminUserId: st.connectedByUserId || 'admin',
        connectionStatus: 'RECONNECT_REQUIRED',
        lastError: msg,
      });
      return { ok: false as const, error: msg };
    }
    const updated: StoredJiraAdminTokens = {
      ...tokens,
      access_token: String(json.access_token),
      refresh_token: json.refresh_token ? String(json.refresh_token) : tokens.refresh_token,
      expiry_date: Date.now() + Number(json.expires_in || 3600) * 1000,
    };
    await saveJiraAdminConnection({
      adminUserId: st.connectedByUserId || 'admin',
      tokens: updated,
      connectionStatus: 'CONNECTED',
      lastError: null,
    });
    return { ok: true as const, accessToken: updated.access_token };
  })();

  try {
    return await jiraRefreshLock;
  } finally {
    jiraRefreshLock = null;
  }
}

async function recordJiraSyncEvent(ev: Omit<JiraSyncEventRecord, 'id' | 'createdAt'>): Promise<boolean> {
  if (memJiraEvents.some((e) => e.idempotencyKey === ev.idempotencyKey)) {
    return false; // Duplicate event skipped
  }
  const rec: JiraSyncEventRecord = {
    ...ev,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  if (isSupabaseConfigured()) {
    const res = await sbInsert('jira_sync_events', {
      work_request_id: rec.workRequestId,
      jira_issue_key: rec.jiraIssueKey,
      event_type: rec.eventType,
      idempotency_key: rec.idempotencyKey,
      status: rec.status,
      payload_summary: rec.payloadSummary,
      error_message: rec.errorMessage,
      attempts: rec.attempts,
      created_at: rec.createdAt,
    });
    return res.ok;
  }
  memJiraEvents.unshift(rec);
  return true;
}

export async function listJiraSyncEvents(): Promise<JiraSyncEventRecord[]> {
  if (isSupabaseConfigured()) {
    const res = await sbSelect<any[]>('jira_sync_events', '?order=created_at.desc&limit=50');
    if (res.ok && Array.isArray(res.data)) {
      return res.data.map((r) => ({
        id: r.id,
        workRequestId: r.work_request_id || null,
        jiraIssueKey: r.jira_issue_key || null,
        eventType: r.event_type,
        idempotencyKey: r.idempotency_key,
        status: r.status,
        payloadSummary: r.payload_summary || {},
        errorMessage: r.error_message || null,
        attempts: Number(r.attempts || 1),
        createdAt: r.created_at,
      }));
    }
  }
  return memJiraEvents.slice(0, 50);
}

export async function listJiraProjectsAndIssueTypes(fetchImpl: FetchLike = fetch) {
  const st = await getJiraAdminConnectionState();
  if (!st.cloudId) return { ok: false as const, error: 'No Jira Cloud site selected.' };
  const tok = await getValidJiraAccessToken(fetchImpl);
  if (!tok.ok) return { ok: false as const, error: tok.error };

  const projRes = await fetchImpl(
    `https://api.atlassian.com/ex/jira/${encodeURIComponent(st.cloudId)}/rest/api/3/project/search?maxResults=50`,
    { headers: { Authorization: `Bearer ${tok.accessToken}`, Accept: 'application/json' } }
  );
  const projJson: any = await projRes.json().catch(() => ({}));
  if (!projRes.ok) {
    return { ok: false as const, error: projJson.errorMessages?.[0] || `Jira projects error (${projRes.status})` };
  }
  const projects = (Array.isArray(projJson.values) ? projJson.values : []).map((p: any) => ({
    id: String(p.id),
    key: String(p.key),
    name: String(p.name),
  }));

  const typeRes = await fetchImpl(
    `https://api.atlassian.com/ex/jira/${encodeURIComponent(st.cloudId)}/rest/api/3/issuetype`,
    { headers: { Authorization: `Bearer ${tok.accessToken}`, Accept: 'application/json' } }
  );
  const typesJson: any = await typeRes.json().catch(() => []);
  const issueTypes = (Array.isArray(typesJson) ? typesJson : [])
    .filter((t: any) => !t.subtask)
    .map((t: any) => ({ id: String(t.id), name: String(t.name) }));

  return { ok: true as const, projects, issueTypes };
}

export async function createJiraIssueForWorkRequest(params: {
  workRequestId: string;
  adminUserId: string;
  assigneeAccountId?: string;
  fetchImpl?: FetchLike;
}): Promise<
  | { ok: true; jiraIssueId: string; jiraIssueKey: string; alreadyExisted: boolean }
  | { ok: false; status: number; error: string }
> {
  const fetchImpl = params.fetchImpl || fetch;
  const req = await getWorkRequestById({ id: params.workRequestId });
  if (!req) return { ok: false, status: 404, error: 'Work request not found.' };

  // Duplicate Jira issue prevention
  if (req.jiraIssueKey && req.jiraIssueId) {
    return {
      ok: true,
      jiraIssueId: req.jiraIssueId,
      jiraIssueKey: req.jiraIssueKey,
      alreadyExisted: true,
    };
  }

  const st = await getJiraAdminConnectionState();
  if (st.connectionStatus !== 'CONNECTED' || !st.cloudId || !st.selectedProjectKey || !st.selectedIssueTypeId) {
    return {
      ok: false,
      status: 422,
      error: 'Official Jira connection, project, and issue type must be configured by Admin before creating Jira issues.',
    };
  }

  const tok = await getValidJiraAccessToken(fetchImpl);
  if (!tok.ok) return { ok: false, status: 401, error: tok.error };

  const priorityMap: Record<string, string> = {
    URGENT: 'Highest',
    HIGH: 'High',
    MEDIUM: 'Medium',
    LOW: 'Low',
  };

  const fields: Record<string, any> = {
    project: { key: st.selectedProjectKey },
    summary: `[${req.requestCode}] ${req.title}`.slice(0, 250),
    issuetype: { id: st.selectedIssueTypeId },
    priority: { name: priorityMap[req.priority] || 'Medium' },
    description: {
      type: 'doc',
      version: 1,
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: `Tenant: ${req.tenantId} | Category: ${req.category}\n\n${req.description}`,
            },
          ],
        },
      ],
    },
  };
  if (req.dueDate) fields.duedate = req.dueDate;
  if (params.assigneeAccountId) fields.assignee = { accountId: params.assigneeAccountId };

  const res = await fetchImpl(
    `https://api.atlassian.com/ex/jira/${encodeURIComponent(st.cloudId)}/rest/api/3/issue`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tok.accessToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ fields }),
    }
  );
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok || !json.key) {
    const err = json.errorMessages?.[0] || JSON.stringify(json.errors || {}) || `Jira issue creation failed (${res.status})`;
    await recordJiraSyncEvent({
      workRequestId: req.id,
      jiraIssueKey: null,
      eventType: 'ISSUE_CREATE',
      idempotencyKey: `create:${req.id}:${Date.now()}`,
      status: 'FAILED',
      payloadSummary: { projectKey: st.selectedProjectKey },
      errorMessage: err,
      attempts: 1,
    });
    return { ok: false, status: res.status || 502, error: err };
  }

  const jiraIssueId = String(json.id);
  const jiraIssueKey = String(json.key);
  await linkJiraIssueToRequest({
    workRequestId: req.id,
    jiraIssueId,
    jiraIssueKey,
    jiraProjectKey: st.selectedProjectKey,
  });
  await recordJiraSyncEvent({
    workRequestId: req.id,
    jiraIssueKey,
    eventType: 'ISSUE_CREATE',
    idempotencyKey: `create:${req.id}:${jiraIssueKey}`,
    status: 'SUCCESS',
    payloadSummary: { projectKey: st.selectedProjectKey, issueType: st.selectedIssueTypeName },
    errorMessage: null,
    attempts: 1,
  });

  return { ok: true, jiraIssueId, jiraIssueKey, alreadyExisted: false };
}

export async function createJiraIssueForWorkflowTask(params: {
  taskId: string;
  adminUserId: string;
  assigneeAccountId?: string;
  fetchImpl?: FetchLike;
}): Promise<
  | { ok: true; jiraIssueId: string; jiraIssueKey: string; jiraProjectKey: string; alreadyExisted: boolean }
  | { ok: false; status: number; error: string }
> {
  const fetchImpl = params.fetchImpl || fetch;
  const task = await getInstanceTaskById(params.taskId);
  if (!task) return { ok: false, status: 404, error: 'Workflow task not found.' };

  if (task.assigneeType !== 'INTERNAL_TEAM') {
    return { ok: false, status: 400, error: 'CUSTOMER-owned tasks cannot be synced to Jira.' };
  }
  if (!task.syncToJira) {
    return { ok: false, status: 400, error: 'Task is not configured for Jira synchronization.' };
  }
  if (task.status === 'LOCKED') {
    return { ok: false, status: 409, error: 'LOCKED tasks cannot be synced to Jira until dependencies complete.' };
  }
  if (task.jiraIssueKey && task.jiraIssueId) {
    return {
      ok: true,
      jiraIssueId: task.jiraIssueId,
      jiraIssueKey: task.jiraIssueKey,
      jiraProjectKey: task.jiraProjectKey || 'PROF',
      alreadyExisted: true,
    };
  }
  if (task.jiraSyncStatus === 'SYNCING') {
    return { ok: false, status: 409, error: 'Jira sync already in progress for this task.' };
  }

  const st = await getJiraAdminConnectionState();
  const projectKey = st.selectedProjectKey || 'PROF';
  if (st.connectionStatus !== 'CONNECTED' || !st.cloudId || !st.selectedIssueTypeId) {
    return {
      ok: false,
      status: 422,
      error: 'Official Jira connection and issue type must be configured by Admin before creating Jira issues.',
    };
  }

  const tok = await getValidJiraAccessToken(fetchImpl);
  if (!tok.ok) return { ok: false, status: 401, error: tok.error };

  await setTaskJiraSyncStatus(task.id, 'SYNCING');

  const instDetail = await getWorkflowInstanceDetail({ instanceId: task.instanceId, actorScope: 'ADMIN' });
  const wl = instDetail?.worklists.find((w) => w.id === task.worklistId);

  const priorityMap: Record<string, string> = {
    URGENT: 'Highest',
    HIGH: 'High',
    MEDIUM: 'Medium',
    LOW: 'Low',
  };

  const fields: Record<string, any> = {
    project: { key: projectKey },
    summary: `[${instDetail?.instance.instanceCode || 'WF'}] ${task.title}`.slice(0, 250),
    issuetype: { id: st.selectedIssueTypeId },
    priority: { name: priorityMap[task.priority] || 'Medium' },
    description: {
      type: 'doc',
      version: 1,
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: `Tenant: ${task.tenantId} | Workflow: ${instDetail?.instance.name || task.instanceId} | Worklist: ${wl?.name || task.worklistId} | Task Key: ${task.taskKey}\n\n${task.description || 'Internal workflow execution task.'}`,
            },
          ],
        },
      ],
    },
  };
  if (task.dueAt) fields.duedate = String(task.dueAt).slice(0, 10);
  if (params.assigneeAccountId) fields.assignee = { accountId: params.assigneeAccountId };

  const callJira = () =>
    fetchImpl(`https://api.atlassian.com/ex/jira/${encodeURIComponent(st.cloudId!)}/rest/api/3/issue`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tok.accessToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ fields }),
    });

  let attempts = 1;
  let res = await callJira();
  if (res.status === 429) {
    attempts = 2;
    const retryAfterSec = Number(res.headers?.get?.('retry-after') || '0');
    if (retryAfterSec > 0 && retryAfterSec <= 2) {
      await new Promise((r) => setTimeout(r, retryAfterSec * 1000));
    }
    res = await callJira();
  }

  const json: any = await res.json().catch(() => ({}));
  if (!res.ok || !json.key) {
    await setTaskJiraSyncStatus(task.id, 'FAILED');
    const err = json.errorMessages?.[0] || JSON.stringify(json.errors || {}) || `Jira task issue creation failed (${res.status})`;
    await recordJiraSyncEvent({
      workRequestId: null,
      jiraIssueKey: null,
      eventType: 'TASK_ISSUE_CREATE',
      idempotencyKey: `task_create:${task.id}:${Date.now()}`,
      status: 'FAILED',
      payloadSummary: { taskId: task.id, projectKey },
      errorMessage: err,
      attempts,
    });
    return { ok: false, status: res.status || 502, error: err };
  }

  const jiraIssueId = String(json.id);
  const jiraIssueKey = String(json.key);
  await linkTaskToJiraIssue({
    taskId: task.id,
    jiraIssueId,
    jiraIssueKey,
    jiraProjectKey: projectKey,
  });
  await recordJiraSyncEvent({
    workRequestId: null,
    jiraIssueKey,
    eventType: 'TASK_ISSUE_CREATE',
    idempotencyKey: `task_create:${task.id}:${jiraIssueKey}`,
    status: 'SUCCESS',
    payloadSummary: { taskId: task.id, projectKey, instanceId: task.instanceId },
    errorMessage: null,
    attempts,
  });

  return { ok: true, jiraIssueId, jiraIssueKey, jiraProjectKey: projectKey, alreadyExisted: false };
}

export async function syncEligibleWorkflowTasksToJira(params: {
  instanceId: string;
  adminUserId: string;
  fetchImpl?: FetchLike;
}): Promise<{ synced: Array<{ taskId: string; jiraIssueKey: string }>; errors: Array<{ taskId: string; error: string }> }> {
  const eligible = await prepareEligibleJiraTasksForInstance(params.instanceId);
  const synced: Array<{ taskId: string; jiraIssueKey: string }> = [];
  const errors: Array<{ taskId: string; error: string }> = [];

  for (const tk of eligible) {
    const res = await createJiraIssueForWorkflowTask({
      taskId: tk.id,
      adminUserId: params.adminUserId,
      fetchImpl: params.fetchImpl,
    });
    if (res.ok) synced.push({ taskId: tk.id, jiraIssueKey: res.jiraIssueKey });
    else errors.push({ taskId: tk.id, error: res.error });
  }
  return { synced, errors };
}

export function verifyJiraWebhookSignature(rawBody: Buffer | string, signatureHeader?: string): boolean {
  const secret = process.env.JIRA_WEBHOOK_SECRET?.trim();
  if (!secret || !signatureHeader) return false;
  if (typeof rawBody === 'string' && rawBody.length === 0) return false;
  if (Buffer.isBuffer(rawBody) && rawBody.length === 0) return false;

  const trimmedHeader = signatureHeader.trim();
  if (!/^sha256=/i.test(trimmedHeader)) return false;
  const incomingHex = trimmedHeader.slice(7).trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(incomingHex)) return false;

  const expectedHex = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(incomingHex, 'hex'), Buffer.from(expectedHex, 'hex'));
  } catch {
    return false;
  }
}

export async function processJiraWebhookPayload(params: {
  payload: any;
  idempotencyKey?: string;
}): Promise<{ ok: boolean; action: string; workRequestId?: string; taskId?: string; skipped?: boolean; error?: string }> {
  const issueKey = String(params.payload?.issue?.key || '').trim();
  const issueId = String(params.payload?.issue?.id || '').trim();
  if (!issueKey && !issueId) return { ok: false, action: 'ignored', error: 'Missing Jira issue key.' };

  const webhookEvent = String(params.payload?.webhookEvent || 'jira:issue_updated');
  const ts = String(params.payload?.timestamp || params.payload?.comment?.updated || '');
  const idempKey =
    params.idempotencyKey ||
    `webhook:${issueKey || issueId}:${webhookEvent}:${ts || crypto.createHash('sha1').update(JSON.stringify(params.payload)).digest('hex')}`;

  const req = issueKey ? await findWorkRequestByJiraKey(issueKey) : null;
  if (!req) {
    // Check if linked to a workflow_instance_task
    const jiraStatusRaw = String(params.payload?.issue?.fields?.status?.name || '').trim();
    const isNew = await recordJiraSyncEvent({
      workRequestId: null,
      jiraIssueKey: issueKey || null,
      eventType: webhookEvent,
      idempotencyKey: idempKey,
      status: 'SUCCESS',
      payloadSummary: { webhookEvent, issueKey, scope: 'workflow_instance_tasks' },
      errorMessage: null,
      attempts: 1,
    });
    if (!isNew) {
      return { ok: true, action: 'duplicate_skipped', skipped: true };
    }
    const taskSync = await handleJiraTaskStatusSync({
      jiraIssueKey: issueKey || undefined,
      jiraIssueId: issueId || undefined,
      jiraStatus: jiraStatusRaw || 'In Progress',
    });
    if (!taskSync.ok) {
      return { ok: false, action: 'unlinked_issue', error: `No ProfitMachines request or workflow task linked to ${issueKey || issueId}.` };
    }
    return { ok: true, action: 'workflow_task_synced', taskId: taskSync.task?.id };
  }

  const isNew = await recordJiraSyncEvent({
    workRequestId: req.id,
    jiraIssueKey: issueKey,
    eventType: webhookEvent,
    idempotencyKey: idempKey,
    status: 'SUCCESS',
    payloadSummary: { webhookEvent, issueKey },
    errorMessage: null,
    attempts: 1,
  });
  if (!isNew) {
    return { ok: true, action: 'duplicate_skipped', workRequestId: req.id, skipped: true };
  }

  const st = await getJiraAdminConnectionState();
  const jiraStatusName = String(params.payload?.issue?.fields?.status?.name || '').trim().toLowerCase();
  if (jiraStatusName) {
    const mappings = { ...DEFAULT_JIRA_STATUS_MAPPINGS, ...(st.statusMappings || {}) };
    const mapped = mappings[jiraStatusName];
    // Preserve Admin final review: never auto-transition to COMPLETED from Jira webhook
    const safeTarget: WorkRequestStatus | undefined = mapped === 'COMPLETED' ? 'UNDER_REVIEW' : mapped;
    if (safeTarget && safeTarget !== req.status) {
      await transitionWorkRequest({
        id: req.id,
        toStatus: safeTarget,
        actorScope: 'JIRA_WEBHOOK',
        actorUserId: 'jira_sync',
        actorRole: 'JIRA_WEBHOOK',
        reason: `Synchronised from Jira status "${params.payload?.issue?.fields?.status?.name}" (${issueKey}).`,
      });
    }
  }

  // Sync ONLY customer-visible comments (never internal/private Jira comments)
  const comment = params.payload?.comment;
  if (comment && comment.id) {
    const isInternal =
      comment.jsdPublic === false ||
      Boolean(comment.visibility?.value) ||
      /^\s*\[internal\]/i.test(String(comment.body || ''));
    if (!isInternal) {
      const bodyText = typeof comment.body === 'string' ? comment.body : JSON.stringify(comment.body || '');
      await addWorkRequestComment({
        workRequestId: req.id,
        actorScope: 'JIRA_WEBHOOK',
        actorUserId: String(comment.author?.displayName || 'ProfitMachines Team'),
        actorRole: 'JIRA_TEAM',
        visibility: 'CUSTOMER_VISIBLE',
        body: bodyText,
        jiraCommentId: String(comment.id),
      });
      await createWorkflowNotification({
        recipientScope: 'CUSTOMER',
        tenantId: req.tenantId,
        workRequestId: req.id,
        eventKey: 'JIRA_COMMENT_SYNCED',
        dedupeKey: `jira_comment:${req.id}:${comment.id}`,
        title: `Update on ${req.requestCode}`,
        message: `New progress update posted on "${req.title}".`,
      });
    }
  }

  await saveJiraAdminConnection({
    adminUserId: st.connectedByUserId || 'admin',
    lastError: null,
  });

  return { ok: true, action: 'processed', workRequestId: req.id };
}

export async function reconcileLinkedJiraIssues(params: {
  requests: Array<{ id: string; jiraIssueKey: string | null; status: WorkRequestStatus }>;
  fetchImpl?: FetchLike;
}): Promise<{ checked: number; updated: number; errors: string[] }> {
  const fetchImpl = params.fetchImpl || fetch;
  const st = await getJiraAdminConnectionState();
  if (st.connectionStatus !== 'CONNECTED' || !st.cloudId) {
    return { checked: 0, updated: 0, errors: ['Official Jira is not connected.'] };
  }
  const tok = await getValidJiraAccessToken(fetchImpl);
  if (!tok.ok) return { checked: 0, updated: 0, errors: [tok.error] };

  let checked = 0;
  let updated = 0;
  const errors: string[] = [];

  for (const r of params.requests) {
    if (!r.jiraIssueKey || r.status === 'COMPLETED' || r.status === 'REJECTED') continue;
    checked++;
    try {
      const res = await fetchImpl(
        `https://api.atlassian.com/ex/jira/${encodeURIComponent(st.cloudId)}/rest/api/3/issue/${encodeURIComponent(r.jiraIssueKey)}?fields=status`,
        { headers: { Authorization: `Bearer ${tok.accessToken}`, Accept: 'application/json' } }
      );
      const json: any = await res.json().catch(() => ({}));
      if (!res.ok) {
        errors.push(`${r.jiraIssueKey}: HTTP ${res.status}`);
        continue;
      }
      const statusName = String(json?.fields?.status?.name || '').trim().toLowerCase();
      const mappings = { ...DEFAULT_JIRA_STATUS_MAPPINGS, ...(st.statusMappings || {}) };
      const mapped = mappings[statusName];
      const safeTarget: WorkRequestStatus | undefined = mapped === 'COMPLETED' ? 'UNDER_REVIEW' : mapped;
      if (safeTarget && safeTarget !== r.status) {
        const tr = await transitionWorkRequest({
          id: r.id,
          toStatus: safeTarget,
          actorScope: 'JIRA_WEBHOOK',
          actorUserId: 'jira_reconcile',
          actorRole: 'JIRA_WEBHOOK',
          reason: `Reconciled from Jira status "${json?.fields?.status?.name}" (${r.jiraIssueKey}).`,
        });
        if (tr.ok) updated++;
      }
    } catch (err: any) {
      errors.push(`${r.jiraIssueKey}: ${err?.message || 'Reconcile error'}`);
    }
  }
  return { checked, updated, errors };
}

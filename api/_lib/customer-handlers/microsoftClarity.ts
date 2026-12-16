import { isSupabaseConfigured, sbInsert, sbSelect, sbUpdate, sbUpsert } from '../supabase-admin.js';
import { toPersistenceStatus } from './persistenceStatus.js';
import { upsertStandardEntities, type UpsertStandardEntityInput } from './standardBusinessModel.js';
import { decryptTokenPayload, encryptTokenPayload } from './tokenCrypto.js';

export type FetchLike = typeof fetch;

export const CLARITY_API_BASE = 'https://www.clarity.ms/export-data/api/v1/project-live-insights';
export const CLARITY_DAILY_REQUEST_LIMIT = 10;

export interface StoredClarityCredentials {
  projectId: string;
  apiToken: string;
  connectedAt: string;
}

export interface ClaritySyncJobSummary {
  id?: string;
  status: string;
  recordsImported: number;
  errorMessage: string | null;
  startedAt: string;
  completedAt: string | null;
}

export interface ClaritySyncSummary {
  tenantId: string;
  projectId: string;
  numOfDays: 1 | 2 | 3;
  status: 'SUCCESS' | 'PARTIAL' | 'FAILED';
  lastAttemptedSyncAt: string;
  lastSuccessfulSyncAt: string | null;
  recordsRetrieved: number;
  apiRequestsUsedToday: number;
  dailyRequestLimit: number;
  durationMs: number;
  warnings: string[];
  error: string | null;
  persistedToSupabase: boolean;
  persistenceError: string | null;
}

export interface ClarityIntegrationState {
  connectionStatus: 'DISCONNECTED' | 'CONNECTED' | 'RECONNECT_REQUIRED' | 'ERROR';
  projectId: string | null;
  accountReference: string | null;
  lastSuccessfulSyncAt: string | null;
  lastSyncAttemptAt: string | null;
  importedRecordCount: number;
  lastError: string | null;
  encryptedTokens: string | null;
  apiRequestsUsedToday: number;
  dailyRequestLimit: number;
  syncSummary: ClaritySyncSummary | null;
}

const memoryClarityIntegrations = new Map<string, Omit<ClarityIntegrationState, 'syncSummary' | 'apiRequestsUsedToday' | 'dailyRequestLimit'>>();
const memoryClaritySyncSummaries = new Map<string, ClaritySyncSummary>();
const memoryClaritySyncJobs = new Map<string, ClaritySyncJobSummary[]>();
const memoryClarityDailyUsage = new Map<string, { date: string; count: number }>();
const claritySyncLocks = new Map<string, Promise<ClaritySyncSummary>>();

export function clearClarityMemoryStoresForTest(): void {
  memoryClarityIntegrations.clear();
  memoryClaritySyncSummaries.clear();
  memoryClaritySyncJobs.clear();
  memoryClarityDailyUsage.clear();
  claritySyncLocks.clear();
}

function getTodayUsageKey(tenantId: string, projectId: string): string {
  return `${tenantId}::${projectId}`;
}

export function getClarityDailyRequestsUsed(tenantId: string, projectId: string, now = new Date()): number {
  const ymd = now.toISOString().slice(0, 10);
  const entry = memoryClarityDailyUsage.get(getTodayUsageKey(tenantId, projectId));
  if (!entry || entry.date !== ymd) return 0;
  return entry.count;
}

function incrementClarityDailyRequests(tenantId: string, projectId: string, count: number, now = new Date()): number {
  const ymd = now.toISOString().slice(0, 10);
  const key = getTodayUsageKey(tenantId, projectId);
  const current = getClarityDailyRequestsUsed(tenantId, projectId, now);
  const next = current + count;
  memoryClarityDailyUsage.set(key, { date: ymd, count: next });
  return next;
}

export function validateClarityProjectId(projectId: string): string | null {
  const trimmed = String(projectId || '').trim();
  if (!/^[a-zA-Z0-9_-]{4,64}$/.test(trimmed)) return null;
  return trimmed;
}

export function normalizeClarityNumOfDays(raw: unknown): 1 | 2 | 3 {
  const n = Number(raw);
  if (n === 1 || n === 2 || n === 3) return n;
  return 3;
}

function sleep(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function clarityFetchWithRetry(
  url: string,
  init: RequestInit,
  fetchImpl: FetchLike,
  opts?: { maxRetries?: number; baseDelayMs?: number }
): Promise<Response> {
  const maxRetries = opts?.maxRetries ?? 2;
  const baseDelayMs = opts?.baseDelayMs ?? 300;
  let lastErr: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetchImpl(url, init);
      if (res.status >= 500 && res.status <= 599 && attempt < maxRetries) {
        await sleep(baseDelayMs * Math.pow(2, attempt));
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt < maxRetries) {
        await sleep(baseDelayMs * Math.pow(2, attempt));
        continue;
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Microsoft Clarity network request failed');
}

export async function fetchClarityLiveInsights(params: {
  apiToken: string;
  numOfDays: 1 | 2 | 3;
  dimension1?: 'URL' | 'Channel' | 'Campaign' | 'Device' | 'Country/Region' | 'Browser' | 'OS' | 'Source' | 'Medium';
  fetchImpl?: FetchLike;
  retryOpts?: { maxRetries?: number; baseDelayMs?: number };
}): Promise<
  | { ok: true; metrics: any[] }
  | { ok: false; status: number; code: 'CLARITY_INVALID_OR_EXPIRED_TOKEN' | 'CLARITY_RATE_LIMIT_EXCEEDED' | 'CLARITY_API_ERROR'; error: string }
> {
  const fetchImpl = params.fetchImpl || fetch;
  const qs = new URLSearchParams({ numOfDays: String(params.numOfDays) });
  if (params.dimension1) qs.set('dimension1', params.dimension1);

  const res = await clarityFetchWithRetry(
    `${CLARITY_API_BASE}?${qs.toString()}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${params.apiToken}`,
        'Content-Type': 'application/json',
      },
    },
    fetchImpl,
    params.retryOpts
  );

  const json: any = await res.json().catch(() => null);
  if (res.status === 401 || res.status === 403) {
    return {
      ok: false,
      status: res.status,
      code: 'CLARITY_INVALID_OR_EXPIRED_TOKEN',
      error: json?.message || json?.error || 'Microsoft Clarity API token is invalid or expired. Generate a new Data Export token.',
    };
  }
  if (res.status === 429) {
    return {
      ok: false,
      status: 429,
      code: 'CLARITY_RATE_LIMIT_EXCEEDED',
      error: json?.message || 'Microsoft Clarity daily export limit reached (10 requests per project per day).',
    };
  }
  if (!res.ok || !Array.isArray(json)) {
    return {
      ok: false,
      status: res.status || 502,
      code: 'CLARITY_API_ERROR',
      error: json?.message || json?.error || `Microsoft Clarity Data Export API returned HTTP ${res.status}`,
    };
  }

  return { ok: true, metrics: json };
}

export async function getClarityIntegrationState(tenantId: string): Promise<ClarityIntegrationState> {
  const mem = memoryClarityIntegrations.get(tenantId);
  const syncSummary = memoryClaritySyncSummaries.get(tenantId) || null;

  if (isSupabaseConfigured()) {
    const res = await sbSelect<any[]>(
      'tenant_integrations',
      `?user_id=eq.${encodeURIComponent(tenantId)}&provider_key=eq.microsoft_clarity&limit=1`
    );
    if (res.ok && Array.isArray(res.data) && res.data[0]) {
      const row = res.data[0];
      let projectId: string | null = mem?.projectId || null;
      if (row.encrypted_tokens) {
        try {
          const creds = decryptTokenPayload<StoredClarityCredentials>(row.encrypted_tokens);
          projectId = creds.projectId || projectId;
        } catch {
          // Ignore decrypt errors on status read
        }
      }
      return {
        connectionStatus: (row.connection_status || 'DISCONNECTED') as ClarityIntegrationState['connectionStatus'],
        projectId,
        accountReference: row.account_reference || (projectId ? `Project ${projectId}` : null),
        lastSuccessfulSyncAt: row.last_successful_sync_at || null,
        lastSyncAttemptAt: row.last_sync_attempt_at || null,
        importedRecordCount: Number(row.imported_record_count || 0),
        lastError: row.last_error || null,
        encryptedTokens: row.encrypted_tokens || null,
        apiRequestsUsedToday: projectId ? getClarityDailyRequestsUsed(tenantId, projectId) : 0,
        dailyRequestLimit: CLARITY_DAILY_REQUEST_LIMIT,
        syncSummary,
      };
    }
  }

  return mem
    ? {
        ...mem,
        apiRequestsUsedToday: mem.projectId ? getClarityDailyRequestsUsed(tenantId, mem.projectId) : 0,
        dailyRequestLimit: CLARITY_DAILY_REQUEST_LIMIT,
        syncSummary,
      }
    : {
        connectionStatus: 'DISCONNECTED',
        projectId: null,
        accountReference: null,
        lastSuccessfulSyncAt: null,
        lastSyncAttemptAt: null,
        importedRecordCount: 0,
        lastError: null,
        encryptedTokens: null,
        apiRequestsUsedToday: 0,
        dailyRequestLimit: CLARITY_DAILY_REQUEST_LIMIT,
        syncSummary,
      };
}

export async function listClaritySyncHistory(tenantId: string): Promise<ClaritySyncJobSummary[]> {
  if (isSupabaseConfigured()) {
    const res = await sbSelect<any[]>(
      'integration_sync_jobs',
      `?user_id=eq.${encodeURIComponent(tenantId)}&provider_key=eq.microsoft_clarity&order=started_at.desc&limit=15`
    );
    if (res.ok && Array.isArray(res.data)) {
      return res.data.map((r) => ({
        id: r.id,
        status: String(r.status || 'UNKNOWN'),
        recordsImported: Number(r.records_imported || 0),
        errorMessage: r.error_message || null,
        startedAt: r.started_at,
        completedAt: r.completed_at || null,
      }));
    }
  }
  return memoryClaritySyncJobs.get(tenantId) || [];
}

async function markClarityReconnectRequired(tenantId: string, reason: string): Promise<void> {
  const cur = await getClarityIntegrationState(tenantId);
  memoryClarityIntegrations.set(tenantId, {
    connectionStatus: 'RECONNECT_REQUIRED',
    projectId: cur.projectId,
    accountReference: cur.accountReference,
    lastSuccessfulSyncAt: cur.lastSuccessfulSyncAt,
    lastSyncAttemptAt: cur.lastSyncAttemptAt,
    importedRecordCount: cur.importedRecordCount,
    lastError: reason,
    encryptedTokens: cur.encryptedTokens,
  });
  if (isSupabaseConfigured()) {
    await sbUpdate(
      'tenant_integrations',
      `?user_id=eq.${encodeURIComponent(tenantId)}&provider_key=eq.microsoft_clarity`,
      {
        connection_status: 'RECONNECT_REQUIRED',
        last_error: reason,
        updated_at: new Date().toISOString(),
      }
    ).catch(() => {});
  }
}

export async function connectClarityProject(params: {
  tenantId: string;
  projectId: string;
  apiToken: string;
  numOfDays?: 1 | 2 | 3;
  fetchImpl?: FetchLike;
  retryOpts?: { maxRetries?: number; baseDelayMs?: number };
}) {
  const cleanProjectId = validateClarityProjectId(params.projectId);
  if (!cleanProjectId) {
    return {
      ok: false as const,
      status: 400,
      error: 'A valid Microsoft Clarity Project ID is required (4-64 alphanumeric characters).',
    };
  }
  const cleanToken = String(params.apiToken || '').trim();
  if (cleanToken.length < 16) {
    return {
      ok: false as const,
      status: 400,
      error: 'A valid Microsoft Clarity Data Export API token is required.',
    };
  }

  // Test the token against Clarity's live insights endpoint before saving
  const probe = await fetchClarityLiveInsights({
    apiToken: cleanToken,
    numOfDays: 1,
    fetchImpl: params.fetchImpl,
    retryOpts: params.retryOpts,
  });
  incrementClarityDailyRequests(params.tenantId, cleanProjectId, 1);

  if (!probe.ok) {
    return {
      ok: false as const,
      status: probe.status,
      code: probe.code,
      error: probe.error,
    };
  }

  const nowIso = new Date().toISOString();
  const encrypted = encryptTokenPayload({
    projectId: cleanProjectId,
    apiToken: cleanToken,
    connectedAt: nowIso,
  } satisfies StoredClarityCredentials);

  const accountRef = `Clarity Project ${cleanProjectId}`;
  memoryClarityIntegrations.set(params.tenantId, {
    connectionStatus: 'CONNECTED',
    projectId: cleanProjectId,
    accountReference: accountRef,
    lastSuccessfulSyncAt: null,
    lastSyncAttemptAt: null,
    importedRecordCount: 0,
    lastError: null,
    encryptedTokens: encrypted,
  });

  let persistStatus = toPersistenceStatus(false, 'Supabase is not configured; stored in memory fallback.');
  if (isSupabaseConfigured()) {
    try {
      const dbRes = await sbUpsert(
        'tenant_integrations',
        {
          user_id: params.tenantId,
          provider_key: 'microsoft_clarity',
          connection_status: 'CONNECTED',
          account_reference: accountRef,
          encrypted_tokens: encrypted,
          last_error: null,
          updated_at: nowIso,
        },
        'user_id,provider_key'
      );
      persistStatus = toPersistenceStatus(dbRes.ok, dbRes.error || `Database upsert failed (${dbRes.status})`);
    } catch (err) {
      persistStatus = toPersistenceStatus(false, err);
    }
  }

  const syncSummary = await syncClarityProject({
    tenantId: params.tenantId,
    numOfDays: normalizeClarityNumOfDays(params.numOfDays),
    fetchImpl: params.fetchImpl,
    retryOpts: params.retryOpts,
  });

  return {
    ok: true as const,
    projectId: cleanProjectId,
    persistedToSupabase: persistStatus.persistedToSupabase,
    persistenceError: persistStatus.persistenceError,
    syncSummary,
  };
}

export async function disconnectClarity(tenantId: string) {
  const cur = await getClarityIntegrationState(tenantId);
  memoryClarityIntegrations.set(tenantId, {
    connectionStatus: 'DISCONNECTED',
    projectId: null,
    accountReference: null,
    lastSuccessfulSyncAt: cur.lastSuccessfulSyncAt,
    lastSyncAttemptAt: cur.lastSyncAttemptAt,
    importedRecordCount: cur.importedRecordCount,
    lastError: null,
    encryptedTokens: null,
  });
  memoryClaritySyncSummaries.delete(tenantId);

  if (!isSupabaseConfigured()) {
    return toPersistenceStatus(false, 'Supabase is not configured; updated memory fallback.');
  }
  try {
    const dbRes = await sbUpsert(
      'tenant_integrations',
      {
        user_id: tenantId,
        provider_key: 'microsoft_clarity',
        connection_status: 'DISCONNECTED',
        account_reference: null,
        encrypted_tokens: null,
        last_error: null,
        updated_at: new Date().toISOString(),
      },
      'user_id,provider_key'
    );
    return toPersistenceStatus(dbRes.ok, dbRes.error || `Database upsert failed (${dbRes.status})`);
  } catch (err) {
    return toPersistenceStatus(false, err);
  }
}

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function normalizeClarityInsightsToEntities(params: {
  projectId: string;
  numOfDays: 1 | 2 | 3;
  dimensionType: 'overall' | 'URL' | 'Channel' | 'Campaign' | 'Device';
  metrics: any[];
  nowDate: Date;
}): UpsertStandardEntityInput[] {
  const ymd = params.nowDate.toISOString().slice(0, 10);
  const reportingPeriod = ymd.slice(0, 7);
  const sourceTimestamp = `${ymd}T00:00:00Z`;

  // Group all Clarity metric blocks by dimension key value
  const buckets = new Map<string, Record<string, any>>();

  for (const metricBlock of params.metrics) {
    const metricName = String(metricBlock?.metricName || '').trim();
    const infoList = Array.isArray(metricBlock?.information) ? metricBlock.information : [];
    for (const info of infoList) {
      if (!info || typeof info !== 'object') continue;
      const dimVal =
        params.dimensionType === 'overall'
          ? '__overall__'
          : String(info[params.dimensionType] ?? info.dimensionValue ?? 'Unspecified').trim() || 'Unspecified';

      const cur = buckets.get(dimVal) || {
        clarity_report_type: params.dimensionType.toLowerCase(),
        project_id: params.projectId,
        reporting_window_days: params.numOfDays,
        event_date: ymd,
        source_provider: 'microsoft_clarity',
      };

      if (params.dimensionType === 'URL') cur.landing_page = dimVal;
      if (params.dimensionType === 'Channel') cur.channel = dimVal;
      if (params.dimensionType === 'Campaign') cur.campaign_name = dimVal;
      if (params.dimensionType === 'Device') cur.device = dimVal;

      if (metricName === 'Traffic') {
        const sess = numOrNull(info.totalSessionCount);
        const users = numOrNull(info.distinctUserCount);
        const botSess = numOrNull(info.totalBotSessionCount);
        if (sess !== null) cur.clarity_sessions = sess;
        if (users !== null) cur.clarity_distinct_users = users;
        if (botSess !== null) cur.bot_sessions = botSess;
      } else if (metricName === 'ScrollDepth') {
        const depth = numOrNull(info.averageScrollDepth);
        if (depth !== null) cur.avg_scroll_depth = Number(depth.toFixed(2));
      } else if (metricName === 'EngagementTime') {
        const activeTime = numOrNull(info.activeTime);
        const totalTime = numOrNull(info.totalTime);
        if (activeTime !== null) cur.avg_engagement_time = Number(activeTime.toFixed(1));
        if (totalTime !== null) cur.total_engagement_time = Number(totalTime.toFixed(1));
      } else if (metricName === 'DeadClickCount') {
        const val = numOrNull(info.subTotal ?? info.sessionsCount);
        if (val !== null) cur.dead_clicks = val;
      } else if (metricName === 'RageClickCount') {
        const val = numOrNull(info.subTotal ?? info.sessionsCount);
        if (val !== null) cur.rage_clicks = val;
      } else if (metricName === 'QuickbackClick') {
        const val = numOrNull(info.subTotal ?? info.sessionsCount);
        if (val !== null) cur.quickback_clicks = val;
      } else if (metricName === 'ErrorClickCount') {
        const val = numOrNull(info.subTotal ?? info.sessionsCount);
        if (val !== null) cur.error_clicks = val;
      } else if (metricName === 'ScriptErrorCount') {
        const val = numOrNull(info.subTotal ?? info.sessionsCount);
        if (val !== null) cur.script_errors = val;
      } else if (metricName === 'ExcessiveScroll') {
        const val = numOrNull(info.subTotal ?? info.sessionsCount);
        if (val !== null) cur.excessive_scrolls = val;
      }

      buckets.set(dimVal, cur);
    }
  }

  const out: UpsertStandardEntityInput[] = [];
  for (const [dimVal, payload] of buckets.entries()) {
    out.push({
      entityType: 'website_analytics',
      provider: 'microsoft_clarity',
      providerRecordId: `clarity:${params.projectId}:${ymd}:${params.numOfDays}d:${params.dimensionType}:${dimVal}`.slice(0, 180),
      sourceTimestamp,
      currency: null,
      reportingPeriod,
      payload,
    });
  }
  return out;
}

export async function syncClarityProject(params: {
  tenantId: string;
  numOfDays?: 1 | 2 | 3;
  now?: Date;
  fetchImpl?: FetchLike;
  retryOpts?: { maxRetries?: number; baseDelayMs?: number };
}): Promise<ClaritySyncSummary> {
  const existingLock = claritySyncLocks.get(params.tenantId);
  if (existingLock) return existingLock;

  const work = (async (): Promise<ClaritySyncSummary> => {
    const startedMs = Date.now();
    const nowDate = params.now || new Date();
    const nowIso = nowDate.toISOString();
    const numOfDays = normalizeClarityNumOfDays(params.numOfDays);
    const state = await getClarityIntegrationState(params.tenantId);
    const projectId = state.projectId || '';

    const makeFail = async (err: string): Promise<ClaritySyncSummary> => {
      const used = projectId ? getClarityDailyRequestsUsed(params.tenantId, projectId, nowDate) : 0;
      const summary: ClaritySyncSummary = {
        tenantId: params.tenantId,
        projectId,
        numOfDays,
        status: 'FAILED',
        lastAttemptedSyncAt: nowIso,
        lastSuccessfulSyncAt: state.lastSuccessfulSyncAt,
        recordsRetrieved: 0,
        apiRequestsUsedToday: used,
        dailyRequestLimit: CLARITY_DAILY_REQUEST_LIMIT,
        durationMs: Date.now() - startedMs,
        warnings: [],
        error: err,
        persistedToSupabase: false,
        persistenceError: null,
      };
      memoryClaritySyncSummaries.set(params.tenantId, summary);
      const jobs = memoryClaritySyncJobs.get(params.tenantId) || [];
      jobs.unshift({
        status: 'FAILED',
        recordsImported: 0,
        errorMessage: err,
        startedAt: nowIso,
        completedAt: new Date().toISOString(),
      });
      memoryClaritySyncJobs.set(params.tenantId, jobs.slice(0, 15));
      if (isSupabaseConfigured()) {
        await sbInsert('integration_sync_jobs', {
          user_id: params.tenantId,
          provider_key: 'microsoft_clarity',
          status: 'FAILED',
          records_imported: 0,
          error_message: err,
          started_at: nowIso,
          completed_at: new Date().toISOString(),
        }).catch(() => {});
      }
      return summary;
    };

    if (!state.encryptedTokens || state.connectionStatus === 'DISCONNECTED' || !projectId) {
      return makeFail('Microsoft Clarity is not connected. Enter a Project ID and Data Export API token first.');
    }
    if (state.connectionStatus === 'RECONNECT_REQUIRED') {
      return makeFail(state.lastError || 'Microsoft Clarity token expired or invalid. Reconnect with a new API token.');
    }

    let creds: StoredClarityCredentials;
    try {
      creds = decryptTokenPayload<StoredClarityCredentials>(state.encryptedTokens);
    } catch {
      await markClarityReconnectRequired(params.tenantId, 'Stored Clarity credentials are invalid; reconnect required.');
      return makeFail('Stored Clarity credentials are invalid; reconnect required.');
    }

    const usedBefore = getClarityDailyRequestsUsed(params.tenantId, projectId, nowDate);
    if (usedBefore >= CLARITY_DAILY_REQUEST_LIMIT) {
      return makeFail(`Daily Clarity Data Export API limit reached (${CLARITY_DAILY_REQUEST_LIMIT} requests/project/day).`);
    }

    const dimensionsToFetch: Array<'overall' | 'URL' | 'Channel' | 'Campaign'> = ['overall', 'URL', 'Channel', 'Campaign'];
    const entities: UpsertStandardEntityInput[] = [];
    const warnings: string[] = [];

    for (const dim of dimensionsToFetch) {
      if (getClarityDailyRequestsUsed(params.tenantId, projectId, nowDate) >= CLARITY_DAILY_REQUEST_LIMIT) {
        warnings.push(`Skipped ${dim} dimension: daily Clarity API request cap (${CLARITY_DAILY_REQUEST_LIMIT}) reached.`);
        break;
      }
      const res = await fetchClarityLiveInsights({
        apiToken: creds.apiToken,
        numOfDays,
        dimension1: dim === 'overall' ? undefined : dim,
        fetchImpl: params.fetchImpl,
        retryOpts: params.retryOpts,
      });
      incrementClarityDailyRequests(params.tenantId, projectId, 1, nowDate);

      if (!res.ok) {
        if (res.code === 'CLARITY_INVALID_OR_EXPIRED_TOKEN') {
          await markClarityReconnectRequired(params.tenantId, res.error);
          return makeFail(res.error);
        }
        if (res.code === 'CLARITY_RATE_LIMIT_EXCEEDED' && entities.length === 0) {
          return makeFail(res.error);
        }
        if (dim === 'overall') {
          return makeFail(res.error);
        }
        warnings.push(`${dim} breakdown unavailable: ${res.error}`);
        continue;
      }

      entities.push(
        ...normalizeClarityInsightsToEntities({
          projectId,
          numOfDays,
          dimensionType: dim,
          metrics: res.metrics,
          nowDate,
        })
      );
    }

    const upsertRes = await upsertStandardEntities(params.tenantId, entities);
    const status: ClaritySyncSummary['status'] = warnings.length > 0 ? 'PARTIAL' : 'SUCCESS';
    let persistStatus = toPersistenceStatus(false, 'Supabase is not configured; stored in memory fallback.');

    const completedIso = new Date().toISOString();
    const memJobs = memoryClaritySyncJobs.get(params.tenantId) || [];
    memJobs.unshift({
      status,
      recordsImported: upsertRes.upsertedCount,
      errorMessage: warnings.length > 0 ? warnings.join(' | ') : null,
      startedAt: nowIso,
      completedAt: completedIso,
    });
    memoryClaritySyncJobs.set(params.tenantId, memJobs.slice(0, 15));

    if (isSupabaseConfigured()) {
      try {
        const updRes = await sbUpdate(
          'tenant_integrations',
          `?user_id=eq.${encodeURIComponent(params.tenantId)}&provider_key=eq.microsoft_clarity`,
          {
            last_sync_attempt_at: nowIso,
            last_successful_sync_at: nowIso,
            imported_record_count: upsertRes.upsertedCount,
            last_error: warnings[0] ?? null,
            updated_at: completedIso,
          }
        );
        const jobRes = await sbInsert('integration_sync_jobs', {
          user_id: params.tenantId,
          provider_key: 'microsoft_clarity',
          status,
          records_imported: upsertRes.upsertedCount,
          error_message: warnings.length > 0 ? warnings.join(' | ') : null,
          started_at: nowIso,
          completed_at: completedIso,
        });
        persistStatus = toPersistenceStatus(
          upsertRes.persistedToSupabase && updRes.ok && jobRes.ok,
          upsertRes.persistenceError ||
            (!jobRes.ok ? jobRes.error || `Sync job insert failed (${jobRes.status})` : updRes.error || `Integration update failed (${updRes.status})`)
        );
      } catch (err) {
        persistStatus = toPersistenceStatus(false, err);
      }
    }

    const summary: ClaritySyncSummary = {
      tenantId: params.tenantId,
      projectId,
      numOfDays,
      status,
      lastAttemptedSyncAt: nowIso,
      lastSuccessfulSyncAt: nowIso,
      recordsRetrieved: upsertRes.upsertedCount,
      apiRequestsUsedToday: getClarityDailyRequestsUsed(params.tenantId, projectId, nowDate),
      dailyRequestLimit: CLARITY_DAILY_REQUEST_LIMIT,
      durationMs: Date.now() - startedMs,
      warnings,
      error: null,
      persistedToSupabase: persistStatus.persistedToSupabase,
      persistenceError: persistStatus.persistenceError,
    };
    memoryClaritySyncSummaries.set(params.tenantId, summary);
    const curMem = memoryClarityIntegrations.get(params.tenantId);
    if (curMem) {
      memoryClarityIntegrations.set(params.tenantId, {
        ...curMem,
        lastSyncAttemptAt: nowIso,
        lastSuccessfulSyncAt: nowIso,
        importedRecordCount: upsertRes.upsertedCount,
        lastError: warnings[0] ?? null,
      });
    }
    return summary;
  })();

  claritySyncLocks.set(params.tenantId, work);
  try {
    return await work;
  } finally {
    claritySyncLocks.delete(params.tenantId);
  }
}

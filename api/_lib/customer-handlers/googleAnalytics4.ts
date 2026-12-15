import crypto from 'node:crypto';
import { getRedisClient } from '../redis.js';
import { isSupabaseConfigured, sbInsert, sbSelect, sbUpdate, sbUpsert } from '../supabase-admin.js';
import { toPersistenceStatus } from './persistenceStatus.js';
import { upsertStandardEntities, type UpsertStandardEntityInput } from './standardBusinessModel.js';
import { decryptTokenPayload, encryptTokenPayload } from './tokenCrypto.js';

export type FetchLike = typeof fetch;

export interface Ga4OAuthStateRecord {
  state: string;
  userId: string;
  tenantId: string;
  providerKey: 'google_analytics_4';
  createdAt: number;
  expiresAt: number;
}

export interface StoredGa4Tokens {
  access_token: string;
  refresh_token?: string;
  expiry_date: number;
  scope?: string;
  token_type?: string;
  selectedPropertyId?: string;
  selectedPropertyName?: string;
  timeZone?: string;
  currencyCode?: string;
  webStreams?: Array<{ streamId: string; displayName: string; measurementId: string | null; defaultUri: string | null }>;
}

export interface Ga4PropertySummary {
  accountId: string;
  accountName: string;
  propertyId: string;
  displayName: string;
  propertyType?: string;
}

export interface Ga4SyncSummary {
  tenantId: string;
  propertyId: string;
  propertyName: string;
  timeZone: string | null;
  mode: 'INITIAL' | 'INCREMENTAL';
  status: 'SUCCESS' | 'PARTIAL' | 'FAILED';
  lastAttemptedSyncAt: string;
  lastSuccessfulSyncAt: string | null;
  dateRangeStart: string | null;
  dateRangeEnd: string | null;
  recordsRetrieved: number;
  durationMs: number;
  warnings: string[];
  error: string | null;
  persistedToSupabase: boolean;
  persistenceError: string | null;
}

export interface Ga4IntegrationState {
  connectionStatus: 'DISCONNECTED' | 'CONNECTED' | 'RECONNECT_REQUIRED' | 'ERROR';
  accountReference: string | null;
  lastSuccessfulSyncAt: string | null;
  lastSyncAttemptAt: string | null;
  importedRecordCount: number;
  lastError: string | null;
  encryptedTokens: string | null;
  selectedPropertyId: string | null;
  selectedPropertyName: string | null;
  timeZone: string | null;
  currencyCode: string | null;
  webStreams: Array<{ streamId: string; displayName: string; measurementId: string | null; defaultUri: string | null }>;
  syncSummary: Ga4SyncSummary | null;
}

const STATE_TTL_SECONDS = 600;
const memoryGa4States = new Map<string, Ga4OAuthStateRecord>();
const memoryGa4Integrations = new Map<string, Omit<Ga4IntegrationState, 'syncSummary'>>();
const memoryGa4SyncSummaries = new Map<string, Ga4SyncSummary>();
const ga4RefreshLocks = new Map<string, Promise<{ ok: true; accessToken: string } | { ok: false; code: 'NOT_CONNECTED' | 'OAUTH_RECONNECT_REQUIRED'; error: string }>>();
const ga4SyncLocks = new Map<string, Promise<Ga4SyncSummary>>();

export function clearGa4MemoryStoresForTest(): void {
  memoryGa4States.clear();
  memoryGa4Integrations.clear();
  memoryGa4SyncSummaries.clear();
  ga4RefreshLocks.clear();
  ga4SyncLocks.clear();
}

export function resolveGa4RedirectUri(): string {
  const explicit = process.env.GOOGLE_GA4_REDIRECT_URI?.trim();
  if (explicit) return explicit;
  const sheetsUri = process.env.GOOGLE_OAUTH_REDIRECT_URI?.trim();
  if (sheetsUri) {
    return `${new URL(sheetsUri).origin}/api/customer?route=google-analytics-callback`;
  }
  return '';
}

function stateRedisKey(state: string): string {
  return `oauth_state:google_analytics_4:${state}`;
}

export async function createGa4OAuthState(userId: string, tenantId: string): Promise<string> {
  const state = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  const record: Ga4OAuthStateRecord = {
    state,
    userId,
    tenantId,
    providerKey: 'google_analytics_4',
    createdAt: now,
    expiresAt: now + STATE_TTL_SECONDS * 1000,
  };
  memoryGa4States.set(state, record);
  if (process.env.REDIS_URL) {
    try {
      const redis = await getRedisClient();
      await redis.set(stateRedisKey(state), JSON.stringify(record), { EX: STATE_TTL_SECONDS });
    } catch {
      // Memory fallback already set
    }
  }
  return state;
}

export async function consumeGa4OAuthState(
  state: string,
  expectedUserId: string,
  expectedTenantId: string
): Promise<{ valid: true; record: Ga4OAuthStateRecord } | { valid: false; reason: string }> {
  if (!state || typeof state !== 'string' || state.length < 16) {
    return { valid: false, reason: 'invalid_state' };
  }

  let record: Ga4OAuthStateRecord | null = null;
  if (process.env.REDIS_URL) {
    try {
      const redis = await getRedisClient();
      const key = stateRedisKey(state);
      const raw = await redis.get(key);
      if (raw) {
        await redis.del(key);
        record = JSON.parse(raw) as Ga4OAuthStateRecord;
      }
    } catch {
      // Fall through
    }
  }
  if (!record) {
    record = memoryGa4States.get(state) || null;
  }
  memoryGa4States.delete(state);

  if (!record) return { valid: false, reason: 'state_not_found_or_replayed' };
  if (Date.now() > record.expiresAt) return { valid: false, reason: 'state_expired' };
  if (record.userId !== expectedUserId || record.tenantId !== expectedTenantId) {
    return { valid: false, reason: 'tenant_mismatch' };
  }
  return { valid: true, record };
}

export async function exchangeGa4AuthCode(
  code: string,
  fetchImpl: FetchLike = fetch
): Promise<{ ok: true; tokens: StoredGa4Tokens } | { ok: false; error: string }> {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim();
  const redirectUri = resolveGa4RedirectUri();
  if (!clientId || !clientSecret || !redirectUri) {
    return { ok: false, error: 'Google OAuth credentials for GA4 are not configured.' };
  }

  const res = await fetchImpl('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }).toString(),
  });
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) {
    return { ok: false, error: json.error_description || json.error || `Google token error (${res.status})` };
  }

  return {
    ok: true,
    tokens: {
      access_token: String(json.access_token),
      refresh_token: json.refresh_token ? String(json.refresh_token) : undefined,
      expiry_date: Date.now() + Number(json.expires_in || 3600) * 1000,
      scope: json.scope ? String(json.scope) : 'https://www.googleapis.com/auth/analytics.readonly',
      token_type: json.token_type ? String(json.token_type) : 'Bearer',
    },
  };
}

export async function saveGa4Connection(
  tenantId: string,
  tokens: StoredGa4Tokens,
  accountReference?: string
) {
  const prev = await getGa4IntegrationState(tenantId);
  let mergedTokens = tokens;
  if (prev.encryptedTokens) {
    try {
      const old = decryptTokenPayload<StoredGa4Tokens>(prev.encryptedTokens);
      mergedTokens = {
        ...old,
        ...tokens,
        refresh_token: tokens.refresh_token || old.refresh_token,
      };
    } catch {
      // Ignore old corrupt tokens
    }
  }
  const encrypted = encryptTokenPayload(mergedTokens);
  const nowIso = new Date().toISOString();
  const ref = accountReference || prev.accountReference || 'Google Analytics 4 (Select Property)';

  memoryGa4Integrations.set(tenantId, {
    connectionStatus: 'CONNECTED',
    accountReference: ref,
    lastSuccessfulSyncAt: prev.lastSuccessfulSyncAt,
    lastSyncAttemptAt: prev.lastSyncAttemptAt,
    importedRecordCount: prev.importedRecordCount,
    lastError: null,
    encryptedTokens: encrypted,
    selectedPropertyId: mergedTokens.selectedPropertyId || null,
    selectedPropertyName: mergedTokens.selectedPropertyName || null,
    timeZone: mergedTokens.timeZone || null,
    currencyCode: mergedTokens.currencyCode || null,
    webStreams: mergedTokens.webStreams || [],
  });

  if (!isSupabaseConfigured()) {
    return toPersistenceStatus(false, 'Supabase is not configured; stored in memory fallback.');
  }
  try {
    const dbRes = await sbUpsert(
      'tenant_integrations',
      {
        user_id: tenantId,
        provider_key: 'google_analytics_4',
        connection_status: 'CONNECTED',
        account_reference: ref,
        encrypted_tokens: encrypted,
        last_error: null,
        updated_at: nowIso,
      },
      'user_id,provider_key'
    );
    return toPersistenceStatus(dbRes.ok, dbRes.error || `Database upsert failed (${dbRes.status})`);
  } catch (err) {
    return toPersistenceStatus(false, err);
  }
}

export async function getGa4IntegrationState(tenantId: string): Promise<Ga4IntegrationState> {
  const mem = memoryGa4Integrations.get(tenantId);
  const syncSummary = memoryGa4SyncSummaries.get(tenantId) || null;

  if (isSupabaseConfigured()) {
    const res = await sbSelect<any[]>(
      'tenant_integrations',
      `?user_id=eq.${encodeURIComponent(tenantId)}&provider_key=eq.google_analytics_4&limit=1`
    );
    if (res.ok && Array.isArray(res.data) && res.data[0]) {
      const row = res.data[0];
      let meta: Partial<StoredGa4Tokens> = {};
      if (row.encrypted_tokens) {
        try {
          meta = decryptTokenPayload<StoredGa4Tokens>(row.encrypted_tokens);
        } catch {
          // Ignore decrypt errors here
        }
      }
      return {
        connectionStatus: (row.connection_status || 'DISCONNECTED') as Ga4IntegrationState['connectionStatus'],
        accountReference: row.account_reference || null,
        lastSuccessfulSyncAt: row.last_successful_sync_at || null,
        lastSyncAttemptAt: row.last_sync_attempt_at || null,
        importedRecordCount: Number(row.imported_record_count || 0),
        lastError: row.last_error || null,
        encryptedTokens: row.encrypted_tokens || null,
        selectedPropertyId: meta.selectedPropertyId || mem?.selectedPropertyId || null,
        selectedPropertyName: meta.selectedPropertyName || mem?.selectedPropertyName || null,
        timeZone: meta.timeZone || mem?.timeZone || null,
        currencyCode: meta.currencyCode || mem?.currencyCode || null,
        webStreams: meta.webStreams || mem?.webStreams || [],
        syncSummary,
      };
    }
  }

  return mem
    ? { ...mem, syncSummary }
    : {
        connectionStatus: 'DISCONNECTED',
        accountReference: null,
        lastSuccessfulSyncAt: null,
        lastSyncAttemptAt: null,
        importedRecordCount: 0,
        lastError: null,
        encryptedTokens: null,
        selectedPropertyId: null,
        selectedPropertyName: null,
        timeZone: null,
        currencyCode: null,
        webStreams: [],
        syncSummary,
      };
}

async function markGa4ReconnectRequired(tenantId: string, reason: string): Promise<void> {
  const cur = await getGa4IntegrationState(tenantId);
  memoryGa4Integrations.set(tenantId, {
    ...cur,
    connectionStatus: 'RECONNECT_REQUIRED',
    lastError: reason,
  });
  if (isSupabaseConfigured()) {
    await sbUpdate(
      'tenant_integrations',
      `?user_id=eq.${encodeURIComponent(tenantId)}&provider_key=eq.google_analytics_4`,
      {
        connection_status: 'RECONNECT_REQUIRED',
        last_error: reason,
        updated_at: new Date().toISOString(),
      }
    ).catch(() => {});
  }
}

export async function disconnectGa4(tenantId: string, fetchImpl: FetchLike = fetch) {
  const cur = await getGa4IntegrationState(tenantId);
  if (cur.encryptedTokens) {
    try {
      const tokens = decryptTokenPayload<StoredGa4Tokens>(cur.encryptedTokens);
      const tokenToRevoke = tokens.refresh_token || tokens.access_token;
      if (tokenToRevoke) {
        await fetchImpl(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(tokenToRevoke)}`, {
          method: 'POST',
        }).catch(() => {});
      }
    } catch {
      // Ignore decrypt errors on disconnect
    }
  }

  memoryGa4Integrations.set(tenantId, {
    connectionStatus: 'DISCONNECTED',
    accountReference: null,
    lastSuccessfulSyncAt: cur.lastSuccessfulSyncAt,
    lastSyncAttemptAt: cur.lastSyncAttemptAt,
    importedRecordCount: cur.importedRecordCount,
    lastError: null,
    encryptedTokens: null,
    selectedPropertyId: null,
    selectedPropertyName: null,
    timeZone: null,
    currencyCode: null,
    webStreams: [],
  });
  memoryGa4SyncSummaries.delete(tenantId);

  if (!isSupabaseConfigured()) {
    return toPersistenceStatus(false, 'Supabase is not configured; updated memory fallback.');
  }
  try {
    const dbRes = await sbUpsert(
      'tenant_integrations',
      {
        user_id: tenantId,
        provider_key: 'google_analytics_4',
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

export async function getValidGa4AccessToken(
  tenantId: string,
  fetchImpl: FetchLike = fetch
): Promise<{ ok: true; accessToken: string } | { ok: false; code: 'NOT_CONNECTED' | 'OAUTH_RECONNECT_REQUIRED'; error: string }> {
  const existing = ga4RefreshLocks.get(tenantId);
  if (existing) return existing;

  const work = (async () => {
    const state = await getGa4IntegrationState(tenantId);
    if (!state.encryptedTokens || state.connectionStatus === 'DISCONNECTED') {
      return { ok: false as const, code: 'NOT_CONNECTED' as const, error: 'Google Analytics 4 is not connected.' };
    }
    if (state.connectionStatus === 'RECONNECT_REQUIRED') {
      return { ok: false as const, code: 'OAUTH_RECONNECT_REQUIRED' as const, error: state.lastError || 'Reconnect required.' };
    }

    let tokens: StoredGa4Tokens;
    try {
      tokens = decryptTokenPayload<StoredGa4Tokens>(state.encryptedTokens);
    } catch {
      return { ok: false as const, code: 'OAUTH_RECONNECT_REQUIRED' as const, error: 'Stored credentials invalid.' };
    }

    if (Date.now() < (tokens.expiry_date || 0) - 60_000 && tokens.access_token) {
      return { ok: true as const, accessToken: tokens.access_token };
    }

    if (!tokens.refresh_token) {
      await markGa4ReconnectRequired(tenantId, 'Google Analytics session expired; reconnect required.');
      return { ok: false as const, code: 'OAUTH_RECONNECT_REQUIRED' as const, error: 'Session expired; reconnect required.' };
    }

    const res = await fetchImpl('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_OAUTH_CLIENT_ID || '',
        client_secret: process.env.GOOGLE_OAUTH_CLIENT_SECRET || '',
        refresh_token: tokens.refresh_token,
        grant_type: 'refresh_token',
      }).toString(),
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || !json.access_token) {
      const msg = json.error_description || json.error || 'Google Analytics refresh failed; reconnect required.';
      await markGa4ReconnectRequired(tenantId, msg);
      return { ok: false as const, code: 'OAUTH_RECONNECT_REQUIRED' as const, error: msg };
    }

    const updated: StoredGa4Tokens = {
      ...tokens,
      access_token: String(json.access_token),
      refresh_token: json.refresh_token ? String(json.refresh_token) : tokens.refresh_token,
      expiry_date: Date.now() + Number(json.expires_in || 3600) * 1000,
    };
    await saveGa4Connection(tenantId, updated, state.accountReference || undefined);
    return { ok: true as const, accessToken: updated.access_token };
  })();

  ga4RefreshLocks.set(tenantId, work);
  try {
    return await work;
  } finally {
    ga4RefreshLocks.delete(tenantId);
  }
}

function sleep(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function ga4FetchWithRetry(
  url: string,
  init: RequestInit,
  fetchImpl: FetchLike,
  opts?: { maxRetries?: number; baseDelayMs?: number }
): Promise<Response> {
  const maxRetries = opts?.maxRetries ?? 3;
  const baseDelayMs = opts?.baseDelayMs ?? 250;
  let lastErr: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetchImpl(url, init);
      if (res.status === 429 || (res.status >= 500 && res.status <= 599)) {
        if (attempt < maxRetries) {
          const retryAfter = Number(res.headers?.get?.('retry-after') || 0);
          const delayMs = retryAfter > 0 ? retryAfter * 1000 : baseDelayMs * Math.pow(2, attempt);
          await sleep(delayMs);
          continue;
        }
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
  throw lastErr instanceof Error ? lastErr : new Error('Google Analytics network request failed');
}

export async function listGa4AccountSummaries(
  tenantId: string,
  fetchImpl: FetchLike = fetch,
  retryOpts?: { maxRetries?: number; baseDelayMs?: number }
): Promise<{ ok: true; properties: Ga4PropertySummary[] } | { ok: false; status: number; code: string; error: string }> {
  const tokenRes = await getValidGa4AccessToken(tenantId, fetchImpl);
  if (!tokenRes.ok) {
    return { ok: false, status: 401, code: tokenRes.code, error: tokenRes.error };
  }

  const properties: Ga4PropertySummary[] = [];
  let pageToken: string | null = null;
  let guard = 0;

  while (guard < 25) {
    guard++;
    const ptParam = pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '';
    const res = await ga4FetchWithRetry(
      `https://analyticsadmin.googleapis.com/v1beta/accountSummaries?pageSize=200${ptParam}`,
      { headers: { Authorization: `Bearer ${tokenRes.accessToken}` } },
      fetchImpl,
      retryOpts
    );
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401) {
        await markGa4ReconnectRequired(tenantId, json.error?.message || 'Google Analytics authorization revoked.');
      }
      return {
        ok: false,
        status: res.status,
        code: 'GA4_ADMIN_ERROR',
        error: json.error?.message || `Google Analytics Admin API returned HTTP ${res.status}`,
      };
    }

    const summaries = Array.isArray(json.accountSummaries) ? json.accountSummaries : [];
    for (const acc of summaries) {
      const accountId = String(acc.account || '').replace(/^accounts\//, '');
      const accountName = String(acc.displayName || accountId);
      const propList = Array.isArray(acc.propertySummaries) ? acc.propertySummaries : [];
      for (const p of propList) {
        const propertyId = String(p.property || '').replace(/^properties\//, '');
        if (!propertyId) continue;
        properties.push({
          accountId,
          accountName,
          propertyId,
          displayName: String(p.displayName || `Property ${propertyId}`),
          propertyType: p.propertyType ? String(p.propertyType) : undefined,
        });
      }
    }

    pageToken = json.nextPageToken ? String(json.nextPageToken) : null;
    if (!pageToken) break;
  }

  return { ok: true, properties };
}

export async function selectGa4PropertyAndTest(params: {
  tenantId: string;
  propertyId: string;
  fetchImpl?: FetchLike;
  retryOpts?: { maxRetries?: number; baseDelayMs?: number };
}) {
  const fetchImpl = params.fetchImpl || fetch;
  const cleanPropertyId = String(params.propertyId || '').replace(/^properties\//, '').trim();
  if (!cleanPropertyId || !/^\d+$/.test(cleanPropertyId)) {
    return {
      ok: false as const,
      status: 400,
      error: 'A valid numeric GA4 Property ID is required (not a G-XXXXXXXXXX Measurement ID).',
    };
  }

  const tokenRes = await getValidGa4AccessToken(params.tenantId, fetchImpl);
  if (!tokenRes.ok) {
    return { ok: false as const, status: 401, error: tokenRes.error };
  }

  // 1. Property details (timezone, currency, displayName)
  const propRes = await ga4FetchWithRetry(
    `https://analyticsadmin.googleapis.com/v1beta/properties/${encodeURIComponent(cleanPropertyId)}`,
    { headers: { Authorization: `Bearer ${tokenRes.accessToken}` } },
    fetchImpl,
    params.retryOpts
  );
  const propJson: any = await propRes.json().catch(() => ({}));
  if (!propRes.ok) {
    return {
      ok: false as const,
      status: propRes.status,
      error: propJson.error?.message || `Unable to access GA4 Property ${cleanPropertyId} (HTTP ${propRes.status}).`,
    };
  }

  // 2. Web Data Streams
  const streamsRes = await ga4FetchWithRetry(
    `https://analyticsadmin.googleapis.com/v1beta/properties/${encodeURIComponent(cleanPropertyId)}/dataStreams`,
    { headers: { Authorization: `Bearer ${tokenRes.accessToken}` } },
    fetchImpl,
    params.retryOpts
  );
  const streamsJson: any = await streamsRes.json().catch(() => ({}));
  const webStreams = (Array.isArray(streamsJson.dataStreams) ? streamsJson.dataStreams : [])
    .filter((s: any) => !s.type || s.type === 'WEB_DATA_STREAM')
    .map((s: any) => ({
      streamId: String(s.name || '').split('/').pop() || '',
      displayName: String(s.displayName || 'Web Stream'),
      measurementId: s.webStreamData?.measurementId ? String(s.webStreamData.measurementId) : null,
      defaultUri: s.webStreamData?.defaultUri ? String(s.webStreamData.defaultUri) : null,
    }));

  // 3. Real test report via Data API before confirming connection
  const testRes = await ga4FetchWithRetry(
    `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(cleanPropertyId)}:runReport`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokenRes.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        dateRanges: [{ startDate: '7daysAgo', endDate: 'today' }],
        metrics: [{ name: 'activeUsers' }, { name: 'sessions' }],
        limit: 1,
      }),
    },
    fetchImpl,
    params.retryOpts
  );
  const testJson: any = await testRes.json().catch(() => ({}));
  if (!testRes.ok) {
    return {
      ok: false as const,
      status: testRes.status,
      error: testJson.error?.message || `GA4 Data API test report failed (HTTP ${testRes.status}).`,
    };
  }

  const propertyName = String(propJson.displayName || `GA4 Property ${cleanPropertyId}`);
  const timeZone = propJson.timeZone ? String(propJson.timeZone) : null;
  const currencyCode = propJson.currencyCode ? String(propJson.currencyCode) : null;

  const curState = await getGa4IntegrationState(params.tenantId);
  const existingTokens = curState.encryptedTokens
    ? decryptTokenPayload<StoredGa4Tokens>(curState.encryptedTokens)
    : { access_token: tokenRes.accessToken, expiry_date: Date.now() + 3600_000 };

  await saveGa4Connection(
    params.tenantId,
    {
      ...existingTokens,
      selectedPropertyId: cleanPropertyId,
      selectedPropertyName: propertyName,
      timeZone: timeZone || undefined,
      currencyCode: currencyCode || undefined,
      webStreams,
    },
    `${propertyName} (${cleanPropertyId})`
  );

  const syncSummary = await syncGa4Property({
    tenantId: params.tenantId,
    mode: 'INITIAL',
    fetchImpl,
    retryOpts: params.retryOpts,
  });

  return {
    ok: true as const,
    propertyId: cleanPropertyId,
    propertyName,
    timeZone,
    currencyCode,
    webStreams,
    syncSummary,
  };
}

function ga4DateToIso(raw: string): string | null {
  if (/^\d{8}$/.test(raw)) {
    return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  return null;
}

function numVal(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function formatDateYmd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

async function runPaginatedGa4Report(params: {
  accessToken: string;
  propertyId: string;
  startDate: string;
  endDate: string;
  dimensions: string[];
  metrics: string[];
  fetchImpl: FetchLike;
  retryOpts?: { maxRetries?: number; baseDelayMs?: number };
}): Promise<{ ok: true; rows: any[]; headers: { dims: string[]; mets: string[] } } | { ok: false; status: number; error: string }> {
  const rows: any[] = [];
  let offset = 0;
  const limit = 10000;
  let headers: { dims: string[]; mets: string[] } = { dims: params.dimensions, mets: params.metrics };
  let guard = 0;

  while (guard < 20) {
    guard++;
    const res = await ga4FetchWithRetry(
      `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(params.propertyId)}:runReport`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${params.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          dateRanges: [{ startDate: params.startDate, endDate: params.endDate }],
          dimensions: params.dimensions.map((name) => ({ name })),
          metrics: params.metrics.map((name) => ({ name })),
          limit,
          offset,
        }),
      },
      params.fetchImpl,
      params.retryOpts
    );

    const json: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: json.error?.message || `GA4 Data API HTTP ${res.status}`,
      };
    }

    if (Array.isArray(json.dimensionHeaders)) {
      headers.dims = json.dimensionHeaders.map((h: any) => String(h.name));
    }
    if (Array.isArray(json.metricHeaders)) {
      headers.mets = json.metricHeaders.map((h: any) => String(h.name));
    }

    const batch = Array.isArray(json.rows) ? json.rows : [];
    rows.push(...batch);
    const totalRows = Number(json.rowCount ?? rows.length);
    if (batch.length < limit || rows.length >= totalRows) break;
    offset += limit;
  }

  return { ok: true, rows, headers };
}

function rowToRecord(row: any, headers: { dims: string[]; mets: string[] }): Record<string, string> {
  const out: Record<string, string> = {};
  (row.dimensionValues || []).forEach((dv: any, i: number) => {
    const k = headers.dims[i];
    if (k) out[k] = String(dv?.value ?? '');
  });
  (row.metricValues || []).forEach((mv: any, i: number) => {
    const k = headers.mets[i];
    if (k) out[k] = String(mv?.value ?? '');
  });
  return out;
}

export async function syncGa4Property(params: {
  tenantId: string;
  mode?: 'INITIAL' | 'INCREMENTAL';
  lookbackDays?: number;
  now?: Date;
  fetchImpl?: FetchLike;
  retryOpts?: { maxRetries?: number; baseDelayMs?: number };
}): Promise<Ga4SyncSummary> {
  const existingLock = ga4SyncLocks.get(params.tenantId);
  if (existingLock) return existingLock;

  const work = (async (): Promise<Ga4SyncSummary> => {
    const startedMs = Date.now();
    const fetchImpl = params.fetchImpl || fetch;
    const state = await getGa4IntegrationState(params.tenantId);
    const propertyId = state.selectedPropertyId || '';
    const propertyName = state.selectedPropertyName || (propertyId ? `GA4 Property ${propertyId}` : 'Unselected');
    const mode: 'INITIAL' | 'INCREMENTAL' =
      params.mode === 'INITIAL' ? 'INITIAL' : state.lastSuccessfulSyncAt ? 'INCREMENTAL' : 'INITIAL';

    const nowDate = params.now || new Date();
    const days = params.lookbackDays ?? (mode === 'INITIAL' ? 90 : 7);
    const startDateObj = new Date(nowDate.getTime() - days * 86400000);
    const startDate = formatDateYmd(startDateObj);
    const endDate = formatDateYmd(nowDate);
    const nowIso = nowDate.toISOString();

    const makeFail = (err: string): Ga4SyncSummary => {
      const s: Ga4SyncSummary = {
        tenantId: params.tenantId,
        propertyId,
        propertyName,
        timeZone: state.timeZone,
        mode,
        status: 'FAILED',
        lastAttemptedSyncAt: nowIso,
        lastSuccessfulSyncAt: state.lastSuccessfulSyncAt,
        dateRangeStart: startDate,
        dateRangeEnd: endDate,
        recordsRetrieved: 0,
        durationMs: Date.now() - startedMs,
        warnings: [],
        error: err,
        persistedToSupabase: false,
        persistenceError: null,
      };
      memoryGa4SyncSummaries.set(params.tenantId, s);
      return s;
    };

    if (!propertyId) {
      return makeFail('No GA4 property selected. Select a GA4 property before syncing.');
    }

    const tokenRes = await getValidGa4AccessToken(params.tenantId, fetchImpl);
    if (!tokenRes.ok) {
      return makeFail(tokenRes.error);
    }

    const warnings: string[] = [];
    const entities: UpsertStandardEntityInput[] = [];

    // 1. Daily Traffic & Engagement
    const dailyRes = await runPaginatedGa4Report({
      accessToken: tokenRes.accessToken,
      propertyId,
      startDate,
      endDate,
      dimensions: ['date'],
      metrics: ['totalUsers', 'activeUsers', 'newUsers', 'sessions', 'engagedSessions', 'screenPageViews', 'bounceRate', 'engagementRate', 'userEngagementDuration', 'eventCount', 'keyEvents'],
      fetchImpl,
      retryOpts: params.retryOpts,
    });
    if (!dailyRes.ok) {
      if (dailyRes.status === 401) await markGa4ReconnectRequired(params.tenantId, dailyRes.error);
      return makeFail(dailyRes.error);
    }

    for (const r of dailyRes.rows) {
      const rec = rowToRecord(r, dailyRes.headers);
      const iso = ga4DateToIso(rec.date || '');
      if (!iso) continue;
      const visitors = numVal(rec.totalUsers);
      const newVisitors = numVal(rec.newUsers);
      const sessions = numVal(rec.sessions);
      const engagedSessions = numVal(rec.engagedSessions);
      const pageViews = numVal(rec.screenPageViews);
      const engDuration = numVal(rec.userEngagementDuration);
      const avgEngagementTime =
        engDuration !== null && sessions !== null && sessions > 0 ? Number((engDuration / sessions).toFixed(1)) : null;

      entities.push({
        entityType: 'website_analytics',
        provider: 'google_analytics_4',
        providerRecordId: `ga4:${propertyId}:daily:${iso}`,
        sourceTimestamp: `${iso}T00:00:00Z`,
        currency: state.currencyCode,
        reportingPeriod: iso.slice(0, 7),
        payload: {
          ga4_report_type: 'daily',
          property_id: propertyId,
          property_name: propertyName,
          timezone: state.timeZone,
          event_date: iso,
          visitors,
          active_users: numVal(rec.activeUsers),
          new_visitors: newVisitors,
          returning_visitors:
            visitors !== null && newVisitors !== null && visitors >= newVisitors ? visitors - newVisitors : null,
          sessions,
          engaged_sessions: engagedSessions,
          page_views: pageViews,
          views_per_session: pageViews !== null && sessions !== null && sessions > 0 ? Number((pageViews / sessions).toFixed(2)) : null,
          bounce_rate: numVal(rec.bounceRate) !== null ? Number((numVal(rec.bounceRate)! * 100).toFixed(2)) : null,
          engagement_rate: numVal(rec.engagementRate) !== null ? Number((numVal(rec.engagementRate)! * 100).toFixed(2)) : null,
          avg_engagement_time: avgEngagementTime,
          event_count: numVal(rec.eventCount),
          key_events: numVal(rec.keyEvents),
          source_provider: 'google_analytics_4',
        },
      });
    }

    // 2. Acquisition Channels (date + channel + source + medium + campaign)
    const acqRes = await runPaginatedGa4Report({
      accessToken: tokenRes.accessToken,
      propertyId,
      startDate,
      endDate,
      dimensions: ['date', 'sessionDefaultChannelGroup', 'sessionSource', 'sessionMedium', 'sessionCampaignName'],
      metrics: ['totalUsers', 'newUsers', 'sessions', 'engagedSessions', 'keyEvents'],
      fetchImpl,
      retryOpts: params.retryOpts,
    });
    if (!acqRes.ok) {
      warnings.push(`Acquisition breakdown unavailable: ${acqRes.error}`);
    } else {
      for (const r of acqRes.rows) {
        const rec = rowToRecord(r, acqRes.headers);
        const iso = ga4DateToIso(rec.date || '');
        if (!iso) continue;
        const ch = rec.sessionDefaultChannelGroup || 'Unassigned';
        const src = rec.sessionSource || '(not set)';
        const med = rec.sessionMedium || '(none)';
        const camp = rec.sessionCampaignName || '';
        const users = numVal(rec.totalUsers);
        const lowerCh = ch.toLowerCase();

        entities.push({
          entityType: 'website_analytics',
          provider: 'google_analytics_4',
          providerRecordId: `ga4:${propertyId}:acq:${iso}:${ch}:${src}:${med}:${camp}`.slice(0, 180),
          sourceTimestamp: `${iso}T00:00:00Z`,
          currency: state.currencyCode,
          reportingPeriod: iso.slice(0, 7),
          payload: {
            ga4_report_type: 'acquisition',
            property_id: propertyId,
            event_date: iso,
            channel: ch,
            source: src,
            medium: med,
            campaign_name: camp || null,
            channel_sessions: numVal(rec.sessions),
            channel_engaged_sessions: numVal(rec.engagedSessions),
            channel_key_events: numVal(rec.keyEvents),
            organic_visitors: lowerCh.includes('organic') ? users : null,
            direct_visitors: lowerCh.includes('direct') ? users : null,
            referral_visitors: lowerCh.includes('referral') ? users : null,
            social_visitors: lowerCh.includes('social') ? users : null,
            paid_visitors: lowerCh.includes('paid') ? users : null,
            source_provider: 'google_analytics_4',
          },
        });
      }
    }

    // 3. Landing Pages
    const lpRes = await runPaginatedGa4Report({
      accessToken: tokenRes.accessToken,
      propertyId,
      startDate,
      endDate,
      dimensions: ['date', 'landingPagePlusQueryString'],
      metrics: ['sessions', 'totalUsers', 'screenPageViews', 'engagementRate', 'keyEvents'],
      fetchImpl,
      retryOpts: params.retryOpts,
    });
    if (!lpRes.ok) {
      warnings.push(`Landing page breakdown unavailable: ${lpRes.error}`);
    } else {
      for (const r of lpRes.rows) {
        const rec = rowToRecord(r, lpRes.headers);
        const iso = ga4DateToIso(rec.date || '');
        const lp = rec.landingPagePlusQueryString || '/';
        if (!iso) continue;
        entities.push({
          entityType: 'website_analytics',
          provider: 'google_analytics_4',
          providerRecordId: `ga4:${propertyId}:lp:${iso}:${lp}`.slice(0, 180),
          sourceTimestamp: `${iso}T00:00:00Z`,
          currency: state.currencyCode,
          reportingPeriod: iso.slice(0, 7),
          payload: {
            ga4_report_type: 'landing_page',
            property_id: propertyId,
            event_date: iso,
            landing_page: lp,
            landing_page_sessions: numVal(rec.sessions),
            landing_page_views: numVal(rec.screenPageViews),
            landing_page_engagement_rate: numVal(rec.engagementRate) !== null ? Number((numVal(rec.engagementRate)! * 100).toFixed(2)) : null,
            landing_page_key_events: numVal(rec.keyEvents),
            source_provider: 'google_analytics_4',
          },
        });
      }
    }

    // 4. Device & Geography
    const geoRes = await runPaginatedGa4Report({
      accessToken: tokenRes.accessToken,
      propertyId,
      startDate,
      endDate,
      dimensions: ['date', 'deviceCategory', 'country', 'region'],
      metrics: ['totalUsers', 'sessions', 'engagedSessions'],
      fetchImpl,
      retryOpts: params.retryOpts,
    });
    if (!geoRes.ok) {
      warnings.push(`Device & geography breakdown unavailable: ${geoRes.error}`);
    } else {
      for (const r of geoRes.rows) {
        const rec = rowToRecord(r, geoRes.headers);
        const iso = ga4DateToIso(rec.date || '');
        if (!iso) continue;
        entities.push({
          entityType: 'website_analytics',
          provider: 'google_analytics_4',
          providerRecordId: `ga4:${propertyId}:geo:${iso}:${rec.deviceCategory || 'unknown'}:${rec.country || 'unknown'}:${rec.region || ''}`.slice(0, 180),
          sourceTimestamp: `${iso}T00:00:00Z`,
          currency: state.currencyCode,
          reportingPeriod: iso.slice(0, 7),
          payload: {
            ga4_report_type: 'device_geo',
            property_id: propertyId,
            event_date: iso,
            device: rec.deviceCategory || null,
            country: rec.country || null,
            region: rec.region || null,
            geo_sessions: numVal(rec.sessions),
            geo_engaged_sessions: numVal(rec.engagedSessions),
            source_provider: 'google_analytics_4',
          },
        });
      }
    }

    const upsertRes = await upsertStandardEntities(params.tenantId, entities);
    const status: Ga4SyncSummary['status'] = warnings.length > 0 ? 'PARTIAL' : 'SUCCESS';
    let persistStatus = toPersistenceStatus(false, 'Supabase is not configured; stored in memory fallback.');

    if (isSupabaseConfigured()) {
      try {
        const updRes = await sbUpdate(
          'tenant_integrations',
          `?user_id=eq.${encodeURIComponent(params.tenantId)}&provider_key=eq.google_analytics_4`,
          {
            last_sync_attempt_at: nowIso,
            last_successful_sync_at: nowIso,
            imported_record_count: upsertRes.upsertedCount,
            last_error: warnings[0] ?? null,
            updated_at: nowIso,
          }
        );
        const jobRes = await sbInsert('integration_sync_jobs', {
          user_id: params.tenantId,
          provider_key: 'google_analytics_4',
          status,
          records_imported: upsertRes.upsertedCount,
          error_message: warnings.length > 0 ? warnings.join(' | ') : null,
          started_at: nowIso,
          completed_at: new Date().toISOString(),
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

    const summary: Ga4SyncSummary = {
      tenantId: params.tenantId,
      propertyId,
      propertyName,
      timeZone: state.timeZone,
      mode,
      status,
      lastAttemptedSyncAt: nowIso,
      lastSuccessfulSyncAt: nowIso,
      dateRangeStart: startDate,
      dateRangeEnd: endDate,
      recordsRetrieved: upsertRes.upsertedCount,
      durationMs: Date.now() - startedMs,
      warnings,
      error: null,
      persistedToSupabase: persistStatus.persistedToSupabase,
      persistenceError: persistStatus.persistenceError,
    };
    memoryGa4SyncSummaries.set(params.tenantId, summary);
    const curMem = memoryGa4Integrations.get(params.tenantId);
    if (curMem) {
      memoryGa4Integrations.set(params.tenantId, {
        ...curMem,
        lastSyncAttemptAt: nowIso,
        lastSuccessfulSyncAt: nowIso,
        importedRecordCount: upsertRes.upsertedCount,
        lastError: warnings[0] ?? null,
      });
    }
    return summary;
  })();

  ga4SyncLocks.set(params.tenantId, work);
  try {
    return await work;
  } finally {
    ga4SyncLocks.delete(params.tenantId);
  }
}

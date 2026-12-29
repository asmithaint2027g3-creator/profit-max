import crypto from 'node:crypto';
import { getRedisClient } from '../redis.js';
import { isSupabaseConfigured, sbSelect, sbUpdate, sbUpsert } from '../supabase-admin.js';
import { toPersistenceStatus } from './persistenceStatus.js';
import { upsertStandardEntities, type UpsertStandardEntityInput } from './standardBusinessModel.js';
import { decryptTokenPayload, encryptTokenPayload } from './tokenCrypto.js';

export type FetchLike = typeof fetch;

const DEFAULT_META_GRAPH_VERSION = 'v27.0';
const STATE_TTL_SECONDS = 600;
const META_RATE_LIMIT_CODES = new Set([4, 17, 32, 613, 80004]);

export interface MetaAdsOAuthStateRecord {
  state: string;
  userId: string;
  tenantId: string;
  providerKey: 'meta_ads';
  createdAt: number;
  expiresAt: number;
}

export interface StoredMetaAdsTokens {
  access_token: string;
  token_type?: string;
  expiry_date: number;
  issued_at: number;
  scope?: string;
  selectedAdAccountId?: string;
  selectedAdAccountName?: string;
  currency?: string | null;
  timezoneName?: string | null;
}

export interface MetaAdAccountSummary {
  id: string;
  accountId: string;
  name: string;
  currency: string | null;
  timezoneName: string | null;
  accountStatus: number | null;
}

export interface MetaAdsSyncSummary {
  tenantId: string;
  adAccountId: string;
  adAccountName: string;
  currency: string | null;
  timezoneName: string | null;
  status: 'SUCCESS' | 'PARTIAL' | 'FAILED';
  lastAttemptedSyncAt: string;
  lastSuccessfulSyncAt: string | null;
  dateRangeStart: string | null;
  dateRangeEnd: string | null;
  campaignsRetrieved: number;
  adSetsRetrieved: number;
  adsRetrieved: number;
  recordsRetrieved: number;
  durationMs: number;
  warnings: string[];
  error: string | null;
  persistedToSupabase: boolean;
  persistenceError: string | null;
}

export interface MetaAdsIntegrationState {
  connectionStatus: 'DISCONNECTED' | 'CONNECTED' | 'RECONNECT_REQUIRED' | 'ERROR';
  accountReference: string | null;
  lastSuccessfulSyncAt: string | null;
  lastSyncAttemptAt: string | null;
  importedRecordCount: number;
  lastError: string | null;
  encryptedTokens: string | null;
  selectedAdAccountId: string | null;
  selectedAdAccountName: string | null;
  currency: string | null;
  timezoneName: string | null;
  tokenExpiresAt: string | null;
  syncSummary: MetaAdsSyncSummary | null;
}

const memoryMetaStates = new Map<string, MetaAdsOAuthStateRecord>();
const memoryMetaIntegrations = new Map<string, Omit<MetaAdsIntegrationState, 'syncSummary'>>();
const memoryMetaSyncSummaries = new Map<string, MetaAdsSyncSummary>();
const metaSyncLocks = new Map<string, Promise<MetaAdsSyncSummary>>();

export function clearMetaAdsMemoryStoresForTest(): void {
  memoryMetaStates.clear();
  memoryMetaIntegrations.clear();
  memoryMetaSyncSummaries.clear();
  metaSyncLocks.clear();
}

export function resolveMetaGraphVersion(): string {
  return (process.env.META_GRAPH_API_VERSION || DEFAULT_META_GRAPH_VERSION).trim();
}

export function resolveMetaRedirectUri(): string {
  return (process.env.META_REDIRECT_URI || '').trim();
}

function stateRedisKey(state: string): string {
  return `oauth_state:meta_ads:${state}`;
}

export async function createMetaAdsOAuthState(userId: string, tenantId: string): Promise<string> {
  const state = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  const record: MetaAdsOAuthStateRecord = {
    state,
    userId,
    tenantId,
    providerKey: 'meta_ads',
    createdAt: now,
    expiresAt: now + STATE_TTL_SECONDS * 1000,
  };
  memoryMetaStates.set(state, record);
  if (process.env.REDIS_URL) {
    try {
      const redis = await getRedisClient();
      await redis.set(stateRedisKey(state), JSON.stringify(record), { EX: STATE_TTL_SECONDS });
    } catch {
      // Fall back to memory map when Redis is unavailable in local tests
    }
  }
  return state;
}

export async function consumeMetaAdsOAuthState(state: string): Promise<MetaAdsOAuthStateRecord | null> {
  const clean = String(state || '').trim();
  if (!clean) return null;

  let record: MetaAdsOAuthStateRecord | null = null;
  if (process.env.REDIS_URL) {
    try {
      const redis = await getRedisClient();
      const raw = await redis.get(stateRedisKey(clean));
      if (raw) {
        await redis.del(stateRedisKey(clean));
        record = JSON.parse(raw) as MetaAdsOAuthStateRecord;
      }
    } catch {
      // Fallback to memory
    }
  }

  if (!record) {
    record = memoryMetaStates.get(clean) || null;
    memoryMetaStates.delete(clean);
  } else {
    memoryMetaStates.delete(clean);
  }

  if (!record || record.providerKey !== 'meta_ads') return null;
  if (Date.now() > record.expiresAt) return null;
  return record;
}

async function saveMetaIntegrationTokens(
  tenantId: string,
  tokens: StoredMetaAdsTokens,
  accountReference?: string | null
) {
  const encrypted = encryptTokenPayload(tokens);
  const nowIso = new Date().toISOString();
  const ref = accountReference ?? tokens.selectedAdAccountName ?? tokens.selectedAdAccountId ?? 'Meta Ads Account';

  const existing = memoryMetaIntegrations.get(tenantId);
  memoryMetaIntegrations.set(tenantId, {
    connectionStatus: 'CONNECTED',
    accountReference: ref,
    lastSuccessfulSyncAt: existing?.lastSuccessfulSyncAt ?? null,
    lastSyncAttemptAt: existing?.lastSyncAttemptAt ?? null,
    importedRecordCount: existing?.importedRecordCount ?? 0,
    lastError: null,
    encryptedTokens: encrypted,
    selectedAdAccountId: tokens.selectedAdAccountId || null,
    selectedAdAccountName: tokens.selectedAdAccountName || null,
    currency: tokens.currency ?? null,
    timezoneName: tokens.timezoneName ?? null,
    tokenExpiresAt: tokens.expiry_date ? new Date(tokens.expiry_date).toISOString() : null,
  });

  if (!isSupabaseConfigured()) {
    return toPersistenceStatus(false, 'Supabase is not configured; stored in memory fallback.');
  }

  const dbRes = await sbUpsert(
    'tenant_integrations',
    {
      user_id: tenantId,
      provider_key: 'meta_ads',
      connection_status: 'CONNECTED',
      account_reference: ref,
      encrypted_tokens: encrypted,
      last_error: null,
      updated_at: nowIso,
    },
    'user_id,provider_key'
  );
  return toPersistenceStatus(dbRes.ok, dbRes.error || `Database upsert failed (${dbRes.status})`);
}

async function markMetaReconnectRequired(tenantId: string, reason: string): Promise<void> {
  const nowIso = new Date().toISOString();
  const mem = memoryMetaIntegrations.get(tenantId);
  if (mem) {
    mem.connectionStatus = 'RECONNECT_REQUIRED';
    mem.lastError = reason;
    memoryMetaIntegrations.set(tenantId, mem);
  }
  if (isSupabaseConfigured()) {
    await sbUpdate(
      'tenant_integrations',
      `?user_id=eq.${encodeURIComponent(tenantId)}&provider_key=eq.meta_ads`,
      { connection_status: 'RECONNECT_REQUIRED', last_error: reason, updated_at: nowIso }
    );
  }
}

export async function getMetaAdsIntegrationState(tenantId: string): Promise<MetaAdsIntegrationState> {
  const mem = memoryMetaIntegrations.get(tenantId);
  const syncSummary = memoryMetaSyncSummaries.get(tenantId) || null;

  if (isSupabaseConfigured()) {
    const res = await sbSelect<any[]>(
      'tenant_integrations',
      `?user_id=eq.${encodeURIComponent(tenantId)}&provider_key=eq.meta_ads&limit=1`
    );
    if (res.ok && Array.isArray(res.data) && res.data[0]) {
      const row = res.data[0];
      let meta: Partial<StoredMetaAdsTokens> = {};
      if (row.encrypted_tokens) {
        try {
          meta = decryptTokenPayload<StoredMetaAdsTokens>(row.encrypted_tokens);
        } catch {
          meta = {};
        }
      }
      const expired = typeof meta.expiry_date === 'number' && meta.expiry_date <= Date.now();
      return {
        connectionStatus: expired && row.connection_status === 'CONNECTED'
          ? 'RECONNECT_REQUIRED'
          : row.connection_status || 'DISCONNECTED',
        accountReference: row.account_reference ?? null,
        lastSuccessfulSyncAt: row.last_successful_sync_at ?? null,
        lastSyncAttemptAt: row.last_sync_attempt_at ?? null,
        importedRecordCount: Number(row.imported_record_count || 0),
        lastError: expired ? 'Meta access token expired. Reconnect Meta Ads.' : (row.last_error ?? null),
        encryptedTokens: row.encrypted_tokens ?? null,
        selectedAdAccountId: meta.selectedAdAccountId ?? null,
        selectedAdAccountName: meta.selectedAdAccountName ?? null,
        currency: meta.currency ?? null,
        timezoneName: meta.timezoneName ?? null,
        tokenExpiresAt: meta.expiry_date ? new Date(meta.expiry_date).toISOString() : null,
        syncSummary,
      };
    }
  }

  if (mem) {
    return { ...mem, syncSummary };
  }

  return {
    connectionStatus: 'DISCONNECTED',
    accountReference: null,
    lastSuccessfulSyncAt: null,
    lastSyncAttemptAt: null,
    importedRecordCount: 0,
    lastError: null,
    encryptedTokens: null,
    selectedAdAccountId: null,
    selectedAdAccountName: null,
    currency: null,
    timezoneName: null,
    tokenExpiresAt: null,
    syncSummary,
  };
}

export async function exchangeMetaAdsCodeForToken(params: {
  code: string;
  tenantId: string;
  fetchImpl?: FetchLike;
}): Promise<{ ok: true; expiresAt: string } | { ok: false; error: string }> {
  const fetchFn = params.fetchImpl || globalThis.fetch;
  const appId = (process.env.META_APP_ID || '').trim();
  const appSecret = (process.env.META_APP_SECRET || '').trim();
  const redirectUri = resolveMetaRedirectUri();
  const version = resolveMetaGraphVersion();

  if (!appId || !appSecret || !redirectUri) {
    return { ok: false, error: 'Meta OAuth credentials (META_APP_ID, META_APP_SECRET, META_REDIRECT_URI) are missing.' };
  }

  const exchangeUrl =
    `https://graph.facebook.com/${version}/oauth/access_token` +
    `?client_id=${encodeURIComponent(appId)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&client_secret=${encodeURIComponent(appSecret)}` +
    `&code=${encodeURIComponent(params.code)}`;

  const res = await fetchFn(exchangeUrl, { method: 'GET' });
  const body: any = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) {
    return { ok: false, error: body?.error?.message || `Meta token exchange failed (${res.status}).` };
  }

  let finalToken = String(body.access_token);
  let expiresIn = Number(body.expires_in || 3600);

  // Attempt exchange for a 60-day long-lived user token (Meta does not issue refresh_tokens)
  const llUrl =
    `https://graph.facebook.com/${version}/oauth/access_token` +
    `?grant_type=fb_exchange_token` +
    `&client_id=${encodeURIComponent(appId)}` +
    `&client_secret=${encodeURIComponent(appSecret)}` +
    `&fb_exchange_token=${encodeURIComponent(finalToken)}`;

  try {
    const llRes = await fetchFn(llUrl, { method: 'GET' });
    const llBody: any = await llRes.json().catch(() => ({}));
    if (llRes.ok && llBody.access_token) {
      finalToken = String(llBody.access_token);
      if (llBody.expires_in) expiresIn = Number(llBody.expires_in);
    }
  } catch {
    // Keep short-lived token if long-lived upgrade call fails transiently
  }

  const now = Date.now();
  const expiryDate = now + Math.max(60, expiresIn) * 1000;
  await saveMetaIntegrationTokens(params.tenantId, {
    access_token: finalToken,
    token_type: String(body.token_type || 'bearer'),
    expiry_date: expiryDate,
    issued_at: now,
    scope: 'ads_read',
  });

  return { ok: true, expiresAt: new Date(expiryDate).toISOString() };
}

async function getValidMetaToken(
  tenantId: string
): Promise<
  | { ok: true; tokens: StoredMetaAdsTokens; state: MetaAdsIntegrationState }
  | { ok: false; code: 'NOT_CONNECTED' | 'OAUTH_RECONNECT_REQUIRED'; error: string }
> {
  const state = await getMetaAdsIntegrationState(tenantId);
  if (state.connectionStatus === 'DISCONNECTED' || !state.encryptedTokens) {
    return { ok: false, code: 'NOT_CONNECTED', error: 'Meta Ads is not connected for this tenant.' };
  }

  let tokens: StoredMetaAdsTokens;
  try {
    tokens = decryptTokenPayload<StoredMetaAdsTokens>(state.encryptedTokens);
  } catch {
    await markMetaReconnectRequired(tenantId, 'Encrypted Meta token could not be decrypted.');
    return { ok: false, code: 'OAUTH_RECONNECT_REQUIRED', error: 'Meta Ads reconnect required.' };
  }

  if (!tokens.access_token || (typeof tokens.expiry_date === 'number' && tokens.expiry_date <= Date.now())) {
    await markMetaReconnectRequired(tenantId, 'Meta access token has expired. Please reconnect.');
    return { ok: false, code: 'OAUTH_RECONNECT_REQUIRED', error: 'Meta access token expired. Reconnect Meta Ads.' };
  }

  return { ok: true, tokens, state };
}

async function metaGraphGet(
  url: string,
  accessToken: string,
  fetchImpl: FetchLike = globalThis.fetch,
  maxRetries = 2
): Promise<{ ok: true; data: any } | { ok: false; status: number; code?: number; isAuthError: boolean; error: string }> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const res = await fetchImpl(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const json: any = await res.json().catch(() => ({}));

    if (res.ok && !json.error) {
      return { ok: true, data: json };
    }

    const errCode = Number(json?.error?.code || 0);
    const isAuthError = res.status === 401 || errCode === 190 || errCode === 102;
    if (isAuthError) {
      return {
        ok: false,
        status: 401,
        code: errCode,
        isAuthError: true,
        error: json?.error?.message || 'Meta access token is invalid or revoked.',
      };
    }

    const isRateLimited = res.status === 429 || META_RATE_LIMIT_CODES.has(errCode) || res.status >= 500;
    if (isRateLimited && attempt < maxRetries) {
      await new Promise((r) => setTimeout(r, 150 * (attempt + 1)));
      continue;
    }

    return {
      ok: false,
      status: res.status || 502,
      code: errCode,
      isAuthError: false,
      error: json?.error?.message || `Meta Graph API error (${res.status}).`,
    };
  }
  return { ok: false, status: 429, isAuthError: false, error: 'Meta Graph API rate limit exceeded.' };
}

async function fetchPaginatedMetaList(
  initialUrl: string,
  accessToken: string,
  fetchImpl: FetchLike,
  maxPages = 10
): Promise<{ ok: true; items: any[] } | { ok: false; isAuthError: boolean; error: string }> {
  const items: any[] = [];
  let nextUrl: string | null = initialUrl;
  let page = 0;

  while (nextUrl && page < maxPages) {
    const res = await metaGraphGet(nextUrl, accessToken, fetchImpl);
    if (!res.ok) return { ok: false, isAuthError: res.isAuthError, error: res.error };
    if (Array.isArray(res.data?.data)) {
      items.push(...res.data.data);
    }
    nextUrl = typeof res.data?.paging?.next === 'string' ? res.data.paging.next : null;
    page++;
  }
  return { ok: true, items };
}

export async function listMetaAdAccounts(
  tenantId: string,
  fetchImpl: FetchLike = globalThis.fetch
): Promise<{ ok: true; accounts: MetaAdAccountSummary[] } | { ok: false; code: string; error: string }> {
  const tok = await getValidMetaToken(tenantId);
  if (!tok.ok) return { ok: false, code: tok.code, error: tok.error };

  const version = resolveMetaGraphVersion();
  const url = `https://graph.facebook.com/${version}/me/adaccounts?fields=id,account_id,name,currency,timezone_name,account_status&limit=100`;
  const res = await fetchPaginatedMetaList(url, tok.tokens.access_token, fetchImpl, 5);
  if (!res.ok) {
    if (res.isAuthError) await markMetaReconnectRequired(tenantId, res.error);
    return { ok: false, code: res.isAuthError ? 'OAUTH_RECONNECT_REQUIRED' : 'META_API_ERROR', error: res.error };
  }

  const accounts: MetaAdAccountSummary[] = res.items.map((a) => ({
    id: String(a.id || (a.account_id ? `act_${a.account_id}` : '')),
    accountId: String(a.account_id || String(a.id || '').replace(/^act_/, '')),
    name: String(a.name || a.id || 'Meta Ad Account'),
    currency: typeof a.currency === 'string' ? a.currency : null,
    timezoneName: typeof a.timezone_name === 'string' ? a.timezone_name : null,
    accountStatus: typeof a.account_status === 'number' ? a.account_status : null,
  }));

  return { ok: true, accounts };
}

export async function selectMetaAdAccount(params: {
  tenantId: string;
  adAccountId: string;
  adAccountName?: string;
  currency?: string | null;
  timezoneName?: string | null;
}): Promise<{ ok: true; state: MetaAdsIntegrationState } | { ok: false; error: string }> {
  const tok = await getValidMetaToken(params.tenantId);
  if (!tok.ok) return { ok: false, error: tok.error };

  const normalizedId = params.adAccountId.startsWith('act_')
    ? params.adAccountId
    : `act_${params.adAccountId}`;

  const updatedTokens: StoredMetaAdsTokens = {
    ...tok.tokens,
    selectedAdAccountId: normalizedId,
    selectedAdAccountName: params.adAccountName || normalizedId,
    currency: params.currency ?? tok.tokens.currency ?? null,
    timezoneName: params.timezoneName ?? tok.tokens.timezoneName ?? null,
  };

  await saveMetaIntegrationTokens(params.tenantId, updatedTokens, updatedTokens.selectedAdAccountName);
  return { ok: true, state: await getMetaAdsIntegrationState(params.tenantId) };
}

function parseNullableNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

function extractActionMetric(actions: unknown, targetTypes: string[]): number | null {
  if (!Array.isArray(actions)) return null;
  let sum = 0;
  let found = false;
  for (const act of actions) {
    if (!act || typeof act !== 'object') continue;
    if (targetTypes.includes(String((act as any).action_type || ''))) {
      const val = parseNullableNumber((act as any).value);
      if (val !== null) {
        sum += val;
        found = true;
      }
    }
  }
  return found ? sum : null;
}

export async function syncMetaAdsData(
  tenantId: string,
  options: { datePreset?: string; since?: string; until?: string; fetchImpl?: FetchLike } = {}
): Promise<MetaAdsSyncSummary> {
  const activeLock = metaSyncLocks.get(tenantId);
  if (activeLock) return activeLock;

  const job = (async (): Promise<MetaAdsSyncSummary> => {
    const startMs = Date.now();
    const nowIso = new Date().toISOString();
    const fetchImpl = options.fetchImpl || globalThis.fetch;

    const tok = await getValidMetaToken(tenantId);
    if (!tok.ok) {
      return {
        tenantId,
        adAccountId: '',
        adAccountName: '',
        currency: null,
        timezoneName: null,
        status: 'FAILED',
        lastAttemptedSyncAt: nowIso,
        lastSuccessfulSyncAt: null,
        dateRangeStart: null,
        dateRangeEnd: null,
        campaignsRetrieved: 0,
        adSetsRetrieved: 0,
        adsRetrieved: 0,
        recordsRetrieved: 0,
        durationMs: Date.now() - startMs,
        warnings: [],
        error: tok.error,
        persistedToSupabase: false,
        persistenceError: null,
      };
    }

    const adAccountId = tok.tokens.selectedAdAccountId || '';
    const adAccountName = tok.tokens.selectedAdAccountName || adAccountId;
    if (!adAccountId) {
      return {
        tenantId,
        adAccountId: '',
        adAccountName: '',
        currency: tok.tokens.currency ?? null,
        timezoneName: tok.tokens.timezoneName ?? null,
        status: 'FAILED',
        lastAttemptedSyncAt: nowIso,
        lastSuccessfulSyncAt: tok.state.lastSuccessfulSyncAt,
        dateRangeStart: null,
        dateRangeEnd: null,
        campaignsRetrieved: 0,
        adSetsRetrieved: 0,
        adsRetrieved: 0,
        recordsRetrieved: 0,
        durationMs: Date.now() - startMs,
        warnings: [],
        error: 'Select a Meta Ad Account before running synchronization.',
        persistedToSupabase: false,
        persistenceError: null,
      };
    }

    const version = resolveMetaGraphVersion();
    const base = `https://graph.facebook.com/${version}/${encodeURIComponent(adAccountId)}`;

    const [campaignsRes, adSetsRes, adsRes] = await Promise.all([
      fetchPaginatedMetaList(`${base}/campaigns?fields=id,name,objective,status,effective_status&limit=100`, tok.tokens.access_token, fetchImpl),
      fetchPaginatedMetaList(`${base}/adsets?fields=id,name,campaign_id,status,effective_status&limit=100`, tok.tokens.access_token, fetchImpl),
      fetchPaginatedMetaList(`${base}/ads?fields=id,name,adset_id,campaign_id,status,effective_status&limit=100`, tok.tokens.access_token, fetchImpl),
    ]);

    if (!campaignsRes.ok) {
      if (campaignsRes.isAuthError) await markMetaReconnectRequired(tenantId, campaignsRes.error);
      return {
        tenantId,
        adAccountId,
        adAccountName,
        currency: tok.tokens.currency ?? null,
        timezoneName: tok.tokens.timezoneName ?? null,
        status: 'FAILED',
        lastAttemptedSyncAt: nowIso,
        lastSuccessfulSyncAt: tok.state.lastSuccessfulSyncAt,
        dateRangeStart: null,
        dateRangeEnd: null,
        campaignsRetrieved: 0,
        adSetsRetrieved: 0,
        adsRetrieved: 0,
        recordsRetrieved: 0,
        durationMs: Date.now() - startMs,
        warnings: [],
        error: campaignsRes.error,
        persistedToSupabase: false,
        persistenceError: null,
      };
    }

    const campaignMap = new Map<string, any>(campaignsRes.items.map((c) => [String(c.id), c]));
    const adSetsByCampaign = new Map<string, number>();
    if (adSetsRes.ok) {
      for (const s of adSetsRes.items) {
        const cid = String(s.campaign_id || '');
        adSetsByCampaign.set(cid, (adSetsByCampaign.get(cid) || 0) + 1);
      }
    }
    const adsByCampaign = new Map<string, number>();
    if (adsRes.ok) {
      for (const a of adsRes.items) {
        const cid = String(a.campaign_id || '');
        adsByCampaign.set(cid, (adsByCampaign.get(cid) || 0) + 1);
      }
    }

    const timeQuery =
      options.since && options.until
        ? `&time_range=${encodeURIComponent(JSON.stringify({ since: options.since, until: options.until }))}`
        : `&date_preset=${encodeURIComponent(options.datePreset || 'last_30d')}`;

    const insightsUrl =
      `${base}/insights?level=campaign&time_increment=1${timeQuery}` +
      `&fields=campaign_id,campaign_name,objective,spend,impressions,reach,frequency,clicks,ctr,cpc,cpm,actions,action_values,cost_per_action_type,purchase_roas,account_currency,date_start,date_stop&limit=100`;

    const insightsRes = await fetchPaginatedMetaList(insightsUrl, tok.tokens.access_token, fetchImpl);
    if (!insightsRes.ok) {
      if (insightsRes.isAuthError) await markMetaReconnectRequired(tenantId, insightsRes.error);
      return {
        tenantId,
        adAccountId,
        adAccountName,
        currency: tok.tokens.currency ?? null,
        timezoneName: tok.tokens.timezoneName ?? null,
        status: 'FAILED',
        lastAttemptedSyncAt: nowIso,
        lastSuccessfulSyncAt: tok.state.lastSuccessfulSyncAt,
        dateRangeStart: null,
        dateRangeEnd: null,
        campaignsRetrieved: campaignsRes.items.length,
        adSetsRetrieved: adSetsRes.ok ? adSetsRes.items.length : 0,
        adsRetrieved: adsRes.ok ? adsRes.items.length : 0,
        recordsRetrieved: 0,
        durationMs: Date.now() - startMs,
        warnings: [],
        error: insightsRes.error,
        persistedToSupabase: false,
        persistenceError: null,
      };
    }

    let minDate: string | null = null;
    let maxDate: string | null = null;
    const entities: UpsertStandardEntityInput[] = [];

    for (const row of insightsRes.items) {
      const campaignId = String(row.campaign_id || '');
      if (!campaignId) continue;
      const dateStart = String(row.date_start || nowIso.slice(0, 10));
      if (!minDate || dateStart < minDate) minDate = dateStart;
      if (!maxDate || dateStart > maxDate) maxDate = dateStart;

      const camp = campaignMap.get(campaignId);
      const currency = (typeof row.account_currency === 'string' && row.account_currency) || tok.tokens.currency || null;
      const spendVal = parseNullableNumber(row.spend);
      const leads = extractActionMetric(row.actions, ['lead', 'onsite_conversion.lead_grouped', 'offsite_conversion.fb_pixel_lead']);
      const purchases = extractActionMetric(row.actions, ['purchase', 'offsite_conversion.fb_pixel_purchase', 'omni_purchase']);
      const conversions = leads === null && purchases === null ? null : (leads ?? 0) + (purchases ?? 0);
      const conversionValue = extractActionMetric(row.action_values, ['purchase', 'offsite_conversion.fb_pixel_purchase', 'omni_purchase']);
      const roas = extractActionMetric(row.purchase_roas, ['omni_purchase', 'purchase', 'offsite_conversion.fb_pixel_purchase']);
      const costPerResult = extractActionMetric(row.cost_per_action_type, ['lead', 'purchase', 'omni_purchase']);

      entities.push({
        entityType: 'marketing_campaigns',
        provider: 'meta_ads',
        providerRecordId: `meta_ads:${adAccountId}:${campaignId}:${dateStart}`,
        sourceTimestamp: `${dateStart}T00:00:00.000Z`,
        currency,
        reportingPeriod: dateStart,
        payload: {
          channel: 'Meta Ads',
          platform: 'Facebook & Instagram',
          ad_account_id: adAccountId,
          ad_account_name: adAccountName,
          timezone_name: tok.tokens.timezoneName ?? null,
          campaign_id: campaignId,
          campaign_name: String(row.campaign_name || camp?.name || campaignId),
          objective: row.objective || camp?.objective || null,
          status: camp?.effective_status || camp?.status || null,
          ad_sets_count: adSetsByCampaign.get(campaignId) ?? 0,
          ads_count: adsByCampaign.get(campaignId) ?? 0,
          date_start: dateStart,
          date_stop: row.date_stop || dateStart,
          spend: spendVal,
          marketingSpend: spendVal,
          impressions: parseNullableNumber(row.impressions),
          reach: parseNullableNumber(row.reach),
          frequency: parseNullableNumber(row.frequency),
          clicks: parseNullableNumber(row.clicks),
          ctr: parseNullableNumber(row.ctr),
          cpc: parseNullableNumber(row.cpc),
          cpm: parseNullableNumber(row.cpm),
          leads,
          purchases,
          conversions,
          conversion_value: conversionValue,
          // Keep Meta-attributed revenue distinct from verified CRM revenue
          attributed_revenue: conversionValue,
          revenue: conversionValue,
          cost_per_result: costPerResult,
          roas,
          source_classification: 'PLATFORM_ATTRIBUTED',
          data_freshness: nowIso,
        },
      });
    }

    const upsertRes = await upsertStandardEntities(tenantId, entities);

    const summary: MetaAdsSyncSummary = {
      tenantId,
      adAccountId,
      adAccountName,
      currency: tok.tokens.currency ?? null,
      timezoneName: tok.tokens.timezoneName ?? null,
      status: 'SUCCESS',
      lastAttemptedSyncAt: nowIso,
      lastSuccessfulSyncAt: nowIso,
      dateRangeStart: minDate,
      dateRangeEnd: maxDate,
      campaignsRetrieved: campaignsRes.items.length,
      adSetsRetrieved: adSetsRes.ok ? adSetsRes.items.length : 0,
      adsRetrieved: adsRes.ok ? adsRes.items.length : 0,
      recordsRetrieved: entities.length,
      durationMs: Date.now() - startMs,
      warnings: [],
      error: null,
      persistedToSupabase: Boolean(upsertRes.persistedToSupabase),
      persistenceError: upsertRes.persistenceError || null,
    };

    memoryMetaSyncSummaries.set(tenantId, summary);
    const mem = memoryMetaIntegrations.get(tenantId);
    if (mem) {
      mem.lastAttemptedSyncAt = nowIso;
      mem.lastSuccessfulSyncAt = nowIso;
      mem.importedRecordCount = entities.length;
      mem.lastError = null;
      memoryMetaIntegrations.set(tenantId, mem);
    }

    if (isSupabaseConfigured()) {
      await sbUpdate(
        'tenant_integrations',
        `?user_id=eq.${encodeURIComponent(tenantId)}&provider_key=eq.meta_ads`,
        {
          last_sync_attempt_at: nowIso,
          last_successful_sync_at: nowIso,
          imported_record_count: entities.length,
          last_error: null,
          updated_at: nowIso,
        }
      );
    }

    return summary;
  })();

  metaSyncLocks.set(tenantId, job);
  try {
    return await job;
  } finally {
    metaSyncLocks.delete(tenantId);
  }
}

export async function disconnectMetaAds(tenantId: string): Promise<void> {
  memoryMetaIntegrations.delete(tenantId);
  memoryMetaSyncSummaries.delete(tenantId);
  if (isSupabaseConfigured()) {
    await sbUpdate(
      'tenant_integrations',
      `?user_id=eq.${encodeURIComponent(tenantId)}&provider_key=eq.meta_ads`,
      {
        connection_status: 'DISCONNECTED',
        encrypted_tokens: null,
        account_reference: null,
        last_error: null,
        updated_at: new Date().toISOString(),
      }
    );
  }
}

import crypto from 'node:crypto';
import { getRedisClient } from '../redis.js';
import { isSupabaseConfigured, sbInsert, sbSelect, sbUpdate, sbUpsert } from '../supabase-admin.js';
import { decryptTokenPayload, encryptTokenPayload } from './tokenCrypto.js';
import { PersistenceStatus, toPersistenceStatus } from './persistenceStatus.js';

export type FetchLike = typeof fetch;

export interface ZohoOAuthStateRecord {
  state: string;
  userId: string;
  tenantId: string;
  providerKey: 'zoho_crm';
  createdAt: number;
  expiresAt: number;
}

export interface StoredZohoTokens {
  access_token: string;
  refresh_token?: string;
  expiry_date: number;
  api_domain: string;
  accounts_server: string;
  location?: string;
  scope?: string;
  token_type?: string;
}

export interface ZohoIntegrationSummary {
  connectionStatus: 'DISCONNECTED' | 'CONNECTED' | 'RECONNECT_REQUIRED' | 'ERROR';
  accountReference: string | null;
  lastSuccessfulSyncAt: string | null;
  lastSyncAttemptAt: string | null;
  importedRecordCount: number;
  lastError: string | null;
}

export interface StandardizedCrmRecord {
  lead_id: string | null;
  contact_id: string | null;
  account_id: string | null;
  opportunity_id: string | null;
  deal_value: number | null;
  currency: string | null;
  opportunity_stage: string | null;
  created_at: string | null;
  expected_close_date: string | null;
  actual_close_date: string | null;
  closed_status: 'open' | 'won' | 'lost' | null;
  lead_source: string | null;
  owner_id: string | null;
  last_activity_at: string | null;
  provider_record_id: string;
  source_provider: 'zoho_crm';
  source_module: string;
  source_metadata: Record<string, any>;
}

const STATE_TTL_SECONDS = 600;
const memoryZohoStates = new Map<string, ZohoOAuthStateRecord>();
const memoryZohoIntegrations = new Map<
  string,
  ZohoIntegrationSummary & { encryptedTokens: string | null }
>();

const ALLOWED_ZOHO_ACCOUNTS_ORIGINS = new Set([
  'https://accounts.zoho.com',
  'https://accounts.zoho.eu',
  'https://accounts.zoho.in',
  'https://accounts.zoho.com.au',
  'https://accounts.zoho.jp',
  'https://accounts.zoho.com.cn',
  'https://accounts.zohocloud.ca',
  'https://accounts.zoho.sa',
]);

const ALLOWED_ZOHO_API_ORIGINS = new Set([
  'https://www.zohoapis.com',
  'https://www.zohoapis.eu',
  'https://www.zohoapis.in',
  'https://www.zohoapis.com.au',
  'https://www.zohoapis.jp',
  'https://www.zohoapis.com.cn',
  'https://www.zohoapis.ca',
  'https://www.zohoapis.sa',
]);

const LOCATION_TO_ACCOUNTS_SERVER: Record<string, string> = {
  us: 'https://accounts.zoho.com',
  eu: 'https://accounts.zoho.eu',
  in: 'https://accounts.zoho.in',
  au: 'https://accounts.zoho.com.au',
  jp: 'https://accounts.zoho.jp',
  cn: 'https://accounts.zoho.com.cn',
  ca: 'https://accounts.zohocloud.ca',
  sa: 'https://accounts.zoho.sa',
};

const ACCOUNTS_TO_DEFAULT_API_DOMAIN: Record<string, string> = {
  'https://accounts.zoho.com': 'https://www.zohoapis.com',
  'https://accounts.zoho.eu': 'https://www.zohoapis.eu',
  'https://accounts.zoho.in': 'https://www.zohoapis.in',
  'https://accounts.zoho.com.au': 'https://www.zohoapis.com.au',
  'https://accounts.zoho.jp': 'https://www.zohoapis.jp',
  'https://accounts.zoho.com.cn': 'https://www.zohoapis.com.cn',
  'https://accounts.zohocloud.ca': 'https://www.zohoapis.ca',
  'https://accounts.zoho.sa': 'https://www.zohoapis.sa',
};

function stateRedisKey(state: string): string {
  return `oauth_state:zoho_crm:${state}`;
}

export function clearZohoMemoryStoresForTest(): void {
  memoryZohoStates.clear();
  memoryZohoIntegrations.clear();
}

export function resolveZohoAccountsServer(accountsServerParam?: string, locationParam?: string): string {
  if (accountsServerParam) {
    try {
      const origin = new URL(accountsServerParam).origin;
      if (ALLOWED_ZOHO_ACCOUNTS_ORIGINS.has(origin)) return origin;
    } catch {
      // Ignore malformed param
    }
  }
  const loc = (locationParam || '').trim().toLowerCase();
  if (loc && LOCATION_TO_ACCOUNTS_SERVER[loc]) {
    return LOCATION_TO_ACCOUNTS_SERVER[loc];
  }
  const envDefault = (process.env.ZOHO_ACCOUNTS_URL || 'https://accounts.zoho.com').trim().replace(/\/+$/, '');
  return ALLOWED_ZOHO_ACCOUNTS_ORIGINS.has(envDefault) ? envDefault : 'https://accounts.zoho.com';
}

export function resolveZohoApiDomain(apiDomainParam: string | undefined, accountsServer: string): string {
  if (apiDomainParam) {
    try {
      const origin = new URL(apiDomainParam).origin;
      if (ALLOWED_ZOHO_API_ORIGINS.has(origin)) return origin;
    } catch {
      // Ignore malformed param
    }
  }
  return ACCOUNTS_TO_DEFAULT_API_DOMAIN[accountsServer] || 'https://www.zohoapis.com';
}

export async function createZohoOAuthState(userId: string, tenantId: string): Promise<string> {
  const state = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  const record: ZohoOAuthStateRecord = {
    state,
    userId,
    tenantId,
    providerKey: 'zoho_crm',
    createdAt: now,
    expiresAt: now + STATE_TTL_SECONDS * 1000,
  };

  memoryZohoStates.set(state, record);

  if (process.env.REDIS_URL) {
    try {
      const redis = await getRedisClient();
      await redis.set(stateRedisKey(state), JSON.stringify(record), { EX: STATE_TTL_SECONDS });
    } catch {
      // In-memory fallback already populated
    }
  }

  return state;
}

export async function consumeZohoOAuthState(
  state: string,
  expectedUserId: string,
  expectedTenantId: string
): Promise<{ valid: true; record: ZohoOAuthStateRecord } | { valid: false; reason: string }> {
  if (!state || typeof state !== 'string' || state.length < 16) {
    return { valid: false, reason: 'invalid_state' };
  }

  let record: ZohoOAuthStateRecord | null = null;

  if (process.env.REDIS_URL) {
    try {
      const redis = await getRedisClient();
      const key = stateRedisKey(state);
      const raw = await redis.get(key);
      if (raw) {
        await redis.del(key);
        record = JSON.parse(raw) as ZohoOAuthStateRecord;
      }
    } catch {
      // Fall through to memory store
    }
  }

  if (!record) {
    const mem = memoryZohoStates.get(state) || null;
    if (mem) {
      memoryZohoStates.delete(state);
      record = mem;
    }
  } else {
    memoryZohoStates.delete(state);
  }

  if (!record) {
    return { valid: false, reason: 'state_not_found_or_replayed' };
  }

  if (Date.now() > record.expiresAt) {
    return { valid: false, reason: 'state_expired' };
  }

  if (record.userId !== expectedUserId || record.tenantId !== expectedTenantId) {
    return { valid: false, reason: 'tenant_mismatch' };
  }

  return { valid: true, record };
}

export async function exchangeZohoAuthCode(params: {
  code: string;
  accountsServer?: string;
  location?: string;
  fetchImpl?: FetchLike;
}): Promise<{ ok: true; tokens: StoredZohoTokens } | { ok: false; error: string }> {
  const clientId = process.env.ZOHO_CLIENT_ID?.trim();
  const clientSecret = process.env.ZOHO_CLIENT_SECRET?.trim();
  const redirectUri = process.env.ZOHO_REDIRECT_URI?.trim();

  if (!clientId || !clientSecret || !redirectUri) {
    return { ok: false, error: 'Zoho CRM OAuth server credentials are not configured.' };
  }

  const accountsServer = resolveZohoAccountsServer(params.accountsServer, params.location);
  const fetchImpl = params.fetchImpl || fetch;

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    code: params.code,
  });

  const res = await fetchImpl(`${accountsServer}/oauth/v2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const json: any = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token || json.error) {
    return {
      ok: false,
      error: json.error_description || json.error || `Zoho token exchange failed (HTTP ${res.status})`,
    };
  }

  const expiresIn = Number(json.expires_in || 3600);
  const apiDomain = resolveZohoApiDomain(json.api_domain, accountsServer);

  return {
    ok: true,
    tokens: {
      access_token: String(json.access_token),
      refresh_token: json.refresh_token ? String(json.refresh_token) : undefined,
      expiry_date: Date.now() + expiresIn * 1000,
      api_domain: apiDomain,
      accounts_server: accountsServer,
      location: params.location || undefined,
      scope: json.scope ? String(json.scope) : undefined,
      token_type: json.token_type ? String(json.token_type) : 'Bearer',
    },
  };
}

export async function refreshZohoAccessToken(params: {
  refreshToken: string;
  accountsServer: string;
  apiDomain: string;
  fetchImpl?: FetchLike;
}): Promise<{ ok: true; tokens: StoredZohoTokens } | { ok: false; revoked: boolean; error: string }> {
  const clientId = process.env.ZOHO_CLIENT_ID?.trim();
  const clientSecret = process.env.ZOHO_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return { ok: false, revoked: false, error: 'Zoho CRM OAuth client credentials missing.' };
  }

  const accountsServer = resolveZohoAccountsServer(params.accountsServer);
  const fetchImpl = params.fetchImpl || fetch;

  const body = new URLSearchParams({
    refresh_token: params.refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'refresh_token',
  });

  const res = await fetchImpl(`${accountsServer}/oauth/v2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const json: any = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token || json.error) {
    const errCode = String(json.error || '').toLowerCase();
    const revoked =
      res.status === 400 ||
      res.status === 401 ||
      errCode === 'invalid_grant' ||
      errCode === 'invalid_code' ||
      errCode === 'invalid_token';
    return {
      ok: false,
      revoked,
      error: json.error_description || json.error || `Zoho token refresh failed (HTTP ${res.status})`,
    };
  }

  const expiresIn = Number(json.expires_in || 3600);
  return {
    ok: true,
    tokens: {
      access_token: String(json.access_token),
      refresh_token: json.refresh_token ? String(json.refresh_token) : params.refreshToken,
      expiry_date: Date.now() + expiresIn * 1000,
      api_domain: resolveZohoApiDomain(json.api_domain || params.apiDomain, accountsServer),
      accounts_server: accountsServer,
      scope: json.scope ? String(json.scope) : undefined,
      token_type: json.token_type ? String(json.token_type) : 'Bearer',
    },
  };
}

export async function saveZohoConnection(
  tenantId: string,
  tokens: StoredZohoTokens,
  accountReference?: string
): Promise<PersistenceStatus> {
  const encrypted = encryptTokenPayload(tokens);
  const nowIso = new Date().toISOString();
  const prev = memoryZohoIntegrations.get(tenantId);
  const ref = accountReference || `Zoho CRM (${new URL(tokens.api_domain).hostname})`;

  memoryZohoIntegrations.set(tenantId, {
    connectionStatus: 'CONNECTED',
    accountReference: ref,
    lastSuccessfulSyncAt: prev?.lastSuccessfulSyncAt || null,
    lastSyncAttemptAt: prev?.lastSyncAttemptAt || null,
    importedRecordCount: prev?.importedRecordCount || 0,
    lastError: null,
    encryptedTokens: encrypted,
  });

  if (!isSupabaseConfigured()) {
    return toPersistenceStatus(false, 'Supabase is not configured; stored in memory fallback.');
  }
  try {
    const dbRes = await sbUpsert(
      'tenant_integrations',
      {
        user_id: tenantId,
        provider_key: 'zoho_crm',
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

export async function getZohoIntegrationState(
  tenantId: string
): Promise<ZohoIntegrationSummary & { encryptedTokens: string | null }> {
  if (isSupabaseConfigured()) {
    const res = await sbSelect<any[]>(
      'tenant_integrations',
      `?user_id=eq.${encodeURIComponent(tenantId)}&provider_key=eq.zoho_crm&limit=1`
    );
    if (res.ok && Array.isArray(res.data) && res.data[0]) {
      const row = res.data[0];
      return {
        connectionStatus: (row.connection_status || 'DISCONNECTED') as ZohoIntegrationSummary['connectionStatus'],
        accountReference: row.account_reference || null,
        lastSuccessfulSyncAt: row.last_successful_sync_at || null,
        lastSyncAttemptAt: row.last_sync_attempt_at || null,
        importedRecordCount: Number(row.imported_record_count || 0),
        lastError: row.last_error || null,
        encryptedTokens: row.encrypted_tokens || null,
      };
    }
  }

  return (
    memoryZohoIntegrations.get(tenantId) || {
      connectionStatus: 'DISCONNECTED',
      accountReference: null,
      lastSuccessfulSyncAt: null,
      lastSyncAttemptAt: null,
      importedRecordCount: 0,
      lastError: null,
      encryptedTokens: null,
    }
  );
}

export async function markZohoReconnectRequired(tenantId: string, reason: string): Promise<void> {
  const prev = memoryZohoIntegrations.get(tenantId);
  memoryZohoIntegrations.set(tenantId, {
    connectionStatus: 'RECONNECT_REQUIRED',
    accountReference: prev?.accountReference || null,
    lastSuccessfulSyncAt: prev?.lastSuccessfulSyncAt || null,
    lastSyncAttemptAt: new Date().toISOString(),
    importedRecordCount: prev?.importedRecordCount || 0,
    lastError: reason,
    encryptedTokens: null,
  });

  if (isSupabaseConfigured()) {
    await sbUpdate(
      'tenant_integrations',
      `?user_id=eq.${encodeURIComponent(tenantId)}&provider_key=eq.zoho_crm`,
      {
        connection_status: 'RECONNECT_REQUIRED',
        encrypted_tokens: null,
        last_error: reason.slice(0, 500),
        last_sync_attempt_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
    ).catch(() => {});
  }
}

export async function disconnectZohoCrm(
  tenantId: string,
  fetchImpl: FetchLike = fetch
): Promise<PersistenceStatus> {
  const current = await getZohoIntegrationState(tenantId);
  if (current.encryptedTokens) {
    try {
      const tokens = decryptTokenPayload<StoredZohoTokens>(current.encryptedTokens);
      const tokenToRevoke = tokens.refresh_token || tokens.access_token;
      const accountsServer = resolveZohoAccountsServer(tokens.accounts_server);
      if (tokenToRevoke) {
        await fetchImpl(
          `${accountsServer}/oauth/v2/token/revoke?token=${encodeURIComponent(tokenToRevoke)}`,
          { method: 'POST' }
        ).catch(() => {});
      }
    } catch {
      // Ignore decryption errors on disconnect; clear stored state anyway
    }
  }

  memoryZohoIntegrations.set(tenantId, {
    connectionStatus: 'DISCONNECTED',
    accountReference: null,
    lastSuccessfulSyncAt: current.lastSuccessfulSyncAt,
    lastSyncAttemptAt: current.lastSyncAttemptAt,
    importedRecordCount: current.importedRecordCount,
    lastError: null,
    encryptedTokens: null,
  });

  if (!isSupabaseConfigured()) {
    return toPersistenceStatus(false, 'Supabase is not configured; updated memory fallback.');
  }
  try {
    const dbRes = await sbUpsert(
      'tenant_integrations',
      {
        user_id: tenantId,
        provider_key: 'zoho_crm',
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

export async function getValidZohoAccessToken(
  tenantId: string,
  fetchImpl: FetchLike = fetch
): Promise<
  | { ok: true; accessToken: string; apiDomain: string; accountsServer: string }
  | { ok: false; code: 'NOT_CONNECTED' | 'OAUTH_RECONNECT_REQUIRED'; error: string }
> {
  const state = await getZohoIntegrationState(tenantId);
  if (!state.encryptedTokens || state.connectionStatus === 'DISCONNECTED') {
    return { ok: false, code: 'NOT_CONNECTED', error: 'Zoho CRM is not connected.' };
  }
  if (state.connectionStatus === 'RECONNECT_REQUIRED') {
    return {
      ok: false,
      code: 'OAUTH_RECONNECT_REQUIRED',
      error: state.lastError || 'Zoho CRM authorization expired or was revoked. Please reconnect.',
    };
  }

  let tokens: StoredZohoTokens;
  try {
    tokens = decryptTokenPayload<StoredZohoTokens>(state.encryptedTokens);
  } catch {
    await markZohoReconnectRequired(tenantId, 'Stored Zoho OAuth credentials could not be decrypted.');
    return {
      ok: false,
      code: 'OAUTH_RECONNECT_REQUIRED',
      error: 'Stored Zoho CRM credentials are invalid. Please reconnect.',
    };
  }

  const expiringSoon = Date.now() >= (tokens.expiry_date || 0) - 60_000;
  if (!expiringSoon && tokens.access_token) {
    return {
      ok: true,
      accessToken: tokens.access_token,
      apiDomain: tokens.api_domain,
      accountsServer: tokens.accounts_server,
    };
  }

  if (!tokens.refresh_token) {
    await markZohoReconnectRequired(tenantId, 'Zoho access token expired and no refresh token is available.');
    return {
      ok: false,
      code: 'OAUTH_RECONNECT_REQUIRED',
      error: 'Zoho CRM session expired. Please reconnect.',
    };
  }

  const refreshed = await refreshZohoAccessToken({
    refreshToken: tokens.refresh_token,
    accountsServer: tokens.accounts_server,
    apiDomain: tokens.api_domain,
    fetchImpl,
  });

  if (!refreshed.ok) {
    if (refreshed.revoked) {
      await markZohoReconnectRequired(tenantId, 'Zoho CRM access was revoked or expired.');
    }
    return {
      ok: false,
      code: 'OAUTH_RECONNECT_REQUIRED',
      error: refreshed.error,
    };
  }

  await saveZohoConnection(tenantId, refreshed.tokens, state.accountReference || undefined);
  return {
    ok: true,
    accessToken: refreshed.tokens.access_token,
    apiDomain: refreshed.tokens.api_domain,
    accountsServer: refreshed.tokens.accounts_server,
  };
}

async function zohoApiGet(
  tenantId: string,
  pathWithQuery: string,
  fetchImpl: FetchLike = fetch
): Promise<{ ok: true; data: any } | { ok: false; status: number; code: string; error: string }> {
  const tokenRes = await getValidZohoAccessToken(tenantId, fetchImpl);
  if (!tokenRes.ok) {
    return { ok: false, status: 401, code: tokenRes.code, error: tokenRes.error };
  }

  const url = `${tokenRes.apiDomain}${pathWithQuery}`;
  let res = await fetchImpl(url, {
    method: 'GET',
    headers: { Authorization: `Zoho-oauthtoken ${tokenRes.accessToken}` },
  });

  if (res.status === 401) {
    const state = await getZohoIntegrationState(tenantId);
    if (state.encryptedTokens) {
      try {
        const parsed = decryptTokenPayload<StoredZohoTokens>(state.encryptedTokens);
        if (parsed.refresh_token) {
          const refreshed = await refreshZohoAccessToken({
            refreshToken: parsed.refresh_token,
            accountsServer: parsed.accounts_server,
            apiDomain: parsed.api_domain,
            fetchImpl,
          });
          if (refreshed.ok) {
            await saveZohoConnection(tenantId, refreshed.tokens, state.accountReference || undefined);
            res = await fetchImpl(`${refreshed.tokens.api_domain}${pathWithQuery}`, {
              method: 'GET',
              headers: { Authorization: `Zoho-oauthtoken ${refreshed.tokens.access_token}` },
            });
          } else if (refreshed.revoked) {
            await markZohoReconnectRequired(tenantId, 'Zoho CRM authorization was revoked.');
            return {
              ok: false,
              status: 401,
              code: 'OAUTH_RECONNECT_REQUIRED',
              error: 'Zoho CRM authorization was revoked. Please reconnect.',
            };
          }
        }
      } catch {
        // Fall through
      }
    }
  }

  if (res.status === 204) {
    return { ok: true, data: { data: [], info: { more_records: false, count: 0 } } };
  }

  if (res.status === 429) {
    return {
      ok: false,
      status: 429,
      code: 'ZOHO_RATE_LIMITED',
      error: 'Zoho CRM API rate limit reached. Please retry shortly.',
    };
  }

  const json: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = json.message || json.code || `Zoho CRM API HTTP ${res.status}`;
    if (res.status === 401) {
      await markZohoReconnectRequired(tenantId, 'Zoho CRM authorization expired or was revoked.');
      return { ok: false, status: 401, code: 'OAUTH_RECONNECT_REQUIRED', error: msg };
    }
    return { ok: false, status: res.status, code: 'ZOHO_API_ERROR', error: msg };
  }

  return { ok: true, data: json };
}

export async function discoverZohoModules(params: {
  tenantId: string;
  fetchImpl?: FetchLike;
}) {
  const res = await zohoApiGet(params.tenantId, '/crm/v2/settings/modules', params.fetchImpl);
  if (!res.ok) return res;

  const rawModules = Array.isArray(res.data.modules) ? res.data.modules : [];
  const modules = rawModules
    .filter((m: any) => m.api_supported !== false && m.viewable !== false)
    .map((m: any) => ({
      apiName: String(m.api_name),
      singularLabel: String(m.singular_label || m.api_name),
      pluralLabel: String(m.plural_label || m.api_name),
      generatedType: String(m.generated_type || 'standard'),
    }));

  return { ok: true as const, modules };
}

export async function discoverZohoModuleFields(params: {
  tenantId: string;
  moduleApiName: string;
  fetchImpl?: FetchLike;
}) {
  const mod = params.moduleApiName.trim();
  if (!/^[a-zA-Z0-9_]+$/.test(mod)) {
    return { ok: false as const, status: 400, code: 'INVALID_MODULE', error: 'Invalid Zoho module name.' };
  }

  const res = await zohoApiGet(
    params.tenantId,
    `/crm/v2/settings/fields?module=${encodeURIComponent(mod)}`,
    params.fetchImpl
  );
  if (!res.ok) return res;

  const fields = (Array.isArray(res.data.fields) ? res.data.fields : []).map((f: any) => ({
    apiName: String(f.api_name),
    fieldLabel: String(f.field_label || f.api_name),
    dataType: String(f.data_type || 'text'),
    readOnly: Boolean(f.read_only),
    systemMandatory: Boolean(f.system_mandatory),
  }));

  return { ok: true as const, moduleApiName: mod, fields };
}

export async function fetchZohoModuleRecords(params: {
  tenantId: string;
  moduleApiName: string;
  page?: number;
  perPage?: number;
  fields?: string[];
  fetchImpl?: FetchLike;
}) {
  const mod = params.moduleApiName.trim();
  if (!/^[a-zA-Z0-9_]+$/.test(mod)) {
    return { ok: false as const, status: 400, code: 'INVALID_MODULE', error: 'Invalid Zoho module name.' };
  }

  const page = Math.max(Number(params.page || 1), 1);
  const perPage = Math.min(Math.max(Number(params.perPage || 25), 1), 200);
  const qs = new URLSearchParams({ page: String(page), per_page: String(perPage) });
  if (params.fields && params.fields.length > 0) {
    qs.set('fields', params.fields.slice(0, 50).join(','));
  }

  const res = await zohoApiGet(params.tenantId, `/crm/v2/${encodeURIComponent(mod)}?${qs.toString()}`, params.fetchImpl);
  if (!res.ok) return res;

  const records = Array.isArray(res.data.data) ? res.data.data : [];
  const info = res.data.info || {};
  return {
    ok: true as const,
    moduleApiName: mod,
    records,
    page: Number(info.page || page),
    perPage: Number(info.per_page || perPage),
    moreRecords: Boolean(info.more_records),
    count: Number(info.count ?? records.length),
  };
}

function parseFiniteOrNull(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = typeof val === 'number' ? val : Number(String(val).replace(/[$,\s]/g, ''));
  return Number.isFinite(num) ? num : null;
}

function extractLookupId(val: unknown): string | null {
  if (!val) return null;
  if (typeof val === 'object' && val !== null && 'id' in val) {
    const id = (val as any).id;
    return id ? String(id) : null;
  }
  return typeof val === 'string' && val.trim() ? val.trim() : null;
}

function deriveClosedStatus(stage: string | null): 'open' | 'won' | 'lost' | null {
  if (!stage) return null;
  const s = stage.toLowerCase();
  if (s.includes('closed won') || s === 'won') return 'won';
  if (s.includes('closed lost') || s === 'lost') return 'lost';
  return 'open';
}

export function mapZohoRecordToCommonModel(
  moduleApiName: string,
  raw: Record<string, any>
): StandardizedCrmRecord {
  const mod = moduleApiName.trim();
  const id = raw.id ? String(raw.id) : '';
  const stage = raw.Stage ? String(raw.Stage) : raw.Lead_Status ? String(raw.Lead_Status) : null;
  const closedStatus = mod === 'Deals' ? deriveClosedStatus(stage) : null;
  const closingDate = raw.Closing_Date ? String(raw.Closing_Date) : null;

  return {
    lead_id: mod === 'Leads' ? id || null : null,
    contact_id: mod === 'Contacts' ? id || null : extractLookupId(raw.Contact_Name),
    account_id: mod === 'Accounts' ? id || null : extractLookupId(raw.Account_Name),
    opportunity_id: mod === 'Deals' ? id || null : null,
    deal_value: parseFiniteOrNull(raw.Amount ?? raw.Expected_Revenue),
    currency: raw.Currency ? String(raw.Currency) : null,
    opportunity_stage: stage,
    created_at: raw.Created_Time ? String(raw.Created_Time) : null,
    expected_close_date: closingDate,
    actual_close_date: closedStatus === 'won' || closedStatus === 'lost' ? closingDate : null,
    closed_status: closedStatus,
    lead_source: raw.Lead_Source ? String(raw.Lead_Source) : null,
    owner_id: extractLookupId(raw.Owner),
    last_activity_at: raw.Last_Activity_Time ? String(raw.Last_Activity_Time) : null,
    provider_record_id: id,
    source_provider: 'zoho_crm',
    source_module: mod,
    source_metadata: {
      name: raw.Deal_Name || raw.Full_Name || raw.Account_Name?.name || raw.Account_Name || raw.Subject || null,
      modified_time: raw.Modified_Time || null,
    },
  };
}

export function deduplicateAndValidateCrmRecords(records: StandardizedCrmRecord[]): {
  validRecords: StandardizedCrmRecord[];
  duplicateCount: number;
  invalidCount: number;
} {
  const seen = new Set<string>();
  const validRecords: StandardizedCrmRecord[] = [];
  let duplicateCount = 0;
  let invalidCount = 0;

  for (const rec of records) {
    if (!rec.provider_record_id) {
      invalidCount++;
      continue;
    }
    const dedupeKey = `${rec.source_module}:${rec.provider_record_id}`;
    if (seen.has(dedupeKey)) {
      duplicateCount++;
      continue;
    }
    seen.add(dedupeKey);
    validRecords.push(rec);
  }

  return { validRecords, duplicateCount, invalidCount };
}

export function summarizeImportedCrmMetrics(records: StandardizedCrmRecord[]): Record<string, number> {
  const metrics: Record<string, number> = {};
  const deals = records.filter((r) => r.source_module === 'Deals');
  const leads = records.filter((r) => r.source_module === 'Leads');

  if (deals.length > 0) {
    metrics.qualified_opportunities = deals.length;
    const valuedDeals = deals.filter((d) => d.deal_value !== null);
    if (valuedDeals.length > 0) {
      const totalValue = valuedDeals.reduce((sum, d) => sum + (d.deal_value as number), 0);
      metrics.pipeline_value = Number(totalValue.toFixed(2));
      metrics.average_deal_value = Number((totalValue / valuedDeals.length).toFixed(2));
    }
    const closedDeals = deals.filter((d) => d.closed_status === 'won' || d.closed_status === 'lost');
    if (closedDeals.length > 0) {
      const wonDeals = closedDeals.filter((d) => d.closed_status === 'won');
      metrics.win_rate_pct = Number(((wonDeals.length / closedDeals.length) * 100).toFixed(2));
      const wonValued = wonDeals.filter((d) => d.deal_value !== null);
      if (wonValued.length > 0) {
        metrics.total_revenue = Number(
          wonValued.reduce((sum, d) => sum + (d.deal_value as number), 0).toFixed(2)
        );
      }
    }
  }

  if (leads.length > 0) {
    metrics.new_leads = leads.length;
  }

  return metrics;
}

export async function recordZohoSyncResult(params: {
  tenantId: string;
  importedRecordCount: number;
  status: 'SUCCESS' | 'FAILED';
  errorMessage?: string;
}): Promise<PersistenceStatus> {
  const nowIso = new Date().toISOString();
  const prev = memoryZohoIntegrations.get(params.tenantId);

  memoryZohoIntegrations.set(params.tenantId, {
    connectionStatus: prev?.connectionStatus || 'CONNECTED',
    accountReference: prev?.accountReference || 'Zoho CRM',
    lastSuccessfulSyncAt: params.status === 'SUCCESS' ? nowIso : prev?.lastSuccessfulSyncAt || null,
    lastSyncAttemptAt: nowIso,
    importedRecordCount:
      params.status === 'SUCCESS'
        ? (prev?.importedRecordCount || 0) + params.importedRecordCount
        : prev?.importedRecordCount || 0,
    lastError: params.status === 'FAILED' ? params.errorMessage || 'Sync failed' : null,
    encryptedTokens: prev?.encryptedTokens || null,
  });

  if (!isSupabaseConfigured()) {
    return toPersistenceStatus(false, 'Supabase is not configured; stored in memory fallback.');
  }
  try {
    const updRes = await sbUpdate(
      'tenant_integrations',
      `?user_id=eq.${encodeURIComponent(params.tenantId)}&provider_key=eq.zoho_crm`,
      {
        last_sync_attempt_at: nowIso,
        ...(params.status === 'SUCCESS'
          ? {
              last_successful_sync_at: nowIso,
              imported_record_count: params.importedRecordCount,
              last_error: null,
            }
          : { last_error: (params.errorMessage || 'Sync failed').slice(0, 500) }),
        updated_at: nowIso,
      }
    );

    const jobRes = await sbInsert('integration_sync_jobs', {
      user_id: params.tenantId,
      provider_key: 'zoho_crm',
      status: params.status,
      records_imported: params.importedRecordCount,
      error_message: params.errorMessage || null,
      started_at: nowIso,
      completed_at: nowIso,
    });
    return toPersistenceStatus(
      updRes.ok && jobRes.ok,
      !jobRes.ok ? jobRes.error || `Sync job insert failed (${jobRes.status})` : updRes.error || `Integration update failed (${updRes.status})`
    );
  } catch (err) {
    return toPersistenceStatus(false, err);
  }
}

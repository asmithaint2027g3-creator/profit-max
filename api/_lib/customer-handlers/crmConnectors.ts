import crypto from 'node:crypto';
import { getRedisClient } from '../redis.js';
import { isSupabaseConfigured, sbInsert, sbSelect, sbUpdate, sbUpsert } from '../supabase-admin.js';
import { decryptTokenPayload, encryptTokenPayload } from './tokenCrypto.js';
import { PersistenceStatus, toPersistenceStatus } from './persistenceStatus.js';
import { upsertStandardEntities, type UpsertStandardEntityInput } from './standardBusinessModel.js';
import { deduplicateAndValidateCrmRecords, summarizeImportedCrmMetrics, type StandardizedCrmRecord } from './zohoCrmOAuth.js';

export type CrmProviderKey = 'salesforce' | 'pipedrive' | 'hubspot';
export type FetchLike = typeof fetch;

export interface CrmOAuthStateRecord {
  state: string;
  userId: string;
  tenantId: string;
  providerKey: CrmProviderKey;
  createdAt: number;
  expiresAt: number;
}

export interface StoredCrmTokens {
  access_token: string;
  refresh_token?: string;
  expiry_date: number;
  instance_url?: string; // Salesforce instance URL or Pipedrive api_domain
  scope?: string;
  token_type?: string;
  hub_id?: number;
  hub_domain?: string;
  user_email?: string;
}

export interface CrmIntegrationSummary {
  connectionStatus: 'DISCONNECTED' | 'CONNECTED' | 'RECONNECT_REQUIRED' | 'ERROR';
  accountReference: string | null;
  lastSuccessfulSyncAt: string | null;
  lastSyncAttemptAt: string | null;
  importedRecordCount: number;
  lastError: string | null;
}

const STATE_TTL_SECONDS = 600;
const memoryCrmStates = new Map<string, CrmOAuthStateRecord>();
const memoryCrmIntegrations = new Map<string, CrmIntegrationSummary & { encryptedTokens: string | null }>();
const crmRefreshLocks = new Map<string, Promise<{ ok: true; accessToken: string; instanceUrl: string } | { ok: false; code: string; error: string }>>();

function stateRedisKey(providerKey: CrmProviderKey, state: string): string {
  return `oauth_state:${providerKey}:${state}`;
}

function storeKey(tenantId: string, providerKey: CrmProviderKey): string {
  return `${tenantId}::${providerKey}`;
}

export function clearCrmConnectorsMemoryForTest(): void {
  memoryCrmStates.clear();
  memoryCrmIntegrations.clear();
}

export async function createCrmOAuthState(
  providerKey: CrmProviderKey,
  userId: string,
  tenantId: string
): Promise<string> {
  const state = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  const record: CrmOAuthStateRecord = {
    state,
    userId,
    tenantId,
    providerKey,
    createdAt: now,
    expiresAt: now + STATE_TTL_SECONDS * 1000,
  };
  memoryCrmStates.set(`${providerKey}:${state}`, record);

  if (process.env.REDIS_URL) {
    try {
      const redis = await getRedisClient();
      await redis.set(stateRedisKey(providerKey, state), JSON.stringify(record), { EX: STATE_TTL_SECONDS });
    } catch {
      // Fallback to in-memory
    }
  }
  return state;
}

export async function consumeCrmOAuthState(
  providerKey: CrmProviderKey,
  state: string,
  expectedUserId: string,
  expectedTenantId: string
): Promise<{ valid: true; record: CrmOAuthStateRecord } | { valid: false; reason: string }> {
  if (!state || typeof state !== 'string' || state.length < 16) {
    return { valid: false, reason: 'invalid_state' };
  }

  let record: CrmOAuthStateRecord | null = null;
  if (process.env.REDIS_URL) {
    try {
      const redis = await getRedisClient();
      const key = stateRedisKey(providerKey, state);
      const raw = await redis.get(key);
      if (raw) {
        await redis.del(key);
        record = JSON.parse(raw) as CrmOAuthStateRecord;
      }
    } catch {
      // Fall through
    }
  }

  const memKey = `${providerKey}:${state}`;
  if (!record) {
    record = memoryCrmStates.get(memKey) || null;
  }
  memoryCrmStates.delete(memKey);

  if (!record) return { valid: false, reason: 'state_not_found_or_replayed' };
  if (Date.now() > record.expiresAt) return { valid: false, reason: 'state_expired' };
  if (record.userId !== expectedUserId || record.tenantId !== expectedTenantId || record.providerKey !== providerKey) {
    return { valid: false, reason: 'tenant_mismatch' };
  }
  return { valid: true, record };
}

export async function exchangeCrmAuthCode(params: {
  providerKey: CrmProviderKey;
  code: string;
  fetchImpl?: FetchLike;
}): Promise<{ ok: true; tokens: StoredCrmTokens; accountReference?: string } | { ok: false; error: string }> {
  const fetchImpl = params.fetchImpl || fetch;
  if (params.providerKey === 'salesforce') {
    const clientId = process.env.SALESFORCE_CLIENT_ID?.trim();
    const clientSecret = process.env.SALESFORCE_CLIENT_SECRET?.trim();
    const redirectUri = process.env.SALESFORCE_REDIRECT_URI?.trim();
    const loginHost = (process.env.SALESFORCE_LOGIN_URL || 'https://login.salesforce.com').replace(/\/+$/, '');
    if (!clientId || !clientSecret || !redirectUri) {
      return { ok: false, error: 'Salesforce OAuth credentials are not configured.' };
    }
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code: params.code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
    });
    const res = await fetchImpl(`${loginHost}/services/oauth2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || !json.access_token || !json.instance_url) {
      return { ok: false, error: json.error_description || json.error || `Salesforce token error (${res.status})` };
    }
    return {
      ok: true,
      tokens: {
        access_token: String(json.access_token),
        refresh_token: json.refresh_token ? String(json.refresh_token) : undefined,
        expiry_date: Date.now() + 3600 * 1000,
        instance_url: String(json.instance_url).replace(/\/+$/, ''),
        scope: json.scope ? String(json.scope) : undefined,
        token_type: 'Bearer',
      },
    };
  }

  if (params.providerKey === 'hubspot') {
    const clientId = process.env.HUBSPOT_CLIENT_ID?.trim();
    const clientSecret = process.env.HUBSPOT_CLIENT_SECRET?.trim();
    const redirectUri = process.env.HUBSPOT_REDIRECT_URI?.trim();
    if (!clientId || !clientSecret || !redirectUri) {
      return { ok: false, error: 'HubSpot OAuth credentials are not configured.' };
    }
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      code: params.code,
    });
    const res = await fetchImpl('https://api.hubapi.com/oauth/v1/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || !json.access_token) {
      return { ok: false, error: json.message || json.error_description || json.error || `HubSpot token error (${res.status})` };
    }
    const expiresIn = Number(json.expires_in || 1800);
    const accessToken = String(json.access_token);
    let hubId: number | undefined;
    let hubDomain: string | undefined;
    let userEmail: string | undefined;
    let accountReference = 'HubSpot CRM';
    try {
      const infoRes = await fetchImpl(`https://api.hubapi.com/oauth/v1/access-tokens/${encodeURIComponent(accessToken)}`);
      if (infoRes.ok) {
        const info: any = await infoRes.json().catch(() => ({}));
        if (info.hub_id) hubId = Number(info.hub_id);
        if (info.hub_domain) hubDomain = String(info.hub_domain);
        if (info.user) userEmail = String(info.user);
        if (hubId && hubDomain) accountReference = `HubSpot Portal #${hubId} (${hubDomain})`;
        else if (hubId) accountReference = `HubSpot Portal #${hubId}`;
        else if (hubDomain) accountReference = `HubSpot (${hubDomain})`;
      }
    } catch {
      // Token info lookup is best-effort metadata; token exchange already succeeded
    }
    return {
      ok: true,
      accountReference,
      tokens: {
        access_token: accessToken,
        refresh_token: json.refresh_token ? String(json.refresh_token) : undefined,
        expiry_date: Date.now() + expiresIn * 1000,
        instance_url: 'https://api.hubapi.com',
        scope: json.scope ? String(json.scope) : undefined,
        token_type: 'Bearer',
        hub_id: hubId,
        hub_domain: hubDomain,
        user_email: userEmail,
      },
    };
  }

  // Pipedrive
  const clientId = process.env.PIPEDRIVE_CLIENT_ID?.trim();
  const clientSecret = process.env.PIPEDRIVE_CLIENT_SECRET?.trim();
  const redirectUri = process.env.PIPEDRIVE_REDIRECT_URI?.trim();
  if (!clientId || !clientSecret || !redirectUri) {
    return { ok: false, error: 'Pipedrive OAuth credentials are not configured.' };
  }

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code: params.code,
    redirect_uri: redirectUri,
  });
  const res = await fetchImpl('https://oauth.pipedrive.com/oauth/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${basicAuth}`,
    },
    body: body.toString(),
  });
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) {
    return { ok: false, error: json.error_description || json.error || `Pipedrive token error (${res.status})` };
  }
  const expiresIn = Number(json.expires_in || 3600);
  return {
    ok: true,
    tokens: {
      access_token: String(json.access_token),
      refresh_token: json.refresh_token ? String(json.refresh_token) : undefined,
      expiry_date: Date.now() + expiresIn * 1000,
      instance_url: (json.api_domain || 'https://api.pipedrive.com').replace(/\/+$/, ''),
      scope: json.scope ? String(json.scope) : undefined,
      token_type: 'Bearer',
    },
  };
}

export async function saveCrmConnection(
  tenantId: string,
  providerKey: CrmProviderKey,
  tokens: StoredCrmTokens,
  accountReference?: string
): Promise<PersistenceStatus> {
  const encrypted = encryptTokenPayload(tokens);
  const nowIso = new Date().toISOString();
  const k = storeKey(tenantId, providerKey);
  const prev = memoryCrmIntegrations.get(k);
  const ref =
    accountReference ||
    `${providerKey === 'salesforce' ? 'Salesforce' : providerKey === 'hubspot' ? 'HubSpot CRM' : 'Pipedrive'} OAuth`;

  memoryCrmIntegrations.set(k, {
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
        provider_key: providerKey,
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

export async function getCrmIntegrationState(
  tenantId: string,
  providerKey: CrmProviderKey
): Promise<CrmIntegrationSummary & { encryptedTokens: string | null }> {
  if (isSupabaseConfigured()) {
    const res = await sbSelect<any[]>(
      'tenant_integrations',
      `?user_id=eq.${encodeURIComponent(tenantId)}&provider_key=eq.${encodeURIComponent(providerKey)}&limit=1`
    );
    if (res.ok && Array.isArray(res.data) && res.data[0]) {
      const row = res.data[0];
      return {
        connectionStatus: (row.connection_status || 'DISCONNECTED') as CrmIntegrationSummary['connectionStatus'],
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
    memoryCrmIntegrations.get(storeKey(tenantId, providerKey)) || {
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

export async function disconnectCrmProvider(
  tenantId: string,
  providerKey: CrmProviderKey,
  fetchImpl: FetchLike = fetch
): Promise<void> {
  const current = await getCrmIntegrationState(tenantId, providerKey);
  if (current.encryptedTokens) {
    try {
      const tokens = decryptTokenPayload<StoredCrmTokens>(current.encryptedTokens);
      const tokenToRevoke = tokens.refresh_token || tokens.access_token;
      if (tokenToRevoke) {
        if (providerKey === 'salesforce') {
          const loginHost = (process.env.SALESFORCE_LOGIN_URL || 'https://login.salesforce.com').replace(/\/+$/, '');
          await fetchImpl(`${loginHost}/services/oauth2/revoke?token=${encodeURIComponent(tokenToRevoke)}`, {
            method: 'POST',
          }).catch(() => {});
        } else if (providerKey === 'hubspot' && tokens.refresh_token) {
          await fetchImpl(`https://api.hubapi.com/oauth/v1/refresh-tokens/${encodeURIComponent(tokens.refresh_token)}`, {
            method: 'DELETE',
          }).catch(() => {});
        } else if (providerKey === 'pipedrive') {
          const clientId = process.env.PIPEDRIVE_CLIENT_ID?.trim() || '';
          const clientSecret = process.env.PIPEDRIVE_CLIENT_SECRET?.trim() || '';
          const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
          await fetchImpl('https://oauth.pipedrive.com/oauth/revoke', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              Authorization: `Basic ${basicAuth}`,
            },
            body: new URLSearchParams({ token: tokenToRevoke }).toString(),
          }).catch(() => {});
        }
      }
    } catch {
      // Ignore decryption errors on disconnect
    }
  }

  memoryCrmIntegrations.set(storeKey(tenantId, providerKey), {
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
        provider_key: providerKey,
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

export async function markCrmReconnectRequired(
  tenantId: string,
  providerKey: CrmProviderKey,
  reason: string
): Promise<void> {
  const k = storeKey(tenantId, providerKey);
  const prev = memoryCrmIntegrations.get(k);
  if (prev) {
    memoryCrmIntegrations.set(k, {
      ...prev,
      connectionStatus: 'RECONNECT_REQUIRED',
      lastError: reason,
    });
  }
  if (isSupabaseConfigured()) {
    await sbUpdate(
      'tenant_integrations',
      `?user_id=eq.${encodeURIComponent(tenantId)}&provider_key=eq.${encodeURIComponent(providerKey)}`,
      {
        connection_status: 'RECONNECT_REQUIRED',
        last_error: reason,
        updated_at: new Date().toISOString(),
      }
    ).catch(() => {});
  }
}

export async function getValidCrmAccessToken(
  tenantId: string,
  providerKey: CrmProviderKey,
  fetchImpl: FetchLike = fetch
): Promise<
  | { ok: true; accessToken: string; instanceUrl: string }
  | { ok: false; code: 'NOT_CONNECTED' | 'OAUTH_RECONNECT_REQUIRED'; error: string }
> {
  const lockKey = storeKey(tenantId, providerKey);
  const existingLock = crmRefreshLocks.get(lockKey);
  if (existingLock) {
    return existingLock;
  }

  const work = (async (): Promise<
    | { ok: true; accessToken: string; instanceUrl: string }
    | { ok: false; code: 'NOT_CONNECTED' | 'OAUTH_RECONNECT_REQUIRED'; error: string }
  > => {
    const state = await getCrmIntegrationState(tenantId, providerKey);
    if (!state.encryptedTokens || state.connectionStatus === 'DISCONNECTED') {
      return { ok: false, code: 'NOT_CONNECTED', error: `${providerKey} is not connected.` };
    }
    if (state.connectionStatus === 'RECONNECT_REQUIRED') {
      return { ok: false, code: 'OAUTH_RECONNECT_REQUIRED', error: state.lastError || 'Reconnect required.' };
    }

    let tokens: StoredCrmTokens;
    try {
      tokens = decryptTokenPayload<StoredCrmTokens>(state.encryptedTokens);
    } catch {
      return { ok: false, code: 'OAUTH_RECONNECT_REQUIRED', error: 'Stored credentials invalid.' };
    }

    if (Date.now() < (tokens.expiry_date || 0) - 60_000 && tokens.access_token) {
      return { ok: true, accessToken: tokens.access_token, instanceUrl: tokens.instance_url || '' };
    }

    if (!tokens.refresh_token) {
      await markCrmReconnectRequired(tenantId, providerKey, 'Session expired; reconnect required.');
      return { ok: false, code: 'OAUTH_RECONNECT_REQUIRED', error: 'Session expired; reconnect required.' };
    }

    if (providerKey === 'salesforce') {
      const loginHost = (process.env.SALESFORCE_LOGIN_URL || 'https://login.salesforce.com').replace(/\/+$/, '');
      const res = await fetchImpl(`${loginHost}/services/oauth2/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: tokens.refresh_token,
          client_id: process.env.SALESFORCE_CLIENT_ID || '',
          client_secret: process.env.SALESFORCE_CLIENT_SECRET || '',
        }).toString(),
      });
      const json: any = await res.json().catch(() => ({}));
      if (!res.ok || !json.access_token) {
        const errMsg = json.error_description || 'Refresh failed.';
        await markCrmReconnectRequired(tenantId, providerKey, errMsg);
        return { ok: false, code: 'OAUTH_RECONNECT_REQUIRED', error: errMsg };
      }
      const updated: StoredCrmTokens = {
        ...tokens,
        access_token: String(json.access_token),
        expiry_date: Date.now() + 3600 * 1000,
        instance_url: json.instance_url || tokens.instance_url,
      };
      await saveCrmConnection(tenantId, providerKey, updated, state.accountReference || undefined);
      return { ok: true, accessToken: updated.access_token, instanceUrl: updated.instance_url || '' };
    }

    if (providerKey === 'hubspot') {
      const res = await fetchImpl('https://api.hubapi.com/oauth/v1/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          client_id: process.env.HUBSPOT_CLIENT_ID || '',
          client_secret: process.env.HUBSPOT_CLIENT_SECRET || '',
          refresh_token: tokens.refresh_token,
        }).toString(),
      });
      const json: any = await res.json().catch(() => ({}));
      if (!res.ok || !json.access_token) {
        const errMsg = json.message || json.error_description || 'HubSpot authorization expired or revoked; reconnect required.';
        await markCrmReconnectRequired(tenantId, providerKey, errMsg);
        return { ok: false, code: 'OAUTH_RECONNECT_REQUIRED', error: errMsg };
      }
      const updated: StoredCrmTokens = {
        ...tokens,
        access_token: String(json.access_token),
        refresh_token: json.refresh_token ? String(json.refresh_token) : tokens.refresh_token,
        expiry_date: Date.now() + Number(json.expires_in || 1800) * 1000,
        instance_url: 'https://api.hubapi.com',
      };
      await saveCrmConnection(tenantId, providerKey, updated, state.accountReference || undefined);
      return { ok: true, accessToken: updated.access_token, instanceUrl: 'https://api.hubapi.com' };
    }

    const basicAuth = Buffer.from(
      `${process.env.PIPEDRIVE_CLIENT_ID || ''}:${process.env.PIPEDRIVE_CLIENT_SECRET || ''}`
    ).toString('base64');
    const res = await fetchImpl('https://oauth.pipedrive.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: `Basic ${basicAuth}` },
      body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: tokens.refresh_token }).toString(),
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || !json.access_token) {
      const errMsg = json.error_description || 'Refresh failed.';
      await markCrmReconnectRequired(tenantId, providerKey, errMsg);
      return { ok: false, code: 'OAUTH_RECONNECT_REQUIRED', error: errMsg };
    }
    const updated: StoredCrmTokens = {
      ...tokens,
      access_token: String(json.access_token),
      refresh_token: json.refresh_token ? String(json.refresh_token) : tokens.refresh_token,
      expiry_date: Date.now() + Number(json.expires_in || 3600) * 1000,
    };
    await saveCrmConnection(tenantId, providerKey, updated, state.accountReference || undefined);
    return { ok: true, accessToken: updated.access_token, instanceUrl: updated.instance_url || 'https://api.pipedrive.com' };
  })();

  crmRefreshLocks.set(lockKey, work);
  try {
    return await work;
  } finally {
    crmRefreshLocks.delete(lockKey);
  }
}

export function mapCrmProviderRecordToCommon(
  providerKey: CrmProviderKey,
  objectName: string,
  raw: Record<string, any>
): StandardizedCrmRecord {
  const id = raw.Id || raw.id ? String(raw.Id || raw.id) : '';
  if (providerKey === 'salesforce') {
    const stage = raw.StageName ? String(raw.StageName) : raw.Status ? String(raw.Status) : null;
    const closedStatus =
      raw.IsClosed === true ? (raw.IsWon === true ? 'won' : 'lost') : stage ? 'open' : null;
    const amt = typeof raw.Amount === 'number' ? raw.Amount : raw.Amount ? Number(raw.Amount) : null;
    return {
      lead_id: objectName === 'Lead' ? id : null,
      contact_id: objectName === 'Contact' ? id : null,
      account_id: objectName === 'Account' ? id : raw.AccountId ? String(raw.AccountId) : null,
      opportunity_id: objectName === 'Opportunity' ? id : null,
      deal_value: amt !== null && Number.isFinite(amt) ? amt : null,
      currency: raw.CurrencyIsoCode ? String(raw.CurrencyIsoCode) : null,
      opportunity_stage: stage,
      created_at: raw.CreatedDate ? String(raw.CreatedDate) : null,
      expected_close_date: raw.CloseDate ? String(raw.CloseDate) : null,
      actual_close_date: closedStatus === 'won' || closedStatus === 'lost' ? String(raw.CloseDate || '') || null : null,
      closed_status: closedStatus,
      lead_source: raw.LeadSource ? String(raw.LeadSource) : null,
      owner_id: raw.OwnerId ? String(raw.OwnerId) : null,
      last_activity_at: raw.LastActivityDate ? String(raw.LastActivityDate) : null,
      provider_record_id: id,
      source_provider: 'zoho_crm', // StandardizedCrmRecord interface reuse
      source_module: objectName,
      source_metadata: { provider: 'salesforce', name: raw.Name || raw.Subject || null },
    };
  }

  if (providerKey === 'hubspot') {
    const props = raw.properties && typeof raw.properties === 'object' ? raw.properties : raw;
    const stage = props.dealstage ? String(props.dealstage) : props.lifecyclestage ? String(props.lifecyclestage) : null;
    const isWon = stage?.toLowerCase() === 'closedwon';
    const isLost = stage?.toLowerCase() === 'closedlost';
    const closedStatus = isWon ? 'won' : isLost ? 'lost' : stage ? 'open' : null;
    const amt = typeof props.amount === 'number' ? props.amount : props.amount ? Number(props.amount) : null;
    return {
      lead_id: objectName === 'contacts' ? id : null,
      contact_id: objectName === 'contacts' ? id : null,
      account_id: objectName === 'companies' ? id : null,
      opportunity_id: objectName === 'deals' ? id : null,
      deal_value: amt !== null && Number.isFinite(amt) ? amt : null,
      currency: props.deal_currency_code ? String(props.deal_currency_code) : null,
      opportunity_stage: stage,
      created_at: props.createdate ? String(props.createdate) : raw.createdAt ? String(raw.createdAt) : null,
      expected_close_date: props.closedate ? String(props.closedate) : null,
      actual_close_date: isWon || isLost ? String(props.closedate || '') || null : null,
      closed_status: closedStatus,
      lead_source: props.hs_analytics_source ? String(props.hs_analytics_source) : null,
      owner_id: props.hubspot_owner_id ? String(props.hubspot_owner_id) : null,
      last_activity_at: props.hs_lastmodifieddate ? String(props.hs_lastmodifieddate) : raw.updatedAt ? String(raw.updatedAt) : null,
      provider_record_id: id,
      source_provider: 'zoho_crm',
      source_module: objectName,
      source_metadata: {
        provider: 'hubspot',
        name: props.dealname || props.name || `${props.firstname || ''} ${props.lastname || ''}`.trim() || null,
        email: props.email ? String(props.email) : null,
      },
    };
  }

  // Pipedrive
  const amt = typeof raw.value === 'number' ? raw.value : raw.value ? Number(raw.value) : null;
  const closedStatus =
    raw.status === 'won' ? 'won' : raw.status === 'lost' ? 'lost' : raw.status === 'open' ? 'open' : null;
  return {
    lead_id: objectName === 'leads' ? id : null,
    contact_id: objectName === 'persons' ? id : raw.person_id?.value ? String(raw.person_id.value) : null,
    account_id: objectName === 'organizations' ? id : raw.org_id?.value ? String(raw.org_id.value) : null,
    opportunity_id: objectName === 'deals' ? id : null,
    deal_value: amt !== null && Number.isFinite(amt) ? amt : null,
    currency: raw.currency ? String(raw.currency) : null,
    opportunity_stage: raw.stage_id ? String(raw.stage_id) : null,
    created_at: raw.add_time ? String(raw.add_time) : null,
    expected_close_date: raw.expected_close_date ? String(raw.expected_close_date) : null,
    actual_close_date: raw.won_time ? String(raw.won_time) : raw.lost_time ? String(raw.lost_time) : null,
    closed_status: closedStatus,
    lead_source: raw.origin ? String(raw.origin) : null,
    owner_id: raw.user_id?.id ? String(raw.user_id.id) : null,
    last_activity_at: raw.update_time ? String(raw.update_time) : null,
    provider_record_id: id,
    source_provider: 'zoho_crm',
    source_module: objectName,
    source_metadata: { provider: 'pipedrive', name: raw.title || raw.name || null },
  };
}

export async function fetchCrmRecordsReadOnly(params: {
  tenantId: string;
  providerKey: CrmProviderKey;
  objectName: string;
  limit?: number;
  offset?: number;
  fetchImpl?: FetchLike;
}) {
  const tokenRes = await getValidCrmAccessToken(params.tenantId, params.providerKey, params.fetchImpl);
  if (!tokenRes.ok) {
    return { ok: false as const, status: 401, code: tokenRes.code, error: tokenRes.error };
  }
  const fetchImpl = params.fetchImpl || fetch;
  const limit = Math.min(Math.max(Number(params.limit || 25), 1), 100);
  const offset = Math.max(Number(params.offset || 0), 0);

  if (params.providerKey === 'salesforce') {
    const allowedObj = ['Opportunity', 'Lead', 'Account', 'Contact', 'Task'].includes(params.objectName)
      ? params.objectName
      : 'Opportunity';
    const soql =
      allowedObj === 'Opportunity'
        ? `SELECT Id,Name,Amount,StageName,CloseDate,IsClosed,IsWon,LeadSource,AccountId,OwnerId,CreatedDate FROM Opportunity LIMIT ${limit} OFFSET ${offset}`
        : `SELECT Id,Name,CreatedDate FROM ${allowedObj} LIMIT ${limit} OFFSET ${offset}`;
    const url = `${tokenRes.instanceUrl}/services/data/v59.0/query?q=${encodeURIComponent(soql)}`;
    const res = await fetchImpl(url, { headers: { Authorization: `Bearer ${tokenRes.accessToken}` } });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false as const, status: res.status, code: 'SALESFORCE_API_ERROR', error: json[0]?.message || `HTTP ${res.status}` };
    }
    const rawRecords = Array.isArray(json.records) ? json.records : [];
    const standardized = rawRecords.map((r: any) => mapCrmProviderRecordToCommon('salesforce', allowedObj, r));
    return { ok: true as const, records: standardized, moreRecords: Boolean(!json.done) };
  }

  if (params.providerKey === 'hubspot') {
    const allowedObj = ['deals', 'contacts', 'companies'].includes(params.objectName.toLowerCase())
      ? params.objectName.toLowerCase()
      : 'deals';
    const properties =
      allowedObj === 'deals'
        ? 'dealname,amount,dealstage,closedate,createdate,deal_currency_code,hubspot_owner_id,hs_analytics_source,hs_lastmodifieddate'
        : allowedObj === 'contacts'
          ? 'firstname,lastname,email,lifecyclestage,createdate,hs_analytics_source,hs_lastmodifieddate'
          : 'name,domain,industry,createdate,hs_lastmodifieddate';
    const afterParam = offset > 0 ? `&after=${offset}` : '';
    const url = `https://api.hubapi.com/crm/v3/objects/${allowedObj}?limit=${limit}&properties=${encodeURIComponent(properties)}${afterParam}`;
    const res = await fetchImpl(url, { headers: { Authorization: `Bearer ${tokenRes.accessToken}` } });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false as const, status: res.status, code: 'HUBSPOT_API_ERROR', error: json.message || `HTTP ${res.status}` };
    }
    const rawRecords = Array.isArray(json.results) ? json.results : [];
    const standardized = rawRecords.map((r: any) => mapCrmProviderRecordToCommon('hubspot', allowedObj, r));
    return {
      ok: true as const,
      records: standardized,
      moreRecords: Boolean(json.paging?.next?.after),
      nextCursor: json.paging?.next?.after ? String(json.paging.next.after) : null,
    };
  }

  // Pipedrive
  const allowedMod = ['deals', 'persons', 'organizations', 'leads', 'activities'].includes(params.objectName)
    ? params.objectName
    : 'deals';
  const url = `${tokenRes.instanceUrl}/v1/${allowedMod}?start=${offset}&limit=${limit}`;
  const res = await fetchImpl(url, { headers: { Authorization: `Bearer ${tokenRes.accessToken}` } });
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    return { ok: false as const, status: res.status, code: 'PIPEDRIVE_API_ERROR', error: json.error || `HTTP ${res.status}` };
  }
  const rawRecords = Array.isArray(json.data) ? json.data : [];
  const standardized = rawRecords.map((r: any) => mapCrmProviderRecordToCommon('pipedrive', allowedMod, r));
  return {
    ok: true as const,
    records: standardized,
    moreRecords: Boolean(json.additional_data?.pagination?.more_items_in_collection),
  };
}

export async function importCrmProviderRecords(params: {
  tenantId: string;
  providerKey: CrmProviderKey;
  objectName: string;
  records: StandardizedCrmRecord[];
  reportingPeriod?: string;
}) {
  const { validRecords, duplicateCount, invalidCount } = deduplicateAndValidateCrmRecords(params.records);
  const entityType =
    params.objectName.toLowerCase().includes('lead')
      ? 'leads'
      : params.objectName.toLowerCase().includes('contact') || params.objectName.toLowerCase().includes('person')
        ? 'contacts'
        : params.objectName.toLowerCase().includes('account') ||
            params.objectName.toLowerCase().includes('org') ||
            params.objectName.toLowerCase().includes('compan')
          ? 'accounts'
          : params.objectName.toLowerCase().includes('task') || params.objectName.toLowerCase().includes('activit')
            ? 'activities'
            : 'opportunities';

  const entityInputs: UpsertStandardEntityInput[] = validRecords.map((r) => ({
    entityType,
    provider: params.providerKey,
    providerRecordId: r.provider_record_id,
    sourceTimestamp: r.last_activity_at || r.created_at || new Date().toISOString(),
    currency: r.currency,
    reportingPeriod: params.reportingPeriod || null,
    payload: { ...r, source_provider: params.providerKey },
  }));

  const entityRes = await upsertStandardEntities(params.tenantId, entityInputs);
  const metrics = summarizeImportedCrmMetrics(
    validRecords.map((r) => ({
      ...r,
      source_module: entityType === 'opportunities' ? 'Deals' : entityType === 'leads' ? 'Leads' : r.source_module,
    }))
  );

  const nowIso = new Date().toISOString();
  let syncPersistStatus = toPersistenceStatus(false, 'Supabase is not configured; stored in memory fallback.');
  if (isSupabaseConfigured()) {
    try {
      const updRes = await sbUpdate(
        'tenant_integrations',
        `?user_id=eq.${encodeURIComponent(params.tenantId)}&provider_key=eq.${encodeURIComponent(params.providerKey)}`,
        {
          last_sync_attempt_at: nowIso,
          last_successful_sync_at: nowIso,
          imported_record_count: validRecords.length,
          last_error: null,
          updated_at: nowIso,
        }
      );
      const jobRes = await sbInsert('integration_sync_jobs', {
        user_id: params.tenantId,
        provider_key: params.providerKey,
        status: 'SUCCESS',
        records_imported: validRecords.length,
        started_at: nowIso,
        completed_at: nowIso,
      });
      syncPersistStatus = toPersistenceStatus(
        entityRes.persistedToSupabase && updRes.ok && jobRes.ok,
        entityRes.persistenceError ||
          (!jobRes.ok ? jobRes.error || `Sync job insert failed (${jobRes.status})` : updRes.error || `Integration update failed (${updRes.status})`)
      );
    } catch (err) {
      syncPersistStatus = toPersistenceStatus(false, err);
    }
  }

  return {
    importedCount: validRecords.length,
    duplicateCount,
    invalidCount,
    metrics,
    ...syncPersistStatus,
  };
}

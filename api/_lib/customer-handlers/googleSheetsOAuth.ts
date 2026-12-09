import crypto from 'node:crypto';
import { getRedisClient } from '../redis.js';
import { isSupabaseConfigured, sbInsert, sbSelect, sbUpdate, sbUpsert } from '../supabase-admin.js';
import { decryptTokenPayload, encryptTokenPayload } from './tokenCrypto.js';

export type FetchLike = typeof fetch;

export interface GoogleOAuthStateRecord {
  state: string;
  userId: string;
  tenantId: string;
  providerKey: 'google_sheets';
  createdAt: number;
  expiresAt: number;
}

export interface StoredGoogleTokens {
  access_token: string;
  refresh_token?: string;
  expiry_date: number;
  scope?: string;
  token_type?: string;
}

export interface TenantIntegrationSummary {
  connectionStatus: 'DISCONNECTED' | 'CONNECTED' | 'RECONNECT_REQUIRED' | 'ERROR';
  accountReference: string | null;
  lastSuccessfulSyncAt: string | null;
  lastSyncAttemptAt: string | null;
  importedRecordCount: number;
  lastError: string | null;
}

const STATE_TTL_SECONDS = 600;
const memoryOAuthStates = new Map<string, GoogleOAuthStateRecord>();
const memoryIntegrations = new Map<
  string,
  TenantIntegrationSummary & { encryptedTokens: string | null }
>();

function stateRedisKey(state: string): string {
  return `oauth_state:google_sheets:${state}`;
}

export function clearGoogleSheetsMemoryStoresForTest(): void {
  memoryOAuthStates.clear();
  memoryIntegrations.clear();
}

export async function createGoogleSheetsOAuthState(
  userId: string,
  tenantId: string
): Promise<string> {
  const state = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  const record: GoogleOAuthStateRecord = {
    state,
    userId,
    tenantId,
    providerKey: 'google_sheets',
    createdAt: now,
    expiresAt: now + STATE_TTL_SECONDS * 1000,
  };

  memoryOAuthStates.set(state, record);

  if (process.env.REDIS_URL) {
    try {
      const redis = await getRedisClient();
      await redis.set(stateRedisKey(state), JSON.stringify(record), { EX: STATE_TTL_SECONDS });
    } catch {
      // In-memory fallback already populated for local/test environments
    }
  }

  return state;
}

export async function consumeGoogleSheetsOAuthState(
  state: string,
  expectedUserId: string,
  expectedTenantId: string
): Promise<{ valid: true; record: GoogleOAuthStateRecord } | { valid: false; reason: string }> {
  if (!state || typeof state !== 'string' || state.length < 16) {
    return { valid: false, reason: 'invalid_state' };
  }

  let record: GoogleOAuthStateRecord | null = null;

  if (process.env.REDIS_URL) {
    try {
      const redis = await getRedisClient();
      const key = stateRedisKey(state);
      const raw = await redis.get(key);
      if (raw) {
        await redis.del(key);
        record = JSON.parse(raw) as GoogleOAuthStateRecord;
      }
    } catch {
      // Fall through to memory store
    }
  }

  if (!record) {
    const mem = memoryOAuthStates.get(state) || null;
    if (mem) {
      memoryOAuthStates.delete(state);
      record = mem;
    }
  } else {
    memoryOAuthStates.delete(state);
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

export async function exchangeGoogleAuthCode(
  code: string,
  fetchImpl: FetchLike = fetch
): Promise<{ ok: true; tokens: StoredGoogleTokens } | { ok: false; error: string }> {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim();
  const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI?.trim();

  if (!clientId || !clientSecret || !redirectUri) {
    return { ok: false, error: 'Google OAuth server credentials are not configured.' };
  }

  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
  });

  const res = await fetchImpl('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const json: any = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) {
    return {
      ok: false,
      error: json.error_description || json.error || `Token exchange failed (HTTP ${res.status})`,
    };
  }

  const expiresIn = Number(json.expires_in || 3600);
  return {
    ok: true,
    tokens: {
      access_token: String(json.access_token),
      refresh_token: json.refresh_token ? String(json.refresh_token) : undefined,
      expiry_date: Date.now() + expiresIn * 1000,
      scope: json.scope ? String(json.scope) : undefined,
      token_type: json.token_type ? String(json.token_type) : 'Bearer',
    },
  };
}

export async function refreshGoogleAccessToken(
  refreshToken: string,
  fetchImpl: FetchLike = fetch
): Promise<{ ok: true; tokens: StoredGoogleTokens } | { ok: false; revoked: boolean; error: string }> {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    return { ok: false, revoked: false, error: 'Google OAuth client credentials missing.' };
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  });

  const res = await fetchImpl('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const json: any = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) {
    const errCode = String(json.error || '');
    const revoked = res.status === 400 || res.status === 401 || errCode === 'invalid_grant';
    return {
      ok: false,
      revoked,
      error: json.error_description || errCode || `Token refresh failed (HTTP ${res.status})`,
    };
  }

  const expiresIn = Number(json.expires_in || 3600);
  return {
    ok: true,
    tokens: {
      access_token: String(json.access_token),
      refresh_token: json.refresh_token ? String(json.refresh_token) : refreshToken,
      expiry_date: Date.now() + expiresIn * 1000,
      scope: json.scope ? String(json.scope) : undefined,
      token_type: json.token_type ? String(json.token_type) : 'Bearer',
    },
  };
}

export async function saveGoogleSheetsConnection(
  tenantId: string,
  tokens: StoredGoogleTokens,
  accountReference = 'Google Sheets OAuth'
): Promise<void> {
  const encrypted = encryptTokenPayload(tokens);
  const nowIso = new Date().toISOString();
  const prev = memoryIntegrations.get(tenantId);

  memoryIntegrations.set(tenantId, {
    connectionStatus: 'CONNECTED',
    accountReference,
    lastSuccessfulSyncAt: prev?.lastSuccessfulSyncAt || null,
    lastSyncAttemptAt: prev?.lastSyncAttemptAt || null,
    importedRecordCount: prev?.importedRecordCount || 0,
    lastError: null,
    encryptedTokens: encrypted,
  });

  if (isSupabaseConfigured()) {
    await sbUpsert(
      'tenant_integrations',
      {
        user_id: tenantId,
        provider_key: 'google_sheets',
        connection_status: 'CONNECTED',
        account_reference: accountReference,
        encrypted_tokens: encrypted,
        last_error: null,
        updated_at: nowIso,
      },
      'user_id,provider_key'
    ).catch(() => {});
  }
}

export async function getGoogleSheetsIntegrationState(
  tenantId: string
): Promise<TenantIntegrationSummary & { encryptedTokens: string | null }> {
  if (isSupabaseConfigured()) {
    const res = await sbSelect<any[]>(
      'tenant_integrations',
      `?user_id=eq.${encodeURIComponent(tenantId)}&provider_key=eq.google_sheets&limit=1`
    );
    if (res.ok && Array.isArray(res.data) && res.data[0]) {
      const row = res.data[0];
      return {
        connectionStatus: (row.connection_status || 'DISCONNECTED') as TenantIntegrationSummary['connectionStatus'],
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
    memoryIntegrations.get(tenantId) || {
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

export async function markGoogleSheetsReconnectRequired(
  tenantId: string,
  reason: string
): Promise<void> {
  const prev = memoryIntegrations.get(tenantId);
  memoryIntegrations.set(tenantId, {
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
      `?user_id=eq.${encodeURIComponent(tenantId)}&provider_key=eq.google_sheets`,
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

export async function disconnectGoogleSheets(
  tenantId: string,
  fetchImpl: FetchLike = fetch
): Promise<void> {
  const current = await getGoogleSheetsIntegrationState(tenantId);
  if (current.encryptedTokens) {
    try {
      const tokens = decryptTokenPayload<StoredGoogleTokens>(current.encryptedTokens);
      const tokenToRevoke = tokens.refresh_token || tokens.access_token;
      if (tokenToRevoke) {
        await fetchImpl(
          `https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(tokenToRevoke)}`,
          { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
        ).catch(() => {});
      }
    } catch {
      // Ignore decryption errors on disconnect; clear stored state anyway
    }
  }

  memoryIntegrations.set(tenantId, {
    connectionStatus: 'DISCONNECTED',
    accountReference: null,
    lastSuccessfulSyncAt: current.lastSuccessfulSyncAt,
    lastSyncAttemptAt: current.lastSyncAttemptAt,
    importedRecordCount: current.importedRecordCount,
    lastError: null,
    encryptedTokens: null,
  });

  if (isSupabaseConfigured()) {
    await sbUpsert(
      'tenant_integrations',
      {
        user_id: tenantId,
        provider_key: 'google_sheets',
        connection_status: 'DISCONNECTED',
        account_reference: null,
        encrypted_tokens: null,
        last_error: null,
        updated_at: new Date().toISOString(),
      },
      'user_id,provider_key'
    ).catch(() => {});
  }
}

export async function getValidGoogleSheetsAccessToken(
  tenantId: string,
  fetchImpl: FetchLike = fetch
): Promise<
  | { ok: true; accessToken: string }
  | { ok: false; code: 'NOT_CONNECTED' | 'OAUTH_RECONNECT_REQUIRED'; error: string }
> {
  const state = await getGoogleSheetsIntegrationState(tenantId);
  if (!state.encryptedTokens || state.connectionStatus === 'DISCONNECTED') {
    return { ok: false, code: 'NOT_CONNECTED', error: 'Google Sheets is not connected.' };
  }
  if (state.connectionStatus === 'RECONNECT_REQUIRED') {
    return {
      ok: false,
      code: 'OAUTH_RECONNECT_REQUIRED',
      error: state.lastError || 'Google Sheets authorization expired or was revoked. Please reconnect.',
    };
  }

  let tokens: StoredGoogleTokens;
  try {
    tokens = decryptTokenPayload<StoredGoogleTokens>(state.encryptedTokens);
  } catch {
    await markGoogleSheetsReconnectRequired(tenantId, 'Stored OAuth credentials could not be decrypted.');
    return {
      ok: false,
      code: 'OAUTH_RECONNECT_REQUIRED',
      error: 'Stored Google Sheets credentials are invalid. Please reconnect.',
    };
  }

  const expiringSoon = Date.now() >= (tokens.expiry_date || 0) - 60_000;
  if (!expiringSoon && tokens.access_token) {
    return { ok: true, accessToken: tokens.access_token };
  }

  if (!tokens.refresh_token) {
    await markGoogleSheetsReconnectRequired(tenantId, 'Access token expired and no refresh token is available.');
    return {
      ok: false,
      code: 'OAUTH_RECONNECT_REQUIRED',
      error: 'Google Sheets session expired. Please reconnect.',
    };
  }

  const refreshed = await refreshGoogleAccessToken(tokens.refresh_token, fetchImpl);
  if (!refreshed.ok) {
    if (refreshed.revoked) {
      await markGoogleSheetsReconnectRequired(tenantId, 'Google Sheets access was revoked or expired.');
    }
    return {
      ok: false,
      code: 'OAUTH_RECONNECT_REQUIRED',
      error: refreshed.error,
    };
  }

  await saveGoogleSheetsConnection(
    tenantId,
    refreshed.tokens,
    state.accountReference || 'Google Sheets OAuth'
  );
  return { ok: true, accessToken: refreshed.tokens.access_token };
}

async function googleApiGet(
  tenantId: string,
  url: string,
  fetchImpl: FetchLike = fetch
): Promise<{ ok: true; data: any } | { ok: false; status: number; code: string; error: string }> {
  const tokenRes = await getValidGoogleSheetsAccessToken(tenantId, fetchImpl);
  if (!tokenRes.ok) {
    return { ok: false, status: 401, code: tokenRes.code, error: tokenRes.error };
  }

  let res = await fetchImpl(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${tokenRes.accessToken}` },
  });

  if (res.status === 401) {
    // Attempt one forced refresh if access token was rejected mid-flight
    const state = await getGoogleSheetsIntegrationState(tenantId);
    if (state.encryptedTokens) {
      try {
        const parsed = decryptTokenPayload<StoredGoogleTokens>(state.encryptedTokens);
        if (parsed.refresh_token) {
          const refreshed = await refreshGoogleAccessToken(parsed.refresh_token, fetchImpl);
          if (refreshed.ok) {
            await saveGoogleSheetsConnection(
              tenantId,
              refreshed.tokens,
              state.accountReference || 'Google Sheets OAuth'
            );
            res = await fetchImpl(url, {
              method: 'GET',
              headers: { Authorization: `Bearer ${refreshed.tokens.access_token}` },
            });
          } else if (refreshed.revoked) {
            await markGoogleSheetsReconnectRequired(tenantId, 'Google Sheets authorization was revoked.');
            return {
              ok: false,
              status: 401,
              code: 'OAUTH_RECONNECT_REQUIRED',
              error: 'Google Sheets authorization was revoked. Please reconnect.',
            };
          }
        }
      } catch {
        // Fall through
      }
    }
  }

  const json: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = json?.error?.message || json?.error_description || `Google API HTTP ${res.status}`;
    if (res.status === 401) {
      await markGoogleSheetsReconnectRequired(tenantId, 'Google Sheets authorization expired or was revoked.');
      return { ok: false, status: 401, code: 'OAUTH_RECONNECT_REQUIRED', error: message };
    }
    return { ok: false, status: res.status, code: 'GOOGLE_API_ERROR', error: message };
  }

  return { ok: true, data: json };
}

export function extractSpreadsheetId(input: string): string {
  const trimmed = String(input || '').trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match) return match[1];
  return trimmed;
}

export async function listGoogleSpreadsheets(params: {
  tenantId: string;
  pageToken?: string;
  pageSize?: number;
  query?: string;
  fetchImpl?: FetchLike;
}) {
  const pageSize = Math.min(Math.max(Number(params.pageSize || 20), 1), 100);
  const qParts = ["mimeType='application/vnd.google-apps.spreadsheet'", 'trashed=false'];
  if (params.query && params.query.trim()) {
    const safeQ = params.query.trim().replace(/'/g, "\\'");
    qParts.push(`name contains '${safeQ}'`);
  }
  const url = new URL('https://www.googleapis.com/drive/v3/files');
  url.searchParams.set('q', qParts.join(' and '));
  url.searchParams.set('fields', 'nextPageToken,files(id,name,modifiedTime)');
  url.searchParams.set('orderBy', 'modifiedTime desc');
  url.searchParams.set('pageSize', String(pageSize));
  if (params.pageToken) url.searchParams.set('pageToken', params.pageToken);

  const res = await googleApiGet(params.tenantId, url.toString(), params.fetchImpl);
  if (!res.ok) return res;

  return {
    ok: true as const,
    spreadsheets: Array.isArray(res.data.files) ? res.data.files : [],
    nextPageToken: res.data.nextPageToken || null,
  };
}

export async function getGoogleSpreadsheetMetadata(params: {
  tenantId: string;
  spreadsheetId: string;
  fetchImpl?: FetchLike;
}) {
  const id = extractSpreadsheetId(params.spreadsheetId);
  if (!id || !/^[a-zA-Z0-9-_]+$/.test(id)) {
    return { ok: false as const, status: 400, code: 'INVALID_SPREADSHEET_ID', error: 'Invalid spreadsheetId.' };
  }
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(id)}?fields=spreadsheetId,properties(title,locale,timeZone),sheets(properties(sheetId,title,index,gridProperties(rowCount,columnCount)))`;
  const res = await googleApiGet(params.tenantId, url, params.fetchImpl);
  if (!res.ok) return res;

  const sheets = (res.data.sheets || []).map((s: any) => ({
    sheetId: s.properties?.sheetId,
    title: s.properties?.title || 'Sheet1',
    index: s.properties?.index ?? 0,
    rowCount: s.properties?.gridProperties?.rowCount ?? 0,
    columnCount: s.properties?.gridProperties?.columnCount ?? 0,
  }));

  return {
    ok: true as const,
    spreadsheetId: res.data.spreadsheetId || id,
    title: res.data.properties?.title || 'Untitled Spreadsheet',
    locale: res.data.properties?.locale || null,
    sheets,
  };
}

export async function previewGoogleSheetRange(params: {
  tenantId: string;
  spreadsheetId: string;
  sheetTitle?: string;
  range?: string;
  maxRows?: number;
  fetchImpl?: FetchLike;
}) {
  const id = extractSpreadsheetId(params.spreadsheetId);
  if (!id || !/^[a-zA-Z0-9-_]+$/.test(id)) {
    return { ok: false as const, status: 400, code: 'INVALID_SPREADSHEET_ID', error: 'Invalid spreadsheetId.' };
  }
  const maxRows = Math.min(Math.max(Number(params.maxRows || 25), 2), 200);
  const baseRange = params.range?.trim() || `A1:Z${maxRows}`;
  const fullRange = params.sheetTitle?.trim()
    ? `'${params.sheetTitle.trim().replace(/'/g, "''")}'!${baseRange}`
    : baseRange;

  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(id)}/values/${encodeURIComponent(fullRange)}?majorDimension=ROWS&valueRenderOption=UNFORMATTED_VALUE`;
  const res = await googleApiGet(params.tenantId, url, params.fetchImpl);
  if (!res.ok) return res;

  const values: any[][] = Array.isArray(res.data.values) ? res.data.values : [];
  const headers = (values[0] || []).map((h) => String(h ?? '').trim());
  const rows = values.slice(1).map((r) =>
    headers.map((_, idx) => (r[idx] !== undefined && r[idx] !== null ? r[idx] : ''))
  );

  return {
    ok: true as const,
    spreadsheetId: id,
    range: res.data.range || fullRange,
    headers,
    rows,
    totalPreviewRows: rows.length,
  };
}

const DEFAULT_HEADER_TO_METRIC: Record<string, string> = {
  revenue: 'total_revenue',
  total_revenue: 'total_revenue',
  marketing_spend: 'marketing_spend',
  qualified_opportunities: 'qualified_opportunities',
  win_rate: 'win_rate_pct',
  win_rate_pct: 'win_rate_pct',
  average_deal_value: 'average_deal_value',
  sales_cycle_days: 'sales_cycle_days',
  new_leads: 'new_leads',
  mqls: 'mqls',
  sqls: 'sqls',
  visitors: 'visitors',
  cac: 'cac',
  clv: 'clv',
};

export function extractMetricsFromSheetPreview(
  headers: string[],
  rows: any[][],
  customMappings?: Record<string, string>
): { metrics: Record<string, number>; mappedColumns: Record<string, string> } {
  const metrics: Record<string, number> = {};
  const mappedColumns: Record<string, string> = {};
  const lastRow = rows[rows.length - 1] || [];

  headers.forEach((rawHeader, idx) => {
    const normalized = rawHeader.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    const targetMetric =
      customMappings?.[rawHeader] ||
      customMappings?.[normalized] ||
      DEFAULT_HEADER_TO_METRIC[normalized];
    if (!targetMetric) return;

    const rawVal = lastRow[idx];
    const numVal = typeof rawVal === 'number' ? rawVal : Number(String(rawVal ?? '').replace(/[$,%\s,]/g, ''));
    if (Number.isFinite(numVal)) {
      metrics[targetMetric] = numVal;
      mappedColumns[rawHeader] = targetMetric;
    }
  });

  return { metrics, mappedColumns };
}

export async function recordGoogleSheetsSyncResult(params: {
  tenantId: string;
  spreadsheetId: string;
  importedRecordCount: number;
  status: 'SUCCESS' | 'FAILED';
  errorMessage?: string;
}): Promise<void> {
  const nowIso = new Date().toISOString();
  const prev = memoryIntegrations.get(params.tenantId);

  memoryIntegrations.set(params.tenantId, {
    connectionStatus: prev?.connectionStatus || 'CONNECTED',
    accountReference: prev?.accountReference || params.spreadsheetId,
    lastSuccessfulSyncAt: params.status === 'SUCCESS' ? nowIso : prev?.lastSuccessfulSyncAt || null,
    lastSyncAttemptAt: nowIso,
    importedRecordCount:
      params.status === 'SUCCESS'
        ? (prev?.importedRecordCount || 0) + params.importedRecordCount
        : prev?.importedRecordCount || 0,
    lastError: params.status === 'FAILED' ? params.errorMessage || 'Sync failed' : null,
    encryptedTokens: prev?.encryptedTokens || null,
  });

  if (isSupabaseConfigured()) {
    await sbUpdate(
      'tenant_integrations',
      `?user_id=eq.${encodeURIComponent(params.tenantId)}&provider_key=eq.google_sheets`,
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
    ).catch(() => {});

    await sbInsert('integration_sync_jobs', {
      user_id: params.tenantId,
      provider_key: 'google_sheets',
      status: params.status,
      records_imported: params.importedRecordCount,
      error_message: params.errorMessage || null,
      started_at: nowIso,
      completed_at: nowIso,
    }).catch(() => {});
  }
}

import crypto from 'node:crypto';
import { getRedisClient } from '../redis.js';
import { isSupabaseConfigured, sbInsert, sbSelect, sbUpdate, sbUpsert } from '../supabase-admin.js';
import {
  CANONICAL_METRIC_DEFINITIONS,
  mergeCanonicalMetrics,
  normalizeMetricRecord,
  resolveCanonicalMetricDefinition,
} from './canonicalMetrics.js';
import { decryptTokenPayload, encryptTokenPayload } from './tokenCrypto.js';
import { PersistenceStatus, toPersistenceStatus } from './persistenceStatus.js';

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
): Promise<PersistenceStatus> {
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

  if (!isSupabaseConfigured()) {
    return toPersistenceStatus(false, 'Supabase is not configured; stored in memory fallback.');
  }
  try {
    const dbRes = await sbUpsert(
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
    );
    return toPersistenceStatus(dbRes.ok, dbRes.error || `Database upsert failed (${dbRes.status})`);
  } catch (err) {
    return toPersistenceStatus(false, err);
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
): Promise<PersistenceStatus> {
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

  if (!isSupabaseConfigured()) {
    return toPersistenceStatus(false, 'Supabase is not configured; updated memory fallback.');
  }
  try {
    const dbRes = await sbUpsert(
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
    );
    return toPersistenceStatus(dbRes.ok, dbRes.error || `Database upsert failed (${dbRes.status})`);
  } catch (err) {
    return toPersistenceStatus(false, err);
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

export const EXTRA_SHEET_DESTINATION_FIELDS = [
  { key: 'reporting_period', label: 'Reporting Period (Metadata)', unit: 'text' },
  { key: 'currency', label: 'Currency Code (Metadata)', unit: 'text' },
  { key: 'record_date', label: 'Record Date (Metadata)', unit: 'date' },
  { key: 'account_name', label: 'Account / Company Name', unit: 'text' },
  { key: 'lead_source', label: 'Lead Source / Channel', unit: 'text' },
  { key: 'owner_name', label: 'Owner / Rep Name', unit: 'text' },
  { key: 'opportunity_stage', label: 'Opportunity Stage', unit: 'text' },
] as const;

export interface SuggestedColumnMapping {
  sourceColumn: string;
  destinationKey: string; // canonicalKey, extra field key, or '__UNMAPPED__'
  confidence: 'HIGH' | 'MEDIUM' | 'NONE';
  sampleValues: string[];
}

export function suggestSheetColumnMappings(
  headers: string[],
  rows: any[][]
): SuggestedColumnMapping[] {
  return headers.map((header, idx) => {
    const cleaned = String(header || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const sampleValues = rows
      .slice(0, 3)
      .map((r) => (r[idx] !== undefined && r[idx] !== null && r[idx] !== '' ? String(r[idx]) : ''))
      .filter(Boolean);

    const canonicalDef = resolveCanonicalMetricDefinition(header);
    if (canonicalDef) {
      return {
        sourceColumn: header,
        destinationKey: canonicalDef.canonicalKey,
        confidence: 'HIGH',
        sampleValues,
      };
    }

    const extraMatch = EXTRA_SHEET_DESTINATION_FIELDS.find(
      (f) => f.key === cleaned || f.key.replace(/_/g, '') === cleaned.replace(/_/g, '')
    );
    if (extraMatch) {
      return {
        sourceColumn: header,
        destinationKey: extraMatch.key,
        confidence: 'HIGH',
        sampleValues,
      };
    }

    // Medium-confidence heuristic only for unambiguous business phrasing
    if (cleaned.includes('deal_size') || cleaned.includes('contract_val')) {
      return { sourceColumn: header, destinationKey: 'acv', confidence: 'MEDIUM', sampleValues };
    }
    if (cleaned.includes('churn')) {
      return { sourceColumn: header, destinationKey: 'monthlyChurn', confidence: 'MEDIUM', sampleValues };
    }
    if (cleaned.includes('date') || cleaned === 'timestamp' || cleaned === 'period') {
      return {
        sourceColumn: header,
        destinationKey: cleaned === 'period' ? 'reporting_period' : 'record_date',
        confidence: 'MEDIUM',
        sampleValues,
      };
    }

    return {
      sourceColumn: header,
      destinationKey: '__UNMAPPED__',
      confidence: 'NONE',
      sampleValues,
    };
  });
}

export interface SheetImportValidationResult {
  readyToConfirm: boolean;
  recordsProcessed: number;
  recordsValid: number;
  recordsSkipped: number;
  recordsFailed: number;
  duplicateCount: number;
  mappedColumns: Record<string, string>;
  unmappedColumns: string[];
  mappedMetrics: Record<string, number>;
  detectedReportingPeriod: string | null;
  detectedCurrency: string | null;
  rowIssues: Array<{ rowNumber: number; field: string; message: string }>;
  previewRows: Array<Record<string, string | number | null>>;
}

const VALID_CURRENCIES = new Set(['USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'SGD', 'JPY']);

export function validateAndPrepareSheetImport(params: {
  headers: string[];
  rows: any[][];
  columnMappings?: Record<string, string>;
  reportingPeriod?: string;
  currency?: string;
}): SheetImportValidationResult {
  const { headers, rows, columnMappings } = params;
  const suggestions = suggestSheetColumnMappings(headers, rows);

  const mappedColumns: Record<string, string> = {};
  const unmappedColumns: string[] = [];

  headers.forEach((h, i) => {
    const explicit = columnMappings?.[h];
    const dest = explicit !== undefined ? explicit : suggestions[i]?.destinationKey || '__UNMAPPED__';
    if (!dest || dest === '__UNMAPPED__') {
      unmappedColumns.push(h);
    } else {
      mappedColumns[h] = dest;
    }
  });

  const canonicalSet = new Set(CANONICAL_METRIC_DEFINITIONS.map((d) => d.canonicalKey));
  const rowIssues: Array<{ rowNumber: number; field: string; message: string }> = [];
  const previewRows: Array<Record<string, string | number | null>> = [];
  const seenSignatures = new Set<string>();

  let recordsProcessed = 0;
  let recordsValid = 0;
  let recordsSkipped = 0;
  let recordsFailed = 0;
  let duplicateCount = 0;
  let latestCanonicalMetrics: Record<string, number> = {};
  let detectedReportingPeriod: string | null = params.reportingPeriod?.trim() || null;
  let detectedCurrency: string | null = params.currency?.trim()?.toUpperCase() || null;

  rows.forEach((row, rIdx) => {
    const rowNumber = rIdx + 2; // 1-indexed + header row
    recordsProcessed++;

    const hasAnyValue = row.some((cell) => cell !== null && cell !== undefined && String(cell).trim() !== '');
    if (!hasAnyValue) {
      recordsSkipped++;
      return;
    }

    const rawMetricCandidate: Record<string, unknown> = {};
    const previewRow: Record<string, string | number | null> = {};
    let rowHasError = false;

    headers.forEach((h, cIdx) => {
      const dest = mappedColumns[h];
      if (!dest) return;
      const cell = row[cIdx];
      const isEmpty = cell === null || cell === undefined || String(cell).trim() === '';

      if (canonicalSet.has(dest)) {
        if (!isEmpty) {
          rawMetricCandidate[dest] = cell;
        } else {
          previewRow[dest] = null;
        }
      } else if (dest === 'record_date' && !isEmpty) {
        const parsedDate = new Date(String(cell));
        if (Number.isNaN(parsedDate.getTime())) {
          rowHasError = true;
          rowIssues.push({ rowNumber, field: h, message: `Invalid date "${cell}".` });
        } else {
          previewRow[dest] = parsedDate.toISOString().slice(0, 10);
        }
      } else if (dest === 'currency' && !isEmpty) {
        const code = String(cell).trim().toUpperCase();
        if (!VALID_CURRENCIES.has(code)) {
          rowHasError = true;
          rowIssues.push({ rowNumber, field: h, message: `Unsupported currency code "${code}".` });
        } else {
          detectedCurrency = code;
          previewRow[dest] = code;
        }
      } else if (dest === 'reporting_period' && !isEmpty) {
        detectedReportingPeriod = String(cell).trim();
        previewRow[dest] = detectedReportingPeriod;
      } else {
        previewRow[dest] = isEmpty ? null : String(cell).trim();
      }
    });

    const norm = normalizeMetricRecord(rawMetricCandidate);
    if (norm.invalidFields.length > 0) {
      rowHasError = true;
      for (const inv of norm.invalidFields) {
        rowIssues.push({ rowNumber, field: inv.key, message: inv.reason });
      }
    }

    Object.assign(previewRow, norm.metrics);

    if (rowHasError) {
      recordsFailed++;
      return;
    }

    if (Object.keys(norm.metrics).length === 0) {
      recordsSkipped++;
      return;
    }

    const sig = JSON.stringify(previewRow);
    if (seenSignatures.has(sig)) {
      duplicateCount++;
      recordsSkipped++;
      return;
    }
    seenSignatures.add(sig);

    recordsValid++;
    latestCanonicalMetrics = mergeCanonicalMetrics(latestCanonicalMetrics, norm.metrics).metrics;
    if (previewRows.length < 15) {
      previewRows.push(previewRow);
    }
  });

  if (detectedCurrency && !VALID_CURRENCIES.has(detectedCurrency)) {
    rowIssues.push({ rowNumber: 0, field: 'currency', message: `Unsupported currency "${detectedCurrency}".` });
  }

  return {
    readyToConfirm: recordsValid > 0 && Object.keys(latestCanonicalMetrics).length > 0,
    recordsProcessed,
    recordsValid,
    recordsSkipped,
    recordsFailed,
    duplicateCount,
    mappedColumns,
    unmappedColumns,
    mappedMetrics: latestCanonicalMetrics,
    detectedReportingPeriod,
    detectedCurrency,
    rowIssues,
    previewRows,
  };
}

export interface GoogleSheetsSyncJobRecord {
  id: string;
  tenantId: string;
  providerKey: 'google_sheets';
  spreadsheetId: string;
  spreadsheetName: string;
  sheetTitle: string;
  range: string;
  status: 'SUCCESS' | 'FAILED' | 'PARTIAL';
  recordsProcessed: number;
  recordsImported: number;
  recordsSkipped: number;
  recordsFailed: number;
  unmappedColumns: string[];
  errorMessage: string | null;
  canRetry: boolean;
  retryPayload: {
    spreadsheetId: string;
    spreadsheetName: string;
    sheetTitle: string;
    range: string;
    columnMappings?: Record<string, string>;
    reportingPeriod?: string;
    currency?: string;
  } | null;
  startedAt: string;
  completedAt: string;
}

const memoryGoogleSyncJobs = new Map<string, GoogleSheetsSyncJobRecord[]>();

export function clearGoogleSheetsSyncJobsForTest(): void {
  memoryGoogleSyncJobs.clear();
}

export async function recordGoogleSheetsSyncJob(params: {
  tenantId: string;
  spreadsheetId: string;
  spreadsheetName?: string;
  sheetTitle?: string;
  range?: string;
  status: 'SUCCESS' | 'FAILED' | 'PARTIAL';
  recordsProcessed: number;
  recordsImported: number;
  recordsSkipped: number;
  recordsFailed: number;
  unmappedColumns?: string[];
  errorMessage?: string;
  retryPayload?: GoogleSheetsSyncJobRecord['retryPayload'];
}): Promise<GoogleSheetsSyncJobRecord> {
  const nowIso = new Date().toISOString();
  const job: GoogleSheetsSyncJobRecord = {
    id: crypto.randomUUID(),
    tenantId: params.tenantId,
    providerKey: 'google_sheets',
    spreadsheetId: params.spreadsheetId,
    spreadsheetName: params.spreadsheetName || params.spreadsheetId,
    sheetTitle: params.sheetTitle || 'Default',
    range: params.range || 'A1:Z100',
    status: params.status,
    recordsProcessed: params.recordsProcessed,
    recordsImported: params.recordsImported,
    recordsSkipped: params.recordsSkipped,
    recordsFailed: params.recordsFailed,
    unmappedColumns: params.unmappedColumns || [],
    errorMessage: params.errorMessage || null,
    canRetry: Boolean(params.retryPayload && params.spreadsheetId),
    retryPayload: params.retryPayload || null,
    startedAt: nowIso,
    completedAt: nowIso,
  };

  const existing = memoryGoogleSyncJobs.get(params.tenantId) || [];
  memoryGoogleSyncJobs.set(params.tenantId, [job, ...existing].slice(0, 50));

  const prev = memoryIntegrations.get(params.tenantId);
  memoryIntegrations.set(params.tenantId, {
    connectionStatus: prev?.connectionStatus || 'CONNECTED',
    accountReference: prev?.accountReference || params.spreadsheetName || params.spreadsheetId,
    lastSuccessfulSyncAt: params.status !== 'FAILED' ? nowIso : prev?.lastSuccessfulSyncAt || null,
    lastSyncAttemptAt: nowIso,
    importedRecordCount:
      params.status !== 'FAILED'
        ? (prev?.importedRecordCount || 0) + params.recordsImported
        : prev?.importedRecordCount || 0,
    lastError: params.status === 'FAILED' ? params.errorMessage || 'Sync failed' : null,
    encryptedTokens: prev?.encryptedTokens || null,
  });

  let persistedToSupabase = false;
  let persistenceError: string | undefined;

  if (isSupabaseConfigured()) {
    try {
      const updRes = await sbUpdate(
        'tenant_integrations',
        `?user_id=eq.${encodeURIComponent(params.tenantId)}&provider_key=eq.google_sheets`,
        {
          last_sync_attempt_at: nowIso,
          ...(params.status !== 'FAILED'
            ? {
                last_successful_sync_at: nowIso,
                imported_record_count: params.recordsImported,
                last_error: null,
              }
            : { last_error: (params.errorMessage || 'Sync failed').slice(0, 500) }),
          updated_at: nowIso,
        }
      );

      // Try extended columns first; fall back to base schema if migration 20261210000000 is pending
      let jobRes = await sbInsert('integration_sync_jobs', {
        id: job.id,
        user_id: params.tenantId,
        provider_key: 'google_sheets',
        status: params.status,
        records_imported: params.recordsImported,
        error_message: params.errorMessage || null,
        started_at: nowIso,
        completed_at: nowIso,
        spreadsheet_id: job.spreadsheetId,
        spreadsheet_name: job.spreadsheetName,
        sheet_title: job.sheetTitle,
        sheet_range: job.range,
        records_processed: job.recordsProcessed,
        records_skipped: job.recordsSkipped,
        records_failed: job.recordsFailed,
        unmapped_columns: job.unmappedColumns,
        retry_metadata: job.retryPayload,
      });

      if (!jobRes.ok) {
        jobRes = await sbInsert('integration_sync_jobs', {
          id: job.id,
          user_id: params.tenantId,
          provider_key: 'google_sheets',
          status: params.status,
          records_imported: params.recordsImported,
          error_message: params.errorMessage || `${job.spreadsheetName} (${job.sheetTitle})`,
          started_at: nowIso,
          completed_at: nowIso,
        });
      }
      const st = toPersistenceStatus(
        updRes.ok && jobRes.ok,
        !jobRes.ok ? jobRes.error || `Sync job insert failed (${jobRes.status})` : updRes.error || `Integration update failed (${updRes.status})`
      );
      persistedToSupabase = st.persistedToSupabase;
      persistenceError = st.persistenceError;
    } catch (err) {
      const st = toPersistenceStatus(false, err);
      persistedToSupabase = false;
      persistenceError = st.persistenceError;
    }
  } else {
    persistenceError = 'Supabase is not configured; stored in memory fallback.';
  }

  return { ...job, persistedToSupabase, persistenceError };
}

export async function listGoogleSheetsSyncHistory(
  tenantId: string
): Promise<GoogleSheetsSyncJobRecord[]> {
  const mem = memoryGoogleSyncJobs.get(tenantId) || [];
  if (isSupabaseConfigured()) {
    const res = await sbSelect<any[]>(
      'integration_sync_jobs',
      `?user_id=eq.${encodeURIComponent(tenantId)}&provider_key=eq.google_sheets&order=started_at.desc&limit=25`
    );
    if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
      return res.data.map((row) => ({
        id: String(row.id),
        tenantId: String(row.user_id),
        providerKey: 'google_sheets',
        spreadsheetId: row.spreadsheet_id || '',
        spreadsheetName: row.spreadsheet_name || 'Google Sheet',
        sheetTitle: row.sheet_title || 'Sheet',
        range: row.sheet_range || 'A1:Z100',
        status: (row.status || 'SUCCESS') as GoogleSheetsSyncJobRecord['status'],
        recordsProcessed: Number(row.records_processed ?? row.records_imported ?? 0),
        recordsImported: Number(row.records_imported ?? 0),
        recordsSkipped: Number(row.records_skipped ?? 0),
        recordsFailed: Number(row.records_failed ?? 0),
        unmappedColumns: Array.isArray(row.unmapped_columns) ? row.unmapped_columns : [],
        errorMessage: row.error_message || null,
        canRetry: Boolean(row.retry_metadata && row.spreadsheet_id),
        retryPayload: row.retry_metadata || null,
        startedAt: row.started_at,
        completedAt: row.completed_at || row.started_at,
      }));
    }
  }
  return mem;
}

export async function getGoogleSheetsSyncJobById(
  tenantId: string,
  jobId: string
): Promise<GoogleSheetsSyncJobRecord | null> {
  const jobs = await listGoogleSheetsSyncHistory(tenantId);
  return jobs.find((j) => j.id === jobId && j.tenantId === tenantId) || null;
}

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
}): Promise<PersistenceStatus> {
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

  if (!isSupabaseConfigured()) {
    return toPersistenceStatus(false, 'Supabase is not configured; stored in memory fallback.');
  }
  try {
    const updRes = await sbUpdate(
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
    );

    const jobRes = await sbInsert('integration_sync_jobs', {
      user_id: params.tenantId,
      provider_key: 'google_sheets',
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

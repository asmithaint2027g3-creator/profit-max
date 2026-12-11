import crypto from 'node:crypto';
import { isSupabaseConfigured, sbSelect, sbUpdate, sbUpsert } from '../supabase-admin.js';
import { mergeCanonicalMetrics, normalizeMetricRecord, resolveCanonicalMetricDefinition } from './canonicalMetrics.js';
import {
  extractSpreadsheetId,
  FetchLike,
  getValidGoogleSheetsAccessToken,
  markGoogleSheetsReconnectRequired,
  recordGoogleSheetsSyncJob,
} from './googleSheetsOAuth.js';
import { PersistenceStatus, toPersistenceStatus } from './persistenceStatus.js';
import { listStandardEntities, StandardEntityType, upsertStandardEntities, UpsertStandardEntityInput } from './standardBusinessModel.js';

export type GoogleSheetBusinessCategory =
  | 'CRM_DATA'
  | 'WEBSITE_TRAFFIC_DATA'
  | 'MARKETING_DATA'
  | 'SALES_DATA'
  | 'CUSTOMER_DATA'
  | 'OTHER_BUSINESS_DATA';

export type SyncScheduleKind = 'MANUAL' | 'HOURLY' | 'DAILY' | 'WEEKLY';

export interface GoogleSheetConnectionRecord {
  id: string;
  tenantId: string;
  providerKey: 'google_sheets';
  connectionName: string;
  spreadsheetId: string;
  spreadsheetName: string;
  sheetId: number | null;
  sheetTitle: string;
  sheetRange: string;
  businessCategory: GoogleSheetBusinessCategory;
  columnMappings: Record<string, string>;
  syncSchedule: SyncScheduleKind;
  sourcePrecedence: number;
  connectionStatus: 'CONNECTED' | 'DISCONNECTED' | 'RECONNECT_REQUIRED' | 'ERROR';
  lastSyncedAt: string | null;
  lastSyncStatus: string | null;
  lastError: string | null;
  importedRecordCount: number;
  validationStatus: 'PENDING' | 'VALID' | 'PARTIAL' | 'INVALID';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SheetDestinationField {
  key: string;
  label: string;
  group: 'Traffic' | 'CRM' | 'Marketing' | 'Sales' | 'Customer' | 'Metadata';
  kind: 'date' | 'number' | 'text' | 'currency';
}

export const MULTI_SHEET_DESTINATION_FIELDS: SheetDestinationField[] = [
  // Metadata
  { key: 'event_date', label: 'Event / Record Date', group: 'Metadata', kind: 'date' },
  { key: 'reporting_period', label: 'Reporting Period', group: 'Metadata', kind: 'text' },
  { key: 'currency', label: 'Currency Code', group: 'Metadata', kind: 'text' },
  { key: 'external_record_id', label: 'External Record ID', group: 'Metadata', kind: 'text' },
  // Traffic
  { key: 'visitors', label: 'Website Visitors', group: 'Traffic', kind: 'number' },
  { key: 'sessions', label: 'Website Sessions', group: 'Traffic', kind: 'number' },
  { key: 'page_views', label: 'Page Views', group: 'Traffic', kind: 'number' },
  { key: 'new_visitors', label: 'New Visitors', group: 'Traffic', kind: 'number' },
  { key: 'returning_visitors', label: 'Returning Visitors', group: 'Traffic', kind: 'number' },
  { key: 'organic_visitors', label: 'Organic Visitors', group: 'Traffic', kind: 'number' },
  { key: 'direct_visitors', label: 'Direct Visitors', group: 'Traffic', kind: 'number' },
  { key: 'referral_visitors', label: 'Referral Visitors', group: 'Traffic', kind: 'number' },
  { key: 'social_visitors', label: 'Social Visitors', group: 'Traffic', kind: 'number' },
  { key: 'paid_visitors', label: 'Paid Visitors', group: 'Traffic', kind: 'number' },
  { key: 'landing_page', label: 'Landing Page', group: 'Traffic', kind: 'text' },
  { key: 'conversions', label: 'Conversions', group: 'Traffic', kind: 'number' },
  // CRM
  { key: 'lead_name', label: 'Lead Name', group: 'CRM', kind: 'text' },
  { key: 'email', label: 'Email', group: 'CRM', kind: 'text' },
  { key: 'lead_created_date', label: 'Lead Created Date', group: 'CRM', kind: 'date' },
  { key: 'lead_status', label: 'Lead Status', group: 'CRM', kind: 'text' },
  { key: 'deal_value', label: 'Opportunity Value', group: 'CRM', kind: 'currency' },
  { key: 'closing_date', label: 'Closing Date', group: 'CRM', kind: 'date' },
  { key: 'opportunity_stage', label: 'Opportunity Stage', group: 'CRM', kind: 'text' },
  { key: 'account_name', label: 'Account / Company Name', group: 'CRM', kind: 'text' },
  { key: 'owner_name', label: 'Owner / Rep Name', group: 'CRM', kind: 'text' },
  { key: 'lead_source', label: 'Lead Source / Channel', group: 'CRM', kind: 'text' },
  { key: 'newLeads', label: 'Leads Generated', group: 'CRM', kind: 'number' },
  // Marketing
  { key: 'campaign_name', label: 'Campaign Name', group: 'Marketing', kind: 'text' },
  { key: 'channel', label: 'Marketing Channel', group: 'Marketing', kind: 'text' },
  { key: 'marketingSpend', label: 'Marketing Spend', group: 'Marketing', kind: 'currency' },
  { key: 'impressions', label: 'Impressions', group: 'Marketing', kind: 'number' },
  { key: 'clicks', label: 'Clicks', group: 'Marketing', kind: 'number' },
  { key: 'mqls', label: 'Marketing Qualified Leads (MQLs)', group: 'Marketing', kind: 'number' },
  { key: 'sqls', label: 'Sales Qualified Leads (SQLs)', group: 'Marketing', kind: 'number' },
  // Sales
  { key: 'totalRevenue', label: 'Total Revenue', group: 'Sales', kind: 'currency' },
  { key: 'opportunities', label: 'Qualified Opportunities', group: 'Sales', kind: 'number' },
  { key: 'winRate', label: 'Win Rate (%)', group: 'Sales', kind: 'number' },
  { key: 'acv', label: 'Average Deal Value (ACV)', group: 'Sales', kind: 'currency' },
  { key: 'cycleDays', label: 'Sales Cycle Length (Days)', group: 'Sales', kind: 'number' },
  { key: 'grossMargin', label: 'Gross Margin (%)', group: 'Sales', kind: 'number' },
  { key: 'salesSpend', label: 'Sales Spend', group: 'Sales', kind: 'currency' },
  // Customer
  { key: 'customer_name', label: 'Customer Name', group: 'Customer', kind: 'text' },
  { key: 'newCustomers', label: 'New Customers Acquired', group: 'Customer', kind: 'number' },
  { key: 'active_customers', label: 'Active Customers', group: 'Customer', kind: 'number' },
  { key: 'repeat_customers', label: 'Repeat Customers', group: 'Customer', kind: 'number' },
  { key: 'arpaMonthly', label: 'Monthly ARPA', group: 'Customer', kind: 'currency' },
  { key: 'monthlyChurn', label: 'Monthly Churn (%)', group: 'Customer', kind: 'number' },
  { key: 'renewal_rate', label: 'Renewal Rate (%)', group: 'Customer', kind: 'number' },
  { key: 'expansion_revenue', label: 'Expansion Revenue', group: 'Customer', kind: 'currency' },
  // Extended Traffic, Marketing & Targets
  { key: 'bounce_rate', label: 'Bounce Rate (%)', group: 'Traffic', kind: 'number' },
  { key: 'avg_session_duration', label: 'Avg Session Duration (sec)', group: 'Traffic', kind: 'number' },
  { key: 'device', label: 'Device Category', group: 'Traffic', kind: 'text' },
  { key: 'country', label: 'Country / Region', group: 'Traffic', kind: 'text' },
  { key: 'attributed_revenue', label: 'Attributed Revenue', group: 'Marketing', kind: 'currency' },
  { key: 'operating_expenses', label: 'Operating Expenses', group: 'Sales', kind: 'currency' },
  { key: 'target_revenue', label: 'Target Revenue', group: 'Sales', kind: 'currency' },
  { key: 'product_name', label: 'Product / Line Item', group: 'Sales', kind: 'text' },
];

const FIELD_BY_KEY = new Map(MULTI_SHEET_DESTINATION_FIELDS.map((f) => [f.key, f]));
const VALID_CURRENCIES = new Set(['USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'SGD', 'JPY']);

const HEADER_SYNONYMS: Record<string, string> = {
  date: 'event_date',
  event_date: 'event_date',
  record_date: 'event_date',
  sessions: 'sessions',
  website_sessions: 'sessions',
  page_views: 'page_views',
  pageviews: 'page_views',
  new_visitors: 'new_visitors',
  returning_visitors: 'returning_visitors',
  organic_traffic: 'organic_visitors',
  organic_visitors: 'organic_visitors',
  direct_traffic: 'direct_visitors',
  direct_visitors: 'direct_visitors',
  referral_traffic: 'referral_visitors',
  referral_visitors: 'referral_visitors',
  social_traffic: 'social_visitors',
  social_visitors: 'social_visitors',
  paid_traffic: 'paid_visitors',
  paid_visitors: 'paid_visitors',
  landing_page: 'landing_page',
  conversions: 'conversions',
  leads: 'newLeads',
  leads_generated: 'newLeads',
  lead_id: 'external_record_id',
  external_record_id: 'external_record_id',
  record_id: 'external_record_id',
  customer_id: 'external_record_id',
  deal_id: 'external_record_id',
  lead_name: 'lead_name',
  email: 'email',
  lead_email: 'email',
  created_date: 'lead_created_date',
  lead_created_date: 'lead_created_date',
  lead_status: 'lead_status',
  status: 'lead_status',
  deal_value: 'deal_value',
  opportunity_value: 'deal_value',
  closing_date: 'closing_date',
  close_date: 'closing_date',
  opportunity_stage: 'opportunity_stage',
  stage: 'opportunity_stage',
  account_name: 'account_name',
  company: 'account_name',
  company_name: 'account_name',
  owner_name: 'owner_name',
  salesperson: 'owner_name',
  sales_rep: 'owner_name',
  region: 'country',
  territory: 'country',
  lead_source: 'lead_source',
  campaign_name: 'campaign_name',
  campaign: 'campaign_name',
  channel: 'channel',
  impressions: 'impressions',
  clicks: 'clicks',
  customer_name: 'customer_name',
  active_customers: 'active_customers',
  renewal_rate: 'renewal_rate',
  expansion_revenue: 'expansion_revenue',
  repeat_customers: 'repeat_customers',
  bounce_rate: 'bounce_rate',
  avg_session_duration: 'avg_session_duration',
  device: 'device',
  country: 'country',
  attributed_revenue: 'attributed_revenue',
  operating_expenses: 'operating_expenses',
  target_revenue: 'target_revenue',
  product: 'product_name',
  product_name: 'product_name',
  reporting_period: 'reporting_period',
  period: 'reporting_period',
  currency: 'currency',
};

const memoryConnections = new Map<string, Map<string, GoogleSheetConnectionRecord>>();

export function clearMultiSheetConnectionsForTest(): void {
  memoryConnections.clear();
}

function getTenantConnMap(tenantId: string): Map<string, GoogleSheetConnectionRecord> {
  let map = memoryConnections.get(tenantId);
  if (!map) {
    map = new Map<string, GoogleSheetConnectionRecord>();
    memoryConnections.set(tenantId, map);
  }
  return map;
}

export function categoryToEntityType(category: GoogleSheetBusinessCategory): StandardEntityType {
  switch (category) {
    case 'CRM_DATA':
      return 'leads';
    case 'WEBSITE_TRAFFIC_DATA':
      return 'website_analytics';
    case 'MARKETING_DATA':
      return 'marketing_campaigns';
    case 'SALES_DATA':
      return 'revenue';
    case 'CUSTOMER_DATA':
      return 'customers';
    default:
      return 'finance';
  }
}

export function parseSheetDate(raw: unknown): string | null {
  if (raw === null || raw === undefined || String(raw).trim() === '') return null;
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 20000 && raw < 90000) {
    // Excel / Google Sheets serial date (days since 1899-12-30)
    const utcMs = Date.UTC(1899, 11, 30) + Math.round(raw) * 86400000;
    return new Date(utcMs).toISOString().slice(0, 10);
  }
  const str = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    const d = new Date(str);
    return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
  }
  const dmy = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const a = Number(dmy[1]);
    const b = Number(dmy[2]);
    const y = Number(dmy[3]);
    // Support MM/DD/YYYY (default) or DD/MM/YYYY when day > 12
    const month = a > 12 ? b : a;
    const day = a > 12 ? a : b;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
    return null;
  }
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10);
}

export function suggestMultiSheetMappings(
  headers: string[],
  rows: any[][],
  category?: GoogleSheetBusinessCategory
) {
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

    if (HEADER_SYNONYMS[cleaned]) {
      let dest = HEADER_SYNONYMS[cleaned];
      if (category === 'CRM_DATA' && cleaned === 'date') dest = 'lead_created_date';
      return { sourceColumn: header, destinationKey: dest, confidence: 'HIGH' as const, sampleValues };
    }

    const canonicalDef = resolveCanonicalMetricDefinition(header);
    if (canonicalDef) {
      return {
        sourceColumn: header,
        destinationKey: canonicalDef.canonicalKey,
        confidence: 'HIGH' as const,
        sampleValues,
      };
    }

    if (FIELD_BY_KEY.has(cleaned)) {
      return { sourceColumn: header, destinationKey: cleaned, confidence: 'HIGH' as const, sampleValues };
    }

    return { sourceColumn: header, destinationKey: '__UNMAPPED__', confidence: 'NONE' as const, sampleValues };
  });
}

export interface MultiSheetValidationResult {
  readyToConfirm: boolean;
  category: GoogleSheetBusinessCategory;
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
  normalizedEntities: Array<{
    providerRecordId: string;
    rowHash: string;
    eventDate: string | null;
    reportingPeriod: string | null;
    currency: string | null;
    payload: Record<string, unknown>;
  }>;
  previewRows: Array<Record<string, string | number | null>>;
}

export function validateMultiSheetImport(params: {
  category: GoogleSheetBusinessCategory;
  spreadsheetId: string;
  sheetTitle: string;
  headers: string[];
  rows: any[][];
  columnMappings?: Record<string, string>;
  reportingPeriod?: string;
  currency?: string;
}): MultiSheetValidationResult {
  const { category, spreadsheetId, sheetTitle, headers, rows, columnMappings } = params;
  const suggestions = suggestMultiSheetMappings(headers, rows, category);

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

  const rowIssues: Array<{ rowNumber: number; field: string; message: string }> = [];
  const previewRows: Array<Record<string, string | number | null>> = [];
  const normalizedEntities: MultiSheetValidationResult['normalizedEntities'] = [];
  const seenIds = new Set<string>();

  let recordsProcessed = 0;
  let recordsValid = 0;
  let recordsSkipped = 0;
  let recordsFailed = 0;
  let duplicateCount = 0;
  const aggregatedCanonical: Record<string, number> = {};
  const canonicalKeysSet = new Set(['totalRevenue', 'grossMargin', 'marketingSpend', 'salesSpend', 'salesMarketingSpend', 'opportunities', 'winRate', 'acv', 'cycleDays', 'newCustomers', 'arpaMonthly', 'monthlyChurn', 'pipelineValue', 'newLeads', 'mqls', 'sqls', 'visitors', 'cac', 'clv']);

  let detectedReportingPeriod: string | null = params.reportingPeriod?.trim() || null;
  let detectedCurrency: string | null = params.currency?.trim()?.toUpperCase() || null;

  rows.forEach((row, rIdx) => {
    const rowNumber = rIdx + 2;
    recordsProcessed++;
    const hasAny = row.some((c) => c !== null && c !== undefined && String(c).trim() !== '');
    if (!hasAny) {
      recordsSkipped++;
      return;
    }

    const rowPayload: Record<string, string | number | null> = {};
    const canonicalRaw: Record<string, unknown> = {};
    let rowHasError = false;
    let rowDate: string | null = null;
    let rowPeriod: string | null = detectedReportingPeriod;
    let rowCurrency: string | null = detectedCurrency;

    headers.forEach((h, cIdx) => {
      const dest = mappedColumns[h];
      if (!dest) return;
      const cell = row[cIdx];
      const isEmpty = cell === null || cell === undefined || String(cell).trim() === '';
      if (isEmpty) {
        rowPayload[dest] = null;
        return;
      }

      const fieldDef = FIELD_BY_KEY.get(dest);
      if (fieldDef?.kind === 'date') {
        const iso = parseSheetDate(cell);
        if (!iso) {
          rowHasError = true;
          rowIssues.push({ rowNumber, field: h, message: `Invalid date "${cell}".` });
        } else {
          rowPayload[dest] = iso;
          if (!rowDate || dest === 'event_date' || dest === 'lead_created_date') {
            rowDate = iso;
          }
        }
      } else if (dest === 'currency') {
        const code = String(cell).trim().toUpperCase();
        if (!VALID_CURRENCIES.has(code)) {
          rowHasError = true;
          rowIssues.push({ rowNumber, field: h, message: `Unsupported currency "${code}".` });
        } else {
          rowCurrency = code;
          detectedCurrency = code;
          rowPayload[dest] = code;
        }
      } else if (dest === 'reporting_period') {
        rowPeriod = String(cell).trim();
        detectedReportingPeriod = rowPeriod;
        rowPayload[dest] = rowPeriod;
      } else if (fieldDef?.kind === 'number' || fieldDef?.kind === 'currency') {
        const cleanedNum =
          typeof cell === 'number' ? cell : Number(String(cell).replace(/[$€£₹,\s%]/g, ''));
        if (!Number.isFinite(cleanedNum) || cleanedNum < 0) {
          rowHasError = true;
          rowIssues.push({ rowNumber, field: h, message: `Invalid numeric value "${cell}".` });
        } else {
          rowPayload[dest] = cleanedNum;
          if (canonicalKeysSet.has(dest)) {
            canonicalRaw[dest] = cleanedNum;
          }
        }
      } else {
        rowPayload[dest] = String(cell).trim();
      }
    });

    const norm = normalizeMetricRecord(canonicalRaw);
    if (norm.invalidFields.length > 0) {
      rowHasError = true;
      for (const inv of norm.invalidFields) {
        rowIssues.push({ rowNumber, field: inv.key, message: inv.reason });
      }
    }

    // Category-level required check
    const populatedCount = Object.values(rowPayload).filter((v) => v !== null && v !== '').length;
    if (!rowHasError && populatedCount === 0) {
      rowHasError = true;
      rowIssues.push({ rowNumber, field: 'row', message: 'No mapped fields contained valid data.' });
    }
    if (!rowHasError && category === 'CRM_DATA') {
      const hasIdentity = Boolean(
        rowPayload.external_record_id || rowPayload.lead_name || rowPayload.email || rowPayload.account_name
      );
      if (!hasIdentity) {
        rowHasError = true;
        rowIssues.push({
          rowNumber,
          field: 'CRM',
          message: 'CRM row requires Lead ID, Lead Name, Email, or Account Name.',
        });
      }
    }

    if (rowHasError) {
      recordsFailed++;
      return;
    }

    // Deterministic external record ID (never row index)
    const extId = rowPayload.external_record_id ? String(rowPayload.external_record_id).trim() : '';
    const naturalKeyObj = {
      rowDate,
      rowPeriod,
      lead_name: rowPayload.lead_name ?? null,
      email: rowPayload.email ?? null,
      campaign_name: rowPayload.campaign_name ?? null,
      channel: rowPayload.channel ?? null,
      customer_name: rowPayload.customer_name ?? null,
      landing_page: rowPayload.landing_page ?? null,
      account_name: rowPayload.account_name ?? null,
    };
    const hasNaturalKey = Object.values(naturalKeyObj).some((v) => v !== null && v !== '');
    const identityBasis = extId
      ? extId
      : crypto
          .createHash('sha256')
          .update(JSON.stringify(hasNaturalKey ? naturalKeyObj : rowPayload))
          .digest('hex')
          .slice(0, 24);
    const providerRecordId = `${spreadsheetId}:${sheetTitle}:${identityBasis}`;

    if (seenIds.has(providerRecordId)) {
      duplicateCount++;
      recordsSkipped++;
      return;
    }
    seenIds.add(providerRecordId);

    const rowHash = crypto.createHash('sha256').update(JSON.stringify(rowPayload)).digest('hex').slice(0, 32);
    const effectivePeriod = rowPeriod || (rowDate ? rowDate.slice(0, 7) : null);

    Object.assign(aggregatedCanonical, norm.metrics);
    recordsValid++;
    previewRows.push(rowPayload);
    normalizedEntities.push({
      providerRecordId,
      rowHash,
      eventDate: rowDate,
      reportingPeriod: effectivePeriod,
      currency: rowCurrency,
      payload: {
        ...rowPayload,
        event_date: rowDate,
        business_category: category,
        spreadsheet_id: spreadsheetId,
        sheet_title: sheetTitle,
        data_classification: 'ACTUAL',
        row_hash: rowHash,
        is_deleted: false,
      },
    });
  });

  return {
    readyToConfirm: recordsValid > 0,
    category,
    recordsProcessed,
    recordsValid,
    recordsSkipped,
    recordsFailed,
    duplicateCount,
    mappedColumns,
    unmappedColumns,
    mappedMetrics: aggregatedCanonical,
    detectedReportingPeriod,
    detectedCurrency,
    rowIssues,
    normalizedEntities,
    previewRows,
  };
}

async function fetchGoogleWithBackoff(
  tenantId: string,
  url: string,
  fetchImpl: FetchLike = fetch,
  maxRetries = 3
): Promise<
  | { ok: true; data: any }
  | { ok: false; status: number; code: string; error: string }
> {
  const tokenRes = await getValidGoogleSheetsAccessToken(tenantId, fetchImpl);
  if (!tokenRes.ok) return tokenRes;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const res = await fetchImpl(url, {
      headers: { Authorization: `Bearer ${tokenRes.accessToken}` },
    });
    if (res.status === 401) {
      await markGoogleSheetsReconnectRequired(tenantId, 'Google access token expired or was revoked.');
      return {
        ok: false,
        status: 401,
        code: 'RECONNECT_REQUIRED',
        error: 'Google authorization expired or was revoked. Please reconnect Google Sheets.',
      };
    }
    if ((res.status === 429 || res.status >= 500) && attempt < maxRetries) {
      const retryAfterSec = Number(res.headers?.get?.('retry-after') || 0);
      const baseMs = process.env.NODE_ENV === 'test' ? 5 : 150;
      const delayMs = retryAfterSec > 0 ? Math.min(retryAfterSec * 1000, 2000) : baseMs * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, delayMs));
      continue;
    }
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        code: 'GOOGLE_API_ERROR',
        error: json?.error?.message || `Google API request failed (HTTP ${res.status}).`,
      };
    }
    return { ok: true, data: json };
  }

  return { ok: false, status: 503, code: 'RATE_LIMITED', error: 'Google API rate limit exceeded after retries.' };
}

export async function fetchAllGoogleSheetRows(params: {
  tenantId: string;
  spreadsheetId: string;
  sheetTitle?: string;
  pageSize?: number;
  maxTotalRows?: number;
  startRowOffset?: number;
  knownRowsAvailable?: number | null;
  fetchImpl?: FetchLike;
}) {
  const id = extractSpreadsheetId(params.spreadsheetId);
  if (!id || !/^[a-zA-Z0-9-_]+$/.test(id)) {
    return { ok: false as const, status: 400, code: 'INVALID_SPREADSHEET_ID', error: 'Invalid spreadsheetId.' };
  }
  const pageSize = Math.min(Math.max(params.pageSize || 500, 50), 500);
  const maxTotalRows = Math.min(Math.max(params.maxTotalRows || 2000, pageSize), 10000);
  const tabPrefix = params.sheetTitle?.trim()
    ? `'${params.sheetTitle.trim().replace(/'/g, "''")}'!`
    : '';

  let headers: string[] = [];
  const allRows: any[][] = [];
  let startRow = Math.max(1, params.startRowOffset || 1);
  let truncated = false;

  if (startRow > 1) {
    const hdrUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(id)}/values/${encodeURIComponent(`${tabPrefix}A1:Z1`)}?majorDimension=ROWS&valueRenderOption=UNFORMATTED_VALUE`;
    const hdrRes = await fetchGoogleWithBackoff(params.tenantId, hdrUrl, params.fetchImpl);
    if (!hdrRes.ok) return hdrRes;
    const hdrVals: any[][] = Array.isArray(hdrRes.data.values) ? hdrRes.data.values : [];
    headers = (hdrVals[0] || []).map((h) => String(h ?? '').trim());
  }

  while (true) {
    const endRow = startRow + pageSize - 1;
    const range = `${tabPrefix}A${startRow}:Z${endRow}`;
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(id)}/values/${encodeURIComponent(range)}?majorDimension=ROWS&valueRenderOption=UNFORMATTED_VALUE`;
    const res = await fetchGoogleWithBackoff(params.tenantId, url, params.fetchImpl);
    if (!res.ok) return res;

    const values: any[][] = Array.isArray(res.data.values) ? res.data.values : [];
    if (values.length === 0) break;

    if (startRow === 1) {
      headers = (values[0] || []).map((h) => String(h ?? '').trim());
      const batch = values.slice(1).map((r) => headers.map((_, idx) => (r[idx] !== undefined && r[idx] !== null ? r[idx] : '')));
      allRows.push(...batch);
    } else {
      const batch = values.map((r) => headers.map((_, idx) => (r[idx] !== undefined && r[idx] !== null ? r[idx] : '')));
      allRows.push(...batch);
    }

    if (allRows.length >= maxTotalRows) {
      if (allRows.length > maxTotalRows || values.length >= pageSize) {
        truncated = true;
      }
      if (allRows.length > maxTotalRows) {
        allRows.length = maxTotalRows;
      }
      break;
    }

    if (values.length < pageSize) break;
    startRow = endRow + 1;
  }

  return {
    ok: true as const,
    spreadsheetId: id,
    headers,
    rows: allRows,
    truncated,
    rowsFetched: allRows.length,
    rowsAvailable: params.knownRowsAvailable ?? null,
    maxRowsReached: truncated ? maxTotalRows : null,
  };
}

export async function listGoogleSheetConnections(tenantId: string): Promise<{
  connections: GoogleSheetConnectionRecord[];
} & PersistenceStatus> {
  if (isSupabaseConfigured()) {
    const res = await sbSelect<any[]>(
      'google_sheet_connections',
      `?user_id=eq.${encodeURIComponent(tenantId)}&is_active=eq.true&order=source_precedence.asc,updated_at.desc`
    );
    if (res.ok && Array.isArray(res.data)) {
      const mapped = res.data.map((r) => ({
        id: String(r.id),
        tenantId: String(r.user_id),
        providerKey: 'google_sheets' as const,
        connectionName: String(r.connection_name),
        spreadsheetId: String(r.spreadsheet_id),
        spreadsheetName: String(r.spreadsheet_name),
        sheetId: typeof r.sheet_id === 'number' ? r.sheet_id : null,
        sheetTitle: String(r.sheet_title),
        sheetRange: String(r.sheet_range || 'A1:Z500'),
        businessCategory: r.business_category as GoogleSheetBusinessCategory,
        columnMappings: r.column_mappings || {},
        syncSchedule: (r.sync_schedule || 'MANUAL') as SyncScheduleKind,
        sourcePrecedence: Number(r.source_precedence ?? 100),
        connectionStatus: r.connection_status || 'CONNECTED',
        lastSyncedAt: r.last_synced_at || null,
        lastSyncStatus: r.last_sync_status || null,
        lastError: r.last_error || null,
        importedRecordCount: Number(r.imported_record_count ?? 0),
        validationStatus: r.validation_status || 'PENDING',
        isActive: Boolean(r.is_active),
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      }));
      return { connections: mapped, ...toPersistenceStatus(true) };
    }
  }

  const mem = Array.from(getTenantConnMap(tenantId).values())
    .filter((c) => c.isActive)
    .sort((a, b) => a.sourcePrecedence - b.sourcePrecedence || b.updatedAt.localeCompare(a.updatedAt));
  return { connections: mem, ...toPersistenceStatus(false, isSupabaseConfigured() ? 'Supabase query fallback' : 'Memory store') };
}

export async function saveGoogleSheetConnection(
  tenantId: string,
  input: {
    id?: string;
    connectionName: string;
    spreadsheetId: string;
    spreadsheetName: string;
    sheetId?: number | null;
    sheetTitle: string;
    sheetRange?: string;
    businessCategory: GoogleSheetBusinessCategory;
    columnMappings: Record<string, string>;
    syncSchedule?: SyncScheduleKind;
    sourcePrecedence?: number;
  }
): Promise<{ connection: GoogleSheetConnectionRecord } & PersistenceStatus> {
  const nowIso = new Date().toISOString();
  const cleanId = extractSpreadsheetId(input.spreadsheetId);
  const existingList = Array.from(getTenantConnMap(tenantId).values());
  const existing = existingList.find(
    (c) => (input.id && c.id === input.id) || (c.spreadsheetId === cleanId && c.sheetTitle === input.sheetTitle)
  );

  const record: GoogleSheetConnectionRecord = {
    id: existing?.id || input.id || crypto.randomUUID(),
    tenantId,
    providerKey: 'google_sheets',
    connectionName: input.connectionName.trim().slice(0, 160),
    spreadsheetId: cleanId,
    spreadsheetName: input.spreadsheetName.trim().slice(0, 255) || cleanId,
    sheetId: input.sheetId ?? existing?.sheetId ?? null,
    sheetTitle: input.sheetTitle.trim().slice(0, 255) || 'Sheet1',
    sheetRange: input.sheetRange?.trim() || 'A1:Z500',
    businessCategory: input.businessCategory,
    columnMappings: input.columnMappings || {},
    syncSchedule: input.syncSchedule || existing?.syncSchedule || 'MANUAL',
    sourcePrecedence: Number.isFinite(Number(input.sourcePrecedence))
      ? Number(input.sourcePrecedence)
      : existing?.sourcePrecedence ?? 100,
    connectionStatus: 'CONNECTED',
    lastSyncedAt: existing?.lastSyncedAt || null,
    lastSyncStatus: existing?.lastSyncStatus || null,
    lastError: null,
    importedRecordCount: existing?.importedRecordCount ?? 0,
    validationStatus: existing?.validationStatus || 'PENDING',
    isActive: true,
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso,
  };

  getTenantConnMap(tenantId).set(record.id, record);

  if (isSupabaseConfigured()) {
    const dbRes = await sbUpsert(
      'google_sheet_connections',
      {
        id: record.id,
        user_id: tenantId,
        provider_key: 'google_sheets',
        connection_name: record.connectionName,
        spreadsheet_id: record.spreadsheetId,
        spreadsheet_name: record.spreadsheetName,
        sheet_id: record.sheetId,
        sheet_title: record.sheetTitle,
        sheet_range: record.sheetRange,
        business_category: record.businessCategory,
        column_mappings: record.columnMappings,
        sync_schedule: record.syncSchedule,
        source_precedence: record.sourcePrecedence,
        connection_status: record.connectionStatus,
        last_synced_at: record.lastSyncedAt,
        last_sync_status: record.lastSyncStatus,
        last_error: record.lastError,
        imported_record_count: record.importedRecordCount,
        validation_status: record.validationStatus,
        is_active: true,
        updated_at: nowIso,
      },
      'user_id,spreadsheet_id,sheet_title'
    );
    return {
      connection: record,
      ...toPersistenceStatus(dbRes.ok, dbRes.ok ? undefined : dbRes.error || 'Failed to persist connection'),
    };
  }

  return { connection: record, ...toPersistenceStatus(false, 'Supabase not configured') };
}

export async function deleteGoogleSheetConnection(
  tenantId: string,
  connectionId: string
): Promise<{ deleted: boolean } & PersistenceStatus> {
  const map = getTenantConnMap(tenantId);
  map.delete(connectionId);

  if (isSupabaseConfigured()) {
    const res = await sbUpdate(
      'google_sheet_connections',
      `?id=eq.${encodeURIComponent(connectionId)}&user_id=eq.${encodeURIComponent(tenantId)}`,
      {
        is_active: false,
        connection_status: 'DISCONNECTED',
        updated_at: new Date().toISOString(),
      }
    );
    return {
      deleted: res.ok,
      ...toPersistenceStatus(res.ok, res.ok ? undefined : res.error || 'Failed to disconnect connection'),
    };
  }
  return { deleted: true, ...toPersistenceStatus(false, 'Supabase not configured') };
}

export async function syncGoogleSheetConnection(params: {
  tenantId: string;
  connection: GoogleSheetConnectionRecord;
  reportingPeriod?: string;
  currency?: string;
  fetchImpl?: FetchLike;
}) {
  const { tenantId, connection, fetchImpl } = params;
  const fetched = await fetchAllGoogleSheetRows({
    tenantId,
    spreadsheetId: connection.spreadsheetId,
    sheetTitle: connection.sheetTitle,
    fetchImpl,
  });

  const nowIso = new Date().toISOString();
  if (!fetched.ok) {
    connection.lastSyncStatus = 'FAILED';
    connection.lastError = fetched.error;
    connection.connectionStatus = fetched.code === 'RECONNECT_REQUIRED' ? 'RECONNECT_REQUIRED' : 'ERROR';
    connection.updatedAt = nowIso;
    getTenantConnMap(tenantId).set(connection.id, connection);
    await recordGoogleSheetsSyncJob({
      tenantId,
      spreadsheetId: connection.spreadsheetId,
      spreadsheetName: connection.spreadsheetName,
      sheetTitle: connection.sheetTitle,
      range: connection.sheetRange,
      status: 'FAILED',
      recordsProcessed: 0,
      recordsImported: 0,
      recordsSkipped: 0,
      recordsFailed: 0,
      errorMessage: fetched.error,
    });
    return { ok: false as const, status: fetched.status, code: fetched.code, error: fetched.error };
  }

  const validation = validateMultiSheetImport({
    category: connection.businessCategory,
    spreadsheetId: connection.spreadsheetId,
    sheetTitle: connection.sheetTitle,
    headers: fetched.headers,
    rows: fetched.rows,
    columnMappings: connection.columnMappings,
    reportingPeriod: params.reportingPeriod,
    currency: params.currency,
  });

  if (!validation.readyToConfirm) {
    const errMsg = validation.rowIssues[0]?.message || 'No valid rows matched configured mappings.';
    connection.lastSyncStatus = 'FAILED';
    connection.validationStatus = 'INVALID';
    connection.lastError = errMsg;
    connection.updatedAt = nowIso;
    getTenantConnMap(tenantId).set(connection.id, connection);
    await recordGoogleSheetsSyncJob({
      tenantId,
      spreadsheetId: connection.spreadsheetId,
      spreadsheetName: connection.spreadsheetName,
      sheetTitle: connection.sheetTitle,
      range: connection.sheetRange,
      status: 'FAILED',
      recordsProcessed: validation.recordsProcessed,
      recordsImported: 0,
      recordsSkipped: validation.recordsSkipped,
      recordsFailed: validation.recordsFailed,
      unmappedColumns: validation.unmappedColumns,
      errorMessage: errMsg,
    });
    return { ok: false as const, status: 422, code: 'VALIDATION_FAILED', error: errMsg, validation };
  }

  // Incremental diff against previously synced entities for this connection
  const entityType = categoryToEntityType(connection.businessCategory);
  const existingEntities = (await listStandardEntities(tenantId, entityType, { includeDeleted: true })).filter(
    (e) => e.provider === 'google_sheets' && e.payload?.connection_id === connection.id
  );
  const existingById = new Map(existingEntities.map((e) => [e.providerRecordId, e]));
  const incomingIds = new Set(validation.normalizedEntities.map((n) => n.providerRecordId));

  let insertedCount = 0;
  let updatedCount = 0;
  let unchangedCount = 0;
  let deletedCount = 0;

  const toUpsert: UpsertStandardEntityInput[] = [];
  for (const item of validation.normalizedEntities) {
    const prev = existingById.get(item.providerRecordId);
    if (!prev) {
      insertedCount++;
    } else if (prev.payload?.row_hash !== item.rowHash || prev.payload?.is_deleted === true) {
      updatedCount++;
    } else {
      unchangedCount++;
      continue;
    }
    toUpsert.push({
      entityType,
      provider: 'google_sheets',
      providerRecordId: item.providerRecordId,
      sourceTimestamp: item.eventDate ? `${item.eventDate}T00:00:00.000Z` : nowIso,
      currency: item.currency,
      reportingPeriod: item.reportingPeriod,
      payload: {
        ...item.payload,
        connection_id: connection.id,
        connection_name: connection.connectionName,
        source_precedence: connection.sourcePrecedence,
      },
    });
  }

  // Documented deleted-row policy: mark absent rows as soft-deleted only when sync was NOT truncated
  if (!fetched.truncated) {
    for (const prev of existingEntities) {
      if (!incomingIds.has(prev.providerRecordId) && prev.payload?.is_deleted !== true) {
        deletedCount++;
        toUpsert.push({
          entityType,
          provider: 'google_sheets',
          providerRecordId: prev.providerRecordId,
          sourceTimestamp: prev.sourceTimestamp,
          currency: prev.currency,
          reportingPeriod: prev.reportingPeriod,
          payload: {
            ...prev.payload,
            is_deleted: true,
            deleted_at: nowIso,
          },
        });
      }
    }
  }

  if (toUpsert.length > 0) {
    await upsertStandardEntities(tenantId, toUpsert);
  }

  const truncationWarning = fetched.truncated
    ? `Sync truncated at ${fetched.rowsFetched} rows (safety limit ${fetched.maxRowsReached}). Remaining rows beyond this limit were not imported.`
    : null;

  connection.connectionStatus = 'CONNECTED';
  connection.lastSyncedAt = nowIso;
  connection.lastSyncStatus = fetched.truncated || validation.recordsFailed > 0 ? 'PARTIAL' : 'SUCCESS';
  connection.lastError = truncationWarning;
  connection.importedRecordCount = validation.recordsValid;
  connection.validationStatus = validation.recordsFailed > 0 ? 'PARTIAL' : 'VALID';
  connection.updatedAt = nowIso;
  getTenantConnMap(tenantId).set(connection.id, connection);

  if (isSupabaseConfigured()) {
    await sbUpsert(
      'google_sheet_connections',
      {
        id: connection.id,
        user_id: tenantId,
        provider_key: 'google_sheets',
        connection_name: connection.connectionName,
        spreadsheet_id: connection.spreadsheetId,
        spreadsheet_name: connection.spreadsheetName,
        sheet_id: connection.sheetId,
        sheet_title: connection.sheetTitle,
        sheet_range: connection.sheetRange,
        business_category: connection.businessCategory,
        column_mappings: connection.columnMappings,
        sync_schedule: connection.syncSchedule,
        source_precedence: connection.sourcePrecedence,
        connection_status: connection.connectionStatus,
        last_synced_at: connection.lastSyncedAt,
        last_sync_status: connection.lastSyncStatus,
        last_error: truncationWarning,
        imported_record_count: connection.importedRecordCount,
        validation_status: connection.validationStatus,
        is_active: true,
        updated_at: nowIso,
      },
      'user_id,spreadsheet_id,sheet_title'
    ).catch(() => {});
  }

  const syncJob = await recordGoogleSheetsSyncJob({
    tenantId,
    spreadsheetId: connection.spreadsheetId,
    spreadsheetName: connection.spreadsheetName,
    sheetTitle: connection.sheetTitle,
    range: connection.sheetRange,
    status: fetched.truncated || validation.recordsFailed > 0 ? 'PARTIAL' : 'SUCCESS',
    recordsProcessed: validation.recordsProcessed,
    recordsImported: insertedCount + updatedCount,
    recordsSkipped: validation.recordsSkipped + unchangedCount,
    recordsFailed: validation.recordsFailed,
    unmappedColumns: validation.unmappedColumns,
    errorMessage: truncationWarning || undefined,
  });

  // Merge canonical metrics respecting source precedence (only update if this connection has highest precedence or no higher-precedence sheet already set it)
  const merged = mergeCanonicalMetrics({}, validation.mappedMetrics).metrics;

  return {
    ok: true as const,
    connection,
    validation,
    incremental: { insertedCount, updatedCount, unchangedCount, deletedCount },
    mergedMetrics: merged,
    truncated: fetched.truncated,
    rowsFetched: fetched.rowsFetched,
    rowsAvailable: fetched.rowsAvailable,
    maxRowsReached: fetched.maxRowsReached,
    truncationWarning,
    syncJob,
  };
}

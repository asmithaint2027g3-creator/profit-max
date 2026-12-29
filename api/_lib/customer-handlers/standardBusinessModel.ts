import crypto from 'node:crypto';
import { isSupabaseConfigured, sbSelect, sbUpsert } from '../supabase-admin.js';
import { toPersistenceStatus } from './persistenceStatus.js';
import type { StandardizedCrmRecord } from './zohoCrmOAuth.js';

export const STANDARD_ENTITY_TYPES = [
  'companies',
  'customers',
  'leads',
  'contacts',
  'accounts',
  'opportunities',
  'revenue',
  'marketing_campaigns',
  'activities',
  'finance',
  'website_analytics',
  'retention_renewals',
] as const;

export type StandardEntityType = (typeof STANDARD_ENTITY_TYPES)[number];

export type DataProviderSource =
  | 'manual'
  | 'document_upload'
  | 'google_sheets'
  | 'google_analytics_4'
  | 'microsoft_clarity'
  | 'zoho_crm'
  | 'salesforce'
  | 'pipedrive'
  | 'hubspot'
  | 'meta_ads';

export interface BaseStandardEntity {
  id: string;
  tenantId: string;
  entityType: StandardEntityType;
  provider: DataProviderSource;
  providerRecordId: string;
  sourceTimestamp: string;
  currency: string | null;
  reportingPeriod: string | null;
  payload: Record<string, unknown>;
  updatedAt: string;
}

export interface UpsertStandardEntityInput {
  entityType: StandardEntityType;
  provider: DataProviderSource;
  providerRecordId: string;
  sourceTimestamp?: string;
  currency?: string | null;
  reportingPeriod?: string | null;
  payload: Record<string, unknown>;
}

const memoryEntityStore = new Map<string, Map<string, BaseStandardEntity>>();

export function clearStandardModelMemoryForTest(): void {
  memoryEntityStore.clear();
}

function getTenantMap(tenantId: string): Map<string, BaseStandardEntity> {
  let map = memoryEntityStore.get(tenantId);
  if (!map) {
    map = new Map<string, BaseStandardEntity>();
    memoryEntityStore.set(tenantId, map);
  }
  return map;
}

function entityKey(entityType: StandardEntityType, provider: DataProviderSource, providerRecordId: string): string {
  return `${entityType}::${provider}::${providerRecordId}`;
}

function sanitizePayloadNumbers(raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw || {})) {
    // Preserve null/undefined cleanly; never silently convert missing values to 0
    if (v === undefined || v === '') {
      out[k] = null;
    } else {
      out[k] = v;
    }
  }
  return out;
}

export async function upsertStandardEntities(
  tenantId: string,
  inputs: UpsertStandardEntityInput[]
): Promise<{
  upsertedCount: number;
  duplicateInBatchCount: number;
  invalidCount: number;
  entities: BaseStandardEntity[];
}> {
  const tenantMap = getTenantMap(tenantId);
  const seenInBatch = new Set<string>();
  const entities: BaseStandardEntity[] = [];
  let duplicateInBatchCount = 0;
  let invalidCount = 0;
  const nowIso = new Date().toISOString();

  for (const item of inputs) {
    if (
      !STANDARD_ENTITY_TYPES.includes(item.entityType) ||
      !item.provider ||
      !item.providerRecordId ||
      !String(item.providerRecordId).trim()
    ) {
      invalidCount++;
      continue;
    }

    const recordId = String(item.providerRecordId).trim();
    const key = entityKey(item.entityType, item.provider, recordId);
    if (seenInBatch.has(key)) {
      duplicateInBatchCount++;
      continue;
    }
    seenInBatch.add(key);

    const existing = tenantMap.get(key);
    const entity: BaseStandardEntity = {
      id: existing?.id || crypto.randomUUID(),
      tenantId,
      entityType: item.entityType,
      provider: item.provider,
      providerRecordId: recordId,
      sourceTimestamp: item.sourceTimestamp || nowIso,
      currency: item.currency ? String(item.currency).trim().toUpperCase() : null,
      reportingPeriod: item.reportingPeriod ? String(item.reportingPeriod).trim() : null,
      payload: sanitizePayloadNumbers(item.payload),
      updatedAt: nowIso,
    };

    tenantMap.set(key, entity);
    entities.push(entity);
  }

  let persistedToSupabase = false;
  let persistenceError: string | undefined;
  let storageMode: 'SUPABASE' | 'MEMORY_FALLBACK' = 'MEMORY_FALLBACK';

  if (entities.length === 0) {
    persistedToSupabase = isSupabaseConfigured();
    storageMode = persistedToSupabase ? 'SUPABASE' : 'MEMORY_FALLBACK';
  } else if (isSupabaseConfigured()) {
    const dbRows = entities.map((e) => ({
      id: e.id,
      user_id: e.tenantId,
      entity_type: e.entityType,
      provider_key: e.provider,
      provider_record_id: e.providerRecordId,
      source_timestamp: e.sourceTimestamp,
      currency: e.currency,
      reporting_period: e.reportingPeriod,
      payload: e.payload,
      updated_at: e.updatedAt,
    }));
    try {
      const dbRes = await sbUpsert(
        'standard_business_entities',
        dbRows,
        'user_id,entity_type,provider_key,provider_record_id'
      );
      const st = toPersistenceStatus(
        dbRes.ok,
        dbRes.error || `Database upsert failed (${dbRes.status})`
      );
      persistedToSupabase = st.persistedToSupabase;
      persistenceError = st.persistenceError;
      storageMode = st.storageMode;
    } catch (err) {
      const st = toPersistenceStatus(false, err, 'Database upsert threw an error.');
      persistedToSupabase = false;
      persistenceError = st.persistenceError;
      storageMode = 'MEMORY_FALLBACK';
    }
  } else {
    persistenceError = 'Supabase is not configured; stored in memory fallback.';
  }

  return {
    upsertedCount: entities.length,
    duplicateInBatchCount,
    invalidCount,
    entities,
    persistedToSupabase,
    persistenceError,
    storageMode,
  };
}

export async function listStandardEntities(
  tenantId: string,
  entityType?: StandardEntityType,
  options?: {
    includeDeleted?: boolean;
    pageSize?: number;
    selectFn?: typeof sbSelect;
    forceRemote?: boolean;
  }
): Promise<BaseStandardEntity[]> {
  const includeDeleted = options?.includeDeleted ?? false;
  const pageSize = Math.min(Math.max(options?.pageSize ?? 500, 1), 1000);
  const selectImpl = options?.selectFn ?? sbSelect;

  if (options?.forceRemote || isSupabaseConfigured()) {
    const allRows: any[] = [];
    const seenIds = new Set<string>();
    let offset = 0;

    while (true) {
      const base = entityType
        ? `?user_id=eq.${encodeURIComponent(tenantId)}&entity_type=eq.${encodeURIComponent(entityType)}`
        : `?user_id=eq.${encodeURIComponent(tenantId)}`;
      const filter = `${base}&order=updated_at.asc,id.asc&limit=${pageSize}&offset=${offset}`;
      const res = await selectImpl<any[]>('standard_business_entities', filter);
      if (!res.ok) {
        throw new Error(res.error || `Failed to load standard_business_entities page at offset ${offset} (HTTP ${res.status}).`);
      }
      const page = Array.isArray(res.data) ? res.data : [];
      for (const row of page) {
        const rowId = String(row.id);
        if (!seenIds.has(rowId)) {
          seenIds.add(rowId);
          allRows.push(row);
        }
      }
      if (page.length < pageSize) {
        break;
      }
      offset += pageSize;
    }

    const mapped = allRows.map((row) => ({
      id: String(row.id),
      tenantId: String(row.user_id),
      entityType: row.entity_type as StandardEntityType,
      provider: row.provider_key as DataProviderSource,
      providerRecordId: String(row.provider_record_id),
      sourceTimestamp: row.source_timestamp || row.updated_at,
      currency: row.currency || null,
      reportingPeriod: row.reporting_period || null,
      payload: row.payload || {},
      updatedAt: row.updated_at,
    }));

    return includeDeleted ? mapped : mapped.filter((e) => e.payload?.is_deleted !== true);
  }

  const all = Array.from(getTenantMap(tenantId).values());
  const byType = entityType ? all.filter((e) => e.entityType === entityType) : all;
  return includeDeleted ? byType : byType.filter((e) => e.payload?.is_deleted !== true);
}

export async function getStandardModelSummary(tenantId: string): Promise<{
  totalRecords: number;
  countsByEntity: Record<StandardEntityType, number>;
  sources: string[];
  latestSourceTimestamp: string | null;
}> {
  const entities = await listStandardEntities(tenantId);
  const countsByEntity = Object.fromEntries(
    STANDARD_ENTITY_TYPES.map((t) => [t, 0])
  ) as Record<StandardEntityType, number>;
  const sourceSet = new Set<string>();
  let latestSourceTimestamp: string | null = null;

  for (const e of entities) {
    if (countsByEntity[e.entityType] !== undefined) {
      countsByEntity[e.entityType]++;
    }
    sourceSet.add(e.provider);
    if (!latestSourceTimestamp || e.sourceTimestamp > latestSourceTimestamp) {
      latestSourceTimestamp = e.sourceTimestamp;
    }
  }

  return {
    totalRecords: entities.length,
    countsByEntity,
    sources: Array.from(sourceSet),
    latestSourceTimestamp,
  };
}

export function zohoModuleToStandardEntityType(moduleApiName: string): StandardEntityType {
  const m = moduleApiName.trim().toLowerCase();
  if (m === 'deals' || m === 'opportunities') return 'opportunities';
  if (m === 'leads') return 'leads';
  if (m === 'contacts') return 'contacts';
  if (m === 'accounts') return 'accounts';
  return 'activities';
}

export function mapZohoRecordsToStandardEntities(
  moduleApiName: string,
  records: StandardizedCrmRecord[],
  reportingPeriod?: string
): UpsertStandardEntityInput[] {
  const entityType = zohoModuleToStandardEntityType(moduleApiName);
  return records.map((r) => ({
    entityType,
    provider: 'zoho_crm',
    providerRecordId: r.provider_record_id,
    sourceTimestamp: r.last_activity_at || r.created_at || new Date().toISOString(),
    currency: r.currency,
    reportingPeriod: reportingPeriod || null,
    payload: { ...r },
  }));
}

export function mapSheetPreviewRowsToStandardEntities(params: {
  spreadsheetId: string;
  sheetTitle: string;
  previewRows: Array<Record<string, string | number | null>>;
  reportingPeriod: string;
  currency: string;
}): UpsertStandardEntityInput[] {
  return params.previewRows.map((row, idx) => {
    const hasOpp = row.opportunities !== undefined || row.acv !== undefined || row.opportunity_stage !== undefined;
    const hasTraffic = row.visitors !== undefined || row.newLeads !== undefined || row.mqls !== undefined;
    const hasRetention = row.monthlyChurn !== undefined;
    const entityType: StandardEntityType = hasOpp
      ? 'opportunities'
      : hasTraffic
        ? 'website_analytics'
        : hasRetention
          ? 'retention_renewals'
          : 'revenue';

    return {
      entityType,
      provider: 'google_sheets',
      providerRecordId: `${params.spreadsheetId}:${params.sheetTitle}:row_${idx + 2}`,
      sourceTimestamp: new Date().toISOString(),
      currency: typeof row.currency === 'string' ? row.currency : params.currency,
      reportingPeriod:
        typeof row.reporting_period === 'string' ? row.reporting_period : params.reportingPeriod,
      payload: row,
    };
  });
}

/**
 * Derives validated canonical metrics strictly from non-null standardized entity payloads.
 * Never fabricates missing values or coerces nulls to 0.
 */
export async function deriveCanonicalMetricsFromEntities(
  tenantId: string
): Promise<Record<string, number>> {
  const entities = await listStandardEntities(tenantId);
  const derived: Record<string, number> = {};

  const opps = entities.filter((e) => e.entityType === 'opportunities');
  if (opps.length > 0) {
    derived.opportunities = opps.length;
    const valued = opps.filter((o) => typeof o.payload.deal_value === 'number' && Number.isFinite(o.payload.deal_value));
    if (valued.length > 0) {
      const sum = valued.reduce((acc, o) => acc + Number(o.payload.deal_value), 0);
      derived.pipelineValue = Number(sum.toFixed(2));
      derived.acv = Number((sum / valued.length).toFixed(2));
    }
    const closed = opps.filter((o) => o.payload.closed_status === 'won' || o.payload.closed_status === 'lost');
    if (closed.length > 0) {
      const won = closed.filter((o) => o.payload.closed_status === 'won');
      derived.winRate = Number(((won.length / closed.length) * 100).toFixed(2));
    }
  }

  const leads = entities.filter((e) => e.entityType === 'leads');
  if (leads.length > 0) {
    derived.newLeads = leads.length;
  }

  const customers = entities.filter((e) => e.entityType === 'customers');
  if (customers.length > 0) {
    derived.newCustomers = customers.length;
  }

  return derived;
}

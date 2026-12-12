import { isSupabaseConfigured, sbInsert, sbUpdate } from '../supabase-admin.js';
import { getCrmIntegrationState, getValidCrmAccessToken, markCrmReconnectRequired, type FetchLike } from './crmConnectors.js';
import { toPersistenceStatus } from './persistenceStatus.js';
import { upsertStandardEntities, type UpsertStandardEntityInput } from './standardBusinessModel.js';

export interface HubSpotObjectSyncStats {
  objectType: 'contacts' | 'companies' | 'deals' | 'owners';
  discovered: number;
  imported: number;
  updated: number;
  skipped: number;
  failed: number;
  archived: number;
}

export interface HubSpotSyncSummary {
  tenantId: string;
  mode: 'INITIAL' | 'INCREMENTAL';
  status: 'SUCCESS' | 'PARTIAL' | 'FAILED';
  lastSyncAt: string;
  syncCursorMs: number | null;
  portalAccount: string | null;
  objects: Record<'contacts' | 'companies' | 'deals' | 'owners', HubSpotObjectSyncStats>;
  warnings: string[];
  error: string | null;
  persistedToSupabase: boolean;
  persistenceError: string | null;
}

export interface HubSpotOwnerInfo {
  id: string;
  name: string;
  email: string | null;
  active: boolean;
}

export interface HubSpotStageMeta {
  pipelineId: string;
  pipelineLabel: string;
  stageId: string;
  stageLabel: string;
  displayOrder: number | null;
  probability: number | null;
  isClosed: boolean;
  isWon: boolean;
  isLost: boolean;
}

const DEFAULT_CONTACT_PROPS = [
  'firstname',
  'lastname',
  'email',
  'phone',
  'company',
  'lifecyclestage',
  'hs_lead_status',
  'hs_analytics_source',
  'hubspot_owner_id',
  'associatedcompanyid',
  'createdate',
  'hs_lastmodifieddate',
];

const DEFAULT_COMPANY_PROPS = [
  'name',
  'domain',
  'industry',
  'numberofemployees',
  'annualrevenue',
  'hubspot_owner_id',
  'createdate',
  'hs_lastmodifieddate',
];

const DEFAULT_DEAL_PROPS = [
  'dealname',
  'amount',
  'deal_currency_code',
  'dealstage',
  'pipeline',
  'closedate',
  'createdate',
  'hs_lastmodifieddate',
  'hubspot_owner_id',
  'dealtype',
  'hs_deal_stage_probability',
  'hs_analytics_source',
  'hs_is_closed',
  'hs_is_closed_won',
];

const hubspotSyncLocks = new Map<string, Promise<HubSpotSyncSummary>>();
const memoryHubSpotSyncSummaries = new Map<string, HubSpotSyncSummary>();

export function clearHubSpotSyncMemoryForTest(): void {
  hubspotSyncLocks.clear();
  memoryHubSpotSyncSummaries.clear();
}

export function getHubSpotSyncSummary(tenantId: string): HubSpotSyncSummary | null {
  return memoryHubSpotSyncSummaries.get(tenantId) || null;
}

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function sleep(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function hubspotFetchWithRetry(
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
  throw lastErr instanceof Error ? lastErr : new Error('HubSpot network request failed');
}

export async function fetchHubSpotOwners(
  accessToken: string,
  fetchImpl: FetchLike = fetch,
  retryOpts?: { maxRetries?: number; baseDelayMs?: number }
): Promise<{ ok: true; owners: Map<string, HubSpotOwnerInfo> } | { ok: false; status: number; warning: string }> {
  const owners = new Map<string, HubSpotOwnerInfo>();
  let after: string | null = null;
  let guard = 0;

  while (guard < 50) {
    guard++;
    const afterParam = after ? `&after=${encodeURIComponent(after)}` : '';
    const url = `https://api.hubapi.com/crm/v3/owners?limit=100${afterParam}`;
    const res = await hubspotFetchWithRetry(
      url,
      { headers: { Authorization: `Bearer ${accessToken}` } },
      fetchImpl,
      retryOpts
    );
    if (!res.ok) {
      const json: any = await res.json().catch(() => ({}));
      return {
        ok: false,
        status: res.status,
        warning: json.message || `HubSpot owners endpoint returned HTTP ${res.status}`,
      };
    }
    const json: any = await res.json().catch(() => ({}));
    const results = Array.isArray(json.results) ? json.results : [];
    for (const o of results) {
      const id = o?.id ? String(o.id) : '';
      if (!id) continue;
      const fullName = `${o.firstName || ''} ${o.lastName || ''}`.trim() || o.email || `Owner ${id}`;
      owners.set(id, {
        id,
        name: fullName,
        email: o.email ? String(o.email) : null,
        active: o.archived !== true,
      });
    }
    after = json.paging?.next?.after ? String(json.paging.next.after) : null;
    if (!after) break;
  }

  return { ok: true, owners };
}

export async function fetchHubSpotDealPipelines(
  accessToken: string,
  fetchImpl: FetchLike = fetch,
  retryOpts?: { maxRetries?: number; baseDelayMs?: number }
): Promise<{ ok: true; stages: Map<string, HubSpotStageMeta> } | { ok: false; status: number; warning: string }> {
  const stages = new Map<string, HubSpotStageMeta>();
  const res = await hubspotFetchWithRetry(
    'https://api.hubapi.com/crm/v3/pipelines/deals',
    { headers: { Authorization: `Bearer ${accessToken}` } },
    fetchImpl,
    retryOpts
  );
  if (!res.ok) {
    const json: any = await res.json().catch(() => ({}));
    return {
      ok: false,
      status: res.status,
      warning: json.message || `HubSpot deal pipelines endpoint returned HTTP ${res.status}`,
    };
  }
  const json: any = await res.json().catch(() => ({}));
  const pipelines = Array.isArray(json.results) ? json.results : [];
  for (const pl of pipelines) {
    const pipelineId = String(pl.id || '');
    const pipelineLabel = String(pl.label || pipelineId);
    const stageList = Array.isArray(pl.stages) ? pl.stages : [];
    for (const st of stageList) {
      const stageId = String(st.id || '');
      if (!stageId) continue;
      const meta = st.metadata || {};
      const probRaw = numOrNull(meta.probability);
      const probability = probRaw !== null ? (probRaw <= 1 ? Math.round(probRaw * 100) : Math.round(probRaw)) : null;
      const isClosed = meta.isClosed === true || meta.isClosed === 'true' || /closed/i.test(stageId);
      const isWon =
        stageId.toLowerCase() === 'closedwon' ||
        (isClosed && probability === 100) ||
        /closed\s*won/i.test(String(st.label || ''));
      const isLost =
        stageId.toLowerCase() === 'closedlost' ||
        (isClosed && !isWon && (probability === 0 || /closed\s*lost/i.test(String(st.label || ''))));

      stages.set(stageId, {
        pipelineId,
        pipelineLabel,
        stageId,
        stageLabel: String(st.label || stageId),
        displayOrder: numOrNull(st.displayOrder),
        probability,
        isClosed,
        isWon,
        isLost,
      });
    }
  }
  return { ok: true, stages };
}

export async function fetchHubSpotCustomPropertyNames(
  accessToken: string,
  objectType: 'contacts' | 'companies' | 'deals',
  fetchImpl: FetchLike = fetch,
  retryOpts?: { maxRetries?: number; baseDelayMs?: number }
): Promise<{ ok: true; customProps: string[] } | { ok: false; warning: string }> {
  const res = await hubspotFetchWithRetry(
    `https://api.hubapi.com/crm/v3/properties/${objectType}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
    fetchImpl,
    retryOpts
  );
  if (!res.ok) {
    return { ok: false, warning: `Schema properties for ${objectType} unavailable (HTTP ${res.status}); using default properties.` };
  }
  const json: any = await res.json().catch(() => ({}));
  const results = Array.isArray(json.results) ? json.results : [];
  const customProps = results
    .filter((p: any) => p?.name && p.hubspotDefined === false && p.archived !== true)
    .map((p: any) => String(p.name))
    .slice(0, 25);
  return { ok: true, customProps };
}

function extractAssociationIds(raw: any, targetType: string): string[] {
  const group = raw?.associations?.[targetType]?.results;
  if (!Array.isArray(group)) return [];
  const ids = new Set<string>();
  for (const item of group) {
    if (item?.id) ids.add(String(item.id));
  }
  return Array.from(ids);
}

function extractCustomProperties(props: Record<string, any>, knownDefaults: string[]): Record<string, unknown> {
  const known = new Set(knownDefaults);
  const custom: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(props || {})) {
    if (!known.has(k) && v !== null && v !== undefined && v !== '') {
      custom[k] = v;
    }
  }
  return custom;
}

export function mapHubSpotContactToCanonical(
  raw: any,
  owners: Map<string, HubSpotOwnerInfo>,
  reportingPeriod?: string | null
): UpsertStandardEntityInput[] {
  const id = raw?.id ? String(raw.id) : '';
  if (!id) return [];
  const props = raw.properties && typeof raw.properties === 'object' ? raw.properties : {};
  const ownerId = props.hubspot_owner_id ? String(props.hubspot_owner_id) : null;
  const ownerInfo = ownerId ? owners.get(ownerId) : undefined;
  const fullName = `${props.firstname || ''} ${props.lastname || ''}`.trim() || (props.email ? String(props.email) : id);
  const associatedCompanies = extractAssociationIds(raw, 'companies');
  if (props.associatedcompanyid && !associatedCompanies.includes(String(props.associatedcompanyid))) {
    associatedCompanies.push(String(props.associatedcompanyid));
  }
  const associatedDeals = extractAssociationIds(raw, 'deals');
  const customProps = extractCustomProperties(props, DEFAULT_CONTACT_PROPS);

  const lifecycle = props.lifecyclestage ? String(props.lifecyclestage).trim() : null;
  const hsLeadStatus = props.hs_lead_status ? String(props.hs_lead_status).trim() : null;
  // Preserve real status honestly without fabricating qualification
  const leadStatus = hsLeadStatus || lifecycle || null;
  const sourceTs = String(props.hs_lastmodifieddate || raw.updatedAt || props.createdate || raw.createdAt || new Date().toISOString());

  const commonPayload: Record<string, unknown> = {
    contact_id: id,
    lead_id: id,
    lead_name: fullName,
    firstname: props.firstname ? String(props.firstname) : null,
    lastname: props.lastname ? String(props.lastname) : null,
    email: props.email ? String(props.email) : null,
    phone: props.phone ? String(props.phone) : null,
    company: props.company ? String(props.company) : null,
    lifecyclestage: lifecycle,
    lead_status: leadStatus,
    lead_source: props.hs_analytics_source ? String(props.hs_analytics_source) : null,
    owner_id: ownerId,
    owner_name: ownerInfo?.name || null,
    created_at: props.createdate ? String(props.createdate) : raw.createdAt ? String(raw.createdAt) : null,
    lead_created_date: props.createdate ? String(props.createdate) : raw.createdAt ? String(raw.createdAt) : null,
    last_activity_at: sourceTs,
    associated_company_ids: associatedCompanies,
    associated_deal_ids: associatedDeals,
    custom_properties: Object.keys(customProps).length > 0 ? customProps : null,
    is_deleted: raw.archived === true,
    provider_record_id: id,
    source_provider: 'hubspot',
  };

  const out: UpsertStandardEntityInput[] = [
    {
      entityType: 'contacts',
      provider: 'hubspot',
      providerRecordId: id,
      sourceTimestamp: sourceTs,
      currency: null,
      reportingPeriod: reportingPeriod || null,
      payload: commonPayload,
    },
  ];

  // Map to canonical leads only when contact carries lead/lifecycle/source attributes
  if (lifecycle || hsLeadStatus || props.hs_analytics_source || props.email) {
    out.push({
      entityType: 'leads',
      provider: 'hubspot',
      providerRecordId: id,
      sourceTimestamp: sourceTs,
      currency: null,
      reportingPeriod: reportingPeriod || null,
      payload: commonPayload,
    });
  }

  return out;
}

export function mapHubSpotCompanyToCanonical(
  raw: any,
  owners: Map<string, HubSpotOwnerInfo>,
  reportingPeriod?: string | null
): UpsertStandardEntityInput | null {
  const id = raw?.id ? String(raw.id) : '';
  if (!id) return null;
  const props = raw.properties && typeof raw.properties === 'object' ? raw.properties : {};
  const ownerId = props.hubspot_owner_id ? String(props.hubspot_owner_id) : null;
  const ownerInfo = ownerId ? owners.get(ownerId) : undefined;
  const customProps = extractCustomProperties(props, DEFAULT_COMPANY_PROPS);
  const sourceTs = String(props.hs_lastmodifieddate || raw.updatedAt || props.createdate || raw.createdAt || new Date().toISOString());

  return {
    entityType: 'accounts',
    provider: 'hubspot',
    providerRecordId: id,
    sourceTimestamp: sourceTs,
    currency: null,
    reportingPeriod: reportingPeriod || null,
    payload: {
      account_id: id,
      account_name: props.name ? String(props.name) : props.domain ? String(props.domain) : id,
      domain: props.domain ? String(props.domain) : null,
      industry: props.industry ? String(props.industry) : null,
      company_size: numOrNull(props.numberofemployees),
      annual_revenue: numOrNull(props.annualrevenue),
      owner_id: ownerId,
      owner_name: ownerInfo?.name || null,
      created_at: props.createdate ? String(props.createdate) : raw.createdAt ? String(raw.createdAt) : null,
      last_activity_at: sourceTs,
      associated_contact_ids: extractAssociationIds(raw, 'contacts'),
      associated_deal_ids: extractAssociationIds(raw, 'deals'),
      custom_properties: Object.keys(customProps).length > 0 ? customProps : null,
      is_deleted: raw.archived === true,
      provider_record_id: id,
      source_provider: 'hubspot',
    },
  };
}

export function mapHubSpotDealToCanonical(
  raw: any,
  owners: Map<string, HubSpotOwnerInfo>,
  stages: Map<string, HubSpotStageMeta>,
  reportingPeriod?: string | null
): UpsertStandardEntityInput | null {
  const id = raw?.id ? String(raw.id) : '';
  if (!id) return null;
  const props = raw.properties && typeof raw.properties === 'object' ? raw.properties : {};
  const stageId = props.dealstage ? String(props.dealstage) : null;
  const stageMeta = stageId ? stages.get(stageId) : undefined;

  const isWonExplicit = props.hs_is_closed_won === true || props.hs_is_closed_won === 'true';
  const isClosedExplicit = props.hs_is_closed === true || props.hs_is_closed === 'true';
  const isWon = stageMeta ? stageMeta.isWon : isWonExplicit || stageId?.toLowerCase() === 'closedwon';
  const isLost = stageMeta
    ? stageMeta.isLost
    : (isClosedExplicit && !isWon) || stageId?.toLowerCase() === 'closedlost';
  const closedStatus = isWon ? 'won' : isLost ? 'lost' : stageId ? 'open' : null;

  const propProb = numOrNull(props.hs_deal_stage_probability);
  const probability =
    propProb !== null
      ? propProb <= 1
        ? Math.round(propProb * 100)
        : Math.round(propProb)
      : stageMeta?.probability ?? null;

  const ownerId = props.hubspot_owner_id ? String(props.hubspot_owner_id) : null;
  const ownerInfo = ownerId ? owners.get(ownerId) : undefined;
  const customProps = extractCustomProperties(props, DEFAULT_DEAL_PROPS);
  const sourceTs = String(props.hs_lastmodifieddate || raw.updatedAt || props.createdate || raw.createdAt || new Date().toISOString());

  return {
    entityType: 'opportunities',
    provider: 'hubspot',
    providerRecordId: id,
    sourceTimestamp: sourceTs,
    currency: props.deal_currency_code ? String(props.deal_currency_code) : null,
    reportingPeriod: reportingPeriod || null,
    payload: {
      opportunity_id: id,
      deal_name: props.dealname ? String(props.dealname) : id,
      deal_value: numOrNull(props.amount),
      currency: props.deal_currency_code ? String(props.deal_currency_code) : null,
      pipeline_id: props.pipeline ? String(props.pipeline) : stageMeta?.pipelineId || null,
      pipeline_name: stageMeta?.pipelineLabel || null,
      opportunity_stage: stageMeta?.stageLabel || stageId,
      stage_id: stageId,
      stage_order: stageMeta?.displayOrder ?? null,
      probability,
      closed_status: closedStatus,
      deal_type: props.dealtype ? String(props.dealtype) : null,
      lead_source: props.hs_analytics_source ? String(props.hs_analytics_source) : null,
      owner_id: ownerId,
      owner_name: ownerInfo?.name || null,
      created_at: props.createdate ? String(props.createdate) : raw.createdAt ? String(raw.createdAt) : null,
      expected_close_date: props.closedate ? String(props.closedate) : null,
      actual_close_date: isWon || isLost ? (props.closedate ? String(props.closedate) : null) : null,
      last_activity_at: sourceTs,
      associated_company_ids: extractAssociationIds(raw, 'companies'),
      associated_contact_ids: extractAssociationIds(raw, 'contacts'),
      custom_properties: Object.keys(customProps).length > 0 ? customProps : null,
      is_deleted: raw.archived === true,
      provider_record_id: id,
      source_provider: 'hubspot',
    },
  };
}

async function fetchPaginatedHubSpotObjects(params: {
  accessToken: string;
  objectType: 'contacts' | 'companies' | 'deals';
  properties: string[];
  associations: string[];
  mode: 'INITIAL' | 'INCREMENTAL';
  sinceMs?: number | null;
  archived?: boolean;
  fetchImpl: FetchLike;
  retryOpts?: { maxRetries?: number; baseDelayMs?: number };
}): Promise<{ ok: true; results: any[] } | { ok: false; status: number; error: string }> {
  const results: any[] = [];
  let after: string | null = null;
  let guard = 0;

  while (guard < 100) {
    guard++;
    let res: Response;
    if (params.mode === 'INCREMENTAL' && params.sinceMs && !params.archived) {
      res = await hubspotFetchWithRetry(
        `https://api.hubapi.com/crm/v3/objects/${params.objectType}/search`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${params.accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            filterGroups: [
              {
                filters: [
                  {
                    propertyName: 'hs_lastmodifieddate',
                    operator: 'GTE',
                    value: String(params.sinceMs),
                  },
                ],
              },
            ],
            properties: params.properties,
            limit: 100,
            ...(after ? { after } : {}),
          }),
        },
        params.fetchImpl,
        params.retryOpts
      );
    } else {
      const qs = new URLSearchParams({
        limit: '100',
        properties: params.properties.join(','),
        ...(params.associations.length > 0 ? { associations: params.associations.join(',') } : {}),
        ...(params.archived ? { archived: 'true' } : {}),
        ...(after ? { after } : {}),
      });
      res = await hubspotFetchWithRetry(
        `https://api.hubapi.com/crm/v3/objects/${params.objectType}?${qs.toString()}`,
        { headers: { Authorization: `Bearer ${params.accessToken}` } },
        params.fetchImpl,
        params.retryOpts
      );
    }

    if (!res.ok) {
      const json: any = await res.json().catch(() => ({}));
      return {
        ok: false,
        status: res.status,
        error: json.message || `HubSpot ${params.objectType} HTTP ${res.status}`,
      };
    }

    const json: any = await res.json().catch(() => ({}));
    const pageRows = Array.isArray(json.results) ? json.results : [];
    results.push(...pageRows);
    after = json.paging?.next?.after ? String(json.paging.next.after) : null;
    if (!after) break;
  }

  return { ok: true, results };
}

export async function syncHubSpotAccount(params: {
  tenantId: string;
  mode?: 'INITIAL' | 'INCREMENTAL';
  reportingPeriod?: string | null;
  fetchImpl?: FetchLike;
  retryOpts?: { maxRetries?: number; baseDelayMs?: number };
}): Promise<HubSpotSyncSummary> {
  const existingLock = hubspotSyncLocks.get(params.tenantId);
  if (existingLock) return existingLock;

  const run = (async (): Promise<HubSpotSyncSummary> => {
    const fetchImpl = params.fetchImpl || fetch;
    const prevSummary = memoryHubSpotSyncSummaries.get(params.tenantId);
    const crmState = await getCrmIntegrationState(params.tenantId, 'hubspot');
    const prevSyncMs =
      prevSummary?.syncCursorMs ??
      (crmState.lastSuccessfulSyncAt ? new Date(crmState.lastSuccessfulSyncAt).getTime() : null);

    const effectiveMode: 'INITIAL' | 'INCREMENTAL' =
      params.mode === 'INITIAL' ? 'INITIAL' : prevSyncMs ? 'INCREMENTAL' : 'INITIAL';

    const emptyStats = (objectType: 'contacts' | 'companies' | 'deals' | 'owners'): HubSpotObjectSyncStats => ({
      objectType,
      discovered: 0,
      imported: 0,
      updated: 0,
      skipped: 0,
      failed: 0,
      archived: 0,
    });

    const objects: HubSpotSyncSummary['objects'] = {
      contacts: emptyStats('contacts'),
      companies: emptyStats('companies'),
      deals: emptyStats('deals'),
      owners: emptyStats('owners'),
    };
    const warnings: string[] = [];

    const tokenRes = await getValidCrmAccessToken(params.tenantId, 'hubspot', fetchImpl);
    if (!tokenRes.ok) {
      const failedSummary: HubSpotSyncSummary = {
        tenantId: params.tenantId,
        mode: effectiveMode,
        status: 'FAILED',
        lastSyncAt: new Date().toISOString(),
        syncCursorMs: prevSyncMs,
        portalAccount: crmState.accountReference,
        objects,
        warnings,
        error: tokenRes.error,
        persistedToSupabase: false,
        persistenceError: null,
      };
      memoryHubSpotSyncSummaries.set(params.tenantId, failedSummary);
      return failedSummary;
    }

    const accessToken = tokenRes.accessToken;

    // 1. Owners & Deal Pipelines metadata
    const ownersRes = await fetchHubSpotOwners(accessToken, fetchImpl, params.retryOpts);
    const owners = ownersRes.ok ? ownersRes.owners : new Map<string, HubSpotOwnerInfo>();
    if (!ownersRes.ok) {
      if (ownersRes.status === 401) {
        await markCrmReconnectRequired(params.tenantId, 'hubspot', ownersRes.warning);
      }
      warnings.push(ownersRes.warning);
    } else {
      objects.owners.discovered = owners.size;
      objects.owners.imported = owners.size;
    }

    const pipelinesRes = await fetchHubSpotDealPipelines(accessToken, fetchImpl, params.retryOpts);
    const stages = pipelinesRes.ok ? pipelinesRes.stages : new Map<string, HubSpotStageMeta>();
    if (!pipelinesRes.ok) {
      warnings.push(pipelinesRes.warning);
    }

    // 2. Discover custom properties (non-fatal if crm.schemas.*.read not granted)
    const [contactSchema, companySchema, dealSchema] = await Promise.all([
      fetchHubSpotCustomPropertyNames(accessToken, 'contacts', fetchImpl, params.retryOpts),
      fetchHubSpotCustomPropertyNames(accessToken, 'companies', fetchImpl, params.retryOpts),
      fetchHubSpotCustomPropertyNames(accessToken, 'deals', fetchImpl, params.retryOpts),
    ]);
    if (!contactSchema.ok) warnings.push(contactSchema.warning);
    if (!companySchema.ok) warnings.push(companySchema.warning);
    if (!dealSchema.ok) warnings.push(dealSchema.warning);

    const contactProps = [...DEFAULT_CONTACT_PROPS, ...(contactSchema.ok ? contactSchema.customProps : [])];
    const companyProps = [...DEFAULT_COMPANY_PROPS, ...(companySchema.ok ? companySchema.customProps : [])];
    const dealProps = [...DEFAULT_DEAL_PROPS, ...(dealSchema.ok ? dealSchema.customProps : [])];

    // 3. Retrieve Contacts, Companies, Deals (+ archived on incremental)
    const entityInputs: UpsertStandardEntityInput[] = [];
    let hardFailure: string | null = null;

    const contactsRes = await fetchPaginatedHubSpotObjects({
      accessToken,
      objectType: 'contacts',
      properties: contactProps,
      associations: ['companies', 'deals'],
      mode: effectiveMode,
      sinceMs: prevSyncMs,
      fetchImpl,
      retryOpts: params.retryOpts,
    });
    if (!contactsRes.ok) {
      if (contactsRes.status === 401) await markCrmReconnectRequired(params.tenantId, 'hubspot', contactsRes.error);
      warnings.push(contactsRes.error);
      objects.contacts.failed++;
    } else {
      objects.contacts.discovered = contactsRes.results.length;
      for (const r of contactsRes.results) {
        const mapped = mapHubSpotContactToCanonical(r, owners, params.reportingPeriod);
        if (mapped.length === 0) objects.contacts.skipped++;
        else {
          if (effectiveMode === 'INCREMENTAL') objects.contacts.updated++;
          else objects.contacts.imported++;
          entityInputs.push(...mapped);
        }
      }
    }

    const companiesRes = await fetchPaginatedHubSpotObjects({
      accessToken,
      objectType: 'companies',
      properties: companyProps,
      associations: ['contacts', 'deals'],
      mode: effectiveMode,
      sinceMs: prevSyncMs,
      fetchImpl,
      retryOpts: params.retryOpts,
    });
    if (!companiesRes.ok) {
      if (companiesRes.status === 401) await markCrmReconnectRequired(params.tenantId, 'hubspot', companiesRes.error);
      warnings.push(companiesRes.error);
      objects.companies.failed++;
    } else {
      objects.companies.discovered = companiesRes.results.length;
      for (const r of companiesRes.results) {
        const mapped = mapHubSpotCompanyToCanonical(r, owners, params.reportingPeriod);
        if (!mapped) objects.companies.skipped++;
        else {
          if (effectiveMode === 'INCREMENTAL') objects.companies.updated++;
          else objects.companies.imported++;
          entityInputs.push(mapped);
        }
      }
    }

    const dealsRes = await fetchPaginatedHubSpotObjects({
      accessToken,
      objectType: 'deals',
      properties: dealProps,
      associations: ['companies', 'contacts'],
      mode: effectiveMode,
      sinceMs: prevSyncMs,
      fetchImpl,
      retryOpts: params.retryOpts,
    });
    if (!dealsRes.ok) {
      if (dealsRes.status === 401) await markCrmReconnectRequired(params.tenantId, 'hubspot', dealsRes.error);
      warnings.push(dealsRes.error);
      objects.deals.failed++;
      if (!contactsRes.ok && !companiesRes.ok) {
        hardFailure = dealsRes.error;
      }
    } else {
      objects.deals.discovered = dealsRes.results.length;
      for (const r of dealsRes.results) {
        const mapped = mapHubSpotDealToCanonical(r, owners, stages, params.reportingPeriod);
        if (!mapped) objects.deals.skipped++;
        else {
          if (effectiveMode === 'INCREMENTAL') objects.deals.updated++;
          else objects.deals.imported++;
          entityInputs.push(mapped);
        }
      }
    }

    // Archived / deleted records check during incremental sync
    if (effectiveMode === 'INCREMENTAL' && !hardFailure) {
      for (const objType of ['deals', 'contacts', 'companies'] as const) {
        const archRes = await fetchPaginatedHubSpotObjects({
          accessToken,
          objectType: objType,
          properties: ['hs_lastmodifieddate'],
          associations: [],
          mode: 'INITIAL',
          archived: true,
          fetchImpl,
          retryOpts: params.retryOpts,
        });
        if (archRes.ok && archRes.results.length > 0) {
          for (const r of archRes.results) {
            if (objType === 'deals') {
              const m = mapHubSpotDealToCanonical({ ...r, archived: true }, owners, stages, params.reportingPeriod);
              if (m) {
                entityInputs.push(m);
                objects.deals.archived++;
              }
            } else if (objType === 'contacts') {
              const ms = mapHubSpotContactToCanonical({ ...r, archived: true }, owners, params.reportingPeriod);
              entityInputs.push(...ms);
              if (ms.length > 0) objects.contacts.archived++;
            } else {
              const m = mapHubSpotCompanyToCanonical({ ...r, archived: true }, owners, params.reportingPeriod);
              if (m) {
                entityInputs.push(m);
                objects.companies.archived++;
              }
            }
          }
        }
      }
    }

    // 4. Persist standardized entities & update cursor only on success
    let persistStatus = toPersistenceStatus(false, 'Supabase is not configured; stored in memory fallback.');
    const entityRes = await upsertStandardEntities(params.tenantId, entityInputs);
    const totalImported =
      objects.contacts.imported +
      objects.contacts.updated +
      objects.companies.imported +
      objects.companies.updated +
      objects.deals.imported +
      objects.deals.updated;
    const nowIso = new Date().toISOString();
    const nextCursorMs = hardFailure ? prevSyncMs : Date.now();
    const status: HubSpotSyncSummary['status'] = hardFailure
      ? 'FAILED'
      : warnings.length > 0
        ? 'PARTIAL'
        : 'SUCCESS';

    if (isSupabaseConfigured()) {
      try {
        const updRes = await sbUpdate(
          'tenant_integrations',
          `?user_id=eq.${encodeURIComponent(params.tenantId)}&provider_key=eq.hubspot`,
          {
            last_sync_attempt_at: nowIso,
            ...(hardFailure ? {} : { last_successful_sync_at: nowIso }),
            imported_record_count: totalImported,
            last_error: hardFailure || (warnings[0] ?? null),
            updated_at: nowIso,
          }
        );
        const jobRes = await sbInsert('integration_sync_jobs', {
          user_id: params.tenantId,
          provider_key: 'hubspot',
          status,
          records_imported: entityRes.upsertedCount,
          error_message: hardFailure || (warnings.length > 0 ? warnings.join(' | ') : null),
          started_at: nowIso,
          completed_at: nowIso,
        });
        persistStatus = toPersistenceStatus(
          entityRes.persistedToSupabase && updRes.ok && jobRes.ok,
          entityRes.persistenceError ||
            (!jobRes.ok ? jobRes.error || `Sync job insert failed (${jobRes.status})` : updRes.error || `Integration update failed (${updRes.status})`)
        );
      } catch (err) {
        persistStatus = toPersistenceStatus(false, err);
      }
    }

    const summary: HubSpotSyncSummary = {
      tenantId: params.tenantId,
      mode: effectiveMode,
      status,
      lastSyncAt: nowIso,
      syncCursorMs: nextCursorMs,
      portalAccount: crmState.accountReference,
      objects,
      warnings,
      error: hardFailure,
      persistedToSupabase: persistStatus.persistedToSupabase,
      persistenceError: persistStatus.persistenceError,
    };
    memoryHubSpotSyncSummaries.set(params.tenantId, summary);
    return summary;
  })();

  hubspotSyncLocks.set(params.tenantId, run);
  try {
    return await run;
  } finally {
    hubspotSyncLocks.delete(params.tenantId);
  }
}

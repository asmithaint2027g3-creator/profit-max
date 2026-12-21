import { buildVihanaDemoAgentEntities, isVihanaDemoAccount } from './demoDataset.js';
import {
  BaseStandardEntity,
  listStandardEntities,
  StandardEntityType,
} from './standardBusinessModel.js';

export interface DemandDiscoveryAdapterResult {
  accounts: Record<string, unknown>[];
  historicalOpportunities: Record<string, unknown>[];
  technographicSignals: Array<{ accountName: string; tech_stack?: string | string[]; cloud_maturity?: string }>;
  painSignals: Array<{ accountName: string; pain_points: string | string[] }>;
  mixedCurrenciesDetected: boolean;
  isDemoMode: boolean;
  dataClassification: 'VERIFIED_ACTUALS' | 'DEMO_DATA' | 'UNAVAILABLE';
  referenceDateIso: string;
  sourceSummary: {
    entityCounts: Record<string, number>;
    providers: string[];
  };
}

function pickNonEmptyString(...candidates: unknown[]): string | null {
  for (const val of candidates) {
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
    if (val && typeof val === 'object' && 'name' in (val as Record<string, unknown>)) {
      const nested = (val as Record<string, unknown>).name;
      if (typeof nested === 'string' && nested.trim()) {
        return nested.trim();
      }
    }
  }
  return null;
}

function pickFiniteNumber(...candidates: unknown[]): number | null {
  for (const val of candidates) {
    if (typeof val === 'number' && Number.isFinite(val)) {
      return val;
    }
  }
  return null;
}

function pickStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.filter((v): v is string => typeof v === 'string' && v.trim().length > 0).map((v) => v.trim());
  }
  if (typeof val === 'string' && val.trim()) {
    return val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function pickLatestIsoTimestamp(...candidates: unknown[]): string | null {
  let bestMs = -Infinity;
  let bestIso: string | null = null;
  for (const c of candidates) {
    if (typeof c !== 'string' || !c.trim()) continue;
    const ms = new Date(c).getTime();
    if (Number.isFinite(ms) && ms > bestMs) {
      bestMs = ms;
      bestIso = c;
    }
  }
  return bestIso;
}

/**
 * J4.2 — Read-only, tenant-scoped adapter that retrieves canonical entities from
 * standardBusinessModel.ts and maps them into J3 DemandDiscoveryAgent input.
 * Never fabricates missing fields or coerces nulls to zero.
 */
export async function loadDemandDiscoveryAgentData(
  tenantId: string,
  options?: {
    listEntitiesFn?: typeof listStandardEntities;
    nowIso?: string;
  }
): Promise<DemandDiscoveryAdapterResult> {
  if (!tenantId || typeof tenantId !== 'string' || !tenantId.trim()) {
    throw new Error('Authenticated tenantId is required for data retrieval.');
  }

  const listFn = options?.listEntitiesFn ?? listStandardEntities;
  const referenceDateIso = (options?.nowIso || new Date().toISOString()).slice(0, 10);

  const entityTypes: StandardEntityType[] = [
    'accounts',
    'companies',
    'customers',
    'leads',
    'opportunities',
    'activities',
  ];

  const results = await Promise.all(entityTypes.map((type) => listFn(tenantId, type)));
  const byType = Object.fromEntries(entityTypes.map((t, i) => [t, results[i]])) as Record<
    StandardEntityType,
    BaseStandardEntity[]
  >;

  let allEntities = results.flat();

  // Strictly isolated Vihana-only in-memory demo fallback when Vihaana_V has 0 persisted Supabase entities
  if (allEntities.length === 0 && isVihanaDemoAccount(tenantId)) {
    const vihanaDemo = buildVihanaDemoAgentEntities(tenantId, referenceDateIso);
    if (vihanaDemo) {
      byType.accounts = vihanaDemo.accounts;
      byType.opportunities = vihanaDemo.opportunities;
      allEntities = [...vihanaDemo.accounts, ...vihanaDemo.opportunities];
    }
  }
  const currencies = new Set<string>();
  const providers = new Set<string>();
  let anyDemoEntity = false;

  for (const e of allEntities) {
    providers.add(e.provider);
    if (e.currency && typeof e.currency === 'string' && e.currency.trim()) {
      currencies.add(e.currency.trim().toUpperCase());
    }
    const pCurr = pickNonEmptyString(e.payload?.currency);
    if (pCurr) currencies.add(pCurr.toUpperCase());
    if (e.payload?.dataClassification === 'DEMO_DATA' || e.payload?.is_demo === true) {
      anyDemoEntity = true;
    }
  }

  // Index latest activity timestamps by account_id, opportunity_id, and lowercase accountName
  const activityByAccountId = new Map<string, string>();
  const activityByOppId = new Map<string, string>();
  const activityByAccountName = new Map<string, string>();

  for (const act of byType.activities) {
    const p = act.payload || {};
    const ts = pickLatestIsoTimestamp(p.last_activity_at, p.activity_at, act.sourceTimestamp, p.updated_at, p.created_at);
    if (!ts) continue;

    const accId = pickNonEmptyString(p.account_id);
    if (accId) {
      activityByAccountId.set(accId, pickLatestIsoTimestamp(activityByAccountId.get(accId), ts) || ts);
    }
    const oppId = pickNonEmptyString(p.opportunity_id);
    if (oppId) {
      activityByOppId.set(oppId, pickLatestIsoTimestamp(activityByOppId.get(oppId), ts) || ts);
    }
    const accName = pickNonEmptyString(p.accountName, p.account_name, p.company_name, p.company);
    if (accName) {
      const k = accName.toLowerCase();
      activityByAccountName.set(k, pickLatestIsoTimestamp(activityByAccountName.get(k), ts) || ts);
    }
  }

  const accountMap = new Map<string, Record<string, unknown>>();
  const accountById = new Map<string, Record<string, unknown>>();
  const technographicSignals: Array<{ accountName: string; tech_stack?: string | string[]; cloud_maturity?: string }> = [];
  const painSignals: Array<{ accountName: string; pain_points: string | string[] }> = [];

  const registerAccountSignals = (accountName: string, payload: Record<string, unknown>) => {
    const techStack = pickStringArray(payload.tech_stack);
    const cloudMaturity = pickNonEmptyString(payload.cloud_maturity);
    if (techStack.length > 0 || cloudMaturity) {
      technographicSignals.push({
        accountName,
        ...(techStack.length > 0 ? { tech_stack: techStack } : {}),
        ...(cloudMaturity ? { cloud_maturity: cloudMaturity } : {}),
      });
    }
    const painPoints = pickStringArray(payload.pain_points);
    if (painPoints.length > 0) {
      painSignals.push({ accountName, pain_points: painPoints });
    }
  };

  const accountSources = [...byType.accounts, ...byType.companies, ...byType.customers, ...byType.leads];
  for (const entity of accountSources) {
    const p = entity.payload || {};
    const meta = (p.source_metadata && typeof p.source_metadata === 'object' ? p.source_metadata : {}) as Record<
      string,
      unknown
    >;
    const accountId = pickNonEmptyString(p.account_id, entity.providerRecordId);
    const accountName = pickNonEmptyString(
      p.accountName,
      p.account_name,
      p.company_name,
      p.company,
      p.name,
      meta.Account_Name,
      meta.Company
    );
    if (!accountName) continue;

    const dedupeKey = accountName.toLowerCase();
    const existing = accountMap.get(dedupeKey) || {};
    const mapped: Record<string, unknown> = {
      account_id: existing.account_id ?? accountId,
      accountName,
      industry: existing.industry ?? pickNonEmptyString(p.industry, meta.Industry),
      country: existing.country ?? pickNonEmptyString(p.country, p.region, p.geography, meta.Billing_Country, meta.Country),
      company_size: existing.company_size ?? pickFiniteNumber(p.company_size, p.employee_count, p.employees),
      annual_revenue: existing.annual_revenue ?? pickFiniteNumber(p.annual_revenue, p.revenue),
      deal_value: existing.deal_value ?? pickFiniteNumber(p.deal_value, p.acv, p.amount),
      gross_margin: existing.gross_margin ?? pickFiniteNumber(p.gross_margin, p.grossMargin),
    };

    accountMap.set(dedupeKey, mapped);
    if (accountId) accountById.set(accountId, mapped);
    registerAccountSignals(accountName, p);
  }

  const historicalOpportunities: Record<string, unknown>[] = [];
  for (const entity of byType.opportunities) {
    const p = entity.payload || {};
    const meta = (p.source_metadata && typeof p.source_metadata === 'object' ? p.source_metadata : {}) as Record<
      string,
      unknown
    >;
    const accountId = pickNonEmptyString(p.account_id);
    const linkedAccount = accountId ? accountById.get(accountId) : undefined;
    const oppId = pickNonEmptyString(p.opportunity_id, entity.providerRecordId);

    const accountName = pickNonEmptyString(
      p.accountName,
      p.account_name,
      p.company_name,
      linkedAccount?.accountName,
      meta.Account_Name,
      p.deal_name,
      p.opportunity_name,
      meta.Deal_Name
    );
    if (!accountName) continue;

    // Ensure opportunity-linked account is also represented if not already in accounts/companies
    if (!accountMap.has(accountName.toLowerCase())) {
      const oppAccount: Record<string, unknown> = {
        account_id: accountId,
        accountName,
        industry: pickNonEmptyString(p.industry, meta.Industry),
        country: pickNonEmptyString(p.country, p.region, p.geography),
        company_size: pickFiniteNumber(p.company_size, p.employee_count, p.employees),
        annual_revenue: pickFiniteNumber(p.annual_revenue, p.revenue),
        deal_value: pickFiniteNumber(p.deal_value, p.acv, p.amount),
        gross_margin: pickFiniteNumber(p.gross_margin, p.grossMargin),
      };
      accountMap.set(accountName.toLowerCase(), oppAccount);
      if (accountId) accountById.set(accountId, oppAccount);
    }

    registerAccountSignals(accountName, p);

    const latestActivityTs = pickLatestIsoTimestamp(
      oppId ? activityByOppId.get(oppId) : null,
      accountId ? activityByAccountId.get(accountId) : null,
      activityByAccountName.get(accountName.toLowerCase()),
      p.last_activity_at,
      p.updated_at,
      entity.sourceTimestamp,
      p.created_at
    );

    const closedStatus =
      p.closed_status === 'won' || p.closed_status === 'lost' || p.closed_status === 'open'
        ? p.closed_status
        : null;

    historicalOpportunities.push({
      account_id: accountId,
      opportunity_id: oppId,
      accountName,
      deal_name: pickNonEmptyString(p.deal_name, p.opportunity_name, p.name, meta.Deal_Name),
      industry: pickNonEmptyString(p.industry, linkedAccount?.industry, meta.Industry),
      country: pickNonEmptyString(p.country, p.region, linkedAccount?.country),
      company_size: pickFiniteNumber(p.company_size, p.employee_count, p.employees, linkedAccount?.company_size),
      deal_value: pickFiniteNumber(p.deal_value, p.acv, p.amount),
      gross_margin: pickFiniteNumber(p.gross_margin, p.grossMargin, linkedAccount?.gross_margin),
      opportunity_stage: pickNonEmptyString(p.opportunity_stage, p.stage, meta.Stage),
      closed_status: closedStatus,
      loss_reason: pickNonEmptyString(p.loss_reason, p.lost_reason, meta.Loss_Reason),
      closed_at: pickNonEmptyString(
        p.closed_at,
        p.actual_close_date,
        closedStatus === 'won' || closedStatus === 'lost' ? entity.sourceTimestamp : null
      ),
      updated_at: latestActivityTs,
      created_at: pickNonEmptyString(p.created_at, entity.sourceTimestamp),
    });
  }

  const accounts = Array.from(accountMap.values());
  const isDemoMode = isVihanaDemoAccount(tenantId) || anyDemoEntity;
  const dataClassification: DemandDiscoveryAdapterResult['dataClassification'] =
    accounts.length === 0 && historicalOpportunities.length === 0
      ? 'UNAVAILABLE'
      : isDemoMode
        ? 'DEMO_DATA'
        : 'VERIFIED_ACTUALS';

  return {
    accounts,
    historicalOpportunities,
    technographicSignals,
    painSignals,
    mixedCurrenciesDetected: currencies.size > 1,
    isDemoMode,
    dataClassification,
    referenceDateIso,
    sourceSummary: {
      entityCounts: {
        accounts: byType.accounts.length,
        companies: byType.companies.length,
        customers: byType.customers.length,
        leads: byType.leads.length,
        opportunities: byType.opportunities.length,
        activities: byType.activities.length,
      },
      providers: Array.from(providers),
    },
  };
}

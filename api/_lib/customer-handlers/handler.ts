import type { VercelRequest, VercelResponse } from '@vercel/node';
import { v4 as uuidv4 } from 'uuid';
import { applyCorsHeaders, DEFAULT_APP_URLS } from '../app-urls.js';
import { authenticateRequest } from '../auth-middleware.js';
import { getUserEntitlements } from '../app-entitlements.js';
import { executeCalculation } from '../calculation-engine/index.js';
import type { EngineKind, InputSourceType } from '../calculation-engine/types.js';
import { validateCsrf } from '../cookies.js';
import { listAdvisorHistory, runGroundedBusinessAdvisor } from './advisor.js';
import {
  buildDataQualitySummary,
  CANONICAL_METRIC_DEFINITIONS,
  mergeCanonicalMetrics,
  normalizeMetricRecord,
} from './canonicalMetrics.js';
import {
  consumeCrmOAuthState,
  createCrmOAuthState,
  CrmProviderKey,
  disconnectCrmProvider,
  exchangeCrmAuthCode,
  fetchCrmRecordsReadOnly,
  getCrmIntegrationState,
  importCrmProviderRecords,
  saveCrmConnection,
} from './crmConnectors.js';
import { getHubSpotSyncSummary, syncHubSpotAccount } from './hubspotSync.js';
import {
  consumeGa4OAuthState,
  createGa4OAuthState,
  disconnectGa4,
  exchangeGa4AuthCode,
  getGa4IntegrationState,
  listGa4AccountSummaries,
  saveGa4Connection,
  selectGa4PropertyAndTest,
  syncGa4Property,
} from './googleAnalytics4.js';
import {
  consumeMetaAdsOAuthState,
  createMetaAdsOAuthState,
  disconnectMetaAds,
  exchangeMetaAdsCodeForToken,
  getMetaAdsIntegrationState,
  listMetaAdAccounts,
  selectMetaAdAccount,
  syncMetaAdsData,
} from './metaAds.js';
import {
  connectClarityProject,
  disconnectClarity,
  getClarityIntegrationState,
  listClaritySyncHistory,
  normalizeClarityNumOfDays,
  syncClarityProject,
} from './microsoftClarity.js';
import {
  addWorkRequestAttachment,
  addWorkRequestComment,
  createWorkRequest,
  getWorkRequestAttachmentForDownload,
  getWorkRequestDetail,
  listWorkflowNotifications,
  listWorkRequests,
  markNotificationRead,
  transitionWorkRequest,
} from '../workflow/workflowEngine.js';
import {
  getInstanceTaskEvidenceForDownload,
  getWorkflowInstanceDetail,
  listWorkflowInstances,
  syncWorkflowKpiSnapshots,
  updateInstanceTaskProgress,
  uploadInstanceTaskEvidence,
} from '../workflow/businessWorkflowEngine.js';
import { computeWorkflowKpiMetricsForTenant } from '../workflow/workflowKpiSync.js';
import { extractMetricsFromDocumentBuffer } from './documentParser.js';
import {
  buildModelPrefillContext,
  computeKpiLibrary,
  listModelExecutionHistory,
  MODEL_GOVERNANCE_CATALOG,
  saveModelExecutionHistory,
} from './kpiIntelligenceLibrary.js';
import { buildRevenueIntelligenceSummary } from './revenueIntelligenceEngine.js';
import { buildRoleDashboardPayload } from './roleDashboards.js';
import { parseVelocitySpreadsheet } from './velocityParser.js';
import {
  buildProviderAuthorizeUrl,
  getProviderCredentialStatus,
  IntegrationProviderKey,
  PROVIDER_CATALOG,
} from './providers.js';
import {
  GoogleSheetBusinessCategory,
  MULTI_SHEET_DESTINATION_FIELDS,
  SyncScheduleKind,
  deleteGoogleSheetConnection,
  listGoogleSheetConnections,
  saveGoogleSheetConnection,
  suggestMultiSheetMappings,
  syncGoogleSheetConnection,
  validateMultiSheetImport,
} from './googleSheetsConnections.js';
import { autoConnectAndSyncSpreadsheet } from './googleSheetsIntelligence.js';
import {
  consumeGoogleSheetsOAuthState,
  createGoogleSheetsOAuthState,
  disconnectGoogleSheets,
  exchangeGoogleAuthCode,
  EXTRA_SHEET_DESTINATION_FIELDS,
  getGoogleSheetsIntegrationState,
  getGoogleSheetsSyncJobById,
  getGoogleSpreadsheetMetadata,
  listGoogleSheetsSyncHistory,
  listGoogleSpreadsheets,
  previewGoogleSheetRange,
  recordGoogleSheetsSyncJob,
  saveGoogleSheetsConnection,
  suggestSheetColumnMappings,
  validateAndPrepareSheetImport,
} from './googleSheetsOAuth.js';
import {
  getStandardModelSummary,
  listStandardEntities,
  mapSheetPreviewRowsToStandardEntities,
  mapZohoRecordsToStandardEntities,
  STANDARD_ENTITY_TYPES,
  StandardEntityType,
  upsertStandardEntities,
} from './standardBusinessModel.js';
import {
  buildToolPrefillContext,
  generateToolRecommendations,
  listToolExecutionHistory,
  saveToolExecutionHistory,
} from './toolDataConnector.js';
import {
  consumeZohoOAuthState,
  createZohoOAuthState,
  deduplicateAndValidateCrmRecords,
  disconnectZohoCrm,
  discoverZohoModuleFields,
  discoverZohoModules,
  exchangeZohoAuthCode,
  fetchZohoModuleRecords,
  getZohoIntegrationState,
  mapZohoRecordToCommonModel,
  recordZohoSyncResult,
  saveZohoConnection,
  summarizeImportedCrmMetrics,
} from './zohoCrmOAuth.js';
import { checkRateLimit } from '../rate-limiter.js';
import { handleDemandDiscoveryAnalyze } from './demandDiscoveryHandler.js';
import { handleCompanyProfileExtract, handleCompanyProfileList } from './companyProfileHandler.js';
import {
  handleProfitPoolWorkflowList,
  handleProfitPoolWorkflowRun,
  handleProfitPoolWorkflowStatus,
} from './profitPoolWorkflowHandler.js';
import { getSupabaseAdminConfig, isSupabaseConfigured, sbInsert, sbSelect, sbUpdate, writeAdminAuditLog } from '../supabase-admin.js';
import { toPersistenceStatus } from './persistenceStatus.js';
import {
  APEX_DEMO_COMPANY,
  APEX_DEMO_RECORDS,
  isVihanaDemoAccount,
  ManualPeriodRecord,
  sortManualHistoryChronologically,
} from './demoDataset.js';

// Ephemeral in-memory fallback store used ONLY when Supabase tables are not yet migrated in local/dev environments
const memoryManualInputs = new Map<string, ManualPeriodRecord>();
const memoryManualHistory = new Map<string, ManualPeriodRecord[]>();
const memoryExtractions = new Map<string, any[]>();
const memoryReports = new Map<string, any[]>();
const memoryVelocityHistory = new Map<string, any[]>();
const memoryProfiles = new Map<string, { fullName?: string; company?: string; jobTitle?: string; country?: string; industry?: string }>();

function upsertMemoryManualPeriod(tenantId: string, record: ManualPeriodRecord): void {
  const existing = memoryManualHistory.get(tenantId) || [];
  const key = record.reportingPeriod.trim().toLowerCase();
  const prevSamePeriod = existing.find((r) => r.reportingPeriod.trim().toLowerCase() === key);
  // Never overwrite genuine ACTUAL_DATA with DEMO_DATA
  if (record.dataClassification === 'DEMO_DATA' && prevSamePeriod && prevSamePeriod.dataClassification !== 'DEMO_DATA') {
    return;
  }
  memoryManualInputs.set(tenantId, record);
  const next = existing.filter((r) => r.reportingPeriod.trim().toLowerCase() !== key);
  next.push(record);
  memoryManualHistory.set(tenantId, sortManualHistoryChronologically(next).slice(-12));
}

export async function loadTenantManualHistory(
  tenantId: string,
  options?: { pageSize?: number; selectFn?: typeof sbSelect; forceRemote?: boolean }
): Promise<ManualPeriodRecord[]> {
  const memList = memoryManualHistory.get(tenantId) || [];
  const memLatest = memoryManualInputs.get(tenantId);
  let records: ManualPeriodRecord[] = memList.length > 0 ? [...memList] : memLatest ? [memLatest] : [];

  const pageSize = Math.min(Math.max(options?.pageSize ?? 200, 1), 1000);
  const selectImpl = options?.selectFn ?? sbSelect;

  if (options?.forceRemote || isSupabaseConfigured()) {
    const allRows: any[] = [];
    const seenIds = new Set<string>();
    let offset = 0;

    while (true) {
      const manualRes = await selectImpl<any[]>(
        'manual_input_records',
        `?user_id=eq.${encodeURIComponent(tenantId)}&order=updated_at.asc,id.asc&limit=${pageSize}&offset=${offset}`
      );
      if (!manualRes.ok) {
        throw new Error(manualRes.error || `Failed to load manual_input_records at offset ${offset} (HTTP ${manualRes.status}).`);
      }
      const page = Array.isArray(manualRes.data) ? manualRes.data : [];
      for (const row of page) {
        const rid = String(row.id);
        if (!seenIds.has(rid)) {
          seenIds.add(rid);
          allRows.push(row);
        }
      }
      if (page.length < pageSize) {
        break;
      }
      offset += pageSize;
    }

    if (allRows.length > 0) {
      const sbMapped: ManualPeriodRecord[] = allRows
        .filter((row) => row.metrics_jsonb?._kind !== 'five_velocity')
        .map((row) => ({
          id: row.id,
          reportingPeriod: row.reporting_period,
          currency: row.currency || 'USD',
          metrics: normalizeMetricRecord(row.metrics_jsonb || {}).metrics,
          updatedAt: row.updated_at,
          createdAt: row.created_at,
          status: row.status || 'CONFIRMED',
          dataClassification: row.data_classification === 'DEMO_DATA' ? 'DEMO_DATA' : 'ACTUAL_DATA',
          source: row.data_classification === 'DEMO_DATA' ? 'Demonstration Dataset' : 'Manual / Confirmed Inputs',
        }));
      if (sbMapped.length > 0) {
        records = sbMapped;
      }
    }
  }

  // Deduplicate by reportingPeriod keeping newest updatedAt, then sort chronologically (oldest -> newest)
  const byPeriod = new Map<string, ManualPeriodRecord>();
  for (const r of records) {
    const k = (r.reportingPeriod || '').trim().toLowerCase();
    const prev = byPeriod.get(k);
    if (!prev || new Date(r.updatedAt).getTime() >= new Date(prev.updatedAt).getTime()) {
      byPeriod.set(k, {
        ...r,
        metrics: normalizeMetricRecord(r.metrics || {}).metrics,
      });
    }
  }
  return sortManualHistoryChronologically(Array.from(byPeriod.values()));
}

export async function saveTenantManualPeriod(params: {
  tenantId: string;
  reportingPeriod: string;
  currency: string;
  metrics: Record<string, number>;
  status: string;
  dataClassification?: 'ACTUAL_DATA' | 'DEMO_DATA';
  companyName?: string;
}): Promise<{ record: ManualPeriodRecord; persistedToSupabase: boolean; persistenceError?: string }> {
  const nowIso = new Date().toISOString();
  const classification = params.dataClassification === 'DEMO_DATA' ? 'DEMO_DATA' : 'ACTUAL_DATA';
  const record: ManualPeriodRecord = {
    reportingPeriod: String(params.reportingPeriod).trim(),
    currency: String(params.currency || 'USD').trim().toUpperCase(),
    metrics: params.metrics,
    status: params.status === 'DRAFT' ? 'DRAFT' : 'CONFIRMED',
    updatedAt: nowIso,
    createdAt: nowIso,
    dataClassification: classification,
    companyName: params.companyName,
    source: classification === 'DEMO_DATA' ? 'Demonstration Dataset' : 'Manual / Confirmed Inputs',
  };

  upsertMemoryManualPeriod(params.tenantId, record);

  if (!isSupabaseConfigured()) {
    return { record, persistedToSupabase: false };
  }

  const existingRes = await sbSelect<any[]>(
    'manual_input_records',
    `?user_id=eq.${encodeURIComponent(params.tenantId)}&reporting_period=eq.${encodeURIComponent(record.reportingPeriod)}&limit=5`
  );
  if (existingRes.ok && Array.isArray(existingRes.data) && existingRes.data.length > 0) {
    const existingActual = existingRes.data.find((r) => r.data_classification !== 'DEMO_DATA');
    const existingDemo = existingRes.data.find((r) => r.data_classification === 'DEMO_DATA');
    // Never overwrite genuine customer ACTUAL_DATA with DEMO_DATA
    if (classification === 'DEMO_DATA' && existingActual && !existingDemo) {
      return {
        record,
        persistedToSupabase: false,
        persistenceError: 'Skipped DEMO_DATA write to preserve existing ACTUAL_DATA for this reporting period.',
      };
    }
    const targetRow = classification === 'DEMO_DATA' ? existingDemo : existingActual || existingRes.data[0];
    if (targetRow?.id) {
      const updRes = await sbUpdate(
        'manual_input_records',
        `?id=eq.${encodeURIComponent(targetRow.id)}`,
        {
          currency: record.currency,
          status: record.status,
          metrics_jsonb: record.metrics,
          data_classification: classification,
          updated_at: nowIso,
        }
      );
      return {
        record: { ...record, id: targetRow.id },
        persistedToSupabase: updRes.ok,
        persistenceError: updRes.ok ? undefined : updRes.error,
      };
    }
  }

  const insRes = await sbInsert<any[]>('manual_input_records', {
    user_id: params.tenantId,
    reporting_period: record.reportingPeriod,
    currency: record.currency,
    status: record.status,
    metrics_jsonb: record.metrics,
    data_classification: classification,
  });
  const insertedRow = Array.isArray(insRes.data) ? insRes.data[0] : insRes.data;
  return {
    record: { ...record, id: insertedRow?.id },
    persistedToSupabase: insRes.ok,
    persistenceError: insRes.ok ? undefined : insRes.error,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCorsHeaders(req, res, 'GET, POST, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const route = String(req.query.route || 'workspace-state').trim();

  const auth = await authenticateRequest(req);
  if ('error' in auth) {
    const callbackProviders: Record<string, string> = {
      'google-sheets-callback': 'google_sheets',
      'google-analytics-callback': 'google_analytics_4',
      'meta-ads-callback': 'meta_ads',
      'zoho-crm-callback': 'zoho_crm',
      'salesforce-callback': 'salesforce',
      'pipedrive-callback': 'pipedrive',
      'hubspot-callback': 'hubspot',
    };
    const callbackProvider = callbackProviders[route];
    if (callbackProvider && req.method === 'GET') {
      const errorDescription = encodeURIComponent(
        'Your ProfitMachines session expired during authorization. Please sign in and retry connecting the integration.'
      );
      const target = `${DEFAULT_APP_URLS.customer}/integrations?oauth=error&provider=${callbackProvider}&reason=session_expired&error_description=${errorDescription}`;
      return res.redirect(302, target);
    }
    return res.status(auth.status).json({ error: auth.error, code: auth.code });
  }

  const entitlements = await getUserEntitlements(auth.context.userId, auth.context.role);
  if (!entitlements.toolsAccess && !entitlements.analyticsAccess && !entitlements.adminAccess) {
    if (route === 'google-sheets-callback' && req.method === 'GET') {
      const target = `${DEFAULT_APP_URLS.customer}/integrations?oauth=error&provider=google_sheets&reason=entitlement_denied`;
      return res.redirect(302, target);
    }
    if (route === 'google-analytics-callback' && req.method === 'GET') {
      const target = `${DEFAULT_APP_URLS.customer}/integrations/marketing?oauth=error&provider=google_analytics_4&reason=entitlement_denied`;
      return res.redirect(302, target);
    }
    if (route === 'meta-ads-callback' && req.method === 'GET') {
      const target = `${DEFAULT_APP_URLS.customer}/integrations/ads-social?oauth=error&provider=meta_ads&reason=entitlement_denied`;
      return res.redirect(302, target);
    }
    if (route === 'zoho-crm-callback' && req.method === 'GET') {
      const target = `${DEFAULT_APP_URLS.customer}/integrations?oauth=error&provider=zoho_crm&reason=entitlement_denied`;
      return res.redirect(302, target);
    }
    return res.status(403).json({
      error: 'Customer Intelligence access is not enabled for this account.',
      code: 'ENTITLEMENT_DENIED',
    });
  }

  const tenantId = auth.context.userId;

  // Mutating requests require CSRF
  if (req.method !== 'GET' && !validateCsrf(req)) {
    return res.status(403).json({ error: 'Invalid or missing CSRF token.', code: 'CSRF_INVALID' });
  }

  if (route === 'profile' && (req.method === 'GET' || req.method === 'PATCH')) {
    if (req.method === 'GET') {
      let profile = memoryProfiles.get(tenantId) || {
        fullName: '',
        company: '',
        jobTitle: '',
        country: '',
        industry: '',
      };
      if (isSupabaseConfigured()) {
        const userRes = await sbSelect<any[]>(
          'platform_users',
          `?user_id=eq.${encodeURIComponent(tenantId)}&select=user_id,email,full_name,company,job_title,country,industry,created_at&limit=1`
        );
        if (userRes.ok && Array.isArray(userRes.data) && userRes.data[0]) {
          const row = userRes.data[0];
          profile = {
            fullName: row.full_name || '',
            company: row.company || '',
            jobTitle: row.job_title || '',
            country: row.country || '',
            industry: row.industry || '',
          };
        }
      }
      return res.status(200).json({ success: true, profile });
    }

    const { fullName, company, jobTitle, country, industry } = req.body || {};
    const patch: Record<string, string> = {};
    if (typeof fullName === 'string' && fullName.trim()) patch.full_name = fullName.trim().slice(0, 120);
    if (typeof company === 'string' && company.trim()) patch.company = company.trim().slice(0, 150);
    if (typeof jobTitle === 'string') patch.job_title = jobTitle.trim().slice(0, 120);
    if (typeof country === 'string') patch.country = country.trim().slice(0, 80);
    if (typeof industry === 'string') patch.industry = industry.trim().slice(0, 120);

    const prev = memoryProfiles.get(tenantId) || {};
    const updated = {
      fullName: patch.full_name ?? prev.fullName ?? '',
      company: patch.company ?? prev.company ?? '',
      jobTitle: patch.job_title ?? prev.jobTitle ?? '',
      country: patch.country ?? prev.country ?? '',
      industry: patch.industry ?? prev.industry ?? '',
    };
    memoryProfiles.set(tenantId, updated);

    if (isSupabaseConfigured() && Object.keys(patch).length > 0) {
      const updRes = await sbUpdate('platform_users', `?user_id=eq.${encodeURIComponent(tenantId)}`, {
        ...patch,
        updated_at: new Date().toISOString(),
      });
      if (!updRes.ok) {
        return res.status(updRes.status).json({ error: updRes.error || 'Failed to update company profile.' });
      }
      writeAdminAuditLog({
        eventName: 'CUSTOMER_PROFILE_UPDATED',
        actorUserId: tenantId,
        targetType: 'platform_users',
        targetId: tenantId,
        result: 'SUCCESS',
        metadata: { updatedFields: Object.keys(patch) },
      }).catch(() => {});
    }

    return res.status(200).json({ success: true, profile: updated });
  }

  if (route === 'calculate' && req.method === 'POST') {
    const rl = await checkRateLimit(`cust_calc:${tenantId}`, 80, 60);
    if (!rl.allowed) {
      return res.status(429).json({ error: 'Rate limit exceeded.', code: 'RATE_LIMITED' });
    }

    const { engineKind, toolOrModelId, inputData, inputSource, inputSourceRefs } = req.body || {};
    if (!engineKind || !toolOrModelId) {
      return res.status(400).json({ error: 'engineKind and toolOrModelId are required.' });
    }

    const execution = executeCalculation({
      tenantId,
      engineKind: engineKind as EngineKind,
      toolOrModelId: String(toolOrModelId),
      inputData: (inputData || {}) as Record<string, unknown>,
      inputSource: (inputSource || 'manual') as InputSourceType,
      inputSourceRefs: Array.isArray(inputSourceRefs) ? inputSourceRefs : [],
    });

    if (execution.executionStatus === 'DISABLED_SPEC_REVIEW') {
      return res.status(422).json(execution);
    }
    if (execution.executionStatus === 'VALIDATION_ERROR') {
      return res.status(400).json(execution);
    }

    if (isSupabaseConfigured()) {
      sbInsert('calculator_runs', {
        visitor_id: tenantId,
        calculator_name: `${execution.toolOrModelId}:${execution.name}`,
        input_parameters: execution.inputData,
        calculated_results: execution.calculationResult,
      }).catch(() => {});
    }

    let recommendations: string[] = [];
    let historyRecord: any = null;
    let persistenceStatus = toPersistenceStatus(false, 'Supabase is not configured; stored in memory fallback.');
    if (execution.engineKind === 'tool') {
      const manualRec = memoryManualInputs.get(tenantId) || null;
      const prefillCtx = await buildToolPrefillContext({
        tenantId,
        toolId: execution.toolOrModelId,
        manualRecord: manualRec,
      });
      recommendations = generateToolRecommendations(execution, prefillCtx);
      historyRecord = await saveToolExecutionHistory(execution, recommendations);
      persistenceStatus = historyRecord?.persistedToDb
        ? toPersistenceStatus(true)
        : toPersistenceStatus(false, 'Calculation stored in memory fallback.');
    } else if (execution.engineKind === 'model') {
      persistenceStatus = await saveModelExecutionHistory(execution);
    } else if (isSupabaseConfigured()) {
      try {
        const dbRes = await sbInsert('calculation_executions', {
          execution_id: execution.executionId,
          user_id: tenantId,
          engine_kind: execution.engineKind,
          tool_or_model_id: execution.toolOrModelId,
          model_version: execution.modelVersion,
          input_source: execution.inputSource,
          input_source_refs: execution.inputSourceRefs,
          data_classification: execution.dataClassification,
          input_data: execution.inputData,
          calculation_result: execution.calculationResult,
          execution_status: execution.executionStatus,
        });
        persistenceStatus = toPersistenceStatus(
          dbRes.ok,
          dbRes.error || `Database insert failed (${dbRes.status})`
        );
      } catch (err) {
        persistenceStatus = toPersistenceStatus(false, err);
      }
    }

    return res.status(200).json({
      success: true,
      execution,
      recommendations,
      historyRecord,
      ...persistenceStatus,
    });
  }

  if (route === 'tool-prefill' && req.method === 'GET') {
    const toolId = typeof req.query.toolId === 'string' ? req.query.toolId.trim() : '';
    if (!toolId) {
      return res.status(400).json({ error: 'toolId query parameter is required.' });
    }
    const requestedPeriod = typeof req.query.reportingPeriod === 'string' ? req.query.reportingPeriod.trim() : '';
    const manualHistory = await loadTenantManualHistory(tenantId);
    const matched =
      requestedPeriod && requestedPeriod !== 'Current Period'
        ? manualHistory.find((r) => r.reportingPeriod.trim().toLowerCase() === requestedPeriod.toLowerCase()) || null
        : null;
    const manualRec = matched || (manualHistory.length > 0 ? manualHistory[manualHistory.length - 1] : null);
    const [prefill, history] = await Promise.all([
      buildToolPrefillContext({ tenantId, toolId, manualRecord: manualRec }),
      listToolExecutionHistory(tenantId, toolId, 10),
    ]);
    return res.status(200).json({ success: true, prefill, history });
  }

  if (route === 'tool-history' && req.method === 'GET') {
    const toolId = typeof req.query.toolId === 'string' ? req.query.toolId.trim() : undefined;
    const history = await listToolExecutionHistory(tenantId, toolId || undefined, 25);
    return res.status(200).json({ success: true, history });
  }

  if (route === 'workspace-state' && req.method === 'GET') {
    const requestedPeriod = typeof req.query.reportingPeriod === 'string' ? req.query.reportingPeriod.trim() : '';
    const manualHistory = await loadTenantManualHistory(tenantId);
    const matchedPeriod =
      requestedPeriod && requestedPeriod !== 'Current Period'
        ? manualHistory.find((r) => r.reportingPeriod.trim().toLowerCase() === requestedPeriod.toLowerCase()) || null
        : null;
    const manualRecord = matchedPeriod || (manualHistory.length > 0 ? manualHistory[manualHistory.length - 1] : null);
    let runs: any[] = [];
    let extractions: any[] = memoryExtractions.get(tenantId) || [];
    let reports: any[] = memoryReports.get(tenantId) || [];

    if (isSupabaseConfigured()) {
      const [runsRes, extRes, repRes] = await Promise.all([
        sbSelect<any[]>('calculator_runs', `?visitor_id=eq.${encodeURIComponent(tenantId)}&order=created_at.desc&limit=25`),
        sbSelect<any[]>('document_extractions', `?user_id=eq.${encodeURIComponent(tenantId)}&order=created_at.desc&limit=20`),
        sbSelect<any[]>('customer_reports', `?user_id=eq.${encodeURIComponent(tenantId)}&order=created_at.desc&limit=20`),
      ]);
      if (runsRes.ok && Array.isArray(runsRes.data)) runs = runsRes.data;
      if (extRes.ok && Array.isArray(extRes.data)) extractions = extRes.data;
      if (repRes.ok && Array.isArray(repRes.data)) reports = repRes.data;
    }

    const [googleState, ga4State, metaAdsState, clarityState, zohoState, salesforceState, pipedriveState, hubspotState, standardModelSummary, rawEntities] = await Promise.all([
      getGoogleSheetsIntegrationState(tenantId),
      getGa4IntegrationState(tenantId),
      getMetaAdsIntegrationState(tenantId),
      getClarityIntegrationState(tenantId),
      getZohoIntegrationState(tenantId),
      getCrmIntegrationState(tenantId, 'salesforce'),
      getCrmIntegrationState(tenantId, 'pipedrive'),
      getCrmIntegrationState(tenantId, 'hubspot'),
      getStandardModelSummary(tenantId),
      listStandardEntities(tenantId),
    ]);
    const standardEntities = rawEntities.filter((e) => e.payload?.is_deleted !== true);

    const normalizedManual = manualRecord
      ? {
          ...manualRecord,
          metrics: normalizeMetricRecord(manualRecord.metrics || {}).metrics,
        }
      : null;

    const connectedSources: string[] = [];
    if (normalizedManual && Object.keys(normalizedManual.metrics).length > 0) {
      connectedSources.push('Manual / Confirmed Inputs');
    }
    if (googleState.connectionStatus === 'CONNECTED') connectedSources.push('Google Sheets');
    if (zohoState.connectionStatus === 'CONNECTED') connectedSources.push('Zoho CRM');

    const dataQuality = buildDataQualitySummary({
      metrics: normalizedManual?.metrics || {},
      updatedAt: normalizedManual?.updatedAt || null,
      connectedSources,
    });

    return res.status(200).json({
      tenantId,
      manualInput: normalizedManual,
      manualHistory,
      dataQuality,
      standardModelSummary,
      standardEntities,
      recentExecutions: runs,
      documentExtractions: extractions,
      reports,
      integrations: Object.values(PROVIDER_CATALOG).map((p) => {
        const cred = getProviderCredentialStatus(p.key);
        if (p.key === 'google_sheets') {
          const status = !cred.credentialsConfigured
            ? 'AWAITING_OAUTH_CREDENTIALS'
            : googleState.connectionStatus;
          if (p.key === 'salesforce' || p.key === 'pipedrive') {
          const st = p.key === 'salesforce' ? salesforceState : pipedriveState;
          const status = !cred.credentialsConfigured
            ? 'AWAITING_OAUTH_CREDENTIALS'
            : st.connectionStatus;
          return {
            ...p,
            credentialsConfigured: cred.credentialsConfigured,
            missingEnvVars: cred.missingEnvVars,
            connectionStatus: status,
            accountReference: st.accountReference,
            lastSuccessfulSyncAt: st.lastSuccessfulSyncAt,
            lastSyncAttemptAt: st.lastSyncAttemptAt,
            importedRecordCount: st.importedRecordCount,
            lastError: st.lastError,
            ...(p.key === 'hubspot' ? { hubspotSyncSummary: getHubSpotSyncSummary(tenantId) } : {}),
          };
        }
        return {
            ...p,
            credentialsConfigured: cred.credentialsConfigured,
            missingEnvVars: cred.missingEnvVars,
            connectionStatus: status,
            accountReference: googleState.accountReference,
            lastSuccessfulSyncAt: googleState.lastSuccessfulSyncAt,
            lastSyncAttemptAt: googleState.lastSyncAttemptAt,
            importedRecordCount: googleState.importedRecordCount,
            lastError: googleState.lastError,
          };
        }
        if (p.key === 'zoho_crm') {
          const status = !cred.credentialsConfigured
            ? 'AWAITING_OAUTH_CREDENTIALS'
            : zohoState.connectionStatus;
          if (p.key === 'salesforce' || p.key === 'pipedrive') {
          const st = p.key === 'salesforce' ? salesforceState : pipedriveState;
          const status = !cred.credentialsConfigured
            ? 'AWAITING_OAUTH_CREDENTIALS'
            : st.connectionStatus;
          return {
            ...p,
            credentialsConfigured: cred.credentialsConfigured,
            missingEnvVars: cred.missingEnvVars,
            connectionStatus: status,
            accountReference: st.accountReference,
            lastSuccessfulSyncAt: st.lastSuccessfulSyncAt,
            lastSyncAttemptAt: st.lastSyncAttemptAt,
            importedRecordCount: st.importedRecordCount,
            lastError: st.lastError,
            ...(p.key === 'hubspot' ? { hubspotSyncSummary: getHubSpotSyncSummary(tenantId) } : {}),
          };
        }
        return {
            ...p,
            credentialsConfigured: cred.credentialsConfigured,
            missingEnvVars: cred.missingEnvVars,
            connectionStatus: status,
            accountReference: zohoState.accountReference,
            lastSuccessfulSyncAt: zohoState.lastSuccessfulSyncAt,
            lastSyncAttemptAt: zohoState.lastSyncAttemptAt,
            importedRecordCount: zohoState.importedRecordCount,
            lastError: zohoState.lastError,
          };
        }
        if (p.key === 'google_analytics_4') {
          const status = !cred.credentialsConfigured
            ? 'AWAITING_OAUTH_CREDENTIALS'
            : ga4State.connectionStatus;
          return {
            ...p,
            credentialsConfigured: cred.credentialsConfigured,
            missingEnvVars: cred.missingEnvVars,
            connectionStatus: status,
            accountReference: ga4State.accountReference,
            lastSuccessfulSyncAt: ga4State.lastSuccessfulSyncAt,
            lastSyncAttemptAt: ga4State.lastSyncAttemptAt,
            importedRecordCount: ga4State.importedRecordCount,
            lastError: ga4State.lastError,
            ga4State: {
              selectedPropertyId: ga4State.selectedPropertyId,
              selectedPropertyName: ga4State.selectedPropertyName,
              timeZone: ga4State.timeZone,
              currencyCode: ga4State.currencyCode,
              webStreams: ga4State.webStreams,
              syncSummary: ga4State.syncSummary,
            },
          };
        }
        if (p.key === 'meta_ads') {
          const status = !cred.credentialsConfigured
            ? 'AWAITING_OAUTH_CREDENTIALS'
            : metaAdsState.connectionStatus;
          return {
            ...p,
            credentialsConfigured: cred.credentialsConfigured,
            missingEnvVars: cred.missingEnvVars,
            connectionStatus: status,
            accountReference: metaAdsState.accountReference,
            lastSuccessfulSyncAt: metaAdsState.lastSuccessfulSyncAt,
            lastSyncAttemptAt: metaAdsState.lastSyncAttemptAt,
            importedRecordCount: metaAdsState.importedRecordCount,
            lastError: metaAdsState.lastError,
            metaAdsState: {
              selectedAdAccountId: metaAdsState.selectedAdAccountId,
              selectedAdAccountName: metaAdsState.selectedAdAccountName,
              currency: metaAdsState.currency,
              timezoneName: metaAdsState.timezoneName,
              tokenExpiresAt: metaAdsState.tokenExpiresAt,
              syncSummary: metaAdsState.syncSummary,
            },
          };
        }
        if (p.key === 'microsoft_clarity') {
          const status = !cred.credentialsConfigured
            ? 'AWAITING_OAUTH_CREDENTIALS'
            : clarityState.connectionStatus;
          return {
            ...p,
            credentialsConfigured: cred.credentialsConfigured,
            missingEnvVars: cred.missingEnvVars,
            connectionStatus: status,
            accountReference: clarityState.accountReference,
            lastSuccessfulSyncAt: clarityState.lastSuccessfulSyncAt,
            lastSyncAttemptAt: clarityState.lastSyncAttemptAt,
            importedRecordCount: clarityState.importedRecordCount,
            lastError: clarityState.lastError,
            clarityState: {
              projectId: clarityState.projectId,
              apiRequestsUsedToday: clarityState.apiRequestsUsedToday,
              dailyRequestLimit: clarityState.dailyRequestLimit,
              syncSummary: clarityState.syncSummary,
            },
          };
        }
        if (p.key === 'salesforce' || p.key === 'pipedrive' || p.key === 'hubspot') {
          const st = p.key === 'salesforce' ? salesforceState : p.key === 'hubspot' ? hubspotState : pipedriveState;
          const status = !cred.credentialsConfigured
            ? 'AWAITING_OAUTH_CREDENTIALS'
            : st.connectionStatus;
          return {
            ...p,
            credentialsConfigured: cred.credentialsConfigured,
            missingEnvVars: cred.missingEnvVars,
            connectionStatus: status,
            accountReference: st.accountReference,
            lastSuccessfulSyncAt: st.lastSuccessfulSyncAt,
            lastSyncAttemptAt: st.lastSyncAttemptAt,
            importedRecordCount: st.importedRecordCount,
            lastError: st.lastError,
            ...(p.key === 'hubspot' ? { hubspotSyncSummary: getHubSpotSyncSummary(tenantId) } : {}),
          };
        }
        return {
          ...p,
          credentialsConfigured: cred.credentialsConfigured,
          missingEnvVars: cred.missingEnvVars,
          connectionStatus: cred.credentialsConfigured ? 'DISCONNECTED' : 'AWAITING_OAUTH_CREDENTIALS',
          lastSuccessfulSyncAt: null,
          lastSyncAttemptAt: null,
          importedRecordCount: 0,
          lastError: null,
        };
      }),
    });
  }

  if (route === 'canonical-metrics' && req.method === 'GET') {
    return res.status(200).json({
      success: true,
      metrics: CANONICAL_METRIC_DEFINITIONS,
    });
  }

  if (route === 'kpi-library' && req.method === 'GET') {
    const requestedPeriod = typeof req.query.reportingPeriod === 'string' ? req.query.reportingPeriod.trim() : '';
    const manualHistory = await loadTenantManualHistory(tenantId);
    const matched =
      requestedPeriod && requestedPeriod !== 'Current Period'
        ? manualHistory.find((r) => r.reportingPeriod.trim().toLowerCase() === requestedPeriod.toLowerCase()) || null
        : null;
    const manualRec = matched || (manualHistory.length > 0 ? manualHistory[manualHistory.length - 1] : null);
    const entityMetrics = await deriveCanonicalMetricsFromEntities(tenantId);
    const combinedMetrics = { ...entityMetrics, ...(manualRec?.metrics || {}) };
    const lib = computeKpiLibrary({
      metrics: combinedMetrics,
      reportingPeriod: manualRec?.reportingPeriod || requestedPeriod || 'Current Period',
      currency: manualRec?.currency || 'USD',
      dataSource: manualRec ? (manualRec.source || 'Workspace / Connected') : Object.keys(entityMetrics).length > 0 ? 'Connected Entities' : 'No data yet',
    });
    return res.status(200).json({ success: true, ...lib });
  }

  if (route === 'model-prefill' && req.method === 'GET') {
    const modelNumber = typeof req.query.modelNumber === 'string' ? req.query.modelNumber : '01';
    const manualHistory = await loadTenantManualHistory(tenantId);
    const manualRec = manualHistory.length > 0 ? manualHistory[manualHistory.length - 1] : null;
    const [prefill, history] = await Promise.all([
      buildModelPrefillContext({ tenantId, modelNumber, manualMetrics: manualRec?.metrics }),
      listModelExecutionHistory(tenantId, modelNumber),
    ]);
    return res.status(200).json({ success: true, prefill, history, catalog: MODEL_GOVERNANCE_CATALOG });
  }

  if (route === 'revenue-intelligence-summary' && req.method === 'GET') {
    const requestedPeriod = typeof req.query.reportingPeriod === 'string' ? req.query.reportingPeriod.trim() : '';
    const manualHistory = await loadTenantManualHistory(tenantId);
    const matched =
      requestedPeriod && requestedPeriod !== 'Current Period'
        ? manualHistory.find((r) => r.reportingPeriod.trim().toLowerCase() === requestedPeriod.toLowerCase()) || null
        : null;
    const manualRec = matched || (manualHistory.length > 0 ? manualHistory[manualHistory.length - 1] : null);
    const summary = await buildRevenueIntelligenceSummary({
      tenantId,
      manualMetrics: manualRec?.metrics || {},
      reportingPeriod: manualRec?.reportingPeriod || requestedPeriod || 'Current Period',
      currency: manualRec?.currency || 'USD',
      velocityHistory: memoryVelocityHistory.get(tenantId) || [],
    });
    return res.status(200).json({ success: true, summary });
  }

  if (route === 'role-dashboard' && req.method === 'GET') {
    const requestedRole = typeof req.query.roleKey === 'string' ? req.query.roleKey : undefined;
    const requestedPeriod = typeof req.query.reportingPeriod === 'string' ? req.query.reportingPeriod.trim() : '';
    const requestedCurrency = typeof req.query.currency === 'string' ? req.query.currency.trim().toUpperCase() : '';
    const manualHistory = await loadTenantManualHistory(tenantId);
    const matched =
      requestedPeriod && requestedPeriod !== 'Current Period'
        ? manualHistory.find((r) => r.reportingPeriod.trim().toLowerCase() === requestedPeriod.toLowerCase()) || null
        : null;
    const manualRec = matched || (manualHistory.length > 0 ? manualHistory[manualHistory.length - 1] : null);
    const payload = await buildRoleDashboardPayload({
      tenantId,
      platformRole: auth.context.role,
      requestedRole,
      manualMetrics: manualRec?.metrics || {},
      reportingPeriod: manualRec?.reportingPeriod || requestedPeriod || 'Current Period',
      currency: requestedCurrency || manualRec?.currency || 'USD',
      updatedAt: manualRec?.updatedAt || null,
      connectedSources: manualRec ? [manualRec.source || 'Manual / Confirmed Inputs'] : [],
    });
    if (!payload.authorized) {
      return res.status(403).json({ error: payload.error, allowedRoles: payload.allowedRoles, code: 'ROLE_FORBIDDEN' });
    }
    return res.status(200).json({ success: true, dashboard: payload });
  }

  if (route === 'standard-model-summary' && req.method === 'GET') {
    const summary = await getStandardModelSummary(tenantId);
    return res.status(200).json({ success: true, summary, entityTypes: STANDARD_ENTITY_TYPES });
  }

  if (route === 'standard-entities' && req.method === 'GET') {
    const rawType = typeof req.query.entityType === 'string' ? req.query.entityType.trim() : '';
    const entityType = rawType ? (rawType as StandardEntityType) : undefined;
    if (entityType && !STANDARD_ENTITY_TYPES.includes(entityType)) {
      return res.status(400).json({ error: `Unsupported entityType: ${rawType}` });
    }
    const entities = await listStandardEntities(tenantId, entityType);
    return res.status(200).json({ success: true, entities });
  }

  if (route === 'standard-entities' && req.method === 'POST') {
    const { entities } = req.body || {};
    if (!Array.isArray(entities) || entities.length === 0) {
      return res.status(400).json({ error: 'entities array is required.' });
    }
    const result = await upsertStandardEntities(tenantId, entities);
    return res.status(200).json({
      success: true,
      upsertedCount: result.upsertedCount,
      duplicateInBatchCount: result.duplicateInBatchCount,
      invalidCount: result.invalidCount,
      persistedToSupabase: result.persistedToSupabase,
      persistenceError: result.persistenceError,
      storageMode: result.storageMode,
    });
  }

  if (route === 'manual-inputs' && req.method === 'POST') {
    const { reportingPeriod, currency, metrics, status, dataClassification, companyName } = req.body || {};
    if (!reportingPeriod || !metrics || typeof metrics !== 'object') {
      return res.status(400).json({ error: 'reportingPeriod and metrics object are required.' });
    }
    const normalized = normalizeMetricRecord(metrics as Record<string, unknown>);
    if (normalized.invalidFields.length > 0) {
      return res.status(400).json({
        error: normalized.invalidFields[0].reason,
        invalidFields: normalized.invalidFields,
      });
    }

    const saved = await saveTenantManualPeriod({
      tenantId,
      reportingPeriod: String(reportingPeriod),
      currency: String(currency || 'USD'),
      metrics: normalized.metrics,
      status: status === 'DRAFT' ? 'DRAFT' : 'CONFIRMED',
      dataClassification: dataClassification === 'DEMO_DATA' ? 'DEMO_DATA' : 'ACTUAL_DATA',
      companyName: typeof companyName === 'string' ? companyName.trim() : undefined,
    });

    const manualHistory = await loadTenantManualHistory(tenantId);
    return res.status(200).json({
      success: true,
      manualInput: saved.record,
      manualHistory,
      persistedToSupabase: saved.persistedToSupabase,
    });
  }

  if (route === 'seed-demo-data' && req.method === 'POST') {
    if (!isVihanaDemoAccount(tenantId)) {
      return res.status(403).json({
        error: 'Demonstration dataset is restricted exclusively to the Vihana customer account.',
        code: 'DEMO_TENANT_FORBIDDEN',
      });
    }
    const seeded: ManualPeriodRecord[] = [];
    for (const item of APEX_DEMO_RECORDS) {
      const resSave = await saveTenantManualPeriod({
        tenantId,
        reportingPeriod: item.reportingPeriod,
        currency: item.currency,
        metrics: item.metrics,
        status: 'CONFIRMED',
        dataClassification: 'DEMO_DATA',
        companyName: APEX_DEMO_COMPANY,
      });
      seeded.push(resSave.record);
    }
    const manualHistory = await loadTenantManualHistory(tenantId);
    return res.status(200).json({
      success: true,
      tenantId,
      companyName: APEX_DEMO_COMPANY,
      seededCount: seeded.length,
      manualHistory,
    });
  }

  if (route === 'clear-demo-data' && (req.method === 'DELETE' || req.method === 'POST')) {
    if (!isVihanaDemoAccount(tenantId)) {
      return res.status(403).json({
        error: 'Demonstration cleanup is restricted exclusively to the Vihana customer account.',
        code: 'DEMO_TENANT_FORBIDDEN',
      });
    }
    const currentMem = memoryManualHistory.get(tenantId) || [];
    const remaining = currentMem.filter((r) => r.dataClassification !== 'DEMO_DATA');
    memoryManualHistory.set(tenantId, remaining);
    const latestActual = remaining.length > 0 ? remaining[remaining.length - 1] : null;
    if (latestActual) {
      memoryManualInputs.set(tenantId, latestActual);
    } else {
      memoryManualInputs.delete(tenantId);
    }

    const cfg = getSupabaseAdminConfig();
    if (cfg) {
      await fetch(
        `${cfg.url}/rest/v1/manual_input_records?user_id=eq.${encodeURIComponent(tenantId)}&data_classification=eq.DEMO_DATA`,
        {
          method: 'DELETE',
          headers: {
            apikey: cfg.serviceKey,
            Authorization: `Bearer ${cfg.serviceKey}`,
            'Content-Type': 'application/json',
          },
        }
      ).catch(() => {});
    }
    const manualHistory = await loadTenantManualHistory(tenantId);
    return res.status(200).json({ success: true, manualHistory });
  }

  if (route === 'document-extract' && req.method === 'POST') {
    const { filename, contentBase64 } = req.body || {};
    if (!filename || !contentBase64) {
      return res.status(400).json({ error: 'filename and contentBase64 are required.' });
    }
    const buffer = Buffer.from(String(contentBase64), 'base64');
    if (buffer.length > 10 * 1024 * 1024) {
      return res.status(413).json({ error: 'File exceeds 10 MB limit.' });
    }

    const summary = extractMetricsFromDocumentBuffer({ filename: String(filename), buffer });
    const extractionRecord = {
      id: uuidv4(),
      user_id: tenantId,
      filename: summary.filename,
      file_format: summary.fileFormat,
      extraction_status: 'PENDING_CONFIRMATION',
      extracted_metrics: summary.extractedMetrics,
      missing_metrics: summary.missingMetrics,
      warnings: summary.warnings,
      created_at: new Date().toISOString(),
    };

    const existing = memoryExtractions.get(tenantId) || [];
    memoryExtractions.set(tenantId, [extractionRecord, ...existing].slice(0, 20));

    let docInsertStatus = toPersistenceStatus(false, 'Supabase is not configured; stored in memory fallback.');
    if (isSupabaseConfigured()) {
      try {
        const dbRes = await sbInsert('document_extractions', {
          id: extractionRecord.id,
          user_id: tenantId,
          filename: extractionRecord.filename,
          file_format: extractionRecord.file_format,
          extraction_status: extractionRecord.extraction_status,
          extracted_metrics: extractionRecord.extracted_metrics,
          missing_metrics: extractionRecord.missing_metrics,
        });
        docInsertStatus = toPersistenceStatus(
          dbRes.ok,
          dbRes.error || `Database insert failed (${dbRes.status})`
        );
      } catch (err) {
        docInsertStatus = toPersistenceStatus(false, err);
      }
    }

    return res.status(200).json({ success: true, extraction: extractionRecord, ...docInsertStatus });
  }

  if (route === 'document-confirm' && req.method === 'POST') {
    const { extractionId, confirmedMetrics } = req.body || {};
    if (!extractionId || !confirmedMetrics || typeof confirmedMetrics !== 'object') {
      return res.status(400).json({ error: 'extractionId and confirmedMetrics are required.' });
    }

    const list = memoryExtractions.get(tenantId) || [];
    const target = list.find((e) => e.id === extractionId);
    if (target) {
      target.extraction_status = 'CONFIRMED';
      target.confirmed_metrics = confirmedMetrics;
      target.confirmed_at = new Date().toISOString();
    }

    // Merge confirmed document metrics into manualInput store using canonical keys
    const currentManual = memoryManualInputs.get(tenantId);
    const mergedRes = mergeCanonicalMetrics(currentManual?.metrics, confirmedMetrics as Record<string, unknown>);
    const merged = mergedRes.metrics;
    memoryManualInputs.set(tenantId, {
      reportingPeriod: currentManual?.reportingPeriod || 'Current Period',
      currency: currentManual?.currency || 'USD',
      metrics: merged,
      status: 'CONFIRMED',
      updatedAt: new Date().toISOString(),
    });

    let docUpdateStatus = toPersistenceStatus(false, 'Supabase is not configured; stored in memory fallback.');
    if (isSupabaseConfigured()) {
      try {
        const dbRes = await sbUpdate(
          'document_extractions',
          `?id=eq.${encodeURIComponent(String(extractionId))}&user_id=eq.${encodeURIComponent(tenantId)}`,
          {
            extraction_status: 'CONFIRMED',
            confirmed_metrics: confirmedMetrics,
            confirmed_at: new Date().toISOString(),
          }
        );
        docUpdateStatus = toPersistenceStatus(
          dbRes.ok,
          dbRes.error || `Database update failed (${dbRes.status})`
        );
      } catch (err) {
        docUpdateStatus = toPersistenceStatus(false, err);
      }
    }

    return res.status(200).json({ success: true, mergedMetrics: merged, ...docUpdateStatus });
  }

  if (route === 'google-sheets-callback' && req.method === 'GET') {
    const rawError = typeof req.query.error === 'string' ? req.query.error.trim() : '';
    const state = typeof req.query.state === 'string' ? req.query.state.trim() : '';
    const code = typeof req.query.code === 'string' ? req.query.code.trim() : '';
    const redirectBase = `${DEFAULT_APP_URLS.customer}/integrations`;

    const stateCheck = await consumeGoogleSheetsOAuthState(state, auth.context.userId, tenantId);
    if (!stateCheck.valid) {
      writeAdminAuditLog({
        eventName: 'GOOGLE_SHEETS_OAUTH_CALLBACK',
        actorUserId: tenantId,
        targetType: 'tenant_integrations',
        targetId: 'google_sheets',
        result: 'FAILURE',
        metadata: { reason: stateCheck.reason },
      }).catch(() => {});
      return res.redirect(302, `${redirectBase}?oauth=error&provider=google_sheets&reason=${encodeURIComponent(stateCheck.reason)}`);
    }

    if (rawError) {
      writeAdminAuditLog({
        eventName: 'GOOGLE_SHEETS_OAUTH_CALLBACK',
        actorUserId: tenantId,
        targetType: 'tenant_integrations',
        targetId: 'google_sheets',
        result: 'FAILURE',
        metadata: { reason: rawError.slice(0, 100) },
      }).catch(() => {});
      return res.redirect(302, `${redirectBase}?oauth=error&provider=google_sheets&reason=${encodeURIComponent(rawError)}`);
    }

    if (!code) {
      return res.redirect(302, `${redirectBase}?oauth=error&provider=google_sheets&reason=missing_code`);
    }

    const tokenRes = await exchangeGoogleAuthCode(code);
    if (!tokenRes.ok) {
      writeAdminAuditLog({
        eventName: 'GOOGLE_SHEETS_OAUTH_CALLBACK',
        actorUserId: tenantId,
        targetType: 'tenant_integrations',
        targetId: 'google_sheets',
        result: 'FAILURE',
        metadata: { reason: 'token_exchange_failed' },
      }).catch(() => {});
      return res.redirect(302, `${redirectBase}?oauth=error&provider=google_sheets&reason=token_exchange_failed`);
    }

    await saveGoogleSheetsConnection(tenantId, tokenRes.tokens, 'Google Sheets OAuth');
    writeAdminAuditLog({
      eventName: 'GOOGLE_SHEETS_CONNECTED',
      actorUserId: tenantId,
      targetType: 'tenant_integrations',
      targetId: 'google_sheets',
      result: 'SUCCESS',
      metadata: { scope: tokenRes.tokens.scope || 'spreadsheets.readonly' },
    }).catch(() => {});

    return res.redirect(302, `${redirectBase}?oauth=connected&provider=google_sheets`);
  }

  if (route === 'google-analytics-callback' && req.method === 'GET') {
    const rawError = typeof req.query.error === 'string' ? req.query.error.trim() : '';
    const state = typeof req.query.state === 'string' ? req.query.state.trim() : '';
    const code = typeof req.query.code === 'string' ? req.query.code.trim() : '';
    const redirectBase = `${DEFAULT_APP_URLS.customer}/integrations/marketing`;

    const stateCheck = await consumeGa4OAuthState(state, auth.context.userId, tenantId);
    if (!stateCheck.valid) {
      return res.redirect(302, `${redirectBase}?oauth=error&provider=google_analytics_4&reason=${encodeURIComponent(stateCheck.reason)}`);
    }
    if (rawError || !code) {
      return res.redirect(302, `${redirectBase}?oauth=error&provider=google_analytics_4&reason=${encodeURIComponent(rawError || 'missing_code')}`);
    }
    const tokenRes = await exchangeGa4AuthCode(code);
    if (!tokenRes.ok) {
      return res.redirect(302, `${redirectBase}?oauth=error&provider=google_analytics_4&reason=token_exchange_failed`);
    }
    await saveGa4Connection(tenantId, tokenRes.tokens, 'Google Analytics 4 (Select Property)');
    writeAdminAuditLog({
      eventName: 'GA4_CONNECTED',
      actorUserId: tenantId,
      targetType: 'tenant_integrations',
      targetId: 'google_analytics_4',
      result: 'SUCCESS',
    }).catch(() => {});
    return res.redirect(302, `${redirectBase}?oauth=connected&provider=google_analytics_4`);
  }

  if (route === 'meta-ads-callback' && req.method === 'GET') {
    const rawError = typeof req.query.error === 'string' ? req.query.error.trim() : '';
    const state = typeof req.query.state === 'string' ? req.query.state.trim() : '';
    const code = typeof req.query.code === 'string' ? req.query.code.trim() : '';
    const redirectBase = `${DEFAULT_APP_URLS.customer}/integrations/ads-social`;

    const stateRecord = await consumeMetaAdsOAuthState(state);
    if (!stateRecord || stateRecord.tenantId !== tenantId || stateRecord.userId !== auth.context.userId) {
      return res.redirect(302, `${redirectBase}?oauth=error&provider=meta_ads&reason=invalid_or_expired_state`);
    }
    if (rawError || !code) {
      return res.redirect(302, `${redirectBase}?oauth=error&provider=meta_ads&reason=${encodeURIComponent(rawError || 'missing_code')}`);
    }
    const tokenRes = await exchangeMetaAdsCodeForToken({ code, tenantId });
    if (!tokenRes.ok) {
      return res.redirect(302, `${redirectBase}?oauth=error&provider=meta_ads&reason=token_exchange_failed`);
    }
    writeAdminAuditLog({
      eventName: 'META_ADS_CONNECTED',
      actorUserId: tenantId,
      targetType: 'tenant_integrations',
      targetId: 'meta_ads',
      result: 'SUCCESS',
    }).catch(() => {});
    return res.redirect(302, `${redirectBase}?oauth=connected&provider=meta_ads`);
  }

  if (route === 'meta-ads-accounts' && req.method === 'GET') {
    const result = await listMetaAdAccounts(tenantId);
    if (!result.ok) {
      return res.status(result.code === 'OAUTH_RECONNECT_REQUIRED' ? 401 : 400).json({
        success: false,
        code: result.code,
        error: result.error,
      });
    }
    return res.status(200).json({ success: true, accounts: result.accounts });
  }

  if (route === 'meta-ads-select-account' && req.method === 'POST') {
    const adAccountId = typeof req.body?.adAccountId === 'string' ? req.body.adAccountId.trim() : '';
    if (!adAccountId) {
      return res.status(400).json({ success: false, error: 'adAccountId is required.' });
    }
    const result = await selectMetaAdAccount({
      tenantId,
      adAccountId,
      adAccountName: typeof req.body?.adAccountName === 'string' ? req.body.adAccountName.trim() : undefined,
      currency: typeof req.body?.currency === 'string' ? req.body.currency.trim() : null,
      timezoneName: typeof req.body?.timezoneName === 'string' ? req.body.timezoneName.trim() : null,
    });
    if (!result.ok) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.status(200).json({ success: true, metaAdsState: result.state });
  }

  if (route === 'meta-ads-sync' && req.method === 'POST') {
    const summary = await syncMetaAdsData(tenantId, {
      datePreset: typeof req.body?.datePreset === 'string' ? req.body.datePreset.trim() : undefined,
      since: typeof req.body?.since === 'string' ? req.body.since.trim() : undefined,
      until: typeof req.body?.until === 'string' ? req.body.until.trim() : undefined,
    });
    if (summary.status === 'FAILED') {
      return res.status(422).json({ success: false, summary, error: summary.error });
    }
    return res.status(200).json({ success: true, summary });
  }

  if (route === 'ga4-properties' && req.method === 'GET') {
    const result = await listGa4AccountSummaries(tenantId);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error, code: result.code });
    }
    return res.status(200).json({ success: true, properties: result.properties });
  }

  if (route === 'ga4-select-property' && req.method === 'POST') {
    const propertyId = typeof req.body?.propertyId === 'string' ? req.body.propertyId : '';
    const result = await selectGa4PropertyAndTest({ tenantId, propertyId });
    if (!result.ok) {
      return res.status(result.status).json({ success: false, error: result.error });
    }
    return res.status(200).json({ success: true, ...result });
  }

  if (route === 'ga4-sync' && req.method === 'POST') {
    const mode = req.body?.mode === 'INITIAL' ? 'INITIAL' : 'INCREMENTAL';
    const summary = await syncGa4Property({ tenantId, mode });
    if (summary.status === 'FAILED') {
      return res.status(422).json({ success: false, error: summary.error || 'GA4 sync failed.', summary });
    }
    return res.status(200).json({ success: true, summary });
  }

  if (route === 'clarity-connect' && req.method === 'POST') {
    const projectId = typeof req.body?.projectId === 'string' ? req.body.projectId : '';
    const apiToken = typeof req.body?.apiToken === 'string' ? req.body.apiToken : '';
    const numOfDays = normalizeClarityNumOfDays(req.body?.numOfDays);
    const result = await connectClarityProject({ tenantId, projectId, apiToken, numOfDays });
    if (!result.ok) {
      return res.status(result.status).json({
        success: false,
        code: result.code || 'CLARITY_CONNECT_FAILED',
        error: result.error,
      });
    }
    writeAdminAuditLog({
      eventName: 'CLARITY_CONNECTED',
      actorUserId: tenantId,
      targetType: 'tenant_integrations',
      targetId: 'microsoft_clarity',
      result: 'SUCCESS',
    }).catch(() => {});
    return res.status(200).json({
      success: true,
      projectId: result.projectId,
      persistedToSupabase: result.persistedToSupabase,
      persistenceError: result.persistenceError,
      syncSummary: result.syncSummary,
    });
  }

  if (route === 'clarity-sync' && req.method === 'POST') {
    const numOfDays = normalizeClarityNumOfDays(req.body?.numOfDays);
    const summary = await syncClarityProject({ tenantId, numOfDays });
    if (summary.status === 'FAILED') {
      return res.status(422).json({ success: false, error: summary.error || 'Microsoft Clarity sync failed.', summary });
    }
    return res.status(200).json({ success: true, summary });
  }

  if (route === 'clarity-sync-history' && req.method === 'GET') {
    const jobs = await listClaritySyncHistory(tenantId);
    return res.status(200).json({ jobs });
  }

  if (route === 'google-sheets-spreadsheets' && req.method === 'GET') {
    const pageToken = typeof req.query.pageToken === 'string' ? req.query.pageToken : undefined;
    const pageSize = typeof req.query.pageSize === 'string' ? Number(req.query.pageSize) : 20;
    const query = typeof req.query.query === 'string' ? req.query.query : undefined;
    const result = await listGoogleSpreadsheets({ tenantId, pageToken, pageSize, query });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error, code: result.code });
    }
    return res.status(200).json({
      success: true,
      spreadsheets: result.spreadsheets,
      nextPageToken: result.nextPageToken,
    });
  }

  if (route === 'google-sheets-metadata' && req.method === 'GET') {
    const spreadsheetId = typeof req.query.spreadsheetId === 'string' ? req.query.spreadsheetId : '';
    const result = await getGoogleSpreadsheetMetadata({ tenantId, spreadsheetId });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error, code: result.code });
    }
    return res.status(200).json({ success: true, ...result });
  }

  if (route === 'google-sheets-preview' && req.method === 'GET') {
    const spreadsheetId = typeof req.query.spreadsheetId === 'string' ? req.query.spreadsheetId : '';
    const sheetTitle = typeof req.query.sheetTitle === 'string' ? req.query.sheetTitle : undefined;
    const range = typeof req.query.range === 'string' ? req.query.range : undefined;
    const category = typeof req.query.category === 'string' ? (req.query.category as GoogleSheetBusinessCategory) : undefined;
    const maxRows = typeof req.query.maxRows === 'string' ? Number(req.query.maxRows) : 25;
    const result = await previewGoogleSheetRange({ tenantId, spreadsheetId, sheetTitle, range, maxRows });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error, code: result.code });
    }
    if (category) {
      const suggestedMappings = suggestMultiSheetMappings(result.headers, result.rows, category);
      const destinationFields = MULTI_SHEET_DESTINATION_FIELDS.map((f) => ({
        key: f.key,
        label: f.label,
        group: f.group,
      }));
      return res.status(200).json({
        success: true,
        ...result,
        suggestedMappings,
        destinationFields,
      });
    }
    const suggestedMappings = suggestSheetColumnMappings(result.headers, result.rows);
    const destinationFields = [
      ...CANONICAL_METRIC_DEFINITIONS.map((d) => ({
        key: d.canonicalKey,
        label: `${d.label} (${d.unit})`,
        group: 'Canonical Metric',
      })),
      ...EXTRA_SHEET_DESTINATION_FIELDS.map((f) => ({
        key: f.key,
        label: f.label,
        group: 'Business Metadata',
      })),
    ];
    return res.status(200).json({
      success: true,
      ...result,
      suggestedMappings,
      destinationFields,
    });
  }

  if (route === 'google-sheets-preview-import' && req.method === 'POST') {
    const { spreadsheetId, sheetTitle, range, columnMappings, reportingPeriod, currency, category } = req.body || {};
    if (!spreadsheetId || typeof spreadsheetId !== 'string') {
      return res.status(400).json({ error: 'spreadsheetId is required.' });
    }
    const preview = await previewGoogleSheetRange({
      tenantId,
      spreadsheetId,
      sheetTitle: typeof sheetTitle === 'string' ? sheetTitle : undefined,
      range: typeof range === 'string' ? range : undefined,
      maxRows: 100,
    });
    if (!preview.ok) {
      return res.status(preview.status).json({ error: preview.error, code: preview.code });
    }
    const validation = category
      ? validateMultiSheetImport({
          category: category as GoogleSheetBusinessCategory,
          spreadsheetId: preview.spreadsheetId,
          sheetTitle: typeof sheetTitle === 'string' ? sheetTitle : 'Default',
          headers: preview.headers,
          rows: preview.rows,
          columnMappings: columnMappings && typeof columnMappings === 'object' ? columnMappings : undefined,
          reportingPeriod: typeof reportingPeriod === 'string' ? reportingPeriod : undefined,
          currency: typeof currency === 'string' ? currency : undefined,
        })
      : validateAndPrepareSheetImport({
          headers: preview.headers,
          rows: preview.rows,
          columnMappings: columnMappings && typeof columnMappings === 'object' ? columnMappings : undefined,
          reportingPeriod: typeof reportingPeriod === 'string' ? reportingPeriod : undefined,
          currency: typeof currency === 'string' ? currency : undefined,
        });
    return res.status(200).json({
      success: true,
      spreadsheetId: preview.spreadsheetId,
      range: preview.range,
      validation,
    });
  }

  if (route === 'google-sheets-import' && req.method === 'POST') {
    const {
      spreadsheetId,
      spreadsheetName,
      sheetTitle,
      range,
      reportingPeriod,
      currency,
      columnMappings,
      customMappings,
      confirmed,
    } = req.body || {};
    if (!spreadsheetId || typeof spreadsheetId !== 'string') {
      return res.status(400).json({ error: 'spreadsheetId is required.' });
    }
    if (confirmed === false) {
      return res.status(400).json({ error: 'Customer confirmation is required before importing records.' });
    }

    const activeMappings =
      (columnMappings && typeof columnMappings === 'object' ? columnMappings : undefined) ||
      (customMappings && typeof customMappings === 'object' ? customMappings : undefined);

    const preview = await previewGoogleSheetRange({
      tenantId,
      spreadsheetId,
      sheetTitle: typeof sheetTitle === 'string' ? sheetTitle : undefined,
      range: typeof range === 'string' ? range : undefined,
      maxRows: 100,
    });
    if (!preview.ok) {
      await recordGoogleSheetsSyncJob({
        tenantId,
        spreadsheetId,
        spreadsheetName: typeof spreadsheetName === 'string' ? spreadsheetName : spreadsheetId,
        sheetTitle: typeof sheetTitle === 'string' ? sheetTitle : 'Default',
        range: typeof range === 'string' ? range : 'A1:Z100',
        status: 'FAILED',
        recordsProcessed: 0,
        recordsImported: 0,
        recordsSkipped: 0,
        recordsFailed: 0,
        errorMessage: preview.error,
        retryPayload: {
          spreadsheetId,
          spreadsheetName: typeof spreadsheetName === 'string' ? spreadsheetName : spreadsheetId,
          sheetTitle: typeof sheetTitle === 'string' ? sheetTitle : '',
          range: typeof range === 'string' ? range : 'A1:Z100',
          columnMappings: activeMappings,
          reportingPeriod: typeof reportingPeriod === 'string' ? reportingPeriod : undefined,
          currency: typeof currency === 'string' ? currency : undefined,
        },
      });
      return res.status(preview.status).json({ error: preview.error, code: preview.code });
    }

    const validation = validateAndPrepareSheetImport({
      headers: preview.headers,
      rows: preview.rows,
      columnMappings: activeMappings,
      reportingPeriod: typeof reportingPeriod === 'string' ? reportingPeriod : undefined,
      currency: typeof currency === 'string' ? currency : undefined,
    });

    if (!validation.readyToConfirm) {
      await recordGoogleSheetsSyncJob({
        tenantId,
        spreadsheetId: preview.spreadsheetId,
        spreadsheetName: typeof spreadsheetName === 'string' ? spreadsheetName : preview.spreadsheetId,
        sheetTitle: typeof sheetTitle === 'string' ? sheetTitle : 'Default',
        range: preview.range,
        status: 'FAILED',
        recordsProcessed: validation.recordsProcessed,
        recordsImported: 0,
        recordsSkipped: validation.recordsSkipped,
        recordsFailed: validation.recordsFailed,
        unmappedColumns: validation.unmappedColumns,
        errorMessage:
          validation.rowIssues[0]?.message ||
          'No numeric business metrics matched in the selected sheet range. Check column headers or field mappings.',
      });
      return res.status(422).json({
        error:
          validation.rowIssues[0]?.message ||
          'No numeric business metrics matched in the selected sheet range. Check column headers or field mappings.',
        code: 'NO_MAPPED_METRICS',
        validation,
      });
    }

    const currentManual = memoryManualInputs.get(tenantId);
    const mergedRes = mergeCanonicalMetrics(currentManual?.metrics, validation.mappedMetrics);
    const merged = mergedRes.metrics;
    const period = String(
      validation.detectedReportingPeriod || reportingPeriod || currentManual?.reportingPeriod || 'Current Period'
    );
    const curr = String(validation.detectedCurrency || currency || currentManual?.currency || 'USD');

    memoryManualInputs.set(tenantId, {
      reportingPeriod: period,
      currency: curr,
      metrics: merged,
      status: 'CONFIRMED',
      updatedAt: new Date().toISOString(),
    });

    if (isSupabaseConfigured()) {
      await sbInsert('manual_input_records', {
        user_id: tenantId,
        reporting_period: period,
        currency: curr,
        metrics_jsonb: merged,
        status: 'CONFIRMED',
        updated_at: new Date().toISOString(),
      }).catch(() => {});
    }

    if (validation.previewRows.length > 0) {
      await upsertStandardEntities(
        tenantId,
        mapSheetPreviewRowsToStandardEntities({
          spreadsheetId: preview.spreadsheetId,
          sheetTitle: typeof sheetTitle === 'string' ? sheetTitle : 'Default',
          previewRows: validation.previewRows,
          reportingPeriod: period,
          currency: curr,
        })
      );
    }

    const syncJob = await recordGoogleSheetsSyncJob({
      tenantId,
      spreadsheetId: preview.spreadsheetId,
      spreadsheetName: typeof spreadsheetName === 'string' ? spreadsheetName : preview.spreadsheetId,
      sheetTitle: typeof sheetTitle === 'string' ? sheetTitle : 'Default',
      range: preview.range,
      status: validation.recordsFailed > 0 ? 'PARTIAL' : 'SUCCESS',
      recordsProcessed: validation.recordsProcessed,
      recordsImported: validation.recordsValid,
      recordsSkipped: validation.recordsSkipped,
      recordsFailed: validation.recordsFailed,
      unmappedColumns: validation.unmappedColumns,
      retryPayload: {
        spreadsheetId: preview.spreadsheetId,
        spreadsheetName: typeof spreadsheetName === 'string' ? spreadsheetName : preview.spreadsheetId,
        sheetTitle: typeof sheetTitle === 'string' ? sheetTitle : '',
        range: preview.range,
        columnMappings: validation.mappedColumns,
        reportingPeriod: period,
        currency: curr,
      },
    });

    writeAdminAuditLog({
      eventName: 'GOOGLE_SHEETS_DATA_IMPORTED',
      actorUserId: tenantId,
      targetType: 'tenant_integrations',
      targetId: 'google_sheets',
      result: 'SUCCESS',
      metadata: {
        importedMetricKeys: Object.keys(validation.mappedMetrics),
        recordsProcessed: validation.recordsProcessed,
        recordsImported: validation.recordsValid,
        recordsSkipped: validation.recordsSkipped,
        recordsFailed: validation.recordsFailed,
      },
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      spreadsheetId: preview.spreadsheetId,
      importedMetrics: validation.mappedMetrics,
      mappedColumns: validation.mappedColumns,
      unmappedColumns: validation.unmappedColumns,
      recordsProcessed: validation.recordsProcessed,
      recordsImported: validation.recordsValid,
      recordsSkipped: validation.recordsSkipped,
      recordsFailed: validation.recordsFailed,
      duplicateCount: validation.duplicateCount,
      rowCount: validation.recordsValid,
      syncJob,
    });
  }

  if (route === 'google-sheets-sync-history' && req.method === 'GET') {
    const syncJobs = await listGoogleSheetsSyncHistory(tenantId);
    return res.status(200).json({ success: true, syncJobs });
  }

  if (route === 'google-sheets-connections' && req.method === 'GET') {
    const data = await listGoogleSheetConnections(tenantId);
    return res.status(200).json({ success: true, ...data });
  }

  if (route === 'google-sheets-connections' && req.method === 'POST') {
    const {
      id,
      connectionName,
      spreadsheetId,
      spreadsheetName,
      sheetId,
      sheetTitle,
      sheetRange,
      businessCategory,
      columnMappings,
      syncSchedule,
      sourcePrecedence,
    } = req.body || {};
    if (!connectionName || !spreadsheetId || !sheetTitle || !businessCategory) {
      return res.status(400).json({
        error: 'connectionName, spreadsheetId, sheetTitle, and businessCategory are required.',
      });
    }
    const saved = await saveGoogleSheetConnection(tenantId, {
      id: typeof id === 'string' ? id : undefined,
      connectionName: String(connectionName),
      spreadsheetId: String(spreadsheetId),
      spreadsheetName: String(spreadsheetName || spreadsheetId),
      sheetId: typeof sheetId === 'number' ? sheetId : null,
      sheetTitle: String(sheetTitle),
      sheetRange: typeof sheetRange === 'string' ? sheetRange : undefined,
      businessCategory: businessCategory as GoogleSheetBusinessCategory,
      columnMappings: columnMappings && typeof columnMappings === 'object' ? columnMappings : {},
      syncSchedule: (syncSchedule as SyncScheduleKind) || 'MANUAL',
      sourcePrecedence: typeof sourcePrecedence === 'number' ? sourcePrecedence : undefined,
    });
    return res.status(200).json({ success: true, ...saved });
  }

  if (route === 'google-sheets-connections' && req.method === 'DELETE') {
    const connectionId =
      typeof req.query.connectionId === 'string'
        ? req.query.connectionId
        : typeof req.body?.connectionId === 'string'
          ? req.body.connectionId
          : '';
    if (!connectionId) {
      return res.status(400).json({ error: 'connectionId is required.' });
    }
    const deleted = await deleteGoogleSheetConnection(tenantId, connectionId);
    return res.status(200).json({ success: true, ...deleted });
  }

  if (route === 'google-sheets-connection-sync' && req.method === 'POST') {
    const { connectionId, reportingPeriod, currency } = req.body || {};
    if (!connectionId || typeof connectionId !== 'string') {
      return res.status(400).json({ error: 'connectionId is required.' });
    }
    const { connections } = await listGoogleSheetConnections(tenantId);
    const conn = connections.find((c) => c.id === connectionId);
    if (!conn) {
      return res.status(404).json({ error: 'Google Sheet connection not found for this tenant.' });
    }
    const syncRes = await syncGoogleSheetConnection({
      tenantId,
      connection: conn,
      reportingPeriod: typeof reportingPeriod === 'string' ? reportingPeriod : undefined,
      currency: typeof currency === 'string' ? currency : undefined,
    });
    if (!syncRes.ok) {
      return res.status(syncRes.status).json({ error: syncRes.error, code: syncRes.code, validation: (syncRes as any).validation });
    }

    // Merge canonical metrics into tenant workspace without double-counting
    if (Object.keys(syncRes.mergedMetrics).length > 0) {
      const currentManual = memoryManualInputs.get(tenantId);
      const mergedRes = mergeCanonicalMetrics(currentManual?.metrics, syncRes.mergedMetrics);
      const period = String(
        syncRes.validation.detectedReportingPeriod || reportingPeriod || currentManual?.reportingPeriod || 'Current Period'
      );
      const curr = String(syncRes.validation.detectedCurrency || currency || currentManual?.currency || 'USD');
      memoryManualInputs.set(tenantId, {
        reportingPeriod: period,
        currency: curr,
        metrics: mergedRes.metrics,
        status: 'CONFIRMED',
        updatedAt: new Date().toISOString(),
      });
      if (isSupabaseConfigured()) {
        await sbInsert('manual_input_records', {
          user_id: tenantId,
          reporting_period: period,
          currency: curr,
          metrics_jsonb: mergedRes.metrics,
          status: 'CONFIRMED',
          updated_at: new Date().toISOString(),
        }).catch(() => {});
      }
    }

    return res.status(200).json({
      success: true,
      connection: syncRes.connection,
      incremental: syncRes.incremental,
      importedMetrics: syncRes.mergedMetrics,
      recordsProcessed: syncRes.validation.recordsProcessed,
      recordsImported: syncRes.validation.recordsValid,
      recordsSkipped: syncRes.validation.recordsSkipped,
      recordsFailed: syncRes.validation.recordsFailed,
      duplicateCount: syncRes.validation.duplicateCount,
      truncated: syncRes.truncated,
      rowsFetched: syncRes.rowsFetched,
      rowsAvailable: syncRes.rowsAvailable,
      maxRowsReached: syncRes.maxRowsReached,
      truncationWarning: syncRes.truncationWarning,
      syncJob: syncRes.syncJob,
    });
  }

  if (route === 'google-sheets-auto-connect' && req.method === 'POST') {
    const { spreadsheetId, reportingPeriod, currency } = req.body || {};
    if (!spreadsheetId || typeof spreadsheetId !== 'string') {
      return res.status(400).json({ error: 'spreadsheetId is required.' });
    }
    const autoRes = await autoConnectAndSyncSpreadsheet({
      tenantId,
      spreadsheetId,
      reportingPeriod: typeof reportingPeriod === 'string' ? reportingPeriod : undefined,
      currency: typeof currency === 'string' ? currency : undefined,
    });
    if (!autoRes.ok) {
      return res.status(autoRes.status).json({ error: autoRes.error, code: autoRes.code });
    }

    if (Object.keys(autoRes.mergedMetrics).length > 0) {
      const currentManual = memoryManualInputs.get(tenantId);
      const mergedRes = mergeCanonicalMetrics(currentManual?.metrics, autoRes.mergedMetrics);
      const period = String(reportingPeriod || currentManual?.reportingPeriod || 'Current Period');
      const curr = String(currency || currentManual?.currency || 'USD');
      memoryManualInputs.set(tenantId, {
        reportingPeriod: period,
        currency: curr,
        metrics: mergedRes.metrics,
        status: 'CONFIRMED',
        updatedAt: new Date().toISOString(),
      });
      if (isSupabaseConfigured()) {
        await sbInsert('manual_input_records', {
          user_id: tenantId,
          reporting_period: period,
          currency: curr,
          metrics_jsonb: mergedRes.metrics,
          status: 'CONFIRMED',
          updated_at: new Date().toISOString(),
        }).catch(() => {});
      }
    }

    writeAdminAuditLog({
      eventName: 'GOOGLE_SHEETS_AUTO_CONNECTED',
      actorUserId: tenantId,
      targetType: 'google_sheet_connections',
      targetId: autoRes.discovery.spreadsheetId,
      result: 'SUCCESS',
      metadata: {
        tabsDiscovered: autoRes.discovery.tabsDiscovered,
        detectedCategories: autoRes.discovery.detectedCategories,
        recordsImported: autoRes.totals.recordsImported,
      },
    }).catch(() => {});

    return res.status(200).json({ success: true, ...autoRes });
  }

  if (route === 'google-sheets-sync-retry' && req.method === 'POST') {
    const { jobId } = req.body || {};
    if (!jobId || typeof jobId !== 'string') {
      return res.status(400).json({ error: 'jobId is required.' });
    }
    const job = await getGoogleSheetsSyncJobById(tenantId, jobId);
    if (!job) {
      return res.status(404).json({ error: 'Sync job not found for this tenant.' });
    }
    if (!job.canRetry || !job.retryPayload) {
      return res.status(422).json({ error: 'This sync job cannot be safely retried.' });
    }

    const p = job.retryPayload;
    const preview = await previewGoogleSheetRange({
      tenantId,
      spreadsheetId: p.spreadsheetId,
      sheetTitle: p.sheetTitle || undefined,
      range: p.range || undefined,
      maxRows: 100,
    });
    if (!preview.ok) {
      const failedJob = await recordGoogleSheetsSyncJob({
        tenantId,
        spreadsheetId: p.spreadsheetId,
        spreadsheetName: p.spreadsheetName,
        sheetTitle: p.sheetTitle,
        range: p.range,
        status: 'FAILED',
        recordsProcessed: 0,
        recordsImported: 0,
        recordsSkipped: 0,
        recordsFailed: 0,
        errorMessage: preview.error,
        retryPayload: p,
      });
      return res.status(preview.status).json({ error: preview.error, syncJob: failedJob });
    }

    const validation = validateAndPrepareSheetImport({
      headers: preview.headers,
      rows: preview.rows,
      columnMappings: p.columnMappings,
      reportingPeriod: p.reportingPeriod,
      currency: p.currency,
    });

    if (!validation.readyToConfirm) {
      return res.status(422).json({ error: 'Retry validation failed: no valid metrics found.', validation });
    }

    const currentManual = memoryManualInputs.get(tenantId);
    const merged = mergeCanonicalMetrics(currentManual?.metrics, validation.mappedMetrics).metrics;
    memoryManualInputs.set(tenantId, {
      reportingPeriod: p.reportingPeriod || currentManual?.reportingPeriod || 'Current Period',
      currency: p.currency || currentManual?.currency || 'USD',
      metrics: merged,
      status: 'CONFIRMED',
      updatedAt: new Date().toISOString(),
    });

    const retriedJob = await recordGoogleSheetsSyncJob({
      tenantId,
      spreadsheetId: preview.spreadsheetId,
      spreadsheetName: p.spreadsheetName,
      sheetTitle: p.sheetTitle,
      range: preview.range,
      status: validation.recordsFailed > 0 ? 'PARTIAL' : 'SUCCESS',
      recordsProcessed: validation.recordsProcessed,
      recordsImported: validation.recordsValid,
      recordsSkipped: validation.recordsSkipped,
      recordsFailed: validation.recordsFailed,
      unmappedColumns: validation.unmappedColumns,
      retryPayload: p,
    });

    return res.status(200).json({ success: true, syncJob: retriedJob, importedMetrics: validation.mappedMetrics });
  }

  if (route === 'zoho-crm-callback' && req.method === 'GET') {
    const rawError = typeof req.query.error === 'string' ? req.query.error.trim() : '';
    const state = typeof req.query.state === 'string' ? req.query.state.trim() : '';
    const code = typeof req.query.code === 'string' ? req.query.code.trim() : '';
    const accountsServer =
      typeof req.query['accounts-server'] === 'string' ? req.query['accounts-server'].trim() : undefined;
    const location = typeof req.query.location === 'string' ? req.query.location.trim() : undefined;
    const redirectBase = `${DEFAULT_APP_URLS.customer}/integrations`;

    const stateCheck = await consumeZohoOAuthState(state, auth.context.userId, tenantId);
    if (!stateCheck.valid) {
      writeAdminAuditLog({
        eventName: 'ZOHO_CRM_OAUTH_CALLBACK',
        actorUserId: tenantId,
        targetType: 'tenant_integrations',
        targetId: 'zoho_crm',
        result: 'FAILURE',
        metadata: { reason: stateCheck.reason },
      }).catch(() => {});
      return res.redirect(
        302,
        `${redirectBase}?oauth=error&provider=zoho_crm&reason=${encodeURIComponent(stateCheck.reason)}`
      );
    }

    if (rawError) {
      writeAdminAuditLog({
        eventName: 'ZOHO_CRM_OAUTH_CALLBACK',
        actorUserId: tenantId,
        targetType: 'tenant_integrations',
        targetId: 'zoho_crm',
        result: 'FAILURE',
        metadata: { reason: rawError.slice(0, 100) },
      }).catch(() => {});
      return res.redirect(
        302,
        `${redirectBase}?oauth=error&provider=zoho_crm&reason=${encodeURIComponent(rawError)}`
      );
    }

    if (!code) {
      return res.redirect(302, `${redirectBase}?oauth=error&provider=zoho_crm&reason=missing_code`);
    }

    const tokenRes = await exchangeZohoAuthCode({ code, accountsServer, location });
    if (!tokenRes.ok) {
      writeAdminAuditLog({
        eventName: 'ZOHO_CRM_OAUTH_CALLBACK',
        actorUserId: tenantId,
        targetType: 'tenant_integrations',
        targetId: 'zoho_crm',
        result: 'FAILURE',
        metadata: { reason: 'token_exchange_failed' },
      }).catch(() => {});
      return res.redirect(
        302,
        `${redirectBase}?oauth=error&provider=zoho_crm&reason=token_exchange_failed`
      );
    }

    await saveZohoConnection(tenantId, tokenRes.tokens);
    writeAdminAuditLog({
      eventName: 'ZOHO_CRM_CONNECTED',
      actorUserId: tenantId,
      targetType: 'tenant_integrations',
      targetId: 'zoho_crm',
      result: 'SUCCESS',
      metadata: { apiDomain: tokenRes.tokens.api_domain, location: location || 'us' },
    }).catch(() => {});

    return res.redirect(302, `${redirectBase}?oauth=connected&provider=zoho_crm`);
  }

  if (route === 'zoho-crm-modules' && req.method === 'GET') {
    const result = await discoverZohoModules({ tenantId });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error, code: result.code });
    }
    return res.status(200).json({ success: true, modules: result.modules });
  }

  if (route === 'zoho-crm-fields' && req.method === 'GET') {
    const mod = typeof req.query.module === 'string' ? req.query.module : '';
    const result = await discoverZohoModuleFields({ tenantId, moduleApiName: mod });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error, code: result.code });
    }
    return res.status(200).json({ success: true, moduleApiName: result.moduleApiName, fields: result.fields });
  }

  if (route === 'zoho-crm-records' && req.method === 'GET') {
    const mod = typeof req.query.module === 'string' ? req.query.module : 'Deals';
    const page = typeof req.query.page === 'string' ? Number(req.query.page) : 1;
    const perPage = typeof req.query.perPage === 'string' ? Number(req.query.perPage) : 25;
    const result = await fetchZohoModuleRecords({ tenantId, moduleApiName: mod, page, perPage });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error, code: result.code });
    }
    const standardized = result.records.map((r: any) => mapZohoRecordToCommonModel(mod, r));
    return res.status(200).json({
      success: true,
      moduleApiName: result.moduleApiName,
      page: result.page,
      perPage: result.perPage,
      moreRecords: result.moreRecords,
      records: standardized,
    });
  }

  if (route === 'zoho-crm-import' && req.method === 'POST') {
    const { moduleApiName, page, perPage, reportingPeriod, currency } = req.body || {};
    const mod = typeof moduleApiName === 'string' && moduleApiName.trim() ? moduleApiName.trim() : 'Deals';
    const fetchRes = await fetchZohoModuleRecords({
      tenantId,
      moduleApiName: mod,
      page: Number(page || 1),
      perPage: Math.min(Math.max(Number(perPage || 100), 1), 200),
    });

    if (!fetchRes.ok) {
      await recordZohoSyncResult({
        tenantId,
        importedRecordCount: 0,
        status: 'FAILED',
        errorMessage: fetchRes.error,
      });
      return res.status(fetchRes.status).json({ error: fetchRes.error, code: fetchRes.code });
    }

    const mapped = fetchRes.records.map((r: any) => mapZohoRecordToCommonModel(mod, r));
    const { validRecords, duplicateCount, invalidCount } = deduplicateAndValidateCrmRecords(mapped);

    if (validRecords.length === 0) {
      return res.status(422).json({
        error: 'No valid CRM records found to import in the selected Zoho module page.',
        code: 'NO_VALID_RECORDS',
      });
    }

    const metrics = summarizeImportedCrmMetrics(validRecords);
    if (Object.keys(metrics).length > 0) {
      const currentManual = memoryManualInputs.get(tenantId);
      const mergedRes = mergeCanonicalMetrics(currentManual?.metrics, metrics);
      const merged = mergedRes.metrics;
      const period = String(reportingPeriod || currentManual?.reportingPeriod || 'Current Period');
      const curr = String(currency || validRecords.find((r) => r.currency)?.currency || currentManual?.currency || 'USD');

      memoryManualInputs.set(tenantId, {
        reportingPeriod: period,
        currency: curr,
        metrics: merged,
        status: 'CONFIRMED',
        updatedAt: new Date().toISOString(),
      });

      if (isSupabaseConfigured()) {
        await sbInsert('manual_input_records', {
          user_id: tenantId,
          reporting_period: period,
          currency: curr,
          metrics_jsonb: merged,
          status: 'CONFIRMED',
          updated_at: new Date().toISOString(),
        }).catch(() => {});
      }
    }

    await upsertStandardEntities(
      tenantId,
      mapZohoRecordsToStandardEntities(
        mod,
        validRecords,
        typeof reportingPeriod === 'string' ? reportingPeriod : undefined
      )
    );

    await recordZohoSyncResult({
      tenantId,
      importedRecordCount: validRecords.length,
      status: 'SUCCESS',
    });

    writeAdminAuditLog({
      eventName: 'ZOHO_CRM_DATA_IMPORTED',
      actorUserId: tenantId,
      targetType: 'tenant_integrations',
      targetId: 'zoho_crm',
      result: 'SUCCESS',
      metadata: {
        moduleApiName: mod,
        importedCount: validRecords.length,
        duplicateCount,
        invalidCount,
      },
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      moduleApiName: mod,
      importedCount: validRecords.length,
      duplicateCount,
      invalidCount,
      importedMetrics: metrics,
      standardizedRecords: validRecords,
    });
  }

  if ((route === 'salesforce-callback' || route === 'pipedrive-callback' || route === 'hubspot-callback') && req.method === 'GET') {
    const providerKey: CrmProviderKey =
      route === 'salesforce-callback' ? 'salesforce' : route === 'hubspot-callback' ? 'hubspot' : 'pipedrive';
    const rawError = typeof req.query.error === 'string' ? req.query.error.trim() : '';
    const state = typeof req.query.state === 'string' ? req.query.state.trim() : '';
    const code = typeof req.query.code === 'string' ? req.query.code.trim() : '';
    const redirectBase = `${DEFAULT_APP_URLS.customer}/integrations`;

    const stateCheck = await consumeCrmOAuthState(providerKey, state, auth.context.userId, tenantId);
    if (!stateCheck.valid) {
      return res.redirect(302, `${redirectBase}?oauth=error&provider=${providerKey}&reason=${encodeURIComponent(stateCheck.reason)}`);
    }
    if (rawError || !code) {
      return res.redirect(302, `${redirectBase}?oauth=error&provider=${providerKey}&reason=${encodeURIComponent(rawError || 'missing_code')}`);
    }
    const tokenRes = await exchangeCrmAuthCode({ providerKey, code });
    if (!tokenRes.ok) {
      return res.redirect(302, `${redirectBase}?oauth=error&provider=${providerKey}&reason=token_exchange_failed`);
    }
    await saveCrmConnection(tenantId, providerKey, tokenRes.tokens, tokenRes.accountReference);
    if (providerKey === 'hubspot') {
      await syncHubSpotAccount({ tenantId, mode: 'INITIAL' }).catch(() => null);
    }
    writeAdminAuditLog({
      eventName: `${providerKey.toUpperCase()}_CONNECTED`,
      actorUserId: tenantId,
      targetType: 'tenant_integrations',
      targetId: providerKey,
      result: 'SUCCESS',
    }).catch(() => {});
    return res.redirect(302, `${redirectBase}?oauth=connected&provider=${providerKey}`);
  }

  if (route === 'crm-records' && req.method === 'GET') {
    const rawProv = String(req.query.providerKey || 'salesforce');
    const providerKey = (rawProv === 'pipedrive' ? 'pipedrive' : rawProv === 'hubspot' ? 'hubspot' : 'salesforce') as CrmProviderKey;
    const objectName = typeof req.query.objectName === 'string' ? req.query.objectName : providerKey === 'hubspot' ? 'deals' : 'Opportunity';
    const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 25;
    const offset = typeof req.query.offset === 'string' ? Number(req.query.offset) : 0;
    const result = await fetchCrmRecordsReadOnly({ tenantId, providerKey, objectName, limit, offset });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error, code: result.code });
    }
    return res.status(200).json({ success: true, ...result });
  }

  if (route === 'crm-import' && req.method === 'POST') {
    const { providerKey, objectName, reportingPeriod } = req.body || {};
    const pKey = (providerKey === 'pipedrive' ? 'pipedrive' : providerKey === 'hubspot' ? 'hubspot' : 'salesforce') as CrmProviderKey;
    const obj = typeof objectName === 'string' && objectName ? objectName : pKey === 'salesforce' ? 'Opportunity' : 'deals';
    const fetchRes = await fetchCrmRecordsReadOnly({ tenantId, providerKey: pKey, objectName: obj, limit: 100, offset: 0 });
    if (!fetchRes.ok) {
      return res.status(fetchRes.status).json({ error: fetchRes.error, code: fetchRes.code });
    }
    const imp = await importCrmProviderRecords({
      tenantId,
      providerKey: pKey,
      objectName: obj,
      records: fetchRes.records,
      reportingPeriod: typeof reportingPeriod === 'string' ? reportingPeriod : undefined,
    });
    if (Object.keys(imp.metrics).length > 0) {
      const currentManual = memoryManualInputs.get(tenantId);
      const merged = mergeCanonicalMetrics(currentManual?.metrics, imp.metrics).metrics;
      memoryManualInputs.set(tenantId, {
        reportingPeriod: reportingPeriod || currentManual?.reportingPeriod || 'Current Period',
        currency: currentManual?.currency || 'USD',
        metrics: merged,
        status: 'CONFIRMED',
        updatedAt: new Date().toISOString(),
      });
    }
    return res.status(200).json({ success: true, ...imp });
  }

  if (route === 'hubspot-sync' && req.method === 'POST') {
    const mode = req.body?.mode === 'INITIAL' ? 'INITIAL' : 'INCREMENTAL';
    const reportingPeriod = typeof req.body?.reportingPeriod === 'string' ? req.body.reportingPeriod : null;
    const summary = await syncHubSpotAccount({ tenantId, mode, reportingPeriod });
    if (summary.status === 'FAILED') {
      return res.status(422).json({
        success: false,
        error: summary.error || 'HubSpot synchronization failed.',
        summary,
      });
    }
    return res.status(200).json({ success: true, summary });
  }

  if (route === 'integrations' && req.method === 'POST') {
    const { action, providerKey } = req.body || {};
    const key = String(providerKey || '') as IntegrationProviderKey;
    if (!PROVIDER_CATALOG[key]) {
      return res.status(400).json({ error: 'Unsupported integration provider.' });
    }

    if (action === 'connect' || action === 'reconnect') {
      const state =
        key === 'google_sheets'
          ? await createGoogleSheetsOAuthState(auth.context.userId, tenantId)
          : key === 'google_analytics_4'
            ? await createGa4OAuthState(auth.context.userId, tenantId)
            : key === 'meta_ads'
              ? await createMetaAdsOAuthState(auth.context.userId, tenantId)
              : key === 'zoho_crm'
            ? await createZohoOAuthState(auth.context.userId, tenantId)
            : key === 'salesforce' || key === 'pipedrive' || key === 'hubspot'
              ? await createCrmOAuthState(key, auth.context.userId, tenantId)
              : uuidv4();
      const authInfo = buildProviderAuthorizeUrl(key, state);
      if (!authInfo.url) {
        return res.status(422).json({
          success: false,
          code: 'OAUTH_CREDENTIALS_MISSING',
          providerKey: key,
          missingEnvVars: authInfo.missingEnvVars,
          error: `${PROVIDER_CATALOG[key].name} OAuth credentials are not configured on the server.`,
        });
      }
      return res.status(200).json({ success: true, authorizeUrl: authInfo.url });
    }

    if (action === 'disconnect' && key === 'google_sheets') {
      await disconnectGoogleSheets(tenantId);
      writeAdminAuditLog({
        eventName: 'GOOGLE_SHEETS_DISCONNECTED',
        actorUserId: tenantId,
        targetType: 'tenant_integrations',
        targetId: 'google_sheets',
        result: 'SUCCESS',
      }).catch(() => {});
      return res.status(200).json({ success: true, providerKey: key, connectionStatus: 'DISCONNECTED' });
    }

    if (action === 'disconnect' && key === 'google_analytics_4') {
      await disconnectGa4(tenantId);
      writeAdminAuditLog({
        eventName: 'GA4_DISCONNECTED',
        actorUserId: tenantId,
        targetType: 'tenant_integrations',
        targetId: 'google_analytics_4',
        result: 'SUCCESS',
      }).catch(() => {});
      return res.status(200).json({ success: true, providerKey: key, connectionStatus: 'DISCONNECTED' });
    }

    if (action === 'disconnect' && key === 'meta_ads') {
      await disconnectMetaAds(tenantId);
      writeAdminAuditLog({
        eventName: 'META_ADS_DISCONNECTED',
        actorUserId: tenantId,
        targetType: 'tenant_integrations',
        targetId: 'meta_ads',
        result: 'SUCCESS',
      }).catch(() => {});
      return res.status(200).json({ success: true, providerKey: key, connectionStatus: 'DISCONNECTED' });
    }

    if (action === 'disconnect' && key === 'microsoft_clarity') {
      await disconnectClarity(tenantId);
      writeAdminAuditLog({
        eventName: 'CLARITY_DISCONNECTED',
        actorUserId: tenantId,
        targetType: 'tenant_integrations',
        targetId: 'microsoft_clarity',
        result: 'SUCCESS',
      }).catch(() => {});
      return res.status(200).json({ success: true, providerKey: key, connectionStatus: 'DISCONNECTED' });
    }

    if (action === 'disconnect' && key === 'zoho_crm') {
      await disconnectZohoCrm(tenantId);
      writeAdminAuditLog({
        eventName: 'ZOHO_CRM_DISCONNECTED',
        actorUserId: tenantId,
        targetType: 'tenant_integrations',
        targetId: 'zoho_crm',
        result: 'SUCCESS',
      }).catch(() => {});
      return res.status(200).json({ success: true, providerKey: key, connectionStatus: 'DISCONNECTED' });
    }

    if (action === 'disconnect' && (key === 'salesforce' || key === 'pipedrive' || key === 'hubspot')) {
      await disconnectCrmProvider(tenantId, key);
      writeAdminAuditLog({
        eventName: `${key.toUpperCase()}_DISCONNECTED`,
        actorUserId: tenantId,
        targetType: 'tenant_integrations',
        targetId: key,
        result: 'SUCCESS',
      }).catch(() => {});
      return res.status(200).json({ success: true, providerKey: key, connectionStatus: 'DISCONNECTED' });
    }

    return res.status(400).json({ error: 'Unsupported integration action.' });
  }

  if (route === 'advisor' && req.method === 'POST') {
    const { question } = req.body || {};
    if (!question || typeof question !== 'string') {
      return res.status(400).json({ error: 'question string is required.' });
    }
    const manualHistory = await loadTenantManualHistory(tenantId);
    const manualRec = manualHistory.length > 0 ? manualHistory[manualHistory.length - 1] : null;
    const validatedMetrics = normalizeMetricRecord(manualRec?.metrics || {}).metrics;
    const advisorReply = runGroundedBusinessAdvisor({
      tenantId,
      question,
      validatedMetrics,
      reportingPeriod: manualRec?.reportingPeriod || 'Current Period',
      currency: manualRec?.currency || 'USD',
      updatedAt: manualRec?.updatedAt || null,
    });
    return res.status(200).json({ success: true, advisor: advisorReply });
  }

  if (route === 'advisor-history' && req.method === 'GET') {
    return res.status(200).json({ success: true, history: listAdvisorHistory(tenantId) });
  }

  if (route === 'velocity-history' && req.method === 'GET') {
    let records: any[] = memoryVelocityHistory.get(tenantId) || [];
    if (isSupabaseConfigured()) {
      const histRes = await sbSelect<any[]>(
        'manual_input_records',
        `?user_id=eq.${encodeURIComponent(tenantId)}&order=updated_at.asc&limit=50`
      );
      if (histRes.ok && Array.isArray(histRes.data)) {
        const dbVelocity = histRes.data
          .filter((r) => r.metrics_jsonb?._kind === 'five_velocity')
          .map((r) => ({ ...r.metrics_jsonb, reportingPeriod: r.reporting_period, updatedAt: r.updated_at }));
        if (dbVelocity.length > 0) records = dbVelocity;
      }
    }
    return res.status(200).json({ success: true, records });
  }

  if (route === 'velocity-parse' && req.method === 'POST') {
    const { filename, contentBase64 } = req.body || {};
    if (!filename || !contentBase64) {
      return res.status(400).json({ error: 'filename and contentBase64 are required.' });
    }
    const buffer = Buffer.from(String(contentBase64), 'base64');
    if (buffer.length > 10 * 1024 * 1024) {
      return res.status(413).json({ error: 'File exceeds 10 MB limit.' });
    }
    const periodSet = new Set<string>(
      (memoryVelocityHistory.get(tenantId) || []).map((r) => r.reportingPeriod)
    );
    if (isSupabaseConfigured()) {
      const histRes = await sbSelect<any[]>(
        'manual_input_records',
        `?user_id=eq.${encodeURIComponent(tenantId)}&select=reporting_period,metrics_jsonb`
      );
      if (histRes.ok && Array.isArray(histRes.data)) {
        for (const r of histRes.data) {
          if (r.metrics_jsonb?._kind === 'five_velocity' && r.reporting_period) {
            periodSet.add(String(r.reporting_period));
          }
        }
      }
    }
    const preview = parseVelocitySpreadsheet({
      filename: String(filename),
      buffer,
      existingPeriods: Array.from(periodSet),
    });
    return res.status(200).json({ success: true, preview });
  }

  if (route === 'velocity-confirm' && req.method === 'POST') {
    const { records, inputSource, sourceRef } = req.body || {};
    const list = Array.isArray(records) ? records : [];
    if (list.length === 0) {
      return res.status(400).json({ error: 'At least one validated velocity record is required.' });
    }

    const existing = [...(memoryVelocityHistory.get(tenantId) || [])];
    const executions: any[] = [];

    for (const rec of list) {
      const period = String(rec.reportingPeriod || '').trim();
      const historicalSeries = existing
        .filter((e) => e.reportingPeriod.toLowerCase() !== period.toLowerCase())
        .map((e) => ({
          period: e.reportingPeriod,
          traffic: e.currentVisitors ?? null,
          leads: e.currentLeads ?? null,
          mqls: e.currentMqls ?? null,
          sqls: e.currentSqls ?? null,
          salesVelocityDaily: e.dailySalesVelocity ?? null,
        }));

      const execution = executeCalculation({
        tenantId,
        engineKind: 'revenue_intelligence',
        toolOrModelId: 'rev-velocity-05',
        inputSource: (inputSource || 'manual') as InputSourceType,
        inputSourceRefs: sourceRef ? [String(sourceRef)] : ['velocity_manual_or_upload'],
        inputData: { ...rec, historicalSeries },
      });

      if (execution.executionStatus === 'VALIDATION_ERROR') {
        return res.status(400).json(execution);
      }

      const storedRecord = {
        _kind: 'five_velocity',
        ...execution.inputData,
        dailySalesVelocity: execution.calculationResult?.extra?.pipelinePerformance?.dailySalesVelocity ?? null,
        inputSource: execution.inputSource,
        updatedAt: execution.timestamp,
      };

      const idx = existing.findIndex((e) => e.reportingPeriod.toLowerCase() === period.toLowerCase());
      if (idx >= 0) existing[idx] = storedRecord;
      else existing.push(storedRecord);

      if (isSupabaseConfigured()) {
        sbInsert('manual_input_records', {
          user_id: tenantId,
          reporting_period: period,
          currency: 'USD',
          status: 'CONFIRMED',
          metrics_jsonb: storedRecord,
        }).catch(() => {});
        sbInsert('calculation_executions', {
          execution_id: execution.executionId,
          user_id: tenantId,
          engine_kind: execution.engineKind,
          tool_or_model_id: execution.toolOrModelId,
          model_version: execution.modelVersion,
          input_source: execution.inputSource,
          input_source_refs: execution.inputSourceRefs,
          data_classification: execution.dataClassification,
          input_data: execution.inputData,
          calculation_result: execution.calculationResult,
          execution_status: execution.executionStatus,
        }).catch(() => {});
      }
      executions.push(execution);
    }

    memoryVelocityHistory.set(tenantId, existing);
    return res.status(200).json({
      success: true,
      latestExecution: executions[executions.length - 1],
      history: existing,
    });
  }

  if (route === 'reports' && req.method === 'POST') {
    const { title, reportingPeriod, summaryPayload } = req.body || {};
    if (!title || !summaryPayload) {
      return res.status(400).json({ error: 'title and summaryPayload are required.' });
    }
    const report = {
      id: uuidv4(),
      user_id: tenantId,
      title: String(title),
      reporting_period: String(reportingPeriod || 'Current Period'),
      report_payload: summaryPayload,
      created_at: new Date().toISOString(),
    };
    const existing = memoryReports.get(tenantId) || [];
    memoryReports.set(tenantId, [report, ...existing].slice(0, 20));

    let persistedToSupabase = false;
    let persistenceError: string | undefined;
    if (isSupabaseConfigured()) {
      const insRes = await sbInsert('customer_reports', report);
      persistedToSupabase = insRes.ok;
      if (!insRes.ok) {
        persistenceError = insRes.error || `Supabase insert failed (${insRes.status})`;
      }
      writeAdminAuditLog({
        eventName: 'CUSTOMER_REPORT_GENERATED',
        actorUserId: tenantId,
        targetType: 'customer_report',
        targetId: report.id,
        result: insRes.ok ? 'SUCCESS' : 'PARTIAL',
        metadata: { title: report.title, persistedToSupabase },
      }).catch(() => {});
    }

    return res.status(200).json({ success: true, report, persistedToSupabase, persistenceError });
  }

  if (route === 'workflow-requests' && req.method === 'GET') {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const priority = typeof req.query.priority === 'string' ? req.query.priority : undefined;
    const rows = await listWorkRequests({ tenantId, status, priority });
    // Strip internal Jira identifiers from customer responses
    const safeRows = rows.map((r) => ({ ...r, jiraIssueId: null, jiraIssueKey: null, jiraProjectKey: null }));
    return res.status(200).json({ requests: safeRows });
  }

  if (route === 'workflow-requests' && req.method === 'POST') {
    const { title, description, category, priority, dueDate } = req.body || {};
    const result = await createWorkRequest({
      tenantId,
      userId: auth.context.userId,
      title,
      description,
      category,
      priority,
      dueDate,
    });
    if (!result.ok) return res.status(result.status).json({ error: result.error });
    const safe = { ...result.request, jiraIssueId: null, jiraIssueKey: null, jiraProjectKey: null };
    return res.status(201).json({ success: true, request: safe });
  }

  if (route === 'workflow-request-detail' && req.method === 'GET') {
    const id = typeof req.query.id === 'string' ? req.query.id : '';
    if (!id) return res.status(400).json({ error: 'Work request id is required.' });
    const detail = await getWorkRequestDetail({ id, actorScope: 'CUSTOMER', tenantId });
    if (!detail) return res.status(404).json({ error: 'Work request not found.' });
    return res.status(200).json(detail);
  }

  if (route === 'workflow-request-comment' && req.method === 'POST') {
    const { workRequestId, body } = req.body || {};
    const result = await addWorkRequestComment({
      workRequestId: String(workRequestId || ''),
      actorScope: 'CUSTOMER',
      actorUserId: auth.context.userId,
      actorRole: 'CUSTOMER',
      tenantId,
      body: String(body || ''),
      visibility: 'CUSTOMER_VISIBLE',
    });
    if (!result.ok) return res.status(result.status).json({ error: result.error });
    return res.status(201).json({ success: true, comment: result.comment });
  }

  if (route === 'workflow-request-respond' && req.method === 'POST') {
    const { workRequestId, message } = req.body || {};
    const id = String(workRequestId || '');
    const msg = String(message || '').trim();
    if (!id || !msg) return res.status(400).json({ error: 'workRequestId and message are required.' });
    const cRes = await addWorkRequestComment({
      workRequestId: id,
      actorScope: 'CUSTOMER',
      actorUserId: auth.context.userId,
      actorRole: 'CUSTOMER',
      tenantId,
      body: msg,
      visibility: 'CUSTOMER_VISIBLE',
    });
    if (!cRes.ok) return res.status(cRes.status).json({ error: cRes.error });
    const tRes = await transitionWorkRequest({
      id,
      toStatus: 'UNDER_ADMIN_REVIEW',
      actorScope: 'CUSTOMER',
      actorUserId: auth.context.userId,
      actorRole: 'CUSTOMER',
      tenantId,
      reason: 'Customer provided clarification / requested re-review.',
    });
    if (!tRes.ok) return res.status(tRes.status).json({ error: tRes.error });
    return res.status(200).json({ success: true, request: { ...tRes.request, jiraIssueId: null, jiraIssueKey: null, jiraProjectKey: null } });
  }

  if (route === 'workflow-request-attachment' && req.method === 'POST') {
    const { workRequestId, filename, mimeType, contentBase64 } = req.body || {};
    const resAtt = await addWorkRequestAttachment({
      workRequestId: String(workRequestId || ''),
      actorScope: 'CUSTOMER',
      actorUserId: auth.context.userId,
      tenantId,
      filename: String(filename || ''),
      mimeType: String(mimeType || 'application/octet-stream'),
      contentBase64: String(contentBase64 || ''),
    });
    if (!resAtt.ok) return res.status(resAtt.status).json({ error: resAtt.error });
    return res.status(201).json({ success: true, attachment: resAtt.attachment });
  }

  if (route === 'workflow-request-attachment' && req.method === 'GET') {
    const id = typeof req.query.id === 'string' ? req.query.id : '';
    const att = await getWorkRequestAttachmentForDownload({ attachmentId: id, actorScope: 'CUSTOMER', tenantId });
    if (!att) return res.status(404).json({ error: 'Attachment not found.' });
    return res.status(200).json({ attachment: att });
  }

  if (route === 'workflow-notifications' && req.method === 'GET') {
    const notifications = await listWorkflowNotifications({ recipientScope: 'CUSTOMER', tenantId });
    return res.status(200).json({ notifications });
  }

  if (route === 'workflow-notifications' && req.method === 'POST') {
    const id = String(req.body?.id || '');
    const ok = await markNotificationRead({ id, recipientScope: 'CUSTOMER', tenantId });
    return res.status(ok ? 200 : 404).json({ success: ok });
  }

  if (route === 'workflow-templates' && req.method === 'POST') {
    return res.status(403).json({ error: 'Forbidden: Customers cannot create or modify workflow templates or internal workflows.' });
  }

  if (route === 'workflow-instances' && req.method === 'GET') {
    const instances = await listWorkflowInstances({ actorScope: 'CUSTOMER', tenantId });
    const safeInstances = instances.map((inst) => ({ ...inst, jiraEpicKey: null }));
    return res.status(200).json({ instances: safeInstances });
  }

  if (route === 'workflow-instance-detail' && req.method === 'GET') {
    const id = typeof req.query.id === 'string' ? req.query.id : '';
    if (!id) return res.status(400).json({ error: 'Workflow instance id is required.' });
    const detail = await getWorkflowInstanceDetail({ instanceId: id, actorScope: 'CUSTOMER', tenantId });
    if (!detail) return res.status(404).json({ error: 'Workflow instance not found.' });
    return res.status(200).json(detail);
  }

  if (route === 'workflow-instance-task-update' && req.method === 'POST') {
    const { taskId, action, submissionPayload, note } = req.body || {};
    const result = await updateInstanceTaskProgress({
      taskId: String(taskId || ''),
      actorScope: 'CUSTOMER',
      actorUserId: auth.context.userId,
      tenantId,
      action: action || 'SUBMIT',
      submissionPayload,
      note,
    });
    if (!result.ok) return res.status(result.status).json({ error: result.error });
    const safeTask = {
      ...result.task,
      jiraIssueId: null,
      jiraIssueKey: null,
      jiraProjectKey: null,
      jiraStatus: null,
      verifiedByAdminId: null,
    };
    return res.status(200).json({ success: true, task: safeTask });
  }

  if (route === 'workflow-instance-task-evidence' && req.method === 'POST') {
    const { taskId, filename, mimeType, contentBase64 } = req.body || {};
    const evRes = await uploadInstanceTaskEvidence({
      taskId: String(taskId || ''),
      actorScope: 'CUSTOMER',
      actorUserId: auth.context.userId,
      tenantId,
      filename: String(filename || ''),
      mimeType: String(mimeType || 'application/octet-stream'),
      contentBase64: String(contentBase64 || ''),
    });
    if (!evRes.ok) return res.status(evRes.status).json({ error: evRes.error });
    return res.status(201).json({ success: true, evidence: evRes.evidence });
  }

  if (route === 'workflow-instance-task-evidence' && req.method === 'GET') {
    const taskId = typeof req.query.taskId === 'string' ? req.query.taskId : '';
    const attachmentId = typeof req.query.attachmentId === 'string' ? req.query.attachmentId : '';
    if (!taskId || !attachmentId) {
      return res.status(400).json({ error: 'taskId and attachmentId are required.' });
    }
    const evidence = await getInstanceTaskEvidenceForDownload({
      taskId,
      attachmentId,
      actorScope: 'CUSTOMER',
      tenantId,
    });
    if (!evidence) return res.status(404).json({ error: 'Evidence attachment not found.' });
    return res.status(200).json({ evidence });
  }

  if (route === 'workflow-instance-kpi-sync' && req.method === 'POST') {
    const instanceId = String(req.body?.instanceId || '').trim();
    if (!instanceId) return res.status(400).json({ error: 'instanceId is required.' });
    const manualHistory = await loadTenantManualHistory(tenantId);
    const kpiSummary = await computeWorkflowKpiMetricsForTenant({ tenantId, manualHistory });
    const snapshots = await syncWorkflowKpiSnapshots({
      instanceId,
      tenantId,
      metricValues: kpiSummary.metricValues,
    });
    if (snapshots.length === 0) {
      return res.status(404).json({ error: 'Workflow instance not found for this tenant.' });
    }
    return res.status(200).json({
      success: true,
      dataClassification: kpiSummary.dataClassification,
      derivedMetrics: kpiSummary.derivedDetails,
      snapshots,
    });
  }

  if (route === 'demand-discovery-analyze' && req.method === 'POST') {
    return handleDemandDiscoveryAnalyze(req, res, tenantId);
  }

  if (route === 'company-profile-extract' && req.method === 'POST') {
    return handleCompanyProfileExtract(req, res, tenantId);
  }

  if (route === 'company-profile-list' && req.method === 'GET') {
    return handleCompanyProfileList(req, res, tenantId);
  }

  if (route === 'profit-pool-workflow-run' && req.method === 'POST') {
    return handleProfitPoolWorkflowRun(req, res, tenantId);
  }

  if (route === 'profit-pool-workflow-list' && req.method === 'GET') {
    return handleProfitPoolWorkflowList(req, res, tenantId);
  }

  if (route === 'profit-pool-workflow-status' && req.method === 'GET') {
    return handleProfitPoolWorkflowStatus(req, res, tenantId);
  }

  return res.status(400).json({ error: `Unsupported route/method: ${req.method} ${route}` });
}

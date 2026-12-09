import type { VercelRequest, VercelResponse } from '@vercel/node';
import { v4 as uuidv4 } from 'uuid';
import { applyCorsHeaders, DEFAULT_APP_URLS } from '../app-urls.js';
import { authenticateRequest } from '../auth-middleware.js';
import { getUserEntitlements } from '../app-entitlements.js';
import { executeCalculation } from '../calculation-engine/index.js';
import type { EngineKind, InputSourceType } from '../calculation-engine/types.js';
import { validateCsrf } from '../cookies.js';
import { runGroundedBusinessAdvisor } from './advisor.js';
import { extractMetricsFromDocumentBuffer } from './documentParser.js';
import { parseVelocitySpreadsheet } from './velocityParser.js';
import {
  buildProviderAuthorizeUrl,
  getProviderCredentialStatus,
  IntegrationProviderKey,
  PROVIDER_CATALOG,
} from './providers.js';
import {
  consumeGoogleSheetsOAuthState,
  createGoogleSheetsOAuthState,
  disconnectGoogleSheets,
  exchangeGoogleAuthCode,
  extractMetricsFromSheetPreview,
  getGoogleSheetsIntegrationState,
  getGoogleSpreadsheetMetadata,
  listGoogleSpreadsheets,
  previewGoogleSheetRange,
  recordGoogleSheetsSyncResult,
  saveGoogleSheetsConnection,
} from './googleSheetsOAuth.js';
import { checkRateLimit } from '../rate-limiter.js';
import { isSupabaseConfigured, sbInsert, sbSelect, sbUpdate, writeAdminAuditLog } from '../supabase-admin.js';

// Ephemeral in-memory fallback store used ONLY when Supabase tables are not yet migrated in local/dev environments
const memoryManualInputs = new Map<string, { reportingPeriod: string; currency: string; metrics: Record<string, number>; updatedAt: string; status: string }>();
const memoryExtractions = new Map<string, any[]>();
const memoryReports = new Map<string, any[]>();
const memoryVelocityHistory = new Map<string, any[]>();
const memoryProfiles = new Map<string, { fullName?: string; company?: string; jobTitle?: string; country?: string; industry?: string }>();

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCorsHeaders(req, res, 'GET, POST, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const route = String(req.query.route || 'workspace-state').trim();

  const auth = await authenticateRequest(req);
  if ('error' in auth) {
    if (route === 'google-sheets-callback' && req.method === 'GET') {
      const target = `${DEFAULT_APP_URLS.customer}/integrations?oauth=error&provider=google_sheets&reason=session_expired`;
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

    return res.status(200).json({ success: true, execution });
  }

  if (route === 'workspace-state' && req.method === 'GET') {
    let manualRecord = memoryManualInputs.get(tenantId) || null;
    let runs: any[] = [];
    let extractions: any[] = memoryExtractions.get(tenantId) || [];
    let reports: any[] = memoryReports.get(tenantId) || [];

    if (isSupabaseConfigured()) {
      const [runsRes, manualRes, extRes, repRes] = await Promise.all([
        sbSelect<any[]>('calculator_runs', `?visitor_id=eq.${encodeURIComponent(tenantId)}&order=created_at.desc&limit=25`),
        sbSelect<any[]>('manual_input_records', `?user_id=eq.${encodeURIComponent(tenantId)}&order=updated_at.desc&limit=1`),
        sbSelect<any[]>('document_extractions', `?user_id=eq.${encodeURIComponent(tenantId)}&order=created_at.desc&limit=20`),
        sbSelect<any[]>('customer_reports', `?user_id=eq.${encodeURIComponent(tenantId)}&order=created_at.desc&limit=20`),
      ]);
      if (runsRes.ok && Array.isArray(runsRes.data)) runs = runsRes.data;
      if (manualRes.ok && Array.isArray(manualRes.data) && manualRes.data[0]) {
        const row = manualRes.data[0];
        manualRecord = {
          reportingPeriod: row.reporting_period,
          currency: row.currency,
          metrics: row.metrics_jsonb || {},
          updatedAt: row.updated_at,
          status: row.status,
        };
      }
      if (extRes.ok && Array.isArray(extRes.data)) extractions = extRes.data;
      if (repRes.ok && Array.isArray(repRes.data)) reports = repRes.data;
    }

    const googleState = await getGoogleSheetsIntegrationState(tenantId);

    return res.status(200).json({
      tenantId,
      manualInput: manualRecord,
      recentExecutions: runs,
      documentExtractions: extractions,
      reports,
      integrations: Object.values(PROVIDER_CATALOG).map((p) => {
        const cred = getProviderCredentialStatus(p.key);
        if (p.key === 'google_sheets') {
          const status = !cred.credentialsConfigured
            ? 'AWAITING_OAUTH_CREDENTIALS'
            : googleState.connectionStatus;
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

  if (route === 'manual-inputs' && req.method === 'POST') {
    const { reportingPeriod, currency, metrics, status } = req.body || {};
    if (!reportingPeriod || !metrics || typeof metrics !== 'object') {
      return res.status(400).json({ error: 'reportingPeriod and metrics object are required.' });
    }
    const cleanMetrics: Record<string, number> = {};
    for (const [k, v] of Object.entries(metrics)) {
      if (v === '' || v === null || v === undefined) continue;
      const numVal = Number(v);
      if (!Number.isFinite(numVal)) {
        return res.status(400).json({ error: `Metric "${k}" must be a valid finite number.` });
      }
      cleanMetrics[k] = numVal;
    }

    const record = {
      reportingPeriod: String(reportingPeriod),
      currency: String(currency || 'USD'),
      metrics: cleanMetrics,
      status: status === 'DRAFT' ? 'DRAFT' : 'CONFIRMED',
      updatedAt: new Date().toISOString(),
    };
    memoryManualInputs.set(tenantId, record);

    if (isSupabaseConfigured()) {
      sbInsert('manual_input_records', {
        user_id: tenantId,
        reporting_period: record.reportingPeriod,
        currency: record.currency,
        status: record.status,
        metrics_jsonb: record.metrics,
      }).catch(() => {});
    }

    return res.status(200).json({ success: true, manualInput: record });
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

    if (isSupabaseConfigured()) {
      sbInsert('document_extractions', {
        id: extractionRecord.id,
        user_id: tenantId,
        filename: extractionRecord.filename,
        file_format: extractionRecord.file_format,
        extraction_status: extractionRecord.extraction_status,
        extracted_metrics: extractionRecord.extracted_metrics,
        missing_metrics: extractionRecord.missing_metrics,
      }).catch(() => {});
    }

    return res.status(200).json({ success: true, extraction: extractionRecord });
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

    // Merge confirmed document metrics into manualInput store so dashboard can consume them with provenance
    const currentManual = memoryManualInputs.get(tenantId);
    const merged = { ...(currentManual?.metrics || {}), ...confirmedMetrics };
    memoryManualInputs.set(tenantId, {
      reportingPeriod: currentManual?.reportingPeriod || 'Current Period',
      currency: currentManual?.currency || 'USD',
      metrics: merged,
      status: 'CONFIRMED',
      updatedAt: new Date().toISOString(),
    });

    if (isSupabaseConfigured()) {
      sbUpdate('document_extractions', `?id=eq.${encodeURIComponent(String(extractionId))}&user_id=eq.${encodeURIComponent(tenantId)}`, {
        extraction_status: 'CONFIRMED',
        confirmed_metrics: confirmedMetrics,
        confirmed_at: new Date().toISOString(),
      }).catch(() => {});
    }

    return res.status(200).json({ success: true, mergedMetrics: merged });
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
    const maxRows = typeof req.query.maxRows === 'string' ? Number(req.query.maxRows) : 25;
    const result = await previewGoogleSheetRange({ tenantId, spreadsheetId, sheetTitle, range, maxRows });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error, code: result.code });
    }
    return res.status(200).json({ success: true, ...result });
  }

  if (route === 'google-sheets-import' && req.method === 'POST') {
    const { spreadsheetId, sheetTitle, range, reportingPeriod, currency, customMappings } = req.body || {};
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
      await recordGoogleSheetsSyncResult({
        tenantId,
        spreadsheetId,
        importedRecordCount: 0,
        status: 'FAILED',
        errorMessage: preview.error,
      });
      return res.status(preview.status).json({ error: preview.error, code: preview.code });
    }

    const { metrics, mappedColumns } = extractMetricsFromSheetPreview(
      preview.headers,
      preview.rows,
      customMappings && typeof customMappings === 'object' ? customMappings : undefined
    );

    if (Object.keys(metrics).length === 0) {
      return res.status(422).json({
        error: 'No numeric business metrics matched in the selected sheet range. Check column headers or field mappings.',
        code: 'NO_MAPPED_METRICS',
      });
    }

    const currentManual = memoryManualInputs.get(tenantId);
    const merged = { ...(currentManual?.metrics || {}), ...metrics };
    const period = String(reportingPeriod || currentManual?.reportingPeriod || 'Current Period');
    const curr = String(currency || currentManual?.currency || 'USD');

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

    await recordGoogleSheetsSyncResult({
      tenantId,
      spreadsheetId: preview.spreadsheetId,
      importedRecordCount: preview.rows.length,
      status: 'SUCCESS',
    });

    writeAdminAuditLog({
      eventName: 'GOOGLE_SHEETS_DATA_IMPORTED',
      actorUserId: tenantId,
      targetType: 'tenant_integrations',
      targetId: 'google_sheets',
      result: 'SUCCESS',
      metadata: { importedMetricKeys: Object.keys(metrics), rowCount: preview.rows.length },
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      spreadsheetId: preview.spreadsheetId,
      importedMetrics: metrics,
      mappedColumns,
      rowCount: preview.rows.length,
    });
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

    return res.status(400).json({ error: 'Unsupported integration action.' });
  }

  if (route === 'advisor' && req.method === 'POST') {
    const { question } = req.body || {};
    if (!question || typeof question !== 'string') {
      return res.status(400).json({ error: 'question string is required.' });
    }
    const validatedMetrics = memoryManualInputs.get(tenantId)?.metrics || {};
    const advisorReply = runGroundedBusinessAdvisor({
      tenantId,
      question,
      validatedMetrics,
    });
    return res.status(200).json({ success: true, advisor: advisorReply });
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

    if (isSupabaseConfigured()) {
      sbInsert('customer_reports', report).catch(() => {});
      writeAdminAuditLog({
        eventName: 'CUSTOMER_REPORT_GENERATED',
        actorUserId: tenantId,
        targetType: 'customer_report',
        targetId: report.id,
        result: 'SUCCESS',
        metadata: { title: report.title },
      }).catch(() => {});
    }

    return res.status(200).json({ success: true, report });
  }

  return res.status(400).json({ error: `Unsupported route/method: ${req.method} ${route}` });
}

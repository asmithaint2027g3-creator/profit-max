import assert from 'node:assert/strict';
import { saveModelExecutionHistory } from '../api/_lib/customer-handlers/kpiIntelligenceLibrary.js';
import { sanitizePersistenceError, toPersistenceStatus } from '../api/_lib/customer-handlers/persistenceStatus.js';
import { upsertStandardEntities } from '../api/_lib/customer-handlers/standardBusinessModel.js';
import { saveCrmConnection } from '../api/_lib/customer-handlers/crmConnectors.js';
import { recordGoogleSheetsSyncJob, saveGoogleSheetsConnection } from '../api/_lib/customer-handlers/googleSheetsOAuth.js';
import { recordZohoSyncResult, saveZohoConnection } from '../api/_lib/customer-handlers/zohoCrmOAuth.js';

async function run() {
  console.log('=== PERSISTENCE ERROR-HANDLING HARDENING TEST SUITE ===');

  // 1. Secret & URL redaction in sanitizePersistenceError
  const redacted = sanitizePersistenceError(
    'Bearer eyJhbGciOiJIUzI1NiJ9.secret failed at https://brgobgetcpnybaujxpwg.supabase.co/rest/v1/tenant_integrations'
  );
  assert.equal(redacted.includes('eyJhbGci'), false);
  assert.equal(redacted.includes('brgobgetcpnybaujxpwg'), false);
  assert.ok(redacted.includes('Bearer [REDACTED]'));
  assert.ok(redacted.includes('[URL_REDACTED]'));
  assert.equal(toPersistenceStatus(true).persistedToSupabase, true);
  assert.equal(toPersistenceStatus(true).storageMode, 'SUPABASE');
  console.log('PASS: Error sanitization & status mapping');

  // Preserve env
  const origUrl = process.env.SUPABASE_URL;
  const origKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const origEnc = process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY;
  const origFetch = globalThis.fetch;

  process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

  try {
    // 2. Unconfigured Supabase => persistedToSupabase: false, MEMORY_FALLBACK
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    const modelUnconf = await saveModelExecutionHistory({
      executionId: 'exec-1',
      tenantId: 't-persist-1',
      engineKind: 'model',
      toolOrModelId: 'model-01',
      name: 'Revenue Velocity',
      modelVersion: '1.0.0',
      inputData: {},
      inputSource: 'manual',
      inputSourceRefs: [],
      dataClassification: 'MODEL_ESTIMATE',
      validationResult: { valid: true, issues: [] },
      calculationResult: { primaryValue: '100', primaryNumericValue: 100, methodology: 'test', supportingKpis: [], charts: [], interpretation: '', assumptionsAndLimitations: [] },
      executionStatus: 'SUCCESS',
      timestamp: new Date().toISOString(),
    });
    assert.equal(modelUnconf.persistedToSupabase, false);
    assert.equal(modelUnconf.storageMode, 'MEMORY_FALLBACK');
    assert.ok(modelUnconf.persistenceError);

    // 3. Mocked Supabase 403 failure => persistedToSupabase: false, error reported
    process.env.SUPABASE_URL = 'https://mock-project.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-role-key';
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ message: 'permission denied for table' }), { status: 403 })) as any;

    const modelFail = await saveModelExecutionHistory({
      executionId: 'exec-2',
      tenantId: 't-persist-1',
      engineKind: 'model',
      toolOrModelId: 'model-01',
      name: 'Revenue Velocity',
      modelVersion: '1.0.0',
      inputData: {},
      inputSource: 'manual',
      inputSourceRefs: [],
      dataClassification: 'MODEL_ESTIMATE',
      validationResult: { valid: true, issues: [] },
      calculationResult: { primaryValue: '100', primaryNumericValue: 100, methodology: 'test', supportingKpis: [], charts: [], interpretation: '', assumptionsAndLimitations: [] },
      executionStatus: 'SUCCESS',
      timestamp: new Date().toISOString(),
    });
    assert.equal(modelFail.persistedToSupabase, false);
    assert.equal(modelFail.storageMode, 'MEMORY_FALLBACK');
    assert.ok(modelFail.persistenceError?.includes('permission denied'));

    const entFail = await upsertStandardEntities('t-persist-1', [
      { entityType: 'opportunities', provider: 'manual', providerRecordId: 'opp-1', payload: { deal_value: 50000 } },
    ]);
    assert.equal(entFail.persistedToSupabase, false);
    assert.equal(entFail.storageMode, 'MEMORY_FALLBACK');

    const gsFail = await saveGoogleSheetsConnection('t-persist-1', { access_token: 'gs-at' });
    assert.equal(gsFail.persistedToSupabase, false);
    const zohoFail = await saveZohoConnection('t-persist-1', { access_token: 'z-at', api_domain: 'https://www.zohoapis.com', accounts_server: 'https://accounts.zoho.com' });
    assert.equal(zohoFail.persistedToSupabase, false);
    const crmFail = await saveCrmConnection('t-persist-1', 'salesforce', { access_token: 'sf-at', instance_url: 'https://na1.salesforce.com' });
    assert.equal(crmFail.persistedToSupabase, false);
    const gsJobFail = await recordGoogleSheetsSyncJob({
      tenantId: 't-persist-1',
      spreadsheetId: 'sp1',
      spreadsheetName: 'Sheet',
      sheetTitle: 'Tab1',
      range: 'A1:Z10',
      status: 'SUCCESS',
      recordsProcessed: 1,
      recordsImported: 1,
      recordsSkipped: 0,
      recordsFailed: 0,
      unmappedColumns: [],
    });
    assert.equal(gsJobFail.persistedToSupabase, false);
    const zohoJobFail = await recordZohoSyncResult({ tenantId: 't-persist-1', importedRecordCount: 1, status: 'SUCCESS' });
    assert.equal(zohoJobFail.persistedToSupabase, false);
    console.log('PASS: Failed Supabase writes report persistedToSupabase: false honestly');

    // 4. Mocked Supabase 200/201 success => persistedToSupabase: true, SUPABASE
    globalThis.fetch = (async () => new Response(JSON.stringify([{ id: 'ok-1' }]), { status: 201 })) as any;

    const modelOk = await saveModelExecutionHistory({
      executionId: 'exec-3',
      tenantId: 't-persist-1',
      engineKind: 'model',
      toolOrModelId: 'model-01',
      name: 'Revenue Velocity',
      modelVersion: '1.0.0',
      inputData: {},
      inputSource: 'manual',
      inputSourceRefs: [],
      dataClassification: 'MODEL_ESTIMATE',
      validationResult: { valid: true, issues: [] },
      calculationResult: { primaryValue: '100', primaryNumericValue: 100, methodology: 'test', supportingKpis: [], charts: [], interpretation: '', assumptionsAndLimitations: [] },
      executionStatus: 'SUCCESS',
      timestamp: new Date().toISOString(),
    });
    assert.equal(modelOk.persistedToSupabase, true);
    assert.equal(modelOk.storageMode, 'SUPABASE');
    assert.equal(modelOk.persistenceError, undefined);

    const entOk = await upsertStandardEntities('t-persist-1', [
      { entityType: 'opportunities', provider: 'manual', providerRecordId: 'opp-2', payload: { deal_value: 75000 } },
    ]);
    assert.equal(entOk.persistedToSupabase, true);
    assert.equal(entOk.storageMode, 'SUPABASE');

    const gsOk = await saveGoogleSheetsConnection('t-persist-1', { access_token: 'gs-at' });
    assert.equal(gsOk.persistedToSupabase, true);
    const zohoOk = await saveZohoConnection('t-persist-1', { access_token: 'z-at', api_domain: 'https://www.zohoapis.com', accounts_server: 'https://accounts.zoho.com' });
    assert.equal(zohoOk.persistedToSupabase, true);
    const crmOk = await saveCrmConnection('t-persist-1', 'pipedrive', { access_token: 'pd-at', instance_url: 'https://acme.pipedrive.com' });
    assert.equal(crmOk.persistedToSupabase, true);
    const gsJobOk = await recordGoogleSheetsSyncJob({
      tenantId: 't-persist-1',
      spreadsheetId: 'sp1',
      spreadsheetName: 'Sheet',
      sheetTitle: 'Tab1',
      range: 'A1:Z10',
      status: 'SUCCESS',
      recordsProcessed: 1,
      recordsImported: 1,
      recordsSkipped: 0,
      recordsFailed: 0,
      unmappedColumns: [],
    });
    assert.equal(gsJobOk.persistedToSupabase, true);
    const zohoJobOk = await recordZohoSyncResult({ tenantId: 't-persist-1', importedRecordCount: 1, status: 'SUCCESS' });
    assert.equal(zohoJobOk.persistedToSupabase, true);
    console.log('PASS: Successful Supabase writes report persistedToSupabase: true');
  } finally {
    globalThis.fetch = origFetch;
    if (origUrl !== undefined) process.env.SUPABASE_URL = origUrl;
    else delete process.env.SUPABASE_URL;
    if (origKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = origKey;
    else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (origEnc !== undefined) process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY = origEnc;
    else delete process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY;
  }

  console.log('ALL PERSISTENCE HARDENING CHECKS PASSED.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

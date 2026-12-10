import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { clearAdvisorHistoryForTest, listAdvisorHistory, runGroundedBusinessAdvisor } from '../api/_lib/customer-handlers/advisor.js';
import {
  clearCrmConnectorsMemoryForTest,
  consumeCrmOAuthState,
  createCrmOAuthState,
  disconnectCrmProvider,
  exchangeCrmAuthCode,
  fetchCrmRecordsReadOnly,
  getCrmIntegrationState,
  getValidCrmAccessToken,
  importCrmProviderRecords,
  saveCrmConnection,
} from '../api/_lib/customer-handlers/crmConnectors.js';
import { extractMetricsFromDocumentBuffer } from '../api/_lib/customer-handlers/documentParser.js';
import {
  buildModelPrefillContext,
  clearModelHistoryMemoryForTest,
  computeKpiLibrary,
  MODEL_GOVERNANCE_CATALOG,
} from '../api/_lib/customer-handlers/kpiIntelligenceLibrary.js';
import { buildRevenueIntelligenceSummary } from '../api/_lib/customer-handlers/revenueIntelligenceEngine.js';
import { buildRoleDashboardPayload } from '../api/_lib/customer-handlers/roleDashboards.js';
import { clearStandardModelMemoryForTest, getStandardModelSummary } from '../api/_lib/customer-handlers/standardBusinessModel.js';
import customerHandler from '../api/_lib/customer-handlers/handler.js';

function makeJsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function buildMinimalZipWithDocxXml(xmlContent: string): Buffer {
  const fileNameBuf = Buffer.from('word/document.xml', 'utf8');
  const compressed = zlib.deflateRawSync(Buffer.from(xmlContent, 'utf8'));
  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(0, 6);
  header.writeUInt16LE(8, 8); // deflate
  header.writeUInt32LE(compressed.length, 18);
  header.writeUInt32LE(Buffer.byteLength(xmlContent), 22);
  header.writeUInt16LE(fileNameBuf.length, 26);
  header.writeUInt16LE(0, 28);
  return Buffer.concat([header, fileNameBuf, compressed]);
}

async function run() {
  console.log('=== PHASES 5-10 & SALESFORCE/PIPEDRIVE TEST SUITE ===');
  delete process.env.REDIS_URL;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  process.env.SALESFORCE_CLIENT_ID = 'sf-client';
  process.env.SALESFORCE_CLIENT_SECRET = 'sf-secret';
  process.env.SALESFORCE_REDIRECT_URI = 'https://profit-max-customer.vercel.app/api/customer?route=salesforce-callback';
  process.env.PIPEDRIVE_CLIENT_ID = 'pd-client';
  process.env.PIPEDRIVE_CLIENT_SECRET = 'pd-secret';
  process.env.PIPEDRIVE_REDIRECT_URI = 'https://profit-max-customer.vercel.app/api/customer?route=pipedrive-callback';

  clearStandardModelMemoryForTest();
  clearModelHistoryMemoryForTest();
  clearAdvisorHistoryForTest();
  clearCrmConnectorsMemoryForTest();

  // Phase 5: 25-Model Governance & KPI Library
  assert.equal(MODEL_GOVERNANCE_CATALOG.length, 25);
  assert.equal(MODEL_GOVERNANCE_CATALOG.filter((m) => !m.enabled).length, 7);
  const kpiRes = computeKpiLibrary({
    metrics: { totalRevenue: 600000, marketingSpend: 50000, salesSpend: 50000, newCustomers: 10, arpaMonthly: 2000, grossMargin: 80, monthlyChurn: 2 },
    reportingPeriod: 'Q4 2026',
    currency: 'USD',
    dataSource: 'Workspace',
  });
  assert.equal(kpiRes.kpis.find((k) => k.id === 'kpi-arr')?.value, 600000);
  assert.equal(kpiRes.kpis.find((k) => k.id === 'kpi-cac')?.value, 10000);
  assert.equal(kpiRes.kpis.find((k) => k.id === 'kpi-sales-velocity')?.status, 'MISSING_INPUTS');
  const m01Prefill = await buildModelPrefillContext({ tenantId: 't1', modelNumber: '01', manualMetrics: { winRate: 25 } });
  assert.equal(m01Prefill.enabled, true);
  assert.equal(m01Prefill.prefillValues.winRatePct, 25);
  console.log('PASS: Phase 5 KPI Intelligence Library & 25-Model Governance');

  // Phase 6: Revenue Intelligence Engine
  const revSum = await buildRevenueIntelligenceSummary({
    tenantId: 't1',
    manualMetrics: { totalRevenue: 500000, winRate: 15, monthlyChurn: 4 },
    reportingPeriod: 'Q4 2026',
    currency: 'USD',
  });
  assert.equal(revSum.lifecycleCoverage.length, 6);
  assert.ok(revSum.insights.length >= 2); // winRate < 20% and monthlyChurn > 3%
  assert.equal(revSum.forecasting.available, false); // missing opportunities & acv
  console.log('PASS: Phase 6 Revenue Intelligence & forecasting guard');

  // Phase 7: Role-Based Dashboards (Server-side enforcement)
  const deniedRole = await buildRoleDashboardPayload({
    tenantId: 't1',
    platformRole: 'USER',
    requestedRole: 'cfo',
  });
  assert.equal(deniedRole.authorized, false);
  const adminCfo = await buildRoleDashboardPayload({
    tenantId: 't1',
    platformRole: 'ADMIN',
    requestedRole: 'cfo',
    manualMetrics: { totalRevenue: 500000, grossMargin: 75 },
  });
  assert.equal(adminCfo.authorized, true);
  if (adminCfo.authorized) assert.equal(adminCfo.activeRole, 'cfo');
  console.log('PASS: Phase 7 Role-Based Dashboards server-side authorization');

  // Phase 8: Document Parser (DOCX XML + SHA-256 contentHash)
  const docxBuf = buildMinimalZipWithDocxXml('<w:document><w:body><w:p><w:t>Total Revenue: $420,000</w:t></w:p><w:p><w:t>Win Rate: 32%</w:t></w:p></w:body></w:document>');
  const docRes = extractMetricsFromDocumentBuffer({ filename: 'q4-summary.docx', buffer: docxBuf });
  assert.ok(docRes.contentHash.length === 64);
  assert.equal(docRes.extractedMetrics.find((m) => m.metricKey === 'totalRevenue')?.value, 420000);
  assert.equal(docRes.extractedMetrics.find((m) => m.metricKey === 'winRate')?.value, 32);
  console.log('PASS: Phase 8 DOCX extraction & SHA-256 contentHash');

  // Phase 9: Grounded AI Advisor & Tenant History
  const adv = runGroundedBusinessAdvisor({
    tenantId: 't1',
    question: 'What is our customer retention and churn trend?',
    validatedMetrics: { arpaMonthly: 1500, grossMargin: 80, monthlyChurn: 4 },
    reportingPeriod: 'Q4 2026',
  });
  assert.equal(adv.aiEngineMode, 'DETERMINISTIC_GROUNDED_ENGINE');
  assert.ok(adv.structuredRecommendations.length >= 1);
  assert.equal(listAdvisorHistory('t1').length, 1);
  assert.equal(listAdvisorHistory('t2').length, 0);
  console.log('PASS: Phase 9 Grounded Advisor & tenant history isolation');

  // Final Stage: Salesforce & Pipedrive OAuth, Refresh, Records, Import & Revocation
  const sfState = await createCrmOAuthState('salesforce', 'u1', 't1');
  assert.equal((await consumeCrmOAuthState('salesforce', sfState, 'u1', 't1')).valid, true);
  assert.equal((await consumeCrmOAuthState('salesforce', sfState, 'u1', 't1')).valid, false); // replay blocked

  const sfTok = await exchangeCrmAuthCode({
    providerKey: 'salesforce',
    code: 'sf-code',
    fetchImpl: async () => makeJsonResponse(200, { access_token: 'sf-at', refresh_token: 'sf-rt', instance_url: 'https://na1.salesforce.com' }),
  });
  assert.equal(sfTok.ok, true);
  if (sfTok.ok) await saveCrmConnection('t1', 'salesforce', sfTok.tokens);

  const sfRecs = await fetchCrmRecordsReadOnly({
    tenantId: 't1',
    providerKey: 'salesforce',
    objectName: 'Opportunity',
    fetchImpl: async () => makeJsonResponse(200, { done: true, records: [{ Id: '0061', Amount: 75000, StageName: 'Closed Won', IsClosed: true, IsWon: true }] }),
  });
  assert.equal(sfRecs.ok, true);
  if (sfRecs.ok) {
    const imp = await importCrmProviderRecords({ tenantId: 't1', providerKey: 'salesforce', objectName: 'Opportunity', records: sfRecs.records });
    assert.equal(imp.importedCount, 1);
    assert.equal(imp.metrics.total_revenue, 75000);
  }
  assert.equal((await getStandardModelSummary('t1')).countsByEntity.opportunities, 1);

  // Pipedrive token refresh + disconnect
  const pdTok = await exchangeCrmAuthCode({
    providerKey: 'pipedrive',
    code: 'pd-code',
    fetchImpl: async () => makeJsonResponse(200, { access_token: 'pd-at', refresh_token: 'pd-rt', expires_in: 3600, api_domain: 'https://acme.pipedrive.com' }),
  });
  assert.equal(pdTok.ok, true);
  if (pdTok.ok) {
    await saveCrmConnection('t1', 'pipedrive', { ...pdTok.tokens, expiry_date: Date.now() - 5000 });
  }
  const pdFresh = await getValidCrmAccessToken('t1', 'pipedrive', async () =>
    makeJsonResponse(200, { access_token: 'pd-at-fresh', expires_in: 3600 })
  );
  assert.equal(pdFresh.ok, true);
  await disconnectCrmProvider('t1', 'salesforce', async () => makeJsonResponse(200, {}));
  assert.equal((await getCrmIntegrationState('t1', 'salesforce')).connectionStatus, 'DISCONNECTED');

  // Expired-session OAuth callbacks for Salesforce and Pipedrive must 302 redirect safely
  for (const [cbRoute, expectedProvider] of [
    ['salesforce-callback', 'salesforce'],
    ['pipedrive-callback', 'pipedrive'],
  ] as const) {
    let capturedStatus = 0;
    let capturedLocation = '';
    const mockReq: any = {
      method: 'GET',
      query: { route: cbRoute, code: 'sensitive-auth-code-999', state: 'sensitive-state-888' },
      headers: {},
    };
    const mockRes: any = {
      setHeader: () => mockRes,
      status: (s: number) => {
        capturedStatus = s;
        return mockRes;
      },
      json: () => mockRes,
      end: () => mockRes,
      redirect: (s: number, url: string) => {
        capturedStatus = s;
        capturedLocation = url;
        return mockRes;
      },
    };
    await customerHandler(mockReq, mockRes);
    assert.equal(capturedStatus, 302);
    const parsedUrl = new URL(capturedLocation);
    assert.equal(parsedUrl.pathname, '/integrations');
    assert.equal(parsedUrl.searchParams.get('oauth'), 'error');
    assert.equal(parsedUrl.searchParams.get('provider'), expectedProvider);
    assert.equal(parsedUrl.searchParams.get('reason'), 'session_expired');
    assert.ok((parsedUrl.searchParams.get('error_description') || '').length > 10);
    assert.equal(capturedLocation.includes('sensitive-auth-code-999'), false);
    assert.equal(capturedLocation.includes('sensitive-state-888'), false);
    assert.equal(capturedLocation.includes('access_token'), false);
  }
  console.log('PASS: Final Stage Salesforce & Pipedrive OAuth, records, import, expired-session & revocation');

  console.log('ALL PHASES 5-10 & CRM CONNECTOR CHECKS PASSED.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

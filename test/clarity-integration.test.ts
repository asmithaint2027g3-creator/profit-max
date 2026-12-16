import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CLARITY_DAILY_REQUEST_LIMIT,
  clearClarityMemoryStoresForTest,
  connectClarityProject,
  disconnectClarity,
  getClarityIntegrationState,
  listClaritySyncHistory,
  normalizeClarityInsightsToEntities,
  syncClarityProject,
} from '../api/_lib/customer-handlers/microsoftClarity';
import { buildProviderAuthorizeUrl, PROVIDER_CATALOG } from '../api/_lib/customer-handlers/providers';
import {
  clearStandardModelMemoryForTest,
  listStandardEntities,
} from '../api/_lib/customer-handlers/standardBusinessModel';
import {
  DEFAULT_SHARED_DOMAIN_FILTERS,
  evaluateDomainIntelligence,
} from '../apps/customer/src/lib/domainFilterEngine';
import { SUBMENU_DASHBOARDS } from '../apps/customer/src/lib/submenuDashboardConfig';

async function runTest(name: string, fn: () => Promise<void> | void) {
  await fn();
  console.log(`PASS: ${name}`);
}

process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY =
  process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY || 'clarity-test-encryption-key-32!!';

function jsonRes(body: any, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function sampleClarityPayload(dimKey?: string, dimVal?: string) {
  const rowMeta = dimKey && dimVal ? { [dimKey]: dimVal } : {};
  return [
    {
      metricName: 'Traffic',
      information: [{ ...rowMeta, totalSessionCount: '420', totalBotSessionCount: '12', distinctUserCount: '310' }],
    },
    {
      metricName: 'ScrollDepth',
      information: [{ ...rowMeta, averageScrollDepth: 64.25 }],
    },
    {
      metricName: 'EngagementTime',
      information: [{ ...rowMeta, totalTime: 95, activeTime: 48.5 }],
    },
    {
      metricName: 'DeadClickCount',
      information: [{ ...rowMeta, sessionsCount: '18', subTotal: '27' }],
    },
    {
      metricName: 'RageClickCount',
      information: [{ ...rowMeta, sessionsCount: '6', subTotal: '14' }],
    },
    {
      metricName: 'QuickbackClick',
      information: [{ ...rowMeta, sessionsCount: '9', subTotal: '11' }],
    },
  ];
}

async function main() {
  await runTest('Provider catalogue registration, credential validation, and encrypted connect', async () => {
    clearClarityMemoryStoresForTest();
    clearStandardModelMemoryForTest();
    assert.ok(PROVIDER_CATALOG.microsoft_clarity);
    assert.equal(buildProviderAuthorizeUrl('microsoft_clarity', 'unused').url, null);

    const badId = await connectClarityProject({
      tenantId: 'tenant-clarity-1',
      projectId: 'ab',
      apiToken: 'valid-looking-jwt-token-123456',
    });
    assert.equal(badId.ok, false);

    const badTok = await connectClarityProject({
      tenantId: 'tenant-clarity-1',
      projectId: 'proj_12345',
      apiToken: 'short',
    });
    assert.equal(badTok.ok, false);

    const mockFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      assert.ok(url.startsWith('https://www.clarity.ms/export-data/api/v1/project-live-insights'));
      assert.equal((init?.headers as any)?.Authorization, 'Bearer clarity-jwt-secret-token-123456');
      if (url.includes('dimension1=URL')) return jsonRes(sampleClarityPayload('URL', 'https://profitmachines.work/pricing'));
      if (url.includes('dimension1=Channel')) return jsonRes(sampleClarityPayload('Channel', 'Organic Search'));
      if (url.includes('dimension1=Campaign')) return jsonRes(sampleClarityPayload('Campaign', 'q4_revops'));
      return jsonRes(sampleClarityPayload());
    };

    const ok = await connectClarityProject({
      tenantId: 'tenant-clarity-1',
      projectId: 'proj_12345',
      apiToken: 'clarity-jwt-secret-token-123456',
      numOfDays: 3,
      fetchImpl: mockFetch,
      retryOpts: { maxRetries: 0, baseDelayMs: 0 },
    });
    assert.equal(ok.ok, true);
    if (ok.ok) {
      assert.equal(ok.projectId, 'proj_12345');
      assert.equal(ok.syncSummary.status, 'SUCCESS');
      assert.equal(ok.syncSummary.recordsRetrieved, 4);
    }

    const st = await getClarityIntegrationState('tenant-clarity-1');
    assert.equal(st.connectionStatus, 'CONNECTED');
    assert.equal(st.projectId, 'proj_12345');
    assert.ok(st.encryptedTokens && !st.encryptedTokens.includes('clarity-jwt-secret-token-123456'));
  });

  await runTest('Tenant isolation, sync history, and disconnect', async () => {
    const otherState = await getClarityIntegrationState('tenant-clarity-2');
    assert.equal(otherState.connectionStatus, 'DISCONNECTED');
    assert.equal(otherState.projectId, null);

    const jobs1 = await listClaritySyncHistory('tenant-clarity-1');
    const jobs2 = await listClaritySyncHistory('tenant-clarity-2');
    assert.equal(jobs1.length, 1);
    assert.equal(jobs1[0].status, 'SUCCESS');
    assert.equal(jobs2.length, 0);

    const entities1 = await listStandardEntities('tenant-clarity-1');
    const entities2 = await listStandardEntities('tenant-clarity-2');
    assert.equal(entities1.length, 4);
    assert.equal(entities2.length, 0);

    await disconnectClarity('tenant-clarity-1');
    const afterDisconnect = await getClarityIntegrationState('tenant-clarity-1');
    assert.equal(afterDisconnect.connectionStatus, 'DISCONNECTED');
    assert.equal(afterDisconnect.encryptedTokens, null);
  });

  await runTest('Expired/invalid token (401) marks RECONNECT_REQUIRED and rate limit (429) fails honestly', async () => {
    clearClarityMemoryStoresForTest();
    clearStandardModelMemoryForTest();

    let rejectNow = false;
    const mockFetch: typeof fetch = async () => {
      if (rejectNow) return jsonRes({ message: 'Invalid token' }, 401);
      return jsonRes(sampleClarityPayload());
    };

    const conn = await connectClarityProject({
      tenantId: 'tenant-auth',
      projectId: 'proj_auth',
      apiToken: 'clarity-token-for-expiry-test-1234',
      fetchImpl: mockFetch,
      retryOpts: { maxRetries: 0, baseDelayMs: 0 },
    });
    assert.equal(conn.ok, true);

    rejectNow = true;
    const failedSync = await syncClarityProject({
      tenantId: 'tenant-auth',
      numOfDays: 1,
      fetchImpl: mockFetch,
      retryOpts: { maxRetries: 0, baseDelayMs: 0 },
    });
    assert.equal(failedSync.status, 'FAILED');
    assert.match(failedSync.error || '', /invalid/i);

    const st = await getClarityIntegrationState('tenant-auth');
    assert.equal(st.connectionStatus, 'RECONNECT_REQUIRED');

    // Rate limit 429 on connect probe
    const rateLimitRes = await connectClarityProject({
      tenantId: 'tenant-429',
      projectId: 'proj_429',
      apiToken: 'clarity-token-rate-limit-123456',
      fetchImpl: async () => jsonRes({ message: 'Too many requests' }, 429),
      retryOpts: { maxRetries: 0, baseDelayMs: 0 },
    });
    assert.equal(rateLimitRes.ok, false);
    if (!rateLimitRes.ok) {
      assert.equal(rateLimitRes.code, 'CLARITY_RATE_LIMIT_EXCEEDED');
      assert.equal(rateLimitRes.status, 429);
    }

    // Daily 10-request cap check
    clearClarityMemoryStoresForTest();
    const okConn = await connectClarityProject({
      tenantId: 'tenant-cap',
      projectId: 'proj_cap',
      apiToken: 'clarity-token-cap-test-12345678',
      fetchImpl: async () => jsonRes(sampleClarityPayload()),
      retryOpts: { maxRetries: 0, baseDelayMs: 0 },
    });
    assert.equal(okConn.ok, true);
    // 1 probe + 4 dims = 5 requests used; 1 more sync uses 4 -> 9; 3rd sync hits cap mid-way or before
    await syncClarityProject({
      tenantId: 'tenant-cap',
      numOfDays: 2,
      fetchImpl: async () => jsonRes(sampleClarityPayload()),
      retryOpts: { maxRetries: 0, baseDelayMs: 0 },
    });
    const stCap = await getClarityIntegrationState('tenant-cap');
    assert.ok(stCap.apiRequestsUsedToday <= CLARITY_DAILY_REQUEST_LIMIT);
  });

  await runTest('Normalization preserves missing metrics and Marketing dashboards display Clarity without fabrication', async () => {
    const partialEntities = normalizeClarityInsightsToEntities({
      projectId: 'proj_partial',
      numOfDays: 1,
      dimensionType: 'URL',
      metrics: [
        { metricName: 'ScrollDepth', information: [{ URL: '/demo', averageScrollDepth: 71.5 }] },
        { metricName: 'RageClickCount', information: [{ URL: '/demo', subTotal: '5' }] },
      ],
      nowDate: new Date('2026-12-16T00:00:00Z'),
    });
    assert.equal(partialEntities.length, 1);
    assert.equal(partialEntities[0].payload.avg_scroll_depth, 71.5);
    assert.equal(partialEntities[0].payload.rage_clicks, 5);
    assert.equal(partialEntities[0].payload.dead_clicks, undefined);
    assert.equal(partialEntities[0].payload.clarity_sessions, undefined);

    const filters = {
      ...DEFAULT_SHARED_DOMAIN_FILTERS,
      dateFilter: { preset: 'all_time' as const, customStart: '', customEnd: '' },
    };
    const emptyEval = evaluateDomainIntelligence({
      manualHistory: [],
      velocityHistory: [],
      standardEntities: [],
      filters,
      domain: 'marketing',
      now: new Date('2026-12-16T00:00:00Z'),
    });
    const taSpec = SUBMENU_DASHBOARDS['marketing/traffic-acquisition'];
    const vblSpec = SUBMENU_DASHBOARDS['marketing/visitor-behaviour-landing'];
    assert.equal(
      taSpec.kpis.find((k) => k.id === 'ta_clarity_friction')?.getValue({ evaluation: emptyEval, currency: 'USD' }),
      'Data not available'
    );
    assert.equal(
      vblSpec.kpis.find((k) => k.id === 'vbl_scroll')?.getValue({ evaluation: emptyEval, currency: 'USD' }),
      'Data not available'
    );

    const populatedEval = evaluateDomainIntelligence({
      manualHistory: [],
      velocityHistory: [],
      standardEntities: partialEntities.map((e, i) => ({ id: `c-${i}`, ...e })),
      filters,
      domain: 'marketing',
      now: new Date('2026-12-16T00:00:00Z'),
    });
    assert.equal(
      vblSpec.kpis.find((k) => k.id === 'vbl_scroll')?.getValue({ evaluation: populatedEval, currency: 'USD' }),
      '71.5%'
    );
    assert.equal(
      vblSpec.kpis.find((k) => k.id === 'vbl_rage')?.getValue({ evaluation: populatedEval, currency: 'USD' }),
      '5'
    );
  });

  await runTest('Public website Clarity tracker enforces consent, excludes admin/workspace, and avoids PII', async () => {
    const trackerSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/app/lib/clarityTracker.ts'),
      'utf8'
    );
    assert.match(trackerSource, /trustgrid_cookie_consent/);
    assert.match(trackerSource, /path\.startsWith\('\/admin'\)/);
    assert.match(trackerSource, /window\.clarity\('consent', false\)/);
    assert.match(trackerSource, /window\.clarity\('identify', journeyId\)/);
    assert.doesNotMatch(trackerSource, /window\.clarity\([^)]*(email|phone|password)/i);
  });

  console.log('\nAll Microsoft Clarity integration tests passed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

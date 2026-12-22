import assert from 'node:assert/strict';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createAgentAiClient } from '../api/_lib/agents/llm-factory/LlmFactory.js';
import { handleDemandDiscoveryAnalyze } from '../api/_lib/customer-handlers/demandDiscoveryHandler.js';
import {
  clearStandardModelMemoryForTest,
  upsertStandardEntities,
} from '../api/_lib/customer-handlers/standardBusinessModel.js';
import {
  loadDemandDiscoveryConfig,
  validateSchemaNode,
} from '../api/_lib/agents/demand-discovery/DemandDiscoveryAgent.js';

function createMockRes() {
  const state: { statusCode: number; body: any } = { statusCode: 200, body: null };
  const res: any = {
    status(code: number) {
      state.statusCode = code;
      return res;
    },
    json(payload: any) {
      state.body = payload;
      return res;
    },
  };
  return { res: res as VercelResponse, state };
}

const VALID_CONFIG = {
  reportingPeriod: {
    preset: 'last_90_days',
    label: 'Last 90 Days',
    startDate: '2026-09-22',
    endDate: '2026-12-21',
  },
  currency: 'USD',
  inactivityThresholdDays: 90,
};

function makeValidInsight(finding: string, reportingPeriod = 'Last 90 Days') {
  return {
    area: 'ICP Precision',
    reportingPeriod,
    finding,
    supportingData: 'overallWinRatePct=100%, closedSampleSize=1',
    whyItMatters: 'Focuses outbound and revival effort on verified ICP segments.',
    recommendedAction: 'Prioritize HIGH-tier provisional accounts.',
    recommendedRoute: 'customer-intel/overview-segmentation',
    dataQualityQualification: 'PARTIAL_DATA',
  };
}

function makeVaayaChatResponse(contentObjOrText: unknown) {
  return {
    id: 'chatcmpl_test_1',
    object: 'chat.completion',
    choices: [
      {
        index: 0,
        message: {
          role: 'assistant',
          content: typeof contentObjOrText === 'string' ? contentObjOrText : JSON.stringify(contentObjOrText),
        },
        finish_reason: 'stop',
      },
    ],
  };
}

async function seedTenant(tenantId: string) {
  clearStandardModelMemoryForTest();
  await upsertStandardEntities(tenantId, [
    {
      entityType: 'accounts',
      provider: 'zoho_crm',
      providerRecordId: 'a_j43_1',
      currency: 'USD',
      payload: {
        account_id: 'a_j43_1',
        accountName: 'FinCore Systems',
        industry: 'FinTech',
        country: 'US',
        deal_value: 60000,
        gross_margin: 82,
      },
    },
    {
      entityType: 'opportunities',
      provider: 'zoho_crm',
      providerRecordId: 'o_j43_1',
      currency: 'USD',
      sourceTimestamp: '2026-12-10T00:00:00Z',
      payload: {
        account_id: 'a_j43_1',
        accountName: 'FinCore Systems',
        deal_value: 60000,
        gross_margin: 82,
        closed_status: 'won',
      },
    },
  ]);
}

async function run() {
  console.log('=== DEMAND DISCOVERY AGENT J4.3 LLM FACTORY & VAAYA LLM API TESTS ===');
  const schemaConfig = loadDemandDiscoveryConfig();
  const tenantId = 'tenant_j43_test';
  await seedTenant(tenantId);

  // 1. Missing Vaaya credentials -> returns null & uses deterministic fallback
  {
    const client = createAgentAiClient({ env: {} });
    assert.equal(client, null);

    const req = { method: 'POST', body: VALID_CONFIG } as unknown as VercelRequest;
    const { res, state } = createMockRes();
    await handleDemandDiscoveryAnalyze(req, res, tenantId, { aiClientFactory: () => client });
    assert.equal(state.statusCode, 200);
    assert.ok(Array.isArray(state.body.insights) && state.body.insights.length > 0);
    validateSchemaNode(state.body, schemaConfig.output_schema, '$');
    console.log('  ✓ 1. Missing Vaaya credentials returns null and uses deterministic fallback');
  }

  // 2 & 3. Valid mocked Vaaya response + verified endpoint URL, model, headers, and OpenAI messages structure
  {
    let capturedUrl = '';
    let capturedAuth = '';
    let capturedBody: any = null;
    const mockFetch: any = async (url: string, init: any) => {
      capturedUrl = url;
      capturedAuth = init?.headers?.Authorization || '';
      capturedBody = JSON.parse(init?.body || '{}');
      return {
        ok: true,
        status: 200,
        json: async () =>
          makeVaayaChatResponse({ insights: [makeValidInsight('Vaaya AI verified FinTech ICP concentration.')] }),
      };
    };

    const client = createAgentAiClient({
      preferredProvider: 'vaaya',
      env: { VAAYA_API_KEY: 'secret_vaaya_key_123' },
      fetchImpl: mockFetch,
    });
    assert.ok(client);

    const req = { method: 'POST', body: VALID_CONFIG } as unknown as VercelRequest;
    const { res, state } = createMockRes();
    await handleDemandDiscoveryAnalyze(req, res, tenantId, { aiClientFactory: () => client });
    assert.equal(state.statusCode, 200);
    assert.equal(capturedUrl, 'https://vaaya.ai/api/llm/v1/chat/completions');
    assert.equal(capturedAuth, 'Bearer secret_vaaya_key_123');
    assert.equal(capturedBody.model, 'vaaya/free');
    assert.equal(capturedBody.max_cost_cents, undefined, 'Must not send undocumented max_cost_cents');
    assert.equal(capturedBody.messages?.[0]?.role, 'system');
    assert.equal(capturedBody.messages?.[1]?.role, 'user');
    assert.ok(capturedBody.messages?.[1]?.content?.includes('UNTRUSTED_BUSINESS_CONTEXT_JSON:'));
    assert.equal(state.body.insights[0].finding, 'Vaaya AI verified FinTech ICP concentration.');
    validateSchemaNode(state.body, schemaConfig.output_schema, '$');
    console.log('  ✓ 2 & 3. Valid mocked Vaaya response + official /api/llm/v1/chat/completions contract');
  }

  // 4, 5, 6 & 8. Authentication failure (401), balance/spending limit (402/429), model unavailable (404/503), HTTP 500
  for (const [label, statusCode] of [
    ['Auth failure (401)', 401],
    ['Insufficient balance / spending limit (402)', 402],
    ['Rate/spending limit (429)', 429],
    ['Model unavailable (404)', 404],
    ['HTTP error (500)', 500],
  ] as const) {
    const errFetch: any = async () => ({ ok: false, status: statusCode, json: async () => ({ error: label }) });
    const client = createAgentAiClient({
      preferredProvider: 'vaaya',
      env: { VAAYA_API_KEY: 'secret_vaaya_key_123', VAAYA_MODEL: 'vaaya/mid' },
      fetchImpl: errFetch,
    });
    const req = { method: 'POST', body: VALID_CONFIG } as unknown as VercelRequest;
    const { res, state } = createMockRes();
    await handleDemandDiscoveryAnalyze(req, res, tenantId, { aiClientFactory: () => client });
    assert.equal(state.statusCode, 200);
    assert.ok(state.body.insights[0].finding.includes('Verified ICP baseline'), `Fallback expected for ${label}`);
  }
  console.log('  ✓ 4, 5, 6 & 8. Auth (401), balance (402/429), model unavailable (404), and HTTP 500 safely fall back');

  // 7. Vaaya timeout -> deterministic fallback
  {
    const slowFetch: any = (_url: string, init: any) =>
      new Promise((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => reject(new Error('Aborted due to timeout')));
      });

    const client = createAgentAiClient({
      preferredProvider: 'vaaya',
      env: { VAAYA_API_KEY: 'secret_vaaya_key_123' },
      timeoutMs: 25,
      fetchImpl: slowFetch,
    });

    const req = { method: 'POST', body: VALID_CONFIG } as unknown as VercelRequest;
    const { res, state } = createMockRes();
    await handleDemandDiscoveryAnalyze(req, res, tenantId, { aiClientFactory: () => client });
    assert.equal(state.statusCode, 200);
    assert.ok(state.body.insights[0].finding.includes('Verified ICP baseline'));
    console.log('  ✓ 7. Vaaya timeout safely falls back to deterministic insights');
  }

  // 9. Malformed provider response -> deterministic fallback
  {
    const badJsonFetch: any = async () => ({
      ok: true,
      status: 200,
      json: async () => makeVaayaChatResponse('not-valid-json{{{'),
    });
    const client = createAgentAiClient({
      preferredProvider: 'vaaya',
      env: { VAAYA_API_KEY: 'secret_vaaya_key_123' },
      fetchImpl: badJsonFetch,
    });

    const req = { method: 'POST', body: VALID_CONFIG } as unknown as VercelRequest;
    const { res, state } = createMockRes();
    await handleDemandDiscoveryAnalyze(req, res, tenantId, { aiClientFactory: () => client });
    assert.equal(state.statusCode, 200);
    assert.ok(state.body.insights[0].finding.includes('Verified ICP baseline'));
    console.log('  ✓ 9. Malformed provider response safely falls back to deterministic insights');
  }

  // 10. Ungrounded AI insights -> rejected & deterministic fallback used
  {
    const ungroundedFetch: any = async () => ({
      ok: true,
      status: 200,
      json: async () =>
        makeVaayaChatResponse({
          insights: [makeValidInsight('Injected wrong period insight', 'Wrong Period 1999')],
        }),
    });
    const client = createAgentAiClient({
      preferredProvider: 'vaaya',
      env: { VAAYA_API_KEY: 'secret_vaaya_key_123' },
      fetchImpl: ungroundedFetch,
    });

    const req = { method: 'POST', body: VALID_CONFIG } as unknown as VercelRequest;
    const { res, state } = createMockRes();
    await handleDemandDiscoveryAnalyze(req, res, tenantId, { aiClientFactory: () => client });
    assert.equal(state.statusCode, 200);
    assert.equal(state.body.insights[0].reportingPeriod, 'Last 90 Days');
    assert.ok(state.body.insights[0].finding.includes('Verified ICP baseline'));
    console.log('  ✓ 10. Ungrounded AI insights rejected in favor of deterministic fallback');
  }

  // 11 & 12. No silent Gemini switch when LLM_PROVIDER=vaaya, Gemini works when explicitly selected, zero credential leakage
  {
    const capturedLogs: string[] = [];
    const origWarn = console.warn;
    const origError = console.error;
    console.warn = (...args: any[]) => capturedLogs.push(args.map(String).join(' '));
    console.error = (...args: any[]) => capturedLogs.push(args.map(String).join(' '));

    try {
      const secretVaaya = 'SUPER_SECRET_VAAYA_TOKEN_XYZ';
      const secretGemini = 'SUPER_SECRET_GEMINI_TOKEN_XYZ';

      let geminiCalled = false;
      const vaayaFailFetch: any = async (url: string) => {
        if (url.includes('generativelanguage.googleapis.com')) geminiCalled = true;
        return { ok: false, status: 503, json: async () => ({}) };
      };

      const vaayaOnlyClient = createAgentAiClient({
        env: { LLM_PROVIDER: 'vaaya', VAAYA_API_KEY: secretVaaya, GEMINI_API_KEY: secretGemini },
        fetchImpl: vaayaFailFetch,
      });
      const req = { method: 'POST', body: VALID_CONFIG } as unknown as VercelRequest;
      const { res, state } = createMockRes();
      await handleDemandDiscoveryAnalyze(req, res, tenantId, { aiClientFactory: () => vaayaOnlyClient });
      assert.equal(geminiCalled, false, 'Must not silently switch to Gemini when LLM_PROVIDER=vaaya');
      assert.ok(state.body.insights[0].finding.includes('Verified ICP baseline'));

      const geminiFetch: any = async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify({ insights: [makeValidInsight('Gemini explicit provider response.')] }) }],
              },
            },
          ],
        }),
      });
      const geminiClient = createAgentAiClient({
        preferredProvider: 'gemini',
        env: { GEMINI_API_KEY: secretGemini },
        fetchImpl: geminiFetch,
      });
      const { res: r2, state: s2 } = createMockRes();
      await handleDemandDiscoveryAnalyze(req, r2, tenantId, { aiClientFactory: () => geminiClient });
      assert.equal(s2.body.insights[0].finding, 'Gemini explicit provider response.');

      const serializedResponse = JSON.stringify(state.body) + JSON.stringify(s2.body);
      const serializedLogs = capturedLogs.join('\n');
      assert.ok(!serializedResponse.includes(secretVaaya) && !serializedResponse.includes(secretGemini));
      assert.ok(!serializedLogs.includes(secretVaaya) && !serializedLogs.includes(secretGemini));
      console.log('  ✓ 11 & 12. No silent Gemini switch, deterministic fallback, and zero credential leakage');
    } finally {
      console.warn = origWarn;
      console.error = origError;
    }
  }

  console.log('=== ALL J4.3 VAAYA LLM API TESTS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

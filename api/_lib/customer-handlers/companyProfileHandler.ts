import type { VercelRequest, VercelResponse } from '@vercel/node';
import { CompanyProfileExtractionAgent } from '../agents/company-profile-extraction/CompanyProfileExtractionAgent.js';
import { createAgentAiClient } from '../agents/llm-factory/LlmFactory.js';
import { checkRateLimit } from '../rate-limiter.js';
import { listStandardEntities, upsertStandardEntities } from './standardBusinessModel.js';

export interface CompanyProfileHandlerDeps {
  rateLimiter?: typeof checkRateLimit;
  aiClientFactory?: () => ReturnType<typeof createAgentAiClient>;
  agentFactory?: (aiClient: any) => CompanyProfileExtractionAgent;
  upsertEntities?: typeof upsertStandardEntities;
  listEntities?: typeof listStandardEntities;
}

/**
 * Agent 01 — Secure Customer API handler for Company Profile Extraction.
 * - Derives tenantId exclusively from authenticated server-side context.
 * - Enforces per-tenant rate limiting (20 requests / 60 seconds).
 * - Executes SSRF-safe extraction, J1 prompt loading, J2 Vaaya LLM inference, and schema validation.
 * - Persists validated profile under the authenticated tenant via standardBusinessModel.
 */
export async function handleCompanyProfileExtract(
  req: VercelRequest,
  res: VercelResponse,
  tenantId: string,
  deps?: CompanyProfileHandlerDeps
): Promise<VercelResponse | void> {
  if (!tenantId || typeof tenantId !== 'string' || !tenantId.trim()) {
    return res.status(401).json({
      ok: false,
      status: 'FAILED',
      errorCode: 'UNAUTHORIZED',
      error: 'Authentication required. Valid tenant context missing.',
    });
  }

  const rateLimitFn = deps?.rateLimiter || checkRateLimit;
  const rl = await rateLimitFn(`cust_company_profile:${tenantId}`, { maxRequests: 20, windowSeconds: 60 });
  if (!rl.allowed) {
    return res.status(429).json({
      ok: false,
      status: 'FAILED',
      errorCode: 'RATE_LIMITED',
      error: 'Rate limit exceeded. Please wait before extracting another company profile.',
      retryAfterSeconds: rl.resetAfterSeconds,
    });
  }

  const websiteUrl = typeof req.body?.websiteUrl === 'string'
    ? req.body.websiteUrl.trim()
    : typeof req.body?.website_url === 'string'
      ? req.body.website_url.trim()
      : '';

  if (!websiteUrl) {
    return res.status(400).json({
      ok: false,
      status: 'FAILED',
      errorCode: 'INVALID_URL',
      error: 'Company Website URL is required.',
    });
  }

  try {
    const aiClient = deps?.aiClientFactory
      ? deps.aiClientFactory()
      : createAgentAiClient({ preferredProvider: 'vaaya', timeoutMs: 15000 });
    const agent = deps?.agentFactory
      ? deps.agentFactory(aiClient)
      : new CompanyProfileExtractionAgent({ aiClient });

    const result = await agent.run({ websiteUrl, tenantId });

    if (!result.ok || !result.profile) {
      const httpStatus =
        result.errorCode === 'INVALID_URL' || result.errorCode === 'SSRF_BLOCKED'
          ? 400
          : result.errorCode === 'LLM_UNAVAILABLE'
            ? 503
            : 422;
      return res.status(httpStatus).json({
        ok: false,
        status: 'FAILED',
        errorCode: result.errorCode,
        error: result.errorMessage,
        profile: null,
        execution: result.execution,
      });
    }

    const host = new URL(result.profile.website_url).hostname.toLowerCase();
    const upsertFn = deps?.upsertEntities || upsertStandardEntities;
    const persistence = await upsertFn(tenantId, [
      {
        entityType: 'companies',
        provider: 'manual',
        providerRecordId: `company_profile:${host}`,
        sourceTimestamp: new Date().toISOString(),
        payload: {
          ...result.profile,
          extractedAt: new Date().toISOString(),
          sourceClassification: 'ACTUAL_EXTRACTION',
        },
      },
    ]);

    return res.status(200).json({
      ok: true,
      status: 'COMPLETED',
      errorCode: null,
      error: null,
      profile: result.profile,
      execution: {
        ...result.execution,
        persistedCount: persistence.upsertedCount,
        persistenceStatus: persistence.persistenceStatus,
      },
    });
  } catch {
    return res.status(500).json({
      ok: false,
      status: 'FAILED',
      errorCode: 'EXTRACTION_FAILED',
      error: 'Company profile extraction failed unexpectedly.',
    });
  }
}

export async function handleCompanyProfileList(
  _req: VercelRequest,
  res: VercelResponse,
  tenantId: string,
  deps?: CompanyProfileHandlerDeps
): Promise<VercelResponse | void> {
  if (!tenantId || typeof tenantId !== 'string' || !tenantId.trim()) {
    return res.status(401).json({ ok: false, error: 'Authentication required.' });
  }

  const listFn = deps?.listEntities || listStandardEntities;
  const entities = await listFn(tenantId, 'companies');
  const profiles = entities
    .filter((e) => e.providerRecordId.startsWith('company_profile:'))
    .map((e) => ({
      id: e.id,
      updatedAt: e.updatedAt,
      profile: e.payload,
    }));

  return res.status(200).json({ ok: true, profiles });
}

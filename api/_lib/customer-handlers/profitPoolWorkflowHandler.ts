import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createAgentAiClient } from '../agents/llm-factory/LlmFactory.js';
import { ProfitPoolWorkflowOrchestrator } from '../agents/profit-pool-workflow/ProfitPoolWorkflowOrchestrator.js';
import { checkRateLimit } from '../rate-limiter.js';
import { listStandardEntities, upsertStandardEntities } from './standardBusinessModel.js';

export interface ProfitPoolWorkflowHandlerDeps {
  rateLimiter?: typeof checkRateLimit;
  aiClientFactory?: () => ReturnType<typeof createAgentAiClient>;
  orchestratorFactory?: (aiClient: any) => ProfitPoolWorkflowOrchestrator;
  upsertEntities?: typeof upsertStandardEntities;
  listEntities?: typeof listStandardEntities;
}

/**
 * Customer API handler for the 3-Agent Profit Pool Discovery Workflow:
 * Website URL -> Agent 01 (Company Profile) -> Agent 02 (Market Opportunity) -> Agent 03 (ICP Definition).
 * - Derives tenantId exclusively from authenticated server-side context.
 * - Enforces per-tenant rate limiting (15 runs / 60s).
 * - Reports persistence status honestly (never claims permanent DB save when falling back to memory).
 */
export async function handleProfitPoolWorkflowRun(
  req: VercelRequest,
  res: VercelResponse,
  tenantId: string,
  deps?: ProfitPoolWorkflowHandlerDeps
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
  const rl = await rateLimitFn(`cust_profit_pool_wf:${tenantId}`, { maxRequests: 15, windowSeconds: 60 });
  if (!rl.allowed) {
    return res.status(429).json({
      ok: false,
      status: 'FAILED',
      errorCode: 'RATE_LIMITED',
      error: 'Rate limit exceeded. Please wait before running another Profit Pool Discovery workflow.',
      retryAfterSeconds: rl.resetAfterSeconds,
    });
  }

  const websiteUrl =
    typeof req.body?.websiteUrl === 'string'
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
      : createAgentAiClient({ preferredProvider: 'vaaya', timeoutMs: 25000 });
    const orchestrator = deps?.orchestratorFactory
      ? deps.orchestratorFactory(aiClient)
      : new ProfitPoolWorkflowOrchestrator({ aiClient });

    const useDag = req.body?.mode === 'dag';
    const result: any = useDag
      ? await orchestrator.runDag(
          {
            websiteUrl,
            tenantId,
            geography: typeof req.body?.geography === 'string' ? req.body.geography : undefined,
            objectives: typeof req.body?.objectives === 'string' ? req.body.objectives : undefined,
            knownCompetitors: Array.isArray(req.body?.knownCompetitors) ? req.body.knownCompetitors : undefined,
            sizingInputs: req.body?.sizingInputs && typeof req.body.sizingInputs === 'object' ? req.body.sizingInputs : undefined,
            marketEvidence: Array.isArray(req.body?.marketEvidence) ? req.body.marketEvidence : undefined,
          },
          { tenantId, aiClient }
        )
      : await orchestrator.run({ websiteUrl, tenantId });

    let persistenceInfo: {
      attempted: boolean;
      persistedToSupabase: boolean;
      storageMode: string;
      persistenceError: string | null;
    } = {
      attempted: false,
      persistedToSupabase: false,
      storageMode: 'NOT_PERSISTED',
      persistenceError: null,
    };

    // Persist if at least Agent 01 produced a validated CompanyProfile
    if (result.outputs?.companyProfile?.website_url) {
      const host = new URL(result.outputs.companyProfile.website_url).hostname.toLowerCase();
      const upsertFn = deps?.upsertEntities || upsertStandardEntities;
      const saved = await upsertFn(tenantId, [
        {
          entityType: 'companies',
          provider: 'manual',
          providerRecordId: useDag ? `profit_pool_workflow_dag:${host}` : `profit_pool_workflow:${host}`,
          sourceTimestamp: result.completedAt,
          payload: {
            mode: useDag ? 'dag' : 'sequential',
            executionId: result.executionId || null,
            workflowStatus: result.status,
            failedStage: result.failedStage,
            outputs: result.outputs,
            steps: result.steps,
            evidenceSummary: result.evidenceSummary || null,
            completedAt: result.completedAt,
          },
        },
      ]);
      persistenceInfo = {
        attempted: true,
        persistedToSupabase: Boolean(saved.persistedToSupabase),
        storageMode: saved.storageMode,
        persistenceError: saved.persistenceError || null,
      };
    }

    if (!result.ok) {
      const httpStatus =
        result.errorCode === 'INVALID_URL' || result.errorCode === 'SSRF_BLOCKED'
          ? 400
          : result.errorCode === 'LLM_UNAVAILABLE'
            ? 503
            : 422;
      return res.status(httpStatus).json({
        ok: false,
        status: result.status,
        executionId: result.executionId || null,
        failedStage: result.failedStage,
        errorCode: result.errorCode,
        error: result.errorMessage,
        outputs: result.outputs,
        steps: result.steps,
        evidenceSummary: result.evidenceSummary || null,
        persistence: persistenceInfo,
      });
    }

    return res.status(200).json({
      ok: true,
      status: 'COMPLETED',
      executionId: result.executionId || null,
      failedStage: null,
      errorCode: null,
      error: null,
      outputs: result.outputs,
      steps: result.steps,
      evidenceSummary: result.evidenceSummary || null,
      persistence: persistenceInfo,
    });
  } catch {
    return res.status(500).json({
      ok: false,
      status: 'FAILED',
      errorCode: 'WORKFLOW_FAILED',
      error: 'Profit Pool Discovery workflow failed unexpectedly.',
    });
  }
}

export async function handleProfitPoolWorkflowList(
  _req: VercelRequest,
  res: VercelResponse,
  tenantId: string,
  deps?: ProfitPoolWorkflowHandlerDeps
): Promise<VercelResponse | void> {
  if (!tenantId || typeof tenantId !== 'string' || !tenantId.trim()) {
    return res.status(401).json({ ok: false, error: 'Authentication required.' });
  }

  const listFn = deps?.listEntities || listStandardEntities;
  try {
    const entities = await listFn(tenantId, 'companies');
    const runs = entities
      .filter((e) => e.providerRecordId.startsWith('profit_pool_workflow'))
      .map((e) => ({
        id: e.id,
        updatedAt: e.updatedAt,
        workflow: e.payload,
      }));
    return res.status(200).json({ ok: true, runs });
  } catch (err: any) {
    return res.status(200).json({
      ok: true,
      runs: [],
      storageWarning: err?.message || 'Workflow persistence table unavailable.',
    });
  }
}

export async function handleProfitPoolWorkflowStatus(
  req: VercelRequest,
  res: VercelResponse,
  tenantId: string,
  deps?: ProfitPoolWorkflowHandlerDeps
): Promise<VercelResponse | void> {
  if (!tenantId || typeof tenantId !== 'string' || !tenantId.trim()) {
    return res.status(401).json({ ok: false, error: 'Authentication required.' });
  }

  const executionId = typeof req.query?.executionId === 'string' ? req.query.executionId.trim() : '';
  const id = typeof req.query?.id === 'string' ? req.query.id.trim() : '';
  if (!executionId && !id) {
    return res.status(400).json({ ok: false, error: 'executionId or id query parameter is required.' });
  }

  const listFn = deps?.listEntities || listStandardEntities;
  try {
    const entities = await listFn(tenantId, 'companies');
    const match = entities.find((e) => {
      if (!e.providerRecordId.startsWith('profit_pool_workflow')) return false;
      const payload = (e.payload || {}) as Record<string, any>;
      return (executionId && payload.executionId === executionId) || (id && e.id === id);
    });

    if (!match) {
      return res.status(404).json({ ok: false, error: 'Workflow execution not found for this tenant.' });
    }

    return res.status(200).json({
      ok: true,
      id: match.id,
      updatedAt: match.updatedAt,
      workflow: match.payload,
    });
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err?.message || 'Failed to retrieve workflow status.' });
  }
}

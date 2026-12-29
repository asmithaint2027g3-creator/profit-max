import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createAgentAiClient } from '../agents/llm-factory/LlmFactory.js';
import { checkRateLimit } from '../rate-limiter.js';
import { loadDemandDiscoveryAgentData } from './demandDiscoveryDataAdapter.js';

export interface DemandDiscoveryHandlerDeps {
  rateLimiter?: typeof checkRateLimit;
  dataLoader?: typeof loadDemandDiscoveryAgentData;
  aiClientFactory?: () => ReturnType<typeof createAgentAiClient>;
  agentFactory?: () => { analyze: (input: Record<string, unknown>) => Promise<unknown> };
}

function handleSafeAgentError(err: unknown) {
  const anyErr = err as { status?: number; message?: string } | null;
  const status = typeof anyErr?.status === 'number' && anyErr.status >= 400 && anyErr.status < 600 ? anyErr.status : 500;
  const message =
    status < 500 && typeof anyErr?.message === 'string' && anyErr.message
      ? anyErr.message
      : 'Demand Discovery execution failed.';
  return { status, message };
}

/**
 * J4.1 + J4.2 — Secure Customer API handler for Demand Discovery & ICP Precision Agent.
 * - Derives tenantId exclusively from authenticated server-side context.
 * - Enforces per-tenant rate limiting (30 requests / 60 seconds).
 * - Retrieves tenant-scoped business data via demandDiscoveryDataAdapter (read-only).
 * - Accepts analysis configuration & filters only from req.body; never allows client
 *   overrides of tenantId, accounts, historicalOpportunities, or demo classification.
 */
export async function handleDemandDiscoveryAnalyze(
  req: VercelRequest,
  res: VercelResponse,
  tenantId: string,
  deps?: DemandDiscoveryHandlerDeps
): Promise<VercelResponse | void> {
  if (!tenantId || typeof tenantId !== 'string' || !tenantId.trim()) {
    return res.status(401).json({
      error: 'Authentication required. Valid tenant context missing.',
      code: 'UNAUTHORIZED',
    });
  }

  const rateLimiter = deps?.rateLimiter ?? checkRateLimit;
  const rl = await rateLimiter(`cust_demand_discovery:${tenantId}`, 30, 60);
  if (!rl.allowed) {
    return res.status(429).json({
      error: 'Rate limit exceeded for Demand Discovery analysis. Please wait before retrying.',
      code: 'RATE_LIMITED',
      resetSeconds: rl.resetSeconds,
    });
  }

  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({
      error: 'Valid JSON request body is required.',
      code: 'VALIDATION_ERROR',
    });
  }

  try {
    const body = req.body as Record<string, unknown>;

    // Allow only analysis configuration & filters from client request body
    const configAndFilters: Record<string, unknown> = {
      reportingPeriod: body.reportingPeriod,
      currency: body.currency,
      ...(body.inactivityThresholdDays !== undefined
        ? { inactivityThresholdDays: body.inactivityThresholdDays }
        : {}),
      ...(body.scoringWeights !== undefined ? { scoringWeights: body.scoringWeights } : {}),
      ...(body.priorityThresholds !== undefined ? { priorityThresholds: body.priorityThresholds } : {}),
    };

    // Retrieve authorized tenant-scoped business data from canonical entity store
    const loadData = deps?.dataLoader ?? loadDemandDiscoveryAgentData;
    const tenantData = await loadData(tenantId);

    const agentInput = {
      ...configAndFilters,
      tenantId, // Always server-controlled from auth.context.userId
      accounts: tenantData.accounts,
      historicalOpportunities: tenantData.historicalOpportunities,
      technographicSignals: tenantData.technographicSignals,
      painSignals: tenantData.painSignals,
      mixedCurrenciesDetected: tenantData.mixedCurrenciesDetected,
      isDemoMode: tenantData.isDemoMode,
      dataClassification: tenantData.dataClassification,
      referenceDateIso: tenantData.referenceDateIso,
    };

    if (!deps?.agentFactory) {
      return res.status(503).json({
        error: 'Legacy Demand Discovery agent has been retired in favor of the 8-agent Profit Pool Discovery workflow.',
        code: 'DEMAND_DISCOVERY_RETIRED',
      });
    }

    const aiClient = deps?.aiClientFactory ? deps.aiClientFactory() : createAgentAiClient();
    const agent = deps.agentFactory();
    const output = await agent.analyze(agentInput);

    return res.status(200).json(output);
  } catch (err: unknown) {
    const safeErr = handleSafeAgentError(err);
    const code =
      safeErr.status === 400
        ? 'VALIDATION_ERROR'
        : safeErr.status === 401
          ? 'UNAUTHORIZED'
          : 'AGENT_EXECUTION_ERROR';

    return res.status(safeErr.status).json({
      error: safeErr.message,
      code,
    });
  }
}

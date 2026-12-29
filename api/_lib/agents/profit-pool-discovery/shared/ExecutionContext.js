import crypto from 'node:crypto';
import { createAgentAiClient } from '../../llm-factory/LlmFactory.js';
import { createEvidenceManager } from './EvidenceManager.js';
import { createExecutionLogger } from './ExecutionLogger.js';
import { validateTenantContext } from './AgentValidator.js';

/**
 * Builds a standardized, tenant-isolated ExecutionContext for Profit Pool Discovery agents.
 * @param {{
 *   tenantId: string,
 *   workflowId?: string,
 *   executionId?: string,
 *   parentResults?: Record<string, any>,
 *   toolConfig?: Record<string, any>,
 *   aiClient?: any,
 *   metadata?: Record<string, any>,
 *   signal?: AbortSignal | null,
 *   timeoutMs?: number
 * }} params
 */
export function createExecutionContext(params = {}) {
  const tenantCheck = validateTenantContext({ tenantId: params.tenantId });
  if (!tenantCheck.ok) {
    const err = new Error(tenantCheck.errorMessage);
    err.errorCode = tenantCheck.errorCode;
    throw err;
  }

  const workflowId = params.workflowId || `ppd_wf_${crypto.randomUUID()}`;
  const executionId = params.executionId || `ppd_exec_${crypto.randomUUID()}`;

  return {
    tenantId: tenantCheck.tenantId,
    workflowId,
    executionId,
    parentResults: params.parentResults || {},
    toolConfig: params.toolConfig || {},
    aiClient: params.aiClient !== undefined ? params.aiClient : createAgentAiClient({ preferredProvider: 'vaaya' }),
    metadata: {
      startedAt: new Date().toISOString(),
      ...(params.metadata || {}),
    },
    signal: params.signal || null,
    timeoutMs: typeof params.timeoutMs === 'number' && params.timeoutMs > 0 ? params.timeoutMs : 25000,
    evidenceManager: createEvidenceManager(),
    logger: createExecutionLogger({ workflowId, executionId, tenantId: tenantCheck.tenantId }),
  };
}

import { loadAgentConfig } from './AgentConfigLoader.js';
import { validateAgainstSchema, validateTenantContext } from './AgentValidator.js';
import { EXECUTION_STATUS } from './ExecutionStatus.js';
import { normalizeAgentError } from './AgentErrorHandler.js';

/**
 * Creates a standardized `execute(input, context)` wrapper for any Profit Pool Discovery agent.
 * @param {{
 *   agentId: string,
 *   configsDir?: string,
 *   runActivities: (params: { config: any, input: any, context: any }) => Promise<{
 *     status?: string,
 *     activities: any[],
 *     output: any,
 *     warnings?: string[],
 *     errors?: any[]
 *   }>
 * }} options
 */
export function createStandardAgent({ agentId, configsDir, runActivities }) {
  const config = loadAgentConfig(agentId, { configsDir });

  return {
    agentId: config.agent_id,
    config,

    async execute(input, context) {
      const startedAt = new Date().toISOString();
      const tenantCheck = validateTenantContext(context, input);
      if (!tenantCheck.ok) {
        return {
          agentId: config.agent_id,
          executionId: context?.executionId || null,
          status: EXECUTION_STATUS.FAILED,
          activities: [],
          output: null,
          evidence: [],
          assumptions: [],
          warnings: [],
          errors: [{ errorCode: tenantCheck.errorCode, errorMessage: tenantCheck.errorMessage }],
          metadata: { tenantId: null, startedAt, completedAt: new Date().toISOString() },
        };
      }

      const inputWithTenant = { ...(input || {}), tenantId: tenantCheck.tenantId };
      const inputCheck = validateAgainstSchema(inputWithTenant, config.input_schema, `${config.agent_id}.input`);
      if (!inputCheck.ok) {
        return {
          agentId: config.agent_id,
          executionId: context?.executionId || null,
          status: EXECUTION_STATUS.FAILED,
          activities: [],
          output: null,
          evidence: [],
          assumptions: [],
          warnings: [],
          errors: inputCheck.errors.map((msg) => ({ errorCode: 'INVALID_INPUT', errorMessage: msg })),
          metadata: { tenantId: tenantCheck.tenantId, startedAt, completedAt: new Date().toISOString() },
        };
      }

      try {
        const res = await runActivities({ config, input: inputWithTenant, context });
        const activities = Array.isArray(res?.activities) ? res.activities : [];
        const hasFailedActivity = activities.some((a) => a.status === EXECUTION_STATUS.FAILED);
        const status = hasFailedActivity
          ? EXECUTION_STATUS.FAILED
          : res?.status || EXECUTION_STATUS.COMPLETED;

        if (status === EXECUTION_STATUS.COMPLETED && res?.output) {
          const outCheck = validateAgainstSchema(res.output, config.output_schema, `${config.agent_id}.output`);
          if (!outCheck.ok) {
            return {
              agentId: config.agent_id,
              executionId: context?.executionId || null,
              status: EXECUTION_STATUS.FAILED,
              activities,
              output: null,
              evidence: context?.evidenceManager?.getSummary?.().evidence || [],
              assumptions: context?.evidenceManager?.getSummary?.().assumptions || [],
              warnings: res?.warnings || [],
              errors: outCheck.errors.map((msg) => ({ errorCode: 'OUTPUT_VALIDATION_FAILED', errorMessage: msg })),
              metadata: { tenantId: tenantCheck.tenantId, startedAt, completedAt: new Date().toISOString() },
            };
          }
        }

        const summary = context?.evidenceManager?.getSummary?.() || { evidence: [], assumptions: [] };
        return {
          agentId: config.agent_id,
          executionId: context?.executionId || null,
          status,
          activities,
          output: res?.output ?? null,
          evidence: summary.evidence,
          assumptions: summary.assumptions,
          warnings: res?.warnings || [],
          errors: res?.errors || [],
          metadata: { tenantId: tenantCheck.tenantId, startedAt, completedAt: new Date().toISOString() },
        };
      } catch (err) {
        const normalized = normalizeAgentError(err);
        return {
          agentId: config.agent_id,
          executionId: context?.executionId || null,
          status: EXECUTION_STATUS.FAILED,
          activities: [],
          output: null,
          evidence: [],
          assumptions: [],
          warnings: [],
          errors: [{ errorCode: normalized.errorCode, errorMessage: normalized.errorMessage }],
          metadata: { tenantId: tenantCheck.tenantId, startedAt, completedAt: new Date().toISOString() },
        };
      }
    },
  };
}

import { buildServerControlledKpis } from '../analytics/canonical-kpi-mapper.js';
import { generateAiInsightsWithFallback } from '../insights/ai-insight-generator.js';
import { handleSafeAgentError } from '../utils/error-handler.js';
import { validateAgentInput } from '../validation/input-validator.js';
import { validateSchemaNode } from '../validation/schema-validator.js';
import { loadRevenueAgentConfig } from './agent-config.js';
import { createAgentExecutionContext } from './agent-context.js';

/**
 * Authorized server-side Revenue Performance Analysis Agent executor.
 * Consumes canonical KPIs without recalculating formulas and enforces strict J2 schema validation.
 */
export class RevenuePerformanceAgent {
  /**
   * @param {{
   *   configPath?: string,
   *   aiClient?: { generateInsights: (p: { systemPrompt: string, untrustedContextJson: string }) => Promise<unknown> },
   *   logger?: { warn?: (msg: string, meta?: Record<string, unknown>) => void }
   * }} [options]
   */
  constructor(options) {
    this.config = loadRevenueAgentConfig(options?.configPath);
    this.aiClient = options?.aiClient;
    this.logger = options?.logger;
  }

  /**
   * Execute revenue performance analysis for a single authenticated tenant.
   * @param {Record<string, any>} input
   * @returns {Promise<Record<string, any>>}
   */
  async analyze(input) {
    try {
      validateAgentInput(input);
      const ctx = createAgentExecutionContext(input);
      const { kpis, dataGaps, dataClassification } = buildServerControlledKpis(input);

      const insights = await generateAiInsightsWithFallback({
        config: this.config,
        aiClient: this.aiClient,
        input,
        kpis,
        dataClassification,
      });

      const finalOutput = {
        agentId: ctx.agentId,
        tenantId: ctx.tenantId,
        reportingPeriod: { ...ctx.reportingPeriod },
        currency: ctx.currency,
        dataClassification,
        kpis,
        insights,
        dataGaps,
        generatedAt: new Date().toISOString(),
      };

      validateSchemaNode(finalOutput, this.config.output_schema, '$');
      return finalOutput;
    } catch (err) {
      handleSafeAgentError(err, this.logger);
      throw err;
    }
  }
}

import { handleSafeAgentError } from '../../revenue-performance/utils/error-handler.js';
import { validateSchemaNode } from '../../revenue-performance/validation/schema-validator.js';
import { scoreTargetAccounts } from '../analytics/account-scoring-engine.js';
import { evaluateClosedLostRevival } from '../analytics/closed-lost-revival-evaluator.js';
import { detectActiveDormantAccounts } from '../analytics/dormant-account-detector.js';
import { analyzeIcpProfile } from '../analytics/icp-profile-analyzer.js';
import { generateDemandDiscoveryInsights } from '../insights/ai-insight-generator.js';
import { validateDemandDiscoveryInput } from '../validation/input-validator.js';
import { loadDemandDiscoveryConfig } from './agent-config.js';
import { createDemandDiscoveryContext } from './agent-context.js';

/**
 * Read-only server-side Demand Discovery & ICP Precision Agent executor (J3).
 */
export class DemandDiscoveryAgent {
  /**
   * @param {{
   *   configPath?: string,
   *   aiClient?: { generateInsights: (p: { systemPrompt: string, untrustedContextJson: string }) => Promise<unknown> },
   *   logger?: { warn?: (msg: string, meta?: Record<string, unknown>) => void }
   * }} [options]
   */
  constructor(options) {
    this.config = loadDemandDiscoveryConfig(options?.configPath);
    this.aiClient = options?.aiClient;
    this.logger = options?.logger;
  }

  /**
   * Execute 4-layer ICP analysis, account scoring, dormant & closed-lost evaluation for one tenant.
   * @param {Record<string, any>} input
   * @returns {Promise<Record<string, any>>}
   */
  async analyze(input) {
    try {
      validateDemandDiscoveryInput(input);
      const ctx = createDemandDiscoveryContext(input, this.config);
      const mixedCurrency = Boolean(input.mixedCurrenciesDetected);

      const { icpProfile, segmentWinRates, dataGaps } = analyzeIcpProfile(input);
      const prioritizedAccounts =
        icpProfile.confidence === 'UNAVAILABLE'
          ? []
          : scoreTargetAccounts({ input, config: this.config, icpProfile, segmentWinRates });
      const dormantAccounts = detectActiveDormantAccounts({
        opportunities: input.historicalOpportunities,
        inactivityThresholdDays: ctx.inactivityThresholdDays,
        referenceDateIso: ctx.referenceDateIso,
        mixedCurrency,
      });
      const closedLostRevivalCandidates = evaluateClosedLostRevival({
        opportunities: input.historicalOpportunities,
        mixedCurrency,
      });

      let dataClassification;
      if (ctx.isDemoMode) {
        dataClassification = 'DEMO_DATA';
      } else if (icpProfile.confidence === 'UNAVAILABLE') {
        dataClassification = 'UNAVAILABLE';
      } else if (icpProfile.confidence === 'PARTIAL_DATA' || icpProfile.confidence === 'LOW_SAMPLE' || mixedCurrency) {
        dataClassification = 'PARTIAL_DATA';
      } else {
        dataClassification = 'VERIFIED_ACTUALS';
      }

      const insights = await generateDemandDiscoveryInsights({
        config: this.config,
        aiClient: this.aiClient,
        reportingPeriodLabel: ctx.reportingPeriod.label,
        dataClassification,
        icpProfile,
        prioritizedAccounts,
        dormantAccounts,
        closedLostRevivalCandidates,
      });

      const finalOutput = {
        agentId: ctx.agentId,
        tenantId: ctx.tenantId,
        reportingPeriod: { ...ctx.reportingPeriod },
        currency: ctx.currency,
        dataClassification,
        icpProfile,
        prioritizedAccounts,
        dormantAccounts,
        closedLostRevivalCandidates,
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

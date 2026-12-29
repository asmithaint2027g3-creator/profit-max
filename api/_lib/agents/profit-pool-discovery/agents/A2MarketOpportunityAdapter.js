import { createStandardAgent } from '../shared/AgentExecutor.js';
import { executeActivity } from '../shared/ActivityExecutor.js';
import { EXECUTION_STATUS } from '../shared/ExecutionStatus.js';
import { FACT_TYPES } from '../shared/EvidenceManager.js';
import { MarketOpportunityAnalysisAgent } from '../../market-opportunity-analysis/MarketOpportunityAnalysisAgent.js';

/**
 * Canonical A2 adapter wrapping the preserved `MarketOpportunityAnalysisAgent` (Agent 02).
 * Preserves existing scoring weights, evidence restrictions, and anti-fabrication safeguards.
 */
export function createA2MarketOpportunityAgent(options = {}) {
  return createStandardAgent({
    agentId: 'A2',
    configsDir: options.configsDir,
    async runActivities({ config, input, context }) {
      const activities = [];
      const legacyAgent =
        options.opportunityAgent ||
        new MarketOpportunityAnalysisAgent({
          aiClient: context?.aiClient || null,
          promptConfigPath: options.promptConfigPath,
        });

      const res = await legacyAgent.run({
        companyProfile: input.companyProfile,
        marketEvidence: Array.isArray(input.marketEvidence) ? input.marketEvidence : [],
        tenantId: input.tenantId,
      });

      if (!res.ok || !res.report) {
        const failedAct = await executeActivity(
          {
            activityId: 'A2.1',
            activityName: 'Market Definition',
            classification: config.activity_classifications['A2.1'],
            async run() {
              return {
                status: EXECUTION_STATUS.FAILED,
                output: null,
                errorCode: res.errorCode || 'OPPORTUNITY_ANALYSIS_FAILED',
                errorMessage: res.errorMessage || 'Market opportunity analysis failed.',
              };
            },
          },
          context
        );
        activities.push(failedAct);
        return {
          status: EXECUTION_STATUS.FAILED,
          activities,
          output: null,
          errors: [{ errorCode: failedAct.errorCode, errorMessage: failedAct.errorMessage }],
        };
      }

      const report = res.report;
      for (const assumption of report.assumptions || []) {
        context?.evidenceManager?.addAssumption?.({
          statement: typeof assumption === 'string' ? assumption : JSON.stringify(assumption),
          activityId: 'A2.3',
        });
      }
      if (report.data_classification === 'PRELIMINARY_NO_EXTERNAL_RESEARCH') {
        context?.evidenceManager?.addMissingData?.({
          field: 'external_market_evidence',
          reason: 'No external market evidence supplied; opportunities marked PRELIMINARY.',
          activityId: 'A2.2',
        });
      } else {
        context?.evidenceManager?.addEvidence?.({
          source: 'a2_market_evidence',
          excerpt: `Market opportunity report built with external evidence (${(report.identified_opportunities || []).length} opportunities).`,
          factType: FACT_TYPES.VERIFIED_FACT,
          confidence: 0.8,
          activityId: 'A2.2',
        });
      }

      for (const [actId, actName, out] of [
        ['A2.1', 'Market Definition', report.company_context || report.market_definition || {}],
        ['A2.2', 'Market Data Collection', { data_classification: report.data_classification }],
        ['A2.3', 'Market Trend Analysis', { market_needs_and_gaps: report.market_needs_and_gaps || [] }],
        ['A2.4', 'Opportunity Identification', { count: (report.identified_opportunities || []).length }],
        ['A2.5', 'Opportunity Evaluation', report.identified_opportunities || []],
        ['A2.6', 'Opportunity Reporting', report],
      ]) {
        activities.push(
          await executeActivity(
            {
              activityId: actId,
              activityName: actName,
              classification: config.activity_classifications[actId],
              async run() {
                return { output: out };
              },
            },
            context
          )
        );
      }

      return {
        status: EXECUTION_STATUS.COMPLETED,
        activities,
        output: report,
      };
    },
  });
}

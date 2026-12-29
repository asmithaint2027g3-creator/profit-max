import { createStandardAgent } from '../shared/AgentExecutor.js';
import { executeActivity } from '../shared/ActivityExecutor.js';
import { EXECUTION_STATUS } from '../shared/ExecutionStatus.js';
import { createLlmExecutionService } from '../shared/LlmExecutionService.js';
import { FACT_TYPES } from '../shared/EvidenceManager.js';

const DEFAULT_EVALUATION_CRITERIA = [
  { criterion: 'a2_opportunity_score', weight: 0.35, description: 'Upstream A2 opportunity attractiveness & fit score' },
  { criterion: 'market_sizing_support', weight: 0.25, description: 'Availability of verified TAM/SAM/SOM sizing support (A4)' },
  { criterion: 'demand_signal_strength', weight: 0.20, description: 'Observed demand signal backing (A6)' },
  { criterion: 'icp_alignment', weight: 0.20, description: 'Alignment with validated or provisional ICP (A7)' },
];

export function createA8ProfitPoolPrioritisationAgent(options = {}) {
  return createStandardAgent({
    agentId: 'A8',
    configsDir: options.configsDir,
    async runActivities({ config, input, context }) {
      const activities = [];
      const llm = createLlmExecutionService(context?.aiClient);
      const marketOpp = input.marketOpportunityReport || {};
      const sizing = input.marketSizingReport || null;
      const competitive = input.competitiveIntelligenceReport || null;
      const demand = input.demandIntelligenceReport || null;
      const icp = input.idealCustomerProfile || {};

      // A8.1 Opportunity Consolidation (Deterministic)
      const a81 = await executeActivity(
        {
          activityId: 'A8.1',
          activityName: 'Opportunity Consolidation',
          classification: config.activity_classifications['A8.1'],
          async run() {
            const rawOpps = Array.isArray(marketOpp.identified_opportunities)
              ? marketOpp.identified_opportunities
              : Array.isArray(marketOpp.opportunities)
                ? marketOpp.opportunities
                : [];
            const seen = new Set();
            const consolidated = [];

            const hasSizing = Boolean(sizing?.tam?.value);
            const demandCount = Array.isArray(demand?.collected_signals) ? demand.collected_signals.length : 0;
            const compGapsCount = Array.isArray(competitive?.competitive_gaps) ? competitive.competitive_gaps.length : 0;
            const hasIcp = Boolean(icp?.four_layer_icp);

            for (const opp of rawOpps) {
              const title = String(opp?.title || opp?.opportunity_name || opp?.name || opp?.segment || '').trim();
              if (!title) continue;
              const key = title.toLowerCase();
              if (seen.has(key)) continue;
              seen.add(key);

              const a2Score =
                typeof opp?.composite_score === 'number'
                  ? opp.composite_score
                  : typeof opp?.weighted_score === 'number'
                    ? opp.weighted_score
                    : typeof opp?.score === 'number'
                      ? opp.score
                      : 50;

              consolidated.push({
                opportunity_name: title,
                target_segment: opp?.target_segment || opp?.segment || null,
                a2_score: Math.min(100, Math.max(0, a2Score)),
                has_sizing_evidence: hasSizing,
                demand_signals_count: demandCount,
                competitive_gaps_count: compGapsCount,
                has_icp_alignment: hasIcp,
              });
            }

            return { output: { consolidated_opportunities: consolidated } };
          },
        },
        context
      );
      activities.push(a81);
      const consolidated = a81.output?.consolidated_opportunities || [];

      // A8.2 Evaluation Criteria Definition (Planning + Reasoning)
      const a82 = await executeActivity(
        {
          activityId: 'A8.2',
          activityName: 'Evaluation Criteria Definition',
          classification: config.activity_classifications['A8.2'],
          async run() {
            return { output: { evaluation_criteria: DEFAULT_EVALUATION_CRITERIA } };
          },
        },
        context
      );
      activities.push(a82);

      // A8.3 Opportunity Scoring (Deterministic + Classification)
      const a83 = await executeActivity(
        {
          activityId: 'A8.3',
          activityName: 'Opportunity Scoring',
          classification: config.activity_classifications['A8.3'],
          async run() {
            const scored = consolidated.map((pool) => {
              const sizingScore = pool.has_sizing_evidence ? 80 : 20;
              const demandScore = pool.demand_signals_count >= 3 ? 85 : pool.demand_signals_count > 0 ? 60 : 20;
              const icpScore = pool.has_icp_alignment ? (icp.icp_mode === 'CUSTOMER_DATA_VALIDATED' ? 90 : 65) : 30;

              let rawScore =
                pool.a2_score * 0.35 + sizingScore * 0.25 + demandScore * 0.20 + icpScore * 0.20;

              const evidenceBacked = pool.has_sizing_evidence || pool.demand_signals_count > 0 || pool.competitive_gaps_count > 0;
              // Never award high scores without supporting evidence
              const cappedScore = evidenceBacked ? rawScore : Math.min(65, rawScore);
              const finalScore = Number(cappedScore.toFixed(2));

              context?.evidenceManager?.addEvidence?.({
                source: 'a8_deterministic_scorer',
                excerpt: `${pool.opportunity_name}: score=${finalScore} (evidenceBacked=${evidenceBacked})`,
                factType: FACT_TYPES.CALCULATED_VALUE,
                confidence: evidenceBacked ? 0.8 : 0.45,
                activityId: 'A8.3',
              });

              return {
                ...pool,
                evidence_backed: evidenceBacked,
                composite_score: finalScore,
                tier: finalScore >= 75 ? 'TIER_1' : finalScore >= 55 ? 'TIER_2' : 'TIER_3',
              };
            });

            return { output: { scoring_results: scored } };
          },
        },
        context
      );
      activities.push(a83);
      const scoringResults = a83.output?.scoring_results || [];

      // A8.4 Feasibility Assessment (Reasoning)
      const a84 = await executeActivity(
        {
          activityId: 'A8.4',
          activityName: 'Feasibility Assessment',
          classification: config.activity_classifications['A8.4'],
          async run() {
            if (scoringResults.length === 0) {
              return { output: { feasibility_assessments: [], risks_and_constraints: ['No consolidated opportunities available to assess.'] } };
            }

            if (llm.isAvailable()) {
              const llmRes = await llm.runStructuredJson({
                systemPrompt:
                  'Assess execution feasibility and risks for each scored profit pool as JSON {"feasibility_assessments": [{"opportunity_name": string, "feasibility": "HIGH"|"MEDIUM"|"LOW", "rationale": string}], "risks_and_constraints": string[]}.',
                untrustedContextJson: JSON.stringify({ scoringResults, companyProfile: input.companyProfile }),
                temperature: 0.2,
              });
              if (llmRes.ok && Array.isArray(llmRes.data?.feasibility_assessments)) {
                return {
                  output: {
                    feasibility_assessments: llmRes.data.feasibility_assessments,
                    risks_and_constraints: Array.isArray(llmRes.data.risks_and_constraints)
                      ? llmRes.data.risks_and_constraints
                      : [],
                  },
                };
              }
            }

            return {
              output: {
                feasibility_assessments: scoringResults.map((s) => ({
                  opportunity_name: s.opportunity_name,
                  feasibility: s.evidence_backed ? 'MEDIUM' : 'LOW',
                  rationale: s.evidence_backed
                    ? 'Supported by available upstream market/demand evidence.'
                    : 'Preliminary only; external sizing and demand signals are unavailable.',
                })),
                risks_and_constraints: scoringResults.some((s) => !s.evidence_backed)
                  ? ['One or more opportunities lack verified external sizing or demand signals.']
                  : [],
              },
            };
          },
        },
        context
      );
      activities.push(a84);

      // A8.5 Opportunity Ranking (Optimization + Goal-Oriented)
      const a85 = await executeActivity(
        {
          activityId: 'A8.5',
          activityName: 'Opportunity Ranking',
          classification: config.activity_classifications['A8.5'],
          async run() {
            const ranked = [...scoringResults]
              .sort((a, b) => {
                if (b.composite_score !== a.composite_score) return b.composite_score - a.composite_score;
                if (b.demand_signals_count !== a.demand_signals_count) return b.demand_signals_count - a.demand_signals_count;
                return a.opportunity_name.localeCompare(b.opportunity_name);
              })
              .map((item, idx) => ({ rank: idx + 1, ...item }));

            return { output: { ranked_profit_pools: ranked } };
          },
        },
        context
      );
      activities.push(a85);
      const rankedPools = a85.output?.ranked_profit_pools || [];

      // A8.6 Recommendation Generation (Planning + Reasoning)
      const a86 = await executeActivity(
        {
          activityId: 'A8.6',
          activityName: 'Recommendation Generation',
          classification: config.activity_classifications['A8.6'],
          async run() {
            if (rankedPools.length === 0) {
              return { output: { recommendations: [] } };
            }
            if (llm.isAvailable()) {
              const llmRes = await llm.runStructuredJson({
                systemPrompt:
                  'Generate GTM recommendations for the top ranked profit pools as JSON {"recommendations": [{"rank": number, "opportunity_name": string, "action": string}]}.',
                untrustedContextJson: JSON.stringify({ rankedPools: rankedPools.slice(0, 3), icp }),
                temperature: 0.2,
              });
              if (llmRes.ok && Array.isArray(llmRes.data?.recommendations)) {
                return { output: { recommendations: llmRes.data.recommendations } };
              }
            }
            return {
              output: {
                recommendations: rankedPools.slice(0, 3).map((p) => ({
                  rank: p.rank,
                  opportunity_name: p.opportunity_name,
                  action: p.evidence_backed
                    ? `Prioritize ${p.opportunity_name} (${p.tier}) targeting defined ICP segments.`
                    : `Validate ${p.opportunity_name} with primary customer discovery before committing GTM budget.`,
                })),
              },
            };
          },
        },
        context
      );
      activities.push(a86);

      // A8.7 Final Profit Pool Report (RAG + Reasoning)
      const a87 = await executeActivity(
        {
          activityId: 'A8.7',
          activityName: 'Final Profit Pool Report',
          classification: config.activity_classifications['A8.7'],
          async run() {
            const evSummary = context?.evidenceManager?.getSummary?.() || { evidence: [], assumptions: [], missingData: [] };
            return {
              output: {
                consolidated_opportunities: consolidated,
                evaluation_criteria: a82.output?.evaluation_criteria || DEFAULT_EVALUATION_CRITERIA,
                scoring_results: scoringResults,
                feasibility_assessments: a84.output?.feasibility_assessments || [],
                ranked_profit_pools: rankedPools,
                recommendations: a86.output?.recommendations || [],
                risks_and_constraints: a84.output?.risks_and_constraints || [],
                evidence_summary: evSummary,
              },
            };
          },
        },
        context
      );
      activities.push(a87);

      return {
        status: EXECUTION_STATUS.COMPLETED,
        activities,
        output: a87.output,
      };
    },
  });
}

import { createStandardAgent } from '../shared/AgentExecutor.js';
import { executeActivity } from '../shared/ActivityExecutor.js';
import { EXECUTION_STATUS } from '../shared/ExecutionStatus.js';
import { createLlmExecutionService } from '../shared/LlmExecutionService.js';
import { FACT_TYPES } from '../shared/EvidenceManager.js';
import { executeAuthorisedSearch, getSearchProviderStatus } from '../tools/SearchToolAdapter.js';
import { fetchTenantEntities } from '../tools/TenantDataAdapter.js';

function classifyRecency(isoDate) {
  if (!isoDate) return 'UNKNOWN';
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return 'UNKNOWN';
  const days = (Date.now() - ts) / (1000 * 60 * 60 * 24);
  if (days <= 30) return 'RECENT_30D';
  if (days <= 90) return 'RECENT_90D';
  return 'HISTORICAL';
}

export function createA6DemandSignalAgent(options = {}) {
  return createStandardAgent({
    agentId: 'A6',
    configsDir: options.configsDir,
    async runActivities({ config, input, context }) {
      const activities = [];
      const llm = createLlmExecutionService(context?.aiClient);
      const companyProfile = input.companyProfile || {};
      const tenantId = input.tenantId;

      // A6.1 Signal Source Identification (Planning + Tool-Using)
      const a61 = await executeActivity(
        {
          activityId: 'A6.1',
          activityName: 'Signal Source Identification',
          classification: config.activity_classifications['A6.1'],
          async run() {
            const tenantData = await fetchTenantEntities(
              tenantId,
              ['leads', 'opportunities', 'marketing_campaigns', 'website_analytics'],
              { toolConfig: context?.toolConfig }
            );
            const searchStatus = getSearchProviderStatus(process.env, context?.toolConfig);

            const register = [
              {
                source: 'tenant_crm_leads_opportunities',
                status:
                  (tenantData.recordsByType.leads?.length || 0) + (tenantData.recordsByType.opportunities?.length || 0) > 0
                    ? 'CONNECTED'
                    : 'DISCONNECTED_OR_EMPTY',
              },
              {
                source: 'tenant_marketing_campaigns',
                status: (tenantData.recordsByType.marketing_campaigns?.length || 0) > 0 ? 'CONNECTED' : 'DISCONNECTED_OR_EMPTY',
              },
              {
                source: 'tenant_website_analytics',
                status: (tenantData.recordsByType.website_analytics?.length || 0) > 0 ? 'CONNECTED' : 'DISCONNECTED_OR_EMPTY',
              },
              {
                source: 'authorised_public_search',
                status: searchStatus.configured ? 'CONNECTED' : 'UNAVAILABLE',
                provider: searchStatus.provider,
              },
            ];

            return { output: { signal_source_register: register, tenantData, searchConfigured: searchStatus.configured } };
          },
        },
        context
      );
      activities.push(a61);

      const tenantData = a61.output?.tenantData;
      const register = a61.output?.signal_source_register || [];

      // A6.2 Signal Collection (Tool-Using + RAG)
      const a62 = await executeActivity(
        {
          activityId: 'A6.2',
          activityName: 'Signal Collection',
          classification: config.activity_classifications['A6.2'],
          async run() {
            const signals = [];
            const limitations = [];

            const entityTypes = ['leads', 'opportunities', 'marketing_campaigns', 'website_analytics'];
            for (const et of entityTypes) {
              const rows = tenantData?.recordsByType?.[et] || [];
              if (rows.length === 0) {
                limitations.push(`Tenant source '${et}' is unavailable or has no synced records.`);
              } else {
                for (const row of rows.slice(0, 25)) {
                  signals.push({
                    source_type: et,
                    provider: row.provider || 'tenant_db',
                    timestamp: row.sourceTimestamp || row.updatedAt || null,
                    summary: row.payload?.name || row.payload?.campaign_name || row.payload?.stage || et,
                    payload: row.payload || {},
                  });
                }
              }
            }

            if (a61.output?.searchConfigured) {
              const q = `${companyProfile?.industry || ''} buying intent hiring expansion demand`.trim();
              const searchRes = await executeAuthorisedSearch(q, { toolConfig: context?.toolConfig, limit: 3 });
              if (searchRes.ok) {
                for (const item of searchRes.results) {
                  signals.push({
                    source_type: 'public_search_signal',
                    provider: searchRes.provider,
                    timestamp: item.retrievedAt,
                    summary: item.title,
                    source_url: item.url,
                    excerpt: item.snippet,
                  });
                }
              }
            } else {
              limitations.push('Authorised public search provider is unconfigured.');
            }

            if (signals.length === 0) {
              context?.evidenceManager?.addMissingData?.({
                field: 'demand_signals',
                reason: limitations.join(' '),
                activityId: 'A6.2',
              });
              return {
                status: EXECUTION_STATUS.UNAVAILABLE,
                output: { collected_signals: [], limitations },
                warnings: limitations,
              };
            }

            return { output: { collected_signals: signals, limitations } };
          },
        },
        context
      );
      activities.push(a62);

      const collectedSignals = a62.output?.collected_signals || [];
      const limitations = a62.output?.limitations || [];

      // A6.3 Signal Classification (Classification)
      const a63 = await executeActivity(
        {
          activityId: 'A6.3',
          activityName: 'Signal Classification',
          classification: config.activity_classifications['A6.3'],
          async run() {
            if (collectedSignals.length === 0) {
              return { status: EXECUTION_STATUS.SKIPPED_NO_VERIFIED_INPUTS, output: { classified_signals: [] } };
            }

            const categoryMap = {
              leads: 'pipeline_demand',
              opportunities: 'pipeline_demand',
              marketing_campaigns: 'campaign_engagement',
              website_analytics: 'web_intent',
              public_search_signal: 'public_market_signal',
            };

            const classified = collectedSignals.map((s) => ({
              ...s,
              signal_category: categoryMap[s.source_type] || 'other_signal',
              recency_bucket: classifyRecency(s.timestamp),
            }));

            return { output: { classified_signals: classified } };
          },
        },
        context
      );
      activities.push(a63);
      const classifiedSignals = a63.output?.classified_signals || [];

      // A6.4 Signal Strength Assessment (Reasoning + Classification)
      const a64 = await executeActivity(
        {
          activityId: 'A6.4',
          activityName: 'Signal Strength Assessment',
          classification: config.activity_classifications['A6.4'],
          async run() {
            if (classifiedSignals.length === 0) {
              return { status: EXECUTION_STATUS.SKIPPED_NO_VERIFIED_INPUTS, output: { signal_strength_scores: [] } };
            }

            const recencyWeight = { RECENT_30D: 90, RECENT_90D: 70, HISTORICAL: 40, UNKNOWN: 50 };
            const scored = classifiedSignals.map((s) => {
              const score = recencyWeight[s.recency_bucket] ?? 50;
              context?.evidenceManager?.addEvidence?.({
                source: s.provider || s.source_type,
                sourceUrl: s.source_url || null,
                retrievedAt: s.timestamp || new Date().toISOString(),
                excerpt: String(s.summary || s.signal_category),
                factType: FACT_TYPES.VERIFIED_FACT,
                confidence: score / 100,
                activityId: 'A6.4',
              });
              return {
                signal_category: s.signal_category,
                summary: s.summary,
                recency_bucket: s.recency_bucket,
                strength_score: score,
              };
            });

            return { output: { signal_strength_scores: scored } };
          },
        },
        context
      );
      activities.push(a64);

      // A6.5 Demand Pattern Analysis (Predictive + Reasoning)
      const a65 = await executeActivity(
        {
          activityId: 'A6.5',
          activityName: 'Demand Pattern Analysis',
          classification: config.activity_classifications['A6.5'],
          async run() {
            if (classifiedSignals.length === 0) {
              return {
                status: EXECUTION_STATUS.SKIPPED_NO_VERIFIED_INPUTS,
                output: { demand_patterns: [], supported_forecasts: null },
              };
            }

            const countsByCategory = {};
            for (const s of classifiedSignals) {
              countsByCategory[s.signal_category] = (countsByCategory[s.signal_category] || 0) + 1;
            }
            const deterministicPatterns = Object.entries(countsByCategory).map(
              ([cat, count]) => `${cat}: ${count} verified signal(s) observed`
            );

            let patterns = deterministicPatterns;
            if (llm.isAvailable()) {
              const llmRes = await llm.runStructuredJson({
                systemPrompt:
                  'Interpret verified demand signal counts into concise demand patterns as JSON {"demand_patterns": string[]}. Do not fabricate forecasts.',
                untrustedContextJson: JSON.stringify({ countsByCategory, sample: classifiedSignals.slice(0, 10) }),
                temperature: 0.2,
              });
              if (llmRes.ok && Array.isArray(llmRes.data?.demand_patterns) && llmRes.data.demand_patterns.length > 0) {
                patterns = llmRes.data.demand_patterns;
              }
            }

            return {
              output: {
                demand_patterns: patterns,
                supported_forecasts: classifiedSignals.length >= 3 ? 'DIRECTIONAL_ONLY_INSUFFICIENT_HISTORY' : null,
              },
            };
          },
        },
        context
      );
      activities.push(a65);

      // A6.6 Demand Intelligence Report (Reasoning + RAG)
      const a66 = await executeActivity(
        {
          activityId: 'A6.6',
          activityName: 'Demand Intelligence Report',
          classification: config.activity_classifications['A6.6'],
          async run() {
            const hasSignals = collectedSignals.length > 0;
            return {
              status: hasSignals ? EXECUTION_STATUS.COMPLETED : EXECUTION_STATUS.UNAVAILABLE,
              output: {
                status: hasSignals ? 'COMPLETED' : 'UNAVAILABLE',
                signal_source_register: register,
                collected_signals: collectedSignals,
                classified_signals: classifiedSignals,
                signal_strength_scores: a64.output?.signal_strength_scores || [],
                demand_patterns: a65.output?.demand_patterns || [],
                supported_forecasts: a65.output?.supported_forecasts || null,
                limitations,
              },
            };
          },
        },
        context
      );
      activities.push(a66);

      return {
        status: collectedSignals.length > 0 ? EXECUTION_STATUS.COMPLETED : EXECUTION_STATUS.UNAVAILABLE,
        activities,
        output: a66.output,
      };
    },
  });
}

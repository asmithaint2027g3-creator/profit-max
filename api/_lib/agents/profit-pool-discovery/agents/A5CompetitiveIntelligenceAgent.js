import { createStandardAgent } from '../shared/AgentExecutor.js';
import { executeActivity } from '../shared/ActivityExecutor.js';
import { EXECUTION_STATUS } from '../shared/ExecutionStatus.js';
import { createLlmExecutionService } from '../shared/LlmExecutionService.js';
import { FACT_TYPES } from '../shared/EvidenceManager.js';
import { executeAuthorisedSearch } from '../tools/SearchToolAdapter.js';
import { extractWebsiteEvidence } from '../../company-profile-extraction/extraction/website-extractor.js';

function extractVerifiedPricingSnippet(text) {
  if (typeof text !== 'string' || !text.trim()) return null;
  const match = text.match(/(?:\$|USD|EUR|£)\s?\d[\d,]*(?:\.\d{1,2})?(?:\s*\/\s*(?:mo|month|yr|year|user|seat))?/i);
  return match ? match[0].trim() : null;
}

export function createA5CompetitiveIntelligenceAgent(options = {}) {
  return createStandardAgent({
    agentId: 'A5',
    configsDir: options.configsDir,
    async runActivities({ config, input, context }) {
      const activities = [];
      const llm = createLlmExecutionService(context?.aiClient);
      const companyProfile = input.companyProfile || {};
      const geography = typeof input.geography === 'string' ? input.geography.trim() : '';
      const knownCompetitors = Array.isArray(input.knownCompetitors) ? input.knownCompetitors : [];

      // A5.1 Competitor Identification (Tool-Using + Classification)
      const a51 = await executeActivity(
        {
          activityId: 'A5.1',
          activityName: 'Competitor Identification',
          classification: config.activity_classifications['A5.1'],
          async run() {
            const candidates = [];
            const seenUrls = new Set();

            for (const kc of knownCompetitors) {
              const name = typeof kc === 'string' ? kc : kc?.name || kc?.url || '';
              const url = typeof kc === 'object' && kc?.url ? String(kc.url) : '';
              if (name || url) {
                if (url) seenUrls.add(url);
                candidates.push({
                  name: name || url,
                  url: url || null,
                  category: kc?.category === 'indirect' ? 'indirect' : 'direct',
                  source: 'user_supplied',
                });
              }
            }

            const query = `${companyProfile?.industry || companyProfile?.company_name || ''} competitors alternatives ${geography}`.trim();
            const searchRes = await executeAuthorisedSearch(query, {
              toolConfig: context?.toolConfig,
              fetchImpl: options.fetchImpl,
              limit: 5,
            });

            if (searchRes.configured && searchRes.ok) {
              for (const item of searchRes.results) {
                if (item.url && !seenUrls.has(item.url)) {
                  seenUrls.add(item.url);
                  candidates.push({
                    name: item.title || item.url,
                    url: item.url,
                    snippet: item.snippet,
                    retrievedAt: item.retrievedAt,
                    category: 'direct',
                    source: searchRes.provider,
                  });
                }
              }
            }

            if (candidates.length === 0) {
              return {
                status: EXECUTION_STATUS.UNAVAILABLE,
                output: { competitor_candidates: [], provider_message: searchRes.message || 'No competitors identified.' },
                warnings: [searchRes.message || 'No authorised search provider configured and no knownCompetitors supplied.'],
              };
            }

            return { output: { competitor_candidates: candidates, provider_message: null } };
          },
        },
        context
      );
      activities.push(a51);
      const candidates = a51.output?.competitor_candidates || [];

      // A5.2 Competitor Data Collection (RAG + Tool-Using)
      const a52 = await executeActivity(
        {
          activityId: 'A5.2',
          activityName: 'Competitor Data Collection',
          classification: config.activity_classifications['A5.2'],
          async run() {
            if (candidates.length === 0) {
              return {
                status: EXECUTION_STATUS.SKIPPED_NO_VERIFIED_INPUTS,
                output: { competitor_profiles: [] },
              };
            }

            const profiles = [];
            const extractFn = context?.toolConfig?.extractPageFn || extractWebsiteEvidence;

            for (const c of candidates.slice(0, 5)) {
              let excerpt = c.snippet || '';
              if (c.url) {
                try {
                  const pageRes = await extractFn(c.url, { timeoutMs: 5000 });
                  if (pageRes?.ok && Array.isArray(pageRes.pages) && pageRes.pages[0]?.text) {
                    excerpt = String(pageRes.pages[0].text).slice(0, 600);
                  }
                } catch {
                  // Keep snippet fallback
                }
              }

              const verifiedPricing = extractVerifiedPricingSnippet(excerpt);
              if (c.url || excerpt) {
                context?.evidenceManager?.addEvidence?.({
                  source: c.source || 'competitor_public_page',
                  sourceUrl: c.url || null,
                  retrievedAt: c.retrievedAt || new Date().toISOString(),
                  excerpt: excerpt || c.name,
                  factType: FACT_TYPES.VERIFIED_FACT,
                  confidence: c.url ? 0.75 : 0.5,
                  activityId: 'A5.2',
                });
              }

              profiles.push({
                name: c.name,
                url: c.url || null,
                category: c.category,
                summary_excerpt: excerpt || null,
                verified_pricing: verifiedPricing,
              });
            }

            return { output: { competitor_profiles: profiles } };
          },
        },
        context
      );
      activities.push(a52);
      const profiles = a52.output?.competitor_profiles || [];

      // A5.3 Offering Comparison (Reasoning)
      const a53 = await executeActivity(
        {
          activityId: 'A5.3',
          activityName: 'Offering Comparison',
          classification: config.activity_classifications['A5.3'],
          async run() {
            if (profiles.length === 0) {
              return { status: EXECUTION_STATUS.SKIPPED_NO_VERIFIED_INPUTS, output: { offering_comparison: [] } };
            }
            if (llm.isAvailable()) {
              const llmRes = await llm.runStructuredJson({
                systemPrompt:
                  'Compare competitor offerings against the target company using ONLY provided excerpts. Return JSON {"offering_comparison": [{"competitor": string, "key_offerings": string[], "pricing": string | null}]}.',
                untrustedContextJson: JSON.stringify({ companyProfile, competitor_profiles: profiles }),
                temperature: 0.2,
              });
              if (llmRes.ok && Array.isArray(llmRes.data?.offering_comparison)) {
                return { output: { offering_comparison: llmRes.data.offering_comparison } };
              }
            }
            return {
              output: {
                offering_comparison: profiles.map((p) => ({
                  competitor: p.name,
                  key_offerings: p.summary_excerpt ? [p.summary_excerpt.slice(0, 140)] : [],
                  pricing: p.verified_pricing,
                })),
              },
            };
          },
        },
        context
      );
      activities.push(a53);

      // A5.4 Positioning Analysis (Reasoning + RAG)
      const a54 = await executeActivity(
        {
          activityId: 'A5.4',
          activityName: 'Positioning Analysis',
          classification: config.activity_classifications['A5.4'],
          async run() {
            if (profiles.length === 0) {
              return { status: EXECUTION_STATUS.SKIPPED_NO_VERIFIED_INPUTS, output: { positioning_analysis: [] } };
            }
            if (llm.isAvailable()) {
              const llmRes = await llm.runStructuredJson({
                systemPrompt:
                  'Analyze competitor positioning grounded in provided competitor_profiles. Return JSON {"positioning_analysis": [{"competitor": string, "positioning_theme": string, "source_url": string | null}]}.',
                untrustedContextJson: JSON.stringify({ competitor_profiles: profiles }),
                temperature: 0.2,
              });
              if (llmRes.ok && Array.isArray(llmRes.data?.positioning_analysis)) {
                return { output: { positioning_analysis: llmRes.data.positioning_analysis } };
              }
            }
            return {
              output: {
                positioning_analysis: profiles.map((p) => ({
                  competitor: p.name,
                  positioning_theme: p.summary_excerpt ? p.summary_excerpt.slice(0, 160) : 'Positioning evidence unavailable',
                  source_url: p.url,
                })),
              },
            };
          },
        },
        context
      );
      activities.push(a54);

      // A5.5 Competitive Gap Identification (Goal-Oriented + Reasoning)
      const a55 = await executeActivity(
        {
          activityId: 'A5.5',
          activityName: 'Competitive Gap Identification',
          classification: config.activity_classifications['A5.5'],
          async run() {
            if (profiles.length === 0) {
              return {
                status: EXECUTION_STATUS.SKIPPED_NO_VERIFIED_INPUTS,
                output: { competitive_gaps: [], strategic_insights: [] },
              };
            }
            if (llm.isAvailable()) {
              const llmRes = await llm.runStructuredJson({
                systemPrompt:
                  'Identify defensible competitive gaps from the comparison and positioning analysis. Return JSON {"competitive_gaps": string[], "strategic_insights": string[]}.',
                untrustedContextJson: JSON.stringify({
                  companyProfile,
                  offering_comparison: a53.output?.offering_comparison,
                  positioning_analysis: a54.output?.positioning_analysis,
                }),
                temperature: 0.2,
              });
              if (llmRes.ok && Array.isArray(llmRes.data?.competitive_gaps)) {
                return {
                  output: {
                    competitive_gaps: llmRes.data.competitive_gaps,
                    strategic_insights: Array.isArray(llmRes.data.strategic_insights) ? llmRes.data.strategic_insights : [],
                  },
                };
              }
            }
            return {
              output: {
                competitive_gaps: ['Pricing transparency and differentiated mid-market packaging require deeper verification.'],
                strategic_insights: [`Analyzed ${profiles.length} competitor profile(s) from verified sources.`],
              },
            };
          },
        },
        context
      );
      activities.push(a55);

      // A5.6 Intelligence Reporting (RAG + Reasoning)
      const a56 = await executeActivity(
        {
          activityId: 'A5.6',
          activityName: 'Intelligence Reporting',
          classification: config.activity_classifications['A5.6'],
          async run() {
            const direct = profiles.filter((p) => p.category !== 'indirect');
            const indirect = profiles.filter((p) => p.category === 'indirect');
            const hasEvidence = profiles.length > 0;

            return {
              status: hasEvidence ? EXECUTION_STATUS.COMPLETED : EXECUTION_STATUS.UNAVAILABLE,
              output: {
                evidence_status: hasEvidence ? 'VERIFIED_PUBLIC_SOURCES' : 'UNAVAILABLE',
                direct_competitors: direct,
                indirect_competitors: indirect,
                offering_comparison: a53.output?.offering_comparison || [],
                positioning_analysis: a54.output?.positioning_analysis || [],
                competitive_gaps: a55.output?.competitive_gaps || [],
                strategic_insights: a55.output?.strategic_insights || [],
              },
            };
          },
        },
        context
      );
      activities.push(a56);

      return {
        status: profiles.length > 0 ? EXECUTION_STATUS.COMPLETED : EXECUTION_STATUS.UNAVAILABLE,
        activities,
        output: a56.output,
      };
    },
  });
}

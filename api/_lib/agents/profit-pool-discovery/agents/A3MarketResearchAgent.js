import { createStandardAgent } from '../shared/AgentExecutor.js';
import { executeActivity } from '../shared/ActivityExecutor.js';
import { EXECUTION_STATUS } from '../shared/ExecutionStatus.js';
import { createLlmExecutionService } from '../shared/LlmExecutionService.js';
import { FACT_TYPES } from '../shared/EvidenceManager.js';
import { executeAuthorisedSearch } from '../tools/SearchToolAdapter.js';
import { extractWebsiteEvidence } from '../../company-profile-extraction/extraction/website-extractor.js';

function buildDeterministicResearchPlan(companyProfile, geography, objectives) {
  const company = companyProfile?.company_name || 'Target Company';
  const industry = companyProfile?.industry || 'B2B market';
  const geo = geography || companyProfile?.location || 'Global';
  const obj = objectives || 'profit pool expansion';

  const queries = [
    `${industry} market trends ${geo}`.trim(),
    `${industry} customer demand drivers ${obj}`.trim(),
    `${company} ${industry} market size growth`.trim(),
  ].slice(0, 3);

  return {
    research_questions: [
      `What are the primary demand drivers and growth trends in ${industry} (${geo})?`,
      `Which customer pain points and underserved segments align with ${obj}?`,
    ],
    search_queries: queries,
  };
}

export function createA3MarketResearchAgent(options = {}) {
  return createStandardAgent({
    agentId: 'A3',
    configsDir: options.configsDir,
    async runActivities({ config, input, context }) {
      const activities = [];
      const llm = createLlmExecutionService(context?.aiClient);
      const companyProfile = input.companyProfile || {};
      const geography = typeof input.geography === 'string' ? input.geography.trim() : '';
      const objectives = typeof input.objectives === 'string' ? input.objectives.trim() : '';

      // A3.1 Research Question Definition (Planning)
      const a31 = await executeActivity(
        {
          activityId: 'A3.1',
          activityName: 'Research Question Definition',
          classification: config.activity_classifications['A3.1'],
          async run() {
            if (llm.isAvailable()) {
              const llmRes = await llm.runStructuredJson({
                systemPrompt:
                  'You are a Market Research Planner. Generate 2-3 concise research questions and 2-3 web search queries as JSON: {"research_questions": string[], "search_queries": string[]}. Do not invent facts.',
                untrustedContextJson: JSON.stringify({ companyProfile, geography, objectives }),
                temperature: 0.2,
              });
              if (llmRes.ok && Array.isArray(llmRes.data?.search_queries) && llmRes.data.search_queries.length > 0) {
                return {
                  output: {
                    research_questions: Array.isArray(llmRes.data.research_questions)
                      ? llmRes.data.research_questions.slice(0, 5)
                      : [],
                    search_queries: llmRes.data.search_queries.slice(0, 3).map(String),
                  },
                };
              }
            }
            return { output: buildDeterministicResearchPlan(companyProfile, geography, objectives) };
          },
        },
        context
      );
      activities.push(a31);

      const researchPlan = a31.output || buildDeterministicResearchPlan(companyProfile, geography, objectives);

      // A3.2 Source Discovery (Tool-Using)
      const a32 = await executeActivity(
        {
          activityId: 'A3.2',
          activityName: 'Source Discovery',
          classification: config.activity_classifications['A3.2'],
          async run() {
            const sourceRegister = [];
            const seenUrls = new Set();
            let providerName = 'none';
            let unavailableMessage = null;

            for (const query of researchPlan.search_queries) {
              const searchRes = await executeAuthorisedSearch(query, {
                toolConfig: context?.toolConfig,
                fetchImpl: options.fetchImpl,
                limit: 3,
              });
              if (!searchRes.configured) {
                unavailableMessage = searchRes.message;
                return {
                  status: EXECUTION_STATUS.UNAVAILABLE,
                  output: { source_register: [], provider: 'none', message: unavailableMessage },
                  warnings: [unavailableMessage],
                };
              }
              providerName = searchRes.provider;
              if (searchRes.ok) {
                for (const item of searchRes.results) {
                  if (item.url && !seenUrls.has(item.url)) {
                    seenUrls.add(item.url);
                    sourceRegister.push({ ...item, query });
                  }
                }
              }
            }

            return {
              status: sourceRegister.length > 0 ? EXECUTION_STATUS.COMPLETED : EXECUTION_STATUS.UNAVAILABLE,
              output: { source_register: sourceRegister, provider: providerName, message: null },
            };
          },
        },
        context
      );
      activities.push(a32);

      const sourceRegister = a32.output?.source_register || [];
      const hasSources = sourceRegister.length > 0;

      // A3.3 Information Extraction (RAG)
      const a33 = await executeActivity(
        {
          activityId: 'A3.3',
          activityName: 'Information Extraction',
          classification: config.activity_classifications['A3.3'],
          async run() {
            if (!hasSources) {
              return {
                status: EXECUTION_STATUS.SKIPPED_NO_VERIFIED_INPUTS,
                output: { extracted_evidence: [] },
                warnings: ['No authorised public sources discovered; skipping extraction.'],
              };
            }

            const extractedEvidence = [];
            const extractFn = context?.toolConfig?.extractPageFn || extractWebsiteEvidence;

            for (const src of sourceRegister.slice(0, 5)) {
              let excerpt = src.snippet || '';
              try {
                const pageRes = await extractFn(src.url, { timeoutMs: 5000 });
                if (pageRes?.ok && Array.isArray(pageRes.pages) && pageRes.pages[0]?.text) {
                  excerpt = String(pageRes.pages[0].text).slice(0, 600);
                }
              } catch {
                // Keep search snippet fallback safely
              }
              if (excerpt) {
                const entry = context?.evidenceManager?.addEvidence?.({
                  source: a32.output?.provider || 'authorised_search',
                  sourceUrl: src.url,
                  retrievedAt: src.retrievedAt || new Date().toISOString(),
                  excerpt,
                  factType: FACT_TYPES.VERIFIED_FACT,
                  confidence: 0.75,
                  activityId: 'A3.3',
                });
                extractedEvidence.push({
                  source_url: src.url,
                  title: src.title,
                  excerpt,
                  retrieved_at: entry?.retrievedAt || src.retrievedAt || new Date().toISOString(),
                });
              }
            }

            return { output: { extracted_evidence: extractedEvidence } };
          },
        },
        context
      );
      activities.push(a33);

      const extractedEvidence = a33.output?.extracted_evidence || [];

      // A3.4 Intelligence Analysis (Reasoning)
      const a34 = await executeActivity(
        {
          activityId: 'A3.4',
          activityName: 'Intelligence Analysis',
          classification: config.activity_classifications['A3.4'],
          async run() {
            if (extractedEvidence.length === 0) {
              return {
                status: EXECUTION_STATUS.SKIPPED_NO_VERIFIED_INPUTS,
                output: { preliminary_findings: [], research_insights: [] },
              };
            }
            if (llm.isAvailable()) {
              const llmRes = await llm.runStructuredJson({
                systemPrompt:
                  'Synthesize retrieved market evidence into JSON {"preliminary_findings": [{"claim": string, "source_url": string, "confidence": number}], "research_insights": string[]}. Cite ONLY provided source_url values.',
                untrustedContextJson: JSON.stringify({ researchPlan, extractedEvidence }),
                temperature: 0.2,
              });
              if (llmRes.ok && Array.isArray(llmRes.data?.preliminary_findings)) {
                return {
                  output: {
                    preliminary_findings: llmRes.data.preliminary_findings,
                    research_insights: Array.isArray(llmRes.data.research_insights) ? llmRes.data.research_insights : [],
                  },
                };
              }
            }
            return {
              output: {
                preliminary_findings: extractedEvidence.map((e) => ({
                  claim: e.excerpt.slice(0, 220),
                  source_url: e.source_url,
                  confidence: 0.7,
                })),
                research_insights: extractedEvidence.map((e) => `${e.title}: ${e.excerpt.slice(0, 160)}`),
              },
            };
          },
        },
        context
      );
      activities.push(a34);

      // A3.5 Evidence Validation (RAG + Classification)
      const a35 = await executeActivity(
        {
          activityId: 'A3.5',
          activityName: 'Evidence Validation',
          classification: config.activity_classifications['A3.5'],
          async run() {
            if (extractedEvidence.length === 0) {
              return {
                status: EXECUTION_STATUS.SKIPPED_NO_VERIFIED_INPUTS,
                output: { validated_findings: [], rejected_claims: [] },
              };
            }

            const allowedUrls = new Set(extractedEvidence.map((e) => e.source_url));
            const validatedFindings = [];
            const rejectedClaims = [];

            for (const finding of a34.output?.preliminary_findings || []) {
              if (finding?.source_url && allowedUrls.has(finding.source_url) && typeof finding.claim === 'string' && finding.claim.trim()) {
                const conf = typeof finding.confidence === 'number' ? Math.min(1, Math.max(0, finding.confidence)) : 0.7;
                validatedFindings.push({
                  claim: finding.claim.trim(),
                  source_url: finding.source_url,
                  reliability_tier: conf >= 0.8 ? 'HIGH' : conf >= 0.5 ? 'MEDIUM' : 'LOW',
                  confidence: conf,
                });
              } else {
                rejectedClaims.push({
                  claim: finding?.claim || 'Unnamed claim',
                  reason: 'Source URL not present in retrieved evidence.',
                });
              }
            }

            return { output: { validated_findings: validatedFindings, rejected_claims: rejectedClaims } };
          },
        },
        context
      );
      activities.push(a35);

      // A3.6 Research Report Generation (Reasoning + RAG)
      const a36 = await executeActivity(
        {
          activityId: 'A3.6',
          activityName: 'Research Report Generation',
          classification: config.activity_classifications['A3.6'],
          async run() {
            const dataGaps = [];
            if (!hasSources) {
              dataGaps.push(a32.output?.message || 'Authorised public search provider is unavailable.');
              context?.evidenceManager?.addMissingData?.({
                field: 'market_research_sources',
                reason: dataGaps[0],
                activityId: 'A3.6',
              });
            }
            if ((a35.output?.rejected_claims || []).length > 0) {
              dataGaps.push(`${a35.output.rejected_claims.length} ungrounded claim(s) were rejected during evidence validation.`);
            }

            const report = {
              status: hasSources ? 'COMPLETED' : 'UNAVAILABLE',
              research_plan: researchPlan,
              source_register: sourceRegister,
              extracted_evidence: extractedEvidence,
              validated_findings: a35.output?.validated_findings || [],
              research_insights: a34.output?.research_insights || [],
              data_gaps: dataGaps,
            };

            return {
              status: hasSources ? EXECUTION_STATUS.COMPLETED : EXECUTION_STATUS.UNAVAILABLE,
              output: report,
            };
          },
        },
        context
      );
      activities.push(a36);

      return {
        status: hasSources ? EXECUTION_STATUS.COMPLETED : EXECUTION_STATUS.UNAVAILABLE,
        activities,
        output: a36.output,
      };
    },
  });
}

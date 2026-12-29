import { createStandardAgent } from '../shared/AgentExecutor.js';
import { executeActivity } from '../shared/ActivityExecutor.js';
import { EXECUTION_STATUS } from '../shared/ExecutionStatus.js';
import { FACT_TYPES } from '../shared/EvidenceManager.js';
import { CompanyProfileExtractionAgent } from '../../company-profile-extraction/CompanyProfileExtractionAgent.js';

/**
 * Canonical A1 adapter wrapping the preserved `CompanyProfileExtractionAgent` (Agent 01).
 */
export function createA1CompanyProfileAgent(options = {}) {
  return createStandardAgent({
    agentId: 'A1',
    configsDir: options.configsDir,
    async runActivities({ config, input, context }) {
      const activities = [];
      const legacyAgent =
        options.companyAgent ||
        new CompanyProfileExtractionAgent({
          aiClient: context?.aiClient || null,
          promptConfigPath: options.promptConfigPath,
          fetchImpl: options.fetchImpl,
          dnsLookup: options.dnsLookup,
          websiteTimeoutMs: options.websiteTimeoutMs,
        });

      const res = await legacyAgent.run({
        websiteUrl: input.websiteUrl,
        tenantId: input.tenantId,
      });

      if (!res.ok || !res.profile) {
        const failedAct = await executeActivity(
          {
            activityId: 'A1.1',
            activityName: 'Company Data Collection',
            classification: config.activity_classifications['A1.1'],
            async run() {
              return {
                status: EXECUTION_STATUS.FAILED,
                output: null,
                errorCode: res.errorCode || 'EXTRACTION_FAILED',
                errorMessage: res.errorMessage || 'Company profile extraction failed.',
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

      const profile = res.profile;
      for (const ev of profile.evidence || []) {
        context?.evidenceManager?.addEvidence?.({
          source: 'company_website',
          sourceUrl: ev.page_url || profile.website_url,
          excerpt: ev.excerpt || null,
          factType: FACT_TYPES.VERIFIED_FACT,
          confidence: profile.confidence ?? 0.8,
          activityId: 'A1.2',
        });
      }
      for (const missing of profile.missing_information || []) {
        context?.evidenceManager?.addMissingData?.({
          field: String(missing),
          reason: 'Not found on retrieved company website pages.',
          activityId: 'A1.5',
        });
      }

      for (const [actId, actName, out] of [
        ['A1.1', 'Company Data Collection', { website_url: profile.website_url }],
        ['A1.2', 'Website Content Extraction', { evidence_count: (profile.evidence || []).length }],
        ['A1.3', 'Business Model Identification', { business_model: profile.business_model, revenue_streams: profile.revenue_streams }],
        ['A1.4', 'Product and Service Analysis', { products_services: profile.products_services, target_customers: profile.target_customers }],
        ['A1.5', 'Company Profile Synthesis', profile],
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
        output: profile,
      };
    },
  });
}

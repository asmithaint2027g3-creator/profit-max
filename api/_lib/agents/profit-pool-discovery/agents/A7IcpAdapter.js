import { createStandardAgent } from '../shared/AgentExecutor.js';
import { executeActivity } from '../shared/ActivityExecutor.js';
import { EXECUTION_STATUS } from '../shared/ExecutionStatus.js';
import { FACT_TYPES } from '../shared/EvidenceManager.js';
import { fetchTenantEntities } from '../tools/TenantDataAdapter.js';
import { IcpDefinitionAgent } from '../../icp-definition/IcpDefinitionAgent.js';

function computeHighValueCharacteristics(recordsByType) {
  const customers = recordsByType.customers || [];
  const accounts = recordsByType.accounts || [];
  const opportunities = recordsByType.opportunities || [];
  const totalRecords = customers.length + accounts.length + opportunities.length;

  if (totalRecords === 0) {
    return null;
  }

  let wonCount = 0;
  let closedCount = 0;
  let wonValueSum = 0;
  const industryCounts = {};

  for (const opp of opportunities) {
    const p = opp?.payload || {};
    const status = String(p.stage || p.status || p.closed_status || '').toLowerCase();
    const val = typeof p.amount === 'number' ? p.amount : typeof p.deal_value === 'number' ? p.deal_value : null;
    if (status.includes('won') || status === 'closed_won') {
      wonCount++;
      closedCount++;
      if (val !== null && Number.isFinite(val)) wonValueSum += val;
    } else if (status.includes('lost') || status === 'closed_lost') {
      closedCount++;
    }
    if (p.industry) {
      const ind = String(p.industry);
      industryCounts[ind] = (industryCounts[ind] || 0) + 1;
    }
  }

  for (const acc of [...accounts, ...customers]) {
    const ind = acc?.payload?.industry;
    if (ind) {
      const key = String(ind);
      industryCounts[key] = (industryCounts[key] || 0) + 1;
    }
  }

  const topIndustries = Object.entries(industryCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([industry, count]) => ({ industry, count }));

  return {
    total_customer_records: totalRecords,
    opportunities_analyzed: opportunities.length,
    won_deals: wonCount,
    win_rate: closedCount > 0 ? Number((wonCount / closedCount).toFixed(4)) : null,
    average_won_deal_value: wonCount > 0 && wonValueSum > 0 ? Number((wonValueSum / wonCount).toFixed(2)) : null,
    top_industries: topIndustries,
  };
}

/**
 * Canonical A7 adapter wrapping the preserved `IcpDefinitionAgent` (Agent 03)
 * and adding A7.1 Customer Data Collection and A7.3 High-Value Customer Analysis.
 */
export function createA7IcpDefinitionAgent(options = {}) {
  return createStandardAgent({
    agentId: 'A7',
    configsDir: options.configsDir,
    async runActivities({ config, input, context }) {
      const activities = [];
      const tenantId = input.tenantId;

      // A7.1 Customer Data Collection (Tool-Using)
      const a71 = await executeActivity(
        {
          activityId: 'A7.1',
          activityName: 'Customer Data Collection',
          classification: config.activity_classifications['A7.1'],
          async run() {
            const tenantData = await fetchTenantEntities(
              tenantId,
              ['customers', 'accounts', 'opportunities', 'revenue'],
              { toolConfig: context?.toolConfig }
            );
            const hasCrmData = tenantData.ok && tenantData.totalRecords > 0;
            if (!hasCrmData) {
              context?.evidenceManager?.addMissingData?.({
                field: 'customer_crm_records',
                reason: 'No tenant customer/account/opportunity records available; ICP will be marked PROVISIONAL.',
                activityId: 'A7.1',
              });
            } else {
              context?.evidenceManager?.addEvidence?.({
                source: 'tenant_crm_entities',
                excerpt: `Retrieved ${tenantData.totalRecords} tenant customer/account/opportunity records.`,
                factType: FACT_TYPES.VERIFIED_FACT,
                confidence: 0.9,
                activityId: 'A7.1',
              });
            }
            return {
              status: hasCrmData ? EXECUTION_STATUS.COMPLETED : EXECUTION_STATUS.UNAVAILABLE,
              output: {
                customer_dataset_status: hasCrmData ? 'CONNECTED' : 'UNAVAILABLE',
                total_records: tenantData.totalRecords,
                recordsByType: tenantData.recordsByType,
              },
            };
          },
        },
        context
      );
      activities.push(a71);

      const hasCrmData = a71.output?.customer_dataset_status === 'CONNECTED';

      // A7.3 High-Value Customer Analysis (Reasoning + Deterministic)
      const a73 = await executeActivity(
        {
          activityId: 'A7.3',
          activityName: 'High-Value Customer Analysis',
          classification: config.activity_classifications['A7.3'],
          async run() {
            if (!hasCrmData) {
              return {
                status: EXECUTION_STATUS.SKIPPED_NO_VERIFIED_INPUTS,
                output: null,
                warnings: ['CRM customer records unavailable; skipping empirical high-value customer analysis.'],
              };
            }
            const stats = computeHighValueCharacteristics(a71.output.recordsByType);
            return { output: stats };
          },
        },
        context
      );
      activities.push(a73);

      // Delegate A7.2, A7.4, A7.5, A7.6, A7.7 to preserved IcpDefinitionAgent (Agent 03)
      const legacyAgent =
        options.icpAgent ||
        new IcpDefinitionAgent({
          aiClient: context?.aiClient || null,
          promptConfigPath: options.promptConfigPath,
        });

      const legacyRes = await legacyAgent.run({
        companyProfile: input.companyProfile,
        marketOpportunityReport: input.marketOpportunityReport,
        tenantId,
      });

      if (!legacyRes.ok || !legacyRes.icp) {
        const failedAct = await executeActivity(
          {
            activityId: 'A7.4',
            activityName: 'ICP Attribute Identification',
            classification: config.activity_classifications['A7.4'],
            async run() {
              return {
                status: EXECUTION_STATUS.FAILED,
                output: null,
                errorCode: legacyRes.errorCode || 'ICP_GENERATION_FAILED',
                errorMessage: legacyRes.errorMessage || 'IcpDefinitionAgent failed.',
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

      const icpMode = hasCrmData ? 'CUSTOMER_DATA_VALIDATED' : 'PROVISIONAL';
      const icp = legacyRes.icp;

      for (const [actId, actName, out] of [
        ['A7.2', 'Customer Segmentation', { primary_target_segments: icp.primary_target_segments, secondary_target_segments: icp.secondary_target_segments }],
        ['A7.4', 'ICP Attribute Identification', icp.four_layer_icp],
        ['A7.5', 'ICP Rule Definition', { positive_fit_indicators: icp.positive_fit_indicators, exclusion_criteria: icp.exclusion_criteria }],
        ['A7.6', 'ICP Validation', { icp_mode: icpMode, confidence: icp.confidence }],
        ['A7.7', 'ICP Profile Generation', icp],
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
        output: {
          ...icp,
          customer_dataset_status: a71.output?.customer_dataset_status || 'UNAVAILABLE',
          high_value_characteristics: a73.output || null,
          icp_mode: icpMode,
        },
      };
    },
  });
}

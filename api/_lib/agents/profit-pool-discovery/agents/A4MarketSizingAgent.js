import { createStandardAgent } from '../shared/AgentExecutor.js';
import { executeActivity } from '../shared/ActivityExecutor.js';
import { EXECUTION_STATUS } from '../shared/ExecutionStatus.js';
import { createLlmExecutionService } from '../shared/LlmExecutionService.js';
import { FACT_TYPES } from '../shared/EvidenceManager.js';

function isPositiveFinite(val) {
  return typeof val === 'number' && Number.isFinite(val) && val > 0;
}

function isRatio(val) {
  return typeof val === 'number' && Number.isFinite(val) && val > 0 && val <= 1;
}

export function createA4MarketSizingAgent(options = {}) {
  return createStandardAgent({
    agentId: 'A4',
    configsDir: options.configsDir,
    async runActivities({ config, input, context }) {
      const activities = [];
      const llm = createLlmExecutionService(context?.aiClient);
      const companyProfile = input.companyProfile || {};
      const sizingInputs = input.sizingInputs || {};
      const geography = typeof input.geography === 'string' && input.geography.trim()
        ? input.geography.trim()
        : companyProfile?.location || 'Unspecified Geography';

      // A4.1 Market Scope Definition (Reasoning)
      const a41 = await executeActivity(
        {
          activityId: 'A4.1',
          activityName: 'Market Scope Definition',
          classification: config.activity_classifications['A4.1'],
          async run() {
            const defaultScope = {
              geography,
              target_segment: Array.isArray(companyProfile?.target_customers) && companyProfile.target_customers[0]
                ? String(companyProfile.target_customers[0])
                : companyProfile?.industry || 'Unspecified Segment',
              currency: typeof sizingInputs.currency === 'string' && sizingInputs.currency.trim()
                ? sizingInputs.currency.trim().toUpperCase()
                : 'USD',
              unit: 'annual_revenue',
            };

            if (llm.isAvailable()) {
              const llmRes = await llm.runStructuredJson({
                systemPrompt:
                  'Define the market sizing scope as JSON: {"geography": string, "target_segment": string, "currency": string, "unit": string}. Do not invent market sizes.',
                untrustedContextJson: JSON.stringify({ companyProfile, geography, currency: defaultScope.currency }),
                temperature: 0.1,
              });
              if (llmRes.ok && llmRes.data?.target_segment) {
                return {
                  output: {
                    geography: String(llmRes.data.geography || defaultScope.geography),
                    target_segment: String(llmRes.data.target_segment),
                    currency: defaultScope.currency,
                    unit: String(llmRes.data.unit || 'annual_revenue'),
                  },
                };
              }
            }
            return { output: defaultScope };
          },
        },
        context
      );
      activities.push(a41);
      const marketScope = a41.output;

      // A4.2 TAM Estimation (Deterministic + Reasoning)
      const a42 = await executeActivity(
        {
          activityId: 'A4.2',
          activityName: 'TAM Estimation',
          classification: config.activity_classifications['A4.2'],
          async run() {
            const verifiedTam = sizingInputs.verifiedTamValue;
            const pop = sizingInputs.targetPopulation;
            const arpu = sizingInputs.annualArpu;

            if (isPositiveFinite(verifiedTam)) {
              context?.evidenceManager?.addEvidence?.({
                source: sizingInputs.tamSource || 'verified_sizing_input',
                sourceUrl: sizingInputs.tamSourceUrl || null,
                excerpt: `Verified TAM value: ${verifiedTam} ${marketScope.currency}`,
                factType: FACT_TYPES.VERIFIED_FACT,
                confidence: 0.85,
                activityId: 'A4.2',
              });
              return {
                output: {
                  value: verifiedTam,
                  currency: marketScope.currency,
                  unit: marketScope.unit,
                  formula: 'TAM = verifiedTamValue',
                  method: 'top_down_verified',
                  source: sizingInputs.tamSource || 'verified_sizing_input',
                },
              };
            }

            if (isPositiveFinite(pop) && isPositiveFinite(arpu)) {
              const value = Number((pop * arpu).toFixed(2));
              context?.evidenceManager?.addEvidence?.({
                source: sizingInputs.tamSource || 'bottom_up_verified_inputs',
                sourceUrl: sizingInputs.tamSourceUrl || null,
                excerpt: `Bottom-up TAM = ${pop} * ${arpu} = ${value} ${marketScope.currency}`,
                factType: FACT_TYPES.CALCULATED_VALUE,
                confidence: 0.8,
                activityId: 'A4.2',
              });
              return {
                output: {
                  value,
                  currency: marketScope.currency,
                  unit: marketScope.unit,
                  formula: `TAM = targetPopulation (${pop}) * annualArpu (${arpu})`,
                  method: 'bottom_up_deterministic',
                  source: sizingInputs.tamSource || 'bottom_up_verified_inputs',
                },
              };
            }

            context?.evidenceManager?.addMissingData?.({
              field: 'tam',
              reason: 'Missing verifiedTamValue or (targetPopulation and annualArpu).',
              activityId: 'A4.2',
            });
            return {
              status: EXECUTION_STATUS.SKIPPED_NO_VERIFIED_INPUTS,
              output: null,
              warnings: ['TAM unavailable: essential verified inputs missing.'],
            };
          },
        },
        context
      );
      activities.push(a42);
      const tam = a42.output;

      // A4.3 SAM Estimation (Reasoning + Deterministic)
      const a43 = await executeActivity(
        {
          activityId: 'A4.3',
          activityName: 'SAM Estimation',
          classification: config.activity_classifications['A4.3'],
          async run() {
            const share = sizingInputs.serviceableShare;
            if (!tam || !isRatio(share)) {
              context?.evidenceManager?.addMissingData?.({
                field: 'sam',
                reason: !tam ? 'TAM unavailable.' : 'Missing valid serviceableShare in (0, 1].',
                activityId: 'A4.3',
              });
              return {
                status: EXECUTION_STATUS.SKIPPED_NO_VERIFIED_INPUTS,
                output: null,
              };
            }

            const value = Number((tam.value * share).toFixed(2));
            return {
              output: {
                value,
                currency: marketScope.currency,
                unit: marketScope.unit,
                formula: `SAM = TAM (${tam.value}) * serviceableShare (${share})`,
                serviceable_share: share,
              },
            };
          },
        },
        context
      );
      activities.push(a43);
      const sam = a43.output;

      // A4.4 SOM Estimation (Predictive + Reasoning)
      const a44 = await executeActivity(
        {
          activityId: 'A4.4',
          activityName: 'SOM Estimation',
          classification: config.activity_classifications['A4.4'],
          async run() {
            const captureRate = sizingInputs.captureRate;
            const horizonYears = isPositiveFinite(sizingInputs.horizonYears) ? sizingInputs.horizonYears : 3;
            if (!sam || !isRatio(captureRate)) {
              context?.evidenceManager?.addMissingData?.({
                field: 'som',
                reason: !sam ? 'SAM unavailable.' : 'Missing valid captureRate in (0, 1].',
                activityId: 'A4.4',
              });
              return {
                status: EXECUTION_STATUS.SKIPPED_NO_VERIFIED_INPUTS,
                output: null,
              };
            }

            const value = Number((sam.value * captureRate).toFixed(2));
            context?.evidenceManager?.addAssumption?.({
              statement: `Assumed ${horizonYears}-year obtainable capture rate of ${(captureRate * 100).toFixed(2)}% of SAM.`,
              basis: sizingInputs.captureBasis || 'explicit_sizing_parameter',
              activityId: 'A4.4',
            });
            return {
              output: {
                value,
                currency: marketScope.currency,
                unit: marketScope.unit,
                horizon_years: horizonYears,
                capture_rate: captureRate,
                formula: `SOM = SAM (${sam.value}) * captureRate (${captureRate})`,
              },
            };
          },
        },
        context
      );
      activities.push(a44);
      const som = a44.output;

      // A4.5 Assumption Validation (Deterministic + Classification)
      const a45 = await executeActivity(
        {
          activityId: 'A4.5',
          activityName: 'Assumption Validation',
          classification: config.activity_classifications['A4.5'],
          async run() {
            const validationErrors = [];
            if (tam && sam && sam.value > tam.value) {
              validationErrors.push('Invalid invariant: SAM exceeds TAM.');
            }
            if (sam && som && som.value > sam.value) {
              validationErrors.push('Invalid invariant: SOM exceeds SAM.');
            }

            const confidence = !tam
              ? 'UNAVAILABLE'
              : sam && som && sizingInputs.tamSourceUrl
                ? 'HIGH'
                : sam
                  ? 'MEDIUM'
                  : 'LOW';

            return {
              output: {
                validation_errors: validationErrors,
                confidence,
                classification: tam ? 'PARTIALLY_OR_FULLY_SIZED' : 'UNAVAILABLE',
              },
            };
          },
        },
        context
      );
      activities.push(a45);

      // A4.6 Market Sizing Report (RAG + Reasoning)
      const a46 = await executeActivity(
        {
          activityId: 'A4.6',
          activityName: 'Market Sizing Report',
          classification: config.activity_classifications['A4.6'],
          async run() {
            const evSummary = context?.evidenceManager?.getSummary?.() || { evidence: [], assumptions: [], missingData: [] };
            return {
              status: tam ? EXECUTION_STATUS.COMPLETED : EXECUTION_STATUS.UNAVAILABLE,
              output: {
                status: tam ? 'COMPLETED' : 'UNAVAILABLE',
                market_scope: marketScope,
                tam,
                sam,
                som,
                calculation_methodology: tam ? tam.method : 'UNAVAILABLE',
                assumptions: evSummary.assumptions,
                missing_inputs: evSummary.missingData,
                confidence: a45.output?.confidence || 'UNAVAILABLE',
                validation_errors: a45.output?.validation_errors || [],
              },
            };
          },
        },
        context
      );
      activities.push(a46);

      return {
        status: tam ? EXECUTION_STATUS.COMPLETED : EXECUTION_STATUS.UNAVAILABLE,
        activities,
        output: a46.output,
      };
    },
  });
}

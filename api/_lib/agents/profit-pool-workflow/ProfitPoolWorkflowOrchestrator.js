import { CompanyProfileExtractionAgent } from '../company-profile-extraction/CompanyProfileExtractionAgent.js';
import { MarketOpportunityAnalysisAgent } from '../market-opportunity-analysis/MarketOpportunityAnalysisAgent.js';
import { IcpDefinitionAgent } from '../icp-definition/IcpDefinitionAgent.js';
import { createAgentRegistry } from '../profit-pool-discovery/shared/AgentRegistry.js';
import { createExecutionContext } from '../profit-pool-discovery/shared/ExecutionContext.js';
import { EXECUTION_STATUS } from '../profit-pool-discovery/shared/ExecutionStatus.js';
import { executeWithRetry, normalizeAgentError } from '../profit-pool-discovery/shared/AgentErrorHandler.js';
import { validateTenantContext } from '../profit-pool-discovery/shared/AgentValidator.js';
import { FACT_TYPES } from '../profit-pool-discovery/shared/EvidenceManager.js';
import { createA1CompanyProfileAgent } from '../profit-pool-discovery/agents/A1CompanyProfileAdapter.js';
import { createA2MarketOpportunityAgent } from '../profit-pool-discovery/agents/A2MarketOpportunityAdapter.js';
import { createA3MarketResearchAgent } from '../profit-pool-discovery/agents/A3MarketResearchAgent.js';
import { createA4MarketSizingAgent } from '../profit-pool-discovery/agents/A4MarketSizingAgent.js';
import { createA5CompetitiveIntelligenceAgent } from '../profit-pool-discovery/agents/A5CompetitiveIntelligenceAgent.js';
import { createA6DemandSignalAgent } from '../profit-pool-discovery/agents/A6DemandSignalAgent.js';
import { createA7IcpDefinitionAgent } from '../profit-pool-discovery/agents/A7IcpAdapter.js';
import { createA8ProfitPoolPrioritisationAgent } from '../profit-pool-discovery/agents/A8ProfitPoolPrioritisationAgent.js';

function createSkippedStep() {
  return {
    status: 'SKIPPED',
    startedAt: null,
    completedAt: null,
    provider: null,
    model: null,
    errorCode: null,
    errorMessage: null,
  };
}

function toStepMetadata(res) {
  return {
    status: res.ok ? 'COMPLETED' : 'FAILED',
    startedAt: res.execution?.startedAt || null,
    completedAt: res.execution?.completedAt || new Date().toISOString(),
    provider: res.execution?.provider || null,
    model: res.execution?.model || null,
    errorCode: res.errorCode || null,
    errorMessage: res.errorMessage || null,
  };
}

export const DEFAULT_DAG_DEFINITION = Object.freeze([
  { id: 'A1', deps: [], required: true },
  { id: 'A3', deps: ['A1'], required: false },
  { id: 'A5', deps: ['A1'], required: false },
  { id: 'A6', deps: ['A1'], required: false },
  { id: 'A4', deps: ['A1', 'A3'], required: false },
  { id: 'A2', deps: ['A1', 'A3', 'A5', 'A6'], required: true },
  { id: 'A7', deps: ['A1', 'A2'], required: true },
  { id: 'A8', deps: ['A2', 'A4', 'A5', 'A6', 'A7'], required: true },
]);

/**
 * Validates DAG nodes for missing dependencies and circular cycles.
 * @param {Array<{ id: string, deps: string[] }>} nodes
 * @returns {{ ok: boolean, order: string[], errorCode: string | null, errorMessage: string | null }}
 */
export function validateDagGraph(nodes) {
  const nodeMap = new Map();
  for (const n of nodes || []) {
    if (!n?.id) {
      return { ok: false, order: [], errorCode: 'INVALID_DAG', errorMessage: 'DAG node missing id.' };
    }
    nodeMap.set(n.id, Array.isArray(n.deps) ? n.deps : []);
  }

  for (const [id, deps] of nodeMap.entries()) {
    for (const dep of deps) {
      if (!nodeMap.has(dep)) {
        return {
          ok: false,
          order: [],
          errorCode: 'INVALID_DAG_DEPENDENCY',
          errorMessage: `Node ${id} depends on unknown node ${dep}.`,
        };
      }
    }
  }

  const inDegree = new Map();
  const adj = new Map();
  for (const [id, deps] of nodeMap.entries()) {
    inDegree.set(id, deps.length);
    adj.set(id, []);
  }
  for (const [id, deps] of nodeMap.entries()) {
    for (const dep of deps) {
      adj.get(dep).push(id);
    }
  }

  const queue = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const order = [];
  while (queue.length > 0) {
    const curr = queue.shift();
    order.push(curr);
    for (const next of adj.get(curr)) {
      inDegree.set(next, inDegree.get(next) - 1);
      if (inDegree.get(next) === 0) queue.push(next);
    }
  }

  if (order.length !== nodeMap.size) {
    return {
      ok: false,
      order: [],
      errorCode: 'CIRCULAR_DEPENDENCY',
      errorMessage: 'Circular dependency detected in Profit Pool Discovery DAG.',
    };
  }

  return { ok: true, order, errorCode: null, errorMessage: null };
}

function hasVerifiedSizingInputs(input) {
  const s = input?.sizingInputs;
  if (!s || typeof s !== 'object') return false;
  const hasTopDown = typeof s.verifiedTamValue === 'number' && Number.isFinite(s.verifiedTamValue) && s.verifiedTamValue > 0;
  const hasBottomUp =
    typeof s.targetPopulation === 'number' &&
    Number.isFinite(s.targetPopulation) &&
    s.targetPopulation > 0 &&
    typeof s.annualArpu === 'number' &&
    Number.isFinite(s.annualArpu) &&
    s.annualArpu > 0;
  return hasTopDown || hasBottomUp;
}

async function runWithConcurrency(tasks, maxConcurrency = 3) {
  const limit = Math.max(1, Number(maxConcurrency) || 3);
  const results = new Array(tasks.length);
  let idx = 0;

  async function worker() {
    while (idx < tasks.length) {
      const current = idx++;
      results[current] = await tasks[current]();
    }
  }

  const workers = Array.from({ length: Math.min(limit, tasks.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

/**
 * Coordinates both the preserved 3-agent sequential `run()` workflow and
 * the 8-agent, 49-activity dependency-aware `runDag()` workflow.
 */
export class ProfitPoolWorkflowOrchestrator {
  /**
   * @param {{
   *   aiClient?: any,
   *   agent01?: CompanyProfileExtractionAgent,
   *   agent02?: MarketOpportunityAnalysisAgent,
   *   agent03?: IcpDefinitionAgent,
   *   agents?: Record<string, any>,
   *   dagDefinition?: Array<{ id: string, deps: string[], required?: boolean }>,
   *   maxConcurrency?: number,
   *   maxRetries?: number
   * }} [options]
   */
  constructor(options = {}) {
    this.aiClient = options.aiClient ?? null;
    this.agent01 = options.agent01 || new CompanyProfileExtractionAgent({ aiClient: this.aiClient });
    this.agent02 = options.agent02 || new MarketOpportunityAnalysisAgent({ aiClient: this.aiClient });
    this.agent03 = options.agent03 || new IcpDefinitionAgent({ aiClient: this.aiClient });
    this.dagDefinition = options.dagDefinition || DEFAULT_DAG_DEFINITION;
    this.maxConcurrency = typeof options.maxConcurrency === 'number' && options.maxConcurrency > 0 ? options.maxConcurrency : 3;
    this.maxRetries = typeof options.maxRetries === 'number' && options.maxRetries >= 0 ? options.maxRetries : 1;

    const customAgents = options.agents || {};
    this.dagAgents = {
      A1: customAgents.A1 || createA1CompanyProfileAgent({ companyAgent: options.agent01 }),
      A2: customAgents.A2 || createA2MarketOpportunityAgent({ opportunityAgent: options.agent02 }),
      A3: customAgents.A3 || createA3MarketResearchAgent(),
      A4: customAgents.A4 || createA4MarketSizingAgent(),
      A5: customAgents.A5 || createA5CompetitiveIntelligenceAgent(),
      A6: customAgents.A6 || createA6DemandSignalAgent(),
      A7: customAgents.A7 || createA7IcpDefinitionAgent({ icpAgent: options.agent03 }),
      A8: customAgents.A8 || createA8ProfitPoolPrioritisationAgent(),
    };
    this.registry = createAgentRegistry();
  }

  /**
   * Preserved 3-agent sequential workflow (`A1 -> A2 -> A7`).
   * @param {{ websiteUrl: string, tenantId: string, marketEvidence?: Array<{ page_url: string, excerpt: string }> }} input
   */
  async run(input) {
    const startedAt = new Date().toISOString();
    const steps = {
      company_profile_extraction: createSkippedStep(),
      market_opportunity_analysis: createSkippedStep(),
      icp_definition: createSkippedStep(),
    };

    if (!input?.tenantId || typeof input.tenantId !== 'string' || !input.tenantId.trim()) {
      return {
        ok: false,
        status: 'FAILED',
        failedStage: 'validation',
        errorCode: 'UNAUTHORIZED_TENANT',
        errorMessage: 'Authenticated tenant context is required.',
        outputs: { companyProfile: null, marketOpportunityReport: null, idealCustomerProfile: null },
        steps,
        startedAt,
        completedAt: new Date().toISOString(),
      };
    }

    const tenantId = input.tenantId.trim();
    const websiteUrl = typeof input.websiteUrl === 'string' ? input.websiteUrl.trim() : '';
    if (!websiteUrl) {
      return {
        ok: false,
        status: 'FAILED',
        failedStage: 'company_profile_extraction',
        errorCode: 'INVALID_URL',
        errorMessage: 'Company Website URL is required.',
        outputs: { companyProfile: null, marketOpportunityReport: null, idealCustomerProfile: null },
        steps,
        startedAt,
        completedAt: new Date().toISOString(),
      };
    }

    // Step 1: Agent 01
    const res1 = await this.agent01.run({ websiteUrl, tenantId });
    steps.company_profile_extraction = toStepMetadata(res1);
    if (!res1.ok || !res1.profile) {
      return {
        ok: false,
        status: 'FAILED',
        failedStage: 'company_profile_extraction',
        errorCode: res1.errorCode || 'EXTRACTION_FAILED',
        errorMessage: res1.errorMessage || 'Company profile extraction failed.',
        outputs: { companyProfile: null, marketOpportunityReport: null, idealCustomerProfile: null },
        steps,
        startedAt,
        completedAt: new Date().toISOString(),
      };
    }

    // Step 2: Agent 02
    const res2 = await this.agent02.run({
      companyProfile: res1.profile,
      marketEvidence: Array.isArray(input.marketEvidence) ? input.marketEvidence : [],
      tenantId,
    });
    steps.market_opportunity_analysis = toStepMetadata(res2);
    if (!res2.ok || !res2.report) {
      return {
        ok: false,
        status: 'PARTIAL_FAILURE',
        failedStage: 'market_opportunity_analysis',
        errorCode: res2.errorCode || 'OPPORTUNITY_ANALYSIS_FAILED',
        errorMessage: res2.errorMessage || 'Market opportunity analysis failed.',
        outputs: { companyProfile: res1.profile, marketOpportunityReport: null, idealCustomerProfile: null },
        steps,
        startedAt,
        completedAt: new Date().toISOString(),
      };
    }

    // Step 3: Agent 03
    const res3 = await this.agent03.run({
      companyProfile: res1.profile,
      marketOpportunityReport: res2.report,
      tenantId,
    });
    steps.icp_definition = toStepMetadata(res3);
    if (!res3.ok || !res3.icp) {
      return {
        ok: false,
        status: 'PARTIAL_FAILURE',
        failedStage: 'icp_definition',
        errorCode: res3.errorCode || 'ICP_GENERATION_FAILED',
        errorMessage: res3.errorMessage || 'ICP definition failed.',
        outputs: { companyProfile: res1.profile, marketOpportunityReport: res2.report, idealCustomerProfile: null },
        steps,
        startedAt,
        completedAt: new Date().toISOString(),
      };
    }

    return {
      ok: true,
      status: 'COMPLETED',
      failedStage: null,
      errorCode: null,
      errorMessage: null,
      outputs: {
        companyProfile: res1.profile,
        marketOpportunityReport: res2.report,
        idealCustomerProfile: res3.icp,
      },
      steps,
      startedAt,
      completedAt: new Date().toISOString(),
    };
  }

  /**
   * Executes the 8-agent, 49-activity Profit Pool Discovery DAG with bounded parallelism,
   * conditional execution, evidence propagation, and tenant isolation.
   * @param {{
   *   websiteUrl: string,
   *   tenantId: string,
   *   geography?: string,
   *   objectives?: string,
   *   knownCompetitors?: any[],
   *   sizingInputs?: Record<string, any>,
   *   marketEvidence?: Array<{ page_url: string, excerpt: string }>
   * }} input
   * @param {{
   *   tenantId?: string,
   *   workflowId?: string,
   *   executionId?: string,
   *   aiClient?: any,
   *   toolConfig?: Record<string, any>,
   *   signal?: AbortSignal | null
   * }} [contextOptions]
   */
  async runDag(input, contextOptions = {}) {
    const startedAt = new Date().toISOString();
    const authTenant = contextOptions.tenantId || input?.tenantId;
    const tenantCheck = validateTenantContext({ tenantId: authTenant }, input);
    if (!tenantCheck.ok) {
      return {
        ok: false,
        status: EXECUTION_STATUS.FAILED,
        errorCode: tenantCheck.errorCode,
        errorMessage: tenantCheck.errorMessage,
        outputs: {},
        agentResults: {},
        steps: {},
        evidenceSummary: { verifiedFacts: [], aiInterpretations: [], assumptions: [], calculatedValues: [], unavailable: [] },
        startedAt,
        completedAt: new Date().toISOString(),
      };
    }

    const dagCheck = validateDagGraph(this.dagDefinition);
    if (!dagCheck.ok) {
      return {
        ok: false,
        status: EXECUTION_STATUS.FAILED,
        errorCode: dagCheck.errorCode,
        errorMessage: dagCheck.errorMessage,
        outputs: {},
        agentResults: {},
        steps: {},
        evidenceSummary: { verifiedFacts: [], aiInterpretations: [], assumptions: [], calculatedValues: [], unavailable: [] },
        startedAt,
        completedAt: new Date().toISOString(),
      };
    }

    const context = createExecutionContext({
      tenantId: tenantCheck.tenantId,
      workflowId: contextOptions.workflowId,
      executionId: contextOptions.executionId,
      aiClient: contextOptions.aiClient !== undefined ? contextOptions.aiClient : this.aiClient,
      toolConfig: contextOptions.toolConfig || {},
      signal: contextOptions.signal || null,
    });

    const nodeStates = new Map();
    for (const node of this.dagDefinition) {
      nodeStates.set(node.id, {
        ...node,
        status: EXECUTION_STATUS.PENDING,
        result: null,
        startedAt: null,
        completedAt: null,
        durationMs: 0,
        retryCount: 0,
      });
    }

    const pending = new Set(this.dagDefinition.map((n) => n.id));
    let failedRequiredNode = null;

    const buildAgentInput = (nodeId) => {
      const getOut = (id) => nodeStates.get(id)?.result?.output || null;
      const companyProfile = getOut('A1');
      const a3Out = getOut('A3');
      const a4Out = getOut('A4');
      const a5Out = getOut('A5');
      const a6Out = getOut('A6');
      const a2Out = getOut('A2');
      const a7Out = getOut('A7');

      const propagatedEvidence = [
        ...(Array.isArray(input?.marketEvidence) ? input.marketEvidence : []),
        ...((a3Out?.validated_findings || []).map((f) => ({
          page_url: f.source_url,
          excerpt: f.claim,
        }))),
      ];

      switch (nodeId) {
        case 'A1':
          return { websiteUrl: input?.websiteUrl || '', tenantId: tenantCheck.tenantId };
        case 'A3':
          return { companyProfile, geography: input?.geography, objectives: input?.objectives, tenantId: tenantCheck.tenantId };
        case 'A4':
          return {
            companyProfile,
            marketResearchReport: a3Out,
            sizingInputs: input?.sizingInputs || null,
            geography: input?.geography,
            tenantId: tenantCheck.tenantId,
          };
        case 'A5':
          return {
            companyProfile,
            geography: input?.geography,
            knownCompetitors: input?.knownCompetitors,
            tenantId: tenantCheck.tenantId,
          };
        case 'A6':
          return { companyProfile, geography: input?.geography, tenantId: tenantCheck.tenantId };
        case 'A2':
          return { companyProfile, marketEvidence: propagatedEvidence, tenantId: tenantCheck.tenantId };
        case 'A7':
          return { companyProfile, marketOpportunityReport: a2Out, tenantId: tenantCheck.tenantId };
        case 'A8':
          return {
            companyProfile,
            marketOpportunityReport: a2Out,
            marketSizingReport: a4Out,
            competitiveIntelligenceReport: a5Out,
            demandIntelligenceReport: a6Out,
            idealCustomerProfile: a7Out,
            tenantId: tenantCheck.tenantId,
          };
        default:
          return { tenantId: tenantCheck.tenantId };
      }
    };

    while (pending.size > 0) {
      const ready = [];
      for (const id of pending) {
        const state = nodeStates.get(id);
        const depsSettled = state.deps.every((d) => !pending.has(d));
        if (depsSettled) ready.push(state);
      }

      if (ready.length === 0) {
        break;
      }

      await runWithConcurrency(
        ready.map((state) => async () => {
          pending.delete(state.id);
          const reqDepFailed = state.deps.some((d) => {
            const depNode = nodeStates.get(d);
            return depNode?.required && depNode.status === EXECUTION_STATUS.FAILED;
          });

          if (failedRequiredNode || reqDepFailed) {
            state.status = EXECUTION_STATUS.SKIPPED;
            state.startedAt = new Date().toISOString();
            state.completedAt = state.startedAt;
            return;
          }

          if (state.id === 'A4' && !hasVerifiedSizingInputs(input)) {
            state.status = EXECUTION_STATUS.SKIPPED_NO_VERIFIED_INPUTS;
            state.startedAt = new Date().toISOString();
            state.completedAt = state.startedAt;
            context.evidenceManager.addMissingData({
              field: 'A4_sizing_inputs',
              reason: 'A4 skipped: no verified TAM/SAM/SOM inputs provided.',
              activityId: 'A4.2',
            });
            return;
          }

          const nodeStart = Date.now();
          state.startedAt = new Date().toISOString();
          state.status = EXECUTION_STATUS.RUNNING;
          const agent = this.dagAgents[state.id];
          const agentInput = buildAgentInput(state.id);

          try {
            const { result, attempts } = await executeWithRetry(
              () => agent.execute(agentInput, context),
              {
                maxRetries: this.maxRetries,
                shouldRetry: (res) =>
                  Boolean(
                    res?.status === EXECUTION_STATUS.FAILED &&
                      (res.errors || []).some((e) => e?.errorCode === 'LLM_TIMEOUT' || e?.errorCode === 'LLM_RATE_LIMITED')
                  ),
              }
            );
            state.retryCount = Math.max(0, attempts - 1);
            state.result = result;
            state.status = result.status || EXECUTION_STATUS.COMPLETED;
          } catch (err) {
            const norm = normalizeAgentError(err);
            state.status = EXECUTION_STATUS.FAILED;
            state.result = {
              agentId: state.id,
              executionId: context.executionId,
              status: EXECUTION_STATUS.FAILED,
              activities: [],
              output: null,
              errors: [{ errorCode: norm.errorCode, errorMessage: norm.errorMessage }],
            };
          } finally {
            state.completedAt = new Date().toISOString();
            state.durationMs = Date.now() - nodeStart;
            if (state.required && state.status === EXECUTION_STATUS.FAILED && !failedRequiredNode) {
              failedRequiredNode = state.id;
            }
          }
        }),
        this.maxConcurrency
      );
    }

    const agentResults = {};
    const steps = {};
    for (const [id, st] of nodeStates.entries()) {
      agentResults[id] = st.result;
      steps[id] = {
        agentId: id,
        executionId: context.executionId,
        tenantId: tenantCheck.tenantId,
        status: st.status,
        startedAt: st.startedAt,
        completedAt: st.completedAt,
        durationMs: st.durationMs,
        retryCount: st.retryCount,
        activities: (st.result?.activities || []).map((a) => ({
          agentId: id,
          activityId: a.activityId,
          activityName: a.activityName,
          executionId: context.executionId,
          tenantId: tenantCheck.tenantId,
          status: a.status,
          startedAt: a.startedAt,
          completedAt: a.completedAt,
          errorCode: a.errorCode || null,
          errorMessage: a.errorMessage || null,
        })),
        errors: st.result?.errors || [],
      };
    }

    const rawEvidence = context.evidenceManager.getSummary();
    const evidenceSummary = {
      verifiedFacts: rawEvidence.evidence.filter((e) => e.factType === FACT_TYPES.VERIFIED_FACT),
      aiInterpretations: rawEvidence.evidence.filter((e) => e.factType === FACT_TYPES.AI_INTERPRETATION),
      calculatedValues: rawEvidence.evidence.filter((e) => e.factType === FACT_TYPES.CALCULATED_VALUE),
      assumptions: rawEvidence.assumptions,
      unavailable: rawEvidence.missingData,
    };

    const ok = !failedRequiredNode;
    const failedState = failedRequiredNode ? nodeStates.get(failedRequiredNode) : null;
    const firstErr = failedState?.result?.errors?.[0] || null;

    return {
      ok,
      status: ok ? EXECUTION_STATUS.COMPLETED : EXECUTION_STATUS.FAILED,
      executionId: context.executionId,
      workflowId: context.workflowId,
      failedStage: failedRequiredNode,
      errorCode: firstErr?.errorCode || null,
      errorMessage: firstErr?.errorMessage || null,
      outputs: {
        companyProfile: nodeStates.get('A1')?.result?.output || null,
        marketOpportunityReport: nodeStates.get('A2')?.result?.output || null,
        marketResearchReport: nodeStates.get('A3')?.result?.output || null,
        marketSizingReport: nodeStates.get('A4')?.result?.output || null,
        competitiveIntelligenceReport: nodeStates.get('A5')?.result?.output || null,
        demandIntelligenceReport: nodeStates.get('A6')?.result?.output || null,
        idealCustomerProfile: nodeStates.get('A7')?.result?.output || null,
        finalProfitPoolReport: nodeStates.get('A8')?.result?.output || null,
      },
      steps,
      agentResults,
      evidenceSummary,
      logs: context.logger.getEntries(),
      startedAt,
      completedAt: new Date().toISOString(),
    };
  }
}

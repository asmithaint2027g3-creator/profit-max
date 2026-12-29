# Profit Pool Discovery — Phased Implementation Plan

## Phase 0 — Repository Audit & Activity-Level Design (Current)
- **Deliverables:** All 5 documents in `docs/profit-pool-discovery/`.
- **Gate:** Stop and await explicit user approval before modifying application code.

## Phase 1 — Configuration & Execution Foundation
1. Restore/re-integrate shared LLM Factory (`api/_lib/agents/llm-factory/LlmFactory.js`, `VaayaAiClient.js`) without duplicating provider logic.
2. Create `api/_lib/agents/profit-pool-discovery/configs/A1-*.json` through `A8-*.json` containing all mandatory template fields and 49 activity definitions.
3. Implement `shared/` modules: `AgentConfigLoader`, `AgentRegistry`, `AgentExecutor`, `ActivityExecutor`, `LlmExecutionService`, `EvidenceManager`, `SearchToolAdapter`, `TenantDataAdapter`, and `AgentValidator`.
4. Add Phase 1 unit tests verifying JSON config schemas, registry mappings, validator rules, and LLM Factory integration.

## Phase 2 — Complete Agent Implementation (49 Activities)
1. Wrap `A1` (`CompanyProfileExtractionAgent.js`), `A2` (`MarketOpportunityAnalysisAgent.js`), and `A7` (`IcpDefinitionAgent.js` + `A7.1`/`A7.3` CRM data collection/analysis) via clean adapters without altering their preserved core logic or A2 scoring weights.
2. Implement `A3MarketResearchAgent.js` (`A3.1`–`A3.6`).
3. Implement `A4MarketSizingAgent.js` (`A4.1`–`A4.6`, deterministic math + strict null handling).
4. Implement `A5CompetitiveIntelligenceAgent.js` (`A5.1`–`A5.6`).
5. Implement `A6DemandSignalAgent.js` (`A6.1`–`A6.6`).
6. Implement `A8ProfitPoolPrioritisationAgent.js` (`A8.1`–`A8.7`).
7. Add unit tests for every agent and all 49 activities.

## Phase 3 — DAG & Workflow Integration
1. Restore and extend `api/_lib/agents/profit-pool-workflow/ProfitPoolWorkflowOrchestrator.js` with `runDag(input, context)` while preserving `run(input)` backward compatibility.
2. Implement Wave 1–5 DAG dependencies, parallel execution (`Promise.allSettled`), conditional skipping, joins, failure propagation, and bounded retries.
3. Persist DAG run state and outputs under authenticated `tenantId` via `standardBusinessModel.ts`.
4. Add DAG unit and integration tests (parallelism, conditional skip, failure propagation, tenant isolation).

## Phase 4 — Application Integration
1. Connect `profitPoolWorkflowHandler.ts` (via `api/customer.ts` / `handler.ts`) to support `runDag` while keeping `11/12` Vercel function count.
2. Update `apps/customer/src/components/ProfitPoolWorkflowPanel.tsx` for the simple Customer journey (company URL, geography, objectives, optional docs -> overall status -> consolidated Profit Pool Discovery report).
3. Add detailed 8-agent / 49-activity execution monitoring in `apps/admin` connected to real backend execution logs/metadata.

## Phase 5 — End-to-End Testing & Verification
1. Verify all 8 JSON configs, 8 agent interfaces, 49 activities, LLM Factory, authorised search, evidence grounding, deterministic math, DAG execution, tenant isolation, and backward compatibility.
2. Run all unit, integration, E2E tests, plus Customer and Admin TypeScript checks and production builds.
3. Deliver Final Delivery Report.

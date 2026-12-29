# Profit Pool Discovery — Agent Architecture

## 1. High-Level System Architecture

```mermaid
flowchart TB
    UI_Cust["Customer UI (ProfitPoolWorkflowPanel)"] -->|"POST /api/customer?route=profit-pool-workflow-run"| API["profitPoolWorkflowHandler.ts"]
    UI_Admin["Admin UI (Execution Monitor)"] -->|"GET /api/admin?route=..."| AdminAPI["Admin Workflow Monitor API"]
    API -->|"tenantId from auth"| Orch["ProfitPoolWorkflowOrchestrator (run + runDag)"]
    Orch --> Reg["AgentRegistry (A1–A8)"]
    Reg --> A1["A1: CompanyProfileExtractionAgent (Preserved)"]
    Reg --> A2["A2: MarketOpportunityAnalysisAgent (Preserved)"]
    Reg --> A3["A3: MarketResearchAgent"]
    Reg --> A4["A4: MarketSizingAgent"]
    Reg --> A5["A5: CompetitiveIntelligenceAgent"]
    Reg --> A6["A6: DemandSignalAgent"]
    Reg --> A7["A7: IcpDefinitionAgent (Preserved Agent 03)"]
    Reg --> A8["A8: ProfitPoolPrioritisationAgent"]

    A1 & A2 & A3 & A4 & A5 & A6 & A7 & A8 --> Shared["Shared Execution Infrastructure"]
    Shared --> LLM["LlmFactory (VaayaAiClient)"]
    Shared --> Tools["Authorised Tools (resolveDiscoveryProvider, website-extractor, standardBusinessModel)"]
    API --> DB["Supabase standard_business_entities (Tenant-Isolated RLS)"]
```

---

## 2. Canonical Agent Registry (`A1`–`A8`)

| Canonical ID | Legacy / Alias ID | Agent Name | Module Path | Classification |
|---|---|---|---|---|
| `A1` | `company_profile_extraction`, `agent_01` | Company Profile Extraction Agent | `api/_lib/agents/company-profile-extraction/CompanyProfileExtractionAgent.js` (wrapped by adapter) | Hybrid |
| `A2` | `market_opportunity_analysis`, `agent_02` | Market Opportunity Analysis Agent | `api/_lib/agents/market-opportunity-analysis/MarketOpportunityAnalysisAgent.js` (wrapped by adapter) | Hybrid |
| `A3` | `market_research_intelligence` | Market Research & Intelligence Agent | `api/_lib/agents/profit-pool-discovery/agents/A3MarketResearchAgent.js` | Hybrid |
| `A4` | `tam_sam_som_estimation` | TAM/SAM/SOM Estimation Agent | `api/_lib/agents/profit-pool-discovery/agents/A4MarketSizingAgent.js` | Hybrid (Deterministic + Reasoning) |
| `A5` | `competitive_intelligence` | Competitive Intelligence Agent | `api/_lib/agents/profit-pool-discovery/agents/A5CompetitiveIntelligenceAgent.js` | Hybrid |
| `A6` | `demand_signal_analysis` | Demand Signal Analysis Agent | `api/_lib/agents/profit-pool-discovery/agents/A6DemandSignalAgent.js` | Hybrid |
| `A7` | `icp_definition`, `agent_03` | ICP Definition Agent | `api/_lib/agents/icp-definition/IcpDefinitionAgent.js` (wrapped by `A7IcpAdapter.js`) | Hybrid |
| `A8` | `profit_pool_prioritisation` | Profit Pool Prioritisation Agent | `api/_lib/agents/profit-pool-discovery/agents/A8ProfitPoolPrioritisationAgent.js` | Hybrid |

---

## 3. Shared Infrastructure (`api/_lib/agents/profit-pool-discovery/shared/`)

- **`AgentConfigLoader.js`**: Loads and validates JSON configs from `api/_lib/agents/profit-pool-discovery/configs/A*.json` against the mandatory template fields.
- **`AgentRegistry.js`**: Resolves canonical IDs (`A1`–`A8`) and legacy aliases (`company_profile_extraction`, `market_opportunity_analysis`, `icp_definition`).
- **`AgentExecutor.js` & `ActivityExecutor.js`**: Standardized `execute(input, context)` lifecycle, per-activity timing, retry handling, status tracking (`PENDING`, `RUNNING`, `COMPLETED`, `FAILED`, `SKIPPED`, `SKIPPED_NO_VERIFIED_INPUTS`, `UNAVAILABLE`), and standardized result envelopes.
- **`LlmExecutionService.js`**: Single gateway to `LlmFactory.js` (`VaayaAiClient.js`) with bounded retries, JSON validation, and token/secret redaction.
- **`EvidenceManager.js`**: Tracks `source`, `sourceUrl`, `retrievedAt`, `excerpt`, `factType` (`VERIFIED_FACT`, `AI_INTERPRETATION`, `EXPLICIT_ASSUMPTION`, `CALCULATED_VALUE`, `UNAVAILABLE`), and `confidence`.
- **`SearchToolAdapter.js`**: Wraps `resolveDiscoveryProvider()` from `api/_lib/linkedin-discovery/engine.ts` (`google_cse` / `brave`), returning explicit `UNAVAILABLE` when unconfigured.
- **`TenantDataAdapter.js`**: Wraps `listStandardEntities()` from `api/_lib/customer-handlers/standardBusinessModel.ts` using authenticated `tenantId` only.

---

## 4. Security, Persistence & Serverless Constraints

- **Vercel Function Limit:** Currently `11/12` root functions in `api/`. All Profit Pool Discovery endpoints continue routing through `api/customer.ts` -> `handler.ts` -> `profitPoolWorkflowHandler.ts` (and Admin monitoring through `api/admin.ts`), adding **0** new root serverless functions.
- **Tenant Isolation:** `tenantId` is derived strictly from server-side authenticated context (`auth.context.userId`), never from `req.body`.
- **Database Persistence:** Reuses `standard_business_entities` via `standardBusinessModel.ts` (`upsertStandardEntities`, `listStandardEntities`), avoiding unnecessary migrations.

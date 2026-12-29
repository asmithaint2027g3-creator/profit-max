# Profit Pool Discovery — 49-Activity Design Specification

**Repository:** `D:\profit-vector--main`  
**Phase:** Phase 0 — Repository Audit & Activity-Level Design  
**Scope:** 8 Main Agents (`A1`–`A8`), 49 Internal Process Activities (`A1.1`–`A8.7`)

---

## 1. Repository Audit Summary (Current State)

| Component | Current Status | Details |
|---|---|---|
| `A1` Company Profile Extraction | **IMPLEMENTED (Preserved)** | `api/_lib/agents/company-profile-extraction/CompanyProfileExtractionAgent.js` + `agents/company-profile-extraction/company-profile-extraction-agent.json` |
| `A2` Market Opportunity Analysis | **IMPLEMENTED (Preserved)** | `api/_lib/agents/market-opportunity-analysis/MarketOpportunityAnalysisAgent.js` + `agents/market-opportunity-analysis/market-opportunity-analysis-agent.json` |
| `A7` ICP Definition (Agent 03) | **IMPLEMENTED (Preserved)** | `api/_lib/agents/icp-definition/IcpDefinitionAgent.js` + `agents/icp-definition/icp-definition-agent.json` |
| `A3`, `A4`, `A5`, `A6`, `A8` | **NOT_STARTED** | No JSON configs or Node.js modules exist yet |
| Shared LLM Factory (`llm-factory`) | **MISSING ON DISK** | Deleted in prior cleanup; referenced by `companyProfileHandler.ts` & `profitPoolWorkflowHandler.ts`. Will be restored/re-integrated in Phase 1 (`LlmFactory.js`, `VaayaAiClient.js`) |
| Workflow Orchestrator (`profit-pool-workflow`) | **MISSING ON DISK** | Deleted in prior cleanup; referenced by `profitPoolWorkflowHandler.ts`. Will be restored + extended with `runDag(input, context)` in Phase 3 |
| Authorised Web Search | **AVAILABLE** | `api/_lib/linkedin-discovery/engine.ts` (`resolveDiscoveryProvider()` supporting `google_cse` and `brave`) |
| Tenant Persistence | **AVAILABLE** | `api/_lib/customer-handlers/standardBusinessModel.ts` (`upsertStandardEntities`, `listStandardEntities` on `standard_business_entities` with RLS) |
| Customer API & UI | **AVAILABLE (3-agent)** | `handler.ts` (`11/12` Vercel functions), `profitPoolWorkflowHandler.ts`, `ProfitPoolWorkflowPanel.tsx` |
| Admin Execution Monitor | **NOT_STARTED** | No 8-agent / 49-activity execution monitor in `apps/admin` yet |

---

## 2. Standard Agent Template Mapping (Mandatory Fields)

Every JSON configuration in `api/_lib/agents/profit-pool-discovery/configs/` preserves all mandatory template fields:
`agent_id`, `agent_name`, `domain`, `role`, `objective`, `context`, `inputs`, `tools`, `workflow` (6-step standard workflow), `decision_rules`, `guardrails`, `output_format`, `success_criteria`, `error_handling`, plus technical fields: `activities`, `activity_classifications`, `execution_methods`, `activity_dependencies`, `input_schema`, `output_schema`, `llm_config`, `retry_and_timeout`, `evidence_requirements`, `validation_rules`.

---

## 3. Agent-by-Agent Activity Design (A1–A8)

### A1 — Company Profile Extraction Agent (5 Activities)
*Preserves `CompanyProfileExtractionAgent.js`, `website-extractor.js`, `profile-validator.js`, and `prompt-loader.js`.*
- **A1.1 Company Data Collection** (`Tool-Using`): Validates `websiteUrl` and `tenantId`, enforces SSRF + DNS rebinding protection, fetches public website pages with timeout/size/redirect caps.
- **A1.2 Website Content Extraction** (`RAG + Extraction`): Parses HTML into normalized text, headings, metadata, and canonical page URLs; builds retrieved page evidence chunks.
- **A1.3 Business Model Identification** (`Reasoning + Classification`): Identifies business model (`B2B`, `B2C`, `B2B2C`, `Marketplace`, `SaaS`, etc.) and revenue streams via LLM Factory grounded in retrieved text.
- **A1.4 Product and Service Analysis** (`RAG + Classification`): Classifies products, services, target customer segments, and value propositions from retrieved website pages.
- **A1.5 Company Profile Synthesis** (`Reasoning + RAG`): Synthesizes `CompanyProfile`, validates evidence URLs/excerpts against retrieved text (`profile-validator.js`), flags missing fields as `null`, and computes confidence.

### A2 — Market Opportunity Analysis Agent (6 Activities)
*Preserves `MarketOpportunityAnalysisAgent.js`, `opportunity-scorer.js`, `input-validator.js`, and `report-validator.js`. Existing scoring weights (`market_attractiveness`, `capability_alignment`, `competitive_whitespace`, `execution_feasibility`) are preserved untouched.*
- **A2.1 Market Definition** (`Reasoning`): Interprets company profile + optional geography/objectives to frame addressable market boundaries.
- **A2.2 Market Data Collection** (`RAG + Tool-Using`): Collects supplied/retrieved market evidence (A3 findings, A5/A6 context if available in DAG, or explicit `marketEvidence` input).
- **A2.3 Market Trend Analysis** (`Reasoning + Predictive`): Identifies structural market trends and directional demand hypotheses, separating verified evidence from assumptions.
- **A2.4 Opportunity Identification** (`Goal-Oriented + Reasoning`): Generates candidate market opportunities aligned to company offerings and objectives.
- **A2.5 Opportunity Evaluation** (`Optimization + Reasoning`): Evaluates and scores opportunities deterministically via `opportunity-scorer.js` without fabricating metrics.
- **A2.6 Opportunity Reporting** (`Planning + RAG`): Builds validated `MarketOpportunityReport` with evidence provenance, preliminary flags when external data is absent, and assumptions.

### A3 — Market Research & Intelligence Agent (6 Activities)
*Uses only `resolveDiscoveryProvider()` (`google_cse` / `brave`) and SSRF-safe extraction. Returns explicit `UNAVAILABLE` if unconfigured.*
- **A3.1 Research Question Definition** (`Planning`): Generates structured research questions from `CompanyProfile` and user objectives/geography.
- **A3.2 Source Discovery** (`Tool-Using`): Executes authorised search queries via `resolveDiscoveryProvider()`. If `provider === 'none'`, records `UNAVAILABLE` without fabricating results.
- **A3.3 Information Extraction** (`RAG`): Retrieves and extracts structured facts, quotes, URLs, and retrieval dates from discovered public sources.
- **A3.4 Intelligence Analysis** (`Reasoning`): Synthesizes extracted source passages into market intelligence themes via LLM Factory.
- **A3.5 Evidence Validation** (`RAG + Classification`): Deterministically verifies source URLs, retrieval timestamps, excerpt grounding, and classifies source reliability.
- **A3.6 Research Report Generation** (`Reasoning + RAG`): Produces `MarketResearchReport` with source register, validated findings, insights, and explicit data gaps.

### A4 — TAM/SAM/SOM Estimation Agent (6 Activities)
*Strict rule: numerical calculations are deterministic; missing essential inputs return `null` / `UNAVAILABLE` rather than invented figures.*
- **A4.1 Market Scope Definition** (`Reasoning`): Defines target geography, customer universe, and product scope from `CompanyProfile` and `MarketResearchReport`.
- **A4.2 TAM Estimation** (`Deterministic + Reasoning`): Computes Total Addressable Market deterministically (`target_population × annual_value` or verified top-down source) with formula & units; returns `null` if inputs missing.
- **A4.3 SAM Estimation** (`Reasoning + Deterministic`): Applies verifiable segment/geography/channel filters deterministically to derive Serviceable Addressable Market.
- **A4.4 SOM Estimation** (`Predictive + Reasoning`): Applies transparent capture-rate / capacity bounds to estimate Serviceable Obtainable Market; marks assumptions explicitly.
- **A4.5 Assumption Validation** (`Deterministic + Classification`): Validates units, bounds (`SOM <= SAM <= TAM`), and classifies each input as `VERIFIED_SOURCE`, `EXPLICIT_ASSUMPTION`, or `MISSING`.
- **A4.6 Market Sizing Report** (`RAG + Reasoning`): Assembles traceable `MarketSizingReport` with formulas, sourced values vs. assumptions, confidence, and uncertainty notes.

### A5 — Competitive Intelligence Agent (6 Activities)
*Never fabricates competitor names, products, pricing, or positioning.*
- **A5.1 Competitor Identification** (`Tool-Using + Classification`): Queries authorised search provider for direct and indirect competitors; classifies candidates or returns `UNAVAILABLE` if search unconfigured.
- **A5.2 Competitor Data Collection** (`RAG + Tool-Using`): Fetches public competitor pages safely (SSRF-protected) and extracts product, positioning, and verified pricing snippets.
- **A5.3 Offering Comparison** (`Reasoning`): Compares competitor features/offerings against `CompanyProfile` via LLM Factory grounded in extracted snippets.
- **A5.4 Positioning Analysis** (`Reasoning + RAG`): Analyzes market positioning, messaging, and target segments across retrieved competitor evidence.
- **A5.5 Competitive Gap Identification** (`Goal-Oriented + Reasoning`): Identifies defensible whitespace and unmet customer needs aligned with company strengths.
- **A5.6 Intelligence Reporting** (`RAG + Reasoning`): Produces evidence-backed `CompetitiveIntelligenceReport` with direct/indirect competitors, verified pricing (or `null`), gaps, and assumptions.

### A6 — Demand Signal Analysis Agent (6 Activities)
*Uses only connected tenant CRM/analytics/ads entities (`standard_business_entities`) and authorised public sources. Explicitly reports disconnected integrations.*
- **A6.1 Signal Source Identification** (`Planning + Tool-Using`): Inspects connected tenant providers (`tenant_integrations` / `standard_business_entities`) and authorised public search availability.
- **A6.2 Signal Collection** (`Tool-Using + RAG`): Collects tenant-scoped CRM/campaign/analytics signals and/or public demand signals; marks missing connectors as `DISCONNECTED` / `UNAVAILABLE`.
- **A6.3 Signal Classification** (`Classification`): Deterministically classifies signals by type (intent, hiring, expansion, pipeline, ad engagement, macro), recency, and source.
- **A6.4 Signal Strength Assessment** (`Reasoning + Classification`): Scores signal strength and relevance using deterministic recency/volume rules + LLM interpretation.
- **A6.5 Demand Pattern Analysis** (`Predictive + Reasoning`): Evaluates directional demand patterns and supported trend forecasts; avoids unsupported numeric forecasts.
- **A6.6 Demand Intelligence Report** (`Reasoning + RAG`): Produces `DemandIntelligenceReport` with signal register, classifications, strength, limitations, and insights.

### A7 — ICP Definition Agent (7 Activities)
*Maps existing Agent 03 (`IcpDefinitionAgent.js`) to canonical `A7`. Distinguishes `CUSTOMER_DATA_VALIDATED` ICP vs `PROVISIONAL` ICP when CRM data is unavailable.*
- **A7.1 Customer Data Collection** (`Tool-Using`): Queries tenant-scoped `customers`, `accounts`, `opportunities`, `revenue` from `standard_business_entities`; reports `UNAVAILABLE` if empty.
- **A7.2 Customer Segmentation** (`Classification + Reasoning`): Segments available customer records or market segments into primary/secondary cohorts.
- **A7.3 High-Value Customer Analysis** (`Reasoning + Deterministic`): Computes deterministic win-rate, ACV, and retention characteristics when CRM data exists; otherwise marks provisional.
- **A7.4 ICP Attribute Identification** (`Reasoning`): Identifies 4-layer attributes (Firmographic, Technographic, Pain & Need, Economics) via `IcpDefinitionAgent` + LLM Factory.
- **A7.5 ICP Rule Definition** (`Planning + Deterministic`): Defines mandatory, preferred, and exclusion criteria deterministically from validated attributes.
- **A7.6 ICP Validation** (`Reasoning + Classification`): Validates ICP consistency against `CompanyProfile`, `MarketOpportunityReport`, and evidence (`icp-validator.js`).
- **A7.7 ICP Profile Generation** (`Goal-Oriented + RAG`): Generates final `IdealCustomerProfile` clearly tagged `PROVISIONAL` or `CUSTOMER_DATA_VALIDATED`.

### A8 — Profit Pool Prioritisation Agent (7 Activities)
*Cross-opportunity consolidation & prioritisation across A2, A4, A5, A6, A7. Does not duplicate A2's internal scoring.*
- **A8.1 Opportunity Consolidation** (`Deterministic`): Deduplicates and normalizes opportunity candidates from A2 alongside sizing (A4), competitive gaps (A5), demand signals (A6), and ICP fit (A7).
- **A8.2 Evaluation Criteria Definition** (`Planning + Reasoning`): Establishes traceable cross-pool prioritisation criteria and weights (explicitly documented, bounded to sum 1.0).
- **A8.3 Opportunity Scoring** (`Deterministic + Classification`): Deterministically scores each consolidated profit pool; caps/penalizes scores lacking supporting evidence.
- **A8.4 Feasibility Assessment** (`Reasoning`): Evaluates execution feasibility, capability fit, risks, and constraints via LLM Factory grounded in upstream outputs.
- **A8.5 Opportunity Ranking** (`Optimization + Goal-Oriented`): Ranks profit pools deterministically by composite score, feasibility, and evidence confidence.
- **A8.6 Recommendation Generation** (`Planning + Reasoning`): Generates actionable GTM/profit-pool entry recommendations for top-ranked pools.
- **A8.7 Final Profit Pool Report** (`RAG + Reasoning`): Assembles the consolidated `ProfitPoolDiscoveryReport` with full evidence, assumptions, risks, and traceability.

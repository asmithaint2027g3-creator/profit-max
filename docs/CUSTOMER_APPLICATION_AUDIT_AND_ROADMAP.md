# ProfitMachines Unified Customer Application — Complete Product & Technical Audit and Evolution Plan

> **Audit Scope:** Read-only audit & architecture planning (`apps/customer/`, `api/_lib/customer-handlers/`, `api/_lib/calculation-engine/`, `api/_lib/model-engine/`, `supabase/migrations/`, `test/`).  
> **Production Status:** No production files modified, no migrations executed, no commits/deployments made.  
> **Target Application:** `https://profit-max-customer.vercel.app/` (proxying `/api/*` → `https://profit-max-delta.vercel.app/api/*`).

---

## 1. Complete Current-State Application Audit

### A. Verified Architecture & Routing
- **Frontend SPA:** [apps/customer/src/App.tsx](file:///d:/profit-vector--main/apps/customer/src/App.tsx) — 9-tab authenticated workspace:
  1. `overview` → [ExecutiveDashboardView.tsx](file:///d:/profit-vector--main/apps/customer/src/views/ExecutiveDashboardView.tsx)
  2. `revenue-intelligence` → [RevenueIntelligenceView.tsx](file:///d:/profit-vector--main/apps/customer/src/views/RevenueIntelligenceView.tsx) (`FiveVelocitySection` + Marketing Debt → Revenue Gap)
  3. `tools` → [ToolsDiagnosticsView.tsx](file:///d:/profit-vector--main/apps/customer/src/views/ToolsDiagnosticsView.tsx) (`9` Business Tools)
  4. `analytics` → [AnalyticsModelsView.tsx](file:///d:/profit-vector--main/apps/customer/src/views/AnalyticsModelsView.tsx) (`25` Growth Science Models)
  5. `documents` → [DocumentIntelligenceView.tsx](file:///d:/profit-vector--main/apps/customer/src/views/DocumentIntelligenceView.tsx)
  6. `advisor` → [BusinessAdvisorView.tsx](file:///d:/profit-vector--main/apps/customer/src/views/BusinessAdvisorView.tsx)
  7. `integrations` → [IntegrationsView.tsx](file:///d:/profit-vector--main/apps/customer/src/views/IntegrationsView.tsx)
  8. `reports` → [ReportsView.tsx](file:///d:/profit-vector--main/apps/customer/src/views/ReportsView.tsx)
  9. `settings` → [CustomerSettingsView.tsx](file:///d:/profit-vector--main/apps/customer/src/views/CustomerSettingsView.tsx)
- **Backend Proxy & Handler:** [apps/customer/vercel.json](file:///d:/profit-vector--main/apps/customer/vercel.json) rewrites `/api/(.*)` → `https://profit-max-delta.vercel.app/api/$1`; [vercel.json](file:///d:/profit-vector--main/vercel.json) rewrites `/api/customer` → `/api/models?__customer=1` → [handler.ts](file:///d:/profit-vector--main/api/_lib/customer-handlers/handler.ts).

### B. Critical Findings & Defects Identified
1. **Metric Key Schema Mismatch (Real Functional Gap):**
   - `ExecutiveDashboardView`, `CustomerSettingsView`, `documentParser.ts`, and `advisor.ts` use **camelCase** keys (`totalRevenue`, `grossMargin`, `marketingSpend`, `salesSpend`, `opportunities`, `winRate`, `acv`, `cycleDays`, `newCustomers`, `arpaMonthly`, `monthlyChurn`).
   - `googleSheetsOAuth.ts`, `zohoCrmOAuth.ts`, and `providers.ts` write **snake_case** keys (`total_revenue`, `marketing_spend`, `qualified_opportunities`, `win_rate_pct`, `average_deal_value`, `sales_cycle_days`, `pipeline_value`, `new_leads`).
   - **Impact:** Data imported via Google Sheets or Zoho CRM is saved to `manual_input_records.metrics_jsonb` under snake_case keys, so `ExecutiveDashboardView` (`KPI_CATALOG`) and `advisor.ts` do **not** recognize those imported values until normalized!
2. **Ephemeral In-Memory Fallback vs. Supabase Persistence:**
   - `handler.ts` uses `memoryManualInputs`, `memoryExtractions`, `memoryReports`, `memoryVelocityHistory`, and `memoryProfiles` alongside Supabase `sbSelect`/`sbInsert`/`sbUpsert`. If `20261209000000_customer_intelligence_platform.sql` is not yet applied in production Supabase, serverless cold starts lose in-memory state.
3. **Rule-Based AI Advisor (`advisor.ts`):**
   - `runGroundedBusinessAdvisor` is deterministic keyword routing (`missing`, `cac`, `pipeline`, default revenue projection) calling `executeCalculation()`. It safely refuses to fabricate missing numbers, but has no LLM synthesis layer, no Five Velocity awareness, and no multi-model diagnostic orchestration.
4. **No Background Sync / Webhook Queue:**
   - All integration syncs are manual user-triggered imports (`POST google-sheets-import` / `POST zoho-crm-import`). No incremental cursor (`If-Modified-Since` / Zoho `Modified_Time`) or scheduled background sync exists yet.
5. **Security & Tenant Isolation (Verified Strong):**
   - PKCE S256 central auth ([pkceClient.ts](file:///d:/profit-vector--main/apps/customer/src/auth/pkceClient.ts)), HttpOnly cookies + CSRF double-submit validation (`validateCsrf`), entitlement gate (`toolsAccess || analyticsAccess || adminAccess`), `tenantId = auth.context.userId`, AES-256-GCM token encryption ([tokenCrypto.ts](file:///d:/profit-vector--main/api/_lib/customer-handlers/tokenCrypto.ts)), and `DISABLED_SPEC_REVIEW_MODELS` backend guard.

---

## 2. Existing vs. Missing Feature Matrix

| Module / Capability | Current Status | Working / Verified | Missing / Gap |
|---|---|---|---|
| **Authentication & Shell** | Working | PKCE S256, HttpOnly cookie, CSRF, 9-tab shell, Company Profile (`PATCH profile`) | Role-specific dashboard views (CEO/CFO/CRO/CMO/RevOps) |
| **Executive Overview** | Working (Partial Data) | Empty state, KPI cards from `manual_input_records`, Five Velocity summary, activity feed | Does not read snake_case keys from Sheets/Zoho imports; no ARR/MRR/NRR bridge |
| **Revenue Intelligence** | Working | Five Velocity (`rev-velocity-05`) + CSV/XLSX upload + Marketing Debt (`rev-debt-01`) | Cohort vs. period conversion tracking; scenario comparison history |
| **9 Business Tools** | Working | All 9 tools wired to Common Engine (`tool-01`..`tool-09`), validated & persisted | Auto-prefill from CRM/Sheets metrics; tool execution history comparison |
| **25 Analytical Models** | Working (`18` on, `7` off) | `18` enabled models execute + Recharts + PDF/Excel export; `7` locked (`Spec Review`) | Calibration of Models `12, 19, 20, 21, 22, 24, 25`; historical CRM cohort feeding |
| **Document Intelligence** | Working | CSV/XLSX regex/column extraction (`documentParser.ts`) + user confirmation | PDF/DOCX table extraction; interactive column-mapping UI |
| **AI Business Advisor** | Partial | Deterministic grounded calculator invocation (`advisor.ts`) | Natural-language reasoning over full workspace + Five Velocity + CRM records |
| **Integrations** | Partial | **Google Sheets** (Live tested OAuth + Preview); **Zoho CRM** (Built + unit tested); **Salesforce/Pipedrive** (UI cards + Auth URL only) | Canonical key normalization; **Salesforce** & **Pipedrive** callbacks/APIs; **GA4**; incremental sync |
| **Reports & Insights** | Working | PDF (`jsPDF`) & Excel (`xlsx`) export + saved snapshots (`customer_reports`) | Scheduled executive digest; multi-period variance & bridge commentary |
| **Settings & Profile** | Working | Company profile + manual metric editor | Data quality / freshness dashboard; retention & deletion self-service |

---

## 3. Integration Readiness Matrix

| Provider | OAuth & Callback | Scopes | Token Storage & Refresh | API & Discovery | Pagination & Rate Limits | Verification Status |
|---|---|---|---|---|---|---|
| **Google Sheets** | Implemented (`google-sheets-callback`) | `spreadsheets.readonly`, `drive.metadata.readonly` | AES-256-GCM (`tenant_integrations`), auto-refresh, revoke on disconnect | Drive list, Metadata, Tabs, Range preview, Import | `pageToken`/`pageSize`; HTTP `401` refresh retry | **Unit tested (12/12) + Production OAuth & Preview verified** |
| **Zoho CRM** | Implemented (`zoho-crm-callback`) + Multi-DC allowlist | `ZohoCRM.modules.READ`, `ZohoCRM.settings.READ` | AES-256-GCM (`tenant_integrations`), DC-aware refresh & revoke | Modules, Fields, Records (`Deals`/`Leads`/`Contacts`/`Accounts`/`Tasks`), Common Model Import | `page`/`per_page`; `204` empty & `429` rate-limit handling | **Unit tested (11/11); pending Zoho Console creds + deploy** |
| **Salesforce** | Authorize URL only (`providers.ts`); **no callback** | `api`, `refresh_token` | Not implemented | Not implemented | Not implemented | **Not Implemented** (Awaiting credentials & callback/API) |
| **Pipedrive** | Authorize URL only (`providers.ts`); **no callback** | `deals:read`, `contacts:read`, `activities:read` | Not implemented | Not implemented | Not implemented | **Not Implemented** (Awaiting credentials & callback/API) |

---

## 4. Nine-Tool Formula & Data-Source Matrix
*(Verified directly from [toolsEvaluators.ts](file:///d:/profit-vector--main/api/_lib/calculation-engine/toolsEvaluators.ts).)*

| ID | Tool Name | Implemented Formula | Required Inputs & Validation | Primary Output | Current Data Source | Test Coverage |
|---|---|---|---|---|---|---|
| `tool-01` | **Revenue Calculator** | `Monthly = opps × (winRate/100) × acv`; `Annual = Monthly × 12` | `opportunities >= 0`, `winRate` `[0..100]`, `acv >= 0` | Projected Annualized Revenue | Manual UI | `calculation-engine.test.ts` ✓ |
| `tool-02` | **Sales Velocity Calculator** | `Daily = (opps × (winRate/100) × acv) / cycleDays` | `opportunities >= 0`, `winRate` `[0..100]`, `acv >= 0`, `cycleDays >= 1` | Daily Sales Velocity (`$/day`) | Manual UI / Advisor | `calculation-engine.test.ts` ✓ |
| `tool-03` | **CAC / LTV Calculator** | `CAC = spend / newCust`; `LTV = (arpa × gm%) / churn%`; `Payback = CAC / (arpa × gm%)` | `salesMarketingSpend >= 0`, `newCustomers >= 1`, `arpaMonthly >= 0`, `grossMargin` `[1..100]`, `monthlyChurn` `[0.01..100]` | LTV : CAC Ratio (`x`) | Manual UI / Advisor | `calculation-engine.test.ts` ✓ |
| `tool-04` | **ROI Calculator** | `Net = gain - inv`; `ROI% = (Net / inv) × 100`; `Payback = inv / (gain/12)` | `investment >= 1`, `annualGain >= 0` | Annual Net ROI (`%`) | Manual UI | `calculation-engine.test.ts` ✓ |
| `tool-05` | **AI Readiness Assessment** | Mean of 6 dimensions `[1..10]` × `10` | 6 scores `[1..10]` | AI Readiness Index (`/100`) | Manual UI | `calculation-engine.test.ts` ✓ |
| `tool-06` | **Automation Readiness Assessment** | Mean of 7 dimensions `[1..10]` × `10` | 7 scores `[1..10]` | Automation Readiness (`/100`) | Manual UI | `calculation-engine.test.ts` ✓ |
| `tool-07` | **Lean Waste Assessment** | `Hours = reps × adminHrs × 50`; `Cost = Hours × rate`; `FTE = Hours / 2000` | `reps >= 1`, `adminHoursPerWeek` `[0..60]`, `hourlyLoadedCost >= 1` | Annualized Selling Waste Cost | Manual UI | `calculation-engine.test.ts` ✓ |
| `tool-08` | **Sales Process Automation** | Mean of 8 pipeline stages `[1..10]` × `10` | 8 stage scores `[1..10]` | Process Automation Coverage (`%`) | Manual UI | `calculation-engine.test.ts` ✓ |
| `tool-09` | **GTM Maturity Assessment** | Mean of 10 GTM dimensions `[1..10]` × `10` | 10 dimension scores `[1..10]` | GTM Maturity Index (`/100`) | Manual UI | `calculation-engine.test.ts` ✓ |

---

## 5. Twenty-Five-Model Verification Matrix
*(Verified against [modelSchemas.ts](file:///d:/profit-vector--main/apps/customer/src/lib/modelSchemas.ts), [types.ts](file:///d:/profit-vector--main/api/_lib/model-engine/types.ts), and [evaluators.ts](file:///d:/profit-vector--main/api/_lib/model-engine/evaluators.ts). No ID mismatches exist: `01–25` match 1:1, with `18` enabled and `7` strictly disabled.)*

| ID | Model Name | Category | Status | Implementation & Formula Basis | Test Coverage |
|---|---|---|---|---|---|
| `01` | Revenue Velocity Equation | Revenue Intelligence | **Enabled** | `(Opps × WinRate × ACV) / CycleDays` × `30d` | `model-engine.test.ts` ✓ |
| `02` | Funnel Entropy Model | Revenue Intelligence | **Enabled** | Shannon Entropy `H = -Σ p_i log2(p_i)` across stage counts | `model-engine.test.ts` ✓ |
| `03` | Bayesian Win Probability | Revenue Intelligence | **Enabled** | `P(Win\|Signal) = (P(S\|W) × P(W)) / P(S)` | `model-engine.test.ts` ✓ |
| `04` | Markov Sales Funnel Model | Pipeline Mathematics | **Enabled** | Transition matrix power propagation over `steps` | `model-engine.test.ts` ✓ |
| `05` | Pipeline Leakage Function | Pipeline Mathematics | **Enabled** | Stage-wise `lost / entered` leakage rates & dollar exposure | `model-engine.test.ts` ✓ |
| `06` | Stage Conversion Elasticity | Pipeline Mathematics | **Enabled** | Sensitivity of revenue to `%` stage conversion lift | `model-engine.test.ts` ✓ |
| `07` | Pipeline Coverage Confidence | Pipeline Mathematics | **Enabled** | Cohort weighted expected pipeline vs. quota target | `model-engine.test.ts` ✓ |
| `08` | Sales Cycle Variance | Pipeline Mathematics | **Enabled** | Mean, std-dev, CV, and P90 cycle risk | `model-engine.test.ts` ✓ |
| `09` | Revenue Forecast Confidence Interval | Predictive Revenue | **Enabled** | Normal CI (`mean ± z × stdError`) | `model-engine.test.ts` ✓ |
| `10` | Monte Carlo Revenue Simulation | Predictive Revenue | **Enabled** | Deterministic/seeded Bernoulli deal cohort simulation (`P10/P50/P90`) | `model-engine.test.ts` ✓ |
| `11` | Expected Revenue Value (ERV) | Predictive Revenue | **Enabled** | `Σ (ACV_i × WinProb_i)` | `model-engine.test.ts` ✓ |
| `12` | Revenue at Risk (RaR) | Predictive Revenue | **Disabled (`Spec Review`)** | Not implemented in `evaluators.ts`; guarded by `DISABLED_SPEC_REVIEW_MODELS` | Guard tested ✓ |
| `13` | Lead Decay Function | Marketing Mathematics | **Enabled** | Exponential response-time decay `V0 × e^(-λt)` | `model-engine.test.ts` ✓ |
| `14` | CRM Data Decay Index | Marketing Mathematics | **Enabled** | Composite staleness/completeness penalty across CRM fields | `model-engine.test.ts` ✓ |
| `15` | Customer Lifetime Value (Probabilistic) | Marketing Mathematics | **Enabled** | Discounted gross-margin survival series | `model-engine.test.ts` ✓ |
| `16` | Marketing Attribution Model | Marketing Mathematics | **Enabled** | Shapley-value multi-touch channel attribution | `model-engine.test.ts` ✓ |
| `17` | Customer Acquisition Efficiency | Marketing Mathematics | **Enabled** | Magic Number / CAC payback & S&M efficiency ratio | `model-engine.test.ts` ✓ |
| `18` | Virality Coefficient | Marketing Mathematics | **Enabled** | `K = Invites × ConversionRate` | `model-engine.test.ts` ✓ |
| `19` | Marketing Mix Optimization | Marketing Mathematics | **Disabled (`Spec Review`)** | Guarded; requires multi-channel spend-response calibration | Guard tested ✓ |
| `20` | AI Opportunity Score | AI Sales Mathematics | **Disabled (`Spec Review`)** | Guarded; requires calibrated historical win/loss training set | Guard tested ✓ |
| `21` | Buying Intent Function | AI Sales Mathematics | **Disabled (`Spec Review`)** | Guarded; requires calibrated intent-telemetry weights | Guard tested ✓ |
| `22` | Customer Churn Probability | AI Sales Mathematics | **Disabled (`Spec Review`)** | Guarded; requires cohort retention/usage telemetry | Guard tested ✓ |
| `23` | Next Best Action Score | AI Sales Mathematics | **Enabled** | Expected net value `(P_success × Impact) - Cost` ranking | `model-engine.test.ts` ✓ |
| `24` | Graph Relationship Score | AI Sales Mathematics | **Disabled (`Spec Review`)** | Guarded; requires stakeholder/activity graph calibration | Guard tested ✓ |
| `25` | Revenue Operating System Equation | AI Sales Mathematics | **Disabled (`Spec Review`)** | Guarded; awaits cross-module calibrated weights | Guard tested ✓ |

---

## 6. Common Business Data Model Proposal
*(Extends existing `tenant_integrations`, `integration_sync_jobs`, and `manual_input_records` without duplicating tables. Every record retains `tenant_id`, `provider_key`, `provider_record_id`, `reporting_period`, `source_created_at`, `source_updated_at`, `currency`.)*

| Entity | Core Standardized Columns | Primary Sources |
|---|---|---|
| `crm_accounts` / `companies` | `account_id`, `name`, `industry`, `employee_band`, `annual_revenue`, `owner_id`, `country` | Zoho `Accounts`, Salesforce `Account`, Pipedrive `Organizations` |
| `crm_contacts` | `contact_id`, `account_id`, `role_title`, `email_hash` (optional), `owner_id`, `last_activity_at` | Zoho `Contacts`, Salesforce `Contact`, Pipedrive `Persons` |
| `crm_leads` | `lead_id`, `lead_source`, `lead_status`, `converted_account_id`, `converted_opportunity_id`, `created_at` | Zoho `Leads`, Salesforce `Lead`, Google Sheets |
| `crm_opportunities` | `opportunity_id`, `account_id`, `contact_id`, `deal_value` (`NULL` if absent), `currency`, `opportunity_stage`, `expected_close_date`, `actual_close_date`, `closed_status`, `owner_id`, `last_activity_at` | Zoho `Deals`, Salesforce `Opportunity`, Pipedrive `Deals` |
| `crm_activities` | `activity_id`, `opportunity_id`, `contact_id`, `activity_type`, `occurred_at`, `owner_id` | Zoho `Tasks/Calls/Events`, Salesforce `Task/Event`, Pipedrive `Activities` |
| `financial_revenue_records` | `revenue_id`, `customer_id`, `revenue_type` (`ARR`/`MRR`/`ONE_TIME`), `recognized_amount`, `currency`, `period_start`, `period_end` | Google Sheets, CSV/XLSX Documents, Billing exports |
| `financial_cost_records` | `cost_id`, `cost_category` (`MARKETING`/`SALES`/`COGS`/`CS`), `amount`, `currency`, `reporting_period` | Google Sheets, CSV/XLSX Documents |
| `marketing_campaigns` | `campaign_id`, `channel`, `spend`, `leads_generated`, `mqls_generated`, `attributed_pipeline` | Google Sheets, CRM Campaigns |
| `web_analytics_periods` | `period_key`, `visitors`, `sessions`, `conversions`, `source_channel` | Google Sheets, Manual Five Velocity, (Future GA4) |
| `customer_retention_cohorts` | `cohort_period`, `starting_arr`, `expansion_arr`, `contraction_arr`, `churned_arr`, `starting_customers`, `churned_customers` | Google Sheets, Billing/CS exports |
| `financial_transactions` | `transaction_id`, `customer_id`, `invoice_date`, `amount`, `currency`, `status` | Google Sheets, Billing CSV |

---

## 7. Shared Calculation Registry Design
1. **Canonical Metric Dictionary (Immediate Fix):** Create a single `normalizeMetricKeys()` layer mapping snake_case (`total_revenue`, `marketing_spend`, `qualified_opportunities`, `win_rate_pct`, `average_deal_value`, `sales_cycle_days`) ↔ camelCase (`totalRevenue`, `marketingSpend`, `opportunities`, `winRate`, `acv`, `cycleDays`) so **Executive Overview**, **AI Advisor**, **Google Sheets**, **Zoho CRM**, and **Documents** read/write one unified contract.
2. **Versioned Registry Schema:** Each calculation (`calcId`, `version`, `requiredInputs[]`, `units`, `validationRules`, `periodRule`, `missingDataBehavior: 'BLOCK_WITH_MISSING_LIST'`, `sourceLineage[]`, `outputs[]`, `confidenceLabel`, `limitations[]`) is declared in `api/_lib/calculation-engine/registry.ts` and exposed read-only via `GET /api/customer?route=calculation-registry` for UI "How is this calculated?" drawers.

---

## 8. Advanced KPI Catalogue & Data Readiness

| Proposed Intelligence | Required Source Data | Calculable with Current Integrations? |
|---|---|---|
| **Pipeline Coverage** | Open `crm_opportunities.deal_value` + Target Quota | **Yes** (Zoho Deals + Manual/Sheets Quota) |
| **Deal Slippage** | `expected_close_date` history across sync snapshots | **Partial** (Requires snapshot history table) |
| **Funnel Conversion** | `web_analytics` → `crm_leads` → `MQL` → `SQL` → `Deals` | **Yes** (Five Velocity + Zoho Leads/Deals + Sheets) |
| **Revenue Forecasting** | Open weighted `crm_opportunities` + historical `winRate` | **Yes** (Models `07`, `09`, `10`, `11`) |
| **ARR / MRR & Revenue Bridge** | `financial_revenue_records` + `customer_retention_cohorts` | **Partial** (Via Google Sheets/CSV; no Stripe/billing API yet) |
| **Churn & NRR / GRR** | `starting_arr`, `expansion_arr`, `contraction_arr`, `churned_arr` | **Partial** (Via Google Sheets/CSV) |
| **CAC Payback & Customer Profitability** | `S&M Spend` + `New Customers` + `ARPA` + `Gross Margin %` | **Yes** (Tool `03` + Sheets/CRM) |
| **Revenue Concentration** | Per-customer `recognized_amount / total_revenue` | **Partial** (Via Google Sheets/Customer revenue export) |
| **Marketing Attribution** | Multi-touch campaign spend + won opportunities | **Partial** (Model `16` Shapley; requires campaign touch data) |
| **Scenario Simulations & Process Efficiency** | Baseline metrics + user assumptions (`USER_ASSUMPTIONS`) | **Yes** (Marketing Debt, Models `06`, `08`, Tool `07`) |
| **AI Opportunity Prioritisation / Risk & Leakage** | Calibrated historical win/loss + leakage telemetry | **Model 05 Ready**; Models `12, 20–22, 24–25` **Disabled pending calibration** |

---

## 9. Role-Specific Dashboard Proposal
*(Lens switcher inside `ExecutiveDashboardView` using the same validated tenant data — no duplicate apps):*
- **CEO / Founder:** ARR/Revenue Trend, NRR, Pipeline Coverage, Revenue Concentration, Top Risks & Priorities.
- **CFO:** Gross Margin, CAC Payback, S&M Efficiency, Revenue Leakage, Forecast Confidence Interval (`Model 09`).
- **CRO / VP Sales:** Five Velocity (`Sales Velocity $/day`), Stage Conversion, Deal Slippage, Open Pipeline by Stage (`Zoho/CRM`).
- **CMO:** Traffic → Lead → MQL Velocity, Lead Response Decay (`Model 13`), Marketing ROI, Channel Attribution (`Model 16`).
- **RevOps:** Data Quality & Freshness Scorecard, CRM Staleness (`Model 14`), Sync Job Health, Field Mapping Coverage.

---

## 10. Prioritised Implementation Roadmap
- **Phase 1 — Data Unification & Quality (Highest ROI, Low Risk):**
  - Unify camelCase/snake_case canonical metric dictionary across `handler.ts`, `ExecutiveDashboardView`, `advisor.ts`, `googleSheetsOAuth.ts`, and `zohoCrmOAuth.ts`.
  - Add **Interactive Column Mapper** for Google Sheets (enabling raw/custom sheets like `Profit_Patterns_Raw_Data_Collections`).
  - Add **Data Quality & Freshness** panel on Executive Overview & Integrations.
- **Phase 2 — Complete CRM Connectors & Standardized Storage:**
  - Implement **Salesforce** & **Pipedrive** OAuth callbacks, encrypted storage, and read-only `Leads`/`Deals`/`Opportunities` explorers matching the Zoho CRM pattern.
  - Persist standardized `crm_opportunities`, `crm_leads`, `crm_accounts`, `crm_activities` rows in Supabase with `UNIQUE (user_id, provider_key, provider_record_id)` + incremental sync cursors (`Modified_Time`).
- **Phase 3 — Role Dashboards, Deal Slippage & Calculation Transparency:**
  - Add Role Lens switcher (CEO / CFO / CRO / CMO / RevOps), Calculation Methodology drawers backed by Calculation Registry, and multi-period Deal Slippage / Revenue Bridge views.
- **Phase 4 — Grounded AI Advisor Upgrade & Calibrated Models:**
  - Expand `advisor.ts` to read CRM + Five Velocity + Models `01–11, 13–18, 23` outputs, and calibrate/validate disabled Models `12, 19–22, 24–25` only with empirical customer/backtest evidence.

---

## 11. Database & API Change Proposals (Not Executed)
- **Database (Pending User Approval):**
  1. Ensure [20261209000000_customer_intelligence_platform.sql](file:///d:/profit-vector--main/supabase/migrations/20261209000000_customer_intelligence_platform.sql) is applied in production.
  2. Propose `20261210000000_common_crm_entities.sql` adding RLS-protected normalized tables: `crm_accounts`, `crm_contacts`, `crm_leads`, `crm_opportunities`, `crm_activities`, and `integration_sync_cursors` (all keyed by `user_id`, `provider_key`, `provider_record_id`).
- **API Routes (inside existing `api/_lib/customer-handlers/handler.ts` to stay within Vercel Hobby 12-function limit):**
  - `GET ?route=calculation-registry`
  - `GET/POST ?route=salesforce-callback|salesforce-modules|salesforce-records|salesforce-import`
  - `GET/POST ?route=pipedrive-callback|pipedrive-pipelines|pipedrive-deals|pipedrive-import`

---

## 12. Testing & Acceptance Criteria
- **Verified Baseline Executed Today (`2026-12-10`):**
  - `test/calculation-engine.test.ts` — **Passed**
  - `test/model-engine.test.ts` — **Passed** (`18` enabled models + `7` disabled guards)
  - `test/five-velocity.test.ts` — **Passed**
  - `test/customer-handlers.test.ts` — **Passed**
  - `test/google-sheets-oauth.test.ts` — **12/12 Passed** (mocked fetch)
  - `test/zoho-crm-oauth.test.ts` — **11/11 Passed** (mocked fetch)
- **Phase 1–4 Acceptance Gates:** Zero cross-tenant leakage in RLS/API tests, 100% canonical metric parity between Imports and Overview/Advisor, zero silent `null -> 0` coercions, `tsc --noEmit` + `vite build` passing cleanly before any deploy.

---

## 13. Risks, Dependencies & Blockers
1. **Vercel Hobby 12-Serverless-Function Limit:** All new Customer routes must continue routing through `api/models.ts?__customer=1` (`handler.ts`) — do not add new top-level `api/*.ts` files.
2. **External OAuth Credentials:** Live testing of **Zoho CRM**, **Salesforce**, and **Pipedrive** requires Developer Console apps + Vercel env vars on `profit-max-delta`. **Google Sheets** requires Google OAuth Consent Screen publishing/verification for external non-tester customers.
3. **Production Migration Dependency:** `20261209000000_customer_intelligence_platform.sql` must be applied on `ProfitMachines_Backend` (`brgobgetcpnybaujxpwg`) so `tenant_integrations` and `manual_input_records` persist across serverless cold starts.
4. **Uncalibrated Models (`12, 19–22, 24–25`):** Must remain disabled until calibrated against real multi-tenant outcome data.

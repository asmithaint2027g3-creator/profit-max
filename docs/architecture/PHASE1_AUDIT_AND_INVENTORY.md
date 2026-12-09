# Phase 1 — Repository Audit, Tools & Models Inventory, and Unified Customer Architecture

**Audit Date:** 2026-12-09  
**Scope:** Full inspection of `d:\profit-vector--main` prior to implementing the Unified Customer Application (`apps/customer/`).

---

## 1. Existing Application Architecture Audit

| Application | Location | Deployment / URL | Status | Preservation Rule |
|---|---|---|---|---|
| **Digital Presence** | Root `src/`, `index.html`, `vite.config.ts` | `https://profit-max-delta.vercel.app` | Live / Production | **Untouched** — preserve all pages, offerings, and deployment |
| **Admin Application** | `apps/admin/` | `https://profit-max-admin.vercel.app` | Live / Separate | **Untouched** — remains separately deployed |
| **Tools Application (Legacy Satellite)** | `apps/tools/` | `TOOLS_APP_URL` | Existing satellite | Reused & unified inside `apps/customer/` |
| **Analytics Application (Legacy Satellite)** | `apps/analytics/` | `ANALYTICS_APP_URL` | Existing satellite | Reused & unified inside `apps/customer/` |
| **Unified Customer Application (New)** | `apps/customer/` | `CUSTOMER_APPLICATION_URL` (env-configured, owner-provided) | **To Build** | Independent Vite + React + TS app & deployment |

### Backend, Auth & Database Infrastructure
- **Serverless APIs (`api/`):** `admin.ts`, `analytics.ts`, `auth.ts`, `calculator.ts`, `chat.ts`, `diagnostic.ts`, `documents.ts`, `models.ts`, `offerings.ts`, `resume.ts`, `submit.ts`.
- **Auth & Session Security:** Central PKCE S256 OAuth (`api/_lib/auth-handlers/*`), JWT (`jose`), HttpOnly cookies + CSRF validation (`api/_lib/cookies.ts`), Redis Cloud session store (`api/_lib/redis.ts`), rate limiting (`api/_lib/rate-limiter.ts`), RBAC & app entitlements (`api/_lib/rbac.ts`, `api/_lib/app-entitlements.ts`).
- **Supabase (`ProfitMachines_Backend` / `brgobgetcpnybaujxpwg`):** 11 existing migrations (`20261129000000` through `20261207010000`) covering `platform_users`, `application_permissions`, `oauth_auth_codes`, `calculator_runs`, `user_documents` (private bucket `user-documents`), `audit_logs`, `companies`, `leads`, `consultations`, `diagnostics`, `offering` (+ bridges).
- **Existing Document Upload (`api/documents.ts`):** Private bucket `user-documents` with magic-byte validation (`document-validation.ts`), `user_documents` metadata, signed 60s download URLs — **lacks** automated extraction, metric mapping, and confirmation workflow (to be added).
- **Existing Google Sheets (`api/_lib/google-sheets.ts`):** Internal Apps Script webhook for lead/diagnostic intake — **lacks** customer-facing OAuth 2.0 integrations for Zoho CRM, Pipedrive, Salesforce, and Google Sheets (to be added).

---

## 2. Existing 9 Business Tools Inventory (`apps/tools/src/data/toolsCatalog.ts` & `src/data/toolsCalculatorsHubData.ts`)

| Tool ID | Name | Category | Purpose | Inputs | Outputs | Formula | Validation | Status | Test Coverage |
|---|---|---|---|---|---|---|---|---|---|
| `tool-01` | **Revenue Calculator** | Business Calculators | Projects monthly & annualized closed-won revenue from pipeline, win rate, and ACV | `opportunities`, `winRate`, `acv` | Projected Annualized Revenue, Monthly New ARR, Expected Monthly Wins, Pipeline Value | `won = opp * (winRate/100); monthly = won * acv; annual = monthly * 12` | Non-negative numbers, `winRate` 0–100 | **Enabled** (currently client-side in `toolsCatalog.ts`; migrating to Common Engine) | Unit tests required in `test/calculation-engine.test.ts` |
| `tool-02` | **Sales Velocity Calculator** | Business Calculators | Measures daily, monthly, and quarterly pipeline velocity | `opportunities`, `winRate`, `acv`, `cycleDays` | Daily Sales Velocity, Monthly (30d), Quarterly (90d), Cycle Duration | `(opportunities * (winRate/100) * acv) / max(1, cycleDays)` | `cycleDays >= 1`, `winRate` 0–100 | **Enabled** | Unit tests required |
| `tool-03` | **CAC / LTV Calculator** | Business Calculators | Evaluates CAC, LTV, LTV:CAC ratio, and CAC payback months | `salesMarketingSpend`, `newCustomers`, `arpaMonthly`, `grossMargin`, `monthlyChurn` | LTV:CAC Ratio, CAC, LTV, CAC Payback Period | `cac = spend/newCust; gm = arpa*(margin/100); ltv = gm/(churn/100); payback = cac/gm` | `newCustomers >= 1`, `grossMargin` 1–100, `monthlyChurn > 0` | **Enabled** | Unit tests required |
| `tool-04` | **ROI Calculator** | Business Calculators | Estimates net return, ROI %, return multiple, and payback months | `investment`, `annualGain` | Annual Net ROI %, Net Annual Benefit, Return Multiple, Estimated Payback | `net = gain - inv; roiPct = (net/inv)*100; payback = inv/(gain/12)` | `investment >= 1`, `annualGain >= 0` | **Enabled** | Unit tests required |
| `tool-05` | **AI Readiness Assessment** | AI Sales & GTM Diagnostics | Scores commercial AI readiness across 6 operational pillars | `dataHygiene`, `workflowDocs`, `telemetry`, `governance`, `enablement`, `execSponsorship` (1–10) | AI Readiness Index (`/100`), Maturity Tier, Average Pillar Score | `avg = sum(6 pillars)/6; index = round(avg * 10)` | Each pillar clamped/validated 1–10 | **Enabled** | Unit tests required |
| `tool-06` | **Automation Readiness Assessment** | AI Sales & GTM Diagnostics | Audits lead routing, CRM sync, and GTM automation across 7 dimensions | `leadCapture`, `routing`, `enrichment`, `handoff`, `crmSync`, `alerts`, `reporting` (1–10) | Automation Readiness Score (`/100`), Readiness Band, Dimensions Audited | `avg = sum(7 dims)/7; score = round(avg * 10)` | Each dimension 1–10 | **Enabled** | Unit tests required |
| `tool-07` | **Lean Waste Assessment** | AI Sales & GTM Diagnostics | Quantifies annual non-selling admin drag and lost FTE capacity | `reps`, `adminHoursPerWeek`, `hourlyLoadedCost` | Annualized Selling Waste Cost, Annual Non-Selling Hours, Lost FTE Capacity | `hours = reps * adminHours * 50; cost = hours * hourlyCost; fte = hours/2000` | `reps >= 1`, `adminHours` 0–60, `hourlyLoadedCost >= 1` | **Enabled** | Unit tests required |
| `tool-08` | **Sales Process Automation** | AI Sales & GTM Diagnostics | Evaluates pipeline automation coverage across 8 stages | `prospecting`, `qualification`, `discovery`, `proposals`, `approvals`, `forecasting`, `onboarding`, `renewals` (1–10) | Process Automation Coverage `%`, Stages Audited, Execution Tier | `pct = round((sum(8 stages)/8) * 10)` | Each stage 1–10 | **Enabled** | Unit tests required |
| `tool-09` | **GTM Maturity Assessment** | AI Sales & GTM Diagnostics | Benchmarks GTM maturity across 10 strategic dimensions | `icp`, `positioning`, `demandGen`, `pipelineMgmt`, `salesPlaybooks`, `pricing`, `revops`, `enablement`, `retention`, `leadership` (1–10) | GTM Maturity Index (`/100`), Maturity Stage, Dimensions Evaluated | `pct = round((sum(10 dims)/10) * 10)` | Each dimension 1–10 | **Enabled** | Unit tests required |

---

## 3. Existing 25 Analytical Models Inventory (`api/_lib/model-engine/evaluators.ts` & `types.ts`)

| Model ID | Name | Category | Status | Purpose & Formula Summary | Test Coverage (`test/model-engine.test.ts`) |
|---|---|---|---|---|---|
| `01` | **Revenue Velocity Equation** | Revenue & Pipeline Math | **Enabled** | `(Opps * WinRate * ACV) / CycleDays` | Covered & passing |
| `02` | **Funnel Entropy Model** | Revenue & Pipeline Math | **Enabled** | Shannon entropy across pipeline stages | Covered & passing |
| `03` | **Bayesian Win Probability** | Revenue & Pipeline Math | **Enabled** | `P(Win|Signal) = P(Signal|Win)*P(Win)/P(Signal)` | Covered & passing |
| `04` | **Markov Sales Funnel Model** | Revenue & Pipeline Math | **Enabled** | Multi-step transition matrix absorption | Covered & passing |
| `05` | **Pipeline Leakage Function** | Revenue & Pipeline Math | **Enabled** | Stage-by-stage leakage rate vs active+entered | Covered & passing |
| `06` | **Stage Conversion Elasticity** | Revenue & Pipeline Math | **Enabled** | `%ΔRevenue / %ΔConversion` | Covered & passing |
| `07` | **Pipeline Coverage Confidence** | Revenue & Pipeline Math | **Enabled** | Probability-weighted pipeline / quota target | Covered & passing |
| `08` | **Sales Cycle Variance** | Revenue & Pipeline Math | **Enabled** | Mean, variance (`σ²`), std dev (`σ`) of cycle days | Covered & passing |
| `09` | **Revenue Forecast Confidence Interval** | Revenue & Pipeline Math | **Enabled** | `Forecast ± Z * (σ / √n)` | Covered & passing |
| `10` | **Monte Carlo Revenue Simulation** | Revenue & Pipeline Math | **Enabled** | N-iteration Bernoulli deal realization distribution | Covered & passing |
| `11` | **Expected Revenue Value (ERV)** | Revenue & Pipeline Math | **Enabled** | `Σ (ACV * WinProbability)` | Covered & passing |
| `12` | **Revenue at Risk (RaR)** | Revenue & Pipeline Math | **Disabled (Spec Review)** | Pending calibration in `DISABLED_SPEC_REVIEW_MODELS` | Verified blocked (`422`) |
| `13` | **Lead Decay Function** | Marketing & Customer Econ | **Enabled** | `V(t) = V0 * e^(-λt)` | Covered & passing |
| `14` | **CRM Data Decay Index** | Marketing & Customer Econ | **Enabled** | `(Invalid + Departed + Stale) / Total` | Covered & passing |
| `15` | **Customer Lifetime Value (Probabilistic)** | Marketing & Customer Econ | **Enabled** | Discounted cash flow CLV with churn hazard | Covered & passing |
| `16` | **Marketing Attribution (Shapley Value)** | Marketing & Customer Econ | **Enabled** | Fair marginal channel contribution | Covered & passing |
| `17` | **Customer Acquisition Efficiency (LTV:CAC)** | Marketing & Customer Econ | **Enabled** | `LTV / CAC` and payback ratio | Covered & passing |
| `18` | **Virality Coefficient (K-Factor)** | Marketing & Customer Econ | **Enabled** | `Invites * ConversionRate` | Covered & passing |
| `19` | **Marketing Mix Optimization** | Marketing & Customer Econ | **Disabled (Spec Review)** | Pending calibration in `DISABLED_SPEC_REVIEW_MODELS` | Verified blocked (`422`) |
| `20` | **AI Opportunity Score** | AI Sales & Decision Intel | **Disabled (Spec Review)** | Pending calibration in `DISABLED_SPEC_REVIEW_MODELS` | Verified blocked (`422`) |
| `21` | **Buying Intent Function** | AI Sales & Decision Intel | **Disabled (Spec Review)** | Pending calibration in `DISABLED_SPEC_REVIEW_MODELS` | Verified blocked (`422`) |
| `22` | **Customer Churn Probability** | AI Sales & Decision Intel | **Disabled (Spec Review)** | Pending calibration in `DISABLED_SPEC_REVIEW_MODELS` | Verified blocked (`422`) |
| `23` | **Next Best Action Score (NBA)** | AI Sales & Decision Intel | **Enabled** | `(ExpectedLift - EffortCost) / Friction` | Covered & passing |
| `24` | **Graph Relationship Score** | AI Sales & Decision Intel | **Disabled (Spec Review)** | Pending calibration in `DISABLED_SPEC_REVIEW_MODELS` | Verified blocked (`422`) |
| `25` | **Revenue Operating System Equation** | Revenue Operating System | **Disabled (Spec Review)** | Pending calibration in `DISABLED_SPEC_REVIEW_MODELS` | Verified blocked (`422`) |

### Marketing Debt → Revenue Gap Engine (`src/app/components/dashboards/MarketingDebtDashboard.tsx`)
- **Verified Equations Already in Code:**
  - `MD = wA*(GA/100) + wU*(GU/100) + wB*(GB/100) + wR*(GR/100) + wP*(GP/100)` (normalized weights summing to 1.0)
  - `Realized Revenue (Ra) = Potential Revenue (Rp) * (1 - MD)`
  - `Revenue Gap = Rp - Ra`
  - `Realized Profit = Ra * (Contribution Margin % / 100)`
  - `Lost / Recoverable Profit = Revenue Gap * (Contribution Margin % / 100)`
  - Waterfall, Value Gap Journey (`Vp` vs `Vb`), Marginal Cost of Selling (`MCOS(Q)`), Economic Price, and Cumulative Model curves.

---

## 4. Unified Customer Application Architecture Plan (`apps/customer/`)

1. **Independent App & Deployment (`apps/customer/`):**
   - Separate Vite + React + TypeScript app (`@profitmachines/customer`), light enterprise theme (`#F8FAFC` background, `#FFFFFF` cards, `#0F172A` primary text, `#64748B` secondary text, `#2563EB` primary blue, `#7C3AED` purple, `#059669` green, `#EFF6FF` light blue, `#E2E8F0` borders).
   - 9 Unified Navigation Modules:
     1. `Overview` (Executive Dashboard — real-data-only KPIs, empty/partial/stale states, provenance badges)
     2. `Revenue Intelligence` (Marketing Debt → Revenue Gap interactive dashboard backed by Common Engine)
     3. `Tools & Diagnostics` (All 9 Tools executed via Common Engine with provenance & save)
     4. `Analytics & Models` (All 25 Models — 18 executable, 7 clearly locked as *Pending Calibration / Spec Review*)
     5. `Document Intelligence` (Upload CSV/XLSX/PDF/DOCX/PPTX, extract metrics with page/sheet refs, user confirmation gate)
     6. `AI Business Advisor` (Grounded Q&A + missing-input detection + invokes Common Engine)
     7. `Integrations` (Zoho CRM, Pipedrive, Salesforce, Google Sheets — honest connection state, field mapping, OAuth stubs/flows)
     8. `Reports` (Traceable executive reports with PDF & XLSX export, assumptions & missing-data disclosure)
     9. `Settings` (Manual Business Data Input, currency/period preferences, profile & session)
2. **Authoritative Common Calculation Engine (`api/_lib/calculation-engine/`):**
   - Single source of truth on the backend wrapping:
     - All 9 Tools (`TOOL-01`..`TOOL-09`)
     - All 25 Analytical Models (`MODEL-01`..`MODEL-25`, honoring `DISABLED_SPEC_REVIEW_MODELS`)
     - Marketing Debt → Revenue Gap engine (`REV-DEBT-01`)
   - Returns standardized `CalculationExecutionResult` with `executionId`, `tenantId`, `engineId`, `version`, `inputSource`, `provenance`, `dataClassification` (`ACTUAL_DATA` | `USER_ASSUMPTIONS` | `ILLUSTRATIVE_SCENARIO` | `MODEL_ESTIMATE`), `validation`, `outputs`, `timestamp`.
3. **Database Additions (`supabase/migrations/20261209000000_customer_intelligence_platform.sql` — Draft):**
   - Tenant-isolated tables with RLS (`business_data_sources`, `manual_input_records`, `document_extractions`, `calculation_executions`, `tenant_integrations`, `integration_field_mappings`, `integration_sync_jobs`, `customer_reports`) reusing existing `platform_users`, `user_documents`, `calculator_runs`, and `audit_logs`.

# ProfitMachines — Executive Dashboard Implementation Report

**Date:** 2026-12-10  
**Scope:** Phases 1–7 of the Data-Driven Executive Overview implementation (`apps/customer/` and `api/_lib/customer-handlers/`).  
**Safety Status:** No production migrations executed, no production data modified, and no Git commit/push/deploy performed.

---

## 1. Files Created & Modified

**Created:**
- `api/_lib/customer-handlers/demoDataset.ts` — `ManualPeriodRecord` type, `APEX_DEMO_COMPANY` (`Apex Growth Solutions`), `APEX_DEMO_RECORDS` (October 2026 & November 2026 in `INR`), and chronological period sorting (`parseReportingPeriodSortKey`, `sortManualHistoryChronologically`).
- `apps/customer/src/lib/currency.ts` — Shared currency formatter supporting `USD ($)`, `INR (₹)` (`en-IN` grouping), `EUR (€)`, and `GBP (£)`.
- `test/executive-dashboard.test.ts` — Automated verification for Apex Growth Solutions dataset, chronological sorting, `INR (₹)` formatting, multi-role KPI consistency, and missing-input preservation.

**Modified:**
- `api/_lib/customer-handlers/handler.ts` — Added `loadTenantManualHistory()` & `saveTenantManualPeriod()` (preserving up to 12 historical periods without overwriting earlier periods, deduplicating by `(user_id, reporting_period)`), updated `workspace-state` to return `manualHistory` and support `?reportingPeriod=...`, fixed `role-dashboard` to read persisted Supabase/multi-period records instead of ephemeral `memoryManualInputs` alone, and added `seed-demo-data` / `clear-demo-data` routes tagged `DEMO_DATA`.
- `api/_lib/customer-handlers/roleDashboards.ts` — Merged `deriveCanonicalMetricsFromEntities(tenantId)` with persisted manual metrics so CEO, CFO, CRO, CMO, RevOps, and Sales Manager views share the same canonical metrics.
- `api/_lib/customer-handlers/kpiIntelligenceLibrary.ts` — Added `INR (₹)` symbol and `en-IN` locale formatting.
- `apps/customer/src/App.tsx` — Hydrated `currency` and `reportingPeriod` from `workspace.manualInput`, populated header Reporting Period dropdown from `workspace.manualHistory`, and wired `onRefresh` to `ExecutiveDashboardView`.
- `apps/customer/src/views/CustomerSettingsView.tsx` — Added `INR (₹)` option to the manual-input currency selector.
- `apps/customer/src/views/ExecutiveDashboardView.tsx` — Implemented the 8-chart Executive Performance suite, `INR` formatting (removing hardcoded `USD/day`), period-over-period KPI deltas, KPI drill-down drawer, and explicit insufficient-data / missing-input states.

---

## 2. Architecture & Data Flow

1. **Persistence & History (`manual_input_records`):**
   - `POST /api/customer?route=manual-inputs` normalizes metrics via `normalizeMetricRecord()`, updates an existing `(tenantId, reportingPeriod)` record or inserts a new period without overwriting earlier months, and returns the updated `manualHistory` (up to 12 chronological periods).
2. **Workspace Hydration (`workspace-state` & `App.tsx`):**
   - `GET /api/customer?route=workspace-state` returns `manualInput` (matching selected `reportingPeriod` or latest chronological period) and `manualHistory`.
   - `App.tsx` hydrates `currency` and `reportingPeriod` from `workspace.manualInput` and refreshes all views whenever any module invokes `loadWorkspace()`.
3. **Role Dashboards (`role-dashboard` & `roleDashboards.ts`):**
   - `GET /api/customer?route=role-dashboard&roleKey=...&reportingPeriod=...&currency=...` loads `loadTenantManualHistory(tenantId)` and merges `deriveCanonicalMetricsFromEntities(tenantId)` before running `computeKpiLibrary()`.

---

## 3. Charts Implemented & Data Sources

| # | Chart | Data Source | Availability / Guard |
| --- | --- | --- | --- |
| 1 | **Revenue Performance Over Time** (`LineChart`) | `workspace.manualHistory` (`totalRevenue`, `grossMargin`) | Requires `>= 2` periods; shows insufficient-data card otherwise |
| 2 | **Revenue vs. Marketing & Sales Expenditure** (`BarChart`) | `manualHistory` or active `manualInput` (`totalRevenue`, `marketingSpend`, `salesSpend`) | Works from single-period snapshot or multi-period history |
| 3 | **Sales Opportunity & Win-Rate Performance** (`BarChart`) | `manualHistory` / `manualInput` (`opportunities`, `newCustomers`, `winRate`) | Requires at least 1 pipeline metric |
| 4 | **Pipeline Value & Revenue Coverage** (`BarChart`) | `pipelineValue` or derived `opportunities × acv` | Explicitly badged `ESTIMATE (Opportunities × ACV)` when derived |
| 5 | **CAC vs. LTV Comparison** (`BarChart`) | Derived from `marketingSpend + salesSpend`, `newCustomers`, `arpaMonthly`, `grossMargin`, `monthlyChurn` | Lists exact missing inputs if any denominator/input is absent |
| 6 | **Customer Acquisition & Retention** (`BarChart`) | `newCustomers`, `monthlyChurn`, implied `100 - monthlyChurn` | Works from single snapshot or multi-period history |
| 7 | **Marketing & Sales Efficiency** (`BarChart`) | Derived `S&M % of Revenue` vs `Gross Margin (%)` | Requires `totalRevenue > 0` and S&M spend `> 0` |
| 8 | **Revenue Forecasting** (`LineChart`) | Linear trend over `manualHistory` | Strictly guarded on `>= 3` historical revenue periods |

*(Existing Five Velocity Historical `LineChart` and Revenue Funnel `BarChart` remain preserved below.)*

---

## 4. Demonstration Dataset (`Apex Growth Solutions`) & Supabase Finding

- **Dataset Implemented:** `APEX_DEMO_RECORDS` in `demoDataset.ts` contains **October 2026** and **November 2026** in **INR**, tagged `dataClassification: 'DEMO_DATA'` and `companyName: 'Apex Growth Solutions'`, exposed via `POST /api/customer?route=seed-demo-data` and removable via `DELETE /api/customer?route=clear-demo-data` (which deletes only `data_classification=eq.DEMO_DATA`).
- **Observed Production Supabase Blocker:** A read-only check against the configured Supabase instance returned `403 permission denied for table manual_input_records` for `SUPABASE_SERVICE_ROLE_KEY` (whereas `platform_users` returned `200 ok`). Before live Supabase read-back of `manual_input_records` can succeed in production, `GRANT ALL ON TABLE public.manual_input_records, public.document_extractions, public.calculation_executions, public.tenant_integrations, public.integration_sync_jobs, public.customer_reports TO service_role;` (plus RLS policies) must be applied by an authorized DBA/migration run.

---

## 5. Automatic Update Behaviour

- Saving manual data in **Settings**, uploading velocity CSVs in **Revenue Intelligence**, confirming extractions in **Documents**, executing **Tools** / **Models**, or syncing **Integrations** triggers `loadWorkspace()` in `App.tsx`, which refreshes `workspace`, `manualHistory`, `currency`, `reportingPeriod`, and re-triggers `role-dashboard` in `ExecutiveDashboardView.tsx`.

---

## 6. Automated Test & Build Results

All **12** test suites and all **3** production builds ran after the final edit (`task-9172`) and exited with **code 0**:

- `test/executive-dashboard.test.ts`: **PASS**
- `test/phases5-to-final.test.ts`: **PASS** (mocked CRM/OAuth + expired-session callbacks)
- `test/phase4-tools-connector.test.ts`: **PASS**
- `test/standard-business-model.test.ts`: **PASS**
- `test/google-sheets-import-sync.test.ts`: **PASS**
- `test/google-sheets-oauth.test.ts`: **PASS** (mocked OAuth/API)
- `test/zoho-crm-oauth.test.ts`: **PASS** (mocked OAuth/API)
- `test/canonical-metrics.test.ts`: **PASS**
- `test/calculation-engine.test.ts`: **PASS**
- `test/model-engine.test.ts`: **PASS** (25 models + 7 disabled guards)
- `test/five-velocity.test.ts`: **PASS**
- `test/customer-handlers.test.ts`: **PASS**
- `apps/customer`: `npx tsc --noEmit` (**PASS**), `npm run build` (**PASS**)
- `apps/admin`: `npx tsc --noEmit` (**PASS**), `npm run build` (**PASS**)
- Root / Digital Presence: `npm run build` (**PASS**)

---

## 7. Known Limitations & Remaining Work

1. **Supabase `service_role` Grants on `20261209000000` Tables:** Required before `manual_input_records` persists and reads back in live Supabase without falling back to `memoryManualHistory`.
2. **Live CRM OAuth Credentials:** Live Zoho CRM, Salesforce, and Pipedrive sync remains mocked locally until OAuth client secrets are configured in Vercel.
3. **Deployment:** Awaiting user approval to apply SQL grants/migrations, commit, push, and deploy.

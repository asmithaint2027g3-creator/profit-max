# ProfitMachines — Executive Dashboard Manual Test Results

**Test Account:** `Vihaana_V` (`Vihaana V`)  
**Environment:** Local build + Live Supabase (`ProfitMachines_Backend`, `brgobgetcpnybaujxpwg`)  
**Date:** 2026-12-10

| Test ID | Objective | Preconditions | Actions Performed | Expected Result | Actual Result | Status |
| --- | --- | --- | --- | --- | --- | --- |
| **TC-01** | Verify `manual_input_records` Supabase permissions | `service_role` grants applied on `manual_input_records` | Ran `sbSelect('manual_input_records', ...)` via `tsx` | HTTP `200 ok` | HTTP `200 ok` (`0` initial rows) | **PASS** |
| **TC-02** | Persist Oct & Nov 2026 Apex demo data for `Vihaana_V` | `Vihaana_V` verified in `platform_users` | Ran `saveTenantManualPeriod` for Oct & Nov 2026 (`INR`, `DEMO_DATA`) and read back from Supabase | 2 rows persisted under `Vihaana_V` | IDs `bf4c16e9-2fa4-46c2-81ac-57a75e857da5` & `9423f114-c86b-4eb8-baff-174fcb756bdb` read back | **PASS** |
| **TC-03** | Verify CEO Role Dashboard KPIs (Nov 2026, `INR`) | Oct & Nov rows persisted in Supabase | Ran `loadTenantManualHistory('Vihaana_V')` + `buildRoleDashboardPayload` (`roleKey: 'ceo'`) | ARR `₹10,00,000`, MRR `₹83,333/mo`, Pipeline `₹40,00,000`, Win Rate `25%`, Retention `98%`, LTV `₹3,00,000` | Exact matching values returned with `₹` | **PASS** |
| **TC-04** | Verify CFO/CRO/CMO/RevOps role consistency | Canonical metrics in `roleDashboards.ts` | Executed `executive-dashboard.test.ts` across all 5 roles in `INR` | All roles use same canonical metrics & `₹` | All 5 roles passed with `INR` and no `$` | **PASS** |
| **TC-05** | Verify Charts 1–7 eligibility & Chart 8 guard | 2 periods (`October 2026`, `November 2026`) | Inspected `ExecutiveDashboardView.tsx` chart data & dual-axis config + `tsc` + `vite build` | Charts 1–7 render from persisted data; Chart 8 shows `REQUIRES 3+ PERIODS · 2/3 AVAILABLE` | Dual-axis & labels verified in code; build passed | **PASS (Code/Build)** |
| **TC-06** | Verify missing-data & null preservation | Controlled missing-input fixture | Tested `computeKpiLibrary({ totalRevenue: 800000 })` in `executive-dashboard.test.ts` | Missing KPIs stay `MISSING_INPUTS` / `null` (never `0`) | `kpi-ltv` returned `MISSING_INPUTS`, `value: null` | **PASS** |
| **TC-07** | Verify Vihana-only isolation & cross-tenant block | `Vihaana_V` rows in Supabase | Checked `isVihanaDemoAccount('other_customer_01')` & `loadTenantManualHistory('other_test_tenant_qa')` | Other accounts blocked (`403`) & see `0` demo rows | `isVihanaDemoAccount` false; Supabase returned `0` rows | **PASS** |
| **TC-08** | Verify full regression suite (14 suites + 3 builds) | All edits complete | Executed all 14 `tsx` suites, Customer/Admin `tsc`, and Customer/Admin/Root `vite build` | All exit code `0` | `task-9294` exited with code `0` | **PASS** |
| **TC-09** | Verify live browser responsive layout (Desktop/Tablet/Mobile) | Deployed or local dev browser session | Visual inspection of `ExecutiveDashboardView` at 3 viewports | Clean layout, tooltips, and drill-down | Not executed in live browser during this run | **NOT VERIFIED** |

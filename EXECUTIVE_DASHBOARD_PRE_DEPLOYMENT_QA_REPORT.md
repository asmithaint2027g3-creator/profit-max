# ProfitMachines — Executive Dashboard Pre-Deployment QA Report

**Date:** 2026-12-10  
**Scope:** Executive Dashboard, Customer API (`handler.ts`), Supabase persistence (`manual_input_records`), role-based dashboards, historical reporting, automatic refresh, tenant isolation, and full regression.  
**Testing Account:** `Vihaana_V` (`platform_users.id = b7d68959-56b1-43d6-8341-af430c638dde`, `full_name = Vihaana V`)  
**Demo Company:** Apex Growth Solutions (`INR`, `DEMO_DATA`)  
**Safety Status:** No December 2026 data added; no Git commit, push, or Vercel deployment executed.

---

## 1. Implementation Inspected & Fixes Applied

- **Dual-Axis Chart Scale Fixes ([ExecutiveDashboardView.tsx](file:///d:/profit-vector--main/apps/customer/src/views/ExecutiveDashboardView.tsx)):**
  - **Chart 1 (`Revenue Performance Over Time`):** Updated to plot `Total Revenue (₹)` on left currency axis (`yAxisId="curr"`) and `Gross Margin (%)` (`55%`, `60%`) on right percentage axis (`yAxisId="pct"`, `domain={[0, 100]}`).
  - **Chart 3 (`Sales Opportunity & Win-Rate Performance`):** Separated `Qualified Opportunities` (`65`, `80`) and `Won Deals` (`13`, `20`) onto left count axis (`yAxisId="count"`) and `Win Rate (%)` (`20%`, `25%`) onto right percentage axis (`yAxisId="pct"`, `domain={[0, 100]}`).
  - **Chart 4 (`Pipeline Value & Revenue Coverage`):** Updated badge text to `ESTIMATE — Opportunities × ACV`.
  - **Chart 8 (`Revenue Forecasting`):** Updated badge to `REQUIRES 3+ PERIODS · 2/3 AVAILABLE`.
- **Persistence & Handler Exports ([handler.ts](file:///d:/profit-vector--main/api/_lib/customer-handlers/handler.ts)):** Exported `loadTenantManualHistory` and `saveTenantManualPeriod` for direct Supabase integration verification.

---

## 2. Vihana Account & Live Supabase Persistence Evidence

- **Permissions Verified:** `SELECT`, `INSERT`, `UPDATE`, `DELETE` on `public.manual_input_records` for `service_role` confirmed (`200 ok`).
- **Persisted Records Read Back Directly From Supabase (`sbSelect('manual_input_records', '?user_id=eq.Vihaana_V&order=created_at.asc')`):**
  1. **October 2026:**
     - `id`: `bf4c16e9-2fa4-46c2-81ac-57a75e857da5`
     - `user_id`: `Vihaana_V`
     - `reporting_period`: `October 2026`
     - `currency`: `INR`
     - `data_classification`: `DEMO_DATA`
     - `status`: `CONFIRMED`
     - `metrics_jsonb`: `totalRevenue: 800000`, `grossMargin: 55`, `marketingSpend: 80000`, `salesSpend: 180000`, `opportunities: 65`, `newCustomers: 13`, `winRate: 20`, `acv: 45000`, `cycleDays: 35`, `arpaMonthly: 9000`, `monthlyChurn: 3`
  2. **November 2026:**
     - `id`: `9423f114-c86b-4eb8-baff-174fcb756bdb`
     - `user_id`: `Vihaana_V`
     - `reporting_period`: `November 2026`
     - `currency`: `INR`
     - `data_classification`: `DEMO_DATA`
     - `status`: `CONFIRMED`
     - `metrics_jsonb`: `totalRevenue: 1000000`, `grossMargin: 60`, `marketingSpend: 100000`, `salesSpend: 200000`, `opportunities: 80`, `newCustomers: 20`, `winRate: 25`, `acv: 50000`, `cycleDays: 30`, `arpaMonthly: 10000`, `monthlyChurn: 2`

---

## 3. Eight-Chart Verification Results (2 Periods: Oct & Nov 2026)

| # | Chart | Result | Notes |
| --- | --- | --- | --- |
| 1 | Revenue Performance Over Time | **PASS (Code & Data)** | Plots ₹8,00,000 → ₹10,00,000 (`yAxisId="curr"`) and 55% → 60% (`yAxisId="pct"`) chronologically |
| 2 | Revenue vs. M&S Expenditure | **PASS (Code & Data)** | Groups Oct (₹8L / ₹80k / ₹1.8L) and Nov (₹10L / ₹1L / ₹2L) in `INR` |
| 3 | Sales Opportunity & Win-Rate | **PASS (Code & Data)** | Dual Y-axis separates counts (65/13, 80/20) from Win Rate % (20%, 25%) |
| 4 | Pipeline Value & Revenue Coverage | **PASS (Code & Data)** | Computes `65 × ₹45,000 = ₹29,25,000` (Oct) and `80 × ₹50,000 = ₹40,00,000` (Nov), badged `ESTIMATE — Opportunities × ACV` |
| 5 | CAC vs. LTV Comparison | **PASS (Code & Data)** | Nov: CAC `₹15,000` (`(1L+2L)/20`), LTV `₹3,00,000` (`(10k×0.60)/0.02`), `20:1` ratio; missing inputs list exact fields |
| 6 | Customer Acquisition & Retention | **PASS (Code & Data)** | New Customers (13, 20), Monthly Churn (3%, 2%), Implied Retention (97%, 98%) |
| 7 | Marketing & Sales Efficiency | **PASS (Code & Data)** | S&M % of Revenue (Oct `32.5%`, Nov `30.0%`) vs Gross Margin (55%, 60%) |
| 8 | Revenue Forecasting | **PASS (Guarded)** | Displays `REQUIRES 3+ PERIODS · 2/3 AVAILABLE`; no fabricated forecast |

---

## 4. KPI, Role Dashboard, INR & Drill-Down Verification

- **CEO Role Dashboard (Live Supabase Read-Back for `Vihaana_V`, Nov 2026, `INR`):**
  - `kpi-arr`: `₹10,00,000` (`1000000`)
  - `kpi-mrr`: `₹83,333/mo` (`83333.33`)
  - `kpi-pipeline-value`: `₹40,00,000` (`4000000`)
  - `kpi-win-rate`: `25%` (`25`)
  - `kpi-retention`: `98.0%` (`98`)
  - `kpi-ltv`: `₹3,00,000` (`300000`)
- **INR Formatting (`apps/customer/src/lib/currency.ts`):** `₹` symbol + `en-IN` grouping verified; no hardcoded `USD/day` labels remain in `ExecutiveDashboardView.tsx`.
- **Automatic Refresh (`App.tsx`):** `loadWorkspace(periodOverride)` refreshes `workspace`, `manualHistory`, `currency`, `reportingPeriod`, and triggers `role-dashboard` re-fetch without full browser reload. *(Note: Tools, Analytics, Reports, and Advisor store execution/chat history rather than mutating `manual_input_records`, so they do not alter Executive KPI cards directly.)*

---

## 5. Tenant Isolation & Security Verification

- `VIHANA_DEMO_TENANT_ID = 'Vihaana_V'` enforced on `seed-demo-data` and `clear-demo-data` (`403 DEMO_TENANT_FORBIDDEN` for other accounts).
- Live Supabase check: `loadTenantManualHistory('other_test_tenant_qa')` returned `0` rows.
- `saveTenantManualPeriod()` refuses to overwrite `ACTUAL_DATA` with `DEMO_DATA`.

---

## 6. Automated Tests, TypeScript & Build Results (`task-9294` — Exit Code `0`)

- **14/14 Automated Test Suites Passed:** `executive-dashboard.test.ts`, `phases5-to-final.test.ts`, `phase4-tools-connector.test.ts`, `standard-business-model.test.ts`, `google-sheets-import-sync.test.ts`, `google-sheets-oauth.test.ts` (mocked), `zoho-crm-oauth.test.ts` (mocked), `canonical-metrics.test.ts`, `calculation-engine.test.ts`, `model-engine.test.ts`, `five-velocity.test.ts`, `customer-handlers.test.ts`, `auth-session.test.ts`, `central-auth-pkce.test.ts`.
- **TypeScript Checks Passed (`0`):** `apps/customer` (`npx tsc --noEmit`), `apps/admin` (`npx tsc --noEmit`).
- **Production Builds Passed (`0`):** `apps/customer` (`vite build`), `apps/admin` (`vite build`), Root / Digital Presence (`vite build` in `1m 11s`).

---

## 7. Unresolved / Unverified Items

1. **Interactive Browser Visual Inspection:** Desktop/tablet/mobile responsive rendering of the updated dual-axis Recharts charts in a live browser session is marked `NOT VERIFIED` until post-deploy / local UI preview check.
2. **Other `20261209000000` Tables:** Only `public.manual_input_records` received `service_role` grants; the other 6 tables (`document_extractions`, `calculation_executions`, `tenant_integrations`, `integration_sync_jobs`, `customer_reports`, `standard_business_entities`) still return `403` in Supabase until granted separately.
3. **Live CRM OAuth:** Zoho CRM, Salesforce, and Pipedrive OAuth tests remain mocked until production OAuth credentials are added in Vercel.

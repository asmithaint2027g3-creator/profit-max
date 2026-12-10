# ProfitMachines Executive Overview — Dashboard Chart Audit

**Scope:** Read-only code & execution-path audit of `apps/customer/src/views/ExecutiveDashboardView.tsx`, `apps/customer/src/App.tsx`, `apps/customer/src/views/CustomerSettingsView.tsx`, and `api/_lib/customer-handlers/` (`handler.ts`, `roleDashboards.ts`, `kpiIntelligenceLibrary.ts`, `canonicalMetrics.ts`).  
**Date:** 2026-12-10  
**Status:** Audit Only (No source, migration, or production changes applied).

---

## 1. Current Dashboard Section Inventory (`ExecutiveDashboardView.tsx`)

`apps/customer/src/views/ExecutiveDashboardView.tsx` currently renders the following sections in order:

| Section | Code Lines | Render Condition | Data Source |
| --- | --- | --- | --- |
| **A. Welcome & Company Context** | L191–227 | Always rendered | `user`, `workspace.manualInput.reportingPeriod`, `reportingPeriod`, `currency` |
| **Data Quality Strip** | L229–263 | `workspace?.dataQuality` exists | `workspace.dataQuality` (`freshnessStatus`, `completenessPct`, `corePresentCount/coreCount`) |
| **Role-Based Executive View** | L265–308 | Always rendered (shows cards if `rolePayload?.kpis`) | `GET /api/customer?route=role-dashboard&roleKey=...` |
| **H. Getting Started / Quick Actions** | L310–378 | Empty state if `!hasAnyData`; Quick Actions if `hasAnyData` | `availableKeys.length > 0 \|\| velocityHistory.length > 0` |
| **B. Validated Executive KPIs** | L380–403 | `availableKeys.length > 0` | `workspace.manualInput.metrics` filtered against `KPI_CATALOG` (10 core KPIs) |
| **E. Five Velocity Metrics Summary** | L405–454 | `velocitySummaries.length > 0` (`latestVelocity !== null`) | `velocityHistory[velocityHistory.length - 1]` |
| **C & D. Velocity & Funnel Charts** | L456–508 | `velocityHistory.length > 0 \|\| funnelStages.length > 0` | `velocityHistory` (from `/api/customer?route=velocity-history`) |
| **G. Data-Grounded Business Insights** | L510–532 | `insights.length > 0` | `latestVelocity` + `missingCatalog` |
| **F. Recent Workspace Activity & Provenance** | L534–575 | Always rendered | `workspace.recentExecutions`, `workspace.documentExtractions` |

---

## 2. Existing Chart Implementation Inventory

- **Installed Chart Library:** `recharts` (`2.15.2`) is installed in `apps/customer/package.json` and actively used across:
  - `ExecutiveDashboardView.tsx` (`LineChart`, `BarChart`, `ResponsiveContainer`)
  - `RevenueIntelligenceView.tsx` (`AreaChart`, `BarChart`, `LineChart`)
  - `FiveVelocitySection.tsx` (`BarChart`, `LineChart`)
  - `AnalyticsModelsView.tsx` (`BarChart`, `LineChart`)
- **Charts Currently Implemented on Executive Overview:**
  1. **Velocity Historical Performance (`LineChart`, L459–484):** Plots `leads`, `mqls`, `sqls` across `velocityHistory` periods.
  2. **Revenue Funnel (`BarChart`, L486–506):** Plots `Traffic → Leads → MQLs → SQLs → Opportunities → Customers`.

---

## 3. Root Cause of Missing Charts (Even at 100% Core KPI Completeness)

The Executive Overview shows KPI cards and recent activity **without any charts** after saving manual business data for three concrete reasons:

1. **Both Existing Charts Are Strictly Gated on `velocityHistory`:**
   - `Velocity Historical Performance` renders only when `velocityHistory.length > 0` (L459).
   - `Revenue Funnel` renders only when `funnelStages.length > 0`, and `funnelStages` (L153–162) is initialized as `latestVelocity ? [...] : []` — meaning if `velocityHistory` is empty, `funnelStages` is `[]` **even when `metrics.opportunities` and `metrics.newCustomers` exist**!
   - `velocityHistory` is populated solely from `/api/customer?route=velocity-history` (Five Velocity Metrics in Revenue Intelligence), **not** from `workspace.manualInput.metrics` saved in Settings.
2. **No Charts Exist for `workspace.manualInput.metrics`:**
   - `ExecutiveDashboardView.tsx` has **zero** chart components wired to `workspace.manualInput.metrics` (no Revenue vs. Spend bar chart, no Marketing vs. Sales Spend split, no CAC vs. LTV comparison, no Opportunity/Win-Rate summary).
3. **`workspace-state` Only Fetches the Latest Single Snapshot (`limit=1`):**
   - In `api/_lib/customer-handlers/handler.ts` L327:
     `sbSelect('manual_input_records', '?user_id=eq.${...}&order=updated_at.desc&limit=1')`
   - Neither `workspace-state` nor any other endpoint fetches multi-period `manual_input_records` history for Executive Overview trend charts.

---

## 4. Role-Based CEO KPI Cards Showing `"Missing inputs"` — Root Cause

In `apps/customer/src/views/ExecutiveDashboardView.tsx` L89, the Role-Based Executive View calls:
`GET /api/customer?route=role-dashboard&roleKey=ceo`

In `api/_lib/customer-handlers/handler.ts` **L521–537**:
```ts
const manualRec = memoryManualInputs.get(tenantId) || null;
const payload = await buildRoleDashboardPayload({
  ...
  manualMetrics: manualRec?.metrics || {},
  reportingPeriod: manualRec?.reportingPeriod || 'Current Period',
  currency: manualRec?.currency || 'USD',
  updatedAt: manualRec?.updatedAt || null,
});
```
**Root Causes:**
1. **`role-dashboard` Only Reads Ephemeral `memoryManualInputs`:** Unlike `workspace-state` (L324–341), which queries Supabase `manual_input_records`, `role-dashboard` (L523) **never queries Supabase `manual_input_records`**. On Vercel serverless functions, `workspace-state`, `manual-inputs`, and `role-dashboard` can execute in separate serverless instances or after cold starts, where `memoryManualInputs.get(tenantId)` is `null`. As a result, `buildRoleDashboardPayload` receives `manualMetrics: {}`, causing `computeKpiLibrary()` (`kpiIntelligenceLibrary.ts` L155–157) to mark every CEO KPI (`kpi-arr`, `kpi-mrr`, `kpi-pipeline-value`, `kpi-win-rate`, `kpi-retention`, `kpi-ltv`) as `MISSING_INPUTS` (`"Missing inputs"`).
2. **`role-dashboard` Does Not Merge Standard Entities or Document Extractions:** `buildRoleDashboardPayload` does not call `deriveCanonicalMetricsFromEntities(tenantId)`, so CRM/Sheets-imported metrics are also invisible to the role cards.
3. **Note on `kpi-retention`:** Even when `manualMetrics` is present, `kpi-retention` uses `100 - monthlyChurn` (available if `monthlyChurn` is entered), while `kpi-pipeline-value` falls back to `opportunities * acv` if `pipelineValue` is absent (`kpiIntelligenceLibrary.ts` L204).

---

## 5. Currency Mismatch (`USD` Shown When `INR` Was Selected) — Root Cause

Three independent defects prevent `INR` (and saved manual currencies) from displaying on the Executive Overview:

1. **`INR` Is Missing From UI Currency Dropdowns:**
   - `ExecutiveDashboardView.tsx` L222–224 and `CustomerSettingsView.tsx` L236–238 only render `USD ($)`, `EUR (€)`, and `GBP (£)` options. `INR (₹)` is omitted in both components.
2. **Currency Formatters Default All Non-EUR/GBP Currencies to `$`:**
   - `ExecutiveDashboardView.tsx` L55–57: `const sym = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';`
   - `kpiIntelligenceLibrary.ts` L123: `const sym = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';`
   - Both silently render `$` for `INR`. Additionally, `ExecutiveDashboardView.tsx` L147, L414, L438 hardcode `'USD/day'` for Sales Velocity.
3. **`App.tsx` Never Hydrates `currency` From `workspace.manualInput.currency`:**
   - `App.tsx` L73 initializes `const [currency, setCurrency] = useState('USD');`.
   - `loadWorkspace()` (L89–105) stores `workspace`, **but never calls `setCurrency(wsJson.manualInput.currency)`**, so the dashboard header always defaults to `'USD'` on load regardless of the currency persisted in `manual_input_records`.

---

## 6. Data Availability Assessment for Proposed Dashboard Sections

| Proposed Section | Can Generate From Current Single-Period Snapshot? | Requires Additional Data / History? | Notes |
| --- | --- | --- | --- |
| **1. Executive KPI Cards** | **Yes** | No (already supported by 10 `KPI_CATALOG` metrics) | Fix `role-dashboard` Supabase read & currency formatting |
| **2. Revenue Performance Trends** | **No** (single snapshot cannot form a trend) | **Yes** — requires multi-period `manual_input_records` (`limit > 1`) or `velocityHistory` (`>= 2` periods) | Show explicit empty/insufficient-periods state when `< 2` periods exist |
| **3. Sales Pipeline Funnel** | **Partial** (if `opportunities` & `newCustomers` exist, or `velocityHistory` exists) | Full funnel (`Traffic → Leads → MQLs → SQLs`) requires Velocity records or CRM/Analytics entities | Currently hidden whenever `latestVelocity` is `null`; can render `Opportunities → Won Customers` from manual snapshot if clearly labeled |
| **4. Opportunity & Win-Rate Performance** | **Yes** (single-period KPI/bar summary: `opportunities`, `winRate`, `acv`, `cycleDays`, implied pipeline `opportunities * acv`) | Trend over time requires multi-period history or `standard_business_entities` (`opportunities`) | Do not fabricate historical win-rate curves |
| **5. Marketing vs. Sales Expenditure** | **Yes** (direct single-period `BarChart` comparing `marketingSpend` vs `salesSpend` vs `totalRevenue`) | Multi-period spend trend requires `manual_input_records` history | Immediately renderable from 100% Core KPI snapshot |
| **6. Customer Acquisition & Retention** | **Partial** (`newCustomers` & `monthlyChurn` / implied retention `100 - monthlyChurn`) | Longitudinal cohort retention curve requires multi-period retention/churn records | Single-period retention vs churn breakdown bar is valid; cohort curve requires history |
| **7. CAC & LTV** | **Yes** (computable from `marketingSpend + salesSpend`, `newCustomers`, `arpaMonthly`, `grossMargin`, `monthlyChurn` when `arpaMonthly` is also provided) | Requires `arpaMonthly` (present in `CustomerSettingsView` L16, but missing from `KPI_CATALOG` in `ExecutiveDashboardView` L41–52) | Render `CAC` vs `LTV` bar chart & `LTV:CAC` ratio when all inputs exist; otherwise show missing inputs |
| **8. Revenue Forecasting** | **No** | **Yes** — requires `>= 3` historical revenue periods (`revenueIntelligenceEngine.ts` forecasting guard) or weighted open CRM opportunities | Must stay disabled/empty-state until historical depth exists |
| **9. AI Business Insights & Recommendations** | **Yes** | Enhanced by `revenueIntelligenceEngine.ts` + `advisor.ts` | Currently only checks `latestVelocity` + `missingCatalog`; should also surface deterministic insights from `manualInput` (e.g., S&M % of revenue, CAC/LTV ratio when available) |

---

## 7. API & Canonical Metric Mapping

| Canonical Key (`canonicalMetrics.ts`) | `KPI_CATALOG` (`ExecutiveDashboardView`) | `CustomerSettingsView` | `kpiIntelligenceLibrary.ts` |
| --- | --- | --- | --- |
| `totalRevenue` | `totalRevenue` | `totalRevenue` | `kpi-arr`, `kpi-mrr` |
| `grossMargin` | `grossMargin` | `grossMargin` | `kpi-gross-margin`, `kpi-ltv`, `kpi-cac-payback` |
| `marketingSpend` | `marketingSpend` | `marketingSpend` | `kpi-marketing-roi`, `salesMarketingSpend` fallback |
| `salesSpend` | `salesSpend` | `salesSpend` | `salesMarketingSpend` fallback |
| `salesMarketingSpend` | *(missing)* | `salesMarketingSpend` | `kpi-cac`, `kpi-cac-payback` |
| `opportunities` | `opportunities` | `opportunities` | `kpi-pipeline-value`, `kpi-sales-velocity` |
| `winRate` | `winRate` | `winRate` | `kpi-win-rate`, `kpi-sales-velocity` |
| `acv` | `acv` | `acv` | `kpi-acv`, `kpi-pipeline-value`, `kpi-sales-velocity` |
| `cycleDays` | `cycleDays` | `cycleDays` | `kpi-cycle-days`, `kpi-sales-velocity` |
| `newCustomers` | `newCustomers` | `newCustomers` | `kpi-cac`, `kpi-cac-payback` |
| `arpaMonthly` | *(missing)* | `arpaMonthly` | `kpi-ltv`, `kpi-cac-payback` |
| `monthlyChurn` | `monthlyChurn` | `monthlyChurn` | `kpi-churn`, `kpi-retention`, `kpi-ltv` |

---

## 8. Recommended Implementation Plan

1. **Fix `role-dashboard` Data Loading (`api/_lib/customer-handlers/handler.ts`):**
   - Load latest `manual_input_records` from Supabase (matching `workspace-state`) and merge `deriveCanonicalMetricsFromEntities(tenantId)` before calling `buildRoleDashboardPayload()`, so CEO/Executive cards reflect persisted metrics instead of ephemeral `memoryManualInputs`.
2. **Add Multi-Period History to `workspace-state` (or `manual-input-history` route):**
   - Query `manual_input_records` (e.g., `limit=12`, ordered chronologically) so Executive Overview can render genuine historical **Revenue Performance Trends** when `>= 2` periods exist, and display an explicit *"Add 2+ reporting periods to unlock trend chart"* empty state when only 1 period exists.
3. **Fix Currency Support End-to-End (`USD`, `EUR`, `GBP`, `INR`):**
   - Create a shared currency formatter (`INR -> ₹` with `en-IN` or locale-appropriate grouping, `USD -> $`, `EUR -> €`, `GBP -> £`).
   - Add `INR (₹)` to `CustomerSettingsView.tsx` and `ExecutiveDashboardView.tsx` dropdowns, update `kpiIntelligenceLibrary.ts` symbol lookup, and hydrate `App.tsx` `currency` state from `workspace.manualInput.currency`.
4. **Add Single-Period & Derived Executive Charts to `ExecutiveDashboardView.tsx`:**
   - **Revenue vs. Marketing & Sales Expenditure (`BarChart`)** — works immediately from 100% Core KPI snapshot.
   - **Pipeline & Deal Economics (`Opportunities`, `Win Rate`, `ACV`, `Implied Pipeline`)** — works from snapshot without requiring `velocityHistory`.
   - **CAC & LTV Comparison (`BarChart`)** — renders when `arpaMonthly` + S&M Spend + `newCustomers` + `grossMargin` + `monthlyChurn` are present; shows exact missing fields otherwise.
   - **Forecasting Card** — explicitly guarded on `>= 3` historical periods (no fabricated projections).

---

## 9. Files Requiring Modification (Future Implementation)

- `api/_lib/customer-handlers/handler.ts` (`role-dashboard` Supabase lookup + multi-period manual history)
- `api/_lib/customer-handlers/kpiIntelligenceLibrary.ts` (multi-currency formatting including `INR`)
- `apps/customer/src/App.tsx` (hydrate `currency` and `reportingPeriod` from `workspace.manualInput`)
- `apps/customer/src/views/CustomerSettingsView.tsx` (add `INR` currency option)
- `apps/customer/src/views/ExecutiveDashboardView.tsx` (add `INR` option/formatting, snapshot-backed charts, multi-period trend & forecasting empty states)

---

## 10. Tests Required (Future Implementation)

- `role-dashboard` returns `CALCULATED` CEO KPIs when `memoryManualInputs` is empty but Supabase/persisted `manual_input_records` has data.
- `INR` currency propagates from `manual-inputs` -> `workspace-state` -> `role-dashboard` -> `ExecutiveDashboardView` (`₹` symbol, not `$`).
- Single-period manual snapshot renders Expenditure and Opportunity/Pipeline charts while keeping multi-period Revenue Trend and Forecasting in explicit empty/insufficient-history states (zero fabricated points).
- Multi-period (`>= 2` periods) manual inputs render Revenue Trend without coercing missing fields to `0`.

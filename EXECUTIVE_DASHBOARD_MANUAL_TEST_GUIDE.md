# ProfitMachines — Executive Dashboard Manual Test Guide

Use this guide after deploying and granting Supabase `service_role` access on `manual_input_records` (and pending migrations).

---

## 1. Seed & Verify Apex Growth Solutions Demo Dataset (`INR`)

1. Sign in to the Customer Application (`https://profit-max-customer.vercel.app/`) as an authorized test user.
2. In **Settings & Profile → Dynamic Manual Business Input**, verify **INR (₹)** appears in the Currency dropdown.
3. Either enter **October 2026** and **November 2026** manually (Currency: `INR`) using the Apex Growth Solutions table, **or** invoke `POST /api/customer?route=seed-demo-data` from an authenticated session.
4. Refresh the browser and navigate to **Executive Overview**:
   - Confirm the header displays `INR (₹)` and the Period dropdown lists both `October 2026` and `November 2026`.
   - Confirm KPI cards render `₹10,00,000` (November 2026 Total Revenue) with `+25% vs October 2026`.

---

## 2. Verify Role-Based CEO Dashboard & Drill-Down

1. In **Role-Based Executive View**, select **CEO / Founder**.
2. Confirm cards show calculated `₹` values (ARR `₹10,00,000`, MRR `₹83,333/mo`, Pipeline `₹40,00,000`, Win Rate `25%`, Retention `98%`, LTV `₹3,00,000`) instead of `Missing inputs`.
3. Click any KPI card and verify the **KPI Drill-Down** panel opens with Methodology, Source, Period, and Classification (`DEMO` or `ACTUAL`).
4. Switch between **CFO**, **CRO**, **CMO**, and **RevOps Leader** (as an Admin user) and verify all values use `₹`.

---

## 3. Verify All 8 Executive Overview Charts & Guards

1. With **2 periods** (`October 2026`, `November 2026`):
   - **Chart 1 (Revenue Performance Over Time):** Renders 2-point line chart.
   - **Charts 2–7:** Render Revenue vs Spend, Opportunities & Win Rate, Pipeline Estimate (`ESTIMATE (Opportunities × ACV)` badge), CAC vs LTV, Acquisition & Retention, and Marketing & Sales Efficiency.
   - **Chart 8 (Revenue Forecasting):** Displays `REQUIRES 3+ PERIODS` empty state (`2/3 available`).
2. Add **December 2026** in **Settings & Profile** and click **Confirm & Update Dashboard**:
   - Return to **Executive Overview** without reloading.
   - Confirm `October 2026` and `November 2026` are preserved, `December 2026` is added, and **Chart 8 (Revenue Forecasting)** unlocks with a dashed linear projection.

---

## 4. Cleanup Demo Data Safely

1. Call `DELETE /api/customer?route=clear-demo-data` from the authenticated test session.
2. Confirm `DEMO_DATA` rows are removed while any `ACTUAL_DATA` customer records remain intact.

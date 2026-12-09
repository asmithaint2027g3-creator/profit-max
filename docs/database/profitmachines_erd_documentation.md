# ProfitMachines Enterprise Database ERD Documentation

## 1. Overview & File Set

| File | Purpose | Importable in dbdiagram.io? |
|---|---|---|
| `profitmachines_enterprise.dbml` | Complete 64-table architecture (47 `EXISTING` + 17 `PROPOSED` tables) across 8 `TableGroup`s | Yes (Primary Diagram) |
| `profitmachines_existing_schema.dbml` | Verified 47 existing Supabase tables only | Yes (Standalone) |
| `profitmachines_proposed_schema.dbml` | 17 proposed additive tables + minimal parent stubs | Yes (Standalone) |
| `profitmachines_table_inventory.csv` | Complete table-by-table status, group, purpose, and relationships | Reference Spreadsheet |

---

## 2. The 8 Logical Table Groups

1. **`Auth_RBAC_and_Admin`** — Central identity (`platform_users`), entitlements (`application_permissions`), PKCE codes (`oauth_auth_codes`), RBAC (`role_permissions`, `bootstrap_state`), app registry (`applications`, `user_application_access`), governance (`platform_content`, `platform_settings`), and proposed persistent alerts (`admin_notifications`).
2. **`Offerings_and_Delivery_Chain`** — Core ProfitMachines delivery model: `offering` → `capability` → `program` → `service` → `deliverable` → `outcome`, plus `industry`, `persona`, `use_case`, and their 8 bridge tables.
3. **`ICP_Pain_Points_and_Goals`** — Proposed customer intelligence layer: `ideal_customer_profiles`, `offering_icp`, `customer_pain_points`, `customer_goals` (Business, Operational, Financial, Productivity, Compliance), and `goal_kpis`.
4. **`User_Stories_and_Acceptance_Criteria`** — Proposed agile traceability layer: `user_stories` (MoSCoW-prioritized) and `user_story_acceptance_criteria` (testable Given/When/Then scenarios linked to `kpi`).
5. **`KPIs_Benchmarks_and_Evidence`** — Quantitative metrics & proof: `kpi`, `benchmark`, `content_asset`, `case_study`, `testimonial`, `outcome_kpi`, `offering_content_asset`, `case_study_outcome`.
6. **`Tools_and_Analytics_Model_Catalogue`** — Proposed metadata catalogue (`model_domains`, `data_models`, `model_versions`, `model_inputs`, `model_outputs`, `model_offering_links`) organizing the **9 Business Tools** (`TOOL-01`..`TOOL-09`) and **25 Analytical Models** (`MODEL-01`..`MODEL-25`, preserving the 7 disabled spec-review models `12, 19, 20, 21, 22, 24, 25`).
7. **`Workspaces_Executions_Docs_and_Reports`** — Runtime execution & user workspace layer: existing `calculator_runs` and `user_documents`, plus proposed `user_model_workspaces`, `document_extractions`, and `user_reports`.
8. **`CRM_Intake_and_Audit_Infrastructure`** — Existing intake & security backbone: `companies`, `leads`, `consultations`, `diagnostics`, `partner_applications`, `career_applications`, `audit_logs`, `sheets_delivery_queue`, `idempotency_keys`, `request_nonces`, `resume_upload_tickets`.

---

## 3. End-to-End Traceability Chain

```text
offering ──▶ offering_icp ──▶ ideal_customer_profiles ──▶ customer_pain_points ──▶ customer_goals
   │                                                                                  │
   ├──▶ offering_capability ──▶ capability ──▶ program ──▶ service ──▶ deliverable    ▼
   │                                                                   │         user_stories
   └──▶ model_offering_links ◀── data_models (9 Tools + 25 Models) ◀───┘              │
                                      │                                               ▼
                                      ├──▶ user_model_workspaces        user_story_acceptance_criteria
                                      └──▶ calculator_runs ──▶ user_reports           │
                                                                                      ▼
                                                                             outcome ──▶ kpi
```

---

## 4. Analytics Model & Business Tools Catalogue Summary (`data_models`)

- **9 Business Tools (`BUSINESS_TOOL`, all `enabled = true`):**
  - `TOOL-01` Revenue Calculator
  - `TOOL-02` Sales Velocity Calculator
  - `TOOL-03` CAC / LTV Calculator
  - `TOOL-04` ROI Calculator
  - `TOOL-05` AI Readiness Assessment (6 Dimensions)
  - `TOOL-06` Automation Readiness Assessment (7 Dimensions)
  - `TOOL-07` Lean Waste Assessment
  - `TOOL-08` Sales Process Automation (8 Dimensions)
  - `TOOL-09` GTM Maturity Assessment (10 Dimensions)
- **25 Analytical Models (`ANALYTICAL_MODEL`):**
  - **Enabled (`18`):** `01` Revenue Velocity Equation, `02` Funnel Entropy Model, `03` Bayesian Win Probability, `04` Markov Sales Funnel Model, `05` Pipeline Leakage Function, `06` Stage Conversion Elasticity, `07` Pipeline Coverage Confidence, `08` Sales Cycle Variance, `09` Revenue Forecast Confidence Interval, `10` Monte Carlo Revenue Simulation, `11` Expected Revenue Value (ERV), `13` Lead Decay Function, `14` CRM Data Decay Index, `15` Customer Lifetime Value (Probabilistic), `16` Marketing Attribution Model, `17` Customer Acquisition Efficiency, `18` Virality Coefficient, `23` Next Best Action Score.
  - **Disabled Pending Specification Review (`7`):** `12` Revenue at Risk (RaR), `19` Marketing Mix Optimization, `20` AI Opportunity Score, `21` Buying Intent Function, `22` Customer Churn Probability, `24` Graph Relationship Score, `25` Revenue Operating System Equation.

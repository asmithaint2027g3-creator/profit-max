# ProfitMachines — ICP-Specific Separate PostgreSQL Schema Architecture

> [!IMPORTANT]
> **Status:** Architecture & Design Proposal Only (**Option 2 — Completely Separate PostgreSQL Schemas per ICP**).  
> **No production schemas, tables, permissions, or records have been created or modified.** All SQL scripts remain unexecuted pending your explicit approval.

---

## Deliverable 1 — Existing Database Audit

- **Supabase Project:** `ProfitMachines_Backend` (`brgobgetcpnybaujxpwg`)
- **Existing `public` Schema (47 non-LinkedIn tables verified):**
  - **Identity & RBAC:** `platform_users` (`2`), `application_permissions` (`2`), `oauth_auth_codes` (`0`), `bootstrap_state` (`1`), `applications` (`0`), `user_application_access` (`0`), `role_permissions` (`0`).
  - **Offerings Catalog:** `offering` (`8` rows: Profit Pool Discovery, Demand Engineering, Sales Acceleration, Revenue Operations, Customer Growth, GTM Transformation, Growth Intelligence, AI Trust & Governance), `capability` (`24`), `program` (`5`), `service` (`5`), `outcome` (`5`), `industry` (`6`), `use_case` (`8`), `kpi` (`4`), plus 10 empty extension tables (`deliverable`, `persona`, `benchmark`, `content_asset`, `case_study`, `testimonial`, etc.) and 11 bridge tables.
  - **CRM, Intake & Telemetry:** `companies` (`1`), `leads` (`1`), `consultations` (`1`), `diagnostics` (`0`), `partner_applications` (`0`), `career_applications` (`0`), `calculator_runs` (`3`), `user_documents` (`0`), `audit_logs` (`1225`), `sheets_delivery_queue` (`1`), `idempotency_keys` (`3`), `request_nonces` (`17`), `resume_upload_tickets` (`0`), `platform_content` (`0`), `platform_settings` (`0`).
- **Application Dependencies:**
  - `Digital Presence` (`profit-max-delta.vercel.app`) reads `public.offering` (+ bridges) via `GET /api/offerings`, writes intake to `companies`/`leads`/`consultations`/`diagnostics`, and handles PKCE S256 central auth.
  - `Tools` (`9` calculators) and `Analytics` (`25` models) write to `public.calculator_runs` and `public.user_documents`.
  - `Admin` (`profit-max-admin.vercel.app`) queries `public.*` via `api/admin.ts` (`service_role`).
- **Critical Audit Rule:** None of the existing `public.*` tables will be altered, dropped, or duplicated.

---

## Deliverable 2 — Offering-to-ICP Matrix

Grounded in [offeringsMainData.ts](file:///d:/profit-vector--main/src/data/offerings/offeringsMainData.ts), [src/app/pages/industries](file:///d:/profit-vector--main/src/app/pages/industries), and [verticalsContent.ts](file:///d:/profit-vector--main/src/data/verticalsContent.ts), **6 distinct ICPs** (and **6 separate PostgreSQL schemas**) were identified:

| Offering (Code) | `icp_saas` | `icp_b2b_enterprise` | `icp_manufacturing` | `icp_financial_services` | `icp_consulting_it` | `icp_b2c_startups` |
|---|---|---|---|---|---|---|
| `OFF-01` **Profit Pool Discovery** | Yes | Yes | **Primary** | Yes | — | **Primary** |
| `OFF-02` **Demand Engineering** | **Primary** | **Primary** | — | Yes | **Primary** | **Primary** |
| `OFF-03` **Sales Acceleration** | **Primary** | **Primary** | Yes | Yes | **Primary** | — |
| `OFF-04` **Revenue Operations** | **Primary** | **Primary** | Yes | — | **Primary** | — |
| `OFF-05` **Customer Growth** | **Primary** | Yes | — | Yes | Yes | Yes |
| `OFF-06` **GTM Transformation** | Yes | **Primary** | **Primary** | — | Yes | Yes |
| `OFF-07` **Growth Intelligence** | **Primary** | **Primary** | **Primary** | **Primary** | Yes | Yes |
| `OFF-08` **AI Trust & Governance** | Yes | **Primary** | — | **Primary** | Yes | — |

---

## Deliverable 3 — Separate ICP Schema Architecture (6 Schemas)

Each ICP has its own independent PostgreSQL schema containing **12 tables**:

1. **`icp_saas`** — SaaS & Recurring Revenue (`30–1,000` employees; CFO, CRO, VP Customer Success).
2. **`icp_b2b_enterprise`** — Enterprise & Mid-Market B2B (`100–5,000+` employees; CEO, CRO, COO, VP RevOps).
3. **`icp_manufacturing`** — Manufacturing, Industrial & EV (`200–5,000+` employees; COO, VP Commercial, CFO).
4. **`icp_financial_services`** — Banking, Financial Services & Insurance (`100–10,000+` employees; Chief Risk/Compliance Officer, CRO, CFO).
5. **`icp_consulting_it`** — IT, BPM & Consulting Services (`50–2,000` employees; Managing Partner, Practice Head, CRO).
6. **`icp_b2c_startups`** — B2C / E-commerce & High-Growth Startups (`10–500` employees; Founder/CEO, CMO, Head of Growth).

### Tables Inside Every ICP Schema (12 Independent Tables per Schema)
1. `icp_profile` — Industry, sub-industry, company size, revenue range, geography, role, persona, decision maker, buying influence, tech maturity, business context.
2. `pain_points` — Title, description, business/operational/financial impact, severity, frequency, current challenges, related offering code.
3. `goals` — 5 categories (`Business`, `Operational`, `Financial`, `Productivity`, `Compliance`), expected improvement, measurement method, timeframe, priority.
4. `user_stories` — Customer-oriented `"As a <Persona>, I want to <Action> so that <Business Benefit>"`, MoSCoW priority (`MUST_HAVE`, `SHOULD_HAVE`, `COULD_HAVE`, `FUTURE_ENHANCEMENT`), status.
5. `acceptance_criteria` — Testable inputs, process, expected output, success criteria, KPI impact, validation method, completion conditions.
6. `kpis` — Name, category, calculation definition, unit, baseline/target (strictly nullable/labeled illustrative vs verified), frequency, data source.
7. `business_outcomes` — Expected value, financial/operational/productivity impact, measurement period, validation method.
8. `offering_mapping` — Connects the ICP schema to relevant `public.offering` codes (`offering_code`, `relevance_level`, `primary_use_case`).
9. `pain_goal_mapping` — M:N junction (`pain_points` ↔ `goals`).
10. `goal_story_mapping` — M:N junction (`goals` ↔ `user_stories`).
11. `story_kpi_mapping` — M:N junction (`user_stories` ↔ `kpis`).
12. `kpi_outcome_mapping` — M:N junction (`kpis` ↔ `business_outcomes`).

---

## Deliverable 5 — Data Dictionary (Standardized Across Each ICP Schema)

| Table | PK | Key FKs & Constraints | Purpose |
|---|---|---|---|
| `icp_profile` | `id UUID` | `icp_code VARCHAR(40) UNIQUE NOT NULL`, `deleted_at TIMESTAMPTZ` | Core profile attributes for the ICP |
| `offering_mapping` | `id UUID` | `icp_id -> icp_profile(id)`, `offering_code VARCHAR(40) NOT NULL`, `UNIQUE(icp_id, offering_code)` | Maps ICP to applicable ProfitMachines offerings |
| `pain_points` | `id UUID` | `icp_id -> icp_profile(id)`, `severity CHECK ('CRITICAL','HIGH','MEDIUM','LOW')` | Quantified operational/financial friction |
| `goals` | `id UUID` | `icp_id -> icp_profile(id)`, `goal_category CHECK ('Business','Operational','Financial','Productivity','Compliance')` | 5-category measurable ICP goals |
| `pain_goal_mapping` | `id UUID` | `pain_point_id -> pain_points(id)`, `goal_id -> goals(id)`, `UNIQUE(pain_point_id, goal_id)` | M:N traceability from pain to goal |
| `user_stories` | `id UUID` | `icp_id -> icp_profile(id)`, `moscow_priority CHECK ('MUST_HAVE','SHOULD_HAVE','COULD_HAVE','FUTURE_ENHANCEMENT')` | ICP-specific user stories |
| `goal_story_mapping` | `id UUID` | `goal_id -> goals(id)`, `user_story_id -> user_stories(id)`, `UNIQUE(goal_id, user_story_id)` | M:N traceability from goal to story |
| `acceptance_criteria` | `id UUID` | `user_story_id -> user_stories(id)` | Testable Given/When/Then criteria |
| `kpis` | `id UUID` | `kpi_code VARCHAR(40) UNIQUE`, `data_classification CHECK ('VERIFIED','ILLUSTRATIVE','TEMPLATE')` | KPI definitions without fabricated metrics |
| `story_kpi_mapping` | `id UUID` | `user_story_id -> user_stories(id)`, `kpi_id -> kpis(id)`, `UNIQUE(user_story_id, kpi_id)` | M:N traceability from story to KPI |
| `business_outcomes` | `id UUID` | `outcome_code VARCHAR(40) UNIQUE` | Measurable financial/operational outcomes |
| `kpi_outcome_mapping` | `id UUID` | `kpi_id -> kpis(id)`, `outcome_id -> business_outcomes(id)`, `UNIQUE(kpi_id, outcome_id)` | M:N traceability from KPI to outcome |

---

## Deliverable 6 & 7 — Traceability Matrix & Illustrative Business Data (`icp_saas` & `icp_manufacturing`)

> [!NOTE]
> **Illustrative Data Disclaimer:** All baseline/target examples below are **ILLUSTRATIVE** templates (`data_classification = 'ILLUSTRATIVE'`) and **not** actual ProfitMachines customer results.

### Example 1: `icp_saas` (SaaS & Recurring Revenue)
- **ICP Profile:** `ICP-SAAS-01` | SaaS (`30–1,000` employees) | CRO / CFO / VP Customer Success
- **Offering:** `OFF-05` Customer Growth & `OFF-07` Growth Intelligence
- **Pain Point:** `PAIN-SAAS-01` *Late Renewal Risk Detection & Ungoverned Discounting* (Severity: `CRITICAL`)
- **Goal (Financial):** `GOAL-SAAS-01` *Improve Net Revenue Retention (NRR) and shorten CAC Payback*
- **User Story (`MUST_HAVE`):** *"As a VP of Customer Success, I want to model probabilistic customer lifetime value and churn risk before renewal windows so that I can protect Net Revenue Retention."*
- **Acceptance Criteria:** Given valid `arpaMonthly`, `grossMargin`, and `monthlyChurn` inputs, `TOOL-03` / `MODEL-15` computes LTV:CAC, CAC Payback, and NRR sensitivity deterministically.
- **KPI (`ILLUSTRATIVE`):** `Net Revenue Retention (%)`, `CAC Payback Period (Months)` (`data_classification = 'ILLUSTRATIVE'`)
- **Business Outcome:** *Protected recurring margin and earlier expansion/renewal intervention.*

### Example 2: `icp_manufacturing` (Manufacturing & Industrial)
- **ICP Profile:** `ICP-MFG-01` | Manufacturing / Industrial (`200–5,000+` employees) | COO / VP Commercial / CFO
- **Offering:** `OFF-01` Profit Pool Discovery & `OFF-06` GTM Transformation
- **Pain Point:** `PAIN-MFG-01` *High Cost-to-Serve on Low-Margin Distributor & SKU Segments* (Severity: `HIGH`)
- **Goal (Operational):** `GOAL-MFG-01` *Reallocate commercial capacity toward high-contribution-margin segments*
- **User Story (`MUST_HAVE`):** *"As a VP of Commercial Operations, I want to map profit concentration across distributor tiers and product lines so that my sales team prioritizes high-margin accounts."*
- **Acceptance Criteria:** Given segment revenue and cost-to-serve inputs, `MODEL-11` (Expected Revenue Value) / `TOOL-02` (Sales Velocity) rank segments by net contribution.
- **KPI (`ILLUSTRATIVE`):** `Contribution Margin (%)`, `Sales Cycle Duration (Days)` (`data_classification = 'ILLUSTRATIVE'`)
- **Business Outcome:** *Higher margin per commercial hour and reduced distributor discounting leakage.*

---

## Deliverable 8, 9 & 10 — Security, Application Integration & Validation Plan

### Security & Supabase Data API Exposure
1. **Default Isolation:** Keep all 6 `icp_*` schemas **excluded** from PostgREST public `Exposed schemas` initially so `anon` has **zero** direct access.
2. **Backend-Only Access (`service_role`):** Express all reads/writes through authenticated Admin/Platform API routes (`api/admin.ts`) protected by `requirePermission(...)`.
3. **RLS & Soft Delete:** Enable RLS on every table inside all 6 schemas (`service_role` policy only; `REVOKE ALL ON SCHEMA ... FROM PUBLIC, anon, authenticated`), and include `deleted_at TIMESTAMPTZ` for non-destructive soft deletes.

### Application Integration Plan
- **Admin Console (`apps/admin`):** Add an *ICP Schemas Explorer* tab querying `/api/admin/icp?schema=icp_saas` to manage ICP profiles, pain points, goals, user stories, acceptance criteria, and KPIs.
- **Digital Presence (`Offerings`):** Hydrate industry-specific pain points & goals via a curated public read endpoint (returning only `is_active = true AND deleted_at IS NULL` non-sensitive records).
- **Tools & Analytics (`apps/tools`, `apps/analytics`):** Tag recommended tools/models per ICP without altering existing calculation logic.

### Validation Plan (Post-Approval)
1. **Schema Isolation Test:** Confirm all 6 schemas exist with 12 tables each and `anon` receives `401/403` on direct REST access.
2. **FK & Traceability Test:** Insert sample rows across `icp_profile` → `pain_points` → `goals` → `user_stories` → `acceptance_criteria` → `kpis` → `business_outcomes` and verify cascading/restrict rules and unique junction constraints.
3. **Regression Test:** Confirm all existing `public.*` tables (`platform_users`, `offering`, `calculator_runs`, `audit_logs`) remain untouched and all existing tests pass.

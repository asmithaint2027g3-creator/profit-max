# ProfitMachines — Ideal Customer Profiles (ICPs), Offerings, Goals, User Stories, Customer Journey Map & Traceability Matrix

> **Document Purpose:** Text-only product, customer, and requirements specification across all ProfitMachines ICPs and Offerings (`OFF-01`–`OFF-08`), aligned with the separate ICP PostgreSQL schema architecture (`docs/database/icp-schemas/01_icp_saas.dbml` – `06_icp_b2c_startups.dbml`).
>
> **Data Integrity Note:** All target metrics and engagement deal tiers labeled **Illustrative** are planning benchmarks and **not** verified historical customer results.

---

## PART 1 — ProfitMachines Ideal Customer Profiles (ICPs)

### 1.1 ICP Overview

| ICP ID | Schema | Industry | Target Application | Illustrative Engagement / Deal Tier |
|---|---|---|---|---|
| `ICP-SAAS-01` | `icp_saas` | SaaS & Recurring Revenue | NRR Protection, Churn Modeling & RevOps Velocity | Illustrative Tier: Mid-Market / Growth (\$60K–\$180K ACV) |
| `ICP-ENT-02` | `icp_b2b_enterprise` | B2B Enterprise & Mid-Market | Multi-Region GTM Transformation & Governed AI Sales | Illustrative Tier: Enterprise (\$150K–\$450K+ ACV) |
| `ICP-MFG-03` | `icp_manufacturing` | Manufacturing, Industrial & EV | SKU/Distributor Profit Pool Discovery & Margin Recovery | Illustrative Tier: Industrial / Multi-Plant (\$120K–\$350K ACV) |
| `ICP-BFSI-04` | `icp_financial_services` | Banking, Financial Services & Insurance | Auditable Growth Intelligence & AI Risk Governance | Illustrative Tier: Regulated Enterprise (\$180K–\$500K+ ACV) |
| `ICP-CONS-05` | `icp_consulting_it` | IT, BPM & Consulting Services | Repeatable Demand Engineering & Utilization-Aligned RevOps | Illustrative Tier: Mid-Market Services (\$50K–\$160K ACV) |
| `ICP-B2C-06` | `icp_b2c_startups` | B2C, E-Commerce & High-Growth Startups | Cohort Unit Economics, CAC Payback & Profitable Demand | Illustrative Tier: Growth / Venture (\$25K–\$90K ACV) |

---

### 1.2 Detailed ICP Profiles

#### ICP 1 — SaaS & Recurring Revenue (`ICP-SAAS-01` | Schema: `icp_saas`)
- **Company Size:** 30–1,000 employees (\$3M–\$150M ARR)
- **Target Customers:** B2B SaaS, PLG SaaS, Vertical SaaS platforms
- **Primary Personas:** VP of Revenue Operations, VP of Customer Success
- **Decision Makers:** CRO, CFO, VP RevOps
- **Key Challenges:**
  - Late renewal risk detection and reactive churn firefighting.
  - Ungoverned sales discounting eroding gross margin and LTV:CAC.
  - Siloed marketing, sales, and customer success telemetry.
- **Success Metrics *(Illustrative)*:**
  - Protect and expand Net Revenue Retention (NRR %).
  - Shorten CAC Payback Period (months).
  - Deterministic LTV:CAC & churn sensitivity visibility before renewal windows.
- **ProfitMachines Offerings:** Demand Engineering (`OFF-02`), Sales Acceleration (`OFF-03`), Revenue Operations (`OFF-04`), Customer Growth (`OFF-05`), Growth Intelligence (`OFF-07`).

#### ICP 2 — B2B Enterprise & Mid-Market (`ICP-ENT-02` | Schema: `icp_b2b_enterprise`)
- **Company Size:** 100–5,000+ employees (\$25M–\$1B+ revenue)
- **Target Customers:** Enterprise Software, Industrial Tech, B2B Platforms
- **Primary Personas:** CRO, VP of Revenue Operations, GTM Transformation Lead
- **Decision Makers:** CEO, CRO, COO, Procurement / IT Security
- **Key Challenges:**
  - Stalled multi-stakeholder enterprise buying committees and long sales cycles.
  - Disconnected territory, quota, and capacity planning across regions.
  - Lack of policy guardrails and auditability for AI-assisted sales workflows.
- **Success Metrics *(Illustrative)*:**
  - Higher enterprise stage-to-stage conversion and Sales Velocity.
  - Improved quarterly forecast accuracy.
  - 100% policy-compliant AI sales execution with human-in-the-loop audit trails.
- **ProfitMachines Offerings:** Demand Engineering (`OFF-02`), Sales Acceleration (`OFF-03`), Revenue Operations (`OFF-04`), GTM Transformation (`OFF-06`), Growth Intelligence (`OFF-07`), AI Trust & Governance (`OFF-08`).

#### ICP 3 — Manufacturing, Industrial & EV (`ICP-MFG-03` | Schema: `icp_manufacturing`)
- **Company Size:** 200–5,000+ employees (\$50M–\$2B+ revenue)
- **Target Customers:** Industrial Equipment OEMs, Automotive/EV Suppliers, Specialty Manufacturing
- **Primary Personas:** VP of Commercial Operations, Plant & Channel Finance Lead
- **Decision Makers:** COO, CFO, VP Commercial
- **Key Challenges:**
  - High cost-to-serve on low-margin distributor tiers and long-tail SKUs.
  - Distributor rebate and price-leakage masking true net contribution margin.
  - Slow quote-to-order cycles across complex product configurations.
- **Success Metrics *(Illustrative)*:**
  - Higher Contribution Margin (%) across prioritized distributor & SKU segments.
  - Faster Sales Cycle Duration (days) on high-margin accounts.
  - Clear profit-pool reallocation from low-yield to high-yield territories.
- **ProfitMachines Offerings:** Profit Pool Discovery (`OFF-01`), Sales Acceleration (`OFF-03`), Revenue Operations (`OFF-04`), GTM Transformation (`OFF-06`), Growth Intelligence (`OFF-07`).

#### ICP 4 — Banking, Financial Services & Insurance (`ICP-BFSI-04` | Schema: `icp_financial_services`)
- **Company Size:** 100–10,000+ employees (\$25M–\$5B+ revenue)
- **Target Customers:** Commercial Banks, FinTech Platforms, Insurance Carriers, Wealth Management
- **Primary Personas:** Chief Risk / Compliance Officer, Head of Commercial Analytics
- **Decision Makers:** Chief Risk Officer (CRO), Chief Compliance Officer, CFO
- **Key Challenges:**
  - Black-box AI revenue and scoring models blocked by risk and compliance teams.
  - Low multi-product cross-sell penetration across existing customer portfolios.
  - Slow GTM execution due to manual compliance sign-offs.
- **Success Metrics *(Illustrative)*:**
  - 100% auditable AI decision lineage and policy compliance.
  - Higher multi-product cross-sell ratio on risk-approved cohorts.
  - Improved risk-adjusted net contribution margin.
- **ProfitMachines Offerings:** Growth Intelligence (`OFF-07`), AI Trust & Governance (`OFF-08`), Profit Pool Discovery (`OFF-01`), Demand Engineering (`OFF-02`), Sales Acceleration (`OFF-03`), Customer Growth (`OFF-05`).

#### ICP 5 — IT, BPM & Consulting Services (`ICP-CONS-05` | Schema: `icp_consulting_it`)
- **Company Size:** 50–2,000 employees (\$10M–\$300M revenue)
- **Target Customers:** Digital Engineering Firms, Management Consultancies, Managed IT & BPM Providers
- **Primary Personas:** Practice Head, VP of Delivery & Growth
- **Decision Makers:** Managing Partner, Practice Head, CRO
- **Key Challenges:**
  - Feast-or-famine pipeline over-reliant on partner referrals.
  - Slow RFP/proposal turnaround and inconsistent deal qualification.
  - Bench utilization volatility when sales pipeline is disconnected from delivery capacity.
- **Success Metrics *(Illustrative)*:**
  - Higher non-partner qualified pipeline coverage.
  - Improved proposal win rate (%) and faster deal cycle.
  - Stabilized billable utilization (%) and delivery gross margin.
- **ProfitMachines Offerings:** Demand Engineering (`OFF-02`), Sales Acceleration (`OFF-03`), Revenue Operations (`OFF-04`), Customer Growth (`OFF-05`), GTM Transformation (`OFF-06`), Growth Intelligence (`OFF-07`), AI Trust & Governance (`OFF-08`).

#### ICP 6 — B2C, E-Commerce & High-Growth Startups (`ICP-B2C-06` | Schema: `icp_b2c_startups`)
- **Company Size:** 10–500 employees (\$1M–\$75M revenue)
- **Target Customers:** D2C Brands, Consumer Apps, Digital Marketplaces, Venture-Backed Startups
- **Primary Personas:** Head of Growth, CMO
- **Decision Makers:** Founder / CEO, CMO
- **Key Challenges:**
  - Escalating paid CAC with unclear post-90-day cohort profitability.
  - Broad top-of-funnel spend generating low-repeat, margin-negative buyers.
  - Fragmented unit-economics tracking across ad channels and checkout systems.
- **Success Metrics *(Illustrative)*:**
  - Positive contribution margin per order and sustainable LTV:CAC ratio.
  - Higher 90-day repeat purchase / retention rate.
  - Faster reallocation of ad spend away from margin-negative cohorts.
- **ProfitMachines Offerings:** Profit Pool Discovery (`OFF-01`), Demand Engineering (`OFF-02`), Customer Growth (`OFF-05`), GTM Transformation (`OFF-06`), Growth Intelligence (`OFF-07`).

---

## PART 2 — Offering Portfolio Overview (`OFF-01`–`OFF-08`)

| Offering Code | Offering Name | Offering Type | Primary Platform / Route |
|---|---|---|---|
| `OFF-01` | Profit Pool Discovery | `diagnostic_strategy` | `/offerings/profit-pool-discovery` |
| `OFF-02` | Demand Engineering | `pipeline_engine` | `/offerings/demand-engineering` |
| `OFF-03` | Sales Acceleration | `deal_execution` | `/offerings/sales-acceleration` |
| `OFF-04` | Revenue Operations | `revops_architecture` | `/offerings/revenue-operations` |
| `OFF-05` | Customer Growth | `retention_expansion` | `/offerings/customer-success` |
| `OFF-06` | GTM Transformation | `gtm_operating_model` | `/offerings/gtm-transformation` |
| `OFF-07` | Growth Intelligence | `analytical_modeling` | `/offerings/growth-intelligence`, `/sales-calculators` |
| `OFF-08` | AI Trust & Governance | `ai_governance` | `/offerings/ai-trust-governance` |

---

## PART 3 — Per-Offering ICP, Goals, User Stories, Acceptance Criteria & Journey Map

### Offering 1 (`OFF-01`): Profit Pool Discovery

#### 1.1 Ideal Customer Profile (ICP)
- **Industry:** Manufacturing & Industrial (`icp_manufacturing`), B2C/Startups (`icp_b2c_startups`), SaaS (`icp_saas`), B2B Enterprise (`icp_b2b_enterprise`), BFSI (`icp_financial_services`)
- **Company Size:** 10–5,000+ employees
- **Job Role / Persona:** VP Commercial Operations, Head of Growth, CFO
- **Decision Maker:** COO, CFO, CEO
- **Key Pain Points:**
  - Revenue teams chase top-line volume without knowing where net contribution margin is actually concentrated.
  - High cost-to-serve and unguided discounting on low-margin SKUs or customer cohorts erode profit.
  - Competitive whitespace is guessed manually in spreadsheets instead of modeled systematically.
- **Success Metrics *(Illustrative)*:**
  - Identification of top-quartile profit pools and margin-negative segments.
  - Reduction in commercial time spent on low-contribution accounts.

#### 1.2 ICP Goals
- **Business Goals:** Focus GTM and commercial coverage on the highest-margin market segments and whitespace.
- **Operational Goals:** Rank accounts, SKUs, and customer cohorts by net contribution rather than gross revenue alone.
- **Financial Goals:** Eliminate margin leakage from high cost-to-serve segments and improve overall contribution margin.
- **Productivity Goals:** Replace manual spreadsheet profit-pool audits with structured diagnostic workflows.
- **Compliance Goals:** Maintain traceable financial assumptions behind segment prioritization decisions.

#### 1.3 User Stories & 1.4 Acceptance Criteria

**US-01.1 (Must Have)**
- **User Story:** As a VP of Commercial Operations, I want to map profit concentration across customer segments and product lines so that my sales team prioritizes high-margin accounts.
- **Acceptance Criteria:**
  - **Inputs:** Segment revenue, direct cost/COGS, cost-to-serve, and discount rate.
  - **Process:** System calculates net contribution margin and ranks segments into profit tiers.
  - **Expected Output:** Ranked Profit Pool summary showing margin concentration and whitespace opportunities.
  - **Success Criteria:** 100% deterministic margin calculation with zero unallocated segment totals.
  - **KPI Impact:** Improves commercial focus on high-contribution segments.

**US-01.2 (Should Have)**
- **User Story:** As a CFO, I want to compare gross revenue against net contribution after cost-to-serve so that I can stop subsidizing unprofitable cohorts.
- **Acceptance Criteria:**
  - **Inputs:** Cohort acquisition cost, servicing cost, and retention/repeat rate.
  - **Process:** Platform flags cohorts where cost-to-serve + CAC exceeds gross margin contribution.
  - **Expected Output:** Margin-leakage alert list with recommended pricing or coverage actions.
  - **Success Criteria:** All negative-margin cohorts are surfaced with clear cost drivers.
  - **KPI Impact:** Reduces margin leakage across underperforming tiers.

#### 1.5 Goal → User Story Mapping & Prioritization (`OFF-01`)

| ICP | Goal Category | User Story | Priority | KPI | Expected Outcome |
|---|---|---|---|---|---|
| VP Commercial Ops | Business / Operational | `US-01.1` | Must Have | Segment Contribution Margin % | Sales capacity shifted to high-margin pools |
| CFO | Financial | `US-01.2` | Should Have | Cost-to-Serve Ratio % | Elimination of unprofitable discounting |

#### 1.6 Text-Only Customer Journey Map (`OFF-01`)

| Journey Stage | Touchpoint | User Action | Pain Point Addressed | Data Captured (for Data Model) |
|---|---|---|---|---|
| 1. Discovery | `/offerings/profit-pool-discovery` | Explores Market Opportunity & Profit Pool Mapping | Blind top-line chasing | `offering_code`, `entry_route` |
| 2. Diagnostic | `/sales-calculators` / Diagnostics | Inputs segment margin & cost-to-serve | Manual spreadsheet errors | `calculator_runs`, `diagnostic_inputs` |
| 3. Review | Workspace / Report Export | Reviews profit concentration & whitespace | Disconnected finance vs sales view | `user_documents`, `profit_pool_summary` |
| 4. Consultation | `/book-consultation` | Books Profit Pool Discovery session | Slow strategic alignment | `consultations`, `leads`, `companies` |

---

### Offering 2 (`OFF-02`): Demand Engineering

#### 2.1 Ideal Customer Profile (ICP)
- **Industry:** SaaS (`icp_saas`), B2B Enterprise (`icp_b2b_enterprise`), Consulting & IT (`icp_consulting_it`), B2C/Startups (`icp_b2c_startups`)
- **Company Size:** 10–5,000+ employees
- **Job Role / Persona:** VP Marketing, Head of Growth, Demand Generation Lead
- **Decision Maker:** CRO, CMO, CEO
- **Key Pain Points:**
  - Broad top-of-funnel campaigns generate low-intent leads that waste SDR/AE capacity.
  - ICP targeting and buyer-intent scoring are inconsistent across channels.
- **Success Metrics *(Illustrative)*:**
  - Higher MQL-to-SQL conversion rate and qualified pipeline coverage.
  - Lower blended CAC through tighter ICP targeting.

#### 2.2 ICP Goals
- **Business Goals:** Build repeatable, ICP-aligned qualified pipeline beyond ad-hoc referrals.
- **Operational Goals:** Standardize account-based targeting and buyer-intent lead scoring.
- **Financial Goals:** Lower wasted acquisition spend and improve CAC efficiency.
- **Productivity Goals:** Automate prospect enrichment and intent prioritization before AE handoff.
- **Compliance Goals:** Respect opt-in, privacy, and outreach governance rules across channels.

#### 2.3 User Stories & 1.4 Acceptance Criteria

**US-02.1 (Must Have)**
- **User Story:** As a Head of Growth, I want to score inbound and outbound accounts against verified ICP criteria and intent signals so that SDRs only work high-fit pipeline.
- **Acceptance Criteria:**
  - **Inputs:** Account firmographics, ICP profile rules, and engagement/intent signals.
  - **Process:** Demand scoring logic evaluates ICP fit + intent tier and assigns qualification status.
  - **Expected Output:** Prioritized target account queue with fit score and recommended outreach play.
  - **Success Criteria:** Every scored account traces back to explicit ICP rules without missing attributes.
  - **KPI Impact:** Increases qualified pipeline conversion rate.

**US-02.2 (Should Have)**
- **User Story:** As a Demand Gen Lead, I want to measure pipeline contribution by acquisition channel against CAC so that I can reallocate budget to profitable channels.
- **Acceptance Criteria:**
  - **Inputs:** Channel spend, qualified opportunities created, and closed-won margin.
  - **Process:** System computes channel-level CAC and pipeline-to-spend multiple.
  - **Expected Output:** Channel efficiency comparison table.
  - **Success Criteria:** Accurate attribution totals matching campaign spend inputs.
  - **KPI Impact:** Reduces wasted top-of-funnel ad spend.

#### 1.5 Goal → User Story Mapping & Prioritization (`OFF-02`)

| ICP | Goal Category | User Story | Priority | KPI | Expected Outcome |
|---|---|---|---|---|---|
| Head of Growth | Operational / Productivity | `US-02.1` | Must Have | MQL-to-SQL Conversion % | Higher-intent qualified pipeline |
| Demand Gen Lead | Financial / Business | `US-02.2` | Should Have | Channel CAC & Pipeline ROI | Budget shifted to efficient channels |

#### 1.6 Text-Only Customer Journey Map (`OFF-02`)

| Journey Stage | Touchpoint | User Action | Pain Point Addressed | Data Captured (for Data Model) |
|---|---|---|---|---|
| 1. Discovery | `/offerings/demand-engineering` | Reviews ICP Engineering & ABM capabilities | Low-intent lead volume | `offering_code`, `icp_code` |
| 2. Modeling | `/sales-calculators` | Models funnel conversion & CAC targets | Unclear pipeline math | `calculator_runs` |
| 3. Activation | `/ai-native-sales/autonomous-pipeline-generation` | Reviews AI pipeline generation workflows | Manual prospecting bottleneck | `session_telemetry` |
| 4. Consultation | `/book-consultation` | Requests Demand Engineering blueprint | Slow GTM launch | `consultations`, `leads` |

---

### Offering 3 (`OFF-03`): Sales Acceleration

#### 3.1 Ideal Customer Profile (ICP)
- **Industry:** SaaS (`icp_saas`), B2B Enterprise (`icp_b2b_enterprise`), Consulting & IT (`icp_consulting_it`), Manufacturing (`icp_manufacturing`), BFSI (`icp_financial_services`)
- **Company Size:** 30–5,000+ employees
- **Job Role / Persona:** VP of Sales, Enterprise AE Lead, Deal Desk Lead
- **Decision Maker:** CRO, VP Sales
- **Key Pain Points:**
  - Deals stall in late stages due to unengaged buying committees and manual proposal bottlenecks.
  - Sales velocity varies wildly across reps with no standardized deal-execution diagnostics.
- **Success Metrics *(Illustrative)*:**
  - Shorter average sales cycle (days) and higher stage-to-close win rate (%).
  - Higher Sales Velocity across core territories.

#### 3.2 ICP Goals
- **Business Goals:** Increase win rates and compress enterprise deal cycles.
- **Operational Goals:** Standardize multi-stakeholder deal execution and stage exit criteria.
- **Financial Goals:** Accelerate time-to-revenue and reduce end-of-quarter discounting.
- **Productivity Goals:** Equip reps with deterministic Sales Velocity and deal-risk diagnostics.
- **Compliance Goals:** Enforce deal-desk approval and pricing guardrails before contract issue.

#### 3.3 User Stories & 1.4 Acceptance Criteria

**US-03.1 (Must Have)**
- **User Story:** As a VP of Sales, I want to calculate Sales Velocity across opportunities, win rate, deal size, and cycle length so that I can identify the fastest lever to grow quarterly bookings.
- **Acceptance Criteria:**
  - **Inputs:** Qualified opportunities count, average deal value, win rate (%), and sales cycle length (days).
  - **Process:** Sales Velocity Calculator computes daily/monthly revenue velocity and sensitivity scenarios.
  - **Expected Output:** Velocity breakdown and lever-by-lever impact comparison.
  - **Success Criteria:** Formula outputs match `(Opportunities × Deal Value × Win Rate) / Cycle Length` deterministically.
  - **KPI Impact:** Highlights highest-leverage deal acceleration actions.

**US-03.2 (Should Have)**
- **User Story:** As an Enterprise AE Lead, I want to map buying-committee stakeholders and deal blockers inside active opportunities so that late-stage deals do not stall silently.
- **Acceptance Criteria:**
  - **Inputs:** Opportunity stage, stakeholder roles, and engagement milestones.
  - **Process:** System flags missing executive/economic buyer coverage or stalled stage duration.
  - **Expected Output:** Deal risk checklist and next-best-action recommendations.
  - **Success Criteria:** All stalled deals exceeding stage SLA are flagged accurately.
  - **KPI Impact:** Reduces late-stage slippage and improves forecast reliability.

#### 1.5 Goal → User Story Mapping & Prioritization (`OFF-03`)

| ICP | Goal Category | User Story | Priority | KPI | Expected Outcome |
|---|---|---|---|---|---|
| VP of Sales | Business / Financial | `US-03.1` | Must Have | Sales Velocity (\$/day) | Faster bookings growth |
| Enterprise AE Lead | Operational / Productivity | `US-03.2` | Should Have | Late-Stage Slippage % | Fewer stalled enterprise deals |

#### 1.6 Text-Only Customer Journey Map (`OFF-03`)

| Journey Stage | Touchpoint | User Action | Pain Point Addressed | Data Captured (for Data Model) |
|---|---|---|---|---|
| 1. Discovery | `/offerings/sales-acceleration` | Explores deal execution & committee alignment | Long stalled sales cycles | `offering_code` |
| 2. Velocity Check | `/sales-calculators` (Sales Velocity) | Runs deal velocity sensitivity | Guessing which lever matters | `calculator_runs` |
| 3. AI Execution | `/ai-native-sales/deal-execution` | Evaluates AI-assisted deal coaching | Inconsistent rep execution | `user_documents` |
| 4. Consultation | `/book-consultation` | Schedules Sales Acceleration audit | Forecast misses | `consultations`, `leads` |

---

### Offering 4 (`OFF-04`): Revenue Operations

#### 4.1 Ideal Customer Profile (ICP)
- **Industry:** SaaS (`icp_saas`), B2B Enterprise (`icp_b2b_enterprise`), Consulting & IT (`icp_consulting_it`), Manufacturing (`icp_manufacturing`)
- **Company Size:** 30–5,000+ employees
- **Job Role / Persona:** VP of Revenue Operations, RevOps Architect
- **Decision Maker:** CRO, CFO, COO
- **Key Pain Points:**
  - Marketing, sales, and customer success operate on conflicting definitions and disconnected tools.
  - Manual spreadsheet reporting delays executive visibility into pipeline health and forecast accuracy.
- **Success Metrics *(Illustrative)*:**
  - Single source of truth across funnel stages, attribution, and forecast accuracy (%).
  - Reduction in manual RevOps reporting hours.

#### 4.2 ICP Goals
- **Business Goals:** Unify GTM teams around one revenue operating cadence and shared metrics.
- **Operational Goals:** Connect CRM, billing, and customer telemetry into clean end-to-end workflows.
- **Financial Goals:** Improve forecast accuracy and eliminate revenue leakage across handoffs.
- **Productivity Goals:** Replace manual data reconciliation with automated RevOps dashboards.
- **Compliance Goals:** Maintain audit-ready metric definitions and role-based data governance.

#### 4.3 User Stories & 1.4 Acceptance Criteria

**US-04.1 (Must Have)**
- **User Story:** As a VP of Revenue Operations, I want standardized funnel stage definitions and handoff SLAs across marketing, sales, and CS so that pipeline reporting is consistent across leadership.
- **Acceptance Criteria:**
  - **Inputs:** Stage taxonomy, handoff triggers, and SLA thresholds.
  - **Process:** Platform validates stage transitions and logs handoff timestamps.
  - **Expected Output:** Unified funnel conversion and SLA compliance report.
  - **Success Criteria:** Zero conflicting stage counts between marketing and sales views.
  - **KPI Impact:** Improves forecast accuracy and cross-team accountability.

#### 1.5 Goal → User Story Mapping & Prioritization (`OFF-04`)

| ICP | Goal Category | User Story | Priority | KPI | Expected Outcome |
|---|---|---|---|---|---|
| VP RevOps | Operational / Compliance | `US-04.1` | Must Have | Forecast Accuracy % & Handoff SLA | Single unified revenue system |

#### 1.6 Text-Only Customer Journey Map (`OFF-04`)

| Journey Stage | Touchpoint | User Action | Pain Point Addressed | Data Captured (for Data Model) |
|---|---|---|---|---|
| 1. Discovery | `/offerings/revenue-operations` | Reviews unified RevOps architecture | Siloed GTM tools | `offering_code` |
| 2. Workflow | `/ai-native-sales/revops` | Explores automated RevOps orchestration | Manual spreadsheet reporting | `session_telemetry` |
| 3. Consultation | `/book-consultation` | Books RevOps architecture assessment | Forecast inconsistency | `consultations`, `leads` |

---

### Offering 5 (`OFF-05`): Customer Growth

#### 5.1 Ideal Customer Profile (ICP)
- **Industry:** SaaS (`icp_saas`), B2B Enterprise (`icp_b2b_enterprise`), BFSI (`icp_financial_services`), Consulting & IT (`icp_consulting_it`), B2C/Startups (`icp_b2c_startups`)
- **Company Size:** 30–5,000+ employees
- **Job Role / Persona:** VP of Customer Success, Head of Account Management
- **Decision Maker:** CRO, CCO, CFO
- **Key Pain Points:**
  - Churn signals are discovered too late—during renewal negotiations when discounts are demanded.
  - Cross-sell and expansion potential inside installed accounts goes untapped.
- **Success Metrics *(Illustrative)*:**
  - Higher Net Revenue Retention (NRR %) and Gross Retention (%).
  - Earlier churn-risk intervention and higher expansion attach rate.

#### 5.2 ICP Goals
- **Business Goals:** Turn existing customer base into a predictable expansion and retention engine.
- **Operational Goals:** Detect adoption drop-offs and renewal risk 90+ days ahead of contract end.
- **Financial Goals:** Protect recurring gross margin and grow NRR without heavy new-logo CAC.
- **Productivity Goals:** Give CS teams deterministic LTV, churn-sensitivity, and expansion models.
- **Compliance Goals:** Document renewal terms, health scores, and customer commitments cleanly.

#### 5.3 User Stories & 1.4 Acceptance Criteria

**US-05.1 (Must Have)**
- **User Story:** As a VP of Customer Success, I want to model customer lifetime value (LTV) and churn sensitivity before renewal windows so that I can protect Net Revenue Retention.
- **Acceptance Criteria:**
  - **Inputs:** `arpaMonthly`, `grossMargin`, `monthlyChurn`, and `cac`.
  - **Process:** LTV & Churn Calculator computes LTV, LTV:CAC ratio, CAC payback months, and churn-reduction uplift.
  - **Expected Output:** Deterministic retention & expansion sensitivity summary.
  - **Success Criteria:** 100% accurate unit-economics math with explicit input validation.
  - **KPI Impact:** Protects NRR and quantifies value of churn reduction.

#### 1.5 Goal → User Story Mapping & Prioritization (`OFF-05`)

| ICP | Goal Category | User Story | Priority | KPI | Expected Outcome |
|---|---|---|---|---|---|
| VP Customer Success | Financial / Business | `US-05.1` | Must Have | Net Revenue Retention (NRR %) | Protected renewals & higher LTV |

#### 1.6 Text-Only Customer Journey Map (`OFF-05`)

| Journey Stage | Touchpoint | User Action | Pain Point Addressed | Data Captured (for Data Model) |
|---|---|---|---|---|
| 1. Discovery | `/offerings/customer-success` | Reviews retention & expansion framework | Reactive renewal firefighting | `offering_code` |
| 2. Modeling | `/sales-calculators` (LTV / Churn) | Models churn & LTV:CAC impact | Unquantified retention ROI | `calculator_runs` |
| 3. Intelligence | `/ai-native-sales/customer-growth` | Explores Customer Growth AI signals | Missed cross-sell cues | `user_documents` |
| 4. Consultation | `/book-consultation` | Books Customer Growth review | Flat NRR | `consultations`, `leads` |

---

### Offering 6 (`OFF-06`): GTM Transformation

#### 6.1 Ideal Customer Profile (ICP)
- **Industry:** B2B Enterprise (`icp_b2b_enterprise`), Manufacturing (`icp_manufacturing`), Consulting & IT (`icp_consulting_it`), B2C/Startups (`icp_b2c_startups`)
- **Company Size:** 50–5,000+ employees
- **Job Role / Persona:** COO, VP Commercial Strategy, GTM Transformation Director
- **Decision Maker:** CEO, CRO, COO
- **Key Pain Points:**
  - Disconnected GTM operating model across direct sales, channel/distributors, and regional teams.
  - Territory and quota capacity plans are misaligned with actual market profit pools.
- **Success Metrics *(Illustrative)*:**
  - Balanced quota attainment across territories and higher partner/channel productivity.
  - Faster execution of GTM operating model shifts.

#### 6.2 ICP Goals
- **Business Goals:** Redesign the GTM operating model around profitable segments and buyer journeys.
- **Operational Goals:** Align territory design, sales capacity, and channel strategy in one plan.
- **Financial Goals:** Improve commercial ROI per rep and per distributor/partner tier.
- **Productivity Goals:** Eliminate overlapping territory coverage and manual capacity spreadsheets.
- **Compliance Goals:** Standardize channel governance, partner terms, and commercial SLAs.

#### 6.3 User Stories & 1.4 Acceptance Criteria

**US-06.1 (Must Have)**
- **User Story:** As a COO, I want to align territory capacity and channel coverage with high-margin profit pools so that commercial headcount generates maximum return.
- **Acceptance Criteria:**
  - **Inputs:** Territory potential, rep quota capacity, and channel/direct mix.
  - **Process:** System models coverage capacity vs target revenue and highlights over/under-served regions.
  - **Expected Output:** Balanced territory & channel allocation blueprint.
  - **Success Criteria:** Total territory quotas reconcile 100% with company revenue targets.
  - **KPI Impact:** Improves rep productivity and territory attainment.

#### 1.5 Goal → User Story Mapping & Prioritization (`OFF-06`)

| ICP | Goal Category | User Story | Priority | KPI | Expected Outcome |
|---|---|---|---|---|---|
| COO / VP Strategy | Operational / Financial | `US-06.1` | Must Have | Quota Attainment & Rep ROI | Aligned GTM operating model |

#### 1.6 Text-Only Customer Journey Map (`OFF-06`)

| Journey Stage | Touchpoint | User Action | Pain Point Addressed | Data Captured (for Data Model) |
|---|---|---|---|---|
| 1. Discovery | `/offerings/gtm-transformation` | Explores GTM Operating Model & Territory Planning | Disconnected GTM org | `offering_code` |
| 2. Command Center | `/ai-native-sales/autonomous-gtm-command-center` | Reviews unified GTM command workflows | Fragmented regional execution | `session_telemetry` |
| 3. Consultation | `/book-consultation` | Requests GTM Transformation engagement | Misaligned territories | `consultations`, `leads` |

---

### Offering 7 (`OFF-07`): Growth Intelligence

#### 7.1 Ideal Customer Profile (ICP)
- **Industry:** All 6 ICPs (Primary for `icp_saas`, `icp_b2b_enterprise`, `icp_manufacturing`, `icp_financial_services`)
- **Company Size:** 30–10,000+ employees
- **Job Role / Persona:** CFO, Head of Commercial Analytics, VP Strategy
- **Decision Maker:** CFO, CEO, CRO
- **Key Pain Points:**
  - Executive leadership lacks deterministic driver-based models linking GTM actions to financial outcomes.
  - Unit-economics and scenario planning are fragmented across static spreadsheets.
- **Success Metrics *(Illustrative)*:**
  - Faster executive scenario planning and 100% transparent driver assumptions.
  - Higher confidence in capital allocation across growth initiatives.

#### 7.2 ICP Goals
- **Business Goals:** Equip leadership with evidence-based growth and capital-allocation intelligence.
- **Operational Goals:** Connect 9 Business Calculators and 25 Analytical Models into one workspace.
- **Financial Goals:** Model unit economics, pricing elasticity, and revenue drivers before committing budget.
- **Productivity Goals:** Save, compare, and export analytical runs directly in `/workspace`.
- **Compliance Goals:** Keep every model calculation transparent, reproducible, and assumption-labeled.

#### 7.3 User Stories & 1.4 Acceptance Criteria

**US-07.1 (Must Have)**
- **User Story:** As a CFO, I want to run driver-based unit-economics and revenue scenarios in a saved workspace so that leadership can compare growth investments objectively.
- **Acceptance Criteria:**
  - **Inputs:** Validated driver inputs across Growth Intelligence calculators/models.
  - **Process:** Platform executes deterministic model computation and persists run to `calculator_runs` / `/workspace`.
  - **Expected Output:** Structured scenario output with clear assumptions and exportable summary.
  - **Success Criteria:** Saved runs reload with 100% identical inputs and computed outputs.
  - **KPI Impact:** Accelerates executive planning and investment sign-off.

#### 1.5 Goal → User Story Mapping & Prioritization (`OFF-07`)

| ICP | Goal Category | User Story | Priority | KPI | Expected Outcome |
|---|---|---|---|---|---|
| CFO / Head of Analytics | Financial / Productivity | `US-07.1` | Must Have | Scenario Turnaround & Forecast Precision | Auditable driver-based growth plan |

#### 1.6 Text-Only Customer Journey Map (`OFF-07`)

| Journey Stage | Touchpoint | User Action | Pain Point Addressed | Data Captured (for Data Model) |
|---|---|---|---|---|
| 1. Discovery | `/offerings/growth-intelligence` | Reviews Revenue Driver & Unit Economics Modeling | Static spreadsheet planning | `offering_code` |
| 2. Computation | `/sales-calculators` & `/growth-science` | Runs 9 Tools / 25 Analytical Models | Slow manual scenario math | `calculator_runs` |
| 3. Persistence | `/workspace` | Saves scenarios & uploads supporting docs | Lost analysis versions | `user_documents`, `workspace_runs` |
| 4. Consultation | `/book-consultation` | Shares scenarios with ProfitMachines advisor | Unaligned budget decisions | `consultations`, `leads` |

---

### Offering 8 (`OFF-08`): AI Trust & Governance

#### 8.1 Ideal Customer Profile (ICP)
- **Industry:** BFSI (`icp_financial_services`), B2B Enterprise (`icp_b2b_enterprise`), SaaS (`icp_saas`), Consulting & IT (`icp_consulting_it`)
- **Company Size:** 100–10,000+ employees
- **Job Role / Persona:** Chief Risk Officer, CISO, AI Governance Lead
- **Decision Maker:** Chief Risk/Compliance Officer, CTO, General Counsel
- **Key Pain Points:**
  - Enterprise AI initiatives stall because risk and compliance teams cannot audit model inputs, outputs, or human approvals.
  - Lack of policy guardrails creates regulatory, privacy, and brand exposure.
- **Success Metrics *(Illustrative)*:**
  - 100% human-in-the-loop traceability and audit-log completeness.
  - Faster security & compliance sign-off for commercial AI deployment.

#### 8.2 ICP Goals
- **Business Goals:** Enable safe, enterprise-wide AI revenue transformation without compliance blockers.
- **Operational Goals:** Enforce human-in-the-loop checkpoints and role-based access controls.
- **Financial Goals:** Avoid regulatory fines and costly AI project stalls.
- **Productivity Goals:** Automate compliance audit telemetry across all AI workflows.
- **Compliance Goals:** Meet enterprise auditability, RBAC, and AI risk-policy standards.

#### 8.3 User Stories & 1.4 Acceptance Criteria

**US-08.1 (Must Have)**
- **User Story:** As a Chief Risk Officer, I want auditable policy controls and human-in-the-loop logs on every commercial AI workflow so that revenue teams deploy AI safely within regulatory bounds.
- **Acceptance Criteria:**
  - **Inputs:** AI action request, user role, and policy threshold rules.
  - **Process:** Governance layer checks RBAC permissions, enforces policy guardrails, and writes immutable entry to `audit_logs`.
  - **Expected Output:** Approved/blocked decision with full actor, timestamp, and policy trace.
  - **Success Criteria:** Zero unlogged AI policy overrides or unauthorized schema access.
  - **KPI Impact:** Achieves 100% audit pass rate and accelerates enterprise AI approval.

#### 1.5 Goal → User Story Mapping & Prioritization (`OFF-08`)

| ICP | Goal Category | User Story | Priority | KPI | Expected Outcome |
|---|---|---|---|---|---|
| Chief Risk Officer | Compliance / Operational | `US-08.1` | Must Have | Audit Pass Rate % & Log Coverage | Safe, compliant AI adoption |

#### 1.6 Text-Only Customer Journey Map (`OFF-08`)

| Journey Stage | Touchpoint | User Action | Pain Point Addressed | Data Captured (for Data Model) |
|---|---|---|---|---|
| 1. Discovery | `/offerings/ai-trust-governance` | Reviews AI Risk Policy, HITL & Audit Telemetry | Black-box AI compliance risk | `offering_code` |
| 2. Security Review | `/ai-native-sales/integrations` | Verifies RBAC, PKCE auth & audit logging | Security team blockers | `audit_logs`, `application_permissions` |
| 3. Consultation | `/book-consultation` | Requests AI Governance readiness review | Stalled AI rollout | `consultations`, `leads` |

---

## PART 4 — Complete Cross-Offering Traceability Matrix

| Offering | Primary ICP Schemas | Core Persona | Key Pain Points | Primary Goals | User Stories | Core Acceptance Criteria (Inputs → Output) | Illustrative KPIs | Business Outcome |
|---|---|---|---|---|---|---|---|---|
| `OFF-01` **Profit Pool Discovery** | `icp_manufacturing`, `icp_b2c_startups` | VP Commercial Ops / CFO | High cost-to-serve, blind top-line chasing | Focus coverage on high-margin profit pools | `US-01.1`, `US-01.2` | Segment revenue, COGS, cost-to-serve → Ranked profit pools & leakage alerts | Contribution Margin %, Cost-to-Serve % | Higher margin per commercial hour |
| `OFF-02` **Demand Engineering** | `icp_saas`, `icp_b2b_enterprise`, `icp_consulting_it`, `icp_b2c_startups` | Head of Growth / VP Marketing | Low-intent leads, rising paid CAC | Build repeatable ICP-fit qualified pipeline | `US-02.1`, `US-02.2` | Firmographics + intent signals → Scored target accounts & channel CAC ROI | MQL-to-SQL %, Channel CAC | Efficient, high-intent pipeline growth |
| `OFF-03` **Sales Acceleration** | `icp_saas`, `icp_b2b_enterprise`, `icp_consulting_it` | VP of Sales / Enterprise AE Lead | Stalled buying committees, slow cycles | Compress deal cycles & lift win rates | `US-03.1`, `US-03.2` | Opps, deal value, win rate, cycle days → Sales Velocity & deal-risk checklist | Sales Velocity (\$/day), Win Rate % | Faster, predictable quarterly bookings |
| `OFF-04` **Revenue Operations** | `icp_saas`, `icp_b2b_enterprise`, `icp_consulting_it` | VP Revenue Operations | Siloed GTM data & manual reporting | Unify funnel stages & forecast accuracy | `US-04.1` | Stage taxonomy + handoff SLAs → Unified funnel & SLA compliance view | Forecast Accuracy %, Handoff SLA % | Single operational revenue truth |
| `OFF-05` **Customer Growth** | `icp_saas` (Primary), `icp_b2b_enterprise`, `icp_financial_services` | VP Customer Success | Late churn detection, missed expansion | Protect NRR & expand installed accounts | `US-05.1` | ARPA, gross margin, churn, CAC → Deterministic LTV, payback & sensitivity | NRR %, CAC Payback Months | Protected recurring margin & expansion |
| `OFF-06` **GTM Transformation** | `icp_b2b_enterprise`, `icp_manufacturing` | COO / VP Strategy | Disconnected territories & channel mix | Align capacity & territories to profit pools | `US-06.1` | Territory potential + rep capacity → Balanced quota & channel blueprint | Quota Attainment %, Rep ROI | Scalable GTM operating model |
| `OFF-07` **Growth Intelligence** | `icp_saas`, `icp_b2b_enterprise`, `icp_manufacturing`, `icp_financial_services` | CFO / Head of Analytics | Fragmented spreadsheets, slow scenarios | Run auditable driver-based growth models | `US-07.1` | Validated driver inputs → Saved deterministic scenario in `/workspace` | Scenario Turnaround, Assumption Traceability | Confident capital & growth allocation |
| `OFF-08` **AI Trust & Governance** | `icp_b2b_enterprise`, `icp_financial_services` | Chief Risk Officer / CISO | Unexplainable AI blocked by compliance | Enforce HITL & audit-ready AI governance | `US-08.1` | AI action + role + policy rules → Approved/blocked log in `audit_logs` | Audit Pass Rate %, Log Coverage % | Safe enterprise AI deployment |

---

## PART 5 — Prioritization Summary (MoSCoW Across Platform)

### Must Have (P0 — Core ICP & Traceability Backbone)
- `US-01.1`: Profit Pool concentration & net contribution ranking (`OFF-01`).
- `US-02.1`: ICP-fit & intent-scored demand qualification (`OFF-02`).
- `US-03.1`: Deterministic Sales Velocity modeling (`OFF-03`).
- `US-04.1`: Standardized RevOps funnel & handoff SLAs (`OFF-04`).
- `US-05.1`: Customer LTV, CAC Payback & NRR churn sensitivity (`OFF-05`).
- `US-06.1`: Territory & channel capacity alignment (`OFF-06`).
- `US-07.1`: Saved driver-based Growth Intelligence scenarios in `/workspace` (`OFF-07`).
- `US-08.1`: Role-based AI policy guardrails & immutable `audit_logs` (`OFF-08`).

### Should Have (P1 — Differentiating Depth)
- `US-01.2`: Negative-margin cohort & cost-to-serve leakage alerts (`OFF-01`).
- `US-02.2`: Channel-level CAC vs pipeline ROI attribution (`OFF-02`).
- `US-03.2`: Buying-committee stakeholder & stalled-deal risk checklist (`OFF-03`).

### Could Have (P2 — Enhanced Collaboration)
- Cross-team shareable `/workspace` scenario snapshots between Finance, RevOps, and Sales leadership.
- Automated PDF executive briefing export combining Profit Pool, Sales Velocity, and LTV:CAC outputs.

### Future Enhancement (P3 — Autonomous Closed-Loop Platform)
- Live CRM/ERP bidirectional telemetry sync feeding real-time baseline vs target KPI variance inside each `icp_*` schema.

---

## PART 6 — Direct Inputs for Data Model Refinement

This specification maps 1-to-1 to the **6 separate PostgreSQL ICP schemas** (`Option 2` architecture) already drafted in `docs/database/icp-schemas/`:

1. [01_icp_saas.dbml](file:///d:/profit-vector--main/docs/database/icp-schemas/01_icp_saas.dbml) (`icp_saas`)
2. [02_icp_b2b_enterprise.dbml](file:///d:/profit-vector--main/docs/database/icp-schemas/02_icp_b2b_enterprise.dbml) (`icp_b2b_enterprise`)
3. [03_icp_manufacturing.dbml](file:///d:/profit-vector--main/docs/database/icp-schemas/03_icp_manufacturing.dbml) (`icp_manufacturing`)
4. [04_icp_financial_services.dbml](file:///d:/profit-vector--main/docs/database/icp-schemas/04_icp_financial_services.dbml) (`icp_financial_services`)
5. [05_icp_consulting_it.dbml](file:///d:/profit-vector--main/docs/database/icp-schemas/05_icp_consulting_it.dbml) (`icp_consulting_it`)
6. [06_icp_b2c_startups.dbml](file:///d:/profit-vector--main/docs/database/icp-schemas/06_icp_b2c_startups.dbml) (`icp_b2c_startups`)

Each schema stores its own independent `icp_profile` (with `executive_perspective`, `top_pain_summary`, `top_goal_summary`, `primary_kpi_summary`, `recommended_offerings`), `offering_mapping`, `pain_points`, `goals`, `user_stories`, `acceptance_criteria`, `kpis`, `business_outcomes`, and `v_icp_clarity_summary` view, while preserving existing `public.offering`, `public.calculator_runs`, `public.user_documents`, `public.consultations`, `public.leads`, and `public.audit_logs`.

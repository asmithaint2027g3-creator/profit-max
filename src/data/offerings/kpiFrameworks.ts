export interface KpiFrameworkItem {
  classification:
    | 'Commercial'
    | 'Financial & Retention'
    | 'Operational'
    | 'Productivity'
    | 'Strategic'
    | 'Customer'
    | 'Risk & Governance';
  name: string;
  definition: string;
  formula: string;
  context: string;
  unit: string;
  dataRequirements: string;
  decisionRelevance: string;
}

export const categoryKpiFrameworks: Record<string, KpiFrameworkItem[]> = {
  'profit-pool-discovery': [
    {
      classification: 'Strategic',
      name: 'Addressable Account Density',
      definition: 'Proportion of accounts within a target market segment that meet Ideal Customer Profile (ICP) fit criteria.',
      formula: '(ICP-Qualified Accounts in Segment ÷ Total Accounts in Segment) × 100  [where Total Accounts > 0]',
      context: 'Answers where high-fit buyers are concentrated so outbound and marketing budgets avoid low-fit territory dilution.',
      unit: 'Percentage (%)',
      dataRequirements: 'Firmographic, technographic, and ICP qualification attributes across target market accounts.',
      decisionRelevance: 'Informs territory design, segment prioritization, and outbound capacity allocation.'
    },
    {
      classification: 'Commercial',
      name: 'Segment Expected Value (SEV)',
      definition: 'Probability-weighted expected contract revenue per qualified account within a specific market segment.',
      formula: 'Target Segment ACV × Segment Historical Win Probability',
      context: 'Helps leadership compare segments with different deal sizes and win rates on an equivalent expected-value basis.',
      unit: 'Currency ($ per account)',
      dataRequirements: 'Segment target annual contract value (ACV) and historical closed-won conversion rates.',
      decisionRelevance: 'Guides capital allocation between enterprise, mid-market, and niche segments.'
    },
    {
      classification: 'Strategic',
      name: 'Accessibility Coefficient',
      definition: 'Share of ICP-qualified accounts in a segment that are reachable through active commercial channels and lack multi-year lock-in.',
      formula: 'Accessible ICP Accounts ÷ Total ICP-Qualified Accounts  [where Total ICP Accounts > 0]',
      context: 'Distinguishes theoretical market size from near-term reachable pipeline opportunity.',
      unit: 'Ratio (0.00 to 1.00)',
      dataRequirements: 'Account contract renewal windows, incumbent lock-in indicators, and verified contact coverage.',
      decisionRelevance: 'Prevents over-investing in locked-in segments during near-term quarterly planning.'
    },
    {
      classification: 'Commercial',
      name: 'Addressable Whitespace Value',
      definition: 'Estimated total contract value of identified accounts that match the target ICP and have an accessible opportunity.',
      formula: 'Σ (Qualified Whitespace Accounts × Target ACV)',
      context: 'Explains the commercially addressable opportunity within underserved or uncontested market cohorts.',
      unit: 'Currency ($)',
      dataRequirements: 'Qualified whitespace account list and calibrated segment ACV estimates.',
      decisionRelevance: 'Informs market-entry business cases, quota capacity, and expansion investments.'
    },
    {
      classification: 'Financial & Retention',
      name: 'Gross Contribution Margin',
      definition: 'Percentage of contract revenue remaining after deducting direct variable service costs and implementation expenses.',
      formula: '((Contract Revenue − Direct Variable Costs) ÷ Contract Revenue) × 100  [where Contract Revenue > 0]',
      context: 'Helps leadership evaluate the true economic profitability of customer segments and commercial opportunities.',
      unit: 'Percentage (%)',
      dataRequirements: 'Recognized contract revenue, direct delivery labor, cloud/compute cost, and onboarding expenses.',
      decisionRelevance: 'Guides pricing floors, discounting guardrails, and segment focus.'
    },
    {
      classification: 'Commercial',
      name: 'ICP Win-Rate Lift',
      definition: 'Relative improvement in opportunity win rate for ICP-aligned deals compared with the baseline aggregate pipeline.',
      formula: '((ICP Segment Win Rate − Baseline Win Rate) ÷ Baseline Win Rate) × 100  [where Baseline Win Rate > 0]',
      context: 'Measures whether stricter ICP targeting translates into higher commercial conversion efficiency.',
      unit: 'Percentage (%)',
      dataRequirements: 'Closed-won and closed-lost opportunity counts segmented by ICP tier over the same measurement period.',
      decisionRelevance: 'Validates ICP qualification rules and sales resource concentration.'
    },
    {
      classification: 'Operational',
      name: 'Sales Cycle Compression',
      definition: 'Absolute reduction in the average number of days required to move a qualified opportunity to a signed customer agreement.',
      formula: 'Baseline Average Days to Close − Current Average Days to Close',
      context: 'Measures improvements in deal velocity when targeting calibrated segments and buying committees.',
      unit: 'Days',
      dataRequirements: 'Opportunity creation date and closed-won signature date across comparable cohorts.',
      decisionRelevance: 'Informs quarterly pipeline timing assumptions and sales capacity planning.'
    },
    {
      classification: 'Financial & Retention',
      name: 'Cost-to-Serve Efficiency',
      definition: 'Post-sales support and service hours consumed per $100,000 of annual contract value.',
      formula: 'Annual Post-Sales Support Hours ÷ (Annual Contract Value ÷ 100,000)  [where ACV > 0]',
      context: 'Surfaces high-maintenance cohorts that erode net margin despite strong top-line bookings.',
      unit: 'Hours per $100k ACV',
      dataRequirements: 'Customer support/CS time logs and active annual contract value by account.',
      decisionRelevance: 'Guides service tier packaging, renewal pricing adjustments, and support automation.'
    },
    {
      classification: 'Commercial',
      name: 'Forecast Realization Ratio',
      definition: 'Degree of alignment between modeled segment demand and actual closed-won bookings in the measurement period.',
      formula: '(1 − (|Actual Bookings − Modeled Demand| ÷ Actual Bookings)) × 100  [where Actual Bookings > 0]',
      context: 'Evaluates how reliably market opportunity models translate into realized commercial bookings.',
      unit: 'Percentage (%)',
      dataRequirements: 'Period-start modeled demand projections and period-end closed-won bookings.',
      decisionRelevance: 'Calibrates executive confidence in market expansion forecasts.'
    },
    {
      classification: 'Strategic',
      name: 'Market Opportunity Attractiveness',
      definition: 'Composite weighted index scoring segment margin potential, growth rate, and competitive accessibility on a 0–100 scale.',
      formula: '(w₁ × Margin Score) + (w₂ × Growth Score) + (w₃ × Accessibility Score)  [where w₁ + w₂ + w₃ = 1]',
      context: 'Provides an objective ranking across competing market segments using explicit executive weights.',
      unit: 'Index Score (0–100)',
      dataRequirements: 'Normalized segment margin, market growth indicators, and accessibility scores.',
      decisionRelevance: 'Ranks target segments for annual strategic planning and market-entry sequencing.'
    }
  ],

  'demand-engineering': [
    {
      classification: 'Commercial',
      name: 'Qualified Demand Volume',
      definition: 'Total count of inbound and outbound prospects meeting objective sales-qualified criteria within a measurement period.',
      formula: 'Count(Qualified Leads / Accounts Meeting SQL Criteria in Period)',
      context: 'Separates genuine buying-intent demand from raw top-of-funnel form fills or low-intent clicks.',
      unit: 'Accounts / Leads',
      dataRequirements: 'CRM lead/account records with timestamped SQL qualification status.',
      decisionRelevance: 'Determines whether top-of-funnel demand is sufficient to cover quarterly pipeline targets.'
    },
    {
      classification: 'Strategic',
      name: 'ICP-Aligned Lead Percentage',
      definition: 'Share of total generated leads that match defined Ideal Customer Profile firmographic and operational criteria.',
      formula: '(ICP-Aligned Leads ÷ Total Generated Leads) × 100  [where Total Generated Leads > 0]',
      context: 'Answers whether demand campaigns are attracting the right buyers rather than diluting sales capacity.',
      unit: 'Percentage (%)',
      dataRequirements: 'Lead enrichment attributes and documented ICP scoring rules.',
      decisionRelevance: 'Guides channel budget reallocation away from off-profile lead sources.'
    },
    {
      classification: 'Operational',
      name: 'MQL-to-SQL Conversion Rate',
      definition: 'Percentage of marketing-qualified leads accepted by sales into active qualification within the cohort window.',
      formula: '(Sales-Qualified Leads from Cohort ÷ Marketing-Qualified Leads in Cohort) × 100  [where MQLs > 0]',
      context: 'Measures alignment between marketing qualification definitions and sales pipeline standards.',
      unit: 'Percentage (%)',
      dataRequirements: 'Cohort-tracked MQL and SQL stage transition timestamps in the CRM.',
      decisionRelevance: 'Informs lead scoring threshold tuning and marketing-sales SLA adjustments.'
    },
    {
      classification: 'Commercial',
      name: 'Lead-to-Opportunity Conversion',
      definition: 'Percentage of qualified leads that convert into validated sales pipeline opportunities.',
      formula: '(Created Sales Opportunities from Cohort ÷ Qualified Leads in Cohort) × 100  [where Qualified Leads > 0]',
      context: 'Links demand generation directly to revenue-bearing pipeline creation.',
      unit: 'Percentage (%)',
      dataRequirements: 'CRM opportunity records linked to originating lead/account cohorts.',
      decisionRelevance: 'Evaluates true commercial quality across demand channels and outbound sequences.'
    },
    {
      classification: 'Financial & Retention',
      name: 'Cost per Qualified Lead',
      definition: 'Total demand program spend divided by the number of sales-qualified leads generated in the same period.',
      formula: 'Total Demand Program Spend ÷ Sales-Qualified Leads Generated  [where SQLs > 0]',
      context: 'Evaluates acquisition cost efficiency at the qualified-demand level rather than vanity CPL.',
      unit: 'Currency ($ per SQL)',
      dataRequirements: 'Channel media, tooling, and campaign spend plus SQL counts for the matching period.',
      decisionRelevance: 'Guides channel mix optimization and budget caps per acquisition program.'
    },
    {
      classification: 'Financial & Retention',
      name: 'Customer Acquisition Cost (CAC)',
      definition: 'Fully loaded sales and marketing expense required to acquire one new paying customer over a defined cohort period.',
      formula: '(Total Sales Spend + Total Marketing Spend) ÷ New Customers Acquired  [where New Customers > 0]',
      context: 'Measures overall go-to-market acquisition efficiency against customer lifetime value.',
      unit: 'Currency ($ per customer)',
      dataRequirements: 'Sales and marketing payroll, program spend, tooling costs, and new logo count.',
      decisionRelevance: 'Informs hiring pace, channel investment limits, and pricing strategy.'
    },
    {
      classification: 'Commercial',
      name: 'Campaign Contribution to Pipeline',
      definition: 'Percentage of total qualified pipeline value sourced or influenced by structured demand campaigns.',
      formula: '(Campaign-Attributed Pipeline Value ÷ Total Qualified Pipeline Value) × 100  [where Total Pipeline > 0]',
      context: 'Demonstrates how much active sales pipeline originates from repeatable demand programs.',
      unit: 'Percentage (%)',
      dataRequirements: 'Multi-touch CRM campaign attribution records and opportunity amounts.',
      decisionRelevance: 'Guides executive budget allocation across inbound, ABM, and outbound motions.'
    },
    {
      classification: 'Customer',
      name: 'Account Engagement Rate',
      definition: 'Percentage of named target accounts demonstrating meaningful multi-touch engagement within the active period.',
      formula: '(Engaged Target Accounts ÷ Total Named Target Accounts) × 100  [where Target Accounts > 0]',
      context: 'Tracks whether account-based programs are penetrating priority enterprise buying committees.',
      unit: 'Percentage (%)',
      dataRequirements: 'Target account list, web/content telemetry, and outbound response logs.',
      decisionRelevance: 'Signals when to trigger sales outreach or adjust account messaging.'
    },
    {
      classification: 'Productivity',
      name: 'Demand Generation Efficiency',
      definition: 'Ratio of new qualified pipeline value generated per dollar of demand generation expenditure.',
      formula: 'New Qualified Pipeline Value ($) ÷ Demand Generation Spend ($)  [where Spend > 0]',
      context: 'Measures pipeline return on demand spend across channels and quarters.',
      unit: 'Ratio (x)',
      dataRequirements: 'Created qualified pipeline value and matched demand program expenditure.',
      decisionRelevance: 'Supports CFO/CMO investment reviews and marginal budget scaling.'
    },
    {
      classification: 'Operational',
      name: 'Pipeline Generation Velocity',
      definition: 'Average qualified pipeline value created per business day across the active demand engine.',
      formula: 'Total Qualified Pipeline Created in Period ÷ Number of Business Days in Period  [where Days > 0]',
      context: 'Provides a real-time pacing indicator for whether pipeline creation is on track for quarterly targets.',
      unit: 'Currency ($ per day)',
      dataRequirements: 'Daily CRM opportunity creation amounts and period calendar days.',
      decisionRelevance: 'Triggers early demand-acceleration interventions before quarter-end.'
    }
  ],

  'sales-acceleration': [
    {
      classification: 'Commercial',
      name: 'Opportunity Win Rate',
      definition: 'Percentage of closed qualified opportunities resulting in a signed customer contract.',
      formula: '(Closed-Won Opportunities ÷ (Closed-Won + Closed-Lost Opportunities)) × 100  [where Closed Total > 0]',
      context: 'Measures frontline sales execution effectiveness and qualification discipline.',
      unit: 'Percentage (%)',
      dataRequirements: 'CRM closed-won and closed-lost opportunity counts within a consistent cohort.',
      decisionRelevance: 'Guides sales coaching priorities, competitive playbooks, and pipeline coverage targets.'
    },
    {
      classification: 'Commercial',
      name: 'Average Contract Value (ACV)',
      definition: 'Mean annualized recurring contract value across closed-won customer agreements in a period.',
      formula: 'Total Annualized Contract Value of Closed-Won Deals ÷ Count of Closed-Won Deals  [where Deals > 0]',
      context: 'Tracks deal sizing trends, packaging effectiveness, and discounting discipline.',
      unit: 'Currency ($)',
      dataRequirements: 'Executed contract annualized values and closed-won deal count.',
      decisionRelevance: 'Informs segment focus, commercial packaging, and quota calibration.'
    },
    {
      classification: 'Operational',
      name: 'Sales Cycle Duration',
      definition: 'Mean elapsed calendar days from qualified opportunity creation to signed closed-won agreement.',
      formula: 'Σ (Close Date − Qualified Creation Date) ÷ Closed-Won Deal Count  [where Deal Count > 0]',
      context: 'Identifies friction in technical validation, buying committee alignment, or procurement.',
      unit: 'Days',
      dataRequirements: 'Timestamped opportunity qualification and close dates for closed-won deals.',
      decisionRelevance: 'Guides deal-desk streamlining and stage-exit enablement.'
    },
    {
      classification: 'Commercial',
      name: 'Pipeline Velocity',
      definition: 'Rate at which qualified pipeline converts into closed revenue per day.',
      formula: '(Qualified Opportunities × Win Rate × ACV) ÷ Sales Cycle Duration (Days)  [where Cycle > 0]',
      context: 'Combines volume, deal size, win rate, and speed into a single revenue-flow indicator.',
      unit: 'Currency ($ per day)',
      dataRequirements: 'Active qualified opportunity count, historical win rate, ACV, and cycle length.',
      decisionRelevance: 'Helps CROs identify which lever (volume, ACV, win rate, or speed) yields the highest lift.'
    },
    {
      classification: 'Operational',
      name: 'Deal Progression Rate',
      definition: 'Percentage of opportunities in a given stage that advance to the subsequent pipeline stage without stalling.',
      formula: '(Opportunities Advancing to Next Stage ÷ Total Opportunities Entering Stage) × 100  [where Entering > 0]',
      context: 'Pinpoints the exact funnel stage where deals stall or drop out.',
      unit: 'Percentage (%)',
      dataRequirements: 'CRM stage-history transitions across defined pipeline stages.',
      decisionRelevance: 'Focuses enablement and deal coaching on the highest-friction stage.'
    },
    {
      classification: 'Strategic',
      name: 'Buying Committee Coverage',
      definition: 'Average number of distinct verified buyer roles actively engaged per open enterprise opportunity.',
      formula: 'Total Engaged Decision Roles Across Open Deals ÷ Open Enterprise Opportunity Count  [where Open Deals > 0]',
      context: 'Single-threaded deals carry high slippage risk; multi-threading measures stakeholder resilience.',
      unit: 'Stakeholders per deal',
      dataRequirements: 'CRM contact roles and meeting/email engagement logs per opportunity.',
      decisionRelevance: 'Triggers executive sponsor outreach on under-threaded strategic deals.'
    },
    {
      classification: 'Operational',
      name: 'Opportunity Qualification Accuracy',
      definition: 'Share of forecasted qualified opportunities that satisfy all mandatory stage-exit and MEDDPICC/qualification criteria.',
      formula: '(Opportunities Meeting Full Qualification Criteria ÷ Total Qualified Opportunities) × 100  [where Total > 0]',
      context: 'Prevents inflated pipelines filled with unvalidated or low-intent deals.',
      unit: 'Percentage (%)',
      dataRequirements: 'CRM qualification field completeness and stage-gate audit checks.',
      decisionRelevance: 'Improves forecast reliability and rep time allocation.'
    },
    {
      classification: 'Productivity',
      name: 'Sales Productivity',
      definition: 'Proportion of rep working time spent on direct customer-facing selling activities versus administrative tasks.',
      formula: '(Direct Selling Hours ÷ Total Working Hours) × 100  [where Total Hours > 0]',
      context: 'Measures how effectively workflow automation removes manual CRM and proposal drag.',
      unit: 'Percentage (%)',
      dataRequirements: 'Calendar/activity telemetry and rep time-allocation sampling.',
      decisionRelevance: 'Justifies sales workflow automation and administrative support investments.'
    },
    {
      classification: 'Commercial',
      name: 'Forecast Accuracy',
      definition: 'Closeness of committed period-start sales forecast to actual closed-won revenue at period end.',
      formula: '(1 − (|Actual Closed Revenue − Committed Forecast| ÷ Actual Closed Revenue)) × 100  [where Actual > 0]',
      context: 'Evaluates whether leadership can rely on sales commitments for hiring and cash planning.',
      unit: 'Percentage (%)',
      dataRequirements: 'Locked period-start commit snapshot and period-end closed-won revenue.',
      decisionRelevance: 'Guides board reporting confidence and resource commitments.'
    },
    {
      classification: 'Productivity',
      name: 'Revenue per Sales Representative',
      definition: 'Total closed-won ARR generated divided by the average number of fully ramped quota-carrying reps.',
      formula: 'Closed-Won ARR in Period ÷ Average Ramped Account Executives  [where Ramped AEs > 0]',
      context: 'Measures commercial yield per ramped headcount across territories and segments.',
      unit: 'Currency ($ per rep)',
      dataRequirements: 'Closed-won ARR and ramped AE FTE count for the matching period.',
      decisionRelevance: 'Informs sales headcount scaling versus enablement investments.'
    }
  ],

  'revenue-operations': [
    {
      classification: 'Commercial',
      name: 'Revenue Forecast Accuracy',
      definition: 'Percentage accuracy between RevOps-governed quarterly revenue projections and recognized closed bookings.',
      formula: '(1 − (|Actual Bookings − Governed Forecast| ÷ Actual Bookings)) × 100  [where Actual > 0]',
      context: 'Measures the reliability of unified data and stage-weighted forecasting models.',
      unit: 'Percentage (%)',
      dataRequirements: 'Locked forecast snapshots and final closed-won bookings ledger.',
      decisionRelevance: 'Supports CFO cash-flow planning and board guidance.'
    },
    {
      classification: 'Commercial',
      name: 'Pipeline Coverage Ratio',
      definition: 'Ratio of open qualified pipeline closing in-period to the remaining revenue quota target.',
      formula: 'Open Qualified Pipeline ($) ÷ Remaining Period Quota Target ($)  [where Quota > 0]',
      context: 'Answers whether current pipeline volume is sufficient given historical win rates.',
      unit: 'Ratio (x)',
      dataRequirements: 'Open opportunity values with in-period close dates and remaining quota.',
      decisionRelevance: 'Triggers immediate demand-generation sprints when coverage falls below threshold.'
    },
    {
      classification: 'Operational',
      name: 'CRM Data Completeness',
      definition: 'Percentage of active account and opportunity records containing all required commercial, stage, and contact fields.',
      formula: '(Complete Records Passing Schema Rules ÷ Total Active CRM Records) × 100  [where Total Records > 0]',
      context: 'Incomplete CRM records break routing, attribution, and predictive scoring.',
      unit: 'Percentage (%)',
      dataRequirements: 'CRM schema validation audits across mandatory account, contact, and opportunity fields.',
      decisionRelevance: 'Prioritizes data enrichment and CRM validation rules.'
    },
    {
      classification: 'Operational',
      name: 'CRM Data Accuracy',
      definition: 'Share of audited CRM records that match verified external firmographic, contact, and billing truth.',
      formula: '(Verified Accurate Records ÷ Total Audited CRM Records) × 100  [where Audited > 0]',
      context: 'Separates field presence from actual data correctness to prevent stale-data errors.',
      unit: 'Percentage (%)',
      dataRequirements: 'Automated enrichment verification logs and billing-to-CRM reconciliation checks.',
      decisionRelevance: 'Guides data hygiene cadences and duplicate-suppression controls.'
    },
    {
      classification: 'Operational',
      name: 'Lead Response Time',
      definition: 'Median elapsed minutes between qualified inbound lead capture and first recorded sales outreach.',
      formula: 'Median(First Sales Touch Timestamp − Lead Capture Timestamp)',
      context: 'Faster response directly preserves buyer intent during active evaluation windows.',
      unit: 'Minutes / Hours',
      dataRequirements: 'Form/intent capture timestamps and first outbound call/email activity timestamps.',
      decisionRelevance: 'Informs automated lead routing and SLA alerting.'
    },
    {
      classification: 'Operational',
      name: 'Lead Routing Efficiency',
      definition: 'Percentage of incoming qualified leads routed to the correct account owner within target SLA without manual reassignment.',
      formula: '(Leads Routed Correctly Within SLA ÷ Total Incoming Qualified Leads) × 100  [where Total > 0]',
      context: 'Measures territory-matching precision and handoff reliability.',
      unit: 'Percentage (%)',
      dataRequirements: 'Routing engine logs, SLA timestamps, and manual reassignment history.',
      decisionRelevance: 'Eliminates lead leakage and territory ownership disputes.'
    },
    {
      classification: 'Operational',
      name: 'Revenue Cycle Time',
      definition: 'Total elapsed days from initial qualified buyer engagement through contract execution and billing activation.',
      formula: 'Average(Billing Activation Date − Initial Qualified Engagement Date)',
      context: 'Captures end-to-end operational friction across demand, sales, legal, and finance.',
      unit: 'Days',
      dataRequirements: 'Marketing/sales engagement timestamps, signature date, and billing start date.',
      decisionRelevance: 'Identifies quote-to-cash bottlenecks delaying revenue recognition.'
    },
    {
      classification: 'Strategic',
      name: 'Sales and Marketing Alignment',
      definition: 'Percentage of marketing-sourced SQLs accepted and worked within SLA by sales without rejection.',
      formula: '(SQLs Accepted & Worked Within SLA ÷ Total Marketing-Sourced SQLs) × 100  [where Total SQLs > 0]',
      context: 'Quantifies operational trust and shared funnel definitions between marketing and sales.',
      unit: 'Percentage (%)',
      dataRequirements: 'CRM lead acceptance status and SLA compliance logs.',
      decisionRelevance: 'Guides joint funnel governance and qualification rule refinements.'
    },
    {
      classification: 'Productivity',
      name: 'Process Automation Coverage',
      definition: 'Percentage of recurring RevOps workflows (enrichment, routing, approvals, billing sync) executed automatically.',
      formula: '(Automated RevOps Workflows ÷ Total Core RevOps Workflows) × 100  [where Total > 0]',
      context: 'Measures reduction in brittle manual spreadsheet handoffs and operational overhead.',
      unit: 'Percentage (%)',
      dataRequirements: 'RevOps workflow inventory and automation execution telemetry.',
      decisionRelevance: 'Prioritizes high-ROI systems integration and workflow engineering.'
    },
    {
      classification: 'Financial & Retention',
      name: 'Revenue Operations Efficiency',
      definition: 'Total recognized revenue supported per dollar of RevOps systems, tooling, and operations overhead.',
      formula: 'Total Annual Recognized Revenue ÷ Total RevOps Systems & Operations Cost  [where Cost > 0]',
      context: 'Tracks whether GTM infrastructure scales efficiently as revenue grows.',
      unit: 'Ratio ($ revenue per $1 RevOps cost)',
      dataRequirements: 'Annual recognized revenue and full RevOps software/operations budget.',
      decisionRelevance: 'Supports tech-stack consolidation and license rationalization.'
    }
  ],

  'customer-success': [
    {
      classification: 'Financial & Retention',
      name: 'Customer Retention Rate',
      definition: 'Percentage of existing customers at period start that remain active paying customers at period end.',
      formula: '((Customers at End − New Customers Acquired) ÷ Customers at Start) × 100  [where Start > 0]',
      context: 'Measures logo durability across cohorts independent of new-logo acquisition.',
      unit: 'Percentage (%)',
      dataRequirements: 'Active customer counts at period start, period end, and new-logo additions.',
      decisionRelevance: 'Evaluates onboarding quality, product fit, and renewal execution.'
    },
    {
      classification: 'Financial & Retention',
      name: 'Customer Churn Rate',
      definition: 'Percentage of active customers at the start of a period that cancel or fail to renew by period end.',
      formula: '(Churned Customers in Period ÷ Active Customers at Period Start) × 100  [where Start > 0]',
      context: 'Tracks customer attrition and highlights segments requiring early-warning intervention.',
      unit: 'Percentage (%)',
      dataRequirements: 'Churned logo records and starting customer cohort count.',
      decisionRelevance: 'Prioritizes churn-prevention playbooks and onboarding fixes.'
    },
    {
      classification: 'Financial & Retention',
      name: 'Net Revenue Retention (NRR)',
      definition: 'Percentage of recurring revenue retained from an existing cohort over a period, including expansion, contraction, and churn.',
      formula: '((Starting ARR + Expansion ARR − Contraction ARR − Churned ARR) ÷ Starting ARR) × 100  [where Starting ARR > 0]',
      context: 'Primary indicator of compounding recurring growth from the existing customer base.',
      unit: 'Percentage (%)',
      dataRequirements: 'Cohort starting ARR plus expansion, downgrade, and churn ARR movements.',
      decisionRelevance: 'Informs valuation, customer growth investment, and CS/AM resourcing.'
    },
    {
      classification: 'Financial & Retention',
      name: 'Gross Revenue Retention (GRR)',
      definition: 'Percentage of recurring revenue retained from an existing cohort excluding any upsell or expansion revenue.',
      formula: '((Starting ARR − Contraction ARR − Churned ARR) ÷ Starting ARR) × 100  [where Starting ARR > 0]',
      context: 'Isolates true downside retention health without masking churn behind expansion.',
      unit: 'Percentage (%)',
      dataRequirements: 'Cohort starting ARR, contraction ARR, and churned ARR.',
      decisionRelevance: 'Reveals foundational product adoption or value-delivery gaps.'
    },
    {
      classification: 'Financial & Retention',
      name: 'Customer Lifetime Value (LTV)',
      definition: 'Estimated total gross margin contribution generated by an average customer over its expected relationship lifespan.',
      formula: '(Average Annual Revenue per Customer × Gross Margin %) ÷ Annual Revenue Churn Rate  [where Churn Rate > 0]',
      context: 'Establishes the upper economic boundary for sustainable acquisition and onboarding spend.',
      unit: 'Currency ($)',
      dataRequirements: 'ARPA, gross margin percentage, and cohort revenue churn rate.',
      decisionRelevance: 'Guides customer segmentation, retention investments, and CAC ceilings.'
    },
    {
      classification: 'Commercial',
      name: 'Renewal Rate',
      definition: 'Percentage of contracts up for renewal in a given period that successfully execute a renewal agreement.',
      formula: '(Renewed ARR (or Contracts) in Period ÷ Total Up-for-Renewal ARR (or Contracts)) × 100  [where Up-for-Renewal > 0]',
      context: 'Focuses specifically on renewal execution rather than total non-renewing base.',
      unit: 'Percentage (%)',
      dataRequirements: 'Contract expiration schedule and executed renewal outcomes.',
      decisionRelevance: 'Tracks 90-day renewal cadence effectiveness.'
    },
    {
      classification: 'Commercial',
      name: 'Expansion Revenue Contribution',
      definition: 'Percentage of total net-new ARR generated from existing customer upsells and cross-sells.',
      formula: '(Expansion ARR in Period ÷ (New Logo ARR + Expansion ARR)) × 100  [where Total New ARR > 0]',
      context: 'Shows how much growth is driven efficiently by existing customer relationships.',
      unit: 'Percentage (%)',
      dataRequirements: 'New-logo bookings and existing-customer expansion bookings.',
      decisionRelevance: 'Balances acquisition versus account-expansion quota allocation.'
    },
    {
      classification: 'Commercial',
      name: 'Cross-Sell Conversion',
      definition: 'Percentage of eligible single-product accounts that adopt an adjacent product or module within the measurement window.',
      formula: '(Accounts Purchasing Additional Module ÷ Eligible Single-Product Accounts) × 100  [where Eligible > 0]',
      context: 'Measures effectiveness of multi-product expansion playbooks.',
      unit: 'Percentage (%)',
      dataRequirements: 'Product entitlement matrix by account and add-on order records.',
      decisionRelevance: 'Guides account management targeting and bundle packaging.'
    },
    {
      classification: 'Commercial',
      name: 'Upsell Conversion',
      definition: 'Percentage of accounts hitting usage or tier thresholds that upgrade to a higher capacity or enterprise tier.',
      formula: '(Accounts Upgrading Tier ÷ Accounts Triggering Upgrade Thresholds) × 100  [where Triggered > 0]',
      context: 'Connects product utilization telemetry directly to commercial tier expansion.',
      unit: 'Percentage (%)',
      dataRequirements: 'License/usage utilization telemetry and tier-upgrade contract amendments.',
      decisionRelevance: 'Refines usage-based expansion triggers and pricing tiers.'
    },
    {
      classification: 'Customer',
      name: 'Customer Health Distribution',
      definition: 'Percentage breakdown of active accounts across Healthy, Watchlist, and At-Risk health tiers.',
      formula: '(Accounts in Health Tier ÷ Total Active Accounts) × 100  [where Total Active > 0]',
      context: 'Provides early visibility into portfolio-wide renewal risk before churn materializes.',
      unit: 'Percentage (%) by tier',
      dataRequirements: 'Composite usage, support, and engagement health scores per account.',
      decisionRelevance: 'Allocates customer success capacity toward high-value Watchlist and At-Risk accounts.'
    }
  ],

  'gtm-transformation': [
    {
      classification: 'Strategic',
      name: 'ICP Alignment Score',
      definition: 'Percentage of active GTM campaigns, territories, and pipeline opportunities aligned with the defined priority ICP.',
      formula: '(ICP-Aligned Active Initiatives & Pipeline ÷ Total Active GTM Initiatives & Pipeline) × 100  [where Total > 0]',
      context: 'Measures whether strategic ICP decisions are actually reflected in daily field execution.',
      unit: 'Percentage (%)',
      dataRequirements: 'Territory assignments, active campaign targets, and open pipeline ICP tags.',
      decisionRelevance: 'Corrects drift when field teams revert to legacy off-strategy segments.'
    },
    {
      classification: 'Operational',
      name: 'GTM Execution Progress',
      definition: 'Percentage of planned cross-functional GTM transformation milestones completed on schedule.',
      formula: '(Completed GTM Milestones On Time ÷ Total Planned GTM Milestones) × 100  [where Planned > 0]',
      context: 'Tracks transformation velocity across product, marketing, sales, and customer enablement.',
      unit: 'Percentage (%)',
      dataRequirements: 'GTM transformation roadmap tracker with milestone due dates and completion status.',
      decisionRelevance: 'Identifies cross-functional bottlenecks requiring executive unblock.'
    },
    {
      classification: 'Strategic',
      name: 'Market Entry Readiness',
      definition: 'Percentage of mandatory launch gates (positioning, pricing, legal, enablement, channel) certified ready prior to entry.',
      formula: '(Certified Ready Launch Gates ÷ Total Required Market-Entry Gates) × 100  [where Required > 0]',
      context: 'Prevents premature market launches with incomplete messaging or pricing governance.',
      unit: 'Percentage (%)',
      dataRequirements: 'Pre-launch readiness checklist across commercial, product, and compliance functions.',
      decisionRelevance: 'Governs go/no-go launch approval decisions.'
    },
    {
      classification: 'Commercial',
      name: 'Market Penetration Rate',
      definition: 'Percentage of total targetable ICP accounts in a defined market that have become active customers.',
      formula: '(Active Customers in Target Market ÷ Total Addressable ICP Accounts in Market) × 100  [where Addressable > 0]',
      context: 'Measures market share capture and remaining headroom in priority segments.',
      unit: 'Percentage (%)',
      dataRequirements: 'Active customer count in segment and audited addressable ICP account universe.',
      decisionRelevance: 'Signals when to double down on share capture versus expand into adjacent markets.'
    },
    {
      classification: 'Commercial',
      name: 'Channel Contribution',
      definition: 'Percentage of total qualified pipeline or closed bookings generated through indirect partner and co-sell channels.',
      formula: '(Channel-Sourced & Co-Sell Bookings ÷ Total Bookings) × 100  [where Total Bookings > 0]',
      context: 'Evaluates whether partner ecosystems are scaling reach beyond direct sales headcount.',
      unit: 'Percentage (%)',
      dataRequirements: 'CRM partner attribution tags and closed-won booking amounts.',
      decisionRelevance: 'Informs partner program incentives and co-sell enablement budgets.'
    },
    {
      classification: 'Commercial',
      name: 'Partner-Sourced Revenue',
      definition: 'Total recognized or annualized contract revenue originated independently by certified ecosystem partners.',
      formula: 'Σ (Closed-Won ARR Where Partner Is Primary Originating Source)',
      context: 'Separates net-new partner-originated demand from partner-assisted direct deals.',
      unit: 'Currency ($)',
      dataRequirements: 'Partner deal registration records linked to closed-won contracts.',
      decisionRelevance: 'Guides partner tiering, MDF allocation, and channel headcount.'
    },
    {
      classification: 'Strategic',
      name: 'Product-Market Alignment',
      definition: 'Share of new product or offer releases achieving target adoption and win-rate thresholds within 2 quarters.',
      formula: '(Offers Meeting Post-Launch Adoption & Win Targets ÷ Total Launched Offers) × 100  [where Launched > 0]',
      context: 'Measures whether packaging and value positioning resonate with target buyers.',
      unit: 'Percentage (%)',
      dataRequirements: 'Post-launch product adoption telemetry and offer-level win-rate tracking.',
      decisionRelevance: 'Guides offer repositioning, packaging revisions, or sunsetting.'
    },
    {
      classification: 'Financial & Retention',
      name: 'GTM Investment Efficiency',
      definition: 'Ratio of net-new ARR generated to total go-to-market transformation and commercial operating spend.',
      formula: 'Net-New ARR Added in Period ÷ Total Sales, Marketing & GTM Transformation Spend  [where Spend > 0]',
      context: 'Measures capital efficiency of the redesigned GTM operating model.',
      unit: 'Ratio (x)',
      dataRequirements: 'Net-new ARR (new + expansion − churn) and total commercial operating expenditure.',
      decisionRelevance: 'Validates whether GTM transformation improves unit capital efficiency.'
    },
    {
      classification: 'Operational',
      name: 'Launch Performance',
      definition: 'Ratio of actual qualified pipeline generated in the first 90 days post-launch to the pre-launch pipeline target.',
      formula: '(Actual 90-Day Post-Launch Pipeline ÷ Target 90-Day Pipeline) × 100  [where Target > 0]',
      context: 'Evaluates commercial launch execution speed and early market traction.',
      unit: 'Percentage (%) of target',
      dataRequirements: 'Pre-launch pipeline plan and 90-day post-launch CRM opportunity creation.',
      decisionRelevance: 'Triggers rapid messaging or enablement adjustments post-launch.'
    },
    {
      classification: 'Commercial',
      name: 'Revenue Contribution by Channel',
      definition: 'Share of total revenue attributable to each distinct GTM route (Direct, Inbound, Outbound, Partner, Self-Serve).',
      formula: '(Channel Closed-Won Revenue ÷ Total Closed-Won Revenue) × 100  [where Total Revenue > 0]',
      context: 'Reveals channel concentration risk and comparative scaling velocity.',
      unit: 'Percentage (%) by channel',
      dataRequirements: 'Channel-tagged closed-won revenue across all commercial motions.',
      decisionRelevance: 'Balances multi-channel investment and territory coverage models.'
    }
  ],

  'growth-intelligence': [
    {
      classification: 'Financial & Retention',
      name: 'Revenue Growth Rate',
      definition: 'Percentage change in recognized recurring revenue from one comparable measurement period to the next.',
      formula: '((Current Period Revenue − Prior Period Revenue) ÷ Prior Period Revenue) × 100  [where Prior > 0]',
      context: 'Establishes the top-line baseline before decomposing underlying revenue drivers.',
      unit: 'Percentage (%)',
      dataRequirements: 'Audited recurring revenue ledger across consecutive periods.',
      decisionRelevance: 'Anchors board-level growth reviews and annual operating plans.'
    },
    {
      classification: 'Strategic',
      name: 'Revenue Driver Contribution',
      definition: 'Proportion of total period-over-period revenue change explained by each driver (New Logos, Price, Expansion, Churn).',
      formula: '(Driver Dollar Variance ÷ Total Net Revenue Change) × 100  [where Net Change ≠ 0]',
      context: 'Moves leadership beyond aggregate growth to see which exact commercial lever is driving or dragging results.',
      unit: 'Percentage (%) share of variance',
      dataRequirements: 'ARR bridge waterfall components (new, expansion, price, contraction, churn).',
      decisionRelevance: 'Focuses executive attention on the highest-leverage growth driver.'
    },
    {
      classification: 'Financial & Retention',
      name: 'LTV-to-CAC Ratio',
      definition: 'Ratio of expected customer lifetime gross margin contribution to fully loaded customer acquisition cost.',
      formula: 'Customer Lifetime Value (LTV) ÷ Customer Acquisition Cost (CAC)  [where CAC > 0]',
      context: 'Measures long-term economic viability of customer acquisition across segments.',
      unit: 'Ratio (:1)',
      dataRequirements: 'Segment-level LTV and fully loaded CAC calculations.',
      decisionRelevance: 'Determines where to accelerate acquisition spend versus fix retention or pricing.'
    },
    {
      classification: 'Financial & Retention',
      name: 'Customer Payback Period',
      definition: 'Number of months required for a customer’s gross margin contribution to recover its acquisition cost.',
      formula: 'Customer Acquisition Cost (CAC) ÷ (Monthly ARPA × Gross Margin %)  [where Monthly Gross Margin > 0]',
      context: 'Measures capital recovery speed and working-capital strain during growth.',
      unit: 'Months',
      dataRequirements: 'Segment CAC, monthly average revenue per account, and gross margin percentage.',
      decisionRelevance: 'Guides cash-efficient growth pacing and contract billing terms.'
    },
    {
      classification: 'Financial & Retention',
      name: 'Contribution Margin',
      definition: 'Revenue remaining after subtracting all variable acquisition, delivery, and customer-support costs.',
      formula: '((Revenue − Variable Delivery & Acquisition Costs) ÷ Revenue) × 100  [where Revenue > 0]',
      context: 'Evaluates true scalable profitability at the unit and segment level.',
      unit: 'Percentage (%)',
      dataRequirements: 'Segment revenue and direct variable cost-to-acquire / cost-to-serve ledger.',
      decisionRelevance: 'Identifies profitable vs. value-destroying customer cohorts.'
    },
    {
      classification: 'Financial & Retention',
      name: 'Unit Economics (Net Margin per Account)',
      definition: 'Net economic contribution generated per customer account after variable delivery and support costs.',
      formula: 'Annual Account Revenue − Annual Variable Delivery & Support Cost',
      context: 'Evaluates whether scaling an account segment compounds profit or compounds losses.',
      unit: 'Currency ($ per account)',
      dataRequirements: 'Account-level billing and allocated variable service cost data.',
      decisionRelevance: 'Informs minimum deal-size floors and packaging tiers.'
    },
    {
      classification: 'Commercial',
      name: 'Pricing Realization',
      definition: 'Percentage of standard list price actually captured in executed contracts after discounts and concessions.',
      formula: '(Actual Executed Contract Price ÷ Standard List Price) × 100  [where List Price > 0]',
      context: 'Quantifies margin leakage caused by uncalibrated discounting in late-stage negotiations.',
      unit: 'Percentage (%)',
      dataRequirements: 'CPQ list prices and executed order-form net prices.',
      decisionRelevance: 'Guides discount approval thresholds and pricing governance.'
    },
    {
      classification: 'Commercial',
      name: 'Revenue per Customer',
      definition: 'Total recurring revenue divided by total active paying customers during the measurement period.',
      formula: 'Total Recurring Revenue ÷ Total Active Paying Customers  [where Customers > 0]',
      context: 'Tracks account value progression from packaging, cross-sell, and tier upgrades.',
      unit: 'Currency ($ per customer)',
      dataRequirements: 'Active recurring revenue and active customer count.',
      decisionRelevance: 'Monitors up-market shift and expansion effectiveness.'
    },
    {
      classification: 'Strategic',
      name: 'Growth Opportunity Value',
      definition: 'Risk-adjusted expected incremental revenue from prioritized growth initiatives.',
      formula: 'Σ (Initiative Estimated Revenue Upside × Execution Probability)',
      context: 'Compares competing strategic bets on a consistent risk-adjusted basis.',
      unit: 'Currency ($)',
      dataRequirements: 'Initiative business-case upside estimates and probability weights.',
      decisionRelevance: 'Ranks strategic investments during annual and quarterly capital allocation.'
    },
    {
      classification: 'Operational',
      name: 'Revenue Scenario Variance',
      definition: 'Absolute percentage deviation between modeled financial scenario projections and actual realized revenue.',
      formula: '(|Actual Revenue − Scenario Projected Revenue| ÷ Scenario Projected Revenue) × 100  [where Projected > 0]',
      context: 'Tests the calibration accuracy of executive financial and capacity models.',
      unit: 'Percentage (%)',
      dataRequirements: 'Baseline scenario model outputs and actual realized revenue.',
      decisionRelevance: 'Improves sensitivity assumptions for board scenario planning.'
    }
  ],

  'ai-trust-governance': [
    {
      classification: 'Operational',
      name: 'AI Workflow Success Rate',
      definition: 'Percentage of automated AI workflow executions that complete cleanly without system errors or fallback failures.',
      formula: '(Successful AI Workflow Executions ÷ Total AI Workflow Executions) × 100  [where Total > 0]',
      context: 'Measures operational reliability of governed AI workflows in production.',
      unit: 'Percentage (%)',
      dataRequirements: 'Workflow execution logs and completion status telemetry.',
      decisionRelevance: 'Identifies brittle workflow steps requiring deterministic guardrails.'
    },
    {
      classification: 'Operational',
      name: 'AI System Availability',
      definition: 'Percentage of scheduled operating time that governed AI services remain reachable and within latency limits.',
      formula: '((Total Scheduled Minutes − Downtime Minutes) ÷ Total Scheduled Minutes) × 100  [where Scheduled > 0]',
      context: 'Ensures commercial teams do not face workflow interruptions during peak selling windows.',
      unit: 'Percentage (%)',
      dataRequirements: 'Service uptime monitors and latency SLA telemetry.',
      decisionRelevance: 'Governs production reliability and failover architecture.'
    },
    {
      classification: 'Risk & Governance',
      name: 'AI Output Quality Score',
      definition: 'Percentage of sampled AI outputs passing accuracy, relevance, and factual grounding evaluations.',
      formula: '(Outputs Passing Quality Evaluation ÷ Total Sampled Outputs) × 100  [where Sampled > 0]',
      context: 'Monitors hallucination risk and semantic drift before outputs reach buyers.',
      unit: 'Percentage (%)',
      dataRequirements: 'Automated evaluation benchmarks and human quality-review scores.',
      decisionRelevance: 'Triggers prompt, retrieval, or model recalibration when quality dips.'
    },
    {
      classification: 'Risk & Governance',
      name: 'Human Intervention Rate',
      definition: 'Percentage of AI workflow actions requiring human review, override, or approval prior to execution.',
      formula: '(Actions Reviewed or Overridden by Humans ÷ Total AI Workflow Actions) × 100  [where Total > 0]',
      context: 'Balances automation velocity with mandatory human-in-the-loop oversight on high-risk decisions.',
      unit: 'Percentage (%)',
      dataRequirements: 'Human-in-the-loop approval queue logs and override records.',
      decisionRelevance: 'Calibrates autonomy boundaries by workflow risk tier.'
    },
    {
      classification: 'Risk & Governance',
      name: 'AI Risk Exposure Index',
      definition: 'Count or weighted share of active AI use cases operating in high-impact commercial or regulated domains without full mitigation.',
      formula: 'Σ (Unmitigated High-Risk AI Workflows × Impact Weight)',
      context: 'Surfaces residual governance risk across departments before regulatory or security incidents occur.',
      unit: 'Weighted Risk Score',
      dataRequirements: 'AI use-case registry, risk tier classifications, and control status.',
      decisionRelevance: 'Prioritizes security, privacy, and compliance remediation.'
    },
    {
      classification: 'Risk & Governance',
      name: 'Policy Violation Rate',
      definition: 'Percentage of AI workflow runs triggering a data-privacy, access-control, or content-policy guardrail alert.',
      formula: '(Runs Triggering Policy Guardrail Alerts ÷ Total AI Workflow Runs) × 100  [where Total Runs > 0]',
      context: 'Verifies that automated guardrails actively intercept non-compliant behavior.',
      unit: 'Percentage (%)',
      dataRequirements: 'Policy engine block/alert logs and total workflow execution volume.',
      decisionRelevance: 'Guides access-control tightening and user training.'
    },
    {
      classification: 'Risk & Governance',
      name: 'AI Governance Coverage',
      definition: 'Percentage of production AI workflows registered, risk-classified, and assigned an accountable executive owner.',
      formula: '(Governed & Registered AI Workflows ÷ Total Active AI Workflows) × 100  [where Total > 0]',
      context: 'Eliminates shadow AI deployments operating outside enterprise oversight.',
      unit: 'Percentage (%)',
      dataRequirements: 'Enterprise AI inventory and governance ownership registry.',
      decisionRelevance: 'Establishes complete executive visibility over AI adoption.'
    },
    {
      classification: 'Risk & Governance',
      name: 'Audit Coverage',
      definition: 'Percentage of AI-assisted commercial decisions with complete, immutable input, output, and approval logs.',
      formula: '(Decisions With Complete Audit Trail ÷ Total AI-Assisted Decisions) × 100  [where Total > 0]',
      context: 'Provides verifiable traceability for internal audit, legal, and regulatory reviews.',
      unit: 'Percentage (%)',
      dataRequirements: 'Cryptographic/timestamped decision audit logs across active workflows.',
      decisionRelevance: 'Validates readiness for SOC2, ISO 42001, and regulatory audits.'
    },
    {
      classification: 'Risk & Governance',
      name: 'AI Compliance Status',
      definition: 'Percentage of mandatory regulatory and internal security controls verified as compliant across active AI systems.',
      formula: '(Passed Compliance Controls ÷ Total Applicable Compliance Controls) × 100  [where Applicable > 0]',
      context: 'Tracks readiness against enterprise privacy and AI governance standards.',
      unit: 'Percentage (%)',
      dataRequirements: 'Control assessment results mapped to GDPR, SOC2, and AI policy frameworks.',
      decisionRelevance: 'Informs CISO/Legal sign-off for scaling AI into new workflows.'
    },
    {
      classification: 'Operational',
      name: 'AI Performance Monitoring Coverage',
      definition: 'Percentage of deployed AI models and workflows instrumented with continuous drift, latency, and quality telemetry.',
      formula: '(Monitored Production AI Systems ÷ Total Deployed AI Systems) × 100  [where Deployed > 0]',
      context: 'Ensures models do not silently degrade over time as buyer behavior changes.',
      unit: 'Percentage (%)',
      dataRequirements: 'Observability instrumentation registry across production AI services.',
      decisionRelevance: 'Prevents unmonitored model degradation in live customer workflows.'
    }
  ]
};

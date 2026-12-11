import { formatCurrencyValue } from './currency';
import { computeExecutiveOverviewState, pctDelta } from './executiveAnalyticsEngine';
import { METRIC_DEFINITION_REGISTRY } from './metricRegistry';
import { filterRecordsByWindow, ResolvedDateWindow, resolveRecordBounds } from './reportingPeriod';

export type AaarrrStageId = 'awareness' | 'acquisition' | 'activation' | 'retention' | 'referral' | 'revenue';
export type ActivationMilestoneKey =
  | 'qualified_leads'
  | 'completed_demos'
  | 'first_meaningful_engagement'
  | 'activated_customers';

export interface AaarrrStageResult {
  id: AaarrrStageId;
  order: number;
  name: string;
  roleKind: 'FUNNEL_VOLUME' | 'LIFECYCLE' | 'MONETARY_OUTCOME';
  mainMetricLabel: string;
  mainMetricValue: string;
  mainNumericValue: number | null;
  conversionLabel: string;
  conversionRatePct: number | null;
  numerator: string;
  denominator: string;
  previousValue: string;
  deltaPct: number | null;
  availabilityStatus: 'AVAILABLE' | 'PARTIAL' | 'UNAVAILABLE';
  formula: string;
  dataSources: string[];
  recordsUsed: number;
  freshness: string | null;
  supportingKpis: Array<{ label: string; value: string; note?: string }>;
  trendSeries: Array<{ period: string; primary: number | null; secondary?: number | null }>;
  channelBreakdown: Array<{ name: string; value: number }>;
  missingWarnings: string[];
  improvementOpportunities: string[];
}

export interface AaarrrBottleneckFinding {
  id: string;
  stage: AaarrrStageId;
  title: string;
  rationale: string;
  metricEvidence: string;
  severity: 'HIGH' | 'MEDIUM' | 'INFO';
}

export interface AaarrrFunnelAssessment {
  periodLabel: string;
  windowRange: string;
  granularity: string;
  activationMilestone: ActivationMilestoneKey;
  stages: AaarrrStageResult[];
  bottlenecks: {
    lowestPerformingStage: { stage: string; metric: string; value: string } | null;
    largestConversionDrop: { transition: string; dropOffPct: number; conversionPct: number } | null;
    missingBusinessInfo: string[];
    recommendations: AaarrrBottleneckFinding[];
  };
  dataSourcesUsed: string[];
  recordsEvaluatedCount: number;
}

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function sumPayloadField(entities: any[], entityTypes: string[], keys: string[]): number | null {
  let sum = 0;
  let found = false;
  for (const e of entities) {
    if (!entityTypes.includes(e.entityType)) continue;
    const p = e.payload || {};
    for (const k of keys) {
      const n = numOrNull(p[k]);
      if (n !== null) {
        sum += n;
        found = true;
        break;
      }
    }
  }
  return found ? Number(sum.toFixed(2)) : null;
}

function entityIso(e: any): string | null {
  const p = e?.payload || {};
  const raw = p.event_date || p.lead_created_date || p.closing_date || e?.sourceTimestamp || e?.updatedAt || null;
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const b = resolveRecordBounds(e?.reportingPeriod, raw);
  return b ? b.end : null;
}

function inWin(iso: string | null, startDate: string | null, endDate: string | null): boolean {
  if (!startDate && !endDate) return true;
  if (!iso) return false;
  if (startDate && iso < startDate) return false;
  if (endDate && iso > endDate) return false;
  return true;
}

export function computeAaarrrAssessment(params: {
  manualHistory: any[];
  velocityHistory: any[];
  standardEntities: any[];
  resolvedWindow: ResolvedDateWindow;
  currency: string;
  activationMilestone?: ActivationMilestoneKey;
}): AaarrrFunnelAssessment {
  const { manualHistory, velocityHistory, standardEntities, resolvedWindow, currency } = params;
  const activationMilestone = params.activationMilestone || 'qualified_leads';

  // Reuse central analytics engine (no duplicate period/snapshot/cohort logic)
  const analytics = computeExecutiveOverviewState({
    manualHistory,
    velocityHistory,
    standardEntities,
    resolvedWindow,
    currency,
  });

  const activeEntities = (standardEntities || []).filter((e) => e?.payload?.is_deleted !== true);
  const currEntities = activeEntities.filter((e) => inWin(entityIso(e), resolvedWindow.startDate, resolvedWindow.endDate));
  const hasPrev = Boolean(resolvedWindow.previousStartDate && resolvedWindow.previousEndDate);
  const prevEntities = hasPrev
    ? activeEntities.filter((e) => inWin(entityIso(e), resolvedWindow.previousStartDate, resolvedWindow.previousEndDate))
    : [];
  const currVelocity = filterRecordsByWindow(velocityHistory, resolvedWindow.startDate, resolvedWindow.endDate);
  const latestFreshness =
    currEntities[currEntities.length - 1]?.updatedAt ||
    manualHistory[manualHistory.length - 1]?.updatedAt ||
    null;

  // ── 1. AWARENESS ──────────────────────────────────────────────────────────
  const impressions = analytics.current.impressions;
  const prevImpressions = analytics.previous.impressions;
  const reach = sumPayloadField(currEntities, ['marketing_campaigns', 'website_analytics'], ['reach']);
  const brandVisibility = sumPayloadField(currEntities, ['marketing_campaigns', 'website_analytics'], ['brand_visibility', 'share_of_voice']);
  const awarenessVisitors = analytics.current.visitors;
  const awarenessPrimaryVal = impressions !== null ? impressions : awarenessVisitors;
  const awarenessPrimaryLabel = impressions !== null ? 'Total Impressions' : 'Website Visitors';
  const awarenessPrevVal = impressions !== null ? prevImpressions : analytics.previous.visitors;
  const awarenessMissing: string[] = [];
  if (impressions === null) awarenessMissing.push('Impressions (Marketing Sheet)');
  if (reach === null) awarenessMissing.push('Reach (distinct audience reach; impressions are not treated as unique people)');
  if (awarenessVisitors === null) awarenessMissing.push('Website Visitors (Traffic Sheet)');

  const awarenessStage: AaarrrStageResult = {
    id: 'awareness',
    order: 1,
    name: 'Awareness',
    roleKind: 'FUNNEL_VOLUME',
    mainMetricLabel: awarenessPrimaryLabel,
    mainMetricValue: awarenessPrimaryVal !== null ? awarenessPrimaryVal.toLocaleString() : 'Data not available',
    mainNumericValue: awarenessPrimaryVal,
    conversionLabel: 'Top-of-Funnel Reach',
    conversionRatePct: null,
    numerator: awarenessPrimaryVal !== null ? awarenessPrimaryVal.toLocaleString() : 'Unavailable',
    denominator: 'N/A (Top of funnel)',
    previousValue: awarenessPrevVal !== null ? awarenessPrevVal.toLocaleString() : 'Unavailable',
    deltaPct: pctDelta(awarenessPrevVal, awarenessPrimaryVal),
    availabilityStatus:
      impressions !== null && awarenessVisitors !== null
        ? 'AVAILABLE'
        : impressions !== null || awarenessVisitors !== null || reach !== null
          ? 'PARTIAL'
          : 'UNAVAILABLE',
    formula: 'SUM(impressions) and SUM(visitors) in [startDate, endDate]; impressions are never coerced into unique people.',
    dataSources: analytics.dataSourcesUsed,
    recordsUsed: analytics.recordsEvaluatedCount,
    freshness: latestFreshness,
    supportingKpis: [
      { label: 'Impressions', value: impressions !== null ? impressions.toLocaleString() : 'Data not available' },
      { label: 'Reach', value: reach !== null ? reach.toLocaleString() : 'Data not available' },
      { label: 'Website Visitors', value: awarenessVisitors !== null ? awarenessVisitors.toLocaleString() : 'Data not available' },
      { label: 'Brand Visibility', value: brandVisibility !== null ? `${brandVisibility}%` : 'Data not available' },
    ],
    trendSeries:
      analytics.marketingSeries.length > 0
        ? analytics.marketingSeries.map((m) => ({ period: m.period, primary: m.impressions, secondary: m.clicks }))
        : analytics.trafficTrendsSeries.map((t) => ({ period: t.bucket, primary: t.visitors, secondary: t.sessions })),
    channelBreakdown: analytics.trafficSourceDistribution.map((s) => ({ name: s.name, value: s.visitors })),
    missingWarnings: awarenessMissing,
    improvementOpportunities:
      analytics.trafficSourceDistribution.length > 0
        ? [`Top traffic channel is ${analytics.trafficSourceDistribution[0].name} (${analytics.trafficSourceDistribution[0].visitors.toLocaleString()} visitors).`]
        : [],
  };

  // ── 2. ACQUISITION ────────────────────────────────────────────────────────
  const uniqueVisitors = analytics.current.visitors;
  const newLeads = analytics.current.newLeads;
  const v2l =
    uniqueVisitors !== null && uniqueVisitors > 0 && newLeads !== null
      ? Number(((newLeads / uniqueVisitors) * 100).toFixed(2))
      : null;
  const cpl = analytics.cohort.cpl;
  const acqMissing: string[] = [];
  if (uniqueVisitors === null) acqMissing.push('Unique Website Visitors');
  if (newLeads === null) acqMissing.push('New Leads');
  if (cpl === null) acqMissing.push('Cost per Lead (requires Marketing Spend + New Leads > 0)');

  const acquisitionStage: AaarrrStageResult = {
    id: 'acquisition',
    order: 2,
    name: 'Acquisition',
    roleKind: 'FUNNEL_VOLUME',
    mainMetricLabel: 'New Leads Acquired',
    mainMetricValue: newLeads !== null ? newLeads.toLocaleString() : 'Data not available',
    mainNumericValue: newLeads,
    conversionLabel: 'Visitor-to-Lead Conversion',
    conversionRatePct: v2l,
    numerator: newLeads !== null ? `${newLeads.toLocaleString()} new leads` : 'Unavailable',
    denominator: uniqueVisitors !== null ? `${uniqueVisitors.toLocaleString()} unique visitors` : 'Unavailable',
    previousValue: analytics.previous.newLeads !== null ? analytics.previous.newLeads.toLocaleString() : 'Unavailable',
    deltaPct: pctDelta(analytics.previous.newLeads, newLeads),
    availabilityStatus:
      newLeads !== null && uniqueVisitors !== null ? 'AVAILABLE' : newLeads !== null || uniqueVisitors !== null ? 'PARTIAL' : 'UNAVAILABLE',
    formula: METRIC_DEFINITION_REGISTRY.visitor_to_lead.formula,
    dataSources: analytics.dataSourcesUsed,
    recordsUsed: analytics.recordsEvaluatedCount,
    freshness: latestFreshness,
    supportingKpis: [
      { label: 'Unique Visitors', value: uniqueVisitors !== null ? uniqueVisitors.toLocaleString() : 'Data not available' },
      { label: 'New Leads', value: newLeads !== null ? newLeads.toLocaleString() : 'Data not available' },
      { label: 'Visitor-to-Lead %', value: v2l !== null ? `${v2l}%` : 'Data not available' },
      { label: 'Cost per Lead (CPL)', value: cpl !== null ? formatCurrencyValue(cpl, currency) : 'Data not available' },
    ],
    trendSeries: analytics.trafficTrendsSeries.map((t) => ({ period: t.bucket, primary: t.visitors, secondary: t.sessions })),
    channelBreakdown: analytics.trafficSourceDistribution.map((s) => ({ name: s.name, value: s.visitors })),
    missingWarnings: acqMissing,
    improvementOpportunities:
      v2l !== null && v2l < 2
        ? [`Visitor-to-lead conversion is ${v2l}% across ${uniqueVisitors?.toLocaleString()} visitors; focus on landing-page lead capture.`]
        : [],
  };

  // ── 3. ACTIVATION ─────────────────────────────────────────────────────────
  const qualifiedLeads =
    sumPayloadField(currEntities, ['marketing_campaigns', 'leads'], ['mqls', 'sqls', 'qualified_leads']) ??
    (currVelocity.length > 0 ? numOrNull(currVelocity[currVelocity.length - 1]?.currentMqls) : null);
  const completedDemos = sumPayloadField(currEntities, ['activities', 'leads', 'opportunities'], ['completed_demos', 'demos']);
  const firstEngagement = analytics.current.engagedVisitors;
  const activatedCustomers = sumPayloadField(
    currEntities,
    ['customers', 'website_analytics', 'leads'],
    ['activated_customers', 'activated_users', 'onboarding_completed']
  );

  const milestoneMap: Record<ActivationMilestoneKey, { label: string; val: number | null }> = {
    qualified_leads: { label: 'Qualified Leads', val: qualifiedLeads },
    completed_demos: { label: 'Completed Demos', val: completedDemos },
    first_meaningful_engagement: { label: 'First Meaningful Engagement', val: firstEngagement },
    activated_customers: { label: 'Activated Customers', val: activatedCustomers },
  };
  const chosenMilestone = milestoneMap[activationMilestone];
  const activationConv =
    chosenMilestone.val !== null && newLeads !== null && newLeads > 0
      ? Number(((chosenMilestone.val / newLeads) * 100).toFixed(2))
      : null;

  const actMissing: string[] = [];
  if (chosenMilestone.val === null) actMissing.push(`${chosenMilestone.label} (no source column/records found)`);
  if (newLeads === null || newLeads <= 0) actMissing.push('Eligible Acquired Leads denominator (> 0)');

  const activationStage: AaarrrStageResult = {
    id: 'activation',
    order: 3,
    name: 'Activation',
    roleKind: 'FUNNEL_VOLUME',
    mainMetricLabel: chosenMilestone.label,
    mainMetricValue: chosenMilestone.val !== null ? chosenMilestone.val.toLocaleString() : 'Data not available',
    mainNumericValue: chosenMilestone.val,
    conversionLabel: 'Activation Conversion Rate',
    conversionRatePct: activationConv,
    numerator: chosenMilestone.val !== null ? `${chosenMilestone.val.toLocaleString()} (${chosenMilestone.label})` : 'Unavailable',
    denominator: newLeads !== null ? `${newLeads.toLocaleString()} acquired leads` : 'Unavailable',
    previousValue: 'Unavailable',
    deltaPct: null,
    availabilityStatus:
      chosenMilestone.val !== null && newLeads !== null ? 'AVAILABLE' : chosenMilestone.val !== null ? 'PARTIAL' : 'UNAVAILABLE',
    formula: 'Activated eligible leads (per selected milestone) / Eligible acquired leads × 100.',
    dataSources: analytics.dataSourcesUsed,
    recordsUsed: currEntities.length + currVelocity.length,
    freshness: latestFreshness,
    supportingKpis: [
      { label: 'Qualified Leads', value: qualifiedLeads !== null ? qualifiedLeads.toLocaleString() : 'Data not available' },
      { label: 'Completed Demos', value: completedDemos !== null ? completedDemos.toLocaleString() : 'Data not available' },
      { label: 'First Meaningful Engagement', value: firstEngagement !== null ? firstEngagement.toLocaleString() : 'Data not available' },
      { label: 'Activated Customers', value: activatedCustomers !== null ? activatedCustomers.toLocaleString() : 'Data not available' },
    ],
    trendSeries: [],
    channelBreakdown: [],
    missingWarnings: actMissing,
    improvementOpportunities:
      activationConv !== null && activationConv < 25
        ? [`Activation rate (${chosenMilestone.label} / Leads) is ${activationConv}%; audit onboarding and qualification handoff.`]
        : [],
  };

  // ── 4. RETENTION (Lifecycle Cohort) ───────────────────────────────────────
  const retentionRate = analytics.cohort.retentionPct;
  const churnRate = analytics.current.monthlyChurn;
  const renewalRate = sumPayloadField(currEntities, ['customers', 'retention_renewals'], ['renewal_rate']);
  const repeatCustomers = analytics.current.repeatCustomers;
  const activeCustomers = analytics.snapshot.activeCustomers;
  const retMissing: string[] = [];
  if (retentionRate === null) retMissing.push('Cohort Retention / Monthly Churn %');
  if (activeCustomers === null) retMissing.push('Active Customers count');
  if (repeatCustomers === null) retMissing.push('Repeat Customers count');

  const retentionStage: AaarrrStageResult = {
    id: 'retention',
    order: 4,
    name: 'Retention',
    roleKind: 'LIFECYCLE',
    mainMetricLabel: 'Customer Retention Rate',
    mainMetricValue: retentionRate !== null ? `${retentionRate}%` : 'Data not available',
    mainNumericValue: retentionRate,
    conversionLabel: 'Cohort Retention (Lifecycle)',
    conversionRatePct: retentionRate,
    numerator: retentionRate !== null ? `${retentionRate}% retained` : 'Unavailable',
    denominator: activeCustomers !== null ? `${activeCustomers.toLocaleString()} active customers` : 'Eligible cohort',
    previousValue: analytics.prevCohort.retentionPct !== null ? `${analytics.prevCohort.retentionPct}%` : 'Unavailable',
    deltaPct: analytics.deltas.retentionPct,
    availabilityStatus: retentionRate !== null ? 'AVAILABLE' : activeCustomers !== null ? 'PARTIAL' : 'UNAVAILABLE',
    formula: METRIC_DEFINITION_REGISTRY.retention_rate.formula,
    dataSources: analytics.dataSourcesUsed,
    recordsUsed: analytics.recordsEvaluatedCount,
    freshness: latestFreshness,
    supportingKpis: [
      { label: 'Active Customers', value: activeCustomers !== null ? activeCustomers.toLocaleString() : 'Data not available' },
      { label: 'Repeat Customers', value: repeatCustomers !== null ? repeatCustomers.toLocaleString() : 'Data not available' },
      { label: 'Retention Rate', value: retentionRate !== null ? `${retentionRate}%` : 'Data not available' },
      { label: 'Churn Rate', value: churnRate !== null ? `${churnRate}%` : 'Data not available' },
      { label: 'Renewal Rate', value: renewalRate !== null ? `${renewalRate}%` : 'Data not available' },
    ],
    trendSeries: analytics.customerAcqRetSeries.map((c) => ({
      period: c.period,
      primary: c.retentionPct,
      secondary: c.newCustomers,
    })),
    channelBreakdown: [],
    missingWarnings: retMissing,
    improvementOpportunities:
      retentionRate !== null && retentionRate < 90
        ? [`Cohort retention is ${retentionRate}% (${churnRate ?? 'N/A'}% churn); prioritize renewal & onboarding playbooks.`]
        : [],
  };

  // ── 5. REFERRAL (Lifecycle Attribution) ───────────────────────────────────
  const referringCustomers = sumPayloadField(currEntities, ['customers', 'leads'], ['referring_customers']);
  const referralLeads =
    sumPayloadField(currEntities, ['leads', 'website_analytics'], ['referral_leads']) ?? analytics.current.referralVisitors;
  const referralConversions = sumPayloadField(currEntities, ['customers', 'leads'], ['referred_customers', 'referral_conversions']);
  const prevReferring = sumPayloadField(prevEntities, ['customers', 'leads'], ['referring_customers']);
  const referralRate =
    referringCustomers !== null && activeCustomers !== null && activeCustomers > 0
      ? Number(((referringCustomers / activeCustomers) * 100).toFixed(2))
      : null;

  const refMissing: string[] = [];
  if (referringCustomers === null) refMissing.push('Referring Customers (requires referral attribution column)');
  if (referralLeads === null) refMissing.push('Referral Leads / Referral Traffic');
  if (referralConversions === null) refMissing.push('Referred Customer Conversions');

  const referralStage: AaarrrStageResult = {
    id: 'referral',
    order: 5,
    name: 'Referral',
    roleKind: 'LIFECYCLE',
    mainMetricLabel: 'Referral Leads / Referring Customers',
    mainMetricValue:
      referringCustomers !== null
        ? `${referringCustomers.toLocaleString()} referring`
        : referralLeads !== null
          ? `${referralLeads.toLocaleString()} referral leads`
          : 'Data not available',
    mainNumericValue: referringCustomers ?? referralLeads,
    conversionLabel: 'Customer Referral Rate (Lifecycle)',
    conversionRatePct: referralRate,
    numerator: referringCustomers !== null ? `${referringCustomers.toLocaleString()} referring customers` : 'Unavailable',
    denominator: activeCustomers !== null ? `${activeCustomers.toLocaleString()} active customers` : 'Unavailable',
    previousValue: prevReferring !== null ? prevReferring.toLocaleString() : 'Unavailable',
    deltaPct: pctDelta(prevReferring, referringCustomers),
    availabilityStatus:
      referringCustomers !== null && activeCustomers !== null
        ? 'AVAILABLE'
        : referralLeads !== null || referralConversions !== null
          ? 'PARTIAL'
          : 'UNAVAILABLE',
    formula: 'Customers who referred / Eligible active customers × 100.',
    dataSources: analytics.dataSourcesUsed,
    recordsUsed: currEntities.length,
    freshness: latestFreshness,
    supportingKpis: [
      { label: 'Referring Customers', value: referringCustomers !== null ? referringCustomers.toLocaleString() : 'Data not available' },
      { label: 'Referral Leads', value: referralLeads !== null ? referralLeads.toLocaleString() : 'Data not available' },
      { label: 'Referral Conversions', value: referralConversions !== null ? referralConversions.toLocaleString() : 'Data not available' },
      { label: 'Referral Rate', value: referralRate !== null ? `${referralRate}%` : 'Data not available' },
    ],
    trendSeries: [],
    channelBreakdown: [],
    missingWarnings: refMissing,
    improvementOpportunities:
      referralRate !== null && referralRate < 5
        ? [`Customer referral rate is ${referralRate}%; introduce structured post-activation referral prompts.`]
        : [],
  };

  // ── 6. REVENUE (Monetary Outcome — never forced into customer-count denominator) ──
  const actualRevenue = analytics.current.totalRevenue;
  const revGrowth = analytics.deltas.totalRevenue;
  const arpa = analytics.current.arpaMonthly;
  const recurringRev = sumPayloadField(currEntities, ['revenue', 'customers'], ['recurring_revenue', 'mrr', 'arr']);
  const expansionRev = sumPayloadField(currEntities, ['revenue', 'customers'], ['expansion_revenue']);
  const ltv = analytics.cohort.ltv;
  const revMissing: string[] = [];
  if (actualRevenue === null) revMissing.push('Actual Recognized Revenue (Sales Sheet or Manual confirmed revenue)');
  if (ltv === null) revMissing.push('Customer Lifetime Value (requires ARPA, Gross Margin %, and Monthly Churn > 0%)');

  const revenueStage: AaarrrStageResult = {
    id: 'revenue',
    order: 6,
    name: 'Revenue',
    roleKind: 'MONETARY_OUTCOME',
    mainMetricLabel: 'Actual Recognized Revenue',
    mainMetricValue: actualRevenue !== null ? formatCurrencyValue(actualRevenue, currency) : 'Data not available',
    mainNumericValue: actualRevenue,
    conversionLabel: 'Monetary Outcome (Period Growth)',
    conversionRatePct: null, // Never force monetary value into a customer-count conversion rate
    numerator: actualRevenue !== null ? formatCurrencyValue(actualRevenue, currency) : 'Unavailable',
    denominator: 'Monetary Outcome (not a customer-count ratio)',
    previousValue: analytics.previous.totalRevenue !== null ? formatCurrencyValue(analytics.previous.totalRevenue, currency) : 'Unavailable',
    deltaPct: revGrowth,
    availabilityStatus: actualRevenue !== null ? 'AVAILABLE' : 'UNAVAILABLE',
    formula: METRIC_DEFINITION_REGISTRY.total_revenue.formula,
    dataSources: analytics.dataSourcesUsed,
    recordsUsed: analytics.recordsEvaluatedCount,
    freshness: latestFreshness,
    supportingKpis: [
      { label: 'Actual Revenue', value: actualRevenue !== null ? formatCurrencyValue(actualRevenue, currency) : 'Data not available' },
      { label: 'Revenue Growth', value: revGrowth !== null ? `${revGrowth >= 0 ? '+' : ''}${revGrowth}%` : 'Data not available' },
      { label: 'Monthly ARPA', value: arpa !== null ? formatCurrencyValue(arpa, currency) : 'Data not available' },
      { label: 'Recurring Revenue', value: recurringRev !== null ? formatCurrencyValue(recurringRev, currency) : 'Data not available' },
      { label: 'Expansion Revenue', value: expansionRev !== null ? formatCurrencyValue(expansionRev, currency) : 'Data not available' },
      { label: 'Customer LTV', value: ltv !== null ? formatCurrencyValue(ltv, currency) : 'Data not available' },
    ],
    trendSeries: analytics.revenueTrendSeries.map((r) => ({ period: r.period, primary: r.revenue, secondary: r.grossMargin })),
    channelBreakdown: analytics.revenueByProductSeries.map((p) => ({ name: p.name, value: p.revenue })),
    missingWarnings: revMissing,
    improvementOpportunities:
      revGrowth !== null && revGrowth < 0
        ? [`Recognized revenue declined ${Math.abs(revGrowth)}% vs. ${resolvedWindow.previousLabel || 'prior period'}.`]
        : [],
  };

  const stages = [awarenessStage, acquisitionStage, activationStage, retentionStage, referralStage, revenueStage];

  // ── Growth Bottleneck Analysis (strictly data-grounded) ───────────────────
  const ratedStages = stages.filter((s) => s.conversionRatePct !== null);
  const lowestStage =
    ratedStages.length > 0
      ? [...ratedStages].sort((a, b) => (a.conversionRatePct ?? 999) - (b.conversionRatePct ?? 999))[0]
      : null;

  const funnelTransitions = [
    { label: 'Awareness Visitors → Acquisition Leads', conv: v2l },
    { label: `Acquisition Leads → ${chosenMilestone.label}`, conv: activationConv },
  ].filter((t) => t.conv !== null) as Array<{ label: string; conv: number }>;

  const largestDrop =
    funnelTransitions.length > 0
      ? [...funnelTransitions].sort((a, b) => a.conv - b.conv)[0]
      : null;

  const missingBusinessInfo = stages.flatMap((s) =>
    s.availabilityStatus === 'UNAVAILABLE' ? [`${s.name}: ${s.missingWarnings[0] || 'No source data'}`] : []
  );

  const recommendations: AaarrrBottleneckFinding[] = [];
  if (cpl !== null && analytics.cohort.cac !== null && analytics.cohort.ltv !== null && analytics.cohort.cac > analytics.cohort.ltv / 3) {
    recommendations.push({
      id: 'high-cac',
      stage: 'acquisition',
      title: 'High Acquisition Cost Relative to LTV',
      rationale: 'CAC exceeds one-third of Customer Lifetime Value, compressing unit-economic payback.',
      metricEvidence: `CAC ${formatCurrencyValue(analytics.cohort.cac, currency)} vs. LTV ${formatCurrencyValue(analytics.cohort.ltv, currency)} (CPL ${formatCurrencyValue(cpl, currency)}).`,
      severity: 'HIGH',
    });
  }
  if (activationConv !== null && activationConv < 25) {
    recommendations.push({
      id: 'weak-activation',
      stage: 'activation',
      title: 'Weak Lead-to-Activation Conversion',
      rationale: `Fewer than 25% of acquired leads reached "${chosenMilestone.label}".`,
      metricEvidence: `${chosenMilestone.val?.toLocaleString()} / ${newLeads?.toLocaleString()} leads (${activationConv}%).`,
      severity: 'HIGH',
    });
  }
  if (retentionRate !== null && retentionRate < 90) {
    recommendations.push({
      id: 'retention-risk',
      stage: 'retention',
      title: 'Customer Retention Below 90%',
      rationale: 'Elevated churn erodes compounding recurring revenue.',
      metricEvidence: `Retention ${retentionRate}% (Monthly Churn ${churnRate ?? 'N/A'}%).`,
      severity: 'HIGH',
    });
  }
  if (referralRate !== null && referralRate < 5) {
    recommendations.push({
      id: 'low-referral',
      stage: 'referral',
      title: 'Low Customer Referral Contribution',
      rationale: 'Fewer than 5% of active customers are referring new business.',
      metricEvidence: `${referringCustomers?.toLocaleString()} referring / ${activeCustomers?.toLocaleString()} active (${referralRate}%).`,
      severity: 'MEDIUM',
    });
  }
  if (missingBusinessInfo.length > 0) {
    recommendations.push({
      id: 'missing-data',
      stage: 'awareness',
      title: 'Incomplete Lifecycle Telemetry',
      rationale: 'Connect additional Google Sheets tabs or CRM modules to unlock full 6-stage bottleneck scoring.',
      metricEvidence: missingBusinessInfo.join(' | '),
      severity: 'INFO',
    });
  }

  return {
    periodLabel: resolvedWindow.label,
    windowRange: resolvedWindow.startDate ? `${resolvedWindow.startDate} → ${resolvedWindow.endDate}` : `All Time (to ${resolvedWindow.endDate})`,
    granularity: analytics.granularity,
    activationMilestone,
    stages,
    bottlenecks: {
      lowestPerformingStage: lowestStage
        ? { stage: lowestStage.name, metric: lowestStage.conversionLabel, value: `${lowestStage.conversionRatePct}%` }
        : null,
      largestConversionDrop: largestDrop
        ? {
            transition: largestDrop.label,
            conversionPct: largestDrop.conv,
            dropOffPct: Number((100 - largestDrop.conv).toFixed(2)),
          }
        : null,
      missingBusinessInfo,
      recommendations,
    },
    dataSourcesUsed: analytics.dataSourcesUsed,
    recordsEvaluatedCount: analytics.recordsEvaluatedCount,
  };
}

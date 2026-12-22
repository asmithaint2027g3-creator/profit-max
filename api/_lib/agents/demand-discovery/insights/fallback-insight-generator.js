/**
 * Deterministic fallback insights grounded strictly in verified ICP, dormant, and closed-lost outputs.
 * @param {Record<string, any>} params
 * @returns {any[]}
 */
export function buildDemandDiscoveryFallbackInsights({
  reportingPeriodLabel,
  dataClassification,
  icpProfile,
  prioritizedAccounts,
  dormantAccounts,
  closedLostRevivalCandidates,
}) {
  if (dataClassification === 'UNAVAILABLE') return [];

  const insights = [];
  const qual =
    dataClassification === 'DEMO_DATA'
      ? 'DEMO_DATA'
      : dataClassification === 'PARTIAL_DATA'
        ? 'PARTIAL_DATA'
        : 'VERIFIED_ACTUALS';

  if (icpProfile.commercialEconomics.available && icpProfile.commercialEconomics.overallWinRatePct !== null) {
    const topInd = icpProfile.firmographic.topIndustries[0] || 'Core Segment';
    insights.push({
      area: 'ICP Precision',
      reportingPeriod: reportingPeriodLabel,
      finding: `Verified ICP baseline shows ${icpProfile.commercialEconomics.overallWinRatePct}% win rate across ${icpProfile.commercialEconomics.closedSampleSize} closed opportunities (top industry: ${topInd}).`,
      supportingData: `overallWinRatePct=${icpProfile.commercialEconomics.overallWinRatePct}%, closedSampleSize=${icpProfile.commercialEconomics.closedSampleSize}, topIndustry=${topInd}`,
      whyItMatters: 'Concentrating prospecting on proven ICP segments improves win rates and pipeline efficiency.',
      recommendedAction: 'Review segment breakdown and prioritize HIGH-tier provisional accounts.',
      recommendedRoute: 'customer-intel/overview-segmentation',
      dataQualityQualification: qual,
    });
  }

  if (dormantAccounts.length > 0) {
    const topDormant = dormantAccounts[0];
    insights.push({
      area: 'Pipeline Intelligence',
      reportingPeriod: reportingPeriodLabel,
      finding: `Detected ${dormantAccounts.length} active dormant account(s) exceeding ${topDormant.inactivityThresholdDays} days of inactivity (longest: ${topDormant.accountName}, ${topDormant.daysInactive} days).`,
      supportingData: `dormantCount=${dormantAccounts.length}, topAccount=${topDormant.accountName}, daysInactive=${topDormant.daysInactive}`,
      whyItMatters: 'Active opportunities stalled beyond threshold risk silent pipeline decay.',
      recommendedAction: 'Inspect dormant opportunities in Pipeline & Deal Intelligence before launching revival outreach.',
      recommendedRoute: 'crm/pipeline-deal-intelligence',
      dataQualityQualification: qual,
    });
  }

  const revivable = closedLostRevivalCandidates.filter((c) => c.revivalSuitability === 'HIGH' || c.revivalSuitability === 'MEDIUM');
  if (revivable.length > 0) {
    insights.push({
      area: 'Demand Discovery',
      reportingPeriod: reportingPeriodLabel,
      finding: `Identified ${revivable.length} closed-lost opportunity candidate(s) with timing or budget revival indicators.`,
      supportingData: `revivableCount=${revivable.length}, topCandidate=${revivable[0].accountName}, lossReason=${revivable[0].lossReason}`,
      whyItMatters: 'Separating timing/budget losses from structural disqualifications prevents wasted SDR outreach.',
      recommendedAction: 'Review closed-lost reasons in Forecast & Win/Loss and approve qualified re-engagement tasks.',
      recommendedRoute: 'crm/forecast-win-loss',
      dataQualityQualification: qual,
    });
  }

  if (insights.length === 0 && prioritizedAccounts.length > 0) {
    const anyDimensionAvailable = Boolean(
      icpProfile?.firmographic?.available ||
        icpProfile?.technographic?.available ||
        icpProfile?.businessPain?.available ||
        icpProfile?.commercialEconomics?.available
    );
    insights.push(
      anyDimensionAvailable
        ? {
            area: 'Demand Discovery',
            reportingPeriod: reportingPeriodLabel,
            finding: `Evaluated ${prioritizedAccounts.length} target account(s) using available ICP dimensions (scoring config: PENDING_BUSINESS_APPROVAL).`,
            supportingData: `prioritizedAccounts=${prioritizedAccounts.length}`,
            whyItMatters: 'Provisional scoring highlights accounts with available ICP dimension evidence.',
            recommendedAction: 'Connect missing technographic or closed-opportunity data to increase ICP confidence.',
            recommendedRoute: 'crm/lead-analytics',
            dataQualityQualification: dataClassification === 'DEMO_DATA' ? 'DEMO_DATA' : 'PARTIAL_DATA',
          }
        : {
            area: 'Demand Discovery',
            reportingPeriod: reportingPeriodLabel,
            finding: `Evaluated ${prioritizedAccounts.length} account(s), but all four ICP dimensions are unavailable; accounts remain UNSCORED (scoring config: PENDING_BUSINESS_APPROVAL).`,
            supportingData: `prioritizedAccounts=${prioritizedAccounts.length}, availableDimensions=0`,
            whyItMatters: 'Missing firmographic, technographic, business pain, and commercial data prevents evidence-based ICP scoring.',
            recommendedAction: 'Sync CRM accounts, closed opportunities, or Google Sheets attributes before prioritizing accounts.',
            recommendedRoute: 'crm/lead-analytics',
            dataQualityQualification: dataClassification === 'DEMO_DATA' ? 'DEMO_DATA' : 'PARTIAL_DATA',
          }
    );
  }

  return insights;
}

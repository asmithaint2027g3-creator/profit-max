/**
 * Identify active unclosed opportunities/accounts inactive beyond inactivityThresholdDays.
 * Strictly excludes closed_status === 'won' or 'lost'.
 * @param {{ opportunities: any[], inactivityThresholdDays: number, referenceDateIso: string, mixedCurrency: boolean }} params
 */
export function detectActiveDormantAccounts({ opportunities, inactivityThresholdDays, referenceDateIso, mixedCurrency }) {
  const refMs = new Date(`${referenceDateIso}T00:00:00Z`).getTime();
  if (!Number.isFinite(refMs)) return [];

  const dormant = [];
  for (const opp of opportunities || []) {
    if (!opp || opp.closed_status === 'won' || opp.closed_status === 'lost') continue;
    const rawDate = opp.updated_at || opp.created_at;
    if (typeof rawDate !== 'string' || !rawDate.trim()) continue;
    const lastMs = new Date(rawDate).getTime();
    if (!Number.isFinite(lastMs)) continue;

    const daysInactive = Math.floor((refMs - lastMs) / 86400000);
    if (daysInactive <= inactivityThresholdDays) continue;

    const accountName = String(opp.accountName || opp.account_name || opp.deal_name || '').trim();
    if (!accountName) continue;

    dormant.push({
      accountName,
      daysInactive,
      inactivityThresholdDays,
      dealValue:
        !mixedCurrency && typeof opp.deal_value === 'number' && Number.isFinite(opp.deal_value) ? opp.deal_value : null,
      lastStage: typeof opp.opportunity_stage === 'string' && opp.opportunity_stage.trim() ? opp.opportunity_stage : null,
      recoveryReason: `Active unclosed opportunity inactive for ${daysInactive} days (threshold: ${inactivityThresholdDays} days).`,
    });
  }

  return dormant.sort((a, b) => b.daysInactive - a.daysInactive);
}

const REVIVAL_FRIENDLY_REASONS = ['timing', 'budget', 'freeze', 'postponed', 'bandwidth', 'reorg', 'champion'];
const DISQUALIFYING_REASONS = ['competitor', 'no need', 'out of business', 'disqualified', 'spam', 'fraud'];

/**
 * Evaluate closed-lost opportunities separately using loss_reason and available evidence.
 * Does not classify every closed-lost deal as a revival candidate.
 * @param {{ opportunities: any[], mixedCurrency: boolean }} params
 */
export function evaluateClosedLostRevival({ opportunities, mixedCurrency }) {
  const candidates = [];

  for (const opp of opportunities || []) {
    if (!opp || opp.closed_status !== 'lost') continue;
    const accountName = String(opp.accountName || opp.account_name || opp.deal_name || '').trim();
    if (!accountName) continue;

    const lossReasonRaw = typeof opp.loss_reason === 'string' && opp.loss_reason.trim() ? opp.loss_reason.trim() : null;
    const reasonLower = (lossReasonRaw || '').toLowerCase();
    const closedAt = typeof opp.closed_at === 'string' && opp.closed_at.trim() ? opp.closed_at.slice(0, 10) : null;
    const dealValue =
      !mixedCurrency && typeof opp.deal_value === 'number' && Number.isFinite(opp.deal_value) ? opp.deal_value : null;

    let revivalSuitability = 'LOW';
    let evidenceSummary = 'Closed-lost without clear timing or budget revival indicator.';

    if (!lossReasonRaw) {
      revivalSuitability = 'LOW';
      evidenceSummary = 'Missing loss_reason; requires manual review before revival outreach.';
    } else if (DISQUALIFYING_REASONS.some((d) => reasonLower.includes(d))) {
      revivalSuitability = 'NOT_SUITABLE';
      evidenceSummary = `Loss reason ("${lossReasonRaw}") indicates structural disqualification.`;
    } else if (REVIVAL_FRIENDLY_REASONS.some((r) => reasonLower.includes(r))) {
      revivalSuitability = dealValue !== null && dealValue > 0 ? 'HIGH' : 'MEDIUM';
      evidenceSummary = `Loss reason ("${lossReasonRaw}") suggests timing/budget constraint suitable for re-qualification.`;
    }

    candidates.push({
      accountName,
      closedAt,
      lossReason: lossReasonRaw,
      dealValue,
      revivalSuitability,
      evidenceSummary,
    });
  }

  const order = { HIGH: 3, MEDIUM: 2, LOW: 1, NOT_SUITABLE: 0 };
  return candidates.sort((a, b) => order[b.revivalSuitability] - order[a.revivalSuitability]);
}

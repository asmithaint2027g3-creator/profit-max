/**
 * Deterministically score candidate accounts across available ICP layers only.
 * Never treats missing optional evidence as positive evidence.
 * Weights & priority thresholds remain configurable and marked PENDING_BUSINESS_APPROVAL.
 * @param {Record<string, any>} params
 */
export function scoreTargetAccounts({ input, config, icpProfile, segmentWinRates }) {
  const accounts = input.accounts || [];
  const techSignals = Array.isArray(input.technographicSignals) ? input.technographicSignals : [];
  const painSignals = Array.isArray(input.painSignals) ? input.painSignals : [];
  const mixedCurrency = Boolean(input.mixedCurrenciesDetected);

  const defaultWeights = config.context.configurable_parameters.scoringWeights.default_draft_weights;
  const weights = {
    firmographic: input.scoringWeights?.firmographic ?? defaultWeights.firmographic,
    technographic: input.scoringWeights?.technographic ?? defaultWeights.technographic,
    business_pain: input.scoringWeights?.business_pain ?? defaultWeights.business_pain,
    commercial_economics: input.scoringWeights?.commercial_economics ?? defaultWeights.commercial_economics,
  };

  const defaultThresholds = config.context.configurable_parameters.priorityThresholds.default_draft_thresholds;
  const highMin = input.priorityThresholds?.high_min ?? defaultThresholds.high_min;
  const mediumMin = input.priorityThresholds?.medium_min ?? defaultThresholds.medium_min;

  const techByAccount = new Map();
  for (const t of techSignals) {
    if (t?.accountName) techByAccount.set(String(t.accountName).toLowerCase(), t);
  }
  const painByAccount = new Map();
  for (const p of painSignals) {
    if (p?.accountName) painByAccount.set(String(p.accountName).toLowerCase(), p);
  }

  const prioritized = [];
  for (const acc of accounts) {
    const accountName = String(acc?.accountName || acc?.name || '').trim();
    if (!accountName) continue;

    const industry = typeof acc.industry === 'string' && acc.industry.trim() ? acc.industry.trim() : null;
    const country = typeof acc.country === 'string' && acc.country.trim() ? acc.country.trim() : null;
    const dealValue =
      !mixedCurrency && typeof acc.deal_value === 'number' && Number.isFinite(acc.deal_value) ? acc.deal_value : null;

    const availableLayersUsed = [];
    let weightedSum = 0;
    let weightTotal = 0;

    // Layer 1: Firmographic
    if (icpProfile.firmographic.available && (industry || country)) {
      availableLayersUsed.push('firmographic');
      const indMatch = industry && icpProfile.firmographic.topIndustries.includes(industry) ? 1 : 0;
      const geoMatch = country && icpProfile.firmographic.topGeographies.includes(country) ? 1 : 0;
      const layerScore = ((indMatch + geoMatch) / 2) * 100;
      weightedSum += layerScore * weights.firmographic;
      weightTotal += weights.firmographic;
    }

    // Layer 2: Technographic (only scored if evidence exists for this account)
    const accTech = techByAccount.get(accountName.toLowerCase());
    if (icpProfile.technographic.available && accTech && accTech.tech_stack) {
      availableLayersUsed.push('technographic');
      const accStacks = Array.isArray(accTech.tech_stack) ? accTech.tech_stack : [accTech.tech_stack];
      const matched = accStacks.some((s) => icpProfile.technographic.signals.includes(String(s)));
      weightedSum += (matched ? 100 : 25) * weights.technographic;
      weightTotal += weights.technographic;
    }

    // Layer 3: Business Pain (only scored if evidence exists for this account)
    const accPain = painByAccount.get(accountName.toLowerCase());
    if (icpProfile.businessPain.available && accPain && accPain.pain_points) {
      availableLayersUsed.push('business_pain');
      const pts = Array.isArray(accPain.pain_points) ? accPain.pain_points : [accPain.pain_points];
      const matched = pts.some((pt) => icpProfile.businessPain.themes.includes(String(pt)));
      weightedSum += (matched ? 100 : 30) * weights.business_pain;
      weightTotal += weights.business_pain;
    }

    // Layer 4: Commercial Economics
    const segWinRate = industry && segmentWinRates.has(industry) ? segmentWinRates.get(industry) : null;
    if (icpProfile.commercialEconomics.available && (dealValue !== null || segWinRate !== null)) {
      availableLayersUsed.push('commercial_economics');
      const avgWon = icpProfile.commercialEconomics.avgWonDealValue;
      const dealRatioScore =
        dealValue !== null && avgWon !== null && avgWon > 0 ? Math.min(100, (dealValue / avgWon) * 80) : 50;
      const winComponent = segWinRate !== null ? Math.min(100, segWinRate * 2) : 50;
      const econScore = (dealRatioScore + winComponent) / 2;
      weightedSum += econScore * weights.commercial_economics;
      weightTotal += weights.commercial_economics;
    }

    const fitScore = weightTotal > 0 ? Math.round(weightedSum / weightTotal) : null;
    let priorityTier = 'UNSCORED';
    if (fitScore !== null) {
      priorityTier = fitScore >= highMin ? 'HIGH' : fitScore >= mediumMin ? 'MEDIUM' : 'LOW';
    }

    prioritized.push({
      accountName,
      industry,
      country,
      fitScore,
      priorityTier,
      availableLayersUsed,
      winRateSegmentPct: segWinRate ?? null,
      dealValue,
      recommendation:
        fitScore === null
          ? 'Insufficient ICP evidence; collect firmographic or commercial fields before prioritizing.'
          : priorityTier === 'HIGH'
            ? 'Provisional HIGH ICP fit (pending scoring approval); route to executive discovery.'
            : priorityTier === 'MEDIUM'
              ? 'Provisional MEDIUM ICP fit; validate pain triggers before SDR outreach.'
              : 'LOW ICP fit; deprioritize unless new buying intent emerges.',
    });
  }

  return prioritized.sort((a, b) => (b.fitScore ?? -1) - (a.fitScore ?? -1));
}

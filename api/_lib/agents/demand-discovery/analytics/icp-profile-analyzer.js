/**
 * Derive the 4-layer ICP profile (Firmographic, Technographic, Business Pain, Commercial Economics)
 * and segment win rates without fabricating missing dimensions.
 * @param {Record<string, any>} input
 */
export function analyzeIcpProfile(input) {
  const opps = input.historicalOpportunities || [];
  const accounts = input.accounts || [];
  const techSignals = Array.isArray(input.technographicSignals) ? input.technographicSignals : [];
  const painSignals = Array.isArray(input.painSignals) ? input.painSignals : [];
  const mixedCurrency = Boolean(input.mixedCurrenciesDetected);

  const dataGaps = [];
  if (mixedCurrency) {
    dataGaps.push({
      dimension: 'commercial_economics',
      missingFields: ['normalizedCurrency'],
      remediationHint: 'Mixed currencies detected across deal_value records; standardize currency before summing.',
    });
  }

  const closedOpps = opps.filter((o) => o?.closed_status === 'won' || o?.closed_status === 'lost');
  const wonOpps = closedOpps.filter((o) => o.closed_status === 'won');

  // 1. Firmographic layer (from won opps or accounts)
  const firmographicSource = wonOpps.length > 0 ? wonOpps : accounts;
  const industryCounts = new Map();
  const geoCounts = new Map();
  const sizes = [];
  const segmentStats = new Map();

  for (const o of closedOpps) {
    const ind = String(o.industry || '').trim();
    if (!ind) continue;
    const cur = segmentStats.get(ind) || { won: 0, closed: 0 };
    cur.closed++;
    if (o.closed_status === 'won') cur.won++;
    segmentStats.set(ind, cur);
  }

  for (const rec of firmographicSource) {
    const ind = String(rec?.industry || '').trim();
    if (ind) industryCounts.set(ind, (industryCounts.get(ind) || 0) + 1);
    const geo = String(rec?.country || rec?.region || '').trim();
    if (geo) geoCounts.set(geo, (geoCounts.get(geo) || 0) + 1);
    if (typeof rec?.company_size === 'number' && Number.isFinite(rec.company_size)) {
      sizes.push(rec.company_size);
    }
  }

  const topIndustries = Array.from(industryCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([k]) => k);
  const topGeographies = Array.from(geoCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([k]) => k);
  const companySizeRange =
    sizes.length > 0 ? `${Math.min(...sizes)}-${Math.max(...sizes)}` : null;

  const firmographicAvailable = topIndustries.length > 0 || topGeographies.length > 0;
  if (!firmographicAvailable) {
    dataGaps.push({
      dimension: 'firmographic',
      missingFields: ['industry', 'country'],
      remediationHint: 'Import industry and country on CRM accounts or opportunities.',
    });
  }

  // 2. Technographic layer
  const techValues = new Set();
  for (const t of techSignals) {
    const stack = Array.isArray(t?.tech_stack) ? t.tech_stack : t?.tech_stack ? [t.tech_stack] : [];
    for (const s of stack) if (typeof s === 'string' && s.trim()) techValues.add(s.trim());
    if (typeof t?.cloud_maturity === 'string' && t.cloud_maturity.trim()) techValues.add(t.cloud_maturity.trim());
  }
  const technographicAvailable = techValues.size > 0;
  if (!technographicAvailable) {
    dataGaps.push({
      dimension: 'technographic',
      missingFields: ['tech_stack', 'cloud_maturity'],
      remediationHint: 'Connect technographic enrichment or add tech_stack columns in Google Sheets.',
    });
  }

  // 3. Business Pain layer
  const painThemes = new Set();
  for (const p of painSignals) {
    const items = Array.isArray(p?.pain_points) ? p.pain_points : p?.pain_points ? [p.pain_points] : [];
    for (const item of items) if (typeof item === 'string' && item.trim()) painThemes.add(item.trim());
  }
  for (const o of opps) {
    if (typeof o?.loss_reason === 'string' && o.loss_reason.trim()) painThemes.add(o.loss_reason.trim());
  }
  const painAvailable = painThemes.size > 0;
  if (!painAvailable) {
    dataGaps.push({
      dimension: 'business_pain',
      missingFields: ['pain_points', 'loss_reason'],
      remediationHint: 'Capture buyer pain_points or CRM loss_reason on opportunities.',
    });
  }

  // 4. Commercial Economics layer
  const valuedWon = !mixedCurrency
    ? wonOpps.filter((o) => typeof o.deal_value === 'number' && Number.isFinite(o.deal_value))
    : [];
  const avgWonDealValue =
    valuedWon.length > 0
      ? Number((valuedWon.reduce((acc, o) => acc + o.deal_value, 0) / valuedWon.length).toFixed(2))
      : null;
  const overallWinRatePct =
    closedOpps.length > 0 ? Number(((wonOpps.length / closedOpps.length) * 100).toFixed(1)) : null;
  const economicsAvailable = closedOpps.length > 0 && !mixedCurrency;
  if (!economicsAvailable && !mixedCurrency) {
    dataGaps.push({
      dimension: 'commercial_economics',
      missingFields: ['closed_status', 'deal_value'],
      remediationHint: 'Sync closed won/lost opportunities with deal_value to establish commercial economics.',
    });
  }

  let confidence = 'UNAVAILABLE';
  if (opps.length === 0 && accounts.length === 0) {
    confidence = 'UNAVAILABLE';
  } else if (!technographicAvailable || !painAvailable || mixedCurrency) {
    confidence = 'PARTIAL_DATA';
  } else if (closedOpps.length < 5) {
    confidence = 'LOW_SAMPLE';
  } else {
    confidence = 'HIGH';
  }

  const segmentWinRates = new Map();
  for (const [ind, st] of segmentStats.entries()) {
    segmentWinRates.set(ind, st.closed > 0 ? Number(((st.won / st.closed) * 100).toFixed(1)) : null);
  }

  return {
    icpProfile: {
      firmographic: {
        available: firmographicAvailable,
        topIndustries,
        topGeographies,
        companySizeRange,
      },
      technographic: {
        available: technographicAvailable,
        signals: Array.from(techValues).slice(0, 10),
      },
      businessPain: {
        available: painAvailable,
        themes: Array.from(painThemes).slice(0, 10),
      },
      commercialEconomics: {
        available: economicsAvailable,
        avgWonDealValue,
        overallWinRatePct,
        closedSampleSize: closedOpps.length,
      },
      confidence,
      scoringConfigStatus: 'PENDING_BUSINESS_APPROVAL',
    },
    segmentWinRates,
    dataGaps,
  };
}

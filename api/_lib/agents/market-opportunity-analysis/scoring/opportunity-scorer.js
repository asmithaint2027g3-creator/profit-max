const DEFAULT_WEIGHTS = {
  market_relevance: 0.25,
  customer_demand_evidence: 0.20,
  strategic_fit: 0.25,
  potential_revenue_opportunity: 0.15,
  competitive_intensity_advantage: 0.10,
  implementation_readiness: 0.05,
};

function clampRating(val, fallback = 3) {
  if (val === null || val === undefined) return null;
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(1, Math.min(5, Math.round(num)));
}

/**
 * Deterministically scores and ranks market opportunities in Node.js.
 * Caps demand/revenue scores when external market research is unavailable.
 */
export function scoreAndRankOpportunities(opportunities, options = {}) {
  const weights = options.weights || DEFAULT_WEIGHTS;
  const hasExternalResearch = Boolean(options.hasExternalMarketEvidence);
  const demandCap = hasExternalResearch ? 5 : 2;
  const revenueCap = hasExternalResearch ? 5 : 3;

  const scored = opportunities.map((opp) => {
    const raw = opp.criteria_ratings || {};
    const marketRelevance = clampRating(raw.market_relevance, 3) ?? 3;
    const rawDemand = clampRating(raw.customer_demand_evidence, 2) ?? 2;
    const customerDemand = Math.min(rawDemand, demandCap);
    const strategicFit = clampRating(raw.strategic_fit, 3) ?? 3;
    const rawRevenue = clampRating(raw.potential_revenue_opportunity, 2) ?? 2;
    const potentialRevenue = Math.min(rawRevenue, revenueCap);
    const competitive = hasExternalResearch ? clampRating(raw.competitive_intensity_advantage, null) : null;
    const implementation = clampRating(raw.implementation_readiness, 3) ?? 3;

    const criteria = [
      { key: 'market_relevance', score: marketRelevance, weight: weights.market_relevance },
      { key: 'customer_demand_evidence', score: customerDemand, weight: weights.customer_demand_evidence },
      { key: 'strategic_fit', score: strategicFit, weight: weights.strategic_fit },
      { key: 'potential_revenue_opportunity', score: potentialRevenue, weight: weights.potential_revenue_opportunity },
      { key: 'competitive_intensity_advantage', score: competitive, weight: weights.competitive_intensity_advantage },
      { key: 'implementation_readiness', score: implementation, weight: weights.implementation_readiness },
    ];

    let weightedSum = 0;
    let totalWeight = 0;
    for (const c of criteria) {
      if (c.score !== null) {
        weightedSum += (c.score / 5) * 100 * c.weight;
        totalWeight += c.weight;
      }
    }

    const compositeScore = totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 10) / 10 : 0;

    return {
      ...opp,
      is_preliminary: !hasExternalResearch ? true : Boolean(opp.is_preliminary),
      criteria_scores: {
        market_relevance: marketRelevance,
        customer_demand_evidence: customerDemand,
        strategic_fit: strategicFit,
        potential_revenue_opportunity: potentialRevenue,
        competitive_intensity_advantage: competitive,
        implementation_readiness: implementation,
      },
      composite_score: compositeScore,
    };
  });

  scored.sort((a, b) => b.composite_score - a.composite_score);
  return scored.map((opp, idx) => ({
    ...opp,
    rank: idx + 1,
  }));
}

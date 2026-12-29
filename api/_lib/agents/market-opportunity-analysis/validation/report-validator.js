import { scoreAndRankOpportunities } from '../scoring/opportunity-scorer.js';

// Detects fabricated market-sizing / CAGR claims when no external market research was supplied
const UNSUPPORTED_MARKET_CLAIM_REGEX =
  /\b(TAM|SAM|SOM)\s*(?:of|is|:|=)?\s*\$?\d+(?:\.\d+)?\s*(?:B|M|T|billion|million|trillion)|\$\d+(?:\.\d+)?\s*(?:B|M|T|billion|million|trillion)\s*(?:TAM|SAM|SOM)|\bCAGR\s*(?:of|is|:|=)?\s*\d+(?:\.\d+)?%|\d+(?:\.\d+)?%\s*CAGR\b/i;

function cleanString(val, maxLen = 500) {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cleanStringArray(val, maxItems = 15, maxLen = 250) {
  if (!Array.isArray(val)) return [];
  const seen = new Set();
  const out = [];
  for (const item of val) {
    const s = cleanString(item, maxLen);
    if (!s) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
    if (out.length >= maxItems) break;
  }
  return out;
}

function filterAllowedEvidence(rawList, allowedUrls) {
  if (!Array.isArray(rawList)) return [];
  const out = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const pageUrl = cleanString(item.page_url, 500);
    const excerpt = cleanString(item.excerpt, 400);
    if (!pageUrl || !excerpt) continue;
    if (allowedUrls.size > 0 && !allowedUrls.has(pageUrl)) {
      let originOk = false;
      try {
        const origin = new URL(pageUrl).origin;
        originOk = Array.from(allowedUrls).some((u) => {
          try {
            return new URL(u).origin === origin;
          } catch {
            return false;
          }
        });
      } catch {
        originOk = false;
      }
      if (!originOk) continue;
    }
    out.push({ page_url: pageUrl, excerpt });
    if (out.length >= 10) break;
  }
  return out;
}

/**
 * Validates the LLM's Market Opportunity Analysis output, blocks fabricated TAM/CAGR claims
 * when external market research is absent, and applies deterministic Node.js scoring & ranking.
 */
export function validateAndBuildOpportunityReport(rawOutput, context) {
  if (!rawOutput || typeof rawOutput !== 'object' || Array.isArray(rawOutput)) {
    return {
      ok: false,
      errorCode: 'OUTPUT_VALIDATION_FAILED',
      errorMessage: 'Market opportunity output must be a JSON object.',
    };
  }

  if (!Array.isArray(rawOutput.identified_opportunities) || rawOutput.identified_opportunities.length === 0) {
    return {
      ok: false,
      errorCode: 'OUTPUT_VALIDATION_FAILED',
      errorMessage: 'identified_opportunities must be a non-empty array.',
    };
  }

  const allowedUrls = new Set([
    ...((context.companyProfile?.evidence || []).map((e) => e.page_url).filter(Boolean)),
    ...((context.marketEvidence || []).map((e) => e.page_url).filter(Boolean)),
  ]);

  const normalizedOpportunities = [];
  const allEvidence = [];

  for (let i = 0; i < rawOutput.identified_opportunities.length; i++) {
    const item = rawOutput.identified_opportunities[i];
    if (!item || typeof item !== 'object') continue;

    const title = cleanString(item.title, 200);
    const targetSegment = cleanString(item.target_segment, 200);
    const unmetNeed = cleanString(item.unmet_need_or_gap, 400);
    const description = cleanString(item.description, 800);
    const strategicFit = cleanString(item.strategic_fit_rationale, 500);
    const implConsiderations = cleanString(item.implementation_considerations, 500);

    if (!title || !targetSegment || !description) {
      return {
        ok: false,
        errorCode: 'OUTPUT_VALIDATION_FAILED',
        errorMessage: `Opportunity at index ${i} is missing required title, target_segment, or description.`,
      };
    }

    if (!context.hasExternalMarketEvidence) {
      const combinedText = `${title} ${unmetNeed} ${description} ${strategicFit}`;
      if (UNSUPPORTED_MARKET_CLAIM_REGEX.test(combinedText)) {
        return {
          ok: false,
          errorCode: 'UNSUPPORTED_MARKET_CLAIM',
          errorMessage: 'Rejected fabricated market-size (TAM/SAM/SOM) or growth-rate (CAGR) claim without external market evidence.',
        };
      }
    }

    const oppEvidence = filterAllowedEvidence(item.supporting_evidence, allowedUrls);
    for (const ev of oppEvidence) allEvidence.push(ev);

    normalizedOpportunities.push({
      opportunity_id: cleanString(item.opportunity_id, 64) || `opp_${i + 1}`,
      title,
      target_segment: targetSegment,
      unmet_need_or_gap: unmetNeed || 'Requires customer discovery validation.',
      description,
      strategic_fit_rationale: strategicFit || 'Derived from CompanyProfile capabilities.',
      implementation_considerations: implConsiderations || 'Validate segment willingness-to-pay before scaling.',
      is_preliminary: !context.hasExternalMarketEvidence ? true : Boolean(item.is_preliminary),
      criteria_ratings: item.criteria_ratings || {},
      supporting_evidence: oppEvidence,
    });
  }

  const ranked = scoreAndRankOpportunities(normalizedOpportunities, {
    weights: context.scoringWeights,
    hasExternalMarketEvidence: context.hasExternalMarketEvidence,
  });

  const assumptions = cleanStringArray(rawOutput.assumptions, 15, 250);
  if (!context.hasExternalMarketEvidence && assumptions.length === 0) {
    assumptions.push('Market opportunities are preliminary hypotheses derived solely from company website evidence without external market research.');
  }

  const missingInfo = new Set(cleanStringArray(rawOutput.missing_information, 15, 200));
  if (!context.hasExternalMarketEvidence) {
    missingInfo.add('external_market_size_and_growth_data');
    missingInfo.add('verified_competitor_landscape');
    missingInfo.add('validated_customer_demand_benchmarks');
  }
  for (const mf of context.companyProfile?.missing_information || []) {
    missingInfo.add(`company_profile:${mf}`);
  }

  const dataClassification = context.hasExternalMarketEvidence ? 'EVIDENCE_SUPPORTED' : 'PRELIMINARY_HYPOTHESIS';
  const confidence = context.hasExternalMarketEvidence && allEvidence.length >= 2 ? 'medium' : 'low';

  const report = {
    agent_id: 'market_opportunity_analysis',
    company_context: {
      company_name: context.companyProfile.company_name ?? null,
      website_url: context.companyProfile.website_url ?? null,
      industry: context.companyProfile.industry ?? null,
      business_model: context.companyProfile.business_model ?? null,
    },
    identified_opportunities: ranked,
    relevant_customer_segments: cleanStringArray(rawOutput.relevant_customer_segments, 15, 200),
    market_needs_and_gaps: cleanStringArray(rawOutput.market_needs_and_gaps, 15, 250),
    recommended_opportunities: ranked.slice(0, 3).map((o) => ({
      rank: o.rank,
      opportunity_id: o.opportunity_id,
      title: o.title,
      composite_score: o.composite_score,
      is_preliminary: o.is_preliminary,
    })),
    supporting_evidence: allEvidence.slice(0, 12),
    assumptions,
    missing_information: Array.from(missingInfo),
    scoring_explanation: context.hasExternalMarketEvidence
      ? 'Weighted 0-100 composite score across market relevance (25%), demand evidence (20%), strategic fit (25%), revenue opportunity (15%), competitive advantage (10%), and implementation readiness (5%).'
      : 'Preliminary weighted 0-100 composite score (demand evidence capped at 2/5 and revenue opportunity capped at 3/5; competitive intensity excluded because external market research was not provided).',
    confidence,
    data_classification: dataClassification,
  };

  return { ok: true, report };
}

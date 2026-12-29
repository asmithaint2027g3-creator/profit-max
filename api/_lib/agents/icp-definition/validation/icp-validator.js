// Detects invented numeric employee headcounts or dollar revenue ranges not present in inputs
const INVENTED_EMPLOYEE_RANGE_REGEX = /\b\d[\d,]*\s*[-–to]+\s*\d[\d,]*\s*(?:employees|staff|headcount|fte)\b/i;
const INVENTED_REVENUE_RANGE_REGEX = /\$\s*\d+(?:\.\d+)?\s*[kmb]?\s*[-–to]+\s*\$?\s*\d+(?:\.\d+)?\s*[kmb]?\b/i;

function cleanString(val, maxLen = 400) {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim().slice(0, maxLen);
  return trimmed || null;
}

function cleanStringArray(val, maxItems = 15, maxLen = 220) {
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

function cleanSegments(val, validOppIds) {
  if (!Array.isArray(val)) return [];
  const out = [];
  for (const seg of val) {
    if (!seg || typeof seg !== 'object') continue;
    const segmentName = cleanString(seg.segment_name, 160);
    const rationale = cleanString(seg.rationale, 400);
    if (!segmentName || !rationale) continue;
    const rawOppId = cleanString(seg.aligned_opportunity_id, 64);
    const alignedOppId = rawOppId && validOppIds.has(rawOppId) ? rawOppId : null;
    out.push({
      segment_name: segmentName,
      rationale,
      aligned_opportunity_id: alignedOppId,
    });
    if (out.length >= 8) break;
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
    if (out.length >= 12) break;
  }
  return out;
}

/**
 * Validates Agent 03's four-layer IdealCustomerProfile output, blocks invented numeric
 * employee/revenue ranges unsupported by inputs, and computes deterministic layer status & confidence.
 */
export function validateAndBuildIcp(rawOutput, context) {
  if (!rawOutput || typeof rawOutput !== 'object' || Array.isArray(rawOutput)) {
    return {
      ok: false,
      errorCode: 'OUTPUT_VALIDATION_FAILED',
      errorMessage: 'ICP output must be a JSON object.',
    };
  }

  const icpName = cleanString(rawOutput.icp_name, 200);
  const definition = cleanString(rawOutput.recommended_target_customer_definition, 700);
  const layers = rawOutput.four_layer_icp;
  if (!icpName || !definition || !layers || typeof layers !== 'object') {
    return {
      ok: false,
      errorCode: 'OUTPUT_VALIDATION_FAILED',
      errorMessage: 'ICP output is missing icp_name, recommended_target_customer_definition, or four_layer_icp.',
    };
  }

  const validOppIds = new Set(
    (context.marketOpportunityReport?.identified_opportunities || []).map((o) => o.opportunity_id).filter(Boolean)
  );
  const primarySegments = cleanSegments(rawOutput.primary_target_segments, validOppIds);
  const secondarySegments = cleanSegments(rawOutput.secondary_target_segments, validOppIds);

  if (primarySegments.length === 0) {
    return {
      ok: false,
      errorCode: 'OUTPUT_VALIDATION_FAILED',
      errorMessage: 'primary_target_segments must contain at least one valid segment.',
    };
  }

  const positiveFit = cleanStringArray(rawOutput.positive_fit_indicators, 15, 220);
  const negativeFit = cleanStringArray(rawOutput.negative_fit_indicators, 15, 220);
  const exclusions = cleanStringArray(rawOutput.exclusion_criteria, 15, 220);
  if (positiveFit.length === 0 || negativeFit.length === 0) {
    return {
      ok: false,
      errorCode: 'OUTPUT_VALIDATION_FAILED',
      errorMessage: 'positive_fit_indicators and negative_fit_indicators must each include at least one criterion.',
    };
  }

  const f = layers.firmographic || {};
  const t = layers.technographic || {};
  const p = layers.pain_and_need || {};
  const e = layers.economics || {};

  // Check for fabricated numeric employee/revenue thresholds not present in input JSON
  const inputText = JSON.stringify({
    cp: context.companyProfile,
    mor: context.marketOpportunityReport,
  });
  const empRange = cleanString(f.employee_range, 120);
  const revRange = cleanString(f.revenue_range, 120);
  if (empRange && INVENTED_EMPLOYEE_RANGE_REGEX.test(empRange) && !inputText.includes(empRange)) {
    return {
      ok: false,
      errorCode: 'UNSUPPORTED_CUSTOMER_CRITERIA',
      errorMessage: `Rejected ungrounded employee_range "${empRange}" not supported by input data.`,
    };
  }
  if (revRange && INVENTED_REVENUE_RANGE_REGEX.test(revRange) && !inputText.includes(revRange)) {
    return {
      ok: false,
      errorCode: 'UNSUPPORTED_CUSTOMER_CRITERIA',
      errorMessage: `Rejected ungrounded revenue_range "${revRange}" not supported by input data.`,
    };
  }

  const firmographic = {
    target_industries: cleanStringArray(f.target_industries, 12, 160),
    company_size: cleanString(f.company_size, 160),
    employee_range: empRange,
    revenue_range: revRange,
    geography: cleanStringArray(f.geography, 12, 120),
    business_types: cleanStringArray(f.business_types, 12, 120),
    status: 'HYPOTHESIS',
  };
  if (
    firmographic.target_industries.length === 0 &&
    !firmographic.company_size &&
    firmographic.business_types.length === 0
  ) {
    firmographic.status = 'UNKNOWN';
  }

  const technographic = {
    relevant_technologies: cleanStringArray(t.relevant_technologies, 15, 160),
    technology_environment: cleanString(t.technology_environment, 240),
    technology_maturity: cleanString(t.technology_maturity, 160),
    status: 'HYPOTHESIS',
  };
  if (
    technographic.relevant_technologies.length === 0 &&
    !technographic.technology_environment &&
    !technographic.technology_maturity
  ) {
    technographic.status = 'UNKNOWN';
  }

  const painAndNeed = {
    business_challenges: cleanStringArray(p.business_challenges, 12, 240),
    operational_problems: cleanStringArray(p.operational_problems, 12, 240),
    customer_needs: cleanStringArray(p.customer_needs, 12, 240),
    solvable_problems: cleanStringArray(p.solvable_problems, 12, 240),
    status: 'HYPOTHESIS',
  };
  if (
    painAndNeed.business_challenges.length === 0 &&
    painAndNeed.customer_needs.length === 0 &&
    painAndNeed.solvable_problems.length === 0
  ) {
    painAndNeed.status = 'UNKNOWN';
  }

  const economics = {
    potential_customer_value: cleanString(e.potential_customer_value, 240),
    commercial_suitability: cleanString(e.commercial_suitability, 240),
    potential_buying_capacity: cleanString(e.potential_buying_capacity, 240),
    revenue_potential: cleanString(e.revenue_potential, 240),
    status: 'HYPOTHESIS',
  };
  if (
    !economics.potential_customer_value &&
    !economics.commercial_suitability &&
    !economics.potential_buying_capacity &&
    !economics.revenue_potential
  ) {
    economics.status = 'UNKNOWN';
  }

  const allowedUrls = new Set([
    ...((context.companyProfile?.evidence || []).map((ev) => ev.page_url).filter(Boolean)),
    ...((context.marketOpportunityReport?.supporting_evidence || []).map((ev) => ev.page_url).filter(Boolean)),
  ]);
  const evidence = filterAllowedEvidence(rawOutput.supporting_evidence, allowedUrls);

  const missing = new Set(cleanStringArray(rawOutput.missing_information, 20, 200));
  if (!firmographic.employee_range) missing.add('firmographic.employee_range');
  if (!firmographic.revenue_range) missing.add('firmographic.revenue_range');
  if (firmographic.geography.length === 0) missing.add('firmographic.geography');
  if (!economics.potential_buying_capacity) missing.add('economics.potential_buying_capacity');
  for (const mf of context.marketOpportunityReport?.missing_information || []) {
    if (String(mf).startsWith('external_')) missing.add(mf);
  }

  const assumptions = cleanStringArray(rawOutput.assumptions, 15, 250);
  if (assumptions.length === 0) {
    assumptions.push('ICP criteria are derived from company capabilities and preliminary market opportunity hypotheses.');
  }

  const isPreliminary = context.marketOpportunityReport?.data_classification !== 'EVIDENCE_SUPPORTED';
  const dataClassification = isPreliminary ? 'PRELIMINARY_HYPOTHESIS' : 'EVIDENCE_SUPPORTED';
  const confidence = !isPreliminary && evidence.length >= 2 ? 'medium' : 'low';

  return {
    ok: true,
    icp: {
      agent_id: 'icp_definition',
      icp_name: icpName,
      recommended_target_customer_definition: definition,
      primary_target_segments: primarySegments,
      secondary_target_segments: secondarySegments,
      four_layer_icp: {
        firmographic,
        technographic,
        pain_and_need: painAndNeed,
        economics,
      },
      positive_fit_indicators: positiveFit,
      negative_fit_indicators: negativeFit,
      exclusion_criteria: exclusions,
      supporting_evidence: evidence,
      assumptions,
      missing_information: Array.from(missing),
      confidence,
      data_classification: dataClassification,
    },
  };
}

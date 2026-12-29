const REQUIRED_PROFILE_KEYS = [
  'agent_id',
  'company_name',
  'website_url',
  'industry',
  'business_description',
  'products_and_services',
  'business_model',
  'target_customers',
  'company_location',
  'evidence',
  'missing_information',
  'confidence',
];

function cleanNullableString(val, maxLen = 600) {
  if (val === null || val === undefined) return null;
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : null;
}

function cleanStringArray(val, maxItems = 20, maxItemLen = 200) {
  if (!Array.isArray(val)) return [];
  const seen = new Set();
  const out = [];
  for (const item of val) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, maxItemLen);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
    if (out.length >= maxItems) break;
  }
  return out;
}

/**
 * Normalizes text for resilient substring comparison across whitespace and harmless punctuation differences.
 */
export function normalizeTextForEvidenceMatch(input) {
  return String(input || '')
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/^["'\s.,;:!?-]+|["'\s.,;:!?-]+$/g, '')
    .trim();
}

function isExcerptSupportedByPageText(excerpt, pageText) {
  const normExcerpt = normalizeTextForEvidenceMatch(excerpt);
  const normPage = normalizeTextForEvidenceMatch(pageText);
  if (!normExcerpt || normExcerpt.length < 8 || !normPage) return false;
  if (normPage.includes(normExcerpt)) return true;

  // Support excerpts joined with ellipsis (...) if every substantive segment appears in the page
  if (normExcerpt.includes('...') || normExcerpt.includes('…')) {
    const segments = normExcerpt
      .split(/\.{3}|…/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 10);
    if (segments.length > 0 && segments.every((seg) => normPage.includes(seg))) {
      return true;
    }
  }
  return false;
}

function sanitizeEvidenceList(rawEvidence, retrievedPages) {
  if (!Array.isArray(rawEvidence)) return [];
  const pages = Array.isArray(retrievedPages) ? retrievedPages : [];
  const out = [];

  for (const item of rawEvidence) {
    if (!item || typeof item !== 'object') continue;
    const pageUrl = typeof item.page_url === 'string' ? item.page_url.trim() : '';
    const excerpt = typeof item.excerpt === 'string' ? item.excerpt.trim().slice(0, 400) : '';
    if (!pageUrl || !excerpt) continue;

    let parsed;
    try {
      parsed = new URL(pageUrl);
    } catch {
      continue;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') continue;

    // Find retrieved page(s) matching the exact URL or retrieved origin
    const matchingPages = pages.filter((p) => {
      try {
        const pu = new URL(p.page_url);
        return pu.toString() === parsed.toString() || pu.origin === parsed.origin;
      } catch {
        return false;
      }
    });
    if (pages.length > 0 && matchingPages.length === 0) continue;

    // Verify excerpt is genuinely present in the retrieved page text
    const supported = matchingPages.some((p) => {
      const combined = `${p.title || ''} ${p.meta_description || ''} ${p.extracted_text || ''}`;
      return isExcerptSupportedByPageText(excerpt, combined);
    });
    if (!supported) continue;

    out.push({ page_url: parsed.toString(), excerpt });
    if (out.length >= 12) break;
  }
  return out;
}

/**
 * Validates and normalizes the LLM-extracted Company Profile against the required J1 schema.
 * Computes `confidence` deterministically from verified evidence and populated fields.
 *
 * @param {unknown} rawOutput
 * @param {{ canonicalUrl: string, retrievedPages: Array<{ page_url: string, title?: string, meta_description?: string, extracted_text?: string }> }} context
 */
export function validateAndNormalizeCompanyProfile(rawOutput, context) {
  if (!rawOutput || typeof rawOutput !== 'object' || Array.isArray(rawOutput)) {
    return {
      ok: false,
      errorCode: 'OUTPUT_VALIDATION_FAILED',
      errorMessage: 'Agent output must be a JSON object.',
    };
  }

  for (const reqKey of REQUIRED_PROFILE_KEYS) {
    if (!(reqKey in rawOutput)) {
      return {
        ok: false,
        errorCode: 'OUTPUT_VALIDATION_FAILED',
        errorMessage: `Missing required output field: ${reqKey}`,
      };
    }
  }

  const profile = {
    agent_id: 'company_profile_extraction',
    company_name: cleanNullableString(rawOutput.company_name, 200),
    website_url: context.canonicalUrl,
    industry: cleanNullableString(rawOutput.industry, 200),
    business_description: cleanNullableString(rawOutput.business_description, 1000),
    products_and_services: cleanStringArray(rawOutput.products_and_services, 20, 200),
    business_model: cleanNullableString(rawOutput.business_model, 200),
    target_customers: cleanStringArray(rawOutput.target_customers, 20, 200),
    company_location: cleanNullableString(rawOutput.company_location, 200),
    evidence: sanitizeEvidenceList(rawOutput.evidence, context.retrievedPages || []),
    missing_information: [],
    confidence: 'low',
  };

  // Require at least one verified evidence item if non-null business facts were extracted
  const extractedFactCount = [
    profile.company_name,
    profile.industry,
    profile.business_description,
    profile.business_model,
    profile.company_location,
    profile.products_and_services.length > 0 ? 'ok' : null,
    profile.target_customers.length > 0 ? 'ok' : null,
  ].filter(Boolean).length;

  if (extractedFactCount > 0 && profile.evidence.length === 0) {
    return {
      ok: false,
      errorCode: 'OUTPUT_VALIDATION_FAILED',
      errorMessage: 'Extracted profile facts lack verifiable supporting excerpts from retrieved website content.',
    };
  }

  const missing = new Set(cleanStringArray(rawOutput.missing_information, 20, 120));
  if (!profile.company_name) missing.add('company_name');
  if (!profile.industry) missing.add('industry');
  if (!profile.business_description) missing.add('business_description');
  if (profile.products_and_services.length === 0) missing.add('products_and_services');
  if (!profile.business_model) missing.add('business_model');
  if (profile.target_customers.length === 0) missing.add('target_customers');
  if (!profile.company_location) missing.add('company_location');
  profile.missing_information = Array.from(missing);

  // Deterministic confidence calculation (never trusted from model)
  if (profile.evidence.length >= 2 && extractedFactCount >= 5) {
    profile.confidence = 'high';
  } else if (profile.evidence.length >= 1 && extractedFactCount >= 3) {
    profile.confidence = 'medium';
  } else {
    profile.confidence = 'low';
  }

  return { ok: true, profile };
}

import type {
  B2BProspectProvider,
  DiscoveryFetchResult,
  DiscoveryFilterConfig,
  DiscoveryProviderName,
  RawB2BProspect,
  ScoredB2BProspect,
  VerificationStatus,
} from './types.js';

export const MAX_DAILY_PROSPECTS = 10;
export const MAX_SEARCH_QUERIES_PER_RUN = 5;
export const DISCOVERY_TIMEZONE = 'Asia/Kolkata';

export const DEFAULT_DISCOVERY_KEYWORDS = [
  'CEO',
  'Founder',
  'Co-Founder',
  'Managing Director',
  'Chief Revenue Officer',
  'VP of Sales',
  'Sales Director',
  'Head of Marketing',
  'Business Development Director',
  'Chief Growth Officer',
];

export const PROFITMACHINES_KEYWORDS = [
  ...DEFAULT_DISCOVERY_KEYWORDS.map((k) => k.toLowerCase()),
  'revenue operations',
  'revops',
  'gtm',
  'go-to-market',
  'b2b saas',
  'ai sales',
  'demand generation',
  'pipeline',
  'growth',
  'commercial analytics',
];

const SENIOR_DECISION_MAKER_PATTERNS: Array<{ pattern: RegExp; weight: number; label: string }> = [
  {
    pattern:
      /\b(chief revenue officer|cro|chief executive officer|ceo|chief growth officer|cgo|founder|co-founder|managing director|president)\b/i,
    weight: 35,
    label: 'Executive revenue/company decision-maker',
  },
  {
    pattern:
      /\b(vp|vice president|svp|evp|head of)\b.*\b(sales|revenue|growth|marketing|demand|gtm|commercial|revops|business development|operations)\b/i,
    weight: 30,
    label: 'VP/Head of Revenue, Sales, Marketing, or GTM',
  },
  {
    pattern: /\b(cmo|chief marketing officer|chief operating officer|coo)\b/i,
    weight: 30,
    label: 'C-level growth/marketing leadership',
  },
  {
    pattern:
      /\b(director|senior manager|lead)\b.*\b(revenue|revops|sales|growth|demand|marketing|analytics|gtm|business development)\b|\b(sales director|business development director)\b/i,
    weight: 25,
    label: 'Director/Lead in commercial, sales, or business development',
  },
];

const RELEVANT_INDUSTRIES = [
  'saas',
  'software',
  'information technology',
  'computer software',
  'b2b',
  'fintech',
  'financial services',
  'management consulting',
  'marketing and advertising',
  'enterprise',
  'artificial intelligence',
  'cloud',
];

const TARGET_COUNTRIES = [
  'united states',
  'usa',
  'us',
  'india',
  'united kingdom',
  'uk',
  'canada',
  'singapore',
  'australia',
  'germany',
  'united arab emirates',
  'uae',
];

export function getKolkataDateString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: DISCOVERY_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function normalizeLinkedInProfileUrl(rawUrl: string): string | null {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (host !== 'linkedin.com' && !host.endsWith('.linkedin.com')) return null;
    const cleanPath = parsed.pathname.replace(/\/+$/, '').toLowerCase();
    if (!cleanPath.startsWith('/in/')) return null;
    const slug = cleanPath.slice(4).split('/')[0];
    if (!slug) return null;
    return `https://www.linkedin.com/in/${slug}`;
  } catch {
    return null;
  }
}

export function buildPublicProfileSearchQueries(
  keywords: string[],
  filters?: DiscoveryFilterConfig,
  maxQueries: number = MAX_SEARCH_QUERIES_PER_RUN
): string[] {
  const activeDesignations = [
    ...(filters?.designations || []),
    ...keywords,
  ]
    .map((k) => k.trim())
    .filter(Boolean);
  const uniqueDesignations = Array.from(new Set(activeDesignations));
  const effectiveTerms =
    uniqueDesignations.length > 0 ? uniqueDesignations : DEFAULT_DISCOVERY_KEYWORDS;

  const countryClause =
    filters?.countries && filters.countries.length > 0
      ? ` (${filters.countries.map((c) => `"${c.trim()}"`).join(' OR ')})`
      : '';
  const industryClause =
    filters?.industries && filters.industries.length > 0
      ? ` (${filters.industries.map((i) => `"${i.trim()}"`).join(' OR ')})`
      : '';
  const companyClause = filters?.companyName?.trim()
    ? ` "${filters.companyName.trim()}"`
    : '';
  const bizClause =
    filters?.businessKeywords && filters.businessKeywords.length > 0
      ? ` (${filters.businessKeywords.slice(0, 3).map((b) => `"${b.trim()}"`).join(' OR ')})`
      : '';

  // Batch up to 3 designation keywords per OR-query to stay within search API limits
  const queries: string[] = [];
  for (let i = 0; i < effectiveTerms.length && queries.length < maxQueries; i += 3) {
    const group = effectiveTerms
      .slice(i, i + 3)
      .map((term) => `"${term}"`)
      .join(' OR ');
    queries.push(
      `site:linkedin.com/in/ (${group})${countryClause}${industryClause}${companyClause}${bizClause}`
    );
  }
  return queries;
}

export function parseSearchResultToProspect(params: {
  title: string;
  snippet: string;
  link: string;
  sourceProvider: string;
  filters?: DiscoveryFilterConfig;
  keywords?: string[];
}): RawB2BProspect | null {
  const normalizedUrl = normalizeLinkedInProfileUrl(params.link);
  if (!normalizedUrl) return null;

  const cleanTitle = (params.title || '').replace(/\s*\|\s*LinkedIn.*$/i, '').trim();
  const snippet = (params.snippet || '').trim();
  if (!cleanTitle) return null;

  // Typical LinkedIn indexed title: "Name - Designation - Company" or "Name - Designation at Company"
  const parts = cleanTitle.split(/\s+[-–—]\s+/).map((s) => s.trim()).filter(Boolean);
  const name = parts[0] || '';
  if (!name) return null;

  let designation = parts[1] || 'Unavailable';
  let company = parts[2] || 'Unavailable';

  if (company === 'Unavailable' && /\s+at\s+/i.test(designation)) {
    const atSplit = designation.split(/\s+at\s+/i);
    designation = atSplit[0]?.trim() || designation;
    company = atSplit.slice(1).join(' at ').trim() || 'Unavailable';
  }

  const combinedText = `${cleanTitle} ${snippet}`.toLowerCase();
  const matchedKeywords = (params.keywords || []).filter((kw) =>
    combinedText.includes(kw.toLowerCase())
  );

  const matchedIndustry =
    params.filters?.industries?.find((ind) => combinedText.includes(ind.toLowerCase())) ||
    RELEVANT_INDUSTRIES.find((ind) => combinedText.includes(ind)) ||
    'Unavailable';

  const matchedCountry =
    params.filters?.countries?.find((c) => combinedText.includes(c.toLowerCase())) ||
    TARGET_COUNTRIES.find((c) => new RegExp(`\\b${c}\\b`, 'i').test(combinedText)) ||
    'Unavailable';

  const hasUnavailableCore = designation === 'Unavailable';
  const verificationStatus: VerificationStatus = hasUnavailableCore
    ? 'unavailable'
    : 'unverified_public_index';

  return {
    name,
    designation,
    company,
    industry: matchedIndustry === 'Unavailable' ? 'Unavailable' : matchedIndustry,
    country: matchedCountry === 'Unavailable' ? 'Unavailable' : matchedCountry,
    linkedinUrl: normalizedUrl,
    sourceProvider: params.sourceProvider,
    sourceUrl: params.link,
    verificationStatus,
    retrievedAt: new Date().toISOString(),
    keywordsMatched: matchedKeywords,
    rawMetadata: {
      indexedTitle: params.title,
      indexedSnippet: snippet.slice(0, 400),
    },
  };
}

export function scoreProspect(
  candidate: RawB2BProspect,
  options?: { activeKeywords?: string[]; filters?: DiscoveryFilterConfig }
): {
  eligible: boolean;
  score: number;
  reason: string;
} {
  const designation = (candidate.designation || '').trim();
  const industry = (candidate.industry || '').trim();
  const country = (candidate.country || '').trim();
  const company = (candidate.company || '').trim();
  const name = (candidate.name || '').trim();

  if (!name || !designation || designation === 'Unavailable') {
    return { eligible: false, score: 0, reason: 'Missing or unverified name/designation.' };
  }

  let score = 0;
  const reasons: string[] = [];

  let matchedRole = false;
  for (const rule of SENIOR_DECISION_MAKER_PATTERNS) {
    if (rule.pattern.test(designation)) {
      score += rule.weight;
      reasons.push(rule.label);
      matchedRole = true;
      break;
    }
  }

  const activeKeywords = options?.activeKeywords || [];
  const designationLower = designation.toLowerCase();
  if (!matchedRole && activeKeywords.some((kw) => designationLower.includes(kw.toLowerCase()))) {
    score += 25;
    reasons.push('Matched configured designation keyword');
    matchedRole = true;
  }

  if (!matchedRole) {
    return {
      eligible: false,
      score: 0,
      reason: 'Designation does not match target B2B decision-maker criteria.',
    };
  }

  const industryLower = industry.toLowerCase();
  const filterIndustries = (options?.filters?.industries || []).map((i) => i.toLowerCase());
  if (
    industry !== 'Unavailable' &&
    (filterIndustries.some((fi) => industryLower.includes(fi)) ||
      RELEVANT_INDUSTRIES.some((ind) => industryLower.includes(ind)))
  ) {
    score += 20;
    reasons.push(`Industry match (${industry})`);
  } else if (industry && industry !== 'Unavailable') {
    score += 10;
  }

  const countryLower = country.toLowerCase();
  const filterCountries = (options?.filters?.countries || []).map((c) => c.toLowerCase());
  if (
    country !== 'Unavailable' &&
    (filterCountries.some((fc) => countryLower.includes(fc)) ||
      TARGET_COUNTRIES.some((c) => countryLower === c || countryLower.includes(c)))
  ) {
    score += 15;
    reasons.push(`Country match (${country})`);
  } else if (country && country !== 'Unavailable') {
    score += 5;
  }

  if (company && company !== 'Unavailable') {
    const companyFilter = options?.filters?.companyName?.trim().toLowerCase();
    if (companyFilter && company.toLowerCase().includes(companyFilter)) {
      score += 15;
      reasons.push(`Target company match (${company})`);
    } else {
      score += 10;
      reasons.push(`Company identified (${company})`);
    }
  }

  const searchable = `${designation} ${company} ${industry} ${(candidate.keywordsMatched || []).join(' ')}`.toLowerCase();
  const allKeywords = Array.from(
    new Set([
      ...PROFITMACHINES_KEYWORDS,
      ...activeKeywords.map((k) => k.toLowerCase()),
      ...(options?.filters?.businessKeywords || []).map((k) => k.toLowerCase()),
    ])
  );
  const keywordHits = allKeywords.filter((kw) => kw && searchable.includes(kw));
  if (keywordHits.length > 0) {
    const kwScore = Math.min(20, keywordHits.length * 7);
    score += kwScore;
    reasons.push(`Keyword match: ${keywordHits.slice(0, 3).join(', ')}`);
  }

  const boundedScore = Math.max(0, Math.min(100, score));
  return {
    eligible: boundedScore >= 40,
    score: boundedScore,
    reason: reasons.join('; '),
  };
}

export function selectDailyProspects(params: {
  candidates: RawB2BProspect[];
  existingNormalizedUrls: Set<string>;
  alreadySelectedToday: number;
  maxPerDay?: number;
  activeKeywords?: string[];
  filters?: DiscoveryFilterConfig;
}): {
  selected: ScoredB2BProspect[];
  duplicatesSkipped: number;
  filteredOut: number;
} {
  const maxPerDay = params.maxPerDay ?? MAX_DAILY_PROSPECTS;
  const remainingSlots = Math.max(0, maxPerDay - Math.max(0, params.alreadySelectedToday));

  if (remainingSlots === 0) {
    return { selected: [], duplicatesSkipped: 0, filteredOut: params.candidates.length };
  }

  const seenInBatch = new Set<string>();
  const scored: ScoredB2BProspect[] = [];
  let duplicatesSkipped = 0;
  let filteredOut = 0;

  for (const candidate of params.candidates) {
    const normalizedUrl = normalizeLinkedInProfileUrl(candidate.linkedinUrl);
    if (!normalizedUrl) {
      filteredOut += 1;
      continue;
    }

    if (params.existingNormalizedUrls.has(normalizedUrl) || seenInBatch.has(normalizedUrl)) {
      duplicatesSkipped += 1;
      continue;
    }

    const evaluation = scoreProspect(candidate, {
      activeKeywords: params.activeKeywords,
      filters: params.filters,
    });
    if (!evaluation.eligible) {
      filteredOut += 1;
      continue;
    }

    seenInBatch.add(normalizedUrl);
    scored.push({
      ...candidate,
      linkedinUrl: normalizedUrl,
      linkedinUrlNormalized: normalizedUrl,
      relevanceScore: evaluation.score,
      selectionReason: evaluation.reason,
      sourceUrl: candidate.sourceUrl || normalizedUrl,
      verificationStatus: candidate.verificationStatus || 'unverified_public_index',
      retrievedAt: candidate.retrievedAt || new Date().toISOString(),
    });
  }

  scored.sort((a, b) => b.relevanceScore - a.relevanceScore);
  return {
    selected: scored.slice(0, remainingSlots),
    duplicatesSkipped,
    filteredOut,
  };
}

function createGoogleCseProvider(apiKey: string, engineId: string): B2BProspectProvider {
  return {
    name: 'google_cse',
    isConfigured: () => Boolean(apiKey && engineId),
    async fetchCandidates(
      keywords: string[],
      _limit: number,
      filters?: DiscoveryFilterConfig
    ): Promise<DiscoveryFetchResult> {
      const queries = buildPublicProfileSearchQueries(keywords, filters, MAX_SEARCH_QUERIES_PER_RUN);
      const candidates: RawB2BProspect[] = [];
      let queriesExecuted = 0;

      for (const q of queries) {
        const params = new URLSearchParams({
          key: apiKey,
          cx: engineId,
          q,
          num: '10',
        });
        const res = await fetch(`https://www.googleapis.com/customsearch/v1?${params.toString()}`);
        queriesExecuted += 1;
        if (!res.ok) {
          throw new Error(`Google Custom Search API failed with status ${res.status}`);
        }
        const data: any = await res.json();
        const items: any[] = Array.isArray(data?.items) ? data.items : [];
        for (const item of items) {
          const parsed = parseSearchResultToProspect({
            title: String(item.title || ''),
            snippet: String(item.snippet || ''),
            link: String(item.link || ''),
            sourceProvider: 'google_cse',
            filters,
            keywords,
          });
          if (parsed) candidates.push(parsed);
        }
      }

      return {
        configured: true,
        provider: 'google_cse',
        candidates,
        queriesExecuted,
      };
    },
  };
}

function createBraveSearchProvider(apiKey: string): B2BProspectProvider {
  return {
    name: 'brave',
    isConfigured: () => Boolean(apiKey),
    async fetchCandidates(
      keywords: string[],
      _limit: number,
      filters?: DiscoveryFilterConfig
    ): Promise<DiscoveryFetchResult> {
      const queries = buildPublicProfileSearchQueries(keywords, filters, MAX_SEARCH_QUERIES_PER_RUN);
      const candidates: RawB2BProspect[] = [];
      let queriesExecuted = 0;

      for (const q of queries) {
        const params = new URLSearchParams({ q, count: '10' });
        const res = await fetch(`https://api.search.brave.com/res/v1/web/search?${params.toString()}`, {
          headers: {
            Accept: 'application/json',
            'X-Subscription-Token': apiKey,
          },
        });
        queriesExecuted += 1;
        if (!res.ok) {
          throw new Error(`Brave Search API failed with status ${res.status}`);
        }
        const data: any = await res.json();
        const items: any[] = Array.isArray(data?.web?.results) ? data.web.results : [];
        for (const item of items) {
          const parsed = parseSearchResultToProspect({
            title: String(item.title || ''),
            snippet: String(item.description || ''),
            link: String(item.url || ''),
            sourceProvider: 'brave',
            filters,
            keywords,
          });
          if (parsed) candidates.push(parsed);
        }
      }

      return {
        configured: true,
        provider: 'brave',
        candidates,
        queriesExecuted,
      };
    },
  };
}

export function resolveDiscoveryProvider(): B2BProspectProvider {
  const searchProvider = (
    process.env.SEARCH_PROVIDER ||
    process.env.LINKEDIN_B2B_PROVIDER ||
    'none'
  )
    .trim()
    .toLowerCase() as DiscoveryProviderName;

  const googleKey = (process.env.GOOGLE_SEARCH_API_KEY || '').trim();
  const googleCx = (process.env.GOOGLE_SEARCH_ENGINE_ID || '').trim();
  const braveKey = (process.env.BRAVE_SEARCH_API_KEY || '').trim();

  if (searchProvider === 'google_cse' && googleKey && googleCx) {
    return createGoogleCseProvider(googleKey, googleCx);
  }
  if (searchProvider === 'brave' && braveKey) {
    return createBraveSearchProvider(braveKey);
  }

  return {
    name: 'none',
    isConfigured: () => false,
    async fetchCandidates(): Promise<DiscoveryFetchResult> {
      return {
        configured: false,
        provider: 'none',
        candidates: [],
        queriesExecuted: 0,
        message:
          'No authorised public search provider is configured. Set SEARCH_PROVIDER=google_cse with GOOGLE_SEARCH_API_KEY and GOOGLE_SEARCH_ENGINE_ID (or SEARCH_PROVIDER=brave with BRAVE_SEARCH_API_KEY).',
      };
    },
  };
}

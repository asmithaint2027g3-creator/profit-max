import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildPublicProfileSearchQueries,
  DEFAULT_DISCOVERY_KEYWORDS,
  DISCOVERY_TIMEZONE,
  getKolkataDateString,
  MAX_DAILY_PROSPECTS,
  MAX_SEARCH_QUERIES_PER_RUN,
  normalizeLinkedInProfileUrl,
  parseSearchResultToProspect,
  resolveDiscoveryProvider,
  scoreProspect,
  selectDailyProspects,
} from '../api/_lib/linkedin-discovery/engine.js';
import type { RawB2BProspect } from '../api/_lib/linkedin-discovery/types.js';
import linkedinGrowthHandler from '../api/_lib/admin-handlers/linkedin-growth.js';

function makeMockCandidate(index: number, overrides: Partial<RawB2BProspect> = {}): RawB2BProspect {
  return {
    name: `Mock Executive ${index}`,
    designation: 'VP of Revenue Operations',
    company: `Enterprise SaaS Corp ${index}`,
    industry: 'Computer Software',
    country: 'India',
    linkedinUrl: `https://www.linkedin.com/in/mock-exec-${index}/?utm_source=test`,
    sourceProvider: 'mock-test',
    keywordsMatched: ['revenue operations', 'gtm', 'b2b saas'],
    ...overrides,
  };
}

function createMockRes() {
  let statusCode = 200;
  let body: any = null;
  const res: any = {
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(payload: any) {
      body = payload;
      return res;
    },
    setHeader() {
      return res;
    },
    end() {
      return res;
    },
  };
  return { res, getStatus: () => statusCode, getBody: () => body };
}

async function runTests() {
  // 1. Daily scheduling & Asia/Kolkata timezone
  assert.equal(DISCOVERY_TIMEZONE, 'Asia/Kolkata');
  const kolkataDate = getKolkataDateString(new Date('2026-12-04T20:00:00Z'));
  assert.equal(kolkataDate, '2026-12-05', '20:00 UTC should map to next calendar day in Asia/Kolkata');

  const vercelConfig = JSON.parse(
    fs.readFileSync(path.resolve('vercel.json'), 'utf8')
  );
  assert.ok(
    Array.isArray(vercelConfig.crons) &&
      vercelConfig.crons.some(
        (c: any) => c.path === '/api/admin/linkedin-growth?action=cron' && c.schedule === '30 3 * * *'
      ),
    'vercel.json must configure daily cron in UTC corresponding to 09:00 Asia/Kolkata'
  );

  // 2. Maximum 10 prospects per day
  const twentyCandidates = Array.from({ length: 20 }, (_, i) => makeMockCandidate(i + 1));
  const fullBatch = selectDailyProspects({
    candidates: twentyCandidates,
    existingNormalizedUrls: new Set(),
    alreadySelectedToday: 0,
  });
  assert.equal(fullBatch.selected.length, MAX_DAILY_PROSPECTS);
  assert.equal(MAX_DAILY_PROSPECTS, 10);

  const partialDay = selectDailyProspects({
    candidates: twentyCandidates,
    existingNormalizedUrls: new Set(),
    alreadySelectedToday: 7,
  });
  assert.equal(partialDay.selected.length, 3, 'Should cap at 10 total for the day when 7 already selected');

  // 3. Prospect scoring & filtering
  const highValue = scoreProspect(makeMockCandidate(100, { designation: 'Chief Revenue Officer' }));
  assert.equal(highValue.eligible, true);
  assert.ok(highValue.score >= 70, `Expected high score, got ${highValue.score}`);
  assert.ok(highValue.reason.length > 0);

  const nonDecisionMaker = scoreProspect(
    makeMockCandidate(101, { designation: 'Software Engineering Intern', keywordsMatched: [] })
  );
  assert.equal(nonDecisionMaker.eligible, false);

  // 4. Duplicate prevention & URL normalization
  assert.equal(
    normalizeLinkedInProfileUrl('https://in.linkedin.com/in/Jane-Doe/?trk=public'),
    'https://www.linkedin.com/in/jane-doe'
  );
  const withDupes = selectDailyProspects({
    candidates: [
      makeMockCandidate(1),
      makeMockCandidate(1, { linkedinUrl: 'https://linkedin.com/in/MOCK-EXEC-1/' }),
      makeMockCandidate(2),
    ],
    existingNormalizedUrls: new Set(['https://www.linkedin.com/in/mock-exec-2']),
    alreadySelectedToday: 0,
  });
  assert.equal(withDupes.selected.length, 1);
  assert.equal(withDupes.duplicatesSkipped, 2);

  // 5. Rejected prospect exclusion (stored in existingNormalizedUrls)
  const rejectedUrl = normalizeLinkedInProfileUrl('https://www.linkedin.com/in/rejected-lead')!;
  const afterRejection = selectDailyProspects({
    candidates: [makeMockCandidate(99, { linkedinUrl: rejectedUrl })],
    existingNormalizedUrls: new Set([rejectedUrl]),
    alreadySelectedToday: 0,
  });
  assert.equal(afterRejection.selected.length, 0);
  assert.equal(afterRejection.duplicatesSkipped, 1);

  // 6. Unconfigured external B2B provider never fabricates prospects
  const prevProvider = process.env.LINKEDIN_B2B_PROVIDER;
  const prevKey = process.env.B2B_DISCOVERY_API_KEY;
  delete process.env.LINKEDIN_B2B_PROVIDER;
  delete process.env.B2B_DISCOVERY_API_KEY;
  const unconfigured = resolveDiscoveryProvider();
  assert.equal(unconfigured.isConfigured(), false);
  const emptyFetch = await unconfigured.fetchCandidates(['revops'], 10);
  assert.equal(emptyFetch.configured, false);
  assert.equal(emptyFetch.candidates.length, 0);
  if (prevProvider) process.env.LINKEDIN_B2B_PROVIDER = prevProvider;
  if (prevKey) process.env.B2B_DISCOVERY_API_KEY = prevKey;

  // 7. Cron auth & Admin RBAC enforcement
  const prevCronSecret = process.env.CRON_SECRET;
  process.env.CRON_SECRET = 'test-cron-secret';
  const unauthCron = createMockRes();
  await linkedinGrowthHandler(
    { method: 'GET', query: { action: 'cron' }, headers: {} } as any,
    unauthCron.res
  );
  assert.equal(unauthCron.getStatus(), 401);

  const unauthAdmin = createMockRes();
  await linkedinGrowthHandler(
    { method: 'GET', query: {}, headers: {} } as any,
    unauthAdmin.res
  );
  assert.equal(unauthAdmin.getStatus(), 401, 'Admin endpoint must reject unauthenticated requests');

  // 8. Verify no Playwright/Selenium or LinkedIn scraping/automation in LinkedIn growth files
  const filesToScan = [
    'api/_lib/linkedin-discovery/engine.ts',
    'api/_lib/admin-handlers/linkedin-growth.ts',
    'src/app/pages/admin/LinkedInGrowthPanel.tsx',
  ];
  for (const relPath of filesToScan) {
    const content = fs.readFileSync(path.resolve(relPath), 'utf8').toLowerCase();
    assert.ok(!content.includes('playwright'), `${relPath} must not reference playwright`);
    assert.ok(!content.includes('selenium'), `${relPath} must not reference selenium`);
    assert.ok(!content.includes('puppeteer'), `${relPath} must not reference puppeteer`);
  }

  if (prevCronSecret) process.env.CRON_SECRET = prevCronSecret;
  else delete process.env.CRON_SECRET;

  // 9. Keyword-based query building & non-fabricating search result parsing
  assert.equal(DEFAULT_DISCOVERY_KEYWORDS.length, 10);
  const queries = buildPublicProfileSearchQueries(
    DEFAULT_DISCOVERY_KEYWORDS,
    {
      countries: ['India', 'United States'],
      industries: ['SaaS'],
      designations: [],
      companyName: '',
      businessKeywords: ['Revenue Operations'],
    },
    MAX_SEARCH_QUERIES_PER_RUN
  );
  assert.ok(queries.length >= 1 && queries.length <= MAX_SEARCH_QUERIES_PER_RUN);
  assert.ok(queries[0].includes('site:linkedin.com/in/'));
  assert.ok(queries[0].includes('"India"'));
  assert.ok(queries[0].includes('"SaaS"'));

  const nonProfile = parseSearchResultToProspect({
    title: 'ProfitMachines | LinkedIn',
    snippet: 'Company page',
    link: 'https://www.linkedin.com/company/96030191/',
    sourceProvider: 'google_cse',
  });
  assert.equal(nonProfile, null, 'Company URLs must not be treated as member profiles');

  const validIndexed = parseSearchResultToProspect({
    title: 'Aarav Sharma - Business Development Director - Acme SaaS | LinkedIn',
    snippet: 'Leading B2B SaaS revenue growth in India.',
    link: 'https://in.linkedin.com/in/aarav-sharma-bd/?trk=public',
    sourceProvider: 'google_cse',
    keywords: ['Business Development Director'],
  });
  assert.ok(validIndexed !== null);
  assert.equal(validIndexed!.name, 'Aarav Sharma');
  assert.equal(validIndexed!.designation, 'Business Development Director');
  assert.equal(validIndexed!.company, 'Acme SaaS');
  assert.equal(validIndexed!.verificationStatus, 'unverified_public_index');
  assert.equal(validIndexed!.sourceUrl, 'https://in.linkedin.com/in/aarav-sharma-bd/?trk=public');

  const missingCompany = parseSearchResultToProspect({
    title: 'Priya Nair - Sales Director | LinkedIn',
    snippet: 'Enterprise sales leader.',
    link: 'https://www.linkedin.com/in/priya-nair-sales',
    sourceProvider: 'google_cse',
    keywords: ['Sales Director'],
  });
  assert.ok(missingCompany !== null);
  assert.equal(missingCompany!.company, 'Unavailable', 'Must never fabricate missing company');

  console.log('=== ALL LINKEDIN PAGE GROWTH TESTS PASSED ===');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});

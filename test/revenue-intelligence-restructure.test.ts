import assert from 'node:assert/strict';
import {
  ALL_VALID_ROUTE_IDS,
  findRouteLabel,
  findSectionForRoute,
  REVENUE_INTELLIGENCE_SECTIONS,
} from '../apps/customer/src/lib/navigationSchema';
import {
  DEFAULT_SHARED_DOMAIN_FILTERS,
  evaluateDomainIntelligence,
} from '../apps/customer/src/lib/domainFilterEngine';

function runTest(name: string, fn: () => void) {
  fn();
  console.log(`PASS: ${name}`);
}

runTest('Sidebar schema defines all required expandable sections and Integration Centre 5 submenus', () => {
  const sectionIds = REVENUE_INTELLIGENCE_SECTIONS.map((s) => s.id);
  for (const required of [
    'overview',
    'crm',
    'marketing',
    'ads',
    'customer-intel',
    'revenue-profit',
    'ai-insights',
    'integrations',
    'workspace-tools',
    'admin-ops',
  ]) {
    assert.ok(sectionIds.includes(required), `Missing section: ${required}`);
  }

  const integrationsSection = REVENUE_INTELLIGENCE_SECTIONS.find((s) => s.id === 'integrations');
  assert.ok(integrationsSection);
  assert.equal(integrationsSection.items.length, 5);
  assert.deepEqual(
    integrationsSection.items.map((i) => i.id),
    [
      'integrations/crm',
      'integrations/marketing',
      'integrations/ads-social',
      'integrations/google-sheets',
      'integrations/sync-quality',
    ]
  );

  // Every submenu route must be in ALL_VALID_ROUTE_IDS and resolve back to its owning section
  for (const section of REVENUE_INTELLIGENCE_SECTIONS) {
    if (section.directTab) {
      assert.ok(ALL_VALID_ROUTE_IDS.has(section.directTab));
      assert.equal(findSectionForRoute(section.directTab), section.id);
    }
    for (const item of section.items) {
      assert.ok(ALL_VALID_ROUTE_IDS.has(item.id), `Route missing from ALL_VALID_ROUTE_IDS: ${item.id}`);
      assert.equal(findSectionForRoute(item.id), section.id, `Route ${item.id} resolved to wrong section`);
      assert.ok(findRouteLabel(item.id).includes(item.label));
    }
  }
});

runTest('CRM evaluation respects salesOwner, leadSource, dealStage, dealStatus and excludes deleted rows', () => {
  const standardEntities = [
    {
      id: 'opp-1',
      provider: 'google_sheets',
      entityType: 'opportunities',
      reportingPeriod: 'November 2026',
      payload: {
        event_date: '2026-11-10',
        owner_name: 'Alice',
        lead_source: 'Organic',
        opportunity_stage: 'Proposal',
        closed_status: 'open',
        deal_value: 20000,
      },
    },
    {
      id: 'opp-2',
      provider: 'google_sheets',
      entityType: 'opportunities',
      reportingPeriod: 'November 2026',
      payload: {
        event_date: '2026-11-12',
        owner_name: 'Bob',
        lead_source: 'Paid',
        opportunity_stage: 'Closed Won',
        closed_status: 'won',
        deal_value: 40000,
      },
    },
    {
      id: 'opp-3',
      provider: 'google_sheets',
      entityType: 'opportunities',
      reportingPeriod: 'November 2026',
      payload: {
        event_date: '2026-11-15',
        owner_name: 'Bob',
        lead_source: 'Paid',
        opportunity_stage: 'Closed Lost',
        closed_status: 'lost',
        deal_value: 10000,
      },
    },
    {
      id: 'opp-deleted',
      provider: 'google_sheets',
      entityType: 'opportunities',
      reportingPeriod: 'November 2026',
      payload: {
        event_date: '2026-11-18',
        owner_name: 'Alice',
        closed_status: 'won',
        deal_value: 999999,
        is_deleted: true,
      },
    },
  ];

  const baseEval = evaluateDomainIntelligence({
    manualHistory: [{ reportingPeriod: 'November 2026', metrics: { cycleDays: 30 } }],
    velocityHistory: [],
    standardEntities,
    domain: 'crm',
    filters: {
      ...DEFAULT_SHARED_DOMAIN_FILTERS,
      dateFilter: { preset: 'all_time', customStart: '', customEnd: '' },
    },
  });

  // Deleted record excluded
  assert.equal(baseEval.matchingEntities.length, 3);
  assert.equal(baseEval.crm.openOpportunities, 1);
  assert.equal(baseEval.crm.openPipelineValue, 20000);
  assert.equal(baseEval.crm.wonDeals, 1);
  assert.equal(baseEval.crm.lostDeals, 1);
  assert.equal(baseEval.crm.winRate, 50);
  assert.equal(baseEval.crm.lossRate, 50);

  // Filter by salesOwner = Alice
  const aliceEval = evaluateDomainIntelligence({
    manualHistory: [],
    velocityHistory: [],
    standardEntities,
    domain: 'crm',
    filters: {
      ...DEFAULT_SHARED_DOMAIN_FILTERS,
      dateFilter: { preset: 'all_time', customStart: '', customEnd: '' },
      salesOwner: 'Alice',
    },
  });
  assert.equal(aliceEval.matchingEntities.length, 1);
  assert.equal(aliceEval.matchingEntities[0].id, 'opp-1');

  // Filter by leadSource = Paid & dealStatus = won
  const paidWonEval = evaluateDomainIntelligence({
    manualHistory: [],
    velocityHistory: [],
    standardEntities,
    domain: 'crm',
    filters: {
      ...DEFAULT_SHARED_DOMAIN_FILTERS,
      dateFilter: { preset: 'all_time', customStart: '', customEnd: '' },
      leadSource: 'Paid',
      dealStatus: 'won',
    },
  });
  assert.equal(paidWonEval.matchingEntities.length, 1);
  assert.equal(paidWonEval.matchingEntities[0].id, 'opp-2');

  // Filter by dealStage = Proposal
  const stageEval = evaluateDomainIntelligence({
    manualHistory: [],
    velocityHistory: [],
    standardEntities,
    domain: 'crm',
    filters: {
      ...DEFAULT_SHARED_DOMAIN_FILTERS,
      dateFilter: { preset: 'all_time', customStart: '', customEnd: '' },
      dealStage: 'Proposal',
    },
  });
  assert.equal(stageEval.matchingEntities.length, 1);
  assert.equal(stageEval.matchingEntities[0].id, 'opp-1');
});

runTest('Sales Velocity uses exact formula: (Opportunities * Avg Deal Value * (Win Rate / 100)) / Avg Sales Cycle', () => {
  const result = evaluateDomainIntelligence({
    manualHistory: [
      {
        reportingPeriod: 'November 2026',
        metrics: { acv: 10000, cycleDays: 25 },
      },
    ],
    velocityHistory: [],
    standardEntities: [
      {
        id: 'o1',
        provider: 'google_sheets',
        entityType: 'opportunities',
        reportingPeriod: 'November 2026',
        payload: { event_date: '2026-11-05', closed_status: 'open', deal_value: 10000 },
      },
      {
        id: 'o2',
        provider: 'google_sheets',
        entityType: 'opportunities',
        reportingPeriod: 'November 2026',
        payload: { event_date: '2026-11-06', closed_status: 'open', deal_value: 10000 },
      },
      {
        id: 'o3',
        provider: 'google_sheets',
        entityType: 'opportunities',
        reportingPeriod: 'November 2026',
        payload: { event_date: '2026-11-07', closed_status: 'won', deal_value: 10000 },
      },
      {
        id: 'o4',
        provider: 'google_sheets',
        entityType: 'opportunities',
        reportingPeriod: 'November 2026',
        payload: { event_date: '2026-11-08', closed_status: 'lost', deal_value: 10000 },
      },
    ],
    domain: 'crm',
    filters: {
      ...DEFAULT_SHARED_DOMAIN_FILTERS,
      dateFilter: { preset: 'all_time', customStart: '', customEnd: '' },
    },
  });

  // openOpportunities = 2, avgDealValue = 10000, winRate = 50%, avgSalesCycle = 25
  // (2 * 10000 * 0.5) / 25 = 400
  assert.equal(result.crm.openOpportunities, 2);
  assert.equal(result.crm.avgDealValue, 10000);
  assert.equal(result.crm.winRate, 50);
  assert.equal(result.crm.avgSalesCycle, 25);
  assert.equal(result.crm.salesVelocity, 400);
});

runTest('Marketing and Ads filters narrow entities by trafficSource, landingPage, campaign, and date window', () => {
  const trafficEntities = [
    {
      id: 'web-1',
      provider: 'google_sheets',
      entityType: 'website_analytics',
      reportingPeriod: 'October 2026',
      payload: {
        event_date: '2026-10-15',
        landing_page: '/pricing',
        organic_visitors: 500,
        paid_visitors: 0,
      },
    },
    {
      id: 'web-2',
      provider: 'google_sheets',
      entityType: 'website_analytics',
      reportingPeriod: 'November 2026',
      payload: {
        event_date: '2026-11-15',
        landing_page: '/demo',
        organic_visitors: 0,
        paid_visitors: 300,
      },
    },
  ];

  const mktEval = evaluateDomainIntelligence({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: trafficEntities,
    domain: 'marketing',
    filters: {
      ...DEFAULT_SHARED_DOMAIN_FILTERS,
      dateFilter: { preset: 'all_time', customStart: '', customEnd: '' },
      trafficSource: 'organic',
      landingPage: '/pricing',
    },
  });
  assert.equal(mktEval.matchingEntities.length, 1);
  assert.equal(mktEval.matchingEntities[0].id, 'web-1');

  const dateFiltered = evaluateDomainIntelligence({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: trafficEntities,
    domain: 'marketing',
    filters: {
      ...DEFAULT_SHARED_DOMAIN_FILTERS,
      dateFilter: { preset: 'custom', customStart: '2026-11-01', customEnd: '2026-11-30' },
    },
  });
  assert.equal(dateFiltered.matchingEntities.length, 1);
  assert.equal(dateFiltered.matchingEntities[0].id, 'web-2');

  const adsEntities = [
    {
      id: 'ad-1',
      provider: 'google_sheets',
      entityType: 'marketing_campaigns',
      reportingPeriod: 'November 2026',
      payload: { event_date: '2026-11-05', channel: 'Meta', campaign_name: 'Q4 Retargeting' },
    },
    {
      id: 'ad-2',
      provider: 'google_sheets',
      entityType: 'marketing_campaigns',
      reportingPeriod: 'November 2026',
      payload: { event_date: '2026-11-06', channel: 'Google', campaign_name: 'Brand Search' },
    },
  ];
  const adsEval = evaluateDomainIntelligence({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: adsEntities,
    domain: 'ads',
    filters: {
      ...DEFAULT_SHARED_DOMAIN_FILTERS,
      dateFilter: { preset: 'all_time', customStart: '', customEnd: '' },
      campaign: 'Brand Search',
    },
  });
  assert.equal(adsEval.matchingEntities.length, 1);
  assert.equal(adsEval.matchingEntities[0].id, 'ad-2');
});

runTest('Missing data remains null and is never coerced to zero', () => {
  const emptyEval = evaluateDomainIntelligence({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: [],
    domain: 'crm',
    filters: {
      ...DEFAULT_SHARED_DOMAIN_FILTERS,
      dateFilter: { preset: 'all_time', customStart: '', customEnd: '' },
    },
  });
  assert.equal(emptyEval.crm.totalLeads, null);
  assert.equal(emptyEval.crm.qualifiedLeads, null);
  assert.equal(emptyEval.crm.leadConversionRate, null);
  assert.equal(emptyEval.crm.openOpportunities, null);
  assert.equal(emptyEval.crm.openPipelineValue, null);
  assert.equal(emptyEval.crm.wonDeals, null);
  assert.equal(emptyEval.crm.lostDeals, null);
  assert.equal(emptyEval.crm.winRate, null);
  assert.equal(emptyEval.crm.lossRate, null);
  assert.equal(emptyEval.crm.avgDealValue, null);
  assert.equal(emptyEval.crm.avgSalesCycle, null);
  assert.equal(emptyEval.crm.salesVelocity, null);
});

runTest('dataSource filter isolates provider records and excludes manual history when non-manual selected', () => {
  const result = evaluateDomainIntelligence({
    manualHistory: [{ reportingPeriod: 'November 2026', metrics: { totalRevenue: 50000, cycleDays: 20 } }],
    velocityHistory: [],
    standardEntities: [
      {
        id: 'z-1',
        provider: 'zoho_crm',
        entityType: 'opportunities',
        reportingPeriod: 'November 2026',
        payload: { event_date: '2026-11-10', closed_status: 'open', deal_value: 15000 },
      },
      {
        id: 'g-1',
        provider: 'google_sheets',
        entityType: 'opportunities',
        reportingPeriod: 'November 2026',
        payload: { event_date: '2026-11-11', closed_status: 'open', deal_value: 25000 },
      },
    ],
    domain: 'crm',
    filters: {
      ...DEFAULT_SHARED_DOMAIN_FILTERS,
      dateFilter: { preset: 'all_time', customStart: '', customEnd: '' },
      dataSource: 'zoho_crm',
    },
  });
  assert.equal(result.matchingEntities.length, 1);
  assert.equal(result.matchingEntities[0].id, 'z-1');
  assert.equal(result.crm.avgSalesCycle, null);
});

console.log('\nAll Revenue Intelligence restructure tests passed.');

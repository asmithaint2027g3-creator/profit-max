import assert from 'node:assert/strict';
import {
  buildRoleDashboardPayload,
  EXECUTIVE_ROLE_SPECS,
  resolveAuthorizedExecutiveRoles,
} from '../api/_lib/customer-handlers/roleDashboards';
import { detectStatisticalAnomalies } from '../apps/customer/src/lib/anomalyDetectionEngine';
import { computeSignupCohortRetention } from '../apps/customer/src/lib/cohortRetentionEngine';
import {
  DEFAULT_SHARED_DOMAIN_FILTERS,
  evaluateDomainIntelligence,
} from '../apps/customer/src/lib/domainFilterEngine';

async function runTest(name: string, fn: () => Promise<void> | void) {
  await fn();
  console.log(`PASS: ${name}`);
}

async function main() {
  await runTest('CRM response time, follow-up SLA, qualification/disqualification, stage history, loss reasons & geo/team filters', () => {
    const entities = [
      {
        id: 'l-1',
        entityType: 'leads',
        provider: 'zoho_crm',
        providerRecordId: 'l-1',
        sourceTimestamp: '2026-12-01T09:00:00Z',
        payload: {
          lead_id: 'l-1',
          lead_source: 'Organic Search',
          lead_status: 'SQL Qualified',
          owner_name: 'Aarav',
          team: 'Enterprise',
          country: 'India',
          state: 'Karnataka',
          city: 'Bengaluru',
          created_at: '2026-12-01T09:00:00Z',
          first_contacted_at: '2026-12-01T11:00:00Z', // 2h
        },
      },
      {
        id: 'l-2',
        entityType: 'leads',
        provider: 'zoho_crm',
        providerRecordId: 'l-2',
        sourceTimestamp: '2026-12-02T09:00:00Z',
        payload: {
          lead_id: 'l-2',
          lead_source: 'Paid Search',
          lead_status: 'Disqualified',
          disqualification_reason: 'No budget',
          owner_name: 'Priya',
          team: 'SMB',
          country: 'India',
          state: 'Maharashtra',
          city: 'Mumbai',
          created_at: '2026-12-02T09:00:00Z',
          first_contacted_at: '2026-12-03T15:00:00Z', // 30h
        },
      },
      {
        id: 'l-3',
        entityType: 'leads',
        provider: 'zoho_crm',
        providerRecordId: 'l-3',
        sourceTimestamp: '2026-12-03T09:00:00Z',
        payload: {
          lead_id: 'l-3',
          lead_source: 'Organic Search',
          lead_status: 'Unknown',
          owner_name: 'Aarav',
          team: 'Enterprise',
          country: 'USA',
          state: 'California',
          city: 'San Francisco',
          created_at: '2026-12-03T09:00:00Z',
          // Missing first_contacted_at -> must NOT be counted as 0h
        },
      },
      {
        id: 'act-1',
        entityType: 'activities',
        provider: 'zoho_crm',
        providerRecordId: 'act-1',
        sourceTimestamp: '2026-12-01T10:00:00Z',
        payload: {
          lead_id: 'l-1',
          owner_name: 'Aarav',
          team: 'Enterprise',
          activity_status: 'completed',
          due_at: '2026-12-01T15:00:00Z',
          created_at: '2026-12-01T10:00:00Z',
          completed_at: '2026-12-01T12:00:00Z',
        },
      },
      {
        id: 'act-2',
        entityType: 'activities',
        provider: 'zoho_crm',
        providerRecordId: 'act-2',
        sourceTimestamp: '2026-12-02T10:00:00Z',
        payload: {
          lead_id: 'l-2',
          owner_name: 'Priya',
          team: 'SMB',
          activity_status: 'overdue',
          due_at: '2026-12-03T10:00:00Z',
        },
      },
      {
        id: 'opp-1',
        entityType: 'opportunities',
        provider: 'zoho_crm',
        providerRecordId: 'opp-1',
        sourceTimestamp: '2026-12-05T00:00:00Z',
        payload: {
          opportunity_id: 'opp-1',
          lead_source: 'Organic Search',
          owner_name: 'Aarav',
          team: 'Enterprise',
          country: 'India',
          state: 'Karnataka',
          city: 'Bengaluru',
          opportunity_stage: 'Closed Lost',
          closed_status: 'lost',
          loss_reason: 'Competitor pricing',
          deal_value: 50000,
          expected_close_date: '2026-12-10',
          actual_close_date: '2026-12-14',
          stage_history: [
            { stage: 'Discovery', stage_entered_at: '2026-12-01T00:00:00Z', stage_exited_at: '2026-12-04T00:00:00Z' },
          ],
        },
      },
    ];

    const evalRes = evaluateDomainIntelligence({
      manualHistory: [],
      velocityHistory: [],
      standardEntities: entities,
      domain: 'crm',
      filters: {
        ...DEFAULT_SHARED_DOMAIN_FILTERS,
        dateFilter: { preset: 'all_time', customStart: '', customEnd: '' },
      },
      now: new Date('2026-12-16T00:00:00Z'),
    });

    // Response time: (2h + 30h) / 2 = 16h; l-3 excluded from avg
    assert.equal(evalRes.crm.responseTime.leadsWithResponse, 2);
    assert.equal(evalRes.crm.responseTime.leadsWithoutResponse, 1);
    assert.equal(evalRes.crm.responseTime.avgHours, 16);
    assert.equal(evalRes.crm.responseTime.withinSlaPct, 50);

    // Follow-up SLA
    assert.equal(evalRes.crm.followUpSla.dueCount, 2);
    assert.equal(evalRes.crm.followUpSla.completedCount, 1);
    assert.equal(evalRes.crm.followUpSla.overdueCount, 1);
    assert.equal(evalRes.crm.followUpSla.completionRatePct, 50);
    assert.equal(evalRes.crm.followUpSla.leadsWithoutFollowUp, 1);

    // Qualification & Disqualification (Unknown l-3 excluded from eligible)
    assert.equal(evalRes.crm.qualification.eligibleCount, 2);
    assert.equal(evalRes.crm.qualification.disqualifiedCount, 1);
    assert.equal(evalRes.crm.qualification.disqualificationRatePct, 50);
    assert.equal(evalRes.crm.qualification.disqualificationReasons[0]?.reason, 'No budget');

    // Stage history & Loss analysis
    assert.equal(evalRes.crm.stageHistory.hasStageHistory, true);
    assert.equal(evalRes.crm.stageHistory.avgTimeByStage[0]?.avgDays, 3);
    assert.equal(evalRes.crm.stageHistory.closeDateSlippageCount, 1);
    assert.equal(evalRes.crm.lossAnalysis.lostCount, 1);
    assert.equal(evalRes.crm.lossAnalysis.lossReasons[0]?.reason, 'Competitor pricing');

    // State, City & Team filters
    const blrEval = evaluateDomainIntelligence({
      manualHistory: [],
      velocityHistory: [],
      standardEntities: entities,
      domain: 'crm',
      filters: {
        ...DEFAULT_SHARED_DOMAIN_FILTERS,
        dateFilter: { preset: 'all_time', customStart: '', customEnd: '' },
        state: 'Karnataka',
        city: 'Bengaluru',
        team: 'Enterprise',
      },
      now: new Date('2026-12-16T00:00:00Z'),
    });
    assert.equal(blrEval.crm.totalLeads, 1);
    assert.equal(blrEval.crm.lostDeals, 1);
  });

  await runTest('True signup-month cohort retention computes M0/M1/M3 and never fakes missing signup_date', () => {
    const empty = computeSignupCohortRetention([
      { id: 'a1', entityType: 'accounts', payload: { account_name: 'No Date Co' } },
    ]);
    assert.equal(empty.hasTrueCohortData, false);
    assert.equal(empty.month1RetentionPct, null);

    const cohorts = computeSignupCohortRetention(
      [
        { id: 'c1', entityType: 'customers', payload: { signup_date: '2026-08-05' } },
        { id: 'c2', entityType: 'customers', payload: { signup_date: '2026-08-12', churn_date: '2026-09-20' } },
        { id: 'c3', entityType: 'customers', payload: { signup_date: '2026-09-10' } },
      ],
      new Date('2026-12-16T00:00:00Z')
    );
    assert.equal(cohorts.hasTrueCohortData, true);
    assert.equal(cohorts.cohortsCount, 2);
    // 2026-08: M+0 = 100%, M+1 (churned in 2026-09 = offset 1, so churnOffset > 1 is false -> 1/2 retained = 50%)
    const augM1 = cohorts.cells.find((c) => c.cohortMonth === '2026-08' && c.monthOffset === 1);
    assert.equal(augM1?.retentionPct, 50);
  });

  await runTest('All 10 role dashboards exist and enforce RBAC', async () => {
    assert.equal(Object.keys(EXECUTIVE_ROLE_SPECS).length, 10);
    const adminRoles = resolveAuthorizedExecutiveRoles('ADMIN');
    assert.equal(adminRoles.allowedRoles.length, 10);

    const denied = await buildRoleDashboardPayload({
      tenantId: 't-1',
      platformRole: 'CONTENT_MANAGER',
      requestedRole: 'cfo',
    });
    assert.equal(denied.authorized, false);

    const analystOk = await buildRoleDashboardPayload({
      tenantId: 't-1',
      platformRole: 'ANALYST',
      requestedRole: 'business_analyst',
      manualMetrics: { totalRevenue: 500000, grossMargin: 60 },
    });
    assert.equal(analystOk.authorized, true);
    if (analystOk.authorized) {
      assert.equal(analystOk.activeRole, 'business_analyst');
      assert.ok(analystOk.kpis.length >= 4);
    }
  });

  await runTest('Statistical anomaly detection flags spikes and returns empty on insufficient history', () => {
    assert.equal(detectStatisticalAnomalies({ manualHistory: [{ metrics: { totalRevenue: 100 } }] }).length, 0);

    const anomalies = detectStatisticalAnomalies({
      manualHistory: [
        { reportingPeriod: 'Aug', metrics: { totalRevenue: 100000, monthlyChurn: 2.0 } },
        { reportingPeriod: 'Sep', metrics: { totalRevenue: 102000, monthlyChurn: 2.1 } },
        { reportingPeriod: 'Oct', metrics: { totalRevenue: 99000, monthlyChurn: 1.9 } },
        { reportingPeriod: 'Nov', metrics: { totalRevenue: 101000, monthlyChurn: 2.0 } },
        { reportingPeriod: 'Dec', metrics: { totalRevenue: 185000, monthlyChurn: 5.5 } },
      ],
    });
    assert.ok(anomalies.some((a) => a.metricId === 'totalRevenue'));
    assert.ok(anomalies.some((a) => a.metricId === 'monthlyChurn'));
  });

  await runTest('Lead status filter and multi-level Country/State/City geo hierarchy work accurately', async () => {
    const { generateVihanaDemoDataset } = await import('../apps/customer/src/lib/vihanaDemoGenerator');
    const demo = generateVihanaDemoDataset('Vihaana_V', 20261215, '2026-12-17');
    assert.ok(demo, 'Expected Vihana demo dataset to be generated');
    const fullEval = evaluateDomainIntelligence({
      manualHistory: demo.manualHistory,
      velocityHistory: demo.velocityHistory,
      standardEntities: demo.standardEntities,
      filters: { ...DEFAULT_SHARED_DOMAIN_FILTERS, dateFilter: { ...DEFAULT_SHARED_DOMAIN_FILTERS.dateFilter, preset: 'all_time' } },
      domain: 'crm',
      now: new Date('2026-12-17T12:00:00Z'),
    });
    const indiaCities = new Set(fullEval.crm.geoBreakdown.filter((g) => g.country === 'India').map((g) => g.city));
    assert.ok(indiaCities.size >= 2, `Expected multiple Indian cities in geoBreakdown, got ${Array.from(indiaCities).join(', ')}`);

    assert.ok(fullEval.options.leadStatuses.length >= 2, 'Expected multiple leadStatuses options');
    const targetStatus = fullEval.options.leadStatuses[0];
    const filteredEval = evaluateDomainIntelligence({
      manualHistory: demo.manualHistory,
      velocityHistory: demo.velocityHistory,
      standardEntities: demo.standardEntities,
      filters: {
        ...DEFAULT_SHARED_DOMAIN_FILTERS,
        dateFilter: { ...DEFAULT_SHARED_DOMAIN_FILTERS.dateFilter, preset: 'all_time' },
        leadStatus: targetStatus,
      },
      domain: 'crm',
      now: new Date('2026-12-17T12:00:00Z'),
    });
    const leadEntities = filteredEval.matchingEntities.filter((e) => e.entityType === 'leads');
    assert.ok(leadEntities.length > 0 && leadEntities.every((e) => e.payload?.lead_status === targetStatus));
  });

  console.log('\nAll Master Completion tests passed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

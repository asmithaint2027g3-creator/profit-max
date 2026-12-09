import assert from 'node:assert/strict';
import { executeCalculation } from '../api/_lib/calculation-engine/index.js';
import { parseVelocitySpreadsheet } from '../api/_lib/customer-handlers/velocityParser.js';

function run() {
  console.log('=== FIVE VELOCITY METRICS TEST SUITE ===');

  // 1. Standard calculation across all 5 Velocity Metrics
  const res = executeCalculation({
    tenantId: 'tenant-1',
    engineKind: 'revenue_intelligence',
    toolOrModelId: 'rev-velocity-05',
    inputSource: 'manual',
    inputData: {
      reportingPeriod: '2026-Q4',
      previousVisitors: 10000,
      currentVisitors: 12500, // +25.0%
      previousLeads: 400,
      currentLeads: 520, // +30.0%
      previousMqls: 160,
      currentMqls: 210, // +31.25%
      previousSqls: 60,
      currentSqls: 84, // +40.0%
      qualifiedOpportunities: 40,
      winRatePct: 25,
      avgDealValue: 30000,
      avgSalesCycleDays: 30, // (40 * 0.25 * 30000) / 30 = $10,000/day
    },
  });

  assert.equal(res.executionStatus, 'COMPLETED');
  const extra = res.calculationResult?.extra as any;
  assert.equal(extra.cards[0].growthPct, 25);
  assert.equal(extra.cards[1].growthPct, 30);
  assert.equal(extra.cards[2].growthPct, 31.25);
  assert.equal(extra.cards[3].growthPct, 40);
  assert.equal(extra.cards[4].currentValue, 10000);
  assert.equal(extra.conversions.leadToMqlPct, 40.38); // 210/520 = 40.3846
  assert.equal(extra.conversions.mqlToSqlPct, 40); // 84/210 = 40.0
  assert.equal(extra.conversions.sqlToOpportunityPct, 47.62); // 40/84 = 47.619
  console.log('  ✓ All 5 Velocity Metrics & Funnel Conversions');

  // 2. Zero previous-period value handling (no division by zero or misleading %)
  const zeroPrev = executeCalculation({
    tenantId: 'tenant-1',
    engineKind: 'revenue_intelligence',
    toolOrModelId: 'rev-velocity-05',
    inputData: {
      reportingPeriod: '2026-Q1',
      previousVisitors: 0,
      currentVisitors: 500,
    },
  });
  assert.equal(zeroPrev.executionStatus, 'COMPLETED');
  const zCard = (zeroPrev.calculationResult?.extra as any).cards[0];
  assert.equal(zCard.growthPct, null);
  assert.equal(zCard.formattedGrowth, 'N/A (0 baseline)');
  console.log('  ✓ Zero previous-period baseline handled safely');

  // 3. Invalid inputs (winRatePct > 100, cycleDays < 1, negative visitors)
  const bad = executeCalculation({
    tenantId: 'tenant-1',
    engineKind: 'revenue_intelligence',
    toolOrModelId: 'rev-velocity-05',
    inputData: {
      reportingPeriod: '2026-Q1',
      previousVisitors: -5,
      winRatePct: 120,
      avgSalesCycleDays: 0,
    },
  });
  assert.equal(bad.executionStatus, 'VALIDATION_ERROR');
  assert.equal(bad.validationResult.issues.length, 3);
  console.log('  ✓ Validation guards (negative, >100% win rate, 0 cycle days)');

  // 4. CSV upload preview: valid row, invalid number, and duplicate period rejection
  const csv = [
    'reporting_period,previous_visitors,current_visitors,previous_leads,current_leads,win_rate_pct',
    '2026-Q3,8000,10000,300,400,25',
    '2026-Q3,8000,10000,300,400,25',
    '2026-Q4,abc,12000,400,500,110',
  ].join('\n');

  const preview = parseVelocitySpreadsheet({
    filename: 'velocity.csv',
    buffer: Buffer.from(csv, 'utf8'),
    existingPeriods: ['2026-Q2'],
  });
  assert.equal(preview.validRowCount, 1);
  assert.equal(preview.invalidRowCount, 2);
  assert.ok(preview.duplicatePeriods.includes('2026-Q3'));
  console.log('  ✓ CSV upload validation & duplicate-period guard');

  console.log('=== ALL FIVE VELOCITY TESTS PASSED ===');
}

run();

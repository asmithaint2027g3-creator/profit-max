import assert from 'node:assert/strict';
import {
  DEFAULT_REPORTING_FILTER,
  filterRecordsByWindow,
  resolveRecordBounds,
  resolveReportingWindow,
} from '../apps/customer/src/lib/reportingPeriod.js';

function run() {
  console.log('=== GLOBAL REPORTING PERIOD FILTER TEST SUITE ===');

  const fixedNow = new Date(2026, 11, 10); // Dec 10, 2026

  // 1. All 8 presets resolve exact start/end dates & MTD/QTD/YTD partial flags
  const mtd = resolveReportingWindow({ preset: 'this_month', customStart: '', customEnd: '' }, fixedNow);
  assert.equal(mtd.startDate, '2026-12-01');
  assert.equal(mtd.endDate, '2026-12-10');
  assert.equal(mtd.isPartial, true);
  assert.equal(mtd.partialTag, 'MTD');
  assert.equal(mtd.previousStartDate, '2026-11-01');
  assert.equal(mtd.previousEndDate, '2026-11-10');

  const lastMonth = resolveReportingWindow({ preset: 'last_month', customStart: '', customEnd: '' }, fixedNow);
  assert.equal(lastMonth.startDate, '2026-11-01');
  assert.equal(lastMonth.endDate, '2026-11-30');
  assert.equal(lastMonth.isPartial, false);
  assert.equal(lastMonth.previousStartDate, '2026-10-01');
  assert.equal(lastMonth.previousEndDate, '2026-10-31');

  const qtd = resolveReportingWindow({ preset: 'this_quarter', customStart: '', customEnd: '' }, fixedNow);
  assert.equal(qtd.startDate, '2026-10-01');
  assert.equal(qtd.endDate, '2026-12-10');
  assert.equal(qtd.isPartial, true);
  assert.equal(qtd.partialTag, 'QTD');

  const lastQ = resolveReportingWindow({ preset: 'last_quarter', customStart: '', customEnd: '' }, fixedNow);
  assert.equal(lastQ.startDate, '2026-07-01');
  assert.equal(lastQ.endDate, '2026-09-30');

  const ytd = resolveReportingWindow({ preset: 'ytd', customStart: '', customEnd: '' }, fixedNow);
  assert.equal(ytd.startDate, '2026-01-01');
  assert.equal(ytd.endDate, '2026-12-10');
  assert.equal(ytd.partialTag, 'YTD');

  const lastYr = resolveReportingWindow({ preset: 'last_year', customStart: '', customEnd: '' }, fixedNow);
  assert.equal(lastYr.startDate, '2025-01-01');
  assert.equal(lastYr.endDate, '2025-12-31');

  const custom = resolveReportingWindow(
    { preset: 'custom', customStart: '2026-10-15', customEnd: '2026-11-15' },
    fixedNow
  );
  assert.equal(custom.startDate, '2026-10-15');
  assert.equal(custom.endDate, '2026-11-15');

  const allTime = resolveReportingWindow(DEFAULT_REPORTING_FILTER, fixedNow);
  assert.equal(allTime.startDate, null);
  console.log('PASS: All 8 reporting period presets & MTD/QTD/YTD flags');

  // 2. Record date bounds & filtering
  assert.deepEqual(resolveRecordBounds('October 2026'), { start: '2026-10-01', end: '2026-10-31' });
  assert.deepEqual(resolveRecordBounds('November 2026'), { start: '2026-11-01', end: '2026-11-30' });
  assert.deepEqual(resolveRecordBounds('Q4 2026'), { start: '2026-10-01', end: '2026-12-31' });

  const sampleRecords = [
    { reportingPeriod: 'October 2026', metrics: { totalRevenue: 800000 } },
    { reportingPeriod: 'November 2026', metrics: { totalRevenue: 1000000 } },
  ];
  const novOnly = filterRecordsByWindow(sampleRecords, lastMonth.startDate, lastMonth.endDate);
  assert.equal(novOnly.length, 1);
  assert.equal(novOnly[0].reportingPeriod, 'November 2026');

  const emptyMtd = filterRecordsByWindow(sampleRecords, mtd.startDate, mtd.endDate);
  assert.equal(emptyMtd.length, 0);

  const bothQtd = filterRecordsByWindow(sampleRecords, qtd.startDate, qtd.endDate);
  assert.equal(bothQtd.length, 2);
  console.log('PASS: Deterministic record filtering & zero fabricated out-of-range fallback');

  console.log('ALL REPORTING PERIOD FILTER CHECKS PASSED.');
}

run();

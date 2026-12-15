import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildCalendarHeatmapData } from '../apps/customer/src/lib/calendarHeatmapEngine';
import { resolveReportingWindow } from '../apps/customer/src/lib/reportingPeriod';

function runTest(name: string, fn: () => void) {
  fn();
  console.log(`PASS: ${name}`);
}

runTest('Calendar Heatmap is wired ONLY to marketing/traffic-acquisition and crm/lead-analytics', () => {
  const domainViewSrc = fs.readFileSync('apps/customer/src/views/DomainIntelligenceView.tsx', 'utf8');
  assert.ok(domainViewSrc.includes("canonicalRoute === 'marketing/traffic-acquisition' || canonicalRoute === 'crm/lead-analytics'"));
  const execViewSrc = fs.readFileSync('apps/customer/src/views/ExecutiveDashboardView.tsx', 'utf8');
  assert.equal(execViewSrc.includes('CalendarHeatmapSection'), false);
});

runTest('Traffic Calendar Heatmap aggregates daily GA4/Sheets metrics without double-counting secondary reports', () => {
  const win = resolveReportingWindow({ preset: 'custom', customStart: '2026-11-01', customEnd: '2026-11-30' });
  const entities = [
    {
      id: 'd1',
      provider: 'google_analytics_4',
      providerRecordId: 'ga4:333:daily:2026-11-10',
      entityType: 'website_analytics',
      payload: {
        ga4_report_type: 'daily',
        event_date: '2026-11-10',
        visitors: 250,
        sessions: 300,
        page_views: 700,
        new_visitors: 180,
        returning_visitors: 70,
      },
    },
    {
      // Secondary GA4 acquisition report for the SAME date must NOT double-count sessions
      id: 'a1',
      provider: 'google_analytics_4',
      providerRecordId: 'ga4:333:acq:2026-11-10:Organic',
      entityType: 'website_analytics',
      payload: {
        ga4_report_type: 'acquisition',
        event_date: '2026-11-10',
        channel: 'Organic Search',
        channel_sessions: 300,
      },
    },
    {
      // Duplicate record ID must be deduplicated
      id: 'd1-dup',
      provider: 'google_analytics_4',
      providerRecordId: 'ga4:333:daily:2026-11-10',
      entityType: 'website_analytics',
      payload: {
        ga4_report_type: 'daily',
        event_date: '2026-11-10',
        visitors: 250,
        sessions: 300,
      },
    },
  ];

  const visitorsRes = buildCalendarHeatmapData({
    mode: 'traffic',
    metricKey: 'visitors',
    entities,
    resolvedWindow: win,
  });
  assert.equal(visitorsRes.title, 'Daily Traffic Activity');
  assert.equal(visitorsRes.totalInWindow, 250);
  const nov10 = visitorsRes.days.find((d) => d.date === '2026-11-10');
  assert.ok(nov10);
  assert.equal(nov10.value, 250);
  assert.equal(nov10.breakdown.sessions, 300);
  assert.equal(nov10.breakdown.page_views, 700);
  assert.ok(nov10.channels?.includes('Organic Search'));

  const nov11 = visitorsRes.days.find((d) => d.date === '2026-11-11');
  assert.ok(nov11);
  assert.equal(nov11.value, null, 'Days with no daily record must stay null (Unavailable), not 0');

  const sessionsRes = buildCalendarHeatmapData({
    mode: 'traffic',
    metricKey: 'sessions',
    entities,
    resolvedWindow: win,
  });
  assert.equal(sessionsRes.totalInWindow, 300);
});

runTest('Monthly aggregate records without YYYY-MM-DD timestamps are never distributed across days', () => {
  const win = resolveReportingWindow({ preset: 'custom', customStart: '2026-11-01', customEnd: '2026-11-30' });
  const monthlyOnly = [
    {
      id: 'm1',
      provider: 'google_sheets',
      providerRecordId: 'sheet-nov-2026',
      entityType: 'website_analytics',
      reportingPeriod: 'November 2026',
      payload: { visitors: 12500, sessions: 15000 },
    },
  ];
  const res = buildCalendarHeatmapData({
    mode: 'traffic',
    metricKey: 'visitors',
    entities: monthlyOnly,
    resolvedWindow: win,
  });
  assert.equal(res.hasAnyDailyTimestamps, false);
  assert.equal(res.totalInWindow, null);
  assert.equal(res.skippedAggregateRecords, 1);
});

runTest('Lead Analytics Calendar Heatmap computes New Leads, Qualified Leads, Opportunities & PoP delta', () => {
  const win = resolveReportingWindow({ preset: 'custom', customStart: '2026-11-01', customEnd: '2026-11-30' });
  const crmEntities = [
    // Previous period (October 2026) -> 1 lead
    {
      id: 'l-oct',
      provider: 'hubspot',
      providerRecordId: 'hs-0',
      entityType: 'leads',
      payload: { lead_created_date: '2026-10-15', lead_status: 'NEW' },
    },
    // Current period (November 2026) -> 2 leads (1 qualified), 1 opportunity
    {
      id: 'l-1',
      provider: 'hubspot',
      providerRecordId: 'hs-1',
      entityType: 'leads',
      payload: { lead_created_date: '2026-11-12', lead_status: 'SQL Qualified' },
    },
    {
      id: 'l-2',
      provider: 'hubspot',
      providerRecordId: 'hs-2',
      entityType: 'leads',
      payload: { lead_created_date: '2026-11-12', lead_status: 'OPEN' },
    },
    {
      id: 'o-1',
      provider: 'hubspot',
      providerRecordId: 'hs-opp-1',
      entityType: 'opportunities',
      payload: { created_at: '2026-11-12T11:00:00Z', closed_status: 'open', deal_value: 25000 },
    },
  ];

  const newLeads = buildCalendarHeatmapData({
    mode: 'leads',
    metricKey: 'new_leads',
    entities: crmEntities,
    resolvedWindow: win,
  });
  assert.equal(newLeads.title, 'Daily Lead Generation Activity');
  assert.equal(newLeads.totalInWindow, 2);
  assert.equal(newLeads.previousTotal, 1);
  assert.equal(newLeads.deltaPct, 100);
  const nov12 = newLeads.days.find((d) => d.date === '2026-11-12');
  assert.ok(nov12);
  assert.equal(nov12.value, 2);
  assert.equal(nov12.breakdown.qualified_leads, 1);
  assert.equal(nov12.breakdown.opportunities_created, 1);
  assert.equal(nov12.matchIds.length, 3);

  const qualLeads = buildCalendarHeatmapData({
    mode: 'leads',
    metricKey: 'qualified_leads',
    entities: crmEntities,
    resolvedWindow: win,
  });
  assert.equal(qualLeads.totalInWindow, 1);

  const oppsCreated = buildCalendarHeatmapData({
    mode: 'leads',
    metricKey: 'opportunities_created',
    entities: crmEntities,
    resolvedWindow: win,
  });
  assert.equal(oppsCreated.totalInWindow, 1);
});

console.log('\nAll Calendar Heatmap tests passed.');

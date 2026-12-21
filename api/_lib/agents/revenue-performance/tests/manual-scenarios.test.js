import assert from 'node:assert/strict';
import {
  AgentValidationError,
  RevenuePerformanceAgent,
} from '../RevenuePerformanceAgent.js';

const scenarios = [
  {
    name: '1. Normal company revenue data (with valid AI insight)',
    expected: 'status=VERIFIED_ACTUALS, 6 KPIs mapped, valid AI insight preserved',
    run: async () => {
      const agent = new RevenuePerformanceAgent({
        aiClient: {
          generateInsights: async () => ({
            insights: [
              {
                area: 'Revenue Intelligence',
                metricIds: ['total_revenue', 'gross_profit'],
                reportingPeriod: 'November 2026',
                finding: 'Recognized revenue grew +20% MoM to USD 120,000 with USD 78,000 gross profit.',
                supportingData: 'total_revenue=120000, previous=100000, gross_profit=78000',
                whyItMatters: 'Revenue expansion (+20%) and 65% gross margin increased gross profit.',
                recommendedAction: 'Review top deal owners in Revenue Performance.',
                recommendedRoute: 'revenue-profit/revenue-performance',
                dataQualityQualification: 'VERIFIED_ACTUALS',
              },
            ],
          }),
        },
      });
      const input = {
        tenantId: 'tenant_acme_01',
        currency: 'USD',
        isDemoMode: false,
        reportingPeriod: {
          preset: 'last_month',
          label: 'November 2026',
          startDate: '2026-11-01',
          endDate: '2026-11-30',
          previousLabel: 'October 2026',
        },
        analytics: {
          current: { totalRevenue: 120000, grossMargin: 65 },
          previous: { totalRevenue: 100000, grossMargin: 60 },
          snapshot: { pipelineValue: 480000, pipelineCoverage: 4 },
          cohort: { grossProfit: 78000, winRate: 28 },
          deltas: { totalRevenue: 20, pipelineValue: 37.1, pipelineCoverage: 14.3, winRate: 3 },
          recordsEvaluatedCount: 4,
        },
      };
      const output = await agent.analyze(input);
      assert.equal(output.dataClassification, 'VERIFIED_ACTUALS');
      assert.equal(output.kpis.length, 6);
      assert.equal(output.insights[0].finding, 'Recognized revenue grew +20% MoM to USD 120,000 with USD 78,000 gross profit.');
      return { input, output };
    },
  },
  {
    name: '2. Zero revenue with valid records',
    expected: 'total_revenue=0 CALCULATED, gross_profit=0 CALCULATED, pipeline_coverage=null UNAVAILABLE',
    run: async () => {
      const agent = new RevenuePerformanceAgent();
      const input = {
        tenantId: 'tenant_zero_02',
        currency: 'USD',
        isDemoMode: false,
        reportingPeriod: {
          preset: 'this_month',
          label: 'December 2026',
          startDate: '2026-12-01',
          endDate: '2026-12-19',
          previousLabel: 'November 2026',
        },
        analytics: {
          current: { totalRevenue: 0, grossMargin: 50 },
          previous: { totalRevenue: 10000, grossMargin: 50 },
          snapshot: { pipelineValue: 200000, pipelineCoverage: null },
          cohort: { grossProfit: 0, winRate: 22 },
          deltas: { totalRevenue: -100 },
          recordsEvaluatedCount: 2,
        },
      };
      const output = await agent.analyze(input);
      assert.equal(output.kpis.find((k) => k.metricId === 'total_revenue').value, 0);
      assert.equal(output.kpis.find((k) => k.metricId === 'total_revenue').status, 'CALCULATED');
      assert.equal(output.kpis.find((k) => k.metricId === 'gross_profit').value, 0);
      assert.equal(output.kpis.find((k) => k.metricId === 'pipeline_coverage').value, null);
      assert.equal(output.kpis.find((k) => k.metricId === 'pipeline_coverage').status, 'UNAVAILABLE');
      return { input, output };
    },
  },
  {
    name: '3. Missing revenue',
    expected: 'dataClassification=UNAVAILABLE, insights=[], all KPIs null/UNAVAILABLE, dataGaps populated',
    run: async () => {
      const agent = new RevenuePerformanceAgent();
      const input = {
        tenantId: 'tenant_empty_03',
        currency: 'USD',
        isDemoMode: false,
        reportingPeriod: {
          preset: 'last_month',
          label: 'November 2026',
          startDate: '2026-11-01',
          endDate: '2026-11-30',
          previousLabel: 'October 2026',
        },
        analytics: {
          current: { totalRevenue: null, grossMargin: null },
          snapshot: { pipelineValue: null, pipelineCoverage: null },
          cohort: { grossProfit: null, winRate: null },
          recordsEvaluatedCount: 0,
        },
      };
      const output = await agent.analyze(input);
      assert.equal(output.dataClassification, 'UNAVAILABLE');
      assert.equal(output.insights.length, 0);
      assert.ok(output.dataGaps.some((g) => g.metricId === 'total_revenue'));
      return { input, output };
    },
  },
  {
    name: '4. Demo data',
    expected: 'dataClassification=DEMO_DATA driven by trusted isDemoMode=true',
    run: async () => {
      const agent = new RevenuePerformanceAgent();
      const input = {
        tenantId: 'demo_workspace_04',
        currency: 'INR',
        isDemoMode: true,
        reportingPeriod: {
          preset: 'last_month',
          label: 'November 2026',
          startDate: '2026-11-01',
          endDate: '2026-11-30',
          previousLabel: 'October 2026',
        },
        analytics: {
          current: { totalRevenue: 900000, grossMargin: 56 },
          previous: { totalRevenue: 750000, grossMargin: 52 },
          snapshot: { pipelineValue: 4000000, pipelineCoverage: 4.44 },
          cohort: { grossProfit: 504000, winRate: 25 },
          deltas: { totalRevenue: 20 },
          recordsEvaluatedCount: 2,
        },
      };
      const output = await agent.analyze(input);
      assert.equal(output.dataClassification, 'DEMO_DATA');
      assert.equal(output.currency, 'INR');
      return { input, output };
    },
  },
  {
    name: '5. Mixed-currency data',
    expected: 'dataClassification=PARTIAL_DATA, currency KPIs UNAVAILABLE, normalizedCurrency in dataGaps',
    run: async () => {
      const agent = new RevenuePerformanceAgent();
      const input = {
        tenantId: 'tenant_mixed_05',
        currency: 'USD',
        isDemoMode: false,
        reportingPeriod: {
          preset: 'last_month',
          label: 'November 2026',
          startDate: '2026-11-01',
          endDate: '2026-11-30',
          previousLabel: 'October 2026',
        },
        analytics: {
          current: { totalRevenue: 150000, grossMargin: 60 },
          snapshot: { pipelineValue: 300000, pipelineCoverage: 2 },
          cohort: { grossProfit: 90000, winRate: 30 },
          mixedCurrenciesDetected: true,
          recordsEvaluatedCount: 4,
        },
      };
      const output = await agent.analyze(input);
      assert.equal(output.dataClassification, 'PARTIAL_DATA');
      assert.equal(output.kpis.find((k) => k.metricId === 'total_revenue').status, 'UNAVAILABLE');
      assert.ok(output.dataGaps.some((g) => g.missingFields.includes('normalizedCurrency')));
      return { input, output };
    },
  },
  {
    name: '6. Missing pipeline information',
    expected: 'dataClassification=PARTIAL_DATA, total_revenue/gross_profit CALCULATED, pipeline KPIs UNAVAILABLE',
    run: async () => {
      const agent = new RevenuePerformanceAgent();
      const input = {
        tenantId: 'tenant_nopipe_06',
        currency: 'EUR',
        isDemoMode: false,
        reportingPeriod: {
          preset: 'last_month',
          label: 'November 2026',
          startDate: '2026-11-01',
          endDate: '2026-11-30',
          previousLabel: 'October 2026',
        },
        analytics: {
          current: { totalRevenue: 85000, grossMargin: 58 },
          previous: { totalRevenue: 80000, grossMargin: 55 },
          snapshot: { pipelineValue: null, pipelineCoverage: null },
          cohort: { grossProfit: 49300, winRate: null },
          deltas: { totalRevenue: 6.25 },
          recordsEvaluatedCount: 2,
        },
      };
      const output = await agent.analyze(input);
      assert.equal(output.dataClassification, 'PARTIAL_DATA');
      assert.equal(output.kpis.find((k) => k.metricId === 'total_revenue').status, 'CALCULATED');
      assert.equal(output.kpis.find((k) => k.metricId === 'pipeline_value').status, 'UNAVAILABLE');
      assert.equal(output.kpis.find((k) => k.metricId === 'pipeline_coverage').status, 'UNAVAILABLE');
      return { input, output };
    },
  },
  {
    name: '7. AI client unavailable (deterministic fallback)',
    expected: 'No aiClient configured -> deterministic fallback generates traceable insights',
    run: async () => {
      const agent = new RevenuePerformanceAgent();
      const input = {
        tenantId: 'tenant_noai_07',
        currency: 'GBP',
        isDemoMode: false,
        reportingPeriod: {
          preset: 'last_month',
          label: 'November 2026',
          startDate: '2026-11-01',
          endDate: '2026-11-30',
          previousLabel: 'October 2026',
        },
        analytics: {
          current: { totalRevenue: 60000, grossMargin: 50 },
          previous: { totalRevenue: 50000, grossMargin: 50 },
          snapshot: { pipelineValue: 150000, pipelineCoverage: 2.5 },
          cohort: { grossProfit: 30000, winRate: 18 },
          deltas: { totalRevenue: 20 },
          recordsEvaluatedCount: 3,
        },
      };
      const output = await agent.analyze(input);
      assert.equal(output.insights.length, 3);
      return { input, output };
    },
  },
  {
    name: '8. Invalid reporting period (2026-02-30)',
    expected: 'Throws AgentValidationError with status=400',
    run: async () => {
      const agent = new RevenuePerformanceAgent();
      const input = {
        tenantId: 'tenant_baddate_08',
        currency: 'USD',
        reportingPeriod: {
          preset: 'custom',
          label: 'Invalid Feb',
          startDate: '2026-02-30',
          endDate: '2026-03-05',
          previousLabel: null,
        },
        analytics: {
          current: { totalRevenue: 10000, grossMargin: 50 },
          snapshot: { pipelineValue: 20000, pipelineCoverage: 2 },
          cohort: { grossProfit: 5000, winRate: 20 },
        },
      };
      let caught = null;
      try {
        await agent.analyze(input);
      } catch (err) {
        caught = err;
      }
      assert.ok(caught instanceof AgentValidationError);
      assert.equal(caught.status, 400);
      return {
        input,
        output: { error: caught.name, status: caught.status, message: caught.message },
      };
    },
  },
  {
    name: '9. Invalid AI insight referencing an unavailable KPI',
    expected: 'AI cites unavailable gross_profit -> rejected by grounding check -> deterministic fallback used',
    run: async () => {
      const agent = new RevenuePerformanceAgent({
        aiClient: {
          generateInsights: async () => ({
            insights: [
              {
                area: 'Revenue Intelligence',
                metricIds: ['gross_profit'],
                reportingPeriod: 'November 2026',
                finding: 'Hallucinated gross profit figure.',
                supportingData: 'gross_profit=99999',
                whyItMatters: 'Test',
                recommendedAction: 'Test',
                recommendedRoute: 'revenue-profit/revenue-performance',
                dataQualityQualification: 'PARTIAL_DATA',
              },
            ],
          }),
        },
      });
      const input = {
        tenantId: 'tenant_unavail_09',
        currency: 'USD',
        isDemoMode: false,
        reportingPeriod: {
          preset: 'last_month',
          label: 'November 2026',
          startDate: '2026-11-01',
          endDate: '2026-11-30',
          previousLabel: 'October 2026',
        },
        analytics: {
          current: { totalRevenue: 95000, grossMargin: null },
          previous: { totalRevenue: 90000, grossMargin: null },
          snapshot: { pipelineValue: 285000, pipelineCoverage: 3 },
          cohort: { grossProfit: null, winRate: 24 },
          deltas: { totalRevenue: 5.5 },
          recordsEvaluatedCount: 2,
        },
      };
      const output = await agent.analyze(input);
      assert.ok(!output.insights.some((i) => i.finding.includes('Hallucinated')));
      assert.ok(output.insights.length >= 1);
      return { input, output };
    },
  },
  {
    name: '10. AI insight with a mismatched reporting period',
    expected: 'AI returns October 2026 for November 2026 input -> rejected -> deterministic fallback used',
    run: async () => {
      const agent = new RevenuePerformanceAgent({
        aiClient: {
          generateInsights: async () => ({
            insights: [
              {
                area: 'Revenue Intelligence',
                metricIds: ['total_revenue'],
                reportingPeriod: 'October 2026',
                finding: 'Stale October insight.',
                supportingData: 'total_revenue=110000',
                whyItMatters: 'Test',
                recommendedAction: 'Test',
                recommendedRoute: 'revenue-profit/revenue-performance',
                dataQualityQualification: 'VERIFIED_ACTUALS',
              },
            ],
          }),
        },
      });
      const input = {
        tenantId: 'tenant_mismatch_10',
        currency: 'USD',
        isDemoMode: false,
        reportingPeriod: {
          preset: 'last_month',
          label: 'November 2026',
          startDate: '2026-11-01',
          endDate: '2026-11-30',
          previousLabel: 'October 2026',
        },
        analytics: {
          current: { totalRevenue: 110000, grossMargin: 60 },
          previous: { totalRevenue: 100000, grossMargin: 60 },
          snapshot: { pipelineValue: 330000, pipelineCoverage: 3 },
          cohort: { grossProfit: 66000, winRate: 26 },
          deltas: { totalRevenue: 10 },
          recordsEvaluatedCount: 2,
        },
      };
      const output = await agent.analyze(input);
      assert.ok(output.insights.every((i) => i.reportingPeriod === 'November 2026'));
      assert.ok(!output.insights.some((i) => i.finding.includes('Stale October')));
      return { input, output };
    },
  },
];

async function main() {
  let passed = 0;
  let failed = 0;
  const results = [];

  for (const sc of scenarios) {
    try {
      const { input, output } = await sc.run();
      passed++;
      results.push({
        scenario: sc.name,
        status: 'PASS',
        expected: sc.expected,
        input,
        output,
      });
    } catch (err) {
      failed++;
      results.push({
        scenario: sc.name,
        status: 'FAIL',
        expected: sc.expected,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  console.log(JSON.stringify({ summary: { executed: scenarios.length, passed, failed }, results }, null, 2));
  if (failed > 0) process.exit(1);
}

main();

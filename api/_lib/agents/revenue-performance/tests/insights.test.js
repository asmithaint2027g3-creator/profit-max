import assert from 'node:assert/strict';
import { loadRevenueAgentConfig } from '../core/agent-config.js';
import { generateAiInsightsWithFallback } from '../insights/ai-insight-generator.js';
import { buildBusinessRecommendation } from '../insights/business-recommendations.js';
import { buildDeterministicFallbackInsights } from '../insights/fallback-insight-generator.js';

const cfg = loadRevenueAgentConfig();
const baseInput = {
  tenantId: 'tenant_1',
  currency: 'USD',
  reportingPeriod: { label: 'Nov 2026', startDate: '2026-11-01', endDate: '2026-11-30', previousLabel: 'Oct 2026' },
  analytics: { revenueTrendSeries: [] },
};
const kpis = [
  { metricId: 'total_revenue', metricName: 'Total Revenue', metricType: 'PERIOD', value: 120000, previousValue: 100000, deltaPct: 20, status: 'CALCULATED' },
  { metricId: 'gross_profit', metricName: 'Gross Profit', metricType: 'PERIOD', value: null, previousValue: null, deltaPct: null, status: 'UNAVAILABLE' },
  { metricId: 'pipeline_coverage', metricName: 'Pipeline Coverage', metricType: 'SNAPSHOT', value: 2.5, previousValue: null, deltaPct: null, status: 'CALCULATED' },
  { metricId: 'pipeline_value', metricName: 'Open Pipeline Value', metricType: 'SNAPSHOT', value: 300000, previousValue: null, deltaPct: null, status: 'ESTIMATED' },
  { metricId: 'win_rate', metricName: 'Opportunity Win Rate', metricType: 'COHORT', value: 18, previousValue: null, deltaPct: null, status: 'CALCULATED' },
];

const rec = buildBusinessRecommendation('LOW_WIN_RATE');
assert.equal(rec.recommendedRoute, 'crm/forecast-win-loss');

// Fallback insights
const fb = buildDeterministicFallbackInsights({ input: baseInput, kpis, dataClassification: 'PARTIAL_DATA' });
assert.equal(fb.length, 3);

// AI citing an UNAVAILABLE metric (gross_profit) must fail factual grounding and trigger fallback
const grounded = await generateAiInsightsWithFallback({
  config: cfg,
  input: baseInput,
  kpis,
  dataClassification: 'PARTIAL_DATA',
  aiClient: {
    generateInsights: async () => ({
      insights: [
        {
          area: 'Revenue Intelligence',
          metricIds: ['gross_profit'],
          reportingPeriod: 'Nov 2026',
          finding: 'Hallucinated gross profit',
          supportingData: 'gross_profit=999',
          whyItMatters: 'Test',
          recommendedAction: 'Test',
          recommendedRoute: 'revenue-profit/revenue-performance',
          dataQualityQualification: 'PARTIAL_DATA',
        },
      ],
    }),
  },
});
assert.equal(grounded.length, 3);
assert.ok(!grounded.some((i) => i.finding.includes('Hallucinated')));

console.log('PASS: insights.test.js (recommendations, fallback & AI factual grounding guard)');

import { analyzePipelinePerformance } from '../analytics/pipeline-performance-analysis.js';
import { analyzeRevenuePerformance } from '../analytics/revenue-performance-analysis.js';
import { buildBusinessRecommendation } from './business-recommendations.js';

/**
 * Assemble traceable, deterministic performance insights from canonical KPIs.
 * @param {{ input: Record<string, any>, kpis: any[], dataClassification: string }} params
 * @returns {any[]}
 */
export function composePerformanceInsights(params) {
  const { input, kpis, dataClassification } = params;
  if (dataClassification === 'UNAVAILABLE') return [];

  const insights = [];
  const periodLabel = input.reportingPeriod.label;
  const qual = dataClassification === 'PARTIAL_DATA' ? 'PARTIAL_DATA' : 'VERIFIED_ACTUALS';

  const revAnalysis = analyzeRevenuePerformance(kpis, periodLabel, input.currency);
  const revKpi = kpis.find((k) => k.metricId === 'total_revenue');
  if (revAnalysis.available && revAnalysis.summary && revKpi) {
    const rec = buildBusinessRecommendation(revAnalysis.value === 0 ? 'ZERO_REVENUE' : 'REVENUE_REVIEW');
    insights.push({
      area: 'Revenue Intelligence',
      metricIds: ['total_revenue'],
      reportingPeriod: periodLabel,
      finding: revAnalysis.summary,
      supportingData: `total_revenue=${revKpi.value}${revKpi.previousValue !== null ? `, previous=${revKpi.previousValue}` : ''}`,
      whyItMatters: 'Recognized revenue anchors period cash generation and growth velocity.',
      recommendedAction: rec.recommendedAction,
      recommendedRoute: rec.recommendedRoute,
      dataQualityQualification: qual,
    });
  }

  const pipeAnalysis = analyzePipelinePerformance(kpis, input.currency);
  if (pipeAnalysis.coverageAvailable && pipeAnalysis.summary) {
    const rec = buildBusinessRecommendation((pipeAnalysis.coverage ?? 0) < 3 ? 'LOW_COVERAGE' : 'HEALTHY_COVERAGE');
    insights.push({
      area: 'Pipeline Intelligence',
      metricIds: ['pipeline_coverage', 'pipeline_value'],
      reportingPeriod: periodLabel,
      finding: pipeAnalysis.summary,
      supportingData: `pipeline_coverage=${pipeAnalysis.coverage}x, pipeline_value=${pipeAnalysis.pipelineValue}`,
      whyItMatters: 'Healthy pipeline coverage (>= 3x) cushions conversion slippage against revenue targets.',
      recommendedAction: rec.recommendedAction,
      recommendedRoute: rec.recommendedRoute,
      dataQualityQualification: pipeAnalysis.pipelineStatus === 'ESTIMATED' ? 'PARTIAL_DATA' : qual,
    });
  }

  if (pipeAnalysis.winRate !== null && pipeAnalysis.winRate < 20) {
    const rec = buildBusinessRecommendation('LOW_WIN_RATE');
    insights.push({
      area: 'Sales Intelligence',
      metricIds: ['win_rate'],
      reportingPeriod: periodLabel,
      finding: `Opportunity win rate is ${pipeAnalysis.winRate}%, indicating conversion friction.`,
      supportingData: `win_rate=${pipeAnalysis.winRate}%`,
      whyItMatters: 'Low win rates inflate customer acquisition cost and tie up sales capacity.',
      recommendedAction: rec.recommendedAction,
      recommendedRoute: rec.recommendedRoute,
      dataQualityQualification: qual,
    });
  }

  return insights;
}

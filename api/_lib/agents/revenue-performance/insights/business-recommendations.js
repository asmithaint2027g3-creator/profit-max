/**
 * Build actionable, module-linked ProfitMachines recommendations.
 * @param {'ZERO_REVENUE' | 'REVENUE_REVIEW' | 'LOW_COVERAGE' | 'HEALTHY_COVERAGE' | 'LOW_WIN_RATE'} signal
 * @returns {{ recommendedAction: string, recommendedRoute: string }}
 */
export function buildBusinessRecommendation(signal) {
  switch (signal) {
    case 'ZERO_REVENUE':
      return {
        recommendedAction: 'Verify revenue sheet or CRM closed-won sync for the selected window.',
        recommendedRoute: 'revenue-profit/revenue-performance',
      };
    case 'LOW_COVERAGE':
      return {
        recommendedAction: 'Accelerate demand generation and dormant opportunity recovery in Pipeline & Deal Intelligence.',
        recommendedRoute: 'crm/pipeline-deal-intelligence',
      };
    case 'HEALTHY_COVERAGE':
      return {
        recommendedAction: 'Focus on stage velocity and closing high-value deals in Pipeline & Deal Intelligence.',
        recommendedRoute: 'crm/pipeline-deal-intelligence',
      };
    case 'LOW_WIN_RATE':
      return {
        recommendedAction: 'Audit loss reasons and qualification criteria in Forecast & Win/Loss.',
        recommendedRoute: 'crm/forecast-win-loss',
      };
    case 'REVENUE_REVIEW':
    default:
      return {
        recommendedAction: 'Review period bridge and owner attribution on Revenue Performance.',
        recommendedRoute: 'revenue-profit/revenue-performance',
      };
  }
}

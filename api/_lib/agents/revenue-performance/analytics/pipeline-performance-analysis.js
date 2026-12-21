import { formatCurrencyText } from '../utils/currency-utils.js';

/**
 * Interpret canonical pipeline coverage, pipeline value, and win rate.
 * @param {any[]} kpis
 * @param {string} currency
 * @returns {{
 *   coverageAvailable: boolean,
 *   coverage: number | null,
 *   pipelineValue: number | null,
 *   pipelineStatus: string,
 *   winRate: number | null,
 *   summary: string | null
 * }}
 */
export function analyzePipelinePerformance(kpis, currency) {
  const cov = kpis.find((k) => k.metricId === 'pipeline_coverage');
  const pv = kpis.find((k) => k.metricId === 'pipeline_value');
  const wr = kpis.find((k) => k.metricId === 'win_rate');

  const coverageAvailable = Boolean(cov && cov.status === 'CALCULATED' && cov.value !== null && pv);
  return {
    coverageAvailable,
    coverage: coverageAvailable ? cov.value : null,
    pipelineValue: pv ? pv.value : null,
    pipelineStatus: pv ? pv.status : 'UNAVAILABLE',
    winRate: wr && wr.status === 'CALCULATED' ? wr.value : null,
    summary: coverageAvailable
      ? `Open pipeline coverage stands at ${cov.value}x (${formatCurrencyText(pv.value ?? 0, currency)} pipeline).`
      : null,
  };
}

import { formatCurrencyText } from '../utils/currency-utils.js';

/**
 * Interpret canonical recognized revenue performance without recalculating KPIs.
 * @param {any[]} kpis
 * @param {string} periodLabel
 * @param {string} currency
 * @returns {{ available: boolean, value: number | null, deltaPct: number | null, summary: string | null }}
 */
export function analyzeRevenuePerformance(kpis, periodLabel, currency) {
  const rev = kpis.find((k) => k.metricId === 'total_revenue');
  if (!rev || rev.status !== 'CALCULATED' || rev.value === null) {
    return { available: false, value: null, deltaPct: null, summary: null };
  }
  const deltaText =
    rev.deltaPct !== null ? ` (${rev.deltaPct >= 0 ? '+' : ''}${rev.deltaPct}% vs prior period)` : '';
  return {
    available: true,
    value: rev.value,
    deltaPct: rev.deltaPct,
    summary: `Recognized revenue for ${periodLabel} is ${formatCurrencyText(rev.value, currency)}${deltaText}.`,
  };
}

import { formatCurrencyText } from '../utils/currency-utils.js';

/**
 * Interpret canonical gross profit and gross margin.
 * @param {any[]} kpis
 * @param {string} currency
 * @returns {{ available: boolean, grossProfit: number | null, grossMargin: number | null, summary: string | null }}
 */
export function analyzeMarginPerformance(kpis, currency) {
  const gp = kpis.find((k) => k.metricId === 'gross_profit');
  const gm = kpis.find((k) => k.metricId === 'gross_margin');
  if (!gp || gp.status !== 'CALCULATED' || gp.value === null) {
    return { available: false, grossProfit: null, grossMargin: gm?.value ?? null, summary: null };
  }
  const marginPart = gm && gm.value !== null ? ` at ${gm.value}% gross margin` : '';
  return {
    available: true,
    grossProfit: gp.value,
    grossMargin: gm?.value ?? null,
    summary: `Gross profit is ${formatCurrencyText(gp.value, currency)}${marginPart}.`,
  };
}

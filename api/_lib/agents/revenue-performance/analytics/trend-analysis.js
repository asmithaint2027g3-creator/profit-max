/**
 * Interpret multi-period revenue trend series when >= 2 periods exist (waterfall readiness).
 * @param {Array<{ period: string, revenue: number }>} [revenueTrendSeries]
 * @returns {{ available: boolean, periodCount: number, latestPeriod: string | null, netDelta: number | null }}
 */
export function analyzeRevenueTrend(revenueTrendSeries) {
  if (!Array.isArray(revenueTrendSeries) || revenueTrendSeries.length < 2) {
    return { available: false, periodCount: Array.isArray(revenueTrendSeries) ? revenueTrendSeries.length : 0, latestPeriod: null, netDelta: null };
  }
  const first = revenueTrendSeries[0];
  const last = revenueTrendSeries[revenueTrendSeries.length - 1];
  const valid =
    typeof first?.revenue === 'number' &&
    Number.isFinite(first.revenue) &&
    typeof last?.revenue === 'number' &&
    Number.isFinite(last.revenue);
  return {
    available: valid,
    periodCount: revenueTrendSeries.length,
    latestPeriod: last?.period || null,
    netDelta: valid ? last.revenue - first.revenue : null,
  };
}

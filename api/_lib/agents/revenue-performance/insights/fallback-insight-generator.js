import { composePerformanceInsights } from './performance-insights.js';

/**
 * Deterministic fallback insights grounded strictly in server-controlled KPIs.
 * @param {{ input: Record<string, any>, kpis: any[], dataClassification: string }} params
 * @returns {any[]}
 */
export function buildDeterministicFallbackInsights(params) {
  return composePerformanceInsights(params);
}

import type { CalculationChartSeries, CalculationOutputKpi, ValidationIssue } from './types.js';

export interface MarketingDebtOutput {
  normalizedInputs: Record<string, number>;
  marketingDebtIndex: number;
  marketingDebtPct: number;
  realizedRevenue: number;
  revenueGap: number;
  realizedProfit: number;
  recoverableProfit: number;
  actualRevenuePct: number;
  supportingKpis: CalculationOutputKpi[];
  charts: CalculationChartSeries[];
  methodology: string;
  interpretation: string;
  assumptionsAndLimitations: string[];
}

function fmtUsd(n: number): string {
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

function validateNumber(
  raw: Record<string, unknown>,
  key: string,
  min: number,
  max: number,
  label: string,
  issues: ValidationIssue[]
): number {
  const v = raw[key];
  if (v === undefined || v === null || v === '') {
    issues.push({ field: key, message: `${label} is required.` });
    return 0;
  }
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n) || n < min || n > max) {
    issues.push({ field: key, message: `${label} must be between ${min} and ${max}.` });
    return 0;
  }
  return n;
}

export function evaluateMarketingDebt(
  raw: Record<string, unknown>
): { issues: ValidationIssue[]; output?: MarketingDebtOutput } {
  const issues: ValidationIssue[] = [];

  const potentialRevenue = validateNumber(raw, 'potentialRevenue', 1, 100_000_000_000, 'Potential Revenue ($)', issues);
  const contributionMarginPct = validateNumber(raw, 'contributionMarginPct', 0, 100, 'Contribution Margin (%)', issues);
  const gapAwareness = validateNumber(raw, 'gapAwareness', 0, 100, 'Awareness Gap (%)', issues);
  const gapUtility = validateNumber(raw, 'gapUtility', 0, 100, 'Utility Gap (%)', issues);
  const gapBrand = validateNumber(raw, 'gapBrand', 0, 100, 'Brand Gap (%)', issues);
  const gapReputation = validateNumber(raw, 'gapReputation', 0, 100, 'Reputation Gap (%)', issues);
  const gapPipeline = validateNumber(raw, 'gapPipeline', 0, 100, 'Pipeline Gap (%)', issues);

  const wA = raw.weightA !== undefined ? Number(raw.weightA) : 0.2;
  const wU = raw.weightU !== undefined ? Number(raw.weightU) : 0.2;
  const wB = raw.weightB !== undefined ? Number(raw.weightB) : 0.2;
  const wR = raw.weightR !== undefined ? Number(raw.weightR) : 0.2;
  const wP = raw.weightP !== undefined ? Number(raw.weightP) : 0.2;

  if ([wA, wU, wB, wR, wP].some((w) => !Number.isFinite(w) || w < 0)) {
    issues.push({ field: 'weights', message: 'All gap weights must be finite numbers >= 0.' });
  }
  const sumW = wA + wU + wB + wR + wP;
  if (sumW <= 0) {
    issues.push({ field: 'weights', message: 'At least one gap weight must be > 0.' });
  }

  if (issues.length) return { issues };

  const nWA = wA / sumW;
  const nWU = wU / sumW;
  const nWB = wB / sumW;
  const nWR = wR / sumW;
  const nWP = wP / sumW;

  const marketingDebtIndex =
    nWA * (gapAwareness / 100) +
    nWU * (gapUtility / 100) +
    nWB * (gapBrand / 100) +
    nWR * (gapReputation / 100) +
    nWP * (gapPipeline / 100);

  const realizedRevenue = Math.round(potentialRevenue * (1 - marketingDebtIndex));
  const revenueGap = potentialRevenue - realizedRevenue;
  const realizedProfit = Math.round(realizedRevenue * (contributionMarginPct / 100));
  const recoverableProfit = Math.round(revenueGap * (contributionMarginPct / 100));
  const cumulativeGapPct = gapAwareness + gapUtility + gapBrand + gapReputation + gapPipeline;
  const actualRevenuePct = Math.max(0, 100 - cumulativeGapPct);

  let currentVb = 100;
  const valueJourney = [
    { stage: 'Market Entry', vp: 100, vb: 100 },
    { stage: 'Awareness', vp: 100, vb: Math.max(0, (currentVb -= gapAwareness)) },
    { stage: 'Utility', vp: 100, vb: Math.max(0, (currentVb -= gapUtility)) },
    { stage: 'Brand', vp: 100, vb: Math.max(0, (currentVb -= gapBrand)) },
    { stage: 'Reputation', vp: 100, vb: Math.max(0, (currentVb -= gapReputation)) },
    { stage: 'Pipeline', vp: 100, vb: Math.max(0, (currentVb -= gapPipeline)) },
    { stage: 'Realized Revenue', vp: 100, vb: Math.max(0, Math.round(currentVb)) },
  ];

  const waterfall = [
    { stage: 'Potential Rp', impactPct: 100 },
    { stage: 'Awareness', impactPct: -gapAwareness },
    { stage: 'Utility', impactPct: -gapUtility },
    { stage: 'Brand', impactPct: -gapBrand },
    { stage: 'Reputation', impactPct: -gapReputation },
    { stage: 'Pipeline', impactPct: -gapPipeline },
    { stage: 'Actual Ra', impactPct: actualRevenuePct },
  ];

  const mcosCurve = [10, 25, 50, 75, 100].map((q) => {
    const leaderCost = Math.max(8, Number((48 - 0.34 * q).toFixed(1)));
    const businessCost = Math.max(12, Number((52 + marketingDebtIndex * 65 - 0.24 * q).toFixed(1)));
    return {
      volumeQ: `${q}%`,
      categoryLeaderMcos: leaderCost,
      yourBusinessMcos: businessCost,
    };
  });

  const economicPriceCurve = [10, 25, 50, 75, 100].map((q) => ({
    volumeQ: `${q}%`,
    perceivedPrice: Number((100 - marketingDebtIndex * 42 + 0.08 * q).toFixed(1)),
    economicValue: 100,
  }));

  const charts: CalculationChartSeries[] = [
    {
      title: 'Product Value (Vp) vs Market Realized Value (Vb)',
      subtitle: 'Stepwise erosion across the 5 Marketing Debt gaps',
      chartType: 'area',
      xKey: 'stage',
      yKeys: [
        { key: 'vp', label: 'Product Value (Vp)', color: '#2563EB' },
        { key: 'vb', label: 'Market Realized Value (Vb)', color: '#7C3AED' },
      ],
      data: valueJourney,
    },
    {
      title: 'Gap Progression Waterfall (%)',
      subtitle: 'Contribution of each gap from Potential Rp to Actual Ra',
      chartType: 'bar',
      xKey: 'stage',
      yKeys: [{ key: 'impactPct', label: 'Impact (%)', color: '#2563EB' }],
      data: waterfall,
    },
    {
      title: 'Marginal Cost of Selling (MCOS) Curve',
      subtitle: 'Selling friction index across scale volume Q',
      chartType: 'line',
      xKey: 'volumeQ',
      yKeys: [
        { key: 'yourBusinessMcos', label: 'Your Business MCOS', color: '#7C3AED' },
        { key: 'categoryLeaderMcos', label: 'Category Leader MCOS', color: '#059669' },
      ],
      data: mcosCurve,
    },
    {
      title: 'Economic Value vs Perceived Price Curve',
      subtitle: 'Pricing power capture across scale',
      chartType: 'line',
      xKey: 'volumeQ',
      yKeys: [
        { key: 'economicValue', label: 'Economic Value', color: '#059669' },
        { key: 'perceivedPrice', label: 'Realized Price Power', color: '#2563EB' },
      ],
      data: economicPriceCurve,
    },
  ];

  return {
    issues,
    output: {
      normalizedInputs: {
        potentialRevenue,
        contributionMarginPct,
        gapAwareness,
        gapUtility,
        gapBrand,
        gapReputation,
        gapPipeline,
        weightA: Number(nWA.toFixed(4)),
        weightU: Number(nWU.toFixed(4)),
        weightB: Number(nWB.toFixed(4)),
        weightR: Number(nWR.toFixed(4)),
        weightP: Number(nWP.toFixed(4)),
      },
      marketingDebtIndex: Number(marketingDebtIndex.toFixed(4)),
      marketingDebtPct: Number((marketingDebtIndex * 100).toFixed(2)),
      realizedRevenue,
      revenueGap,
      realizedProfit,
      recoverableProfit,
      actualRevenuePct,
      supportingKpis: [
        { key: 'realized_revenue', label: 'Realized Revenue (Ra)', value: fmtUsd(realizedRevenue), numericValue: realizedRevenue, unit: 'USD' },
        { key: 'revenue_gap', label: 'Revenue Gap (Rp − Ra)', value: fmtUsd(revenueGap), numericValue: revenueGap, unit: 'USD' },
        { key: 'realized_profit', label: 'Realized Contribution Profit', value: fmtUsd(realizedProfit), numericValue: realizedProfit, unit: 'USD' },
        { key: 'recoverable_profit', label: 'Recoverable Profit Pool', value: fmtUsd(recoverableProfit), numericValue: recoverableProfit, unit: 'USD' },
      ],
      charts,
      methodology:
        'MD = Σ(w_i × G_i / 100) with normalized weights; Ra = Rp × (1 − MD); Revenue Gap = Rp − Ra; Recoverable Profit = Revenue Gap × Contribution Margin %.',
      interpretation: `Weighted Marketing Debt Index is ${(marketingDebtIndex * 100).toFixed(1)}%, leaving ${fmtUsd(revenueGap)} in unrealized revenue and ${fmtUsd(recoverableProfit)} in recoverable contribution profit.`,
      assumptionsAndLimitations: [
        'MCOS and Economic Price curves are model-generated directional curves derived from the Marketing Debt Index; empirical unit curves require historical sales-cost telemetry.',
      ],
    },
  };
}

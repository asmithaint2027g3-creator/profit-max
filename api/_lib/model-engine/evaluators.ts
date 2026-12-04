import { DISABLED_SPEC_REVIEW_MODELS, ModelCalculationResult } from './types.js';

const CALC_VERSION = 'v2.0.0-server';

function num(v: unknown, fallback = NaN): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function fmtCurrency(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `$${Math.round(n).toLocaleString()}`;
  return `$${n.toFixed(2)}`;
}

function requirePositive(val: number, label: string): void {
  if (!Number.isFinite(val) || val <= 0) {
    throw new Error(`${label} must be greater than zero.`);
  }
}

function requireNonNegative(val: number, label: string): void {
  if (!Number.isFinite(val) || val < 0) {
    throw new Error(`${label} must be zero or greater.`);
  }
}

function requirePct(val: number, label: string, allowZero = true): void {
  if (!Number.isFinite(val) || (allowZero ? val < 0 : val <= 0) || val > 100) {
    throw new Error(`${label} must be between ${allowZero ? '0' : '0.01'}% and 100%.`);
  }
}

export function evaluateAnalyticalModel(
  modelNumber: string,
  rawInputs: Record<string, unknown>
): ModelCalculationResult {
  const code = String(modelNumber || '').padStart(2, '0');
  if (DISABLED_SPEC_REVIEW_MODELS.has(code)) {
    throw new Error('Specification Review Required — Calculation Disabled for this model.');
  }

  const executedAt = new Date().toISOString();

  switch (code) {
    case '01': {
      const opportunities = num(rawInputs.qualifiedOpportunities);
      const winRatePct = num(rawInputs.winRatePct);
      const avgContractValue = num(rawInputs.avgContractValue);
      const salesCycleDays = num(rawInputs.salesCycleDays);

      requireNonNegative(opportunities, 'Qualified Opportunities');
      requirePct(winRatePct, 'Win Rate (%)');
      requireNonNegative(avgContractValue, 'Average Contract Value');
      requirePositive(salesCycleDays, 'Average Sales Cycle Length (Days)');

      const dailyVelocity = (opportunities * (winRatePct / 100) * avgContractValue) / salesCycleDays;
      const monthlyVelocity = dailyVelocity * 30;
      const quarterlyVelocity = dailyVelocity * 90;
      const annualVelocity = dailyVelocity * 365;
      const expectedWins = opportunities * (winRatePct / 100);

      const cycleSensitivity = [0.75, 0.85, 1.0, 1.15, 1.3].map((factor) => {
        const days = Math.max(1, Math.round(salesCycleDays * factor));
        const monthly = ((opportunities * (winRatePct / 100) * avgContractValue) / days) * 30;
        return {
          scenario: `${days}d cycle`,
          monthlyVelocity: Math.round(monthly),
        };
      });

      return {
        modelNumber: '01',
        modelName: 'Revenue Velocity Equation',
        category: 'Revenue Intelligence',
        calculationVersion: CALC_VERSION,
        executedAt,
        primaryResult: {
          label: 'Monthly Revenue Velocity',
          value: fmtCurrency(monthlyVelocity),
          numericValue: monthlyVelocity,
          unit: 'USD / month',
          tone: 'blue',
          helper: 'Expected monthly closed revenue pace from current pipeline',
        },
        supportingKpis: [
          { label: 'Daily Revenue Pace', value: fmtCurrency(dailyVelocity), numericValue: dailyVelocity, tone: 'emerald' },
          { label: 'Quarterly Run-Rate', value: fmtCurrency(quarterlyVelocity), numericValue: quarterlyVelocity, tone: 'blue' },
          { label: 'Annualized Velocity', value: fmtCurrency(annualVelocity), numericValue: annualVelocity, tone: 'slate' },
          { label: 'Expected Won Deals', value: expectedWins.toFixed(1), numericValue: expectedWins, tone: 'emerald' },
        ],
        charts: [
          {
            title: 'Sales Cycle Sensitivity (Monthly Velocity)',
            subtitle: 'Impact of shortening or lengthening sales cycle duration',
            chartType: 'bar',
            xKey: 'scenario',
            yKeys: [{ key: 'monthlyVelocity', label: 'Monthly Revenue ($)', color: '#2563EB' }],
            data: cycleSensitivity,
          },
        ],
        interpretation: `At ${opportunities} qualified opportunities, ${winRatePct}% win rate, ${fmtCurrency(avgContractValue)} average contract value, and a ${salesCycleDays}-day cycle, your pipeline generates ${fmtCurrency(dailyVelocity)} per day (${fmtCurrency(monthlyVelocity)}/month).`,
        improvementOpportunities: [
          'Compressing sales cycle length directly increases daily cash generation without requiring extra lead volume.',
          'Improving win rate on high-value opportunities multiplies velocity across the entire active pipeline.',
        ],
        assumptionsAndLimitations: [
          'Assumes uniform deal progression across the entered sales cycle duration.',
          'Outputs reflect the exact inputs provided and do not account for seasonal spikes.',
        ],
        normalizedInputs: { opportunities, winRatePct, avgContractValue, salesCycleDays },
      };
    }

    case '02': {
      const stages = Array.isArray(rawInputs.stages) ? rawInputs.stages : [];
      if (stages.length < 2) {
        throw new Error('At least 2 pipeline stages are required.');
      }
      const parsed = stages.map((s: any, i: number) => ({
        name: String(s?.name || `Stage ${i + 1}`).trim(),
        count: num(s?.count),
      }));
      for (const st of parsed) {
        requireNonNegative(st.count, `Deal count for ${st.name}`);
      }
      const total = parsed.reduce((acc, s) => acc + s.count, 0);
      requirePositive(total, 'Total Deals Across Stages');

      let entropy = 0;
      const chartData = parsed.map((s) => {
        const p = s.count / total;
        if (p > 0) entropy += -p * Math.log2(p);
        return { stage: s.name, sharePct: Number((p * 100).toFixed(1)), count: s.count };
      });
      const maxEntropy = Math.log2(parsed.length);
      const predictabilityPct = maxEntropy > 0 ? Math.max(0, Math.min(100, (1 - entropy / maxEntropy) * 100)) : 100;

      return {
        modelNumber: '02',
        modelName: 'Funnel Entropy Model',
        category: 'Revenue Intelligence',
        calculationVersion: CALC_VERSION,
        executedAt,
        primaryResult: {
          label: 'Funnel Entropy Index',
          value: `${entropy.toFixed(3)} bits`,
          numericValue: entropy,
          tone: predictabilityPct >= 40 ? 'emerald' : 'amber',
          helper: `Max possible entropy for ${parsed.length} stages is ${maxEntropy.toFixed(3)} bits`,
        },
        supportingKpis: [
          { label: 'Total Deals Analyzed', value: total.toLocaleString(), numericValue: total, tone: 'blue' },
          { label: 'Stage Predictability', value: `${predictabilityPct.toFixed(1)}%`, numericValue: predictabilityPct, tone: 'emerald' },
          { label: 'Active Stages', value: String(parsed.length), numericValue: parsed.length, tone: 'slate' },
        ],
        charts: [
          {
            title: 'Pipeline Stage Concentration (%)',
            chartType: 'bar',
            xKey: 'stage',
            yKeys: [{ key: 'sharePct', label: 'Stage Share (%)', color: '#2563EB' }],
            data: chartData,
          },
        ],
        interpretation: `Lower entropy indicates deals are concentrated in predictable stages, whereas higher entropy (${entropy.toFixed(3)} bits) indicates dispersion across ${parsed.length} stages.`,
        improvementOpportunities: [
          'Enforce clearer stage exit criteria in stages with high deal dispersion.',
        ],
        assumptionsAndLimitations: [
          'Entropy depends solely on the current snapshot distribution across stages.',
        ],
        normalizedInputs: { stages: parsed },
      };
    }

    case '03': {
      const priorWinPct = num(rawInputs.priorWinPct);
      const signalInWonPct = num(rawInputs.signalInWonPct);
      const overallSignalPct = num(rawInputs.overallSignalPct);

      requirePct(priorWinPct, 'Baseline Win Rate (%)', false);
      requirePct(signalInWonPct, 'Signal Frequency in Won Deals (%)', true);
      requirePct(overallSignalPct, 'Overall Signal Frequency (%)', false);

      const prior = priorWinPct / 100;
      const likelihood = signalInWonPct / 100;
      const evidence = overallSignalPct / 100;

      if (likelihood * prior > evidence) {
        throw new Error(
          'Inconsistent probabilities: (Baseline Win Rate × Signal in Won Deals) cannot exceed Overall Signal Frequency.'
        );
      }

      const posteriorPct = ((likelihood * prior) / evidence) * 100;
      const lift = posteriorPct / priorWinPct;

      return {
        modelNumber: '03',
        modelName: 'Bayesian Win Probability',
        category: 'Revenue Intelligence',
        calculationVersion: CALC_VERSION,
        executedAt,
        primaryResult: {
          label: 'Updated Win Probability',
          value: `${posteriorPct.toFixed(1)}%`,
          numericValue: posteriorPct,
          tone: posteriorPct >= priorWinPct ? 'emerald' : 'amber',
          helper: 'Posterior probability given observed buyer signal',
        },
        supportingKpis: [
          { label: 'Baseline Win Rate', value: `${priorWinPct.toFixed(1)}%`, numericValue: priorWinPct, tone: 'slate' },
          { label: 'Probability Lift', value: `${lift.toFixed(2)}x`, numericValue: lift, tone: 'blue' },
          { label: 'Absolute Shift', value: `${(posteriorPct - priorWinPct >= 0 ? '+' : '')}${(posteriorPct - priorWinPct).toFixed(1)} pts`, tone: 'emerald' },
        ],
        charts: [
          {
            title: 'Win Probability Comparison',
            chartType: 'bar',
            xKey: 'state',
            yKeys: [{ key: 'probability', label: 'Win Probability (%)', color: '#2563EB' }],
            data: [
              { state: 'Baseline (Before Signal)', probability: Number(priorWinPct.toFixed(1)) },
              { state: 'Updated (After Signal)', probability: Number(posteriorPct.toFixed(1)) },
            ],
          },
        ],
        interpretation: `Observing this buyer signal shifts win probability from ${priorWinPct.toFixed(1)}% to ${posteriorPct.toFixed(1)}% (${lift.toFixed(2)}x lift).`,
        improvementOpportunities: [
          'Prioritize deal coaching and executive sponsorship on opportunities exhibiting high-lift signals.',
        ],
        assumptionsAndLimitations: [
          'Accuracy depends on historical signal rates measured across comparable deal cohorts.',
        ],
        normalizedInputs: { priorWinPct, signalInWonPct, overallSignalPct },
      };
    }

    case '04': {
      const stages = Array.isArray(rawInputs.stages) ? rawInputs.stages : [];
      const steps = Math.min(12, Math.max(1, Math.round(num(rawInputs.steps, 3))));
      if (stages.length < 2 || stages.length > 6) {
        throw new Error('Provide between 2 and 6 funnel stages.');
      }
      const names = stages.map((s: any, i: number) => String(s?.name || `Stage ${i + 1}`).trim());
      let stateVec = stages.map((s: any) => {
        const c = num(s?.count);
        requireNonNegative(c, `Initial count for ${s?.name || 'stage'}`);
        return c;
      });
      const matrix: number[][] = stages.map((s: any, i: number) => {
        const row = Array.isArray(s?.transitionsPct) ? s.transitionsPct : [];
        if (row.length !== stages.length) {
          throw new Error(`Transition row for ${names[i]} must have ${stages.length} percentages.`);
        }
        const probs = row.map((v: any) => {
          const p = num(v);
          requirePct(p, `Transition % from ${names[i]}`);
          return p / 100;
        });
        const rowSum = probs.reduce((a: number, b: number) => a + b, 0);
        if (rowSum > 1.005) {
          throw new Error(`Transition probabilities from ${names[i]} exceed 100% (${(rowSum * 100).toFixed(1)}%).`);
        }
        return probs;
      });

      const trajectory: Array<Record<string, string | number>> = [];
      for (let t = 0; t <= steps; t++) {
        const point: Record<string, string | number> = { step: `Period ${t}` };
        names.forEach((n, idx) => {
          point[n] = Number(stateVec[idx].toFixed(1));
        });
        trajectory.push(point);
        if (t === steps) break;

        const nextVec = new Array(stages.length).fill(0);
        for (let i = 0; i < stages.length; i++) {
          for (let j = 0; j < stages.length; j++) {
            nextVec[j] += stateVec[i] * matrix[i][j];
          }
        }
        stateVec = nextVec;
      }

      const finalTotal = stateVec.reduce((a, b) => a + b, 0);
      const terminalCount = stateVec[stateVec.length - 1];

      return {
        modelNumber: '04',
        modelName: 'Markov Sales Funnel Model',
        category: 'Pipeline Mathematics',
        calculationVersion: CALC_VERSION,
        executedAt,
        primaryResult: {
          label: `Projected ${names[names.length - 1]} (Period ${steps})`,
          value: terminalCount.toFixed(1),
          numericValue: terminalCount,
          unit: 'Opportunities',
          tone: 'emerald',
          helper: 'Projected volume reaching final stage',
        },
        supportingKpis: [
          { label: 'Total Projected Active', value: finalTotal.toFixed(1), numericValue: finalTotal, tone: 'blue' },
          { label: 'Forecast Horizon', value: `${steps} periods`, numericValue: steps, tone: 'slate' },
        ],
        charts: [
          {
            title: 'Projected Funnel Distribution Over Time',
            chartType: 'line',
            xKey: 'step',
            yKeys: names.map((n, idx) => ({
              key: n,
              label: n,
              color: ['#2563EB', '#10B981', '#0EA5E9', '#6366F1', '#F59E0B', '#64748B'][idx % 6],
            })),
            data: trajectory,
          },
        ],
        interpretation: `After ${steps} transition periods, ${terminalCount.toFixed(1)} opportunities are projected to reach ${names[names.length - 1]}.`,
        improvementOpportunities: [
          'Increasing stage-to-stage forward transition rates compounds terminal closed volume across periods.',
        ],
        assumptionsAndLimitations: [
          'Assumes transition probabilities remain stationary across the forecast horizon.',
        ],
        normalizedInputs: { stages, steps },
      };
    }

    case '05': {
      const stages = Array.isArray(rawInputs.stages) ? rawInputs.stages : [];
      if (stages.length === 0) throw new Error('At least 1 pipeline stage is required.');

      let totalLost = 0;
      let totalExposure = 0;
      let worstStage = '';
      let worstRate = -1;

      const stageResults = stages.map((s: any, idx: number) => {
        const name = String(s?.name || `Stage ${idx + 1}`).trim();
        const active = num(s?.active);
        const entered = num(s?.entered);
        const lost = num(s?.lost);
        requireNonNegative(active, `Active deals in ${name}`);
        requireNonNegative(entered, `Entered deals in ${name}`);
        requireNonNegative(lost, `Lost deals in ${name}`);
        const denom = active + entered;
        if (denom <= 0) throw new Error(`Active + Entered deals for ${name} must be > 0.`);
        const ratePct = (lost / denom) * 100;
        totalLost += lost;
        totalExposure += denom;
        if (ratePct > worstRate) {
          worstRate = ratePct;
          worstStage = name;
        }
        return { stage: name, leakagePct: Number(ratePct.toFixed(1)), lost, exposure: denom };
      });

      const overallPct = (totalLost / totalExposure) * 100;

      return {
        modelNumber: '05',
        modelName: 'Pipeline Leakage Function',
        category: 'Pipeline Mathematics',
        calculationVersion: CALC_VERSION,
        executedAt,
        primaryResult: {
          label: 'Overall Pipeline Leakage Rate',
          value: `${overallPct.toFixed(1)}%`,
          numericValue: overallPct,
          tone: overallPct > 35 ? 'rose' : 'amber',
          helper: `${totalLost} lost out of ${totalExposure} total stage opportunities`,
        },
        supportingKpis: [
          { label: 'Highest-Leakage Stage', value: worstStage, tone: 'rose' },
          { label: 'Peak Stage Leakage', value: `${worstRate.toFixed(1)}%`, numericValue: worstRate, tone: 'amber' },
          { label: 'Total Deals Lost', value: totalLost.toLocaleString(), numericValue: totalLost, tone: 'slate' },
        ],
        charts: [
          {
            title: 'Leakage Rate by Pipeline Stage (%)',
            chartType: 'bar',
            xKey: 'stage',
            yKeys: [{ key: 'leakagePct', label: 'Leakage (%)', color: '#EF4444' }],
            data: stageResults,
          },
        ],
        interpretation: `Highest attrition occurs in "${worstStage}" at ${worstRate.toFixed(1)}% leakage.`,
        improvementOpportunities: [
          `Audit qualification and deal-review gates in "${worstStage}" to curb preventable losses.`,
        ],
        assumptionsAndLimitations: [
          'Measures gross opportunity exits relative to active plus newly entered deals in the period.',
        ],
        normalizedInputs: { stages },
      };
    }

    case '06': {
      const pctDeltaRevenue = num(rawInputs.pctDeltaRevenue);
      const pctDeltaConversion = num(rawInputs.pctDeltaConversion);
      if (!Number.isFinite(pctDeltaRevenue)) throw new Error('Revenue change (%) is required.');
      if (!Number.isFinite(pctDeltaConversion) || pctDeltaConversion === 0) {
        throw new Error('Stage conversion change (%) must be non-zero.');
      }
      const elasticity = pctDeltaRevenue / pctDeltaConversion;
      const absE = Math.abs(elasticity);
      const classification = absE > 1 ? 'Highly Elastic' : absE === 1 ? 'Unit Elastic' : 'Inelastic';

      return {
        modelNumber: '06',
        modelName: 'Stage Conversion Elasticity',
        category: 'Pipeline Mathematics',
        calculationVersion: CALC_VERSION,
        executedAt,
        primaryResult: {
          label: 'Conversion Elasticity',
          value: elasticity.toFixed(2),
          numericValue: elasticity,
          tone: absE >= 1 ? 'emerald' : 'blue',
          helper: classification,
        },
        supportingKpis: [
          { label: 'Revenue Shift', value: `${pctDeltaRevenue >= 0 ? '+' : ''}${pctDeltaRevenue.toFixed(1)}%`, tone: 'blue' },
          { label: 'Conversion Shift', value: `${pctDeltaConversion >= 0 ? '+' : ''}${pctDeltaConversion.toFixed(1)}%`, tone: 'slate' },
          { label: 'Sensitivity Class', value: classification, tone: 'emerald' },
        ],
        charts: [
          {
            title: 'Projected Revenue Impact Across Conversion Lifts',
            chartType: 'line',
            xKey: 'convLift',
            yKeys: [{ key: 'revLift', label: 'Projected Revenue Change (%)', color: '#2563EB' }],
            data: [5, 10, 15, 20, 25].map((c) => ({
              convLift: `+${c}%`,
              revLift: Number((c * elasticity).toFixed(1)),
            })),
          },
        ],
        interpretation: `Each 1% improvement in stage conversion corresponds to a ${elasticity.toFixed(2)}% change in closed revenue (${classification}).`,
        improvementOpportunities: [
          absE >= 1
            ? 'This stage is a high-leverage bottleneck; focus enablement here first.'
            : 'Focus on upstream volume or deal size alongside stage conversion.',
        ],
        assumptionsAndLimitations: [
          'Assumes linear local elasticity within the observed operating range.',
        ],
        normalizedInputs: { pctDeltaRevenue, pctDeltaConversion },
      };
    }

    case '07': {
      const quotaTarget = num(rawInputs.quotaTarget);
      const deals = Array.isArray(rawInputs.deals) ? rawInputs.deals : [];
      requirePositive(quotaTarget, 'Revenue Quota Target');
      if (deals.length === 0) throw new Error('At least 1 active deal is required.');

      let weightedSum = 0;
      let rawSum = 0;
      const chartData = deals.map((d: any, i: number) => {
        const name = String(d?.name || `Deal ${i + 1}`).trim();
        const val = num(d?.value);
        const prob = num(d?.winProbabilityPct);
        requireNonNegative(val, `Value for ${name}`);
        requirePct(prob, `Win probability for ${name}`);
        const expected = val * (prob / 100);
        rawSum += val;
        weightedSum += expected;
        return { deal: name, rawValue: val, expectedValue: Math.round(expected) };
      });

      const confidenceRatio = weightedSum / quotaTarget;
      const rawCoverage = rawSum / quotaTarget;

      return {
        modelNumber: '07',
        modelName: 'Pipeline Coverage Confidence',
        category: 'Pipeline Mathematics',
        calculationVersion: CALC_VERSION,
        executedAt,
        primaryResult: {
          label: 'Confidence-Adjusted Coverage',
          value: `${confidenceRatio.toFixed(2)}x`,
          numericValue: confidenceRatio,
          tone: confidenceRatio >= 1.2 ? 'emerald' : confidenceRatio >= 1 ? 'blue' : 'rose',
          helper: `Quota target: ${fmtCurrency(quotaTarget)}`,
        },
        supportingKpis: [
          { label: 'Probability-Weighted Pipeline', value: fmtCurrency(weightedSum), numericValue: weightedSum, tone: 'blue' },
          { label: 'Unweighted Pipeline', value: fmtCurrency(rawSum), numericValue: rawSum, tone: 'slate' },
          { label: 'Unweighted Coverage', value: `${rawCoverage.toFixed(2)}x`, numericValue: rawCoverage, tone: 'slate' },
          { label: 'Quota Surplus / Gap', value: fmtCurrency(weightedSum - quotaTarget), tone: weightedSum >= quotaTarget ? 'emerald' : 'rose' },
        ],
        charts: [
          {
            title: 'Deal Value vs Probability-Weighted Contribution',
            chartType: 'bar',
            xKey: 'deal',
            yKeys: [
              { key: 'rawValue', label: 'Unweighted Value ($)', color: '#94A3B8' },
              { key: 'expectedValue', label: 'Weighted Value ($)', color: '#2563EB' },
            ],
            data: chartData,
          },
        ],
        interpretation: `Your probability-weighted pipeline covers ${confidenceRatio.toFixed(2)}x of the ${fmtCurrency(quotaTarget)} target.`,
        improvementOpportunities: [
          confidenceRatio < 1
            ? 'Increase qualified pipeline generation or accelerate high-probability opportunities to close the coverage deficit.'
            : 'Maintain stage-gate discipline on top weighted deals to protect quota attainment.',
        ],
        assumptionsAndLimitations: [
          'Relies on accurate deal-level win probabilities.',
        ],
        normalizedInputs: { quotaTarget, deals },
      };
    }

    case '08': {
      const cycleDays = Array.isArray(rawInputs.cycleDays)
        ? rawInputs.cycleDays.map((x) => num(x)).filter((x) => Number.isFinite(x))
        : [];
      if (cycleDays.length < 2) throw new Error('Enter at least 2 closed deal cycle durations (in days).');
      for (const d of cycleDays) requirePositive(d, 'Deal cycle duration');

      const n = cycleDays.length;
      const mean = cycleDays.reduce((a, b) => a + b, 0) / n;
      const variance = cycleDays.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / n;
      const stdDev = Math.sqrt(variance);
      const cvPct = (stdDev / mean) * 100;

      return {
        modelNumber: '08',
        modelName: 'Sales Cycle Variance',
        category: 'Pipeline Mathematics',
        calculationVersion: CALC_VERSION,
        executedAt,
        primaryResult: {
          label: 'Cycle Standard Deviation',
          value: `${stdDev.toFixed(1)} days`,
          numericValue: stdDev,
          tone: cvPct <= 25 ? 'emerald' : 'amber',
          helper: `Mean cycle: ${mean.toFixed(1)} days across ${n} deals`,
        },
        supportingKpis: [
          { label: 'Mean Sales Cycle', value: `${mean.toFixed(1)} days`, numericValue: mean, tone: 'blue' },
          { label: 'Cycle Variance', value: `${variance.toFixed(1)} days²`, numericValue: variance, tone: 'slate' },
          { label: 'Coefficient of Variation', value: `${cvPct.toFixed(1)}%`, numericValue: cvPct, tone: 'amber' },
        ],
        charts: [
          {
            title: 'Historical Deal Cycle Lengths (Days)',
            chartType: 'bar',
            xKey: 'deal',
            yKeys: [{ key: 'days', label: 'Cycle Length (Days)', color: '#2563EB' }],
            data: cycleDays.map((d, i) => ({ deal: `Deal ${i + 1}`, days: d })),
          },
        ],
        interpretation: `Closed deals average ${mean.toFixed(1)} days with a standard deviation of ${stdDev.toFixed(1)} days (${cvPct.toFixed(1)}% relative dispersion).`,
        improvementOpportunities: [
          'Standardize procurement and security review steps to compress outlier long-cycle deals.',
        ],
        assumptionsAndLimitations: [
          'Population variance computed directly from the entered sample of closed deals.',
        ],
        normalizedInputs: { cycleDays },
      };
    }

    case '09': {
      const expectedForecast = num(rawInputs.expectedForecast);
      const confidenceLevel = String(rawInputs.confidenceLevel || '95');
      const stdError = num(rawInputs.forecastStdError);
      const sampleSize = Math.round(num(rawInputs.sampleSize));

      requireNonNegative(expectedForecast, 'Expected Forecast');
      requireNonNegative(stdError, 'Forecast Standard Error');
      requirePositive(sampleSize, 'Cohort Sample Size');

      const zMap: Record<string, number> = { '90': 1.645, '95': 1.96, '99': 2.576 };
      const z = zMap[confidenceLevel] || 1.96;
      const margin = z * (stdError / Math.sqrt(sampleSize));
      const lower = Math.max(0, expectedForecast - margin);
      const upper = expectedForecast + margin;

      return {
        modelNumber: '09',
        modelName: 'Revenue Forecast Confidence Interval',
        category: 'Predictive Revenue',
        calculationVersion: CALC_VERSION,
        executedAt,
        primaryResult: {
          label: `${confidenceLevel}% Confidence Interval`,
          value: `${fmtCurrency(lower)} – ${fmtCurrency(upper)}`,
          tone: 'blue',
          helper: `Point estimate: ${fmtCurrency(expectedForecast)} (±${fmtCurrency(margin)})`,
        },
        supportingKpis: [
          { label: 'Conservative Bound', value: fmtCurrency(lower), numericValue: lower, tone: 'amber' },
          { label: 'Expected Point Forecast', value: fmtCurrency(expectedForecast), numericValue: expectedForecast, tone: 'blue' },
          { label: 'Upside Bound', value: fmtCurrency(upper), numericValue: upper, tone: 'emerald' },
          { label: 'Margin of Error', value: `±${fmtCurrency(margin)}`, numericValue: margin, tone: 'slate' },
        ],
        charts: [
          {
            title: `Forecast Range (${confidenceLevel}% Confidence)`,
            chartType: 'bar',
            xKey: 'bound',
            yKeys: [{ key: 'amount', label: 'Forecast ($)', color: '#2563EB' }],
            data: [
              { bound: 'Lower Bound', amount: Math.round(lower) },
              { bound: 'Expected Point', amount: Math.round(expectedForecast) },
              { bound: 'Upper Bound', amount: Math.round(upper) },
            ],
          },
        ],
        interpretation: `With ${confidenceLevel}% statistical confidence, realized revenue is bounded between ${fmtCurrency(lower)} and ${fmtCurrency(upper)}.`,
        improvementOpportunities: [
          'Expanding active independent deal count or reducing deal-level variance narrows forecast uncertainty.',
        ],
        assumptionsAndLimitations: [
          'Assumes independent deal outcomes and normally distributed forecast error.',
        ],
        normalizedInputs: { expectedForecast, confidenceLevel, stdError, sampleSize },
      };
    }

    case '10': {
      const deals = Array.isArray(rawInputs.deals) ? rawInputs.deals : [];
      const iterations = Math.min(3000, Math.max(100, Math.round(num(rawInputs.iterations, 1000))));
      if (deals.length === 0) throw new Error('At least 1 opportunity is required.');

      const parsedDeals = deals.map((d: any, i: number) => {
        const val = num(d?.value);
        const prob = num(d?.winProbabilityPct);
        requireNonNegative(val, `Deal ${i + 1} value`);
        requirePct(prob, `Deal ${i + 1} win probability`);
        return { value: val, p: prob / 100 };
      });

      const outcomes: number[] = [];
      for (let k = 0; k < iterations; k++) {
        let sum = 0;
        for (const d of parsedDeals) {
          if (Math.random() < d.p) sum += d.value;
        }
        outcomes.push(sum);
      }
      outcomes.sort((a, b) => a - b);

      const p10 = outcomes[Math.floor(iterations * 0.1)];
      const p50 = outcomes[Math.floor(iterations * 0.5)];
      const p90 = outcomes[Math.floor(iterations * 0.9)];
      const mean = outcomes.reduce((a, b) => a + b, 0) / iterations;

      const min = outcomes[0];
      const max = outcomes[outcomes.length - 1];
      const bucketCount = 6;
      const step = Math.max(1, (max - min) / bucketCount);
      const histogram = Array.from({ length: bucketCount }, (_, i) => {
        const lo = min + i * step;
        const hi = i === bucketCount - 1 ? max + 1 : lo + step;
        const freq = outcomes.filter((v) => v >= lo && v < hi).length;
        return { range: `${fmtCurrency(lo)}`, simulations: freq };
      });

      return {
        modelNumber: '10',
        modelName: 'Monte Carlo Revenue Simulation',
        category: 'Predictive Revenue',
        calculationVersion: CALC_VERSION,
        executedAt,
        primaryResult: {
          label: 'Median Simulated Revenue (P50)',
          value: fmtCurrency(p50),
          numericValue: p50,
          tone: 'blue',
          helper: `${iterations.toLocaleString()} simulated pipeline outcomes`,
        },
        supportingKpis: [
          { label: 'Conservative Case (P10)', value: fmtCurrency(p10), numericValue: p10, tone: 'amber' },
          { label: 'Expected Mean', value: fmtCurrency(mean), numericValue: mean, tone: 'blue' },
          { label: 'Upside Case (P90)', value: fmtCurrency(p90), numericValue: p90, tone: 'emerald' },
        ],
        charts: [
          {
            title: 'Simulated Revenue Distribution',
            chartType: 'bar',
            xKey: 'range',
            yKeys: [{ key: 'simulations', label: 'Run Frequency', color: '#2563EB' }],
            data: histogram,
          },
        ],
        interpretation: `Across ${iterations.toLocaleString()} stochastic runs, median revenue is ${fmtCurrency(p50)}, with 80% of outcomes falling between ${fmtCurrency(p10)} (P10) and ${fmtCurrency(p90)} (P90).`,
        improvementOpportunities: [
          'De-risk binary whale deals to lift the conservative P10 floor.',
        ],
        assumptionsAndLimitations: [
          'Assumes independent deal win probabilities across opportunities.',
        ],
        normalizedInputs: { deals: parsedDeals, iterations },
      };
    }

    case '11': {
      const deals = Array.isArray(rawInputs.deals) ? rawInputs.deals : [];
      if (deals.length === 0) throw new Error('At least 1 opportunity is required.');
      let totalErv = 0;
      let totalAcv = 0;
      const chartData = deals.map((d: any, i: number) => {
        const name = String(d?.name || `Opportunity ${i + 1}`).trim();
        const acv = num(d?.acv);
        const prob = num(d?.winProbabilityPct);
        requireNonNegative(acv, `ACV for ${name}`);
        requirePct(prob, `Win probability for ${name}`);
        const erv = acv * (prob / 100);
        totalAcv += acv;
        totalErv += erv;
        return { opportunity: name, acv, erv: Math.round(erv) };
      });
      const avgProb = totalAcv > 0 ? (totalErv / totalAcv) * 100 : 0;

      return {
        modelNumber: '11',
        modelName: 'Expected Revenue Value (ERV)',
        category: 'Predictive Revenue',
        calculationVersion: CALC_VERSION,
        executedAt,
        primaryResult: {
          label: 'Total Expected Revenue Value',
          value: fmtCurrency(totalErv),
          numericValue: totalErv,
          tone: 'emerald',
          helper: `From ${fmtCurrency(totalAcv)} unweighted pipeline`,
        },
        supportingKpis: [
          { label: 'Unweighted Pipeline', value: fmtCurrency(totalAcv), numericValue: totalAcv, tone: 'slate' },
          { label: 'Weighted Win Share', value: `${avgProb.toFixed(1)}%`, numericValue: avgProb, tone: 'blue' },
          { label: 'Opportunities Evaluated', value: String(deals.length), numericValue: deals.length, tone: 'slate' },
        ],
        charts: [
          {
            title: 'Expected Revenue Value by Opportunity',
            chartType: 'bar',
            xKey: 'opportunity',
            yKeys: [{ key: 'erv', label: 'Expected Value ($)', color: '#10B981' }],
            data: chartData,
          },
        ],
        interpretation: `The risk-adjusted expected revenue across ${deals.length} opportunities is ${fmtCurrency(totalErv)}.`,
        improvementOpportunities: [
          'Focus rep capacity on opportunities with the highest expected value contribution.',
        ],
        assumptionsAndLimitations: [
          'Expected value is a linear expectation across independent opportunities.',
        ],
        normalizedInputs: { deals },
      };
    }

    case '13': {
      const initialValue = num(rawInputs.initialValue);
      const decayRate = num(rawInputs.decayRate);
      const elapsedTime = num(rawInputs.elapsedTime);

      requirePositive(initialValue, 'Initial Lead Value');
      requireNonNegative(decayRate, 'Decay Rate');
      requireNonNegative(elapsedTime, 'Elapsed Response Time');

      const remainingValue = initialValue * Math.exp(-decayRate * elapsedTime);
      const retentionPct = (remainingValue / initialValue) * 100;
      const lostPct = 100 - retentionPct;
      const horizon = Math.max(1, elapsedTime * 2);
      const curve = Array.from({ length: 7 }, (_, i) => {
        const t = (horizon / 6) * i;
        return {
          time: `${t.toFixed(1)}`,
          value: Number((initialValue * Math.exp(-decayRate * t)).toFixed(2)),
        };
      });

      return {
        modelNumber: '13',
        modelName: 'Lead Decay Function',
        category: 'Marketing Mathematics',
        calculationVersion: CALC_VERSION,
        executedAt,
        primaryResult: {
          label: 'Remaining Lead Value',
          value: remainingValue.toFixed(2),
          numericValue: remainingValue,
          tone: retentionPct >= 60 ? 'emerald' : 'rose',
          helper: `${retentionPct.toFixed(1)}% of initial lead responsiveness retained`,
        },
        supportingKpis: [
          { label: 'Initial Lead Value', value: initialValue.toFixed(2), numericValue: initialValue, tone: 'blue' },
          { label: 'Value Retained', value: `${retentionPct.toFixed(1)}%`, numericValue: retentionPct, tone: 'emerald' },
          { label: 'Responsiveness Lost', value: `${lostPct.toFixed(1)}%`, numericValue: lostPct, tone: 'rose' },
        ],
        charts: [
          {
            title: 'Lead Value Decay Over Response Time',
            chartType: 'area',
            xKey: 'time',
            yKeys: [{ key: 'value', label: 'Remaining Value', color: '#2563EB' }],
            data: curve,
          },
        ],
        interpretation: `After ${elapsedTime} time units, lead responsiveness retains ${retentionPct.toFixed(1)}% of its initial value (${lostPct.toFixed(1)}% decay).`,
        improvementOpportunities: [
          'Automate first-touch outreach and routing to minimize speed-to-lead decay.',
        ],
        assumptionsAndLimitations: [
          'Uses continuous exponential decay based on the entered decay constant.',
        ],
        normalizedInputs: { initialValue, decayRate, elapsedTime },
      };
    }

    case '14': {
      const invalid = num(rawInputs.invalidRecords);
      const departed = num(rawInputs.departedContacts);
      const stale = num(rawInputs.staleRecords);
      const total = num(rawInputs.totalRecords);

      requireNonNegative(invalid, 'Invalid Records');
      requireNonNegative(departed, 'Departed Contacts');
      requireNonNegative(stale, 'Stale Records');
      requirePositive(total, 'Total CRM Records');

      const decayedTotal = invalid + departed + stale;
      if (decayedTotal > total) {
        throw new Error('Sum of invalid, departed, and stale records cannot exceed Total CRM Records.');
      }

      const decayRatePct = (decayedTotal / total) * 100;
      const healthyCount = total - decayedTotal;

      return {
        modelNumber: '14',
        modelName: 'CRM Data Decay Index',
        category: 'Marketing Mathematics',
        calculationVersion: CALC_VERSION,
        executedAt,
        primaryResult: {
          label: 'CRM Data Decay Rate',
          value: `${decayRatePct.toFixed(1)}%`,
          numericValue: decayRatePct,
          tone: decayRatePct <= 15 ? 'emerald' : 'rose',
          helper: `${decayedTotal.toLocaleString()} decayed of ${total.toLocaleString()} records`,
        },
        supportingKpis: [
          { label: 'Healthy Records', value: healthyCount.toLocaleString(), numericValue: healthyCount, tone: 'emerald' },
          { label: 'Decayed Records', value: decayedTotal.toLocaleString(), numericValue: decayedTotal, tone: 'rose' },
          { label: 'Health Score', value: `${(100 - decayRatePct).toFixed(1)}%`, tone: 'blue' },
        ],
        charts: [
          {
            title: 'CRM Database Composition',
            chartType: 'bar',
            xKey: 'segment',
            yKeys: [{ key: 'records', label: 'Records', color: '#2563EB' }],
            data: [
              { segment: 'Healthy', records: healthyCount },
              { segment: 'Invalid', records: invalid },
              { segment: 'Departed', records: departed },
              { segment: 'Stale', records: stale },
            ],
          },
        ],
        interpretation: `${decayRatePct.toFixed(1)}% of your CRM database is currently decayed (${healthyCount.toLocaleString()} verified usable records).`,
        improvementOpportunities: [
          'Schedule automated enrichment and bounce-verification hygiene sweeps.',
        ],
        assumptionsAndLimitations: [
          'Assumes invalid, departed, and stale categories are mutually exclusive counts.',
        ],
        normalizedInputs: { invalid, departed, stale, total },
      };
    }

    case '15': {
      const periods = Array.isArray(rawInputs.periods) ? rawInputs.periods : [];
      const discountRatePct = num(rawInputs.discountRatePct);
      if (periods.length === 0) throw new Error('At least 1 customer period is required.');
      requireNonNegative(discountRatePct, 'Discount Rate (%)');

      const d = discountRatePct / 100;
      let totalClv = 0;
      const chartData = periods.map((p: any, t: number) => {
        const rev = num(p?.revenue);
        const marginPct = num(p?.grossMarginPct);
        const survivalPct = num(p?.survivalRatePct);
        requireNonNegative(rev, `Period ${t + 1} revenue`);
        requirePct(marginPct, `Period ${t + 1} gross margin`);
        requirePct(survivalPct, `Period ${t + 1} survival rate`);
        const pv = (rev * (marginPct / 100) * (survivalPct / 100)) / Math.pow(1 + d, t);
        totalClv += pv;
        return { period: `Period ${t + 1}`, discountedProfit: Math.round(pv) };
      });

      return {
        modelNumber: '15',
        modelName: 'Customer Lifetime Value (Probabilistic)',
        category: 'Marketing Mathematics',
        calculationVersion: CALC_VERSION,
        executedAt,
        primaryResult: {
          label: 'Probabilistic Customer Lifetime Value',
          value: fmtCurrency(totalClv),
          numericValue: totalClv,
          tone: 'emerald',
          helper: `Net present margin across ${periods.length} periods`,
        },
        supportingKpis: [
          { label: 'Horizon Length', value: `${periods.length} periods`, numericValue: periods.length, tone: 'blue' },
          { label: 'Discount Rate', value: `${discountRatePct.toFixed(1)}%`, numericValue: discountRatePct, tone: 'slate' },
        ],
        charts: [
          {
            title: 'Discounted Expected Margin by Period',
            chartType: 'bar',
            xKey: 'period',
            yKeys: [{ key: 'discountedProfit', label: 'Present Value ($)', color: '#10B981' }],
            data: chartData,
          },
        ],
        interpretation: `Expected discounted contribution margin over ${periods.length} periods is ${fmtCurrency(totalClv)} per customer.`,
        improvementOpportunities: [
          'Improving retention survival rates in early periods yields the highest compounding CLV lift.',
        ],
        assumptionsAndLimitations: [
          'Period 1 is treated as t=0 (undiscounted) with subsequent periods discounted by the entered rate.',
        ],
        normalizedInputs: { periods, discountRatePct },
      };
    }

    case '16': {
      const channels = Array.isArray(rawInputs.channels)
        ? rawInputs.channels.map((c: any) => String(c).trim()).filter(Boolean)
        : [];
      const coalitions = (rawInputs.coalitions || {}) as Record<string, unknown>;
      const n = channels.length;
      if (n < 2 || n > 4) {
        throw new Error('Provide between 2 and 4 marketing channels for exact Shapley attribution.');
      }

      const factorial = (k: number): number => (k <= 1 ? 1 : k * factorial(k - 1));
      const getCoalitionValue = (subset: string[]): number => {
        if (subset.length === 0) return 0;
        const key = [...subset].sort().join('+');
        const v = num(coalitions[key], 0);
        requireNonNegative(v, `Coalition revenue for ${key}`);
        return v;
      };

      const shapleyValues: Record<string, number> = {};
      const totalFact = factorial(n);

      for (let i = 0; i < n; i++) {
        const ch = channels[i];
        const others = channels.filter((_, idx) => idx !== i);
        let phi = 0;
        const subsetCount = 1 << others.length;
        for (let mask = 0; mask < subsetCount; mask++) {
          const subset: string[] = [];
          for (let b = 0; b < others.length; b++) {
            if (mask & (1 << b)) subset.push(others[b]);
          }
          const sSize = subset.length;
          const weight = (factorial(sSize) * factorial(n - sSize - 1)) / totalFact;
          const vWith = getCoalitionValue([...subset, ch]);
          const vWithout = getCoalitionValue(subset);
          phi += weight * (vWith - vWithout);
        }
        shapleyValues[ch] = phi;
      }

      const totalAttributed = Object.values(shapleyValues).reduce((a, b) => a + b, 0);
      const topChannel = Object.entries(shapleyValues).sort((a, b) => b[1] - a[1])[0];

      return {
        modelNumber: '16',
        modelName: 'Marketing Attribution Model',
        category: 'Marketing Mathematics',
        calculationVersion: CALC_VERSION,
        executedAt,
        primaryResult: {
          label: 'Total Attributed Revenue',
          value: fmtCurrency(totalAttributed),
          numericValue: totalAttributed,
          tone: 'blue',
          helper: `Top contributor: ${topChannel?.[0] || '—'}`,
        },
        supportingKpis: channels.map((ch) => ({
          label: `${ch} Credit`,
          value: fmtCurrency(shapleyValues[ch] || 0),
          numericValue: shapleyValues[ch] || 0,
          tone: 'emerald',
        })),
        charts: [
          {
            title: 'Attributed Revenue by Channel ($)',
            chartType: 'bar',
            xKey: 'channel',
            yKeys: [{ key: 'revenue', label: 'Attributed Revenue ($)', color: '#2563EB' }],
            data: channels.map((ch) => ({ channel: ch, revenue: Math.round(shapleyValues[ch] || 0) })),
          },
        ],
        interpretation: `"${topChannel?.[0]}" receives the largest fair attribution share at ${fmtCurrency(topChannel?.[1] || 0)} across all channel combinations.`,
        improvementOpportunities: [
          'Reallocate budget toward channels with higher marginal attribution contribution.',
        ],
        assumptionsAndLimitations: [
          'Requires coalition revenue estimates for channel combinations; omitted combinations default to $0.',
        ],
        normalizedInputs: { channels, coalitions },
      };
    }

    case '17': {
      const clv = num(rawInputs.clv);
      const cac = num(rawInputs.cac);
      requireNonNegative(clv, 'Customer Lifetime Value');
      requirePositive(cac, 'Customer Acquisition Cost');

      const ratio = clv / cac;
      const netMargin = clv - cac;

      return {
        modelNumber: '17',
        modelName: 'Customer Acquisition Efficiency',
        category: 'Marketing Mathematics',
        calculationVersion: CALC_VERSION,
        executedAt,
        primaryResult: {
          label: 'LTV : CAC Ratio',
          value: `${ratio.toFixed(2)} : 1`,
          numericValue: ratio,
          tone: ratio >= 3 ? 'emerald' : ratio >= 1 ? 'amber' : 'rose',
          helper: ratio >= 3 ? 'Healthy unit economics' : 'Below 3:1 target threshold',
        },
        supportingKpis: [
          { label: 'Customer Lifetime Value', value: fmtCurrency(clv), numericValue: clv, tone: 'blue' },
          { label: 'Acquisition Cost (CAC)', value: fmtCurrency(cac), numericValue: cac, tone: 'slate' },
          { label: 'Net Unit Value', value: fmtCurrency(netMargin), numericValue: netMargin, tone: netMargin >= 0 ? 'emerald' : 'rose' },
        ],
        charts: [
          {
            title: 'Unit Economics Comparison',
            chartType: 'bar',
            xKey: 'metric',
            yKeys: [{ key: 'amount', label: 'Amount ($)', color: '#10B981' }],
            data: [
              { metric: 'CAC', amount: Math.round(cac) },
              { metric: 'CLV', amount: Math.round(clv) },
              { metric: 'Net Value', amount: Math.round(netMargin) },
            ],
          },
        ],
        interpretation: `Every $1 invested in customer acquisition returns ${fmtCurrency(ratio)} in lifetime gross contribution.`,
        improvementOpportunities: [
          ratio < 3
            ? 'Reduce CAC via higher-intent targeting or expand post-sale retention to lift CLV.'
            : 'Unit economics support scaling acquisition spend while monitoring payback.',
        ],
        assumptionsAndLimitations: [
          'Uses gross-margin CLV for accurate unit economic comparison.',
        ],
        normalizedInputs: { clv, cac },
      };
    }

    case '18': {
      const invites = num(rawInputs.invitesPerCustomer);
      const conversionPct = num(rawInputs.inviteConversionPct);
      const initialUsers = Math.max(1, num(rawInputs.initialCustomers, 100));

      requireNonNegative(invites, 'Invitations Sent per Customer');
      requirePct(conversionPct, 'Invitation Conversion Rate (%)');

      const kFactor = invites * (conversionPct / 100);
      let currentCohort = initialUsers;
      let totalUsers = initialUsers;
      const growthData = [{ cycle: 'Cycle 0', newUsers: Math.round(currentCohort), cumulative: Math.round(totalUsers) }];
      for (let c = 1; c <= 5; c++) {
        currentCohort = currentCohort * kFactor;
        totalUsers += currentCohort;
        growthData.push({
          cycle: `Cycle ${c}`,
          newUsers: Math.round(currentCohort),
          cumulative: Math.round(totalUsers),
        });
      }

      return {
        modelNumber: '18',
        modelName: 'Virality Coefficient',
        category: 'Marketing Mathematics',
        calculationVersion: CALC_VERSION,
        executedAt,
        primaryResult: {
          label: 'Virality Coefficient (K)',
          value: kFactor.toFixed(2),
          numericValue: kFactor,
          tone: kFactor >= 1 ? 'emerald' : 'blue',
          helper: kFactor >= 1 ? 'Self-sustaining exponential growth' : 'Sub-viral amplification',
        },
        supportingKpis: [
          { label: '5-Cycle Cumulative Users', value: Math.round(totalUsers).toLocaleString(), numericValue: totalUsers, tone: 'blue' },
          { label: 'Net Amplification', value: `${((totalUsers / initialUsers - 1) * 100).toFixed(1)}%`, tone: 'emerald' },
        ],
        charts: [
          {
            title: '5-Cycle Viral Cohort Projection',
            chartType: 'line',
            xKey: 'cycle',
            yKeys: [{ key: 'cumulative', label: 'Cumulative Users', color: '#2563EB' }],
            data: growthData,
          },
        ],
        interpretation: `A coefficient of ${kFactor.toFixed(2)} expands ${initialUsers} initial customers to ${Math.round(totalUsers).toLocaleString()} users over 5 referral cycles.`,
        improvementOpportunities: [
          'Increase referral conversion rate or embed sharing triggers into core product workflows.',
        ],
        assumptionsAndLimitations: [
          'Assumes constant referral conversion rate across cycles without market saturation.',
        ],
        normalizedInputs: { invites, conversionPct, initialUsers },
      };
    }

    case '23': {
      const actions = Array.isArray(rawInputs.actions) && rawInputs.actions.length > 0
        ? rawInputs.actions
        : [{
            name: String(rawInputs.actionName || 'Recommended Action'),
            successProbabilityPct: rawInputs.successProbabilityPct,
            valueImpact: rawInputs.valueImpact,
            executionCost: rawInputs.executionCost,
          }];

      const evaluated = actions.map((a: any, i: number) => {
        const name = String(a?.name || `Action ${i + 1}`).trim();
        const prob = num(a?.successProbabilityPct);
        const impact = num(a?.valueImpact);
        const cost = num(a?.executionCost);
        requirePct(prob, `Success probability for ${name}`);
        requireNonNegative(impact, `Value impact for ${name}`);
        requireNonNegative(cost, `Execution cost for ${name}`);
        const netExpectedValue = (prob / 100) * impact - cost;
        return { name, prob, impact, cost, netExpectedValue };
      });

      const best = [...evaluated].sort((a, b) => b.netExpectedValue - a.netExpectedValue)[0];

      return {
        modelNumber: '23',
        modelName: 'Next Best Action Score',
        category: 'AI Sales Mathematics',
        calculationVersion: CALC_VERSION,
        executedAt,
        primaryResult: {
          label: `Top Action: ${best.name}`,
          value: fmtCurrency(best.netExpectedValue),
          numericValue: best.netExpectedValue,
          tone: best.netExpectedValue > 0 ? 'emerald' : 'rose',
          helper: 'Expected net value after execution cost',
        },
        supportingKpis: [
          { label: 'Success Probability', value: `${best.prob.toFixed(1)}%`, numericValue: best.prob, tone: 'blue' },
          { label: 'Gross Value Impact', value: fmtCurrency(best.impact), numericValue: best.impact, tone: 'slate' },
          { label: 'Execution Cost', value: fmtCurrency(best.cost), numericValue: best.cost, tone: 'slate' },
        ],
        charts: [
          {
            title: 'Expected Net Value by Candidate Action ($)',
            chartType: 'bar',
            xKey: 'action',
            yKeys: [{ key: 'netValue', label: 'Expected Net Value ($)', color: '#10B981' }],
            data: evaluated.map((e) => ({ action: e.name, netValue: Math.round(e.netExpectedValue) })),
          },
        ],
        interpretation: `"${best.name}" yields the highest risk-adjusted net expected value at ${fmtCurrency(best.netExpectedValue)}.`,
        improvementOpportunities: [
          'Execute actions with positive expected net value first when rep capacity is constrained.',
        ],
        assumptionsAndLimitations: [
          'Relies on calibrated success probabilities and execution cost estimates.',
        ],
        normalizedInputs: { actions: evaluated },
      };
    }

    default:
      throw new Error(`Unsupported analytical model number: ${code}`);
  }
}

import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, RotateCcw, Sliders } from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';
import { FiveVelocitySection } from '../components/FiveVelocitySection';

const DEFAULT_SCENARIO = {
  potentialRevenue: 10000000,
  contributionMarginPct: 45,
  gapAwareness: 15,
  gapUtility: 10,
  gapBrand: 8,
  gapReputation: 7,
  gapPipeline: 12,
};

export function RevenueIntelligenceView({
  onUpdated,
  workspace,
}: {
  onUpdated?: () => void;
  workspace?: any;
}) {
  const [inputs, setInputs] = useState({ ...DEFAULT_SCENARIO });
  const [execution, setExecution] = useState<any>(null);
  const [revSummary, setRevSummary] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadRevSummary() {
    if (workspace?.isDemoMode && workspace?.demoRevenueIntelligence) {
      return;
    }
    try {
      const res = await customerFetch('/api/customer?route=revenue-intelligence-summary');
      if (res.ok) {
        const json = await res.json();
        setRevSummary(json.summary);
      }
    } catch {
      // Non-blocking
    }
  }

  async function runScenario(nextInputs = inputs) {
    setLoading(true);
    setError(null);
    try {
      const res = await customerFetch('/api/customer?route=calculate', {
        method: 'POST',
        body: JSON.stringify({
          engineKind: 'revenue_intelligence',
          toolOrModelId: 'rev-debt-01',
          inputSource: 'scenario_assumption',
          inputData: nextInputs,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.errorMessage || json.error || 'Failed to compute Marketing Debt scenario.');
      } else {
        setExecution(json.execution);
      }
    } catch (e: any) {
      setError(e?.message || 'Network error while running Revenue Intelligence.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    runScenario(DEFAULT_SCENARIO);
    loadRevSummary();
  }, [workspace?.isDemoMode]);

  function updateField(key: keyof typeof DEFAULT_SCENARIO, value: number) {
    const next = { ...inputs, [key]: value };
    setInputs(next);
  }

  function handleReset() {
    setInputs({ ...DEFAULT_SCENARIO });
    runScenario(DEFAULT_SCENARIO);
  }

  const calc = execution?.calculationResult;
  const demoRev = workspace?.isDemoMode ? workspace?.demoRevenueIntelligence : null;

  return (
    <div className="space-y-6">
      {demoRev && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/40 p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Connected Revenue Lifecycle Intelligence</h2>
              <p className="text-xs text-[#64748B]">
                Period: {demoRev.reportingPeriod} · Currency: INR · Powered by Vihana Synthetic Dataset
              </p>
            </div>
            <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900">
              DEMO DATA — ILLUSTRATIVE ONLY
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-lg border border-amber-200 bg-white p-3">
              <div className="text-[11px] font-semibold text-[#64748B]">1. Marketing &amp; Demand</div>
              <div className="mt-1 text-base font-bold text-[#0F172A]">
                ₹{Number(demoRev.marketingDemand?.spend || 0).toLocaleString()}
              </div>
              <div className="text-[11px] text-[#64748B]">{demoRev.marketingDemand?.campaigns || 0} campaigns</div>
            </div>
            <div className="rounded-lg border border-amber-200 bg-white p-3">
              <div className="text-[11px] font-semibold text-[#64748B]">2. Lead Management</div>
              <div className="mt-1 text-base font-bold text-[#0F172A]">
                {demoRev.leadManagement?.totalLeads || 0} leads
              </div>
              <div className="text-[11px] text-[#64748B]">
                {demoRev.leadManagement?.qualifiedLeads || 0} qualified ({demoRev.leadManagement?.qualificationRate || 0}%)
              </div>
            </div>
            <div className="rounded-lg border border-amber-200 bg-white p-3">
              <div className="text-[11px] font-semibold text-[#64748B]">3. Sales Pipeline</div>
              <div className="mt-1 text-base font-bold text-[#0F172A]">
                ₹{Number(demoRev.salesPipeline?.openPipelineValue || 0).toLocaleString()}
              </div>
              <div className="text-[11px] text-[#64748B]">
                {demoRev.salesPipeline?.openOpportunities || 0} open opps
              </div>
            </div>
            <div className="rounded-lg border border-amber-200 bg-white p-3">
              <div className="text-[11px] font-semibold text-[#64748B]">4. Deal Conversion</div>
              <div className="mt-1 text-base font-bold text-[#0F172A]">{demoRev.dealConversion?.winRate || 0}%</div>
              <div className="text-[11px] text-[#64748B]">{demoRev.dealConversion?.wonDeals || 0} closed won</div>
            </div>
            <div className="rounded-lg border border-amber-200 bg-white p-3">
              <div className="text-[11px] font-semibold text-[#64748B]">5. Revenue Generation</div>
              <div className="mt-1 text-base font-bold text-[#0F172A]">
                ₹{Number(demoRev.revenueGeneration?.recognizedRevenue || 0).toLocaleString()}
              </div>
              <div className="text-[11px] text-[#64748B]">
                {demoRev.revenueGeneration?.grossMarginPct || 0}% gross margin
              </div>
            </div>
            <div className="rounded-lg border border-amber-200 bg-white p-3">
              <div className="text-[11px] font-semibold text-[#64748B]">6. Retention &amp; Renewal</div>
              <div className="mt-1 text-base font-bold text-[#0F172A]">{demoRev.retentionRenewal?.retentionPct || 0}%</div>
              <div className="text-[11px] text-[#64748B]">
                {demoRev.retentionRenewal?.monthlyChurnPct || 0}% monthly churn
              </div>
            </div>
          </div>
        </div>
      )}
      {!demoRev && revSummary && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Connected Revenue Lifecycle Intelligence</h2>
              <p className="text-xs text-[#64748B]">
                Period: {revSummary.reportingPeriod} · Currency: {revSummary.currency} · Backed strictly by verified data
              </p>
            </div>
            <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
              {revSummary.forecasting?.available ? 'Forecast Available' : 'Forecast Pending Inputs'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {(revSummary.lifecycleCoverage || []).map((st: any) => (
              <div key={st.stage} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <div className="text-[11px] font-semibold text-[#0F172A]">{st.stage}</div>
                <span
                  className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    st.status === 'AVAILABLE'
                      ? 'bg-emerald-50 text-[#10B981]'
                      : st.status === 'PARTIAL'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-slate-100 text-[#64748B]'
                  }`}
                >
                  {st.status}
                </span>
                <div className="mt-1 text-[11px] text-[#64748B]">{st.summary}</div>
              </div>
            ))}
          </div>

          {revSummary.insights?.length > 0 && (
            <div className="space-y-2">
              {revSummary.insights.map((ins: any) => (
                <div key={ins.id} className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <strong>{ins.area}:</strong> {ins.finding} <em>({ins.supportingData})</em> — {ins.recommendedAction}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <FiveVelocitySection onUpdated={onUpdated} />

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold text-[#0F172A]">
              Revenue Intelligence — Marketing Debt → Revenue Gap
            </h1>
            <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-[#7C3AED]">
              USER ASSUMPTIONS / SCENARIO
            </span>
          </div>
          <p className="mt-1 text-sm text-[#64748B]">
            Interactive scenario modeling executed via the authoritative Common Calculation Engine. Scenario assumptions
            are strictly separated from observed actuals.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset to Validated Defaults
          </button>
          <button
            onClick={() => runScenario(inputs)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Sliders className="h-3.5 w-3.5" /> {loading ? 'Recalculating...' : 'Recalculate Scenario'}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {/* Scenario Controls */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
        {[
          { key: 'potentialRevenue', label: 'Potential Revenue ($)', step: 250000, min: 1 },
          { key: 'contributionMarginPct', label: 'Contribution Margin (%)', step: 1, min: 0, max: 100 },
          { key: 'gapAwareness', label: 'Awareness Gap (%)', step: 1, min: 0, max: 100 },
          { key: 'gapUtility', label: 'Utility Gap (%)', step: 1, min: 0, max: 100 },
          { key: 'gapBrand', label: 'Brand Gap (%)', step: 1, min: 0, max: 100 },
          { key: 'gapReputation', label: 'Reputation Gap (%)', step: 1, min: 0, max: 100 },
          { key: 'gapPipeline', label: 'Pipeline Gap (%)', step: 1, min: 0, max: 100 },
        ].map((ctrl) => (
          <label key={ctrl.key} className="block space-y-1">
            <span className="text-xs font-medium text-[#64748B]">{ctrl.label}</span>
            <input
              type="number"
              min={ctrl.min}
              max={ctrl.max}
              step={ctrl.step}
              value={inputs[ctrl.key as keyof typeof DEFAULT_SCENARIO]}
              onChange={(e) => updateField(ctrl.key as keyof typeof DEFAULT_SCENARIO, Number(e.target.value))}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-sm text-[#0F172A]"
            />
          </label>
        ))}
      </div>

      {/* KPI Cards */}
      {calc && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
            <div className="text-xs font-medium text-[#64748B]">{calc.primaryLabel}</div>
            <div className="mt-1 text-2xl font-bold text-[#7C3AED]">{calc.primaryValue}</div>
          </div>
          {calc.supportingKpis.map((kpi: any) => (
            <div key={kpi.key} className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
              <div className="text-xs font-medium text-[#64748B]">{kpi.label}</div>
              <div className="mt-1 text-2xl font-bold text-[#0F172A]">{kpi.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Charts */}
      {calc?.charts?.length > 0 && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {calc.charts.map((chart: any, i: number) => (
            <div key={i} className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
              <h3 className="text-sm font-semibold text-[#0F172A]">{chart.title}</h3>
              {chart.subtitle && <p className="mb-4 text-xs text-[#64748B]">{chart.subtitle}</p>}
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {chart.chartType === 'bar' ? (
                    <BarChart data={chart.data}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey={chart.xKey} tick={{ fontSize: 11, fill: '#64748B' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                      <Tooltip />
                      {chart.yKeys.map((yk: any) => (
                        <Bar key={yk.key} dataKey={yk.key} name={yk.label} fill={yk.color} radius={[4, 4, 0, 0]} />
                      ))}
                    </BarChart>
                  ) : chart.chartType === 'area' ? (
                    <AreaChart data={chart.data}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey={chart.xKey} tick={{ fontSize: 11, fill: '#64748B' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                      <Tooltip />
                      {chart.yKeys.map((yk: any) => (
                        <Area key={yk.key} type="monotone" dataKey={yk.key} name={yk.label} stroke={yk.color} fill={yk.color} fillOpacity={0.12} />
                      ))}
                    </AreaChart>
                  ) : (
                    <LineChart data={chart.data}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey={chart.xKey} tick={{ fontSize: 11, fill: '#64748B' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                      <Tooltip />
                      {chart.yKeys.map((yk: any) => (
                        <Line key={yk.key} type="monotone" dataKey={yk.key} name={yk.label} stroke={yk.color} strokeWidth={2} />
                      ))}
                    </LineChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Key Takeaways & Methodology */}
      {calc && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-[#0F172A]">Key Takeaways & Methodology</h3>
          <p className="mt-2 text-sm text-[#0F172A]">{calc.interpretation}</p>
          <p className="mt-2 text-xs text-[#64748B]">
            <strong>Methodology:</strong> {calc.methodology}
          </p>
        </div>
      )}
    </div>
  );
}

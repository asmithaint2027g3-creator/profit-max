import React, { useEffect, useState } from 'react';
import {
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
import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  GitBranch,
  Lock,
  Play,
  Search,
  ShieldCheck,
  Sigma,
  TrendingUp,
} from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';
import { ANALYTICAL_MODEL_SCHEMAS, ModelUiSchema } from '../lib/modelSchemas';
import { exportModelReportExcel, exportModelReportPdf } from '../lib/modelReportExport';

function getModelIcon(category: string) {
  const lower = category.toLowerCase();
  if (lower.includes('velocity') || lower.includes('funnel')) return Activity;
  if (lower.includes('probab') || lower.includes('markov') || lower.includes('bayesian')) return GitBranch;
  if (lower.includes('margin') || lower.includes('pricing') || lower.includes('unit')) return TrendingUp;
  if (lower.includes('risk') || lower.includes('governance') || lower.includes('confidence')) return ShieldCheck;
  if (lower.includes('variance') || lower.includes('elasticity')) return Sigma;
  return BarChart3;
}

export function AnalyticsModelsView({
  onExecuted,
  workspace,
}: {
  onExecuted?: () => void;
  workspace?: any;
}) {
  const [selectedModel, setSelectedModel] = useState<string>('01');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [inputsByModel, setInputsByModel] = useState<Record<string, Record<string, any>>>(() => {
    const init: Record<string, Record<string, any>> = {};
    for (const m of ANALYTICAL_MODEL_SCHEMAS) {
      init[m.modelNumber] = structuredClone(m.defaultInputs);
    }
    return init;
  });
  const [resultsByModel, setResultsByModel] = useState<Record<string, any>>({});
  const [baselineByModel, setBaselineByModel] = useState<Record<string, any>>({});
  const [kpiLibrary, setKpiLibrary] = useState<any[]>([]);
  const [prefillInfo, setPrefillInfo] = useState<any>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    customerFetch('/api/customer?route=kpi-library')
      .then(async (r) => {
        if (r.ok) {
          const j = await r.json();
          setKpiLibrary(Array.isArray(j.kpis) ? j.kpis : []);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    customerFetch(`/api/customer?route=model-prefill&modelNumber=${encodeURIComponent(selectedModel)}`)
      .then(async (r) => {
        if (r.ok) {
          const j = await r.json();
          setPrefillInfo(j.prefill || null);
        }
      })
      .catch(() => {});
  }, [selectedModel]);

  function applyConnectedModelPrefill() {
    if (!prefillInfo?.prefillValues || Object.keys(prefillInfo.prefillValues).length === 0) return;
    setInputsByModel((prev) => ({
      ...prev,
      [activeSchema.modelNumber]: {
        ...(prev[activeSchema.modelNumber] || {}),
        ...prefillInfo.prefillValues,
      },
    }));
  }

  const categories = ['All', ...Array.from(new Set(ANALYTICAL_MODEL_SCHEMAS.map((m) => m.category)))];
  const filtered = ANALYTICAL_MODEL_SCHEMAS.filter(
    (m) =>
      (categoryFilter === 'All' || m.category === categoryFilter) &&
      (!search.trim() ||
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.businessSummary.toLowerCase().includes(search.toLowerCase()) ||
        m.modelNumber.includes(search.trim()))
  );
  const activeSchema: ModelUiSchema =
    ANALYTICAL_MODEL_SCHEMAS.find((m) => m.modelNumber === selectedModel) || ANALYTICAL_MODEL_SCHEMAS[0];
  const ActiveIcon = getModelIcon(activeSchema.category);
  const currentInputs = inputsByModel[activeSchema.modelNumber] || {};
  const activeExecution = resultsByModel[activeSchema.modelNumber];

  async function handleExecuteModel() {
    if (!activeSchema.enabled) return;
    setRunning(true);
    setError(null);
    try {
      const res = await customerFetch('/api/customer?route=calculate', {
        method: 'POST',
        body: JSON.stringify({
          engineKind: 'model',
          toolOrModelId: activeSchema.modelNumber,
          inputSource: 'manual',
          inputData: currentInputs,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.errorMessage || json.error || 'Model validation failed.');
      } else {
        setResultsByModel((prev) => ({ ...prev, [activeSchema.modelNumber]: json.execution }));
        onExecuted?.();
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to execute analytical model.');
    } finally {
      setRunning(false);
    }
  }

  function updateField(key: string, val: any) {
    setInputsByModel((prev) => ({
      ...prev,
      [activeSchema.modelNumber]: { ...(prev[activeSchema.modelNumber] || {}), [key]: val },
    }));
  }

  return (
    <div className="space-y-4">
      {workspace?.isDemoMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <div>
            <span className="font-bold">DEMO DATA — ILLUSTRATIVE ONLY</span> ·{' '}
            {Array.isArray(workspace?.recentExecutions) ? workspace.recentExecutions.length : 0} illustrative model
            executions available for Vihana demo review. Running a model below uses the live Common Calculation Engine.
          </div>
          <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
            DEMO MODE
          </span>
        </div>
      )}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Section – Models Directory */}
      <div className="lg:col-span-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#0F172A]">25 Growth Science Models</h2>
            <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
              {filtered.length} / {ANALYTICAL_MODEL_SCHEMAS.length}
            </span>
          </div>

          <div className="relative mb-2">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search models..."
              className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] pr-3 pl-8 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="mb-3 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-xs font-medium text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="max-h-[600px] space-y-2 overflow-y-auto pr-1">
            {filtered.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E2E8F0] p-4 text-center text-xs text-[#64748B]">
                No models match your filter criteria.
              </div>
            ) : (
              filtered.map((m) => {
                const Icon = getModelIcon(m.category);
                const selected = selectedModel === m.modelNumber;
                return (
                  <button
                    key={m.modelNumber}
                    type="button"
                    onClick={() => {
                      setSelectedModel(m.modelNumber);
                      setError(null);
                    }}
                    className={`group flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                      selected
                        ? 'border-[#2563EB] bg-[#EFF6FF] shadow-xs'
                        : 'border-[#E2E8F0] bg-white hover:border-slate-300 hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                        selected
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-[#EFF6FF] text-[#2563EB] group-hover:bg-blue-100'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold tracking-wide text-[#2563EB]">
                          MODEL {m.modelNumber}
                        </span>
                        {!m.enabled ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                            <Lock className="h-2.5 w-2.5" /> Spec Review
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#10B981]">
                            Enabled
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs font-semibold leading-snug text-[#0F172A]">
                        {m.name}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#64748B]">
                        {m.businessSummary}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Right Section – Model Workspace */}
      <div className="space-y-5 lg:col-span-8">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs lg:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-5">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                <ActiveIcon className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold tracking-wide text-[#2563EB]">
                    MODEL {activeSchema.modelNumber}
                  </span>
                  <span className="text-xs text-[#64748B]">•</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-[#0F172A]">
                    {activeSchema.category}
                  </span>
                  {activeSchema.enabled ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#10B981]">
                      <CheckCircle2 className="h-3 w-3" /> Enabled
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                      <Lock className="h-3 w-3" /> Spec Review
                    </span>
                  )}
                </div>
                <h1 className="mt-1 text-xl font-bold text-[#0F172A]">{activeSchema.name}</h1>
                <p className="mt-1 text-sm leading-relaxed text-[#64748B]">
                  {activeSchema.businessSummary}
                </p>
              </div>
            </div>
          </div>

          {!activeSchema.enabled ? (
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
              <div className="flex items-start gap-3">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">
                    Specification Review Required — Calculation Disabled
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    Model {activeSchema.modelNumber} ({activeSchema.name}) is pending calibration and specification
                    validation. Per ProfitMachines data-accuracy rules, disabled models cannot be executed or marked
                    operational.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                {activeSchema.fields.map((f) => {
                  const val = currentInputs[f.key];
                  if (f.type === 'table' || f.type === 'numberList') {
                    return (
                      <label key={f.key} className="block space-y-1.5 sm:col-span-2">
                        <span className="block text-xs font-semibold text-[#0F172A]">{f.label}</span>
                        <textarea
                          rows={4}
                          value={typeof val === 'string' ? val : JSON.stringify(val, null, 2)}
                          onChange={(e) => {
                            try {
                              updateField(f.key, JSON.parse(e.target.value));
                            } catch {
                              updateField(f.key, e.target.value);
                            }
                          }}
                          className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 font-mono text-xs text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                        />
                      </label>
                    );
                  }
                  if (f.type === 'select' && f.options) {
                    return (
                      <label key={f.key} className="block space-y-1.5">
                        <span className="block text-xs font-semibold text-[#0F172A]">{f.label}</span>
                        <select
                          value={String(val ?? '')}
                          onChange={(e) => updateField(f.key, e.target.value)}
                          className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                        >
                          {f.options.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    );
                  }
                  return (
                    <label key={f.key} className="block space-y-1.5">
                      <span className="block text-xs font-semibold text-[#0F172A]">{f.label}</span>
                      <input
                        type={f.type === 'number' || f.type === 'currency' || f.type === 'percent' ? 'number' : 'text'}
                        value={val ?? ''}
                        onChange={(e) =>
                          updateField(
                            f.key,
                            f.type === 'number' || f.type === 'currency' || f.type === 'percent'
                              ? Number(e.target.value)
                              : e.target.value
                          )
                        }
                        className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                      />
                    </label>
                  );
                })}
              </div>

              {error && (
                <div className="mt-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" /> <span>{error}</span>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-[#64748B]">
                    Quantitative execution via ProfitMachines Growth Science Engine
                  </span>
                  {prefillInfo?.prefillValues && Object.keys(prefillInfo.prefillValues).length > 0 && (
                    <button
                      type="button"
                      onClick={applyConnectedModelPrefill}
                      className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#2563EB] hover:bg-blue-50"
                    >
                      Prefill Connected Metrics
                    </button>
                  )}
                  {activeExecution && (
                    <button
                      type="button"
                      onClick={() =>
                        setBaselineByModel((prev) => ({ ...prev, [activeSchema.modelNumber]: activeExecution }))
                      }
                      className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
                    >
                      Pin as Baseline Scenario
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleExecuteModel}
                  disabled={running}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
                >
                  <Play className="h-4 w-4" /> {running ? 'Running Model...' : 'Execute Analytical Model'}
                </button>
              </div>
              {baselineByModel[activeSchema.modelNumber] && activeExecution && (
                <div className="mt-4 rounded-xl border border-blue-200 bg-[#EFF6FF] p-3 text-xs text-[#0F172A]">
                  <strong>Hypothetical Scenario Comparison:</strong> Baseline{' '}
                  {baselineByModel[activeSchema.modelNumber].calculationResult?.primaryValue} vs. Current{' '}
                  {activeExecution.calculationResult?.primaryValue}
                </div>
              )}
            </>
          )}
        </div>

        {activeExecution?.calculationResult && (
          <div className="space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs lg:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#2563EB]">
                  {activeExecution.dataClassification}
                </span>
                <p className="mt-1.5 text-xs text-[#64748B]">
                  Version {activeExecution.modelVersion} • Execution {activeExecution.executionId.slice(0, 8)}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportModelReportPdf({
                      modelNumber: activeSchema.modelNumber,
                      modelName: activeSchema.name,
                      category: activeSchema.category,
                      calculationVersion: activeExecution.modelVersion,
                      primaryResult: {
                        label: activeExecution.calculationResult.primaryLabel,
                        value: activeExecution.calculationResult.primaryValue,
                      },
                      supportingKpis: activeExecution.calculationResult.supportingKpis,
                      interpretation: activeExecution.calculationResult.interpretation,
                      improvementOpportunities:
                        activeExecution.calculationResult.extra?.improvementOpportunities || [],
                      assumptionsAndLimitations: activeExecution.calculationResult.assumptionsAndLimitations,
                      normalizedInputs: activeExecution.inputData || {},
                      executedAt: activeExecution.timestamp,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  <Download className="h-3.5 w-3.5" /> PDF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportModelReportExcel({
                      modelNumber: activeSchema.modelNumber,
                      modelName: activeSchema.name,
                      category: activeSchema.category,
                      calculationVersion: activeExecution.modelVersion,
                      primaryResult: {
                        label: activeExecution.calculationResult.primaryLabel,
                        value: activeExecution.calculationResult.primaryValue,
                      },
                      supportingKpis: activeExecution.calculationResult.supportingKpis,
                      interpretation: activeExecution.calculationResult.interpretation,
                      improvementOpportunities:
                        activeExecution.calculationResult.extra?.improvementOpportunities || [],
                      assumptionsAndLimitations: activeExecution.calculationResult.assumptionsAndLimitations,
                      normalizedInputs: activeExecution.inputData || {},
                      executedAt: activeExecution.timestamp,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#10B981]" /> Excel
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-blue-200 bg-[#EFF6FF] p-4">
                <div className="text-xs font-semibold text-[#2563EB]">
                  {activeExecution.calculationResult.primaryLabel}
                </div>
                <div className="mt-1.5 text-2xl font-bold text-[#0F172A]">
                  {activeExecution.calculationResult.primaryValue}
                </div>
              </div>
              {activeExecution.calculationResult.supportingKpis.slice(0, 2).map((k: any) => (
                <div key={k.key} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <div className="text-xs font-medium text-[#64748B]">{k.label}</div>
                  <div className="mt-1.5 text-xl font-bold text-[#0F172A]">{k.value}</div>
                </div>
              ))}
            </div>

            {activeExecution.calculationResult.charts?.map((chart: any, idx: number) => (
              <div key={idx} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <h4 className="mb-3 text-sm font-bold text-[#0F172A]">{chart.title}</h4>
                <div className="h-56 w-full rounded-lg bg-white p-2">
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
                    ) : (
                      <LineChart data={chart.data}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey={chart.xKey} tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip />
                        {chart.yKeys.map((yk: any) => (
                          <Line
                            key={yk.key}
                            type="monotone"
                            dataKey={yk.key}
                            name={yk.label}
                            stroke={yk.color}
                            strokeWidth={2}
                          />
                        ))}
                      </LineChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </div>
            ))}

            <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-sm font-medium text-[#0F172A]">
                {activeExecution.calculationResult.interpretation}
              </p>
              {activeExecution.calculationResult.assumptionsAndLimitations?.length > 0 && (
                <p className="text-xs text-[#64748B]">
                  <strong className="text-[#0F172A]">Assumptions &amp; Limitations:</strong>{' '}
                  {activeExecution.calculationResult.assumptionsAndLimitations.join(' ')}
                </p>
              )}
            </div>
          </div>
        )}

        {kpiLibrary.length > 0 && (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs lg:p-8 space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">KPI Intelligence Library</h2>
              <p className="text-xs text-[#64748B]">
                Canonical KPI definitions calculated strictly when required inputs are present and validated.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {kpiLibrary.map((kpi) => (
                <div key={kpi.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-[#2563EB]">{kpi.category}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        kpi.status === 'CALCULATED'
                          ? 'bg-emerald-50 text-[#10B981]'
                          : 'bg-slate-200 text-[#64748B]'
                      }`}
                    >
                      {kpi.status}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-bold text-[#0F172A]">{kpi.name}</div>
                  <div className="mt-1 text-lg font-bold text-[#0F172A]">{kpi.formattedValue}</div>
                  <div className="mt-1 text-[11px] text-[#64748B]">{kpi.explanation}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
    </div>
  );
}

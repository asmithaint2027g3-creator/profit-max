import React, { useState } from 'react';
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
import { AlertCircle, Download, FileSpreadsheet, Lock, Play } from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';
import { ANALYTICAL_MODEL_SCHEMAS, ModelUiSchema } from '../lib/modelSchemas';
import { exportModelReportExcel, exportModelReportPdf } from '../lib/modelReportExport';

export function AnalyticsModelsView({ onExecuted }: { onExecuted?: () => void }) {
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
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categories = ['All', ...Array.from(new Set(ANALYTICAL_MODEL_SCHEMAS.map((m) => m.category)))];
  const filtered = ANALYTICAL_MODEL_SCHEMAS.filter(
    (m) =>
      (categoryFilter === 'All' || m.category === categoryFilter) &&
      (!search.trim() ||
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.modelNumber.includes(search.trim()))
  );
  const activeSchema: ModelUiSchema =
    ANALYTICAL_MODEL_SCHEMAS.find((m) => m.modelNumber === selectedModel) || ANALYTICAL_MODEL_SCHEMAS[0];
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
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Model Directory */}
      <div className="space-y-3 lg:col-span-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
          <h2 className="mb-2 text-sm font-bold text-[#172554]">25 Growth Science Models</h2>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search models..."
            className="mb-2 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#172033]"
          />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="mb-3 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#0F172A]"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <div className="max-h-[600px] space-y-1.5 overflow-y-auto pr-1">
            {filtered.map((m) => (
              <button
                key={m.modelNumber}
                onClick={() => {
                  setSelectedModel(m.modelNumber);
                  setError(null);
                }}
                className={`w-full rounded-lg border px-3 py-2 text-left transition ${
                  selectedModel === m.modelNumber
                    ? 'border-[#2563EB] bg-[#EFF6FF]'
                    : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#2563EB]">MODEL {m.modelNumber}</span>
                  {!m.enabled ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                      <Lock className="h-2.5 w-2.5" /> Spec Review
                    </span>
                  ) : (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#059669]">
                      Enabled
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-xs font-medium text-[#0F172A]">{m.name}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Model Execution Workspace */}
      <div className="space-y-5 lg:col-span-8">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="text-xs font-semibold text-[#2563EB]">
                MODEL {activeSchema.modelNumber} • {activeSchema.category}
              </span>
              <h1 className="text-xl font-semibold text-[#0F172A]">{activeSchema.name}</h1>
              <p className="mt-1 text-sm text-[#64748B]">{activeSchema.businessSummary}</p>
            </div>
          </div>

          {!activeSchema.enabled ? (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-5">
              <div className="flex items-start gap-3">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">
                    Specification Review Required — Calculation Disabled
                  </h3>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Model {activeSchema.modelNumber} ({activeSchema.name}) is pending calibration and specification
                    validation. Per ProfitMachines data-accuracy rules, disabled models cannot be executed or marked
                    operational.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {activeSchema.fields.map((f) => {
                  const val = currentInputs[f.key];
                  if (f.type === 'table' || f.type === 'numberList') {
                    return (
                      <label key={f.key} className="block space-y-1 sm:col-span-2">
                        <span className="text-xs font-medium text-[#0F172A]">{f.label}</span>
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
                          className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 font-mono text-xs text-[#0F172A]"
                        />
                      </label>
                    );
                  }
                  if (f.type === 'select' && f.options) {
                    return (
                      <label key={f.key} className="block space-y-1">
                        <span className="text-xs font-medium text-[#0F172A]">{f.label}</span>
                        <select
                          value={String(val ?? '')}
                          onChange={(e) => updateField(f.key, e.target.value)}
                          className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A]"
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
                    <label key={f.key} className="block space-y-1">
                      <span className="text-xs font-medium text-[#0F172A]">{f.label}</span>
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
                        className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A]"
                      />
                    </label>
                  );
                })}
              </div>

              {error && (
                <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" /> {error}
                </div>
              )}

              <div className="mt-5 flex justify-end">
                <button
                  onClick={handleExecuteModel}
                  disabled={running}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  <Play className="h-4 w-4" /> {running ? 'Running Model...' : 'Execute Analytical Model'}
                </button>
              </div>
            </>
          )}
        </div>

        {activeExecution?.calculationResult && (
          <div className="space-y-5 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-[#7C3AED]">
                  {activeExecution.dataClassification}
                </span>
                <p className="mt-1 text-xs text-[#64748B]">
                  Version {activeExecution.modelVersion} • Execution {activeExecution.executionId.slice(0, 8)}
                </p>
              </div>
              <div className="flex gap-2">
                <button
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  <Download className="h-3.5 w-3.5" /> PDF
                </button>
                <button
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#059669]" /> Excel
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-[#E2E8F0] bg-[#EFF6FF] p-4">
                <div className="text-xs font-medium text-[#2563EB]">
                  {activeExecution.calculationResult.primaryLabel}
                </div>
                <div className="mt-1 text-2xl font-bold text-[#0F172A]">
                  {activeExecution.calculationResult.primaryValue}
                </div>
              </div>
              {activeExecution.calculationResult.supportingKpis.slice(0, 2).map((k: any) => (
                <div key={k.key} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <div className="text-xs font-medium text-[#64748B]">{k.label}</div>
                  <div className="mt-1 text-xl font-bold text-[#0F172A]">{k.value}</div>
                </div>
              ))}
            </div>

            {activeExecution.calculationResult.charts?.map((chart: any, idx: number) => (
              <div key={idx} className="rounded-lg border border-[#E2E8F0] p-4">
                <h4 className="mb-3 text-sm font-semibold text-[#0F172A]">{chart.title}</h4>
                <div className="h-56 w-full">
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
                          <Line key={yk.key} type="monotone" dataKey={yk.key} name={yk.label} stroke={yk.color} strokeWidth={2} />
                        ))}
                      </LineChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </div>
            ))}

            <p className="text-sm text-[#0F172A]">{activeExecution.calculationResult.interpretation}</p>
            {activeExecution.calculationResult.assumptionsAndLimitations?.length > 0 && (
              <p className="text-xs text-[#64748B]">
                <strong>Assumptions & Limitations:</strong>{' '}
                {activeExecution.calculationResult.assumptionsAndLimitations.join(' ')}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

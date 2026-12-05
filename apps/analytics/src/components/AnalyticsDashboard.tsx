import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  GitCompare,
  History,
  LogOut,
  Play,
  Plus,
  Search,
  Trash2,
  User,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AnalyticsEntitlements,
  AnalyticsSessionUser,
  analyticsFetch,
  logoutAnalytics,
} from '../auth/pkceClient';
import { ANALYTICAL_MODEL_SCHEMAS, ModelUiSchema } from '../lib/modelSchemas';
import {
  exportModelReportExcel,
  exportModelReportPdf,
  ExportableModelResult,
} from '../lib/modelReportExport';

interface AnalyticsModelResult extends ExportableModelResult {
  chartTitle?: string;
  chartSeries?: Array<{ label: string; value: number }>;
}

interface Props {
  user: AnalyticsSessionUser;
  role: string;
  entitlements: AnalyticsEntitlements;
  appUrls: Record<string, string>;
}

const CATEGORIES = [
  'All',
  'Revenue Intelligence',
  'Pipeline Mathematics',
  'Predictive Revenue',
  'Marketing Mathematics',
  'AI Sales Mathematics',
];

export function AnalyticsDashboard({ user, role, entitlements, appUrls }: Props) {
  const [selectedModelNumber, setSelectedModelNumber] = useState<string>(() => {
    const sp = new URLSearchParams(window.location.search).get('model');
    const stored = sessionStorage.getItem('pm_analytics_target_model');
    const candidate = (sp || stored || '').padStart(2, '0');
    if (stored) sessionStorage.removeItem('pm_analytics_target_model');
    if (candidate && ANALYTICAL_MODEL_SCHEMAS.some((m) => m.modelNumber === candidate)) {
      return candidate;
    }
    return '01';
  });
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [inputsByModel, setInputsByModel] = useState<Record<string, Record<string, any>>>(() => {
    const init: Record<string, Record<string, any>> = {};
    for (const m of ANALYTICAL_MODEL_SCHEMAS) {
      init[m.modelNumber] = structuredClone(m.defaultInputs);
    }
    return init;
  });

  const [resultsByModel, setResultsByModel] = useState<Record<string, AnalyticsModelResult>>({});
  const [scenariosByModel, setScenariosByModel] = useState<Record<string, AnalyticsModelResult[]>>({});
  const [historyRuns, setHistoryRuns] = useState<any[]>([]);
  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeSchema: ModelUiSchema = useMemo(
    () =>
      ANALYTICAL_MODEL_SCHEMAS.find((m) => m.modelNumber === selectedModelNumber) ||
      ANALYTICAL_MODEL_SCHEMAS[0],
    [selectedModelNumber]
  );

  const activeInputs = inputsByModel[activeSchema.modelNumber] || activeSchema.defaultInputs;
  const activeResult = resultsByModel[activeSchema.modelNumber] || null;
  const activeScenarios = scenariosByModel[activeSchema.modelNumber] || [];

  const filteredModels = ANALYTICAL_MODEL_SCHEMAS.filter((m) => {
    if (categoryFilter !== 'All' && m.category !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        m.name.toLowerCase().includes(q) ||
        m.modelNumber.includes(q) ||
        m.businessSummary.toLowerCase().includes(q)
      );
    }
    return true;
  });

  async function loadHistory() {
    try {
      const res = await analyticsFetch('/api/models');
      if (res.ok) {
        const json = await res.json();
        setHistoryRuns(Array.isArray(json.runs) ? json.runs : []);
      }
    } catch {
      // Non-blocking history fetch
    }
  }

  useEffect(() => {
    document.title = 'ProfitMachines Intelligence | 25 Analytical Models';
    loadHistory();
  }, []);

  function updateField(key: string, value: any) {
    setInputsByModel((prev) => ({
      ...prev,
      [activeSchema.modelNumber]: {
        ...prev[activeSchema.modelNumber],
        [key]: value,
      },
    }));
  }

  async function handleCalculate() {
    if (!activeSchema.enabled) return;
    setCalculating(true);
    setError(null);
    try {
      const res = await analyticsFetch('/api/models', {
        method: 'POST',
        body: JSON.stringify({
          modelNumber: activeSchema.modelNumber,
          inputs: activeInputs,
          inputSource: 'manual',
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Model calculation failed.');
      }
      setResultsByModel((prev) => ({
        ...prev,
        [activeSchema.modelNumber]: json.result,
      }));
      loadHistory();
    } catch (err: any) {
      setError(err?.message || 'Unable to execute analytical model.');
    } finally {
      setCalculating(false);
    }
  }

  function handleSaveScenario() {
    if (!activeResult) return;
    setScenariosByModel((prev) => ({
      ...prev,
      [activeSchema.modelNumber]: [...(prev[activeSchema.modelNumber] || []), activeResult],
    }));
  }

  return (
    <div className="min-h-screen bg-slate-50 text-[#020617] flex flex-col">
      {/* Top Brand Navigation */}
      <header className="h-15 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#2563EB] text-white flex items-center justify-center font-extrabold text-xs">
            PM
          </div>
          <div>
            <div className="text-sm font-bold text-[#020617]">ProfitMachines Intelligence</div>
            <div className="text-[11px] text-slate-500">
              Advanced Revenue &amp; Growth Analytics Platform (25 Models)
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          {entitlements.toolsAccess && (
            <a
              href={appUrls.tools || 'https://profit-max-tools.vercel.app'}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[#2563EB] font-semibold hover:bg-blue-100"
            >
              Tools App <ExternalLink className="w-3 h-3" />
            </a>
          )}
          <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
            <User className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>{user.email || user.userId}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">
              {role}
            </span>
          </div>
          <button
            type="button"
            onClick={logoutAnalytics}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-semibold text-slate-700"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sidebar: 25 Model Selector */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search 25 models..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold border ${
                    categoryFilter === cat
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
              {filteredModels.map((m) => {
                const active = m.modelNumber === activeSchema.modelNumber;
                return (
                  <button
                    key={m.modelNumber}
                    type="button"
                    onClick={() => {
                      setSelectedModelNumber(m.modelNumber);
                      setError(null);
                    }}
                    className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                      active
                        ? 'bg-blue-50 border-[#2563EB] text-[#020617]'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-bold text-[#2563EB]">
                        MODEL {m.modelNumber}
                      </span>
                      {m.enabled ? (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                          Enabled
                        </span>
                      ) : (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 font-semibold">
                          Spec Review
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold mt-0.5">{m.name}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Main Workspace: Active Model Execution, Charts, Scenarios & Exports */}
        <section className="lg:col-span-8 space-y-5">
          <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#2563EB]">
                  <Activity className="w-3.5 h-3.5" />
                  MODEL {activeSchema.modelNumber} · {activeSchema.category}
                </div>
                <h1 className="text-xl font-extrabold text-[#020617] mt-1">{activeSchema.name}</h1>
                <p className="text-xs text-slate-600 mt-1">{activeSchema.businessSummary}</p>
              </div>

              {activeSchema.enabled && (
                <button
                  type="button"
                  disabled={calculating}
                  onClick={handleCalculate}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5" />
                  {calculating ? 'Calculating...' : 'Run Server Calculation'}
                </button>
              )}
            </div>

            {!activeSchema.enabled ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-sm font-bold text-amber-900">
                    Specification Review Required — Calculation Disabled
                  </div>
                  <p className="text-xs text-amber-800">
                    {activeSchema.disabledReason ||
                      'This model requires specification review before calculation execution is enabled.'}
                  </p>
                </div>
              </div>
            ) : (
              <>
                {error && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                    {error}
                  </div>
                )}

                {/* Model-Specific Business Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {activeSchema.fields.map((field) => {
                    const val = activeInputs[field.key];
                    if (field.type === 'select') {
                      return (
                        <div key={field.key}>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            {field.label}
                          </label>
                          <select
                            value={String(val ?? '')}
                            onChange={(e) => updateField(field.key, e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                          >
                            {(field.options || []).map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    }

                    if (field.type === 'numberList') {
                      const arr = Array.isArray(val) ? val : [];
                      return (
                        <div key={field.key} className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            {field.label}
                          </label>
                          <input
                            type="text"
                            value={arr.join(', ')}
                            onChange={(e) =>
                              updateField(
                                field.key,
                                e.target.value
                                  .split(',')
                                  .map((s) => parseFloat(s.trim()))
                                  .filter((n) => Number.isFinite(n))
                              )
                            }
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          />
                        </div>
                      );
                    }

                    if (field.type === 'table') {
                      const rows: any[] = Array.isArray(val) ? val : [];
                      const cols = field.columns || [];
                      return (
                        <div key={field.key} className="sm:col-span-2 space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold text-slate-700">
                              {field.label}
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                const emptyRow = Object.fromEntries(
                                  cols.map((c) => [c.key, c.type === 'text' ? 'New Item' : 0])
                                );
                                updateField(field.key, [...rows, emptyRow]);
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB]"
                            >
                              <Plus className="w-3 h-3" /> Add Row
                            </button>
                          </div>
                          <div className="overflow-x-auto border border-slate-200 rounded-lg">
                            <table className="w-full text-xs">
                              <thead className="bg-slate-50 border-b border-slate-200">
                                <tr>
                                  {cols.map((c) => (
                                    <th key={c.key} className="py-2 px-2.5 text-left font-semibold">
                                      {c.label}
                                    </th>
                                  ))}
                                  <th className="w-8" />
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {rows.map((row, rIdx) => (
                                  <tr key={rIdx}>
                                    {cols.map((c) => (
                                      <td key={c.key} className="p-1.5">
                                        <input
                                          type={c.type === 'number' ? 'number' : 'text'}
                                          value={row[c.key] ?? ''}
                                          onChange={(e) => {
                                            const next = [...rows];
                                            next[rIdx] = {
                                              ...next[rIdx],
                                              [c.key]:
                                                c.type === 'number'
                                                  ? parseFloat(e.target.value) || 0
                                                  : e.target.value,
                                            };
                                            updateField(field.key, next);
                                          }}
                                          className="w-full rounded border border-slate-200 px-2 py-1 text-xs"
                                        />
                                      </td>
                                    ))}
                                    <td className="p-1.5 text-center">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateField(
                                            field.key,
                                            rows.filter((_, idx) => idx !== rIdx)
                                          )
                                        }
                                        className="text-slate-400 hover:text-rose-600"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={field.key}>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {field.label}
                        </label>
                        <input
                          type="number"
                          min={field.min}
                          max={field.max}
                          step={field.step || 'any'}
                          value={val ?? 0}
                          onChange={(e) => updateField(field.key, parseFloat(e.target.value) || 0)}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Calculated Results, Chart & Exports */}
                {activeResult && (
                  <div className="space-y-4 pt-3 border-t border-slate-200">
                    <div className="rounded-xl bg-slate-900 text-white p-5 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="text-[11px] uppercase tracking-wider text-blue-400 font-semibold">
                            {activeResult.primaryResult.label}
                          </div>
                          <div className="text-3xl font-extrabold text-emerald-400 mt-1">
                            {activeResult.primaryResult.value}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={handleSaveScenario}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold"
                          >
                            <GitCompare className="w-3.5 h-3.5" /> Save Scenario
                          </button>
                          <button
                            type="button"
                            onClick={() => exportModelReportPdf(activeResult)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-xs font-semibold"
                          >
                            <Download className="w-3.5 h-3.5" /> PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => exportModelReportExcel(activeResult)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold"
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-800">
                        {activeResult.supportingKpis.map((kpi: { label: string; value: string }) => (
                          <div key={kpi.label} className="rounded-lg bg-slate-800/70 p-3">
                            <div className="text-[11px] text-slate-400">{kpi.label}</div>
                            <div className="text-sm font-bold mt-0.5">{kpi.value}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                      <div className="text-xs font-bold text-[#020617] flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Executive Business Interpretation
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {activeResult.interpretation}
                      </p>
                    </div>

                    {Array.isArray(activeResult.chartSeries) && activeResult.chartSeries.length > 0 && (
                      <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                        <div className="text-xs font-bold text-[#020617] flex items-center gap-1.5">
                          <BarChart3 className="w-4 h-4 text-[#2563EB]" />
                          {activeResult.chartTitle || 'Analytical Visualization'}
                        </div>
                        <div className="h-56 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={activeResult.chartSeries}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                              <YAxis tick={{ fontSize: 11 }} />
                              <Tooltip />
                              <Bar dataKey="value" fill="#2563EB" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    )}

                    {activeScenarios.length > 0 && (
                      <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                        <div className="text-xs font-bold text-[#020617]">
                          Saved Scenario Comparison ({activeScenarios.length})
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          {activeScenarios.map((sc, idx) => (
                            <div key={idx} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                              <div className="font-bold text-[#2563EB]">Scenario {idx + 1}</div>
                              <div className="text-sm font-extrabold mt-0.5">
                                {sc.primaryResult.value}
                              </div>
                              <div className="text-[11px] text-slate-500 mt-1">
                                {sc.supportingKpis.map((k: { label: string; value: string }) => `${k.label}: ${k.value}`).join(' · ')}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Recent Saved Model Runs */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#020617]">
              <History className="w-4 h-4 text-[#2563EB]" />
              Recent Saved Model Analyses ({historyRuns.length})
            </div>
            {historyRuns.length === 0 ? (
              <p className="text-xs text-slate-500">
                No saved model runs yet. Run any enabled model above to record an analysis.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {historyRuns.slice(0, 8).map((run: any, idx: number) => (
                  <div key={run.id || idx} className="py-2 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-slate-800">{run.calculator_name}</div>
                      <div className="text-[11px] text-slate-500">
                        {run.calculated_results?.primaryResult?.label}:{' '}
                        <strong>{run.calculated_results?.primaryResult?.formattedValue || 'Recorded'}</strong>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {run.created_at ? new Date(run.created_at).toLocaleDateString() : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

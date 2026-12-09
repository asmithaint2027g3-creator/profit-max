import React, { useState } from 'react';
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
import {
  AlertCircle,
  BookmarkPlus,
  Calculator,
  FileSpreadsheet,
  FileText,
  Loader2,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ModelUiSchema } from '../../../lib/modelSchemas';
import {
  exportModelReportExcel,
  exportModelReportPdf,
  ScenarioSnapshot,
} from '../../../lib/modelReportExport';
import ResourceDocumentUpload, {
  AuthRequiredGate,
  InputMode,
  InputModeToggle,
} from '../documents/ResourceDocumentUpload';

function getCsrfToken(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith('pm_csrf_token='));
  if (!match) return null;
  return decodeURIComponent(match.slice('pm_csrf_token='.length).trim()) || null;
}

function buildApiPayload(schema: ModelUiSchema, rawInputs: Record<string, any>): Record<string, any> {
  if (schema.modelNumber === '04') {
    const stages = (rawInputs.stages || []).map((r: any) => ({
      name: r.name,
      count: Number(r.count),
      transitionsPct: String(r.transitionsText || '')
        .split(',')
        .map((x) => Number(x.trim()))
        .filter((n) => Number.isFinite(n)),
    }));
    return { steps: Number(rawInputs.steps || 3), stages };
  }
  if (schema.modelNumber === '08') {
    const cycleDays = String(rawInputs.cycleDaysText || '')
      .split(',')
      .map((x) => Number(x.trim()))
      .filter((n) => Number.isFinite(n));
    return { cycleDays };
  }
  if (schema.modelNumber === '16') {
    const channels = String(rawInputs.channelsText || '')
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
    const coalitions: Record<string, number> = {};
    for (const row of rawInputs.coalitionRows || []) {
      const key = String(row.combination || '')
        .split('+')
        .map((s) => s.trim())
        .filter(Boolean)
        .sort()
        .join('+');
      if (key) coalitions[key] = Number(row.revenue || 0);
    }
    return { channels, coalitions };
  }
  return rawInputs;
}

export default function AnalyticalModelCalculator({ schema }: { schema: ModelUiSchema }) {
  const { isAuthenticated, entitlements, appUrls } = useAuth();
  const [inputMode, setInputMode] = useState<InputMode>('manual');
  const [inputs, setInputs] = useState<Record<string, any>>(() =>
    JSON.parse(JSON.stringify(schema.defaultInputs || {}))
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any | null>(null);
  const [scenarios, setScenarios] = useState<ScenarioSnapshot[]>([]);
  const [scenarioName, setScenarioName] = useState('');

  if (!schema.enabled) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-5 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{schema.disabledReason || 'Specification Review Required — Calculation Disabled'}</span>
        </div>
        <p className="text-xs text-amber-800 leading-relaxed">
          {schema.businessSummary} Automated numerical execution is disabled until the approved calibration specification is finalized.
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <AuthRequiredGate
        resourceName={`Model ${schema.modelNumber}: ${schema.name}`}
        appIntent="analytics"
        itemId={schema.modelNumber}
      />
    );
  }

  const customerAppBase =
    appUrls?.customer ||
    (import.meta as any).env?.VITE_CUSTOMER_APP_URL ||
    'https://profit-max-customer.vercel.app';
  const analyticsAppBase = `${customerAppBase.replace(/\/+$/, '')}/analytics`;

  if (!entitlements.analyticsAccess) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-center space-y-2">
        <div className="text-xs sm:text-sm font-bold text-[#020617]">
          Analytics Permission Required for Model {schema.modelNumber}: {schema.name}
        </div>
        <p className="text-xs text-slate-700 max-w-md mx-auto">
          Your account does not currently have assigned <code>analytics_access</code> permission.
        </p>
        <a
          href="/workspace?denied=analytics"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
        >
          View Account Access
        </a>
      </div>
    );
  }

  const handleCalculate = async () => {
    setError(null);
    const csrfToken = getCsrfToken();
    if (!csrfToken) {
      setError('Session security cookie missing. Please sign out and sign in again.');
      return;
    }

    setLoading(true);
    try {
      const payload = buildApiPayload(schema, inputs);
      const res = await fetch('/api/models', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({
          modelNumber: schema.modelNumber,
          inputs: payload,
          inputSource: 'manual',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.result) {
        throw new Error(json.error || 'Calculation failed. Please review your inputs.');
      }
      setResult(json.result);
    } catch (err: any) {
      setError(err?.message || 'Unable to execute calculation.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setInputs(JSON.parse(JSON.stringify(schema.defaultInputs || {})));
    setResult(null);
    setError(null);
  };

  const handleSaveScenario = () => {
    if (!result) return;
    const name = scenarioName.trim() || `Scenario ${scenarios.length + 1}`;
    setScenarios((prev) => [
      ...prev,
      { name, createdAt: new Date().toISOString(), result },
    ]);
    setScenarioName('');
  };

  const updateTableRow = (fieldKey: string, rowIdx: number, colKey: string, val: any) => {
    setInputs((prev) => {
      const rows = [...(prev[fieldKey] || [])];
      rows[rowIdx] = { ...rows[rowIdx], [colKey]: val };
      return { ...prev, [fieldKey]: rows };
    });
  };

  const addTableRow = (fieldKey: string, columns: any[]) => {
    const emptyRow: Record<string, any> = {};
    for (const c of columns) {
      emptyRow[c.key] = c.type === 'text' ? '' : 0;
    }
    setInputs((prev) => ({
      ...prev,
      [fieldKey]: [...(prev[fieldKey] || []), emptyRow],
    }));
  };

  const removeTableRow = (fieldKey: string, rowIdx: number) => {
    setInputs((prev) => ({
      ...prev,
      [fieldKey]: (prev[fieldKey] || []).filter((_: any, i: number) => i !== rowIdx),
    }));
  };

  return (
    <div className="space-y-4">
      {/* Mode Toggle + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <InputModeToggle compact mode={inputMode} onChange={setInputMode} />
        <div className="flex items-center gap-2">
          <a
            href={`${analyticsAppBase}?sso=1&model=${encodeURIComponent(schema.modelNumber)}`}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-[11px] font-semibold text-white"
          >
            Open in Analytics App
          </a>
          {inputMode === 'manual' && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="w-3 h-3" /> Reset Defaults
            </button>
          )}
        </div>
      </div>

      {inputMode === 'document' ? (
        <ResourceDocumentUpload
          resourceType="model"
          resourceId={`model-${schema.modelNumber}`}
          resourceName={schema.name}
        />
      ) : (
        <div className="space-y-4">
          {/* Model-Specific Input Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {schema.fields.map((field) => {
              if (field.type === 'table' && field.columns) {
                const rows: any[] = inputs[field.key] || [];
                return (
                  <div key={field.key} className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <label className="text-xs font-bold text-[#020617]">
                          {field.label} {field.required && <span className="text-rose-600">*</span>}
                        </label>
                        <p className="text-[11px] text-slate-500">{field.helper}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => addTableRow(field.key, field.columns!)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-semibold text-[#020617] hover:bg-slate-100"
                      >
                        <Plus className="w-3 h-3" /> Add Row
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="text-[11px] text-slate-500 border-b border-slate-200">
                            {field.columns.map((col) => (
                              <th key={col.key} className="py-1.5 pr-2 font-semibold">{col.label}</th>
                            ))}
                            <th className="py-1.5 w-8" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/60">
                          {rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {field.columns!.map((col) => (
                                <td key={col.key} className="py-1.5 pr-2">
                                  <input
                                    type={col.type === 'text' ? 'text' : 'number'}
                                    value={row[col.key] ?? ''}
                                    onChange={(e) =>
                                      updateTableRow(
                                        field.key,
                                        rIdx,
                                        col.key,
                                        col.type === 'text' ? e.target.value : Number(e.target.value)
                                      )
                                    }
                                    className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-xs"
                                  />
                                </td>
                              ))}
                              <td className="py-1.5">
                                {rows.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => removeTableRow(field.key, rIdx)}
                                    className="p-1 text-slate-400 hover:text-rose-600"
                                    title="Remove row"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              }

              if (field.type === 'select') {
                return (
                  <div key={field.key} className="space-y-1">
                    <label className="text-xs font-bold text-[#020617] block">
                      {field.label} {field.required && <span className="text-rose-600">*</span>}
                    </label>
                    <select
                      value={inputs[field.key] ?? ''}
                      onChange={(e) => setInputs((p) => ({ ...p, [field.key]: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    >
                      {(field.options || []).map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                    <p className="text-[11px] text-slate-500">{field.helper}</p>
                  </div>
                );
              }

              if (field.type === 'numberList' || (field.type as string) === 'text') {
                return (
                  <div key={field.key} className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-bold text-[#020617] block">
                      {field.label} {field.unit ? `(${field.unit})` : ''} {field.required && <span className="text-rose-600">*</span>}
                    </label>
                    <input
                      type="text"
                      value={inputs[field.key] ?? ''}
                      onChange={(e) => setInputs((p) => ({ ...p, [field.key]: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <p className="text-[11px] text-slate-500">{field.helper}</p>
                  </div>
                );
              }

              return (
                <div key={field.key} className="space-y-1">
                  <label className="text-xs font-bold text-[#020617] block">
                    {field.label} {field.unit ? <span className="text-slate-500 font-normal">({field.unit})</span> : null}{' '}
                    {field.required && <span className="text-rose-600">*</span>}
                  </label>
                  <input
                    type="number"
                    min={field.min}
                    max={field.max}
                    step={field.step ?? 'any'}
                    value={inputs[field.key] ?? ''}
                    onChange={(e) =>
                      setInputs((p) => ({
                        ...p,
                        [field.key]: e.target.value === '' ? '' : Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                  <p className="text-[11px] text-slate-500">{field.helper}</p>
                </div>
              );
            })}
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleCalculate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Calculator className="w-3.5 h-3.5" />}
              <span>{loading ? 'Calculating...' : 'Calculate Results'}</span>
            </button>

            {result && (
              <>
                <button
                  type="button"
                  onClick={() => exportModelReportPdf(result, scenarios)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#020617] cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-rose-600" />
                  PDF Report
                </button>
                <button
                  type="button"
                  onClick={() => exportModelReportExcel(result, scenarios)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#020617] cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  Excel (.xlsx)
                </button>
              </>
            )}
          </div>

          {/* Results Dashboard */}
          {result && (
            <div className="pt-4 border-t border-slate-200 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="sm:col-span-2 rounded-xl bg-slate-900 text-white p-4">
                  <div className="text-[11px] uppercase tracking-wider text-blue-300 font-semibold">
                    {result.primaryResult.label}
                  </div>
                  <div className="text-2xl font-extrabold mt-1">{result.primaryResult.value}</div>
                  {result.primaryResult.helper && (
                    <div className="text-[11px] text-slate-300 mt-1">{result.primaryResult.helper}</div>
                  )}
                </div>
                {result.supportingKpis.map((kpi: any, idx: number) => (
                  <div key={idx} className="rounded-xl border border-slate-200 bg-white p-3.5">
                    <div className="text-[11px] text-slate-500 font-medium">{kpi.label}</div>
                    <div className="text-lg font-bold text-[#020617] mt-1">{kpi.value}</div>
                  </div>
                ))}
              </div>

              {(result.charts || []).map((chart: any, idx: number) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="text-xs font-bold text-[#020617] mb-2">{chart.title}</div>
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      {chart.chartType === 'line' ? (
                        <LineChart data={chart.data}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey={chart.xKey} tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <Tooltip />
                          {chart.yKeys.map((y: any) => (
                            <Line key={y.key} type="monotone" dataKey={y.key} name={y.label} stroke={y.color} strokeWidth={2} />
                          ))}
                        </LineChart>
                      ) : chart.chartType === 'area' ? (
                        <AreaChart data={chart.data}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey={chart.xKey} tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <Tooltip />
                          {chart.yKeys.map((y: any) => (
                            <Area key={y.key} type="monotone" dataKey={y.key} name={y.label} stroke={y.color} fill={y.color} fillOpacity={0.15} />
                          ))}
                        </AreaChart>
                      ) : (
                        <BarChart data={chart.data}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey={chart.xKey} tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <Tooltip />
                          {chart.yKeys.map((y: any) => (
                            <Bar key={y.key} dataKey={y.key} name={y.label} fill={y.color} radius={[4, 4, 0, 0]} />
                          ))}
                        </BarChart>
                      )}
                    </ResponsiveContainer>
                  </div>
                </div>
              ))}

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2 text-xs">
                <div className="font-bold text-[#020617]">Business Interpretation</div>
                <p className="text-slate-700 leading-relaxed">{result.interpretation}</p>
                {result.improvementOpportunities?.length > 0 && (
                  <ul className="list-disc pl-4 text-slate-700 space-y-1 pt-1">
                    {result.improvementOpportunities.map((opp: string, i: number) => (
                      <li key={i}>{opp}</li>
                    ))}
                  </ul>
                )}
                <div className="text-[11px] text-slate-500 pt-1 border-t border-emerald-200/70">
                  Basis: Calculated strictly from your entered business inputs ({result.calculationVersion}).{' '}
                  {result.assumptionsAndLimitations?.[0]}
                </div>
              </div>

              {/* Scenario Comparison */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Scenario label (e.g. Optimistic Q3)"
                    value={scenarioName}
                    onChange={(e) => setScenarioName(e.target.value)}
                    className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleSaveScenario}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" /> Save Scenario for Comparison
                  </button>
                </div>

                {scenarios.length > 0 && (
                  <div className="overflow-x-auto bg-white rounded-lg border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="px-3 py-2">Scenario</th>
                          <th className="px-3 py-2">Primary Result</th>
                          <th className="px-3 py-2">Captured</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {scenarios.map((sc, i) => (
                          <tr key={i}>
                            <td className="px-3 py-2 font-semibold text-[#020617]">{sc.name}</td>
                            <td className="px-3 py-2 font-bold text-[#2563EB]">{sc.result.primaryResult.value}</td>
                            <td className="px-3 py-2 text-slate-500">{new Date(sc.createdAt).toLocaleTimeString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

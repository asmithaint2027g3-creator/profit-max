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
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Minus,
  Play,
  Sliders,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';

export function FiveVelocitySection({ onUpdated }: { onUpdated?: () => void }) {
  const [inputMode, setInputMode] = useState<'manual' | 'upload'>('manual');
  const [form, setForm] = useState<Record<string, string>>({
    reportingPeriod: '',
    previousVisitors: '',
    currentVisitors: '',
    previousLeads: '',
    currentLeads: '',
    previousMqls: '',
    currentMqls: '',
    previousSqls: '',
    currentSqls: '',
    qualifiedOpportunities: '',
    winRatePct: '',
    avgDealValue: '',
    avgSalesCycleDays: '',
  });

  const [execution, setExecution] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [preview, setPreview] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    async function loadHistory() {
      try {
        const res = await customerFetch('/api/customer?route=velocity-history');
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json.records) && json.records.length > 0) {
            setHistory(json.records);
            const latest = json.records[json.records.length - 1];
            // Re-run calculation for latest stored period so cards & charts populate cleanly
            const calcRes = await customerFetch('/api/customer?route=calculate', {
              method: 'POST',
              body: JSON.stringify({
                engineKind: 'revenue_intelligence',
                toolOrModelId: 'rev-velocity-05',
                inputSource: latest.inputSource || 'manual',
                inputData: {
                  ...latest,
                  historicalSeries: json.records.slice(0, -1).map((r: any) => ({
                    period: r.reportingPeriod,
                    traffic: r.currentVisitors ?? null,
                    leads: r.currentLeads ?? null,
                    mqls: r.currentMqls ?? null,
                    sqls: r.currentSqls ?? null,
                    salesVelocityDaily: r.dailySalesVelocity ?? null,
                  })),
                },
              }),
            });
            if (calcRes.ok) {
              const cJson = await calcRes.json();
              setExecution(cJson.execution);
            }
          }
        }
      } catch {
        // Empty initial state
      }
    }
    loadHistory();
  }, []);

  async function handleManualSubmit() {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await customerFetch('/api/customer?route=velocity-confirm', {
        method: 'POST',
        body: JSON.stringify({
          inputSource: 'manual',
          records: [form],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.errorMessage || json.error || 'Validation failed.');
      } else {
        setExecution(json.latestExecution);
        setHistory(json.history || []);
        setNotice(`Five Velocity Metrics calculated and saved for ${form.reportingPeriod}.`);
        onUpdated?.();
      }
    } catch (e: any) {
      setError(e?.message || 'Network error while calculating velocity metrics.');
    } finally {
      setLoading(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError(null);
    setNotice(null);
    setPreview(null);
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      let bin = '';
      for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
      const res = await customerFetch('/api/customer?route=velocity-parse', {
        method: 'POST',
        body: JSON.stringify({ filename: file.name, contentBase64: btoa(bin) }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to parse uploaded file.');
      } else {
        setPreview(json.preview);
      }
    } catch (err: any) {
      setError(err?.message || 'Error reading uploaded spreadsheet.');
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmUpload() {
    if (!preview) return;
    const validRecords = (preview.rows || []).filter((r: any) => r.valid).map((r: any) => r.record);
    if (validRecords.length === 0) {
      setError('No valid non-duplicate rows found to import.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await customerFetch('/api/customer?route=velocity-confirm', {
        method: 'POST',
        body: JSON.stringify({
          inputSource: 'document_confirmed',
          sourceRef: preview.filename,
          records: validRecords,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.errorMessage || json.error || 'Import confirmation failed.');
      } else {
        setExecution(json.latestExecution);
        setHistory(json.history || []);
        setPreview(null);
        setNotice(`Confirmed and imported ${validRecords.length} reporting period(s) from ${preview.filename}.`);
        onUpdated?.();
      }
    } finally {
      setLoading(false);
    }
  }

  const calc = execution?.calculationResult;
  const extra = calc?.extra;
  const cards = extra?.cards || [];
  const conversions = extra?.conversions;
  const pipelinePerf = extra?.pipelinePerformance;
  const bottleneck = extra?.bottleneck;

  return (
    <div className="space-y-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
      {/* Header + Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-[#0F172A]">Five Velocity Metrics</h2>
            <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
              {execution ? execution.dataClassification : 'MANUAL / EXCEL-CSV ONLY'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Traffic, Lead, MQL, and SQL show period-over-period growth rates; Sales Velocity is measured in USD/day
            (Win Rate entered as 0–100%).
          </p>
        </div>
        <div className="flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1">
          <button
            onClick={() => setInputMode('manual')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
              inputMode === 'manual' ? 'bg-white text-[#2563EB] shadow-xs' : 'text-[#64748B]'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" /> Manual Input
          </button>
          <button
            onClick={() => setInputMode('upload')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
              inputMode === 'upload' ? 'bg-white text-[#10B981] shadow-xs' : 'text-[#64748B]'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> Excel / CSV Upload
          </button>
        </div>
      </div>

      {/* Input Layer */}
      {inputMode === 'manual' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { key: 'reportingPeriod', label: 'Reporting Period', type: 'text', placeholder: 'e.g. 2026-Q4 or Nov 2026' },
              { key: 'previousVisitors', label: 'Previous Visitors', type: 'number', placeholder: 'e.g. 10000' },
              { key: 'currentVisitors', label: 'Current Visitors', type: 'number', placeholder: 'e.g. 12500' },
              { key: 'previousLeads', label: 'Previous New Leads', type: 'number', placeholder: 'e.g. 400' },
              { key: 'currentLeads', label: 'Current New Leads', type: 'number', placeholder: 'e.g. 520' },
              { key: 'previousMqls', label: 'Previous New MQLs', type: 'number', placeholder: 'e.g. 160' },
              { key: 'currentMqls', label: 'Current New MQLs', type: 'number', placeholder: 'e.g. 210' },
              { key: 'previousSqls', label: 'Previous New SQLs', type: 'number', placeholder: 'e.g. 60' },
              { key: 'currentSqls', label: 'Current New SQLs', type: 'number', placeholder: 'e.g. 84' },
              { key: 'qualifiedOpportunities', label: 'Qualified Opportunities', type: 'number', placeholder: 'e.g. 40' },
              { key: 'winRatePct', label: 'Win Rate (% 0–100)', type: 'number', placeholder: 'e.g. 25' },
              { key: 'avgDealValue', label: 'Average Deal Value ($)', type: 'number', placeholder: 'e.g. 30000' },
              { key: 'avgSalesCycleDays', label: 'Avg Sales Cycle (Days)', type: 'number', placeholder: 'e.g. 60' },
            ].map((f) => (
              <label key={f.key} className="block space-y-1">
                <span className="text-[11px] font-medium text-[#64748B]">{f.label}</span>
                <input
                  type={f.type}
                  value={form[f.key]}
                  placeholder={f.placeholder}
                  onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-sm text-[#0F172A]"
                />
              </label>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              onClick={handleManualSubmit}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5" /> {loading ? 'Calculating...' : 'Calculate & Save Period'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 hover:border-[#2563EB]">
            <FileSpreadsheet className="h-7 w-7 text-[#10B981]" />
            <span className="mt-2 text-xs font-medium text-[#0F172A]">
              Upload Excel (.xlsx, .xls) or CSV (.csv) with columns: reporting_period, previous_visitors, current_visitors,
              previous_leads, current_leads, previous_mqls, current_mqls, previous_sqls, current_sqls,
              qualified_opportunities, win_rate_pct, avg_deal_value, avg_sales_cycle_days
            </span>
            <input type="file" accept=".csv,.xlsx,.xls" onChange={handleFileUpload} className="hidden" />
          </label>

          {preview && (
            <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-[#0F172A]">
                  <strong>{preview.filename}</strong> — {preview.validRowCount} valid row(s),{' '}
                  {preview.invalidRowCount} invalid/duplicate row(s)
                </div>
                {preview.validRowCount > 0 && (
                  <button
                    onClick={handleConfirmUpload}
                    disabled={loading}
                    className="rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Confirm & Import Valid Rows
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                      <th className="py-1.5 pr-3">Period</th>
                      <th className="py-1.5 pr-3">Status</th>
                      <th className="py-1.5 pr-3">Visitors (Prev/Curr)</th>
                      <th className="py-1.5 pr-3">Leads / MQLs / SQLs</th>
                      <th className="py-1.5">Validation Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.map((r: any) => (
                      <tr key={r.rowIndex} className="border-b border-[#E2E8F0] last:border-0">
                        <td className="py-1.5 pr-3 font-medium">{r.reportingPeriod}</td>
                        <td className={`py-1.5 pr-3 font-semibold ${r.valid ? 'text-[#10B981]' : 'text-rose-600'}`}>
                          {r.valid ? 'VALID' : 'INVALID'}
                        </td>
                        <td className="py-1.5 pr-3">
                          {r.record.previousVisitors ?? '—'} / {r.record.currentVisitors ?? '—'}
                        </td>
                        <td className="py-1.5 pr-3">
                          {r.record.currentLeads ?? '—'} / {r.record.currentMqls ?? '—'} / {r.record.currentSqls ?? '—'}
                        </td>
                        <td className="py-1.5 text-rose-700">
                          {r.errors.length > 0 ? r.errors.join('; ') : 'Ready to import'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-[#10B981]">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </div>
      )}

      {/* Five Velocity KPI Cards */}
      {cards.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center text-xs text-[#64748B]">
          No Five Velocity data entered yet. Enter a reporting period manually or upload a validated CSV/Excel file above.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {cards.map((card: any) => (
              <div key={card.key} className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-[#0F172A]">{card.label}</span>
                    {card.trend === 'UP' ? (
                      <TrendingUp className="h-4 w-4 text-[#10B981]" />
                    ) : card.trend === 'DOWN' ? (
                      <TrendingDown className="h-4 w-4 text-rose-600" />
                    ) : (
                      <Minus className="h-4 w-4 text-[#64748B]" />
                    )}
                  </div>
                  <div className="mt-2 text-xl font-bold text-[#0F172A]">{card.formattedCurrent}</div>
                  <div className="mt-1 text-[11px] text-[#64748B]">
                    {card.key === 'sales' ? '30d Velocity:' : 'Prev:'} {card.formattedPrevious}
                  </div>
                  <div
                    className={`mt-1 text-xs font-semibold ${
                      card.trend === 'UP'
                        ? 'text-[#10B981]'
                        : card.trend === 'DOWN'
                          ? 'text-rose-600'
                          : 'text-[#64748B]'
                    }`}
                  >
                    {card.formattedGrowth}
                  </div>
                </div>
                <div className="mt-3 border-t border-[#E2E8F0] pt-2 text-[10px] text-[#64748B]">
                  Period: {card.calculationPeriod}
                </div>
              </div>
            ))}
          </div>

          {/* Funnel Conversions (Period-Based Ratios) & Bottleneck */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
              <div className="text-xs text-[#64748B]">Lead → MQL Ratio (Period-Based)</div>
              <div className="mt-1 text-lg font-bold text-[#0F172A]">
                {conversions?.leadToMqlPct !== null && conversions?.leadToMqlPct !== undefined
                  ? `${conversions.leadToMqlPct.toFixed(1)}%`
                  : 'Requires Leads & MQLs'}
              </div>
              <div className="mt-0.5 text-[10px] text-[#64748B]">Same-period ratio, not cohort conversion</div>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
              <div className="text-xs text-[#64748B]">MQL → SQL Ratio (Period-Based)</div>
              <div className="mt-1 text-lg font-bold text-[#0F172A]">
                {conversions?.mqlToSqlPct !== null && conversions?.mqlToSqlPct !== undefined
                  ? `${conversions.mqlToSqlPct.toFixed(1)}%`
                  : 'Requires MQLs & SQLs'}
              </div>
              <div className="mt-0.5 text-[10px] text-[#64748B]">Same-period ratio, not cohort conversion</div>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
              <div className="text-xs text-[#64748B]">SQL → Opp Ratio (Period-Based)</div>
              <div className="mt-1 text-lg font-bold text-[#0F172A]">
                {conversions?.sqlToOpportunityPct !== null && conversions?.sqlToOpportunityPct !== undefined
                  ? `${conversions.sqlToOpportunityPct.toFixed(1)}%`
                  : 'Requires SQLs & Opps'}
              </div>
              <div className="mt-0.5 text-[10px] text-[#64748B]">Same-period ratio, not cohort conversion</div>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
              <div className="text-xs font-semibold text-[#0F172A]">Observed Bottleneck</div>
              <div className="mt-1 text-xs text-[#64748B]">
                {bottleneck ? `${bottleneck.stage}: ${bottleneck.reason}` : 'No bottleneck detected from current inputs.'}
              </div>
            </div>
          </div>

          {/* Historical Trend & Period Comparison Charts */}
          {calc?.charts?.length > 0 && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {calc.charts.map((chart: any, idx: number) => (
                <div key={idx} className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                  <h3 className="text-sm font-semibold text-[#0F172A]">{chart.title}</h3>
                  <p className="mb-3 text-xs text-[#64748B]">{chart.subtitle}</p>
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
            </div>
          )}

          {/* Sales Pipeline Performance */}
          {pipelinePerf && (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
              <strong className="text-[#0F172A]">Sales Pipeline Performance:</strong>{' '}
              Opportunities: {pipelinePerf.qualifiedOpportunities ?? 'N/A'} | Win Rate:{' '}
              {pipelinePerf.winRatePct !== null ? `${pipelinePerf.winRatePct}%` : 'N/A'} | Avg Deal Value:{' '}
              {pipelinePerf.avgDealValue !== null ? `$${pipelinePerf.avgDealValue.toLocaleString()}` : 'N/A'} | Avg Cycle:{' '}
              {pipelinePerf.avgSalesCycleDays !== null ? `${pipelinePerf.avgSalesCycleDays} days` : 'N/A'} | Stored
              Historical Periods: {history.length}
            </div>
          )}
        </>
      )}
    </div>
  );
}

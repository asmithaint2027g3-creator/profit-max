import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Info,
  Save,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';
import {
  AaarrrStageId,
  ActivationMilestoneKey,
  computeAaarrrAssessment,
} from '../lib/aaarrrFunnelEngine';
import { SUPPORTED_CURRENCIES } from '../lib/currency';
import {
  DEFAULT_REPORTING_FILTER,
  REPORTING_PERIOD_OPTIONS,
  ReportingPeriodFilterState,
  ReportingPeriodPreset,
  resolveReportingWindow,
  validateCustomDateRange,
} from '../lib/reportingPeriod';

const MILESTONE_OPTIONS: Array<{ value: ActivationMilestoneKey; label: string }> = [
  { value: 'qualified_leads', label: 'Qualified Leads (MQL / SQL)' },
  { value: 'completed_demos', label: 'Completed Demos' },
  { value: 'first_meaningful_engagement', label: 'First Meaningful Engagement' },
  { value: 'activated_customers', label: 'Activated / Onboarded Customers' },
];

export function AaarrrGrowthFunnelTool({
  workspace,
  velocityHistory,
  dateFilter,
  setDateFilter,
  currency,
  setCurrency,
  onNavigate,
}: {
  workspace: any;
  velocityHistory: any[];
  dateFilter?: ReportingPeriodFilterState;
  setDateFilter?: (v: ReportingPeriodFilterState) => void;
  currency?: string;
  setCurrency?: (v: string) => void;
  onNavigate?: (tab: string) => void;
}) {
  const [localFilter, setLocalFilter] = useState<ReportingPeriodFilterState>(DEFAULT_REPORTING_FILTER);
  const [localCurrency, setLocalCurrency] = useState('USD');
  const activeFilter = dateFilter ?? localFilter;
  const updateFilter = setDateFilter ?? setLocalFilter;
  const activeCurrency = currency ?? localCurrency;
  const updateCurrency = setCurrency ?? setLocalCurrency;

  const [selectedStageId, setSelectedStageId] = useState<AaarrrStageId>('awareness');
  const [activationMilestone, setActivationMilestone] = useState<ActivationMilestoneKey>('qualified_leads');
  const [savingReport, setSavingReport] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const resolvedWindow = useMemo(() => resolveReportingWindow(activeFilter), [activeFilter]);
  const customRangeCheck = useMemo(
    () =>
      activeFilter.preset === 'custom'
        ? validateCustomDateRange(activeFilter.customStart, activeFilter.customEnd)
        : { valid: true, error: null },
    [activeFilter]
  );

  const assessment = useMemo(
    () =>
      computeAaarrrAssessment({
        manualHistory: Array.isArray(workspace?.manualHistory) ? workspace.manualHistory : [],
        velocityHistory: Array.isArray(velocityHistory) ? velocityHistory : [],
        standardEntities: Array.isArray(workspace?.standardEntities) ? workspace.standardEntities : [],
        resolvedWindow,
        currency: activeCurrency,
        activationMilestone,
      }),
    [workspace, velocityHistory, resolvedWindow, activeCurrency, activationMilestone]
  );

  const activeStage = assessment.stages.find((s) => s.id === selectedStageId) || assessment.stages[0];

  function handleExportPdf() {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    let y = 44;
    const write = (txt: string, size = 10, bold = false) => {
      doc.setFont('times', bold ? 'bold' : 'normal');
      doc.setFontSize(size);
      const lines = doc.splitTextToSize(txt, 510);
      for (const l of lines) {
        if (y > 780) {
          doc.addPage();
          y = 44;
        }
        doc.text(l, 42, y);
        y += size + 5;
      }
    };
    write('PROFITMACHINES // AAARRR GROWTH FUNNEL ASSESSMENT', 10, true);
    write(`Period: ${assessment.periodLabel} (${assessment.windowRange}) | Currency: ${activeCurrency}`, 10, false);
    y += 8;
    for (const s of assessment.stages) {
      write(`${s.order}. ${s.name} [${s.availabilityStatus}] — ${s.mainMetricLabel}: ${s.mainMetricValue}`, 11, true);
      if (s.conversionRatePct !== null) write(`   ${s.conversionLabel}: ${s.conversionRatePct}%`, 9.5, false);
      write(`   Formula: ${s.formula}`, 9, false);
      y += 4;
    }
    if (assessment.bottlenecks.recommendations.length > 0) {
      y += 6;
      write('GROWTH BOTTLENECK RECOMMENDATIONS', 11, true);
      for (const r of assessment.bottlenecks.recommendations) {
        write(`• [${r.severity}] ${r.title}: ${r.rationale} (${r.metricEvidence})`, 9.5, false);
      }
    }
    doc.save(`aaarrr-growth-funnel-${resolvedWindow.preset}.pdf`);
  }

  function handleExportExcel() {
    const wb = XLSX.utils.book_new();
    const stageRows = assessment.stages.map((s) => ({
      StageOrder: s.order,
      Stage: s.name,
      Role: s.roleKind,
      Status: s.availabilityStatus,
      MainMetric: s.mainMetricLabel,
      Value: s.mainMetricValue,
      ConversionRatePct: s.conversionRatePct ?? 'N/A',
      PreviousValue: s.previousValue,
      DeltaPct: s.deltaPct ?? 'N/A',
      Formula: s.formula,
      Numerator: s.numerator,
      Denominator: s.denominator,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(stageRows), 'AAARRR_Stages');
    const recRows = assessment.bottlenecks.recommendations.map((r) => ({
      Severity: r.severity,
      Stage: r.stage,
      Title: r.title,
      Rationale: r.rationale,
      Evidence: r.metricEvidence,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(recRows), 'Bottlenecks');
    XLSX.writeFile(wb, `aaarrr-growth-funnel-${resolvedWindow.preset}.xlsx`);
  }

  async function handleSaveReport() {
    setSavingReport(true);
    setSaveMessage(null);
    try {
      const res = await customerFetch('/api/customer?route=reports', {
        method: 'POST',
        body: JSON.stringify({
          title: `AAARRR Growth Funnel Assessment (${assessment.periodLabel})`,
          reportingPeriod: assessment.periodLabel,
          summaryPayload: assessment,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSaveMessage(json.error || 'Failed to save assessment report.');
      } else {
        setSaveMessage(
          json.persistedToSupabase
            ? 'Assessment report saved to Reports & Insights.'
            : `Saved locally (${json.persistenceError || 'Supabase offline'}).`
        );
      }
    } catch (e: any) {
      setSaveMessage(e?.message || 'Failed to save report.');
    } finally {
      setSavingReport(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header & Shared Controls */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[10px] font-bold text-[#2563EB]">
                GROWTH &amp; REVENUE INTELLIGENCE
              </span>
              <span className="text-xs text-[#64748B]">
                {assessment.recordsEvaluatedCount} records · {assessment.granularity.toUpperCase()}
              </span>
            </div>
            <h1 className="mt-1 text-xl font-bold text-[#020617]">AAARRR Growth Funnel</h1>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Interactive 6-stage lifecycle diagnostic across Awareness, Acquisition, Activation, Retention, Referral, and Revenue.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSaveReport}
              disabled={savingReport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
            >
              <Save className="h-3.5 w-3.5 text-[#2563EB]" /> {savingReport ? 'Saving...' : 'Save Report'}
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Download className="h-3.5 w-3.5" /> Export PDF
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel
            </button>
          </div>
        </div>

        {/* Shared Reporting-Period & Milestone Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <label className="font-bold text-[#0F172A]">Reporting Period:</label>
            <select
              value={activeFilter.preset}
              onChange={(e) => updateFilter({ ...activeFilter, preset: e.target.value as ReportingPeriodPreset })}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 font-semibold text-[#0F172A]"
            >
              {REPORTING_PERIOD_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            {activeFilter.preset === 'custom' && (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={activeFilter.customStart}
                  onChange={(e) => updateFilter({ ...activeFilter, customStart: e.target.value })}
                  className="rounded-lg border border-[#E2E8F0] px-2 py-1"
                />
                <span>to</span>
                <input
                  type="date"
                  value={activeFilter.customEnd}
                  onChange={(e) => updateFilter({ ...activeFilter, customEnd: e.target.value })}
                  className="rounded-lg border border-[#E2E8F0] px-2 py-1"
                />
              </div>
            )}
            <select
              value={activeCurrency}
              onChange={(e) => updateCurrency(e.target.value)}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 font-semibold text-[#0F172A]"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="font-semibold text-[#64748B]">Activation Milestone:</label>
            <select
              value={activationMilestone}
              onChange={(e) => setActivationMilestone(e.target.value as ActivationMilestoneKey)}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 font-medium text-[#0F172A]"
            >
              {MILESTONE_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!customRangeCheck.valid && customRangeCheck.error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-[#DC2626]">
            {customRangeCheck.error}
          </div>
        )}
        {saveMessage && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-[#10B981]">
            {saveMessage}
          </div>
        )}
      </div>

      {/* Interactive 6-Stage AAARRR Tapered Funnel */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
          <div>
            <h2 className="text-sm font-bold text-[#0F172A]">
              AAARRR Growth Funnel (Awareness → Acquisition → Activation → Retention → Referral → Revenue)
            </h2>
            <p className="text-xs text-[#64748B]">
              Click any funnel stage to inspect supporting KPIs, trend, channel breakdown, formula, and denominator.
            </p>
          </div>
          <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[10px] font-bold text-[#2563EB]">
            CLICK STAGE FOR DETAILS
          </span>
        </div>

        <div className="space-y-2 pt-1">
          {assessment.stages.map((st, idx) => {
            const isSelected = st.id === activeStage.id;
            const funnelPalette = ['#1E3A8A', '#2563EB', '#0EA5E9', '#14B8A6', '#10B981', '#059669'];
            const topW = 100 - idx * 12;
            const botW = 100 - (idx + 1) * 12;
            const topLeft = (100 - topW) / 2;
            const topRight = 100 - topLeft;
            const botLeft = (100 - botW) / 2;
            const botRight = 100 - botLeft;

            const statusCls =
              st.availabilityStatus === 'AVAILABLE'
                ? 'bg-emerald-50 text-[#10B981]'
                : st.availabilityStatus === 'PARTIAL'
                  ? 'bg-amber-50 text-amber-800'
                  : 'bg-slate-100 text-[#64748B]';

            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setSelectedStageId(st.id)}
                className={`grid w-full grid-cols-1 items-center gap-3 rounded-xl border px-3 py-2 text-left transition md:grid-cols-12 ${
                  isSelected
                    ? 'border-[#2563EB] bg-[#EFF6FF]/70 shadow-xs'
                    : 'border-transparent hover:border-[#E2E8F0] hover:bg-[#F8FAFC]'
                }`}
              >
                {/* Funnel Trapezoid Graphic */}
                <div className="md:col-span-5 flex items-center justify-center">
                  <div
                    className="relative flex h-11 w-full items-center justify-center text-xs font-bold tracking-wide text-white transition-all"
                    style={{
                      backgroundColor:
                        st.availabilityStatus === 'UNAVAILABLE'
                          ? '#CBD5E1'
                          : funnelPalette[idx % funnelPalette.length],
                      clipPath: `polygon(${topLeft}% 0%, ${topRight}% 0%, ${botRight}% 100%, ${botLeft}% 100%)`,
                    }}
                  >
                    <span className={st.availabilityStatus === 'UNAVAILABLE' ? 'text-[#475569]' : 'text-white'}>
                      {st.order}. {st.name}
                    </span>
                  </div>
                </div>

                {/* Stage Metric & Status */}
                <div className="md:col-span-4 flex flex-col justify-center">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#0F172A]">{st.mainMetricLabel}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${statusCls}`}>
                      {st.availabilityStatus}
                    </span>
                    {st.roleKind !== 'FUNNEL_VOLUME' && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold text-[#64748B]">
                        {st.roleKind === 'MONETARY_OUTCOME' ? 'OUTCOME' : 'LIFECYCLE'}
                      </span>
                    )}
                  </div>
                  <div
                    className={`mt-0.5 text-base font-bold ${
                      st.mainMetricValue === 'Data not available' ? 'text-[#94A3B8]' : 'text-[#020617]'
                    }`}
                  >
                    {st.mainMetricValue}
                  </div>
                </div>

                {/* Conversion & Trend */}
                <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-4 text-xs">
                  <div className="text-right">
                    <div className="text-[10px] text-[#64748B]">
                      {st.roleKind === 'MONETARY_OUTCOME'
                        ? 'Outcome'
                        : st.roleKind === 'LIFECYCLE'
                          ? 'Lifecycle'
                          : 'Conversion'}
                    </div>
                    <div className="font-bold text-[#0F172A]">
                      {st.conversionRatePct !== null ? `${st.conversionRatePct}%` : '—'}
                    </div>
                  </div>
                  <div className="text-right min-w-[64px]">
                    <div className="text-[10px] text-[#64748B]">vs Prior</div>
                    {st.deltaPct !== null ? (
                      <span
                        className={`inline-flex items-center gap-0.5 font-semibold ${
                          st.deltaPct >= 0 ? 'text-[#10B981]' : 'text-[#DC2626]'
                        }`}
                      >
                        {st.deltaPct >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                        {st.deltaPct >= 0 ? `+${st.deltaPct}%` : `${st.deltaPct}%`}
                      </span>
                    ) : (
                      <span className="text-[#94A3B8]">—</span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Stage Detail Analytics */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
              Stage {activeStage.order} Analytics · {activeStage.name}
            </div>
            <h2 className="mt-0.5 text-lg font-bold text-[#020617]">
              {activeStage.mainMetricLabel}: {activeStage.mainMetricValue}
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Period: {assessment.periodLabel} ({assessment.windowRange}) · Previous: {activeStage.previousValue}
            </p>
          </div>
          {onNavigate && activeStage.availabilityStatus === 'UNAVAILABLE' && (
            <button
              type="button"
              onClick={() => onNavigate('integrations')}
              className="rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Connect Google Sheets
            </button>
          )}
        </div>

        {/* Supporting KPIs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {activeStage.supportingKpis.map((k) => (
            <div key={k.label} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
              <div className="text-[11px] font-medium text-[#64748B]">{k.label}</div>
              <div className={`mt-1 text-sm font-bold ${k.value === 'Data not available' ? 'text-[#94A3B8]' : 'text-[#020617]'}`}>
                {k.value}
              </div>
            </div>
          ))}
        </div>

        {/* Trend & Channel Breakdown */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <h3 className="text-xs font-bold text-[#0F172A]">{activeStage.name} Trend</h3>
            {activeStage.trendSeries.length > 0 ? (
              <div className="mt-2 h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activeStage.trendSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fontSize: 10, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="primary" name={activeStage.mainMetricLabel} stroke="#2563EB" fill="#DBEAFE" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="mt-3 flex items-start gap-2 text-xs text-[#64748B]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                <span>No multi-period trend records available for {activeStage.name} in this window.</span>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <h3 className="text-xs font-bold text-[#0F172A]">Source / Channel Breakdown</h3>
            {activeStage.channelBreakdown.length > 0 ? (
              <div className="mt-2 h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activeStage.channelBreakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar dataKey="value" name="Value" fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="mt-3 flex items-start gap-2 text-xs text-[#64748B]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                <span>No channel/product breakdown columns available for {activeStage.name}.</span>
              </div>
            )}
          </div>
        </div>

        {/* Calculation Formula, Numerator, Denominator & Provenance */}
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs lg:grid-cols-2">
          <div className="space-y-1.5">
            <div className="font-bold text-[#0F172A]">Calculation Details</div>
            <div><strong>Formula:</strong> {activeStage.formula}</div>
            <div><strong>Numerator:</strong> {activeStage.numerator}</div>
            <div><strong>Denominator:</strong> {activeStage.denominator}</div>
          </div>
          <div className="space-y-1.5">
            <div className="font-bold text-[#0F172A]">Source Provenance &amp; Freshness</div>
            <div className="flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5 text-[#2563EB]" />
              <span>
                <strong>Sources:</strong> {activeStage.dataSources.length > 0 ? activeStage.dataSources.join(', ') : 'None'} ({activeStage.recordsUsed} records)
              </span>
            </div>
            <div>
              <strong>Freshness:</strong> {activeStage.freshness ? new Date(activeStage.freshness).toLocaleString() : 'Unavailable'}
            </div>
            {activeStage.missingWarnings.length > 0 && (
              <div className="text-amber-800">
                <strong>Missing Inputs:</strong> {activeStage.missingWarnings.join('; ')}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Growth Bottleneck Analysis */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">Growth Bottleneck Analysis</h2>
            <p className="text-xs text-[#64748B]">
              Data-grounded bottleneck detection across valid stages, conversion drops, and missing telemetry.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs">
            <div className="font-bold text-[#64748B]">Lowest-Performing Supported Stage</div>
            <div className="mt-1 text-sm font-bold text-[#020617]">
              {assessment.bottlenecks.lowestPerformingStage
                ? `${assessment.bottlenecks.lowestPerformingStage.stage} (${assessment.bottlenecks.lowestPerformingStage.value})`
                : 'Insufficient conversion data'}
            </div>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs">
            <div className="font-bold text-[#64748B]">Largest Valid Conversion Loss</div>
            <div className="mt-1 text-sm font-bold text-[#020617]">
              {assessment.bottlenecks.largestConversionDrop
                ? `${assessment.bottlenecks.largestConversionDrop.transition}: ${assessment.bottlenecks.largestConversionDrop.dropOffPct}% drop-off`
                : 'Insufficient sequential conversion data'}
            </div>
          </div>
        </div>

        {assessment.bottlenecks.recommendations.length > 0 ? (
          <div className="space-y-2.5">
            {assessment.bottlenecks.recommendations.map((rec) => (
              <div
                key={rec.id}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs ${
                  rec.severity === 'HIGH'
                    ? 'border-rose-200 bg-rose-50/70'
                    : rec.severity === 'MEDIUM'
                      ? 'border-amber-200 bg-amber-50/70'
                      : 'border-[#E2E8F0] bg-[#F8FAFC]'
                }`}
              >
                <AlertTriangle
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    rec.severity === 'HIGH' ? 'text-[#DC2626]' : rec.severity === 'MEDIUM' ? 'text-amber-700' : 'text-[#2563EB]'
                  }`}
                />
                <div>
                  <div className="font-bold text-[#020617]">{rec.title}</div>
                  <p className="mt-0.5 text-[#334155]">{rec.rationale}</p>
                  <p className="mt-1 text-[11px] font-medium text-[#64748B]">
                    <strong>Metric Evidence:</strong> {rec.metricEvidence}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-[#10B981]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>No critical growth bottlenecks detected in the selected reporting window.</span>
          </div>
        )}
      </div>
    </div>
  );
}

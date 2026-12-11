import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BrainCircuit,
  Calculator,
  CheckCircle2,
  Compass,
  Database,
  DollarSign,
  Gauge,
  History,
  Layers,
  Play,
  RotateCcw,
  Scale,
  Search,
  Target,
  TrendingUp,
  Workflow,
} from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';
import { AaarrrGrowthFunnelTool } from '../components/AaarrrGrowthFunnelTool';
import { CUSTOMER_TOOLS_SCHEMA, ToolUiSchema } from '../data/toolsSchema';
import type { ReportingPeriodFilterState } from '../lib/reportingPeriod';

function getToolIcon(toolId: string) {
  switch (toolId) {
    case 'revenue-calculator':
    case 'tool-01':
      return DollarSign;
    case 'sales-velocity-calculator':
    case 'tool-02':
      return Gauge;
    case 'cac-ltv-calculator':
    case 'tool-03':
      return Scale;
    case 'roi-calculator':
    case 'tool-04':
      return TrendingUp;
    case 'ai-readiness-assessment':
    case 'tool-05':
      return BrainCircuit;
    case 'automation-readiness-assessment':
    case 'tool-06':
      return Workflow;
    case 'lean-waste-assessment':
    case 'tool-07':
      return Layers;
    case 'sales-process-automation-assessment':
    case 'tool-08':
      return Target;
    case 'gtm-maturity-assessment':
    case 'tool-09':
      return Compass;
    default:
      return Calculator;
  }
}

export function ToolsDiagnosticsView({
  onExecuted,
  workspace,
  velocityHistory = [],
  dateFilter,
  setDateFilter,
  currency,
  setCurrency,
  onNavigate,
}: {
  onExecuted?: () => void;
  workspace?: any;
  velocityHistory?: any[];
  dateFilter?: ReportingPeriodFilterState;
  setDateFilter?: (v: ReportingPeriodFilterState) => void;
  currency?: string;
  setCurrency?: (v: string) => void;
  onNavigate?: (tab: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(() => {
    const path = typeof window !== 'undefined' ? window.location.pathname.toLowerCase() : '';
    const sp = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    if (path.includes('aaarrr-growth-funnel') || sp?.get('tool') === 'aaarrr-growth-funnel') {
      return 'aaarrr-growth-funnel';
    }
    return CUSTOMER_TOOLS_SCHEMA[0].id;
  });
  const [search, setSearch] = useState('');
  const [inputsByTool, setInputsByTool] = useState<Record<string, Record<string, string>>>({});
  const [manualOverridesByTool, setManualOverridesByTool] = useState<Record<string, Record<string, boolean>>>({});
  const [prefillByTool, setPrefillByTool] = useState<Record<string, any>>({});
  const [historyByTool, setHistoryByTool] = useState<Record<string, any[]>>({});
  const [resultByTool, setResultByTool] = useState<Record<string, { execution: any; recommendations: string[] }>>({});
  const [loadingPrefill, setLoadingPrefill] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredTools = CUSTOMER_TOOLS_SCHEMA.filter(
    (t) =>
      !search.trim() ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.purpose.toLowerCase().includes(search.toLowerCase()) ||
      t.category.toLowerCase().includes(search.toLowerCase()) ||
      t.code.toLowerCase().includes(search.toLowerCase())
  );

  const activeTool: ToolUiSchema =
    CUSTOMER_TOOLS_SCHEMA.find((t) => t.id === selectedId) || CUSTOMER_TOOLS_SCHEMA[0];
  const ActiveIcon = getToolIcon(activeTool.id);
  const currentInputs = inputsByTool[activeTool.id] || {};
  const currentOverrides = manualOverridesByTool[activeTool.id] || {};
  const activePrefill = prefillByTool[activeTool.id];
  const activeHistory = historyByTool[activeTool.id] || [];
  const activeResult = resultByTool[activeTool.id];
  const activeExecution = activeResult?.execution;
  const activeRecommendations = activeResult?.recommendations || [];

  async function loadToolPrefill(toolId: string) {
    setLoadingPrefill(true);
    try {
      const res = await customerFetch(`/api/customer?route=tool-prefill&toolId=${encodeURIComponent(toolId)}`);
      if (!res.ok) return;
      const json = await res.json();
      if (json.prefill) {
        setPrefillByTool((prev) => ({ ...prev, [toolId]: json.prefill }));
        // Populate only non-overridden fields so manual edits are never silently overwritten
        setInputsByTool((prev) => {
          const existing = prev[toolId] || {};
          const overrides = manualOverridesByTool[toolId] || {};
          const next = { ...existing };
          for (const item of json.prefill.inputs || []) {
            if (!overrides[item.key] && item.value !== null && item.value !== undefined) {
              next[item.key] = String(item.value);
            }
          }
          return { ...prev, [toolId]: next };
        });
      }
      if (Array.isArray(json.history)) {
        setHistoryByTool((prev) => ({ ...prev, [toolId]: json.history }));
      }
    } catch {
      // Tools remain fully usable offline / manual even if prefill fails
    } finally {
      setLoadingPrefill(false);
    }
  }

  useEffect(() => {
    if (activeTool.id !== 'aaarrr-growth-funnel') {
      loadToolPrefill(activeTool.id);
    }
  }, [activeTool.id]);

  function updateInput(key: string, value: string) {
    setInputsByTool((prev) => ({
      ...prev,
      [activeTool.id]: { ...(prev[activeTool.id] || {}), [key]: value },
    }));
    setManualOverridesByTool((prev) => ({
      ...prev,
      [activeTool.id]: { ...(prev[activeTool.id] || {}), [key]: true },
    }));
  }

  function resetToConnectedValues() {
    if (!activePrefill) return;
    const next: Record<string, string> = {};
    for (const item of activePrefill.inputs || []) {
      if (item.value !== null && item.value !== undefined) {
        next[item.key] = String(item.value);
      }
    }
    setInputsByTool((prev) => ({ ...prev, [activeTool.id]: next }));
    setManualOverridesByTool((prev) => ({ ...prev, [activeTool.id]: {} }));
  }

  function loadHistoryInputs(histItem: any) {
    const next: Record<string, string> = {};
    const overrides: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(histItem.inputData || {})) {
      if (v !== null && v !== undefined) {
        next[k] = String(v);
        overrides[k] = true;
      }
    }
    setInputsByTool((prev) => ({ ...prev, [activeTool.id]: next }));
    setManualOverridesByTool((prev) => ({ ...prev, [activeTool.id]: overrides }));
    setError(null);
  }

  async function handleRunTool() {
    setRunning(true);
    setError(null);
    try {
      const hasOverrides = Object.values(currentOverrides).some(Boolean);
      const hasConnected = (activePrefill?.inputs || []).some(
        (i: any) => i.source === 'CONNECTED_ENTITIES' || i.source === 'CONFIRMED_WORKSPACE'
      );
      const inputSource = hasOverrides ? 'manual' : hasConnected ? 'document_confirmed' : 'manual';
      const res = await customerFetch('/api/customer?route=calculate', {
        method: 'POST',
        body: JSON.stringify({
          engineKind: 'tool',
          toolOrModelId: activeTool.id,
          inputSource,
          inputSourceRefs: activePrefill?.connectedSources || [],
          inputData: currentInputs,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.errorMessage || json.error || 'Validation or calculation error.');
      } else {
        setResultByTool((prev) => ({
          ...prev,
          [activeTool.id]: {
            execution: json.execution,
            recommendations: Array.isArray(json.recommendations) ? json.recommendations : [],
          },
        }));
        await loadToolPrefill(activeTool.id);
        onExecuted?.();
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to execute tool.');
    } finally {
      setRunning(false);
    }
  }

  const hasAnyOverride = Object.values(currentOverrides).some(Boolean);
  const prefillMap = new Map<string, any>(
    (activePrefill?.inputs || []).map((item: any) => [item.key, item])
  );

  // Live client-side input review completeness
  const liveFilledCount = activeTool.inputs.filter((inp) => {
    const raw = currentInputs[inp.key];
    if (raw === undefined || raw === null || raw === '') return false;
    const n = Number(raw);
    return Number.isFinite(n) && n >= inp.min && (inp.max === undefined || n <= inp.max);
  }).length;
  const liveCompletenessPct = Math.round((liveFilledCount / activeTool.inputs.length) * 100);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Section – Business Tools List */}
      <div className="lg:col-span-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#0F172A]">Business Tools &amp; Diagnostics</h2>
            <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
              {filteredTools.length} / {CUSTOMER_TOOLS_SCHEMA.length}
            </span>
          </div>

          <div className="relative mb-3">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tools..."
              className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] pr-3 pl-8 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="max-h-[640px] space-y-2 overflow-y-auto pr-1">
            {filteredTools.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E2E8F0] p-4 text-center text-xs text-[#64748B]">
                No tools match &quot;{search}&quot;.
              </div>
            ) : (
              filteredTools.map((tool) => {
                const Icon = getToolIcon(tool.id);
                const selected = selectedId === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(tool.id);
                      setError(null);
                      if (typeof window !== 'undefined') {
                        const targetPath =
                          tool.id === 'aaarrr-growth-funnel' ? '/tools/aaarrr-growth-funnel' : '/tools';
                        if (window.location.pathname !== targetPath) {
                          window.history.pushState({}, '', targetPath);
                        }
                      }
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
                          {tool.code}
                        </span>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-[#64748B]">
                          {tool.category}
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-semibold leading-snug text-[#0F172A]">
                        {tool.name}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#64748B]">
                        {tool.purpose}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Right Section – Tool Workspace */}
      <div className="space-y-5 lg:col-span-8">
        {activeTool.id === 'aaarrr-growth-funnel' ? (
          <AaarrrGrowthFunnelTool
            workspace={workspace}
            velocityHistory={velocityHistory}
            dateFilter={dateFilter}
            setDateFilter={setDateFilter}
            currency={currency}
            setCurrency={setCurrency}
            onNavigate={onNavigate}
          />
        ) : (
        <>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs lg:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-5">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                <ActiveIcon className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold tracking-wide text-[#2563EB]">
                    {activeTool.code}
                  </span>
                  <span className="text-xs text-[#64748B]">•</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-[#0F172A]">
                    {activeTool.category}
                  </span>
                </div>
                <h1 className="mt-1 text-xl font-bold text-[#0F172A]">{activeTool.name}</h1>
                <p className="mt-1 text-sm leading-relaxed text-[#64748B]">{activeTool.purpose}</p>
              </div>
            </div>
            {hasAnyOverride && (
              <button
                type="button"
                onClick={resetToConnectedValues}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset to Connected
              </button>
            )}
          </div>

          {/* Data Completeness & Source Strip */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1 font-semibold text-[#0F172A]">
                <Database className="h-3.5 w-3.5 text-[#2563EB]" />
                Input Completeness: {liveCompletenessPct}% ({liveFilledCount}/{activeTool.inputs.length})
              </span>
              {activePrefill && (
                <span className="text-[#64748B]">
                  Period: {activePrefill.reportingPeriod} · Currency: {activePrefill.currency}
                </span>
              )}
            </div>
            <span className="text-[11px] text-[#64748B]">
              {loadingPrefill
                ? 'Checking connected data...'
                : activePrefill?.connectedSources?.length > 0
                  ? `Connected: ${activePrefill.connectedSources.join(', ')}`
                  : 'Manual / Workspace Input Mode'}
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {activeTool.inputs.map((inp) => {
              const meta = prefillMap.get(inp.key);
              const isOverridden = Boolean(currentOverrides[inp.key]);
              const badgeText = isOverridden
                ? 'Manual Override'
                : meta?.source === 'CONNECTED_ENTITIES'
                  ? 'Connected Data'
                  : meta?.source === 'CONFIRMED_WORKSPACE'
                    ? 'Confirmed Workspace'
                    : meta?.source === 'PREVIOUS_CALCULATION'
                      ? 'Previous Run'
                      : 'Unavailable';
              const badgeColor = isOverridden
                ? 'bg-blue-50 text-[#2563EB]'
                : meta?.source === 'CONNECTED_ENTITIES' || meta?.source === 'CONFIRMED_WORKSPACE'
                  ? 'bg-emerald-50 text-[#10B981]'
                  : 'bg-slate-100 text-[#64748B]';

              return (
                <label key={inp.key} className="block space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="block text-xs font-semibold text-[#0F172A]">
                      {inp.label} <span className="font-normal text-[#64748B]">({inp.unit})</span>
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeColor}`}>
                      {badgeText}
                    </span>
                  </div>
                  <input
                    type="number"
                    min={inp.min}
                    max={inp.max}
                    step={inp.step || 1}
                    placeholder={inp.placeholder}
                    value={currentInputs[inp.key] ?? ''}
                    onChange={(e) => updateInput(inp.key, e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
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
            <span className="text-xs text-[#64748B]">
              Powered by ProfitMachines Common Calculation Engine · Missing values are never assumed zero
            </span>
            <button
              type="button"
              onClick={handleRunTool}
              disabled={running}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
            >
              <Play className="h-4 w-4" /> {running ? 'Calculating...' : 'Execute via Common Engine'}
            </button>
          </div>
        </div>

        {activeExecution?.calculationResult && (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs lg:p-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-4">
              <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#10B981]">
                <CheckCircle2 className="h-4 w-4" />
                <span>Validated Result Saved (Execution {activeExecution.executionId.slice(0, 8)})</span>
              </div>
              <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#2563EB]">
                {activeExecution.dataClassification} · Completeness {liveCompletenessPct}%
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-blue-200 bg-[#EFF6FF] p-4">
                <div className="text-xs font-semibold text-[#2563EB]">
                  {activeExecution.calculationResult.primaryLabel}
                </div>
                <div className="mt-1.5 text-2xl font-bold text-[#0F172A]">
                  {activeExecution.calculationResult.primaryValue}
                </div>
              </div>
              {activeExecution.calculationResult.supportingKpis.map((k: any) => (
                <div key={k.key} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <div className="text-xs font-medium text-[#64748B]">{k.label}</div>
                  <div className="mt-1.5 text-xl font-bold text-[#0F172A]">{k.value}</div>
                </div>
              ))}
            </div>

            <div className="mt-5 space-y-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
              <p className="text-sm font-medium text-[#0F172A]">
                {activeExecution.calculationResult.interpretation}
              </p>
              <p>
                <strong className="text-[#0F172A]">Methodology:</strong>{' '}
                {activeExecution.calculationResult.methodology}
              </p>
              {activeExecution.calculationResult.assumptionsAndLimitations?.length > 0 && (
                <p>
                  <strong className="text-[#0F172A]">Assumptions:</strong>{' '}
                  {activeExecution.calculationResult.assumptionsAndLimitations.join(' ')}
                </p>
              )}
              {activeRecommendations.length > 0 && (
                <div className="pt-2 border-t border-[#E2E8F0]">
                  <strong className="text-[#0F172A]">Grounded Recommendations:</strong>
                  <ul className="mt-1 list-disc pl-5 space-y-1 text-[#0F172A]">
                    {activeRecommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {activeHistory.length > 0 && (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                <History className="h-4 w-4 text-[#2563EB]" />
                <span>Calculation History ({activeTool.code})</span>
              </div>
              <span className="text-[11px] text-[#64748B]">
                {activeHistory[0]?.persistenceStatus === 'SUPABASE_PERSISTED'
                  ? 'Persisted in Supabase'
                  : 'Session Memory (Pending Migration)'}
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
              <table className="min-w-full divide-y divide-[#E2E8F0] text-xs">
                <thead className="bg-[#F8FAFC]">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Timestamp</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Result</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Source</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {activeHistory.map((h) => (
                    <tr key={h.executionId}>
                      <td className="px-3 py-2 text-[#64748B]">
                        {new Date(h.timestamp).toLocaleString()}
                      </td>
                      <td className="px-3 py-2 font-semibold text-[#0F172A]">
                        {h.calculationResult?.primaryValue || '—'}
                      </td>
                      <td className="px-3 py-2 text-[#64748B]">{h.inputSource}</td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() => loadHistoryInputs(h)}
                          className="font-semibold text-[#2563EB] hover:underline"
                        >
                          Load Inputs
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        </>
        )}
      </div>
    </div>
  );
}

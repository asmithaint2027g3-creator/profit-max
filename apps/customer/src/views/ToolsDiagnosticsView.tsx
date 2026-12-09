import React, { useState } from 'react';
import { AlertCircle, Calculator, CheckCircle2, Play } from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';
import { CUSTOMER_TOOLS_SCHEMA, ToolUiSchema } from '../data/toolsSchema';

export function ToolsDiagnosticsView({ onExecuted }: { onExecuted?: () => void }) {
  const [selectedId, setSelectedId] = useState<string>(CUSTOMER_TOOLS_SCHEMA[0].id);
  const [search, setSearch] = useState('');
  const [inputsByTool, setInputsByTool] = useState<Record<string, Record<string, string>>>({});
  const [resultByTool, setResultByTool] = useState<Record<string, any>>({});
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredTools = CUSTOMER_TOOLS_SCHEMA.filter((t) =>
    !search.trim() ||
    t.name.toLowerCase().includes(search.toLowerCase()) ||
    t.purpose.toLowerCase().includes(search.toLowerCase())
  );

  const activeTool: ToolUiSchema =
    CUSTOMER_TOOLS_SCHEMA.find((t) => t.id === selectedId) || CUSTOMER_TOOLS_SCHEMA[0];
  const currentInputs = inputsByTool[activeTool.id] || {};
  const activeExecution = resultByTool[activeTool.id];

  function updateInput(key: string, value: string) {
    setInputsByTool((prev) => ({
      ...prev,
      [activeTool.id]: { ...(prev[activeTool.id] || {}), [key]: value },
    }));
  }

  async function handleRunTool() {
    setRunning(true);
    setError(null);
    try {
      const res = await customerFetch('/api/customer?route=calculate', {
        method: 'POST',
        body: JSON.stringify({
          engineKind: 'tool',
          toolOrModelId: activeTool.id,
          inputSource: 'manual',
          inputData: currentInputs,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.errorMessage || json.error || 'Validation or calculation error.');
      } else {
        setResultByTool((prev) => ({ ...prev, [activeTool.id]: json.execution }));
        onExecuted?.();
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to execute tool.');
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Tool List */}
      <div className="space-y-2 lg:col-span-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
          <h2 className="mb-2 text-sm font-bold text-[#172554]">9 Business Tools & Diagnostics</h2>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tools..."
            className="mb-3 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#172033]"
          />
          <div className="space-y-1.5">
            {filteredTools.map((tool) => (
              <button
                key={tool.id}
                onClick={() => {
                  setSelectedId(tool.id);
                  setError(null);
                }}
                className={`w-full rounded-lg border px-3 py-2.5 text-left transition ${
                  selectedId === tool.id
                    ? 'border-[#2563EB] bg-[#EFF6FF]'
                    : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#2563EB]">{tool.code}</span>
                  <span className="text-[11px] text-[#64748B]">{tool.category}</span>
                </div>
                <div className="mt-0.5 text-sm font-medium text-[#0F172A]">{tool.name}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Active Tool Form + Output */}
      <div className="space-y-5 lg:col-span-8">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-xs font-semibold text-[#2563EB]">{activeTool.code}</span>
              <h1 className="text-xl font-semibold text-[#0F172A]">{activeTool.name}</h1>
              <p className="mt-1 text-sm text-[#64748B]">{activeTool.purpose}</p>
            </div>
            <Calculator className="h-6 w-6 text-[#2563EB]" />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {activeTool.inputs.map((inp) => (
              <label key={inp.key} className="block space-y-1">
                <span className="text-xs font-medium text-[#0F172A]">
                  {inp.label} <span className="text-[#64748B]">({inp.unit})</span>
                </span>
                <input
                  type="number"
                  min={inp.min}
                  max={inp.max}
                  step={inp.step || 1}
                  placeholder={inp.placeholder}
                  value={currentInputs[inp.key] ?? ''}
                  onChange={(e) => updateInput(inp.key, e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                />
              </label>
            ))}
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" /> {error}
            </div>
          )}

          <div className="mt-5 flex justify-end">
            <button
              onClick={handleRunTool}
              disabled={running}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              <Play className="h-4 w-4" /> {running ? 'Calculating...' : 'Execute via Common Engine'}
            </button>
          </div>
        </div>

        {activeExecution?.calculationResult && (
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#059669]">
                <CheckCircle2 className="h-4 w-4" /> Validated Result Saved (Execution {activeExecution.executionId.slice(0, 8)})
              </div>
              <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-medium text-[#2563EB]">
                {activeExecution.dataClassification}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-[#E2E8F0] bg-[#EFF6FF] p-4">
                <div className="text-xs font-medium text-[#2563EB]">
                  {activeExecution.calculationResult.primaryLabel}
                </div>
                <div className="mt-1 text-2xl font-bold text-[#0F172A]">
                  {activeExecution.calculationResult.primaryValue}
                </div>
              </div>
              {activeExecution.calculationResult.supportingKpis.map((k: any) => (
                <div key={k.key} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <div className="text-xs font-medium text-[#64748B]">{k.label}</div>
                  <div className="mt-1 text-xl font-bold text-[#0F172A]">{k.value}</div>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2 text-xs text-[#64748B]">
              <p className="text-sm text-[#0F172A]">{activeExecution.calculationResult.interpretation}</p>
              <p>
                <strong>Methodology:</strong> {activeExecution.calculationResult.methodology}
              </p>
              {activeExecution.calculationResult.assumptionsAndLimitations?.length > 0 && (
                <p>
                  <strong>Assumptions:</strong>{' '}
                  {activeExecution.calculationResult.assumptionsAndLimitations.join(' ')}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

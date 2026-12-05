import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Calculator,
  CheckCircle2,
  ExternalLink,
  History,
  LogOut,
  Save,
  Search,
  User,
} from 'lucide-react';
import {
  logoutTools,
  ToolsEntitlements,
  ToolsSessionUser,
  toolsFetch,
} from '../auth/pkceClient';
import { VERIFIED_TOOLS, VerifiedToolDef } from '../data/toolsCatalog';

interface Props {
  user: ToolsSessionUser;
  role: string;
  entitlements: ToolsEntitlements;
  appUrls: Record<string, string>;
}

export function ToolsDashboard({ user, role, entitlements, appUrls }: Props) {
  const [selectedToolId, setSelectedToolId] = useState<string>(() => {
    const sp = new URLSearchParams(window.location.search).get('tool');
    const stored = sessionStorage.getItem('pm_tools_target_tool');
    const candidate = sp || stored;
    if (stored) sessionStorage.removeItem('pm_tools_target_tool');
    if (candidate && VERIFIED_TOOLS.some((t) => t.id === candidate)) return candidate;
    return VERIFIED_TOOLS[0].id;
  });
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [inputsByTool, setInputsByTool] = useState<Record<string, Record<string, number>>>(() => {
    const init: Record<string, Record<string, number>> = {};
    for (const t of VERIFIED_TOOLS) {
      init[t.id] = Object.fromEntries(t.inputs.map((inp) => [inp.key, inp.defaultValue]));
    }
    return init;
  });

  const [savedRuns, setSavedRuns] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const activeTool: VerifiedToolDef = useMemo(
    () => VERIFIED_TOOLS.find((t) => t.id === selectedToolId) || VERIFIED_TOOLS[0],
    [selectedToolId]
  );

  const activeValues = inputsByTool[activeTool.id] || {};
  const computed = useMemo(() => activeTool.compute(activeValues), [activeTool, activeValues]);

  const filteredTools = VERIFIED_TOOLS.filter((t) => {
    if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q)
      );
    }
    return true;
  });

  async function loadHistory() {
    try {
      const res = await toolsFetch('/api/calculator');
      if (res.ok) {
        const json = await res.json();
        setSavedRuns(Array.isArray(json.runs) ? json.runs : []);
      }
    } catch {
      // Non-blocking history load
    }
  }

  useEffect(() => {
    document.title = 'ProfitMachines Tools | Interactive Calculators & Diagnostics';
    loadHistory();
  }, []);

  async function handleSaveCalculation() {
    setSaving(true);
    setSaveNotice(null);
    setSaveError(null);
    try {
      const res = await toolsFetch('/api/calculator', {
        method: 'POST',
        body: JSON.stringify({
          calculator_name: `${activeTool.code}:${activeTool.name}`,
          input_parameters: activeValues,
          calculated_results: computed,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Unable to save calculation.');
      }
      setSaveNotice(`Saved "${activeTool.name}" run to your account history.`);
      loadHistory();
    } catch (err: any) {
      setSaveError(err?.message || 'Unable to save calculation.');
    } finally {
      setSaving(false);
    }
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
            <div className="text-sm font-bold text-[#020617]">ProfitMachines Tools</div>
            <div className="text-[11px] text-slate-500">9 Verified Calculators &amp; Diagnostics</div>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          {entitlements.analyticsAccess && (
            <a
              href={appUrls.analytics || 'https://profit-max-analytics.vercel.app'}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[#2563EB] font-semibold hover:bg-blue-100"
            >
              Analytics App <ExternalLink className="w-3 h-3" />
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
            onClick={logoutTools}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-semibold text-slate-700"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sidebar: Tool Discovery & Search */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tools..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['All', 'Business Calculators', 'AI Sales & GTM Diagnostics'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                    categoryFilter === cat
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-1.5 max-h-[480px] overflow-y-auto pr-1">
              {filteredTools.map((tool) => {
                const active = tool.id === activeTool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => {
                      setSelectedToolId(tool.id);
                      setSaveNotice(null);
                      setSaveError(null);
                    }}
                    className={`w-full text-left p-3 rounded-lg border transition-colors ${
                      active
                        ? 'bg-blue-50 border-[#2563EB] text-[#020617]'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold text-[#2563EB]">{tool.code}</span>
                      <span className="text-[10px] text-slate-400">{tool.category}</span>
                    </div>
                    <div className="text-xs font-bold mt-0.5">{tool.name}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Account Access Info */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 text-xs space-y-1.5">
            <div className="font-bold text-[#020617] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Active Tools Entitlement
            </div>
            <p className="text-slate-600">
              Account: <strong>{user.userId}</strong> · Status: <strong>{user.accountStatus}</strong>
            </p>
          </div>
        </aside>

        {/* Main Workspace: Active Calculator + Recent Saved Runs */}
        <section className="lg:col-span-8 space-y-5">
          <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#2563EB]">
                  <Calculator className="w-3.5 h-3.5" />
                  {activeTool.code} · {activeTool.category}
                </div>
                <h1 className="text-xl font-extrabold text-[#020617] mt-1">{activeTool.name}</h1>
                <p className="text-xs text-slate-600 mt-1">{activeTool.summary}</p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveCalculation}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : 'Save Calculation'}
              </button>
            </div>

            {saveNotice && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                {saveNotice}
              </div>
            )}
            {saveError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {saveError}
              </div>
            )}

            {/* Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {activeTool.inputs.map((inp) => (
                <div key={inp.key}>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {inp.label}
                  </label>
                  <input
                    type="number"
                    min={inp.min}
                    max={inp.max}
                    step={inp.step || 1}
                    value={activeValues[inp.key] ?? inp.defaultValue}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setInputsByTool((prev) => ({
                        ...prev,
                        [activeTool.id]: {
                          ...prev[activeTool.id],
                          [inp.key]: Number.isFinite(val) ? val : 0,
                        },
                      }));
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              ))}
            </div>

            {/* Live Results */}
            <div className="rounded-xl bg-slate-900 text-white p-5 space-y-4">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-blue-400 font-semibold">
                  {computed.primaryLabel}
                </div>
                <div className="text-3xl font-extrabold text-emerald-400 mt-1">
                  {computed.primaryValue}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-800">
                {computed.outputs.map((out) => (
                  <div key={out.label} className="rounded-lg bg-slate-800/70 p-3">
                    <div className="text-[11px] text-slate-400">{out.label}</div>
                    <div className="text-sm font-bold mt-0.5">{out.value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Activity / Saved Runs */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#020617]">
              <History className="w-4 h-4 text-[#2563EB]" />
              Recent Saved Calculations ({savedRuns.length})
            </div>
            {savedRuns.length === 0 ? (
              <p className="text-xs text-slate-500">
                No saved calculations yet. Click &ldquo;Save Calculation&rdquo; above to record your analysis.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {savedRuns.slice(0, 8).map((run: any, idx: number) => (
                  <div key={run.id || idx} className="py-2 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-[#2563EB]" />
                        {run.calculator_name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {run.calculated_results?.primaryLabel}:{' '}
                        <strong>{run.calculated_results?.primaryValue || 'Recorded'}</strong>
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

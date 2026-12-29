import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BarChart3,
  Building2,
  CheckCircle2,
  Compass,
  DollarSign,
  ExternalLink,
  Globe,
  Layers,
  Loader2,
  Play,
  ShieldCheck,
  Swords,
  Target,
  TrendingUp,
} from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';
import { SectionCard, StatusBadge } from './ui/EnterpriseUI';

export interface ProfitPoolWorkflowPanelProps {
  isDemoMode?: boolean;
  fetchFn?: typeof customerFetch;
}

type ReportTab =
  | 'profile'
  | 'research'
  | 'opportunities'
  | 'sizing'
  | 'competitive'
  | 'demand'
  | 'icp'
  | 'prioritisation'
  | 'evidence';

const AGENT_META = [
  { id: 'A1', name: 'Company Profile Extraction', desc: 'Website evidence & offering extraction' },
  { id: 'A2', name: 'Market Opportunity Analysis', desc: 'Market framing & deterministic opportunity scoring' },
  { id: 'A3', name: 'Market Research & Intelligence', desc: 'Authorised public research & source validation' },
  { id: 'A4', name: 'TAM/SAM/SOM Estimation', desc: 'Deterministic market sizing from verified inputs' },
  { id: 'A5', name: 'Competitive Intelligence', desc: 'Competitor offerings, positioning & gaps' },
  { id: 'A6', name: 'Demand Signal Analysis', desc: 'Tenant CRM/ads & public demand signals' },
  { id: 'A7', name: 'ICP Definition', desc: '4-layer Ideal Customer Profile & criteria' },
  { id: 'A8', name: 'Profit Pool Prioritisation', desc: 'Cross-pool consolidation, ranking & GTM plan' },
];

const ACTIVE_EXECUTION_STORAGE_KEY = 'pm_ppd_active_execution_id';

function stepTone(status?: string) {
  if (status === 'COMPLETED') return 'emerald';
  if (status === 'FAILED') return 'rose';
  if (status === 'RUNNING') return 'blue';
  if (status === 'UNAVAILABLE' || status === 'SKIPPED_NO_VERIFIED_INPUTS') return 'amber';
  return 'neutral';
}

function formatDuration(ms?: number) {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) return '—';
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

function formatCurrency(val?: number | null, currency = 'USD') {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 'UNAVAILABLE';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(val);
}

export function ProfitPoolWorkflowPanel({
  isDemoMode = false,
  fetchFn = customerFetch,
}: ProfitPoolWorkflowPanelProps) {
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [geography, setGeography] = useState('');
  const [objectives, setObjectives] = useState('');
  const [knownCompetitors, setKnownCompetitors] = useState('');
  const [showSizingInputs, setShowSizingInputs] = useState(false);
  const [targetPopulation, setTargetPopulation] = useState('');
  const [annualArpu, setAnnualArpu] = useState('');
  const [serviceableShare, setServiceableShare] = useState('');
  const [captureRate, setCaptureRate] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ReportTab>('prioritisation');
  const [workflowResult, setWorkflowResult] = useState<any>(null);
  const [savedRuns, setSavedRuns] = useState<Array<{ id: string; updatedAt: string; workflow: any }>>([]);

  async function loadSavedRuns() {
    try {
      const res = await fetchFn('/api/customer?route=profit-pool-workflow-list');
      if (res.ok) {
        const json = await res.json().catch(() => null);
        if (json?.ok && Array.isArray(json.runs)) {
          setSavedRuns(json.runs);
        }
      }
    } catch {
      // Non-blocking
    }
  }

  async function loadExecutionStatus(executionId: string) {
    try {
      const res = await fetchFn(
        `/api/customer?route=profit-pool-workflow-status&executionId=${encodeURIComponent(executionId)}`
      );
      if (res.ok) {
        const json = await res.json().catch(() => null);
        if (json?.ok && json.workflow) {
          setWorkflowResult(json.workflow);
          return json.workflow;
        }
      }
    } catch {
      // Non-blocking
    }
    return null;
  }

  useEffect(() => {
    void loadSavedRuns();
    try {
      const savedExecId = sessionStorage.getItem(ACTIVE_EXECUTION_STORAGE_KEY);
      if (savedExecId) {
        void loadExecutionStatus(savedExecId);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  useEffect(() => {
    const status = workflowResult?.status || workflowResult?.workflowStatus;
    const execId = workflowResult?.executionId;
    if (status !== 'RUNNING' || !execId) return;

    const timer = setInterval(() => {
      void loadExecutionStatus(execId);
    }, 4000);
    return () => clearInterval(timer);
  }, [workflowResult?.status, workflowResult?.workflowStatus, workflowResult?.executionId]);

  async function handleRunWorkflow(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const trimmed = websiteUrl.trim();
    if (!trimmed) {
      setError('Please enter a valid Company Website URL (e.g., https://stripe.com).');
      return;
    }

    const sizingInputs: Record<string, any> = {};
    if (targetPopulation.trim() && Number(targetPopulation) > 0) sizingInputs.targetPopulation = Number(targetPopulation);
    if (annualArpu.trim() && Number(annualArpu) > 0) sizingInputs.annualArpu = Number(annualArpu);
    if (serviceableShare.trim() && Number(serviceableShare) > 0) sizingInputs.serviceableShare = Number(serviceableShare);
    if (captureRate.trim() && Number(captureRate) > 0) sizingInputs.captureRate = Number(captureRate);

    const competitorsList = knownCompetitors
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setLoading(true);
    setError(null);
    try {
      const res = await fetchFn('/api/customer?route=profit-pool-workflow-run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'dag',
          websiteUrl: trimmed,
          geography: geography.trim() || undefined,
          objectives: objectives.trim() || undefined,
          knownCompetitors: competitorsList.length > 0 ? competitorsList : undefined,
          sizingInputs: Object.keys(sizingInputs).length > 0 ? sizingInputs : undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (json?.outputs || json?.steps) {
        setWorkflowResult(json);
        if (json.executionId) {
          try {
            sessionStorage.setItem(ACTIVE_EXECUTION_STORAGE_KEY, String(json.executionId));
          } catch {
            // Ignore
          }
        }
      }
      if (!res.ok || !json?.ok) {
        setError(json?.error || `Workflow execution failed (HTTP ${res.status}).`);
        return;
      }
      setActiveTab('prioritisation');
      void loadSavedRuns();
    } catch (err: any) {
      setError(err?.message || 'Network error while running Profit Pool Discovery workflow.');
    } finally {
      setLoading(false);
    }
  }

  const outputs = workflowResult?.outputs || null;
  const steps = workflowResult?.steps || null;
  const evidenceSummary = workflowResult?.evidenceSummary || null;
  const companyProfile = outputs?.companyProfile || null;
  const marketResearch = outputs?.marketResearchReport || null;
  const marketReport = outputs?.marketOpportunityReport || null;
  const sizingReport = outputs?.marketSizingReport || null;
  const competitiveReport = outputs?.competitiveIntelligenceReport || null;
  const demandReport = outputs?.demandIntelligenceReport || null;
  const icp = outputs?.idealCustomerProfile || null;
  const finalReport = outputs?.finalProfitPoolReport || null;

  const reportTabs: Array<{ id: ReportTab; label: string; icon: React.ReactNode }> = [
    { id: 'prioritisation', label: 'H. Profit Pools', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'profile', label: 'A. Company Profile', icon: <Building2 className="w-3.5 h-3.5" /> },
    { id: 'research', label: 'B. Market Research', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'opportunities', label: 'C. Opportunities', icon: <TrendingUp className="w-3.5 h-3.5" /> },
    { id: 'sizing', label: 'D. TAM/SAM/SOM', icon: <DollarSign className="w-3.5 h-3.5" /> },
    { id: 'competitive', label: 'E. Competitive', icon: <Swords className="w-3.5 h-3.5" /> },
    { id: 'demand', label: 'F. Demand Signals', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'icp', label: 'G. Ideal Customer', icon: <Target className="w-3.5 h-3.5" /> },
    { id: 'evidence', label: 'I. Evidence & Gaps', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
  ];

  return (
    <SectionCard
      title="Profit Pool Discovery — Eight-Agent Intelligence Workflow"
      subtitle="Company Profile → Parallel Research, Competition & Demand → Market Sizing & Opportunities → ICP → Profit Pool Prioritisation"
      actions={
        <StatusBadge tone={isDemoMode ? 'blue' : 'emerald'}>
          {isDemoMode ? 'DEMO WORKSPACE · 8-AGENT DAG' : 'LIVE 8-AGENT DAG'}
        </StatusBadge>
      }
    >
      {/* 1. Company Information & 2. Discovery Configuration */}
      <form onSubmit={handleRunWorkflow} className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <div className="relative">
            <Globe className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="url"
              aria-label="Company Website URL"
              placeholder="https://company.com (required)"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              disabled={loading}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <input
            type="text"
            aria-label="Target Geography"
            placeholder="Geography (e.g., North America, EU)"
            value={geography}
            onChange={(e) => setGeography(e.target.value)}
            disabled={loading}
            className="w-full px-3 py-2 text-xs rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          <input
            type="text"
            aria-label="Business Objectives"
            placeholder="Objectives (e.g., Mid-market SaaS expansion)"
            value={objectives}
            onChange={(e) => setObjectives(e.target.value)}
            disabled={loading}
            className="w-full px-3 py-2 text-xs rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <input
            type="text"
            aria-label="Known Competitors"
            placeholder="Optional known competitors (comma-separated names or URLs)"
            value={knownCompetitors}
            onChange={(e) => setKnownCompetitors(e.target.value)}
            disabled={loading}
            className="flex-1 px-3 py-2 text-xs rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          <button
            type="button"
            onClick={() => setShowSizingInputs((v) => !v)}
            className="px-3 py-2 rounded-lg text-xs font-medium border border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
          >
            {showSizingInputs ? 'Hide Sizing Inputs' : 'Optional TAM/SAM/SOM Inputs'}
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0F172A] text-white hover:bg-[#1E293B] disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Running 8-Agent Discovery...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                Start Profit Pool Discovery
              </>
            )}
          </button>
        </div>

        {showSizingInputs && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
            <input
              type="number"
              placeholder="Target Accounts (e.g. 10000)"
              value={targetPopulation}
              onChange={(e) => setTargetPopulation(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
            />
            <input
              type="number"
              placeholder="Annual ARPU USD (e.g. 12000)"
              value={annualArpu}
              onChange={(e) => setAnnualArpu(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
            />
            <input
              type="number"
              step="0.01"
              placeholder="SAM Share 0-1 (e.g. 0.25)"
              value={serviceableShare}
              onChange={(e) => setServiceableShare(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
            />
            <input
              type="number"
              step="0.01"
              placeholder="SOM Capture 0-1 (e.g. 0.05)"
              value={captureRate}
              onChange={(e) => setCaptureRate(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
            />
          </div>
        )}
      </form>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* 4. Workflow Progress & 5. Agent Execution Summary (All 8 Agents) */}
      {steps && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#0F172A]">8-Agent Workflow Progress</span>
            {workflowResult?.executionId && (
              <span className="text-[11px] text-[#64748B] font-mono">Execution: {workflowResult.executionId}</span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {AGENT_META.map((meta) => {
              const st = steps[meta.id] || { status: 'PENDING' };
              return (
                <div key={meta.id} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#0F172A]">
                      {meta.id} · {meta.name}
                    </span>
                    <StatusBadge tone={stepTone(st.status)}>{st.status}</StatusBadge>
                  </div>
                  <div className="mt-1 text-[11px] text-[#475569]">{meta.desc}</div>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#64748B]">
                    <span>Duration: {formatDuration(st.durationMs)}</span>
                    {st.completedAt && <span>Done {new Date(st.completedAt).toLocaleTimeString()}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 12. Final Discovery Report (9 Sections) */}
      {outputs && (
        <div className="mt-5">
          <div className="flex flex-wrap gap-1.5 border-b border-[#E2E8F0] pb-2">
            {reportTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-[#F8FAFC] text-[#475569] hover:bg-[#E2E8F0]'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          {/* H. Profit Pool Prioritisation */}
          {activeTab === 'prioritisation' && (
            <div className="mt-4 space-y-3 text-xs">
              {finalReport ? (
                <>
                  <div className="rounded-lg border border-[#E2E8F0] overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-[#F8FAFC] text-[#475569]">
                        <tr>
                          <th className="p-2.5 font-semibold">Rank</th>
                          <th className="p-2.5 font-semibold">Profit Pool</th>
                          <th className="p-2.5 font-semibold">Score</th>
                          <th className="p-2.5 font-semibold">Tier</th>
                          <th className="p-2.5 font-semibold">Evidence Backed</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0] bg-white">
                        {(finalReport.ranked_profit_pools || []).map((pool: any) => (
                          <tr key={pool.opportunity_name}>
                            <td className="p-2.5 font-bold text-[#0F172A]">#{pool.rank}</td>
                            <td className="p-2.5 font-medium text-[#0F172A]">{pool.opportunity_name}</td>
                            <td className="p-2.5 font-semibold text-[#2563EB]">{pool.composite_score}</td>
                            <td className="p-2.5"><StatusBadge tone="blue">{pool.tier}</StatusBadge></td>
                            <td className="p-2.5">
                              <StatusBadge tone={pool.evidence_backed ? 'emerald' : 'amber'}>
                                {pool.evidence_backed ? 'VERIFIED' : 'PRELIMINARY'}
                              </StatusBadge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {(finalReport.recommendations || []).length > 0 && (
                    <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                      <div className="font-semibold text-[#0F172A] mb-1.5">Strategic Recommendations</div>
                      <ul className="space-y-1 text-[#334155]">
                        {finalReport.recommendations.map((rec: any, idx: number) => (
                          <li key={idx}>
                            <span className="font-semibold">#{rec.rank || idx + 1}:</span> {rec.action}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-[#64748B]">Profit pool prioritisation results are not available yet.</div>
              )}
            </div>
          )}

          {/* A. Company Profile */}
          {activeTab === 'profile' && (
            <div className="mt-4 space-y-3 text-xs">
              {companyProfile ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-lg border border-[#E2E8F0] p-3 bg-white">
                    <div className="font-semibold text-[#0F172A]">{companyProfile.company_name || 'Company Profile'}</div>
                    <p className="mt-1 text-[#475569]">{companyProfile.business_description || 'No description extracted.'}</p>
                    <div className="mt-2 text-[#64748B]">Business Model: {companyProfile.business_model || 'Unavailable'}</div>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] p-3 bg-white">
                    <div className="font-semibold text-[#0F172A] mb-1">Products, Services & Target Markets</div>
                    <div className="text-[#475569]">
                      Offerings: {(companyProfile.products_services || []).join(', ') || 'None'}
                    </div>
                    <div className="mt-1 text-[#475569]">
                      Target Customers: {(companyProfile.target_customers || []).join(', ') || 'None'}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-[#64748B]">Company profile unavailable.</div>
              )}
            </div>
          )}

          {/* B. Market Research */}
          {activeTab === 'research' && (
            <div className="mt-4 space-y-2.5 text-xs">
              {marketResearch ? (
                <div className="rounded-lg border border-[#E2E8F0] p-3 bg-white space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#0F172A]">External Research Status</span>
                    <StatusBadge tone={stepTone(marketResearch.status)}>{marketResearch.status}</StatusBadge>
                  </div>
                  {(marketResearch.validated_findings || []).length > 0 ? (
                    <ul className="space-y-1.5">
                      {marketResearch.validated_findings.map((f: any, idx: number) => (
                        <li key={idx} className="p-2 rounded bg-[#F8FAFC] border border-[#E2E8F0]">
                          <div className="text-[#0F172A]">{f.claim}</div>
                          <a href={f.source_url} target="_blank" rel="noreferrer" className="text-[11px] text-[#2563EB] inline-flex items-center gap-1 mt-0.5">
                            {f.source_url} <ExternalLink className="w-3 h-3" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="text-[#64748B]">
                      {(marketResearch.data_gaps || []).join(' ') || 'No external research sources retrieved.'}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-[#64748B]">Market research report unavailable.</div>
              )}
            </div>
          )}

          {/* C. Market Opportunity */}
          {activeTab === 'opportunities' && (
            <div className="mt-4 space-y-2.5 text-xs">
              {marketReport ? (
                (marketReport.identified_opportunities || marketReport.opportunities || []).map((opp: any, idx: number) => (
                  <div key={opp.opportunity_id || idx} className="rounded-lg border border-[#E2E8F0] p-3 bg-white">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#0F172A]">
                        {opp.title || opp.opportunity_name || `Opportunity ${idx + 1}`}
                      </span>
                      <StatusBadge tone="blue">
                        Score: {opp.composite_score ?? opp.weighted_score ?? opp.score ?? '—'}
                      </StatusBadge>
                    </div>
                    <p className="mt-1 text-[#475569]">
                      {opp.description || opp.problem_statement || opp.rationale || 'No rationale provided.'}
                    </p>
                  </div>
                ))
              ) : (
                <div className="text-[#64748B]">Market opportunity report unavailable.</div>
              )}
            </div>
          )}

          {/* D. TAM/SAM/SOM */}
          {activeTab === 'sizing' && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {[
                { label: 'TAM (Total Addressable)', item: sizingReport?.tam },
                { label: 'SAM (Serviceable Addressable)', item: sizingReport?.sam },
                { label: 'SOM (Serviceable Obtainable)', item: sizingReport?.som },
              ].map((m) => (
                <div key={m.label} className="rounded-lg border border-[#E2E8F0] p-3 bg-white">
                  <div className="text-[#64748B] font-medium">{m.label}</div>
                  <div className="mt-1 text-base font-bold text-[#0F172A]">
                    {m.item ? formatCurrency(m.item.value, m.item.currency || 'USD') : 'UNAVAILABLE'}
                  </div>
                  <div className="mt-1 text-[11px] text-[#475569]">{m.item?.formula || 'Verified sizing inputs not provided.'}</div>
                </div>
              ))}
            </div>
          )}

          {/* E. Competitive Intelligence */}
          {activeTab === 'competitive' && (
            <div className="mt-4 space-y-2.5 text-xs">
              {competitiveReport ? (
                <div className="rounded-lg border border-[#E2E8F0] p-3 bg-white space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#0F172A]">Competitive Landscape</span>
                    <StatusBadge tone={stepTone(competitiveReport.evidence_status === 'UNAVAILABLE' ? 'UNAVAILABLE' : 'COMPLETED')}>
                      {competitiveReport.evidence_status}
                    </StatusBadge>
                  </div>
                  {(competitiveReport.direct_competitors || []).map((c: any, idx: number) => (
                    <div key={idx} className="p-2 rounded bg-[#F8FAFC] border border-[#E2E8F0]">
                      <div className="font-semibold text-[#0F172A]">{c.name}</div>
                      <div className="text-[#475569]">Verified Pricing: {c.verified_pricing || 'Unavailable'}</div>
                    </div>
                  ))}
                  {(competitiveReport.competitive_gaps || []).length > 0 && (
                    <div className="text-[#334155]">Gaps: {competitiveReport.competitive_gaps.join(' · ')}</div>
                  )}
                </div>
              ) : (
                <div className="text-[#64748B]">Competitive intelligence unavailable.</div>
              )}
            </div>
          )}

          {/* F. Demand Intelligence */}
          {activeTab === 'demand' && (
            <div className="mt-4 rounded-lg border border-[#E2E8F0] p-3 bg-white text-xs space-y-2">
              {demandReport ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#0F172A]">Demand Signal Status</span>
                    <StatusBadge tone={stepTone(demandReport.status)}>{demandReport.status}</StatusBadge>
                  </div>
                  {(demandReport.demand_patterns || []).length > 0 && (
                    <ul className="list-disc pl-4 text-[#334155]">
                      {demandReport.demand_patterns.map((p: string, idx: number) => (
                        <li key={idx}>{p}</li>
                      ))}
                    </ul>
                  )}
                  {(demandReport.limitations || []).length > 0 && (
                    <div className="text-[#64748B]">Limitations: {demandReport.limitations.join(' ')}</div>
                  )}
                </>
              ) : (
                <div className="text-[#64748B]">Demand signal report unavailable.</div>
              )}
            </div>
          )}

          {/* G. Ideal Customer Profile */}
          {activeTab === 'icp' && (
            <div className="mt-4 rounded-lg border border-[#E2E8F0] p-3 bg-white text-xs space-y-2">
              {icp ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#0F172A]">Ideal Customer Profile</span>
                    <StatusBadge tone={icp.icp_mode === 'CUSTOMER_DATA_VALIDATED' ? 'emerald' : 'amber'}>
                      {icp.icp_mode || 'PROVISIONAL'}
                    </StatusBadge>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {(icp.primary_target_segments || icp.primary_segments || []).map((seg: any, idx: number) => (
                      <div key={idx} className="p-2.5 rounded bg-[#F8FAFC] border border-[#E2E8F0]">
                        <div className="font-semibold text-[#0F172A]">{seg.segment_name}</div>
                        <div className="text-[#475569] mt-0.5">{seg.rationale}</div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-[#64748B]">Ideal Customer Profile unavailable.</div>
              )}
            </div>
          )}

          {/* I. Evidence & Limitations */}
          {activeTab === 'evidence' && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-[#E2E8F0] p-3 bg-white">
                <div className="font-semibold text-[#0F172A] mb-1">
                  Verified Facts ({evidenceSummary?.verifiedFacts?.length || 0})
                </div>
                <ul className="space-y-1 text-[#475569]">
                  {(evidenceSummary?.verifiedFacts || []).slice(0, 6).map((f: any, idx: number) => (
                    <li key={idx}>• {f.excerpt || f.source}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-[#E2E8F0] p-3 bg-white">
                <div className="font-semibold text-[#0F172A] mb-1">
                  Assumptions & Unavailable Data ({(evidenceSummary?.assumptions?.length || 0) + (evidenceSummary?.unavailable?.length || 0)})
                </div>
                <ul className="space-y-1 text-[#475569]">
                  {(evidenceSummary?.assumptions || []).map((a: any, idx: number) => (
                    <li key={`a-${idx}`}>• [Assumption] {a.statement}</li>
                  ))}
                  {(evidenceSummary?.unavailable || []).map((u: any, idx: number) => (
                    <li key={`u-${idx}`}>• [Unavailable: {u.field}] {u.reason}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {savedRuns.length > 0 && (
        <div className="mt-5 pt-3 border-t border-[#E2E8F0]">
          <div className="text-[11px] font-semibold text-[#475569] mb-2">Previous Persisted Discovery Runs</div>
          <div className="flex flex-wrap gap-2">
            {savedRuns.slice(0, 5).map((run) => (
              <button
                key={run.id}
                type="button"
                onClick={() => {
                  setWorkflowResult(run.workflow);
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#CBD5E1] bg-white text-[11px] text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                {run.workflow?.outputs?.companyProfile?.company_name || run.id}
              </button>
            ))}
          </div>
        </div>
      )}
    </SectionCard>
  );
}

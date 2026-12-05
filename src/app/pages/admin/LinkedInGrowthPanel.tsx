import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit2,
  ExternalLink,
  Filter,
  Info,
  Play,
  Plus,
  RefreshCw,
  ShieldAlert,
  Tag,
  Trash2,
  UserCheck,
  UserMinus,
  XCircle,
} from 'lucide-react';
import { adminMutateFetch } from './AdminChartsAndToolbar';

type KeywordCategory = 'designation' | 'industry' | 'business_role' | 'target_market';

interface DiscoveryKeyword {
  id: string;
  keyword: string;
  category: KeywordCategory;
  enabled: boolean;
}

interface DiscoveryFilters {
  countries: string[];
  industries: string[];
  designations: string[];
  companyName: string;
  businessKeywords: string[];
}

interface LinkedInProspect {
  id: string;
  name: string;
  designation: string;
  company: string;
  industry: string;
  country: string;
  linkedin_url: string;
  relevance_score: number;
  selection_reason: string;
  source_provider: string;
  source_url?: string | null;
  verification_status?: 'unverified_public_index' | 'verified_manual' | 'unavailable';
  retrieved_at?: string | null;
  collection_date: string;
  approval_status: 'pending' | 'approved' | 'rejected';
  invitation_status: 'pending_eligibility' | 'sent_manual' | 'already_following' | 'not_eligible';
}

interface LinkedInGrowthRun {
  id: string;
  run_date: string;
  timezone: string;
  provider: string;
  trigger_type: string;
  candidates_fetched: number;
  prospects_selected: number;
  duplicates_skipped: number;
  status: string;
  notes?: string | null;
  created_at: string;
}

interface LinkedInGrowthData {
  configured: boolean;
  providerConfigured: boolean;
  providerName: string;
  companyPageUrl: string;
  pageInviteUrl: string;
  todayDate: string;
  timezone: string;
  maxDailyProspects: number;
  metrics: {
    todaySelected: number;
    pendingApprovals: number;
    approvedProspects: number;
    pendingEligibility: number;
    invitationsSentManual: number;
    alreadyFollowing: number;
    notEligible: number;
    availableInviteCredits: number | null;
    verifiedFollowerCount: number | null;
    followerGrowth: number | null;
    lastVerifiedAt: string | null;
  } | null;
  prospects: LinkedInProspect[];
  runs: LinkedInGrowthRun[];
  keywords?: DiscoveryKeyword[];
  filters?: DiscoveryFilters;
}

interface LinkedInGrowthPanelProps {
  data: LinkedInGrowthData | null;
  loading: boolean;
  onReload: () => void;
}

const APPROVAL_BADGE: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200',
};

const INVITATION_LABEL: Record<string, string> = {
  pending_eligibility: 'Pending LinkedIn Eligibility',
  sent_manual: 'Invitation Sent (Manual)',
  already_following: 'Already Following',
  not_eligible: 'Not Eligible',
};

const INVITATION_BADGE: Record<string, string> = {
  pending_eligibility: 'bg-slate-100 text-slate-700 border-slate-200',
  sent_manual: 'bg-blue-50 text-[#2563EB] border-blue-200',
  already_following: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  not_eligible: 'bg-slate-100 text-slate-500 border-slate-200',
};

const VERIFICATION_LABEL: Record<string, string> = {
  unverified_public_index: 'Unverified (Public Index)',
  verified_manual: 'Verified (Manual)',
  unavailable: 'Unavailable',
};

const CATEGORY_LABEL: Record<KeywordCategory, string> = {
  designation: 'Job Designation',
  industry: 'Industry',
  business_role: 'Business Role',
  target_market: 'Target Market',
};

export function LinkedInGrowthPanel({ data, loading, onReload }: LinkedInGrowthPanelProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [runningDiscovery, setRunningDiscovery] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [followerInput, setFollowerInput] = useState('');
  const [creditsInput, setCreditsInput] = useState('');
  const [savingSnapshot, setSavingSnapshot] = useState(false);

  // Keyword management state
  const [newKeyword, setNewKeyword] = useState('');
  const [newCategory, setNewCategory] = useState<KeywordCategory>('designation');
  const [editingKeywordId, setEditingKeywordId] = useState<string | null>(null);
  const [editingKeywordText, setEditingKeywordText] = useState('');
  const [editingKeywordCategory, setEditingKeywordCategory] = useState<KeywordCategory>('designation');
  const [savingKeyword, setSavingKeyword] = useState(false);

  // Search filter state
  const [countriesInput, setCountriesInput] = useState('');
  const [industriesInput, setIndustriesInput] = useState('');
  const [designationsInput, setDesignationsInput] = useState('');
  const [companyNameInput, setCompanyNameInput] = useState('');
  const [businessKeywordsInput, setBusinessKeywordsInput] = useState('');
  const [savingFilters, setSavingFilters] = useState(false);

  useEffect(() => {
    if (data?.filters) {
      setCountriesInput((data.filters.countries || []).join(', '));
      setIndustriesInput((data.filters.industries || []).join(', '));
      setDesignationsInput((data.filters.designations || []).join(', '));
      setCompanyNameInput(data.filters.companyName || '');
      setBusinessKeywordsInput((data.filters.businessKeywords || []).join(', '));
    }
  }, [data?.filters]);

  const metrics = data?.metrics;
  const prospects = data?.prospects || [];
  const runs = data?.runs || [];
  const keywords = data?.keywords || [];
  const inviteInterfaceUrl = data?.pageInviteUrl || data?.companyPageUrl || '';

  const filteredProspects = prospects.filter((p) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'pending' || statusFilter === 'approved' || statusFilter === 'rejected') {
      return p.approval_status === statusFilter;
    }
    return p.invitation_status === statusFilter;
  });

  async function mutateProspect(prospectId: string, action: string) {
    setBusyId(prospectId);
    setActionError(null);
    setActionMessage(null);
    try {
      const res = await adminMutateFetch('/api/admin/linkedin-growth', {
        method: 'POST',
        body: JSON.stringify({ action, prospectId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Action failed');
      setActionMessage('Prospect status updated.');
      onReload();
    } catch (err: any) {
      setActionError(err?.message || 'Unable to update prospect.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleRunDiscovery() {
    setRunningDiscovery(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const res = await adminMutateFetch('/api/admin/linkedin-growth', {
        method: 'POST',
        body: JSON.stringify({ action: 'run_discovery' }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Discovery run failed');
      setActionMessage(
        json.message ||
          `Discovery run (${json.status}): ${json.prospectsSelected ?? 0} unique prospects selected.`
      );
      onReload();
    } catch (err: any) {
      setActionError(err?.message || 'Unable to run discovery.');
    } finally {
      setRunningDiscovery(false);
    }
  }

  async function handleSaveSnapshot(e: React.FormEvent) {
    e.preventDefault();
    setSavingSnapshot(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const res = await adminMutateFetch('/api/admin/linkedin-growth', {
        method: 'POST',
        body: JSON.stringify({
          action: 'record_verified_snapshot',
          followerCount: followerInput,
          availableInviteCredits: creditsInput,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save snapshot');
      setFollowerInput('');
      setCreditsInput('');
      setActionMessage('Verified LinkedIn Page snapshot recorded.');
      onReload();
    } catch (err: any) {
      setActionError(err?.message || 'Unable to save verified snapshot.');
    } finally {
      setSavingSnapshot(false);
    }
  }

  async function handleAddKeyword(e: React.FormEvent) {
    e.preventDefault();
    if (!newKeyword.trim()) return;
    setSavingKeyword(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const res = await adminMutateFetch('/api/admin/linkedin-growth', {
        method: 'POST',
        body: JSON.stringify({
          action: 'add_keyword',
          keyword: newKeyword.trim(),
          category: newCategory,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to add keyword');
      setNewKeyword('');
      setActionMessage('Discovery keyword added.');
      onReload();
    } catch (err: any) {
      setActionError(err?.message || 'Unable to add keyword.');
    } finally {
      setSavingKeyword(false);
    }
  }

  async function handleSaveKeywordEdit(keywordId: string) {
    if (!editingKeywordText.trim()) return;
    setSavingKeyword(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const res = await adminMutateFetch('/api/admin/linkedin-growth', {
        method: 'POST',
        body: JSON.stringify({
          action: 'update_keyword',
          keywordId,
          keyword: editingKeywordText.trim(),
          category: editingKeywordCategory,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to update keyword');
      setEditingKeywordId(null);
      setActionMessage('Discovery keyword updated.');
      onReload();
    } catch (err: any) {
      setActionError(err?.message || 'Unable to update keyword.');
    } finally {
      setSavingKeyword(false);
    }
  }

  async function handleToggleKeyword(kw: DiscoveryKeyword) {
    setActionError(null);
    try {
      const res = await adminMutateFetch('/api/admin/linkedin-growth', {
        method: 'POST',
        body: JSON.stringify({
          action: 'toggle_keyword',
          keywordId: kw.id,
          enabled: !kw.enabled,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to toggle keyword');
      onReload();
    } catch (err: any) {
      setActionError(err?.message || 'Unable to toggle keyword.');
    }
  }

  async function handleDeleteKeyword(keywordId: string) {
    setActionError(null);
    try {
      const res = await adminMutateFetch('/api/admin/linkedin-growth', {
        method: 'POST',
        body: JSON.stringify({
          action: 'delete_keyword',
          keywordId,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to remove keyword');
      setActionMessage('Discovery keyword removed.');
      onReload();
    } catch (err: any) {
      setActionError(err?.message || 'Unable to remove keyword.');
    }
  }

  async function handleSaveFilters(e: React.FormEvent) {
    e.preventDefault();
    setSavingFilters(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const res = await adminMutateFetch('/api/admin/linkedin-growth', {
        method: 'POST',
        body: JSON.stringify({
          action: 'save_filters',
          countries: countriesInput,
          industries: industriesInput,
          designations: designationsInput,
          companyName: companyNameInput,
          businessKeywords: businessKeywordsInput,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to save filters');
      setActionMessage('Search filters saved.');
      onReload();
    } catch (err: any) {
      setActionError(err?.message || 'Unable to save filters.');
    } finally {
      setSavingFilters(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base font-bold text-[#020617]">
              ProfitMachines.Work LinkedIn Company Page Growth
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-[#2563EB] border border-blue-200">
              Max {data?.maxDailyProspects ?? 10}/day ({data?.timezone || 'Asia/Kolkata'} · 9:00 AM IST)
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Keyword-based public profile discovery and manual Page Follow Invitation workflow for ProfitMachines.Work.
            Search Provider:{' '}
            <span className="font-semibold text-slate-800">
              {data?.providerConfigured ? data.providerName : 'Not configured (zero fabricated prospects)'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {inviteInterfaceUrl ? (
            <a
              href={inviteInterfaceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open LinkedIn Page Invitation Interface
            </a>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 text-slate-600 text-xs font-medium border border-slate-200">
              Set LINKEDIN_PAGE_INVITE_URL / LINKEDIN_COMPANY_PAGE_URL
            </span>
          )}
          <button
            type="button"
            onClick={handleRunDiscovery}
            disabled={runningDiscovery}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            {runningDiscovery ? 'Running Discovery...' : 'Run Discovery Now'}
          </button>
          <button
            type="button"
            onClick={onReload}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Compliance & Workflow Notice */}
      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
        <div className="text-xs text-slate-700 space-y-1">
          <p className="font-semibold text-[#020617]">
            Official LinkedIn Page Follow Invitation Workflow &amp; Compliance
          </p>
          <p>
            Approving a prospect or displaying a relevance score does <strong>not</strong> guarantee prospect quality or invitation eligibility, and never sends an invitation. Manually open LinkedIn, open the ProfitMachines.Work Page invitation interface, invite eligible contacts, and record the verified outcome below.
          </p>
        </div>
      </div>

      {!data?.providerConfigured && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <strong>Authorised Public Search Provider Not Configured:</strong> Set{' '}
            <code>SEARCH_PROVIDER=google_cse</code> with <code>GOOGLE_SEARCH_API_KEY</code> and{' '}
            <code>GOOGLE_SEARCH_ENGINE_ID</code> (or <code>SEARCH_PROVIDER=brave</code> with{' '}
            <code>BRAVE_SEARCH_API_KEY</code>) in your environment variables. No prospects are fabricated when unconfigured.
          </div>
        </div>
      )}

      {actionMessage && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800">
          {actionMessage}
        </div>
      )}
      {actionError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800">
          {actionError}
        </div>
      )}

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Today&apos;s Prospects Selected</div>
          <div className="text-xl font-bold text-[#020617] mt-1">
            {metrics?.todaySelected ?? 0}{' '}
            <span className="text-xs font-normal text-slate-400">/ {data?.maxDailyProspects ?? 10}</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">{data?.todayDate || ''}</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Pending Approvals</div>
          <div className="text-xl font-bold text-amber-700 mt-1">{metrics?.pendingApprovals ?? 0}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Awaiting admin review</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Approved Prospects</div>
          <div className="text-xl font-bold text-emerald-700 mt-1">{metrics?.approvedProspects ?? 0}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {metrics?.pendingEligibility ?? 0} pending LinkedIn eligibility
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Invitations Confirmed Sent</div>
          <div className="text-xl font-bold text-[#2563EB] mt-1">{metrics?.invitationsSentManual ?? 0}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Manually confirmed</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Already Following</div>
          <div className="text-xl font-bold text-slate-800 mt-1">{metrics?.alreadyFollowing ?? 0}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Verified records</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Not Eligible</div>
          <div className="text-xl font-bold text-slate-700 mt-1">{metrics?.notEligible ?? 0}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Determined by LinkedIn</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Available Page Invite Credits</div>
          <div className="text-xl font-bold text-[#020617] mt-1">
            {metrics?.availableInviteCredits !== null && metrics?.availableInviteCredits !== undefined
              ? metrics.availableInviteCredits
              : 'Not verified'}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {metrics?.lastVerifiedAt ? `Verified ${metrics.lastVerifiedAt}` : 'Shown only when verified'}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Verified Follower Growth</div>
          <div className="text-xl font-bold text-[#020617] mt-1">
            {metrics?.followerGrowth !== null && metrics?.followerGrowth !== undefined
              ? `${metrics.followerGrowth >= 0 ? '+' : ''}${metrics.followerGrowth}`
              : metrics?.verifiedFollowerCount !== null && metrics?.verifiedFollowerCount !== undefined
              ? `${metrics.verifiedFollowerCount} total`
              : 'Not verified'}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {metrics?.verifiedFollowerCount !== null && metrics?.verifiedFollowerCount !== undefined
              ? `Latest: ${metrics.verifiedFollowerCount} followers`
              : 'Shown only when verified'}
          </div>
        </div>
      </div>

      {/* Keyword Management & Search Filters */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Keyword Management */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-[#2563EB]" />
            <h3 className="text-sm font-bold text-[#020617]">
              Keyword Management ({keywords.filter((k) => k.enabled).length} active)
            </h3>
          </div>

          <form onSubmit={handleAddKeyword} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              placeholder="Add keyword (e.g. Chief Revenue Officer)"
              className="flex-1 min-w-[160px] rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as KeywordCategory)}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
            >
              <option value="designation">Job Designation</option>
              <option value="industry">Industry</option>
              <option value="business_role">Business Role</option>
              <option value="target_market">Target Market</option>
            </select>
            <button
              type="submit"
              disabled={savingKeyword || !newKeyword.trim()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </form>

          <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-lg">
            {keywords.length === 0 ? (
              <div className="p-3 text-xs text-slate-500">
                No custom keywords in database yet (run migration to seed initial 10 designation keywords).
              </div>
            ) : (
              keywords.map((kw) => (
                <div key={kw.id} className="p-2.5 flex items-center justify-between gap-2 text-xs">
                  {editingKeywordId === kw.id ? (
                    <div className="flex flex-1 flex-wrap items-center gap-1.5">
                      <input
                        type="text"
                        value={editingKeywordText}
                        onChange={(e) => setEditingKeywordText(e.target.value)}
                        className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                      <select
                        value={editingKeywordCategory}
                        onChange={(e) => setEditingKeywordCategory(e.target.value as KeywordCategory)}
                        className="rounded border border-slate-300 px-2 py-1 text-xs bg-white"
                      >
                        <option value="designation">Job Designation</option>
                        <option value="industry">Industry</option>
                        <option value="business_role">Business Role</option>
                        <option value="target_market">Target Market</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleSaveKeywordEdit(kw.id)}
                        disabled={savingKeyword}
                        className="px-2 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingKeywordId(null)}
                        className="px-2 py-1 rounded border border-slate-200 text-slate-600 text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={kw.enabled}
                          onChange={() => handleToggleKeyword(kw)}
                          aria-label={`Toggle ${kw.keyword}`}
                        />
                        <span
                          className={`font-medium truncate ${
                            kw.enabled ? 'text-slate-800' : 'text-slate-400 line-through'
                          }`}
                        >
                          {kw.keyword}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px]">
                          {CATEGORY_LABEL[kw.category] || kw.category}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingKeywordId(kw.id);
                            setEditingKeywordText(kw.keyword);
                            setEditingKeywordCategory(kw.category);
                          }}
                          className="p-1 text-slate-500 hover:text-[#2563EB]"
                          title="Edit keyword"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteKeyword(kw.id)}
                          className="p-1 text-slate-500 hover:text-rose-600"
                          title="Remove keyword"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Search Filters */}
        <form
          onSubmit={handleSaveFilters}
          className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5"
        >
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#2563EB]" />
            <h3 className="text-sm font-bold text-[#020617]">Search Filters</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Countries (comma-separated)
              </label>
              <input
                type="text"
                value={countriesInput}
                onChange={(e) => setCountriesInput(e.target.value)}
                placeholder="India, United States, UK"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Industries (comma-separated)
              </label>
              <input
                type="text"
                value={industriesInput}
                onChange={(e) => setIndustriesInput(e.target.value)}
                placeholder="SaaS, Fintech, Information Technology"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Job Designations (comma-separated)
              </label>
              <input
                type="text"
                value={designationsInput}
                onChange={(e) => setDesignationsInput(e.target.value)}
                placeholder="Optional extra designations"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Company Name
              </label>
              <input
                type="text"
                value={companyNameInput}
                onChange={(e) => setCompanyNameInput(e.target.value)}
                placeholder="Optional target company"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Business Keywords (comma-separated)
            </label>
            <input
              type="text"
              value={businessKeywordsInput}
              onChange={(e) => setBusinessKeywordsInput(e.target.value)}
              placeholder="Revenue Operations, B2B SaaS, Go-to-Market"
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
          </div>

          <div className="pt-1 flex justify-end">
            <button
              type="submit"
              disabled={savingFilters}
              className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
            >
              {savingFilters ? 'Saving...' : 'Save Search Filters'}
            </button>
          </div>
        </form>
      </div>

      {/* Record Verified LinkedIn Page Metrics */}
      <form
        onSubmit={handleSaveSnapshot}
        className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-end gap-3"
      >
        <div className="flex-1">
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
            Verified Page Follower Count (from LinkedIn Page Admin)
          </label>
          <input
            type="number"
            min={0}
            value={followerInput}
            onChange={(e) => setFollowerInput(e.target.value)}
            placeholder="e.g. 1240"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          />
        </div>
        <div className="flex-1">
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
            Verified Available Monthly Invite Credits
          </label>
          <input
            type="number"
            min={0}
            value={creditsInput}
            onChange={(e) => setCreditsInput(e.target.value)}
            placeholder="e.g. 250"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          />
        </div>
        <button
          type="submit"
          disabled={savingSnapshot || (!followerInput && !creditsInput)}
          className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
        >
          {savingSnapshot ? 'Saving...' : 'Save Verified Snapshot'}
        </button>
      </form>

      {/* Prospect Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#020617]">
            Discovered Prospects ({filteredProspects.length})
          </h3>
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'all', label: 'All' },
              { id: 'pending', label: 'Pending Approval' },
              { id: 'approved', label: 'Approved' },
              { id: 'rejected', label: 'Rejected' },
              { id: 'sent_manual', label: 'Sent' },
              { id: 'already_following', label: 'Already Following' },
              { id: 'not_eligible', label: 'Not Eligible' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                  statusFilter === f.id
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600">
                <th className="py-2.5 px-3 font-semibold">Prospect</th>
                <th className="py-2.5 px-3 font-semibold">Company / Industry / Country</th>
                <th className="py-2.5 px-3 font-semibold">Score, Source &amp; Verification</th>
                <th className="py-2.5 px-3 font-semibold">Approval</th>
                <th className="py-2.5 px-3 font-semibold">Invitation Eligibility &amp; Outcome</th>
                <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProspects.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No prospects recorded for this filter yet.
                  </td>
                </tr>
              ) : (
                filteredProspects.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 align-top">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#020617]">{p.name}</div>
                      <div className="text-[11px] text-slate-600">{p.designation}</div>
                      <a
                        href={p.linkedin_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#2563EB] hover:underline mt-1"
                      >
                        Open LinkedIn Profile <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-slate-800">{p.company}</div>
                      <div className="text-[11px] text-slate-500">
                        {p.industry} · {p.country}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{p.collection_date}</div>
                    </td>
                    <td className="py-3 px-3 max-w-xs">
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-bold text-[11px]">
                          {p.relevance_score}/100
                        </span>
                        <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-medium">
                          {p.source_provider}
                        </span>
                        <span className="inline-block px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-medium">
                          {VERIFICATION_LABEL[p.verification_status || 'unverified_public_index'] ||
                            'Unverified (Public Index)'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600">{p.selection_reason}</div>
                      {p.source_url && (
                        <a
                          href={p.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[10px] text-slate-500 hover:underline mt-0.5"
                        >
                          Source URL <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full border text-[11px] font-semibold capitalize ${
                          APPROVAL_BADGE[p.approval_status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {p.approval_status}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full border text-[11px] font-semibold ${
                          INVITATION_BADGE[p.invitation_status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {INVITATION_LABEL[p.invitation_status] || p.invitation_status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {p.approval_status !== 'approved' && (
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => mutateProspect(p.id, 'approve')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Approve
                          </button>
                        )}
                        {p.approval_status !== 'rejected' && (
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => mutateProspect(p.id, 'reject')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold disabled:opacity-50"
                          >
                            <XCircle className="w-3 h-3" />
                            Reject
                          </button>
                        )}
                        {p.approval_status === 'approved' && inviteInterfaceUrl && (
                          <a
                            href={inviteInterfaceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#2563EB] text-[11px] font-semibold"
                          >
                            <ExternalLink className="w-3 h-3" />
                            Page Invite UI
                          </a>
                        )}
                        {p.approval_status === 'approved' && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => mutateProspect(p.id, 'mark_sent')}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#2563EB] hover:bg-blue-700 text-white text-[11px] font-semibold disabled:opacity-50"
                            >
                              <UserCheck className="w-3 h-3" />
                              Record Invitation Sent
                            </button>
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => mutateProspect(p.id, 'mark_already_following')}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold disabled:opacity-50"
                            >
                              Mark Already Following
                            </button>
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => mutateProspect(p.id, 'mark_not_eligible')}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[11px] font-semibold disabled:opacity-50"
                            >
                              <UserMinus className="w-3 h-3" />
                              Mark Not Eligible
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Discovery Runs */}
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <h3 className="text-sm font-bold text-[#020617] mb-2.5">Recent Daily Discovery Runs</h3>
        {runs.length === 0 ? (
          <p className="text-xs text-slate-500">No discovery runs logged yet.</p>
        ) : (
          <div className="space-y-1.5 text-xs">
            {runs.slice(0, 8).map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-slate-100 last:border-0"
              >
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-800">{r.run_date}</span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                    {r.trigger_type}
                  </span>
                  <span className="text-slate-600">
                    {r.status} · {r.prospects_selected} selected ({r.duplicates_skipped} duplicates skipped)
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">{r.provider}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

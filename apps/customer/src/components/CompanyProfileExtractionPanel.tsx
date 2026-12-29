import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';
import { SectionCard, StatusBadge } from './ui/EnterpriseUI';

export interface CompanyProfileEvidence {
  page_url: string;
  excerpt: string;
}

export interface ExtractedCompanyProfile {
  agent_id: 'company_profile_extraction';
  company_name: string | null;
  website_url: string | null;
  industry: string | null;
  business_description: string | null;
  products_and_services: string[];
  business_model: string | null;
  target_customers: string[];
  company_location: string | null;
  evidence: CompanyProfileEvidence[];
  missing_information: string[];
  confidence: 'low' | 'medium' | 'high';
}

export interface CompanyProfileExecutionMeta {
  agentId?: string;
  version?: string;
  provider?: string;
  model?: string;
  pagesRetrieved?: number;
  sourceClassification?: string;
  persistedCount?: number;
}

export interface CompanyProfileExtractionPanelProps {
  isDemoMode?: boolean;
  fetchFn?: typeof customerFetch;
}

export function CompanyProfileExtractionPanel({
  isDemoMode = false,
  fetchFn = customerFetch,
}: CompanyProfileExtractionPanelProps) {
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<ExtractedCompanyProfile | null>(null);
  const [execution, setExecution] = useState<CompanyProfileExecutionMeta | null>(null);
  const [savedProfiles, setSavedProfiles] = useState<Array<{ id: string; updatedAt: string; profile: ExtractedCompanyProfile }>>([]);

  async function loadSavedProfiles() {
    setLoadingSaved(true);
    try {
      const res = await fetchFn('/api/customer?route=company-profile-list');
      if (res.ok) {
        const json = await res.json().catch(() => null);
        if (json?.ok && Array.isArray(json.profiles)) {
          setSavedProfiles(json.profiles);
        }
      }
    } catch {
      // Non-blocking initial load
    } finally {
      setLoadingSaved(false);
    }
  }

  useEffect(() => {
    void loadSavedProfiles();
  }, []);

  async function handleAnalyze(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const trimmed = websiteUrl.trim();
    if (!trimmed) {
      setError('Please enter a valid Company Website URL (e.g., https://example.com).');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetchFn('/api/customer?route=company-profile-extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ websiteUrl: trimmed }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.ok || !json?.profile) {
        setProfile(null);
        setExecution(json?.execution || null);
        setError(json?.error || `Company extraction failed (HTTP ${res.status}).`);
        return;
      }

      setProfile(json.profile);
      setExecution(json.execution || null);
      void loadSavedProfiles();
    } catch (err: any) {
      setProfile(null);
      setError(err?.message || 'Network error while analysing company website.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SectionCard
      title="Company Profile Extraction Agent"
      subtitle="Profit Pool Discovery · Evidence-supported company intelligence extracted from official websites"
      actions={
        <StatusBadge tone={isDemoMode ? 'blue' : 'emerald'}>
          {isDemoMode ? 'DEMO WORKSPACE · LIVE EXTRACTION' : 'ACTUAL EXTRACTION'}
        </StatusBadge>
      }
    >
      <form onSubmit={handleAnalyze} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Globe className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="url"
            aria-label="Company Website URL"
            placeholder="https://company.com"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            disabled={loading}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0F172A] text-white hover:bg-[#1E293B] disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Analysing...
            </>
          ) : (
            <>
              <Search className="w-3.5 h-3.5" />
              Analyse Company
            </>
          )}
        </button>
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

      {profile && (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#0F172A]" />
              <span className="text-sm font-semibold text-[#0F172A]">
                {profile.company_name || 'Company Name Unavailable'}
              </span>
              {profile.website_url && (
                <a
                  href={profile.website_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-[#2563EB] hover:underline"
                >
                  {profile.website_url}
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge
                tone={
                  profile.confidence === 'high'
                    ? 'emerald'
                    : profile.confidence === 'medium'
                      ? 'amber'
                      : 'neutral'
                }
              >
                {`Confidence: ${profile.confidence.toUpperCase()}`}
              </StatusBadge>
              {execution?.model && (
                <span className="text-[11px] text-[#64748B]">
                  {execution.provider || 'vaaya'} · {execution.model}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg border border-[#E2E8F0] p-3 bg-white">
              <div className="text-[11px] font-medium text-[#64748B]">Industry</div>
              <div className="mt-1 font-semibold text-[#0F172A]">{profile.industry || 'Unavailable'}</div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] p-3 bg-white">
              <div className="text-[11px] font-medium text-[#64748B]">Business Model</div>
              <div className="mt-1 font-semibold text-[#0F172A]">{profile.business_model || 'Unavailable'}</div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] p-3 bg-white">
              <div className="text-[11px] font-medium text-[#64748B]">Location</div>
              <div className="mt-1 font-semibold text-[#0F172A]">{profile.company_location || 'Unavailable'}</div>
            </div>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] p-3 bg-white text-xs">
            <div className="text-[11px] font-medium text-[#64748B]">Business Description</div>
            <p className="mt-1 text-[#334155] leading-relaxed">
              {profile.business_description || 'No verified business description found.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-[#E2E8F0] p-3 bg-white">
              <div className="text-[11px] font-medium text-[#64748B] mb-1.5">Products &amp; Services</div>
              {profile.products_and_services.length > 0 ? (
                <ul className="list-disc list-inside space-y-1 text-[#334155]">
                  {profile.products_and_services.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <span className="text-[#94A3B8]">None identified</span>
              )}
            </div>
            <div className="rounded-lg border border-[#E2E8F0] p-3 bg-white">
              <div className="text-[11px] font-medium text-[#64748B] mb-1.5">Target Customers</div>
              {profile.target_customers.length > 0 ? (
                <ul className="list-disc list-inside space-y-1 text-[#334155]">
                  {profile.target_customers.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <span className="text-[#94A3B8]">None identified</span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-[#E2E8F0] p-3 bg-white">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#64748B] mb-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Supporting Evidence ({profile.evidence.length})
              </div>
              {profile.evidence.length > 0 ? (
                <ul className="space-y-2">
                  {profile.evidence.map((ev, idx) => (
                    <li key={`${ev.page_url}-${idx}`} className="rounded bg-[#F8FAFC] p-2 border border-[#E2E8F0]">
                      <a
                        href={ev.page_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-medium text-[#2563EB] hover:underline break-all"
                      >
                        {ev.page_url}
                      </a>
                      <p className="mt-1 text-[11px] text-[#475569]">&ldquo;{ev.excerpt}&rdquo;</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="text-[#94A3B8]">No supporting evidence excerpts returned.</span>
              )}
            </div>

            <div className="rounded-lg border border-[#E2E8F0] p-3 bg-white">
              <div className="text-[11px] font-medium text-[#64748B] mb-1.5">
                Missing Information ({profile.missing_information.length})
              </div>
              {profile.missing_information.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {profile.missing_information.map((field) => (
                    <span
                      key={field}
                      className="px-2 py-0.5 rounded-full text-[11px] bg-amber-50 text-amber-800 border border-amber-200"
                    >
                      {field}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="inline-flex items-center gap-1 text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  All core profile fields verified.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {!loadingSaved && savedProfiles.length > 0 && (
        <div className="mt-4 pt-3 border-t border-[#E2E8F0]">
          <div className="text-[11px] font-semibold text-[#475569] mb-2">
            Saved Tenant Company Profiles ({savedProfiles.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {savedProfiles.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setProfile(item.profile);
                  setWebsiteUrl(item.profile.website_url || '');
                  setError(null);
                }}
                className="px-2.5 py-1 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[11px] font-medium text-[#0F172A] cursor-pointer"
              >
                {item.profile.company_name || item.profile.website_url || item.id}
              </button>
            ))}
          </div>
        </div>
      )}
    </SectionCard>
  );
}

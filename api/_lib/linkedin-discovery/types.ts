export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export type InvitationStatus =
  | 'pending_eligibility'
  | 'sent_manual'
  | 'already_following'
  | 'not_eligible';

export type KeywordCategory =
  | 'designation'
  | 'industry'
  | 'business_role'
  | 'target_market';

export type VerificationStatus =
  | 'unverified_public_index'
  | 'verified_manual'
  | 'unavailable';

export type DiscoveryProviderName =
  | 'google_cse'
  | 'brave'
  | 'apollo'
  | 'pdl'
  | 'custom'
  | 'none';

export interface DiscoveryKeywordRecord {
  id: string;
  keyword: string;
  category: KeywordCategory;
  enabled: boolean;
}

export interface DiscoveryFilterConfig {
  countries: string[];
  industries: string[];
  designations: string[];
  companyName: string;
  businessKeywords: string[];
}

export interface RawB2BProspect {
  name: string;
  designation: string;
  company: string;
  industry: string;
  country: string;
  linkedinUrl: string;
  sourceProvider: string;
  sourceUrl?: string;
  verificationStatus?: VerificationStatus;
  retrievedAt?: string;
  keywordsMatched?: string[];
  rawMetadata?: Record<string, unknown>;
}

export interface ScoredB2BProspect extends RawB2BProspect {
  linkedinUrlNormalized: string;
  relevanceScore: number;
  selectionReason: string;
  sourceUrl: string;
  verificationStatus: VerificationStatus;
  retrievedAt: string;
}

export interface DiscoveryFetchResult {
  configured: boolean;
  provider: DiscoveryProviderName;
  candidates: RawB2BProspect[];
  queriesExecuted?: number;
  message?: string;
}

export interface B2BProspectProvider {
  name: DiscoveryProviderName;
  isConfigured(): boolean;
  fetchCandidates(
    keywords: string[],
    limit: number,
    filters?: DiscoveryFilterConfig
  ): Promise<DiscoveryFetchResult>;
}

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requirePermission } from '../rbac.js';
import { validateCsrf } from '../cookies.js';
import {
  getSupabaseAdminConfig,
  isSupabaseConfigured,
  sbInsert,
  sbSelect,
  sbUpdate,
  writeAdminAuditLog,
} from '../supabase-admin.js';
import {
  DEFAULT_DISCOVERY_KEYWORDS,
  DISCOVERY_TIMEZONE,
  getKolkataDateString,
  MAX_DAILY_PROSPECTS,
  resolveDiscoveryProvider,
  selectDailyProspects,
} from '../linkedin-discovery/engine.js';
import type {
  B2BProspectProvider,
  DiscoveryFilterConfig,
  InvitationStatus,
  KeywordCategory,
} from '../linkedin-discovery/types.js';

const VALID_KEYWORD_CATEGORIES = new Set<KeywordCategory>([
  'designation',
  'industry',
  'business_role',
  'target_market',
]);

function isAuthorizedCron(req: VercelRequest): boolean {
  const secret = (process.env.CRON_SECRET || '').trim();
  if (!secret) return false;
  const authHeader = req.headers.authorization || '';
  return authHeader === `Bearer ${secret}`;
}

function normalizeStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((v) => String(v || '').trim()).filter(Boolean);
  }
  if (typeof val === 'string') {
    return val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

async function sbDeleteById(table: string, id: string): Promise<boolean> {
  const cfg = getSupabaseAdminConfig();
  if (!cfg) return false;
  const res = await fetch(
    `${cfg.url}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
      },
    }
  );
  return res.ok;
}

async function loadActiveKeywordsAndFilters(): Promise<{
  keywords: string[];
  filters: DiscoveryFilterConfig;
}> {
  const [kwRes, filterRes] = await Promise.all([
    sbSelect<Array<{ keyword: string; category: string; enabled: boolean }>>(
      'linkedin_discovery_keywords',
      'select=keyword,category,enabled&enabled=eq.true'
    ),
    sbSelect<Array<{
      countries: string[];
      industries: string[];
      designations: string[];
      company_name: string;
      business_keywords: string[];
    }>>('linkedin_discovery_filters', 'select=*&id=eq.default&limit=1'),
  ]);

  const kwRows = Array.isArray(kwRes.data) ? kwRes.data : [];
  const activeKeywords =
    kwRows.length > 0 ? kwRows.map((r) => r.keyword).filter(Boolean) : DEFAULT_DISCOVERY_KEYWORDS;

  const filterRow = Array.isArray(filterRes.data) ? filterRes.data[0] : null;
  const filters: DiscoveryFilterConfig = {
    countries: Array.isArray(filterRow?.countries) ? filterRow.countries : [],
    industries: Array.isArray(filterRow?.industries) ? filterRow.industries : [],
    designations: Array.isArray(filterRow?.designations) ? filterRow.designations : [],
    companyName: typeof filterRow?.company_name === 'string' ? filterRow.company_name : '',
    businessKeywords: Array.isArray(filterRow?.business_keywords)
      ? filterRow.business_keywords
      : [],
  };

  return { keywords: activeKeywords, filters };
}

export async function executeDailyDiscovery(options: {
  triggerType: 'cron' | 'manual';
  triggeredBy: string;
  providerOverride?: B2BProspectProvider;
}) {
  const runDate = getKolkataDateString();
  const provider = options.providerOverride || resolveDiscoveryProvider();

  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      httpStatus: 503,
      error: 'Supabase is not configured.',
    };
  }

  const todayExistingRes = await sbSelect<any[]>(
    'linkedin_prospects',
    `select=id&collection_date=eq.${runDate}`
  );
  const alreadySelectedToday = Array.isArray(todayExistingRes.data)
    ? todayExistingRes.data.length
    : 0;

  if (alreadySelectedToday >= MAX_DAILY_PROSPECTS) {
    await sbInsert('linkedin_growth_runs', {
      run_date: runDate,
      timezone: DISCOVERY_TIMEZONE,
      provider: provider.name,
      trigger_type: options.triggerType,
      candidates_fetched: 0,
      prospects_selected: 0,
      duplicates_skipped: 0,
      status: 'daily_cap_reached',
      notes: `Daily maximum of ${MAX_DAILY_PROSPECTS} unique prospects already reached for ${runDate} (${DISCOVERY_TIMEZONE}).`,
      triggered_by: options.triggeredBy,
    });
    return {
      ok: true,
      runDate,
      status: 'daily_cap_reached',
      prospectsSelected: 0,
      alreadySelectedToday,
    };
  }

  if (!provider.isConfigured()) {
    await sbInsert('linkedin_growth_runs', {
      run_date: runDate,
      timezone: DISCOVERY_TIMEZONE,
      provider: provider.name,
      trigger_type: options.triggerType,
      candidates_fetched: 0,
      prospects_selected: 0,
      duplicates_skipped: 0,
      status: 'provider_unconfigured',
      notes: 'No authorised public search provider configured. Zero prospects fabricated.',
      triggered_by: options.triggeredBy,
    });
    return {
      ok: true,
      runDate,
      status: 'provider_unconfigured',
      prospectsSelected: 0,
      alreadySelectedToday,
      message:
        'No authorised public search provider is configured. Set SEARCH_PROVIDER=google_cse with GOOGLE_SEARCH_API_KEY and GOOGLE_SEARCH_ENGINE_ID (or SEARCH_PROVIDER=brave with BRAVE_SEARCH_API_KEY).',
    };
  }

  const { keywords, filters } = await loadActiveKeywordsAndFilters();

  try {
    const fetchResult = await provider.fetchCandidates(
      keywords,
      MAX_DAILY_PROSPECTS,
      filters
    );

    const existingUrlsRes = await sbSelect<Array<{ linkedin_url_normalized: string }>>(
      'linkedin_prospects',
      'select=linkedin_url_normalized'
    );
    const existingNormalizedUrls = new Set(
      (Array.isArray(existingUrlsRes.data) ? existingUrlsRes.data : [])
        .map((r) => r.linkedin_url_normalized)
        .filter(Boolean)
    );

    const selection = selectDailyProspects({
      candidates: fetchResult.candidates,
      existingNormalizedUrls,
      alreadySelectedToday,
      maxPerDay: MAX_DAILY_PROSPECTS,
      activeKeywords: keywords,
      filters,
    });

    if (selection.selected.length > 0) {
      const rowsToInsert = selection.selected.map((p) => ({
        name: p.name,
        designation: p.designation,
        company: p.company,
        industry: p.industry,
        country: p.country,
        linkedin_url: p.linkedinUrl,
        linkedin_url_normalized: p.linkedinUrlNormalized,
        relevance_score: p.relevanceScore,
        selection_reason: p.selectionReason,
        source_provider: p.sourceProvider,
        source_url: p.sourceUrl,
        verification_status: p.verificationStatus,
        retrieved_at: p.retrievedAt,
        collection_date: runDate,
        approval_status: 'pending',
        invitation_status: 'pending_eligibility',
        metadata: p.rawMetadata || {},
      }));
      await sbInsert('linkedin_prospects', rowsToInsert);
    }

    await sbInsert('linkedin_growth_runs', {
      run_date: runDate,
      timezone: DISCOVERY_TIMEZONE,
      provider: provider.name,
      trigger_type: options.triggerType,
      candidates_fetched: fetchResult.candidates.length,
      prospects_selected: selection.selected.length,
      duplicates_skipped: selection.duplicatesSkipped,
      status: 'completed',
      notes: `Executed ${fetchResult.queriesExecuted ?? 0} search queries. Selected ${selection.selected.length} unique prospects (filtered out ${selection.filteredOut}, skipped ${selection.duplicatesSkipped} duplicates).`,
      triggered_by: options.triggeredBy,
    });

    return {
      ok: true,
      runDate,
      status: 'completed',
      queriesExecuted: fetchResult.queriesExecuted ?? 0,
      candidatesFetched: fetchResult.candidates.length,
      prospectsSelected: selection.selected.length,
      duplicatesSkipped: selection.duplicatesSkipped,
    };
  } catch (err: any) {
    await sbInsert('linkedin_growth_runs', {
      run_date: runDate,
      timezone: DISCOVERY_TIMEZONE,
      provider: provider.name,
      trigger_type: options.triggerType,
      candidates_fetched: 0,
      prospects_selected: 0,
      duplicates_skipped: 0,
      status: 'error',
      notes: err?.message || 'Search provider error',
      triggered_by: options.triggeredBy,
    });
    return {
      ok: false,
      httpStatus: 502,
      error: err?.message || 'Discovery run failed.',
    };
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const isCron = req.query?.action === 'cron' || req.body?.action === 'cron';

  if (isCron) {
    if (!isAuthorizedCron(req)) {
      return res.status(401).json({ error: 'Unauthorized cron request.', code: 'CRON_UNAUTHORIZED' });
    }
    try {
      const outcome = await executeDailyDiscovery({
        triggerType: 'cron',
        triggeredBy: 'vercel-cron',
      });
      return res.status(outcome.ok ? 200 : (outcome.httpStatus ?? 500)).json(outcome);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'Cron discovery failed.' });
    }
  }

  const guard = await requirePermission(req, res, 'admin.access');
  if (!guard) return;

  const companyPageUrl = (process.env.LINKEDIN_COMPANY_PAGE_URL || '').trim();
  const pageInviteUrl = (process.env.LINKEDIN_PAGE_INVITE_URL || '').trim();
  const provider = resolveDiscoveryProvider();
  const todayDate = getKolkataDateString();

  if (req.method === 'GET') {
    if (!isSupabaseConfigured()) {
      return res.status(200).json({
        configured: false,
        providerConfigured: provider.isConfigured(),
        providerName: provider.name,
        companyPageUrl,
        pageInviteUrl,
        todayDate,
        timezone: DISCOVERY_TIMEZONE,
        maxDailyProspects: MAX_DAILY_PROSPECTS,
        metrics: null,
        prospects: [],
        runs: [],
        keywords: [],
        filters: {
          countries: [],
          industries: [],
          designations: [],
          companyName: '',
          businessKeywords: [],
        },
      });
    }

    const [prospectsRes, runsRes, snapshotsRes, keywordsRes, filtersRes] = await Promise.all([
      sbSelect<any[]>(
        'linkedin_prospects',
        'select=*&order=collection_date.desc,relevance_score.desc&limit=200'
      ),
      sbSelect<any[]>(
        'linkedin_growth_runs',
        'select=*&order=created_at.desc&limit=20'
      ),
      sbSelect<any[]>(
        'linkedin_page_snapshots',
        'select=*&order=snapshot_date.desc,created_at.desc&limit=10'
      ),
      sbSelect<any[]>(
        'linkedin_discovery_keywords',
        'select=*&order=category.asc,keyword.asc'
      ),
      sbSelect<any[]>(
        'linkedin_discovery_filters',
        'select=*&id=eq.default&limit=1'
      ),
    ]);

    const prospects = Array.isArray(prospectsRes.data) ? prospectsRes.data : [];
    const runs = Array.isArray(runsRes.data) ? runsRes.data : [];
    const snapshots = Array.isArray(snapshotsRes.data) ? snapshotsRes.data : [];
    const keywords = Array.isArray(keywordsRes.data) ? keywordsRes.data : [];
    const filterRow = Array.isArray(filtersRes.data) ? filtersRes.data[0] : null;

    const latestSnapshot = snapshots[0] || null;
    const previousSnapshot = snapshots[1] || null;
    const followerGrowth =
      latestSnapshot?.follower_count != null && previousSnapshot?.follower_count != null
        ? Number(latestSnapshot.follower_count) - Number(previousSnapshot.follower_count)
        : null;

    const metrics = {
      todaySelected: prospects.filter((p) => p.collection_date === todayDate).length,
      pendingApprovals: prospects.filter((p) => p.approval_status === 'pending').length,
      approvedProspects: prospects.filter((p) => p.approval_status === 'approved').length,
      pendingEligibility: prospects.filter(
        (p) => p.approval_status === 'approved' && p.invitation_status === 'pending_eligibility'
      ).length,
      invitationsSentManual: prospects.filter((p) => p.invitation_status === 'sent_manual').length,
      alreadyFollowing: prospects.filter((p) => p.invitation_status === 'already_following').length,
      notEligible: prospects.filter((p) => p.invitation_status === 'not_eligible').length,
      availableInviteCredits:
        latestSnapshot?.available_invite_credits != null
          ? Number(latestSnapshot.available_invite_credits)
          : null,
      verifiedFollowerCount:
        latestSnapshot?.follower_count != null ? Number(latestSnapshot.follower_count) : null,
      followerGrowth,
      lastVerifiedAt: latestSnapshot?.snapshot_date || null,
    };

    return res.status(200).json({
      configured: true,
      providerConfigured: provider.isConfigured(),
      providerName: provider.name,
      companyPageUrl,
      pageInviteUrl,
      todayDate,
      timezone: DISCOVERY_TIMEZONE,
      maxDailyProspects: MAX_DAILY_PROSPECTS,
      metrics,
      prospects,
      runs,
      keywords,
      filters: {
        countries: Array.isArray(filterRow?.countries) ? filterRow.countries : [],
        industries: Array.isArray(filterRow?.industries) ? filterRow.industries : [],
        designations: Array.isArray(filterRow?.designations) ? filterRow.designations : [],
        companyName: typeof filterRow?.company_name === 'string' ? filterRow.company_name : '',
        businessKeywords: Array.isArray(filterRow?.business_keywords)
          ? filterRow.business_keywords
          : [],
      },
    });
  }

  if (req.method === 'POST') {
    if (!validateCsrf(req)) {
      return res.status(403).json({ error: 'Invalid or missing CSRF token.', code: 'CSRF_INVALID' });
    }

    if (!isSupabaseConfigured()) {
      return res.status(503).json({ error: 'Supabase is not configured.' });
    }

    const {
      action,
      prospectId,
      followerCount,
      availableInviteCredits,
      notes,
      keywordId,
      keyword,
      category,
      enabled,
      countries,
      industries,
      designations,
      companyName,
      businessKeywords,
    } = req.body || {};

    if (action === 'add_keyword') {
      const cleanKw = String(keyword || '').trim();
      const cat = String(category || 'designation').trim() as KeywordCategory;
      if (!cleanKw || !VALID_KEYWORD_CATEGORIES.has(cat)) {
        return res.status(400).json({ error: 'Valid keyword and category are required.' });
      }
      const insertRes = await sbInsert('linkedin_discovery_keywords', {
        keyword: cleanKw,
        category: cat,
        enabled: enabled !== false,
        created_by: guard.auth.userId,
      });
      if (!insertRes.ok) {
        return res.status(400).json({ error: insertRes.error || 'Unable to add keyword.' });
      }
      await writeAdminAuditLog({
        eventName: 'linkedin_growth.add_keyword',
        actorUserId: guard.auth.userId,
        targetType: 'linkedin_discovery_keywords',
        result: 'SUCCESS',
        metadata: { keyword: cleanKw, category: cat },
      });
      return res.status(200).json({ ok: true });
    }

    if (action === 'update_keyword') {
      if (!keywordId || typeof keywordId !== 'string') {
        return res.status(400).json({ error: 'keywordId is required.' });
      }
      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (keyword !== undefined) patch.keyword = String(keyword).trim();
      if (category !== undefined && VALID_KEYWORD_CATEGORIES.has(category)) {
        patch.category = category;
      }
      if (enabled !== undefined) patch.enabled = Boolean(enabled);
      await sbUpdate(
        'linkedin_discovery_keywords',
        `id=eq.${encodeURIComponent(keywordId)}`,
        patch
      );
      await writeAdminAuditLog({
        eventName: 'linkedin_growth.update_keyword',
        actorUserId: guard.auth.userId,
        targetType: 'linkedin_discovery_keywords',
        targetId: keywordId,
        result: 'SUCCESS',
        metadata: patch,
      });
      return res.status(200).json({ ok: true });
    }

    if (action === 'toggle_keyword') {
      if (!keywordId || typeof keywordId !== 'string') {
        return res.status(400).json({ error: 'keywordId is required.' });
      }
      await sbUpdate('linkedin_discovery_keywords', `id=eq.${encodeURIComponent(keywordId)}`, {
        enabled: Boolean(enabled),
        updated_at: new Date().toISOString(),
      });
      await writeAdminAuditLog({
        eventName: 'linkedin_growth.toggle_keyword',
        actorUserId: guard.auth.userId,
        targetType: 'linkedin_discovery_keywords',
        targetId: keywordId,
        result: 'SUCCESS',
        metadata: { enabled: Boolean(enabled) },
      });
      return res.status(200).json({ ok: true });
    }

    if (action === 'delete_keyword') {
      if (!keywordId || typeof keywordId !== 'string') {
        return res.status(400).json({ error: 'keywordId is required.' });
      }
      await sbDeleteById('linkedin_discovery_keywords', keywordId);
      await writeAdminAuditLog({
        eventName: 'linkedin_growth.delete_keyword',
        actorUserId: guard.auth.userId,
        targetType: 'linkedin_discovery_keywords',
        targetId: keywordId,
        result: 'SUCCESS',
      });
      return res.status(200).json({ ok: true });
    }

    if (action === 'save_filters') {
      const payload = {
        countries: normalizeStringArray(countries),
        industries: normalizeStringArray(industries),
        designations: normalizeStringArray(designations),
        company_name: String(companyName || '').trim(),
        business_keywords: normalizeStringArray(businessKeywords),
        updated_by: guard.auth.userId,
        updated_at: new Date().toISOString(),
      };
      const existing = await sbSelect<any[]>(
        'linkedin_discovery_filters',
        'select=id&id=eq.default&limit=1'
      );
      if (Array.isArray(existing.data) && existing.data.length > 0) {
        await sbUpdate('linkedin_discovery_filters', 'id=eq.default', payload);
      } else {
        await sbInsert('linkedin_discovery_filters', { id: 'default', ...payload });
      }
      await writeAdminAuditLog({
        eventName: 'linkedin_growth.save_filters',
        actorUserId: guard.auth.userId,
        targetType: 'linkedin_discovery_filters',
        targetId: 'default',
        result: 'SUCCESS',
        metadata: payload,
      });
      return res.status(200).json({ ok: true });
    }

    if (action === 'run_discovery') {
      const outcome = await executeDailyDiscovery({
        triggerType: 'manual',
        triggeredBy: guard.auth.userId,
      });
      await writeAdminAuditLog({
        eventName: 'linkedin_growth.run_discovery',
        actorUserId: guard.auth.userId,
        targetType: 'linkedin_growth_runs',
        result: outcome.ok ? 'SUCCESS' : 'FAILURE',
        metadata: outcome,
      });
      return res.status(outcome.ok ? 200 : (outcome.httpStatus ?? 500)).json(outcome);
    }

    if (action === 'record_verified_snapshot') {
      const fc =
        followerCount !== undefined && followerCount !== '' && followerCount !== null
          ? Number(followerCount)
          : null;
      const credits =
        availableInviteCredits !== undefined &&
        availableInviteCredits !== '' &&
        availableInviteCredits !== null
          ? Number(availableInviteCredits)
          : null;
      if (fc === null && credits === null) {
        return res.status(400).json({
          error: 'Provide at least one verified value (followerCount or availableInviteCredits).',
        });
      }
      await sbInsert('linkedin_page_snapshots', {
        snapshot_date: todayDate,
        follower_count: fc,
        available_invite_credits: credits,
        verification_source: 'manual_linkedin_page_admin',
        verified_by: guard.auth.userId,
        notes: notes ? String(notes).slice(0, 300) : null,
      });
      await writeAdminAuditLog({
        eventName: 'linkedin_growth.record_snapshot',
        actorUserId: guard.auth.userId,
        targetType: 'linkedin_page_snapshots',
        result: 'SUCCESS',
        metadata: { followerCount: fc, availableInviteCredits: credits },
      });
      return res.status(200).json({ ok: true });
    }

    if (!prospectId || typeof prospectId !== 'string') {
      return res.status(400).json({ error: 'prospectId is required.' });
    }

    const nowIso = new Date().toISOString();

    if (action === 'approve' || action === 'reject') {
      const approvalStatus = action === 'approve' ? 'approved' : 'rejected';
      await sbUpdate('linkedin_prospects', `id=eq.${encodeURIComponent(prospectId)}`, {
        approval_status: approvalStatus,
        approved_by: guard.auth.userId,
        approved_at: nowIso,
        updated_at: nowIso,
      });
      await writeAdminAuditLog({
        eventName: `linkedin_growth.${action}`,
        actorUserId: guard.auth.userId,
        targetType: 'linkedin_prospects',
        targetId: prospectId,
        result: 'SUCCESS',
      });
      return res.status(200).json({ ok: true, approvalStatus });
    }

    const invitationMap: Record<string, InvitationStatus> = {
      mark_sent: 'sent_manual',
      mark_already_following: 'already_following',
      mark_not_eligible: 'not_eligible',
    };

    if (action in invitationMap) {
      const nextStatus = invitationMap[action];
      await sbUpdate('linkedin_prospects', `id=eq.${encodeURIComponent(prospectId)}`, {
        invitation_status: nextStatus,
        invitation_updated_by: guard.auth.userId,
        invitation_updated_at: nowIso,
        updated_at: nowIso,
      });
      await writeAdminAuditLog({
        eventName: `linkedin_growth.${action}`,
        actorUserId: guard.auth.userId,
        targetType: 'linkedin_prospects',
        targetId: prospectId,
        result: 'SUCCESS',
        metadata: { invitationStatus: nextStatus },
      });
      return res.status(200).json({ ok: true, invitationStatus: nextStatus });
    }

    return res.status(400).json({ error: `Unsupported action: ${String(action)}` });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

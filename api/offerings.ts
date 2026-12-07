import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCorsHeaders } from './_lib/app-urls.js';
import { isSupabaseConfigured, sbSelect } from './_lib/supabase-admin.js';

const SLUG_RE = /^[a-z0-9-]+$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCorsHeaders(req, res, 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
  }

  const rawSlug = typeof req.query?.slug === 'string' ? req.query.slug.trim() : '';
  if (rawSlug && !SLUG_RE.test(rawSlug)) {
    return res.status(400).json({ error: 'Invalid offering slug format.', code: 'INVALID_SLUG' });
  }

  if (!isSupabaseConfigured()) {
    return res.status(503).json({
      error: 'Offerings catalog store is temporarily unavailable.',
      code: 'SUPABASE_UNCONFIGURED',
    });
  }

  try {
    const offeringFilter = rawSlug
      ? `?is_active=eq.true&offering_status=eq.PUBLISHED&slug=eq.${encodeURIComponent(rawSlug)}&order=display_order.asc`
      : '?is_active=eq.true&offering_status=eq.PUBLISHED&order=display_order.asc';

    const [
      offeringsRes,
      offCapRes,
      capsRes,
      programsRes,
      servicesRes,
      industriesRes,
      outcomesRes,
      kpisRes,
      useCasesRes,
    ] = await Promise.all([
      sbSelect<any[]>('offering', offeringFilter),
      sbSelect<any[]>('offering_capability', '?is_active=eq.true&select=offering_id,capability_id,is_primary'),
      sbSelect<any[]>('capability', '?is_active=eq.true&capability_status=eq.ACTIVE&order=capability_code.asc'),
      sbSelect<any[]>('program', '?is_active=eq.true&program_status=eq.ACTIVE&order=program_code.asc'),
      sbSelect<any[]>('service', '?is_active=eq.true&service_status=eq.ACTIVE&order=service_code.asc'),
      sbSelect<any[]>('industry', '?is_active=eq.true&order=industry_code.asc'),
      sbSelect<any[]>('outcome', '?is_active=eq.true&outcome_status=eq.ACTIVE&order=outcome_code.asc'),
      sbSelect<any[]>('kpi', '?is_active=eq.true&order=kpi_code.asc'),
      sbSelect<any[]>('use_case', '?is_active=eq.true&use_case_status=eq.ACTIVE&order=use_case_code.asc'),
    ]);

    if (!offeringsRes.ok) {
      return res.status(502).json({
        error: 'Unable to retrieve offerings from database.',
        code: 'UPSTREAM_DB_ERROR',
      });
    }

    const capById = new Map<number, any>();
    for (const c of capsRes.data || []) {
      capById.set(c.capability_id, c);
    }

    const capsByOfferingId = new Map<number, Array<{ label: string; path: string }>>();
    for (const link of offCapRes.data || []) {
      const cap = capById.get(link.capability_id);
      if (!cap) continue;
      const meta = cap.capability_metadata_json || {};
      const list = capsByOfferingId.get(link.offering_id) || [];
      list.push({
        label: meta.label || cap.capability_name,
        path: meta.path || '#',
      });
      capsByOfferingId.set(link.offering_id, list);
    }

    const offerings = (offeringsRes.data || []).map((row) => {
      const meta = row.offering_metadata_json || {};
      const pos = row.positioning_json || {};
      const deliv = row.delivery_model_json || {};
      return {
        num: meta.num || String(row.display_order).padStart(2, '0'),
        id: row.slug,
        title: row.offering_name,
        path: deliv.path || meta.path || `/offerings/${row.slug}`,
        iconName: meta.iconName || 'Layers',
        question: row.value_proposition || pos.question || '',
        problemSummary: row.offering_description || pos.problemSummary || '',
        imageSrc: meta.imageSrc || '',
        imageAlt: meta.imageAlt || row.offering_name,
        focusAreas: Array.isArray(pos.focusAreas)
          ? pos.focusAreas
          : Array.isArray(meta.focusAreas)
            ? meta.focusAreas
            : [],
        capabilities: capsByOfferingId.get(row.offering_id) || [],
        layoutVariant: deliv.layoutVariant || meta.layoutVariant || 'compact-split',
      };
    });

    if (rawSlug && offerings.length === 0) {
      return res.status(404).json({ error: 'Offering not found.', code: 'NOT_FOUND' });
    }

    const ecosystemStages = (programsRes.data || []).map((row) => {
      const meta = row.program_metadata_json || {};
      return {
        step: meta.step || row.program_code.replace('PRG-', ''),
        stage: meta.stage || row.program_type || '',
        offering: meta.offering || row.program_name,
        path: meta.path || '/offerings',
        summary: row.program_description || '',
      };
    });

    const executionStages = (servicesRes.data || []).map((row) => {
      const meta = row.service_metadata_json || {};
      return {
        num: meta.num || row.service_code.replace('SVC-', ''),
        title: row.service_name,
        short: meta.short || row.service_type || '',
        detail: meta.detail || row.service_description || '',
      };
    });

    const businessModels = (industriesRes.data || []).map((row) => {
      const meta = row.industry_metadata_json || {};
      return {
        title: row.industry_name,
        path: meta.path || '/industries',
        focus: row.industry_description || '',
      };
    });

    const executiveKpiAreas = (kpisRes.data || []).map((row) => {
      const meta = row.kpi_metadata_json || {};
      return {
        code: meta.code || row.kpi_code,
        name: row.kpi_name,
        value: meta.value || '',
        label: meta.label || 'Illustrative performance indicator.',
        description: row.kpi_description || '',
        cardBg: meta.cardBg || 'bg-white',
        cardBorder: meta.cardBorder || 'border-[#E2E8F0]',
        valueColor: meta.valueColor || 'text-[#2563EB]',
        badgeClasses: meta.badgeClasses || 'bg-blue-50 text-[#2563EB] border-blue-200',
        accentBar: meta.accentBar || 'bg-[#2563EB]',
        barPct: typeof meta.barPct === 'number' ? meta.barPct : 50,
      };
    });

    const coreArchFlow = (outcomesRes.data || []).map((row) => {
      const meta = row.outcome_metadata_json || {};
      return {
        num: meta.num || row.outcome_code.replace('OUT-', ''),
        title: meta.title || row.outcome_name,
        path: meta.path || '/offerings',
        role: row.outcome_name,
      };
    });

    const growthChallenges = (useCasesRes.data || []).map((row) => {
      const meta = row.use_case_metadata_json || {};
      return {
        id: meta.id || row.use_case_code,
        label: row.use_case_name,
        issue: row.business_problem,
        whyMatters: row.proposed_solution || '',
        linkedOffering: meta.linkedOffering || row.expected_outcome || '',
        linkedPath: meta.linkedPath || '/offerings',
      };
    });

    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return res.status(200).json({
      source: 'supabase',
      offerings,
      ecosystemStages,
      executionStages,
      businessModels,
      executiveKpiAreas,
      coreArchFlow,
      growthChallenges,
    });
  } catch (err: any) {
    console.error('[GET /api/offerings] Error:', err?.message || err);
    return res.status(500).json({
      error: 'Internal server error while loading offerings.',
      code: 'INTERNAL_ERROR',
    });
  }
}

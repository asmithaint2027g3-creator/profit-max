import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requirePermission } from '../rbac.js';
import {
  isSupabaseConfigured,
  sbSelect,
  sbUpdate,
  writeAdminAuditLog,
} from '../supabase-admin.js';
import { buildDateFilter, getRangeBounds } from './date-range.js';

const TABLE_MAP = {
  leads: 'leads',
  consultations: 'consultations',
  diagnostics: 'diagnostics',
  partners: 'partner_applications',
  careers: 'career_applications',
} as const;

type DatasetKey = keyof typeof TABLE_MAP;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!isSupabaseConfigured()) {
    return res.status(200).json({
      configured: false,
      dataSource: 'Supabase PostgreSQL (Not Connected)',
      records: [],
      total: 0,
    });
  }

  const dataset = ((req.query.dataset as string) || 'leads') as DatasetKey;
  if (!TABLE_MAP[dataset]) {
    return res.status(400).json({ error: 'Invalid dataset parameter.' });
  }
  const tableName = TABLE_MAP[dataset];

  if (req.method === 'GET') {
    const perm = dataset === 'leads' ? 'leads.read' : 'enquiries.read';
    const guard = await requirePermission(req, res, perm);
    if (!guard) return;

    const search = ((req.query.search as string) || '').trim();
    const status = ((req.query.status as string) || '').trim();
    const page = Math.max(1, parseInt((req.query.page as string) || '1', 10) || 1);
    const pageSize = Math.min(50, Math.max(5, parseInt((req.query.pageSize as string) || '20', 10) || 20));
    const offset = (page - 1) * pageSize;

    const filters: string[] = [];
    if (status && status !== 'ALL' && dataset !== 'consultations' && dataset !== 'diagnostics') {
      filters.push(`status=eq.${encodeURIComponent(status)}`);
    }
    if (search && ['leads', 'partners', 'careers'].includes(dataset)) {
      const q = encodeURIComponent(`*${search}*`);
      filters.push(`or=(full_name.ilike.${q},email.ilike.${q})`);
    }

    const filterStr = filters.length ? `&${filters.join('&')}` : '';
    const query = `?select=*${filterStr}&order=created_at.desc&limit=${pageSize}&offset=${offset}`;
    const { fromIso, toIso } = getRangeBounds(
      (req.query.range as string) || '30d',
      req.query.from as string | undefined,
      req.query.to as string | undefined
    );
    const df = buildDateFilter(fromIso, toIso);

    const [result, leadsAnalyticsRes, companiesRes, consultationsCountRes, diagnosticsCountRes] =
      await Promise.all([
        sbSelect<any[]>(tableName, query, { countExact: true }),
        sbSelect<any[]>(
          'leads',
          `?select=id,company_id,status,source,submission_type,created_at&${df}&order=created_at.asc&limit=500`
        ),
        sbSelect<any[]>('companies', '?select=id,company_name,industry&limit=500'),
        sbSelect('consultations', `?select=id&${df}`, { countExact: true }),
        sbSelect('diagnostics', `?select=id&${df}`, { countExact: true }),
      ]);

    if (!result.ok) {
      return res.status(result.status).json({ error: result.error || `Failed to load ${dataset}.` });
    }

    const companyMap = new Map<string, { name: string; industry: string }>();
    for (const c of companiesRes.ok && Array.isArray(companiesRes.data) ? companiesRes.data : []) {
      companyMap.set(c.id, { name: c.company_name || '', industry: c.industry || 'Unspecified' });
    }

    const leadRows = leadsAnalyticsRes.ok && Array.isArray(leadsAnalyticsRes.data) ? leadsAnalyticsRes.data : [];
    const statusCounts: Record<string, number> = {
      new: 0,
      contacted: 0,
      qualified: 0,
      in_progress: 0,
      converted: 0,
      closed: 0,
    };
    const sourceMap = new Map<string, number>();
    const industryMap = new Map<string, number>();
    const trendMap = new Map<string, number>();

    for (const r of leadRows) {
      const st = String(r.status || 'new').toLowerCase();
      statusCounts[st] = (statusCounts[st] || 0) + 1;
      const src = r.source || r.submission_type || 'direct';
      sourceMap.set(src, (sourceMap.get(src) || 0) + 1);
      const comp = r.company_id ? companyMap.get(r.company_id) : null;
      const ind = comp?.industry || 'Unspecified';
      industryMap.set(ind, (industryMap.get(ind) || 0) + 1);
      const day = (r.created_at || '').slice(0, 10);
      if (day) trendMap.set(day, (trendMap.get(day) || 0) + 1);
    }

    const enrichedRecords = (result.data || []).map((rec) => {
      const comp = rec.company_id ? companyMap.get(rec.company_id) : null;
      return {
        ...rec,
        company_name: rec.company_name || comp?.name || null,
        industry: rec.industry || comp?.industry || null,
      };
    });

    return res.status(200).json({
      configured: true,
      dataSource: `Supabase PostgreSQL (${tableName})`,
      dataset,
      records: enrichedRecords,
      total: result.count ?? enrichedRecords.length,
      page,
      pageSize,
      analytics: {
        summary: {
          totalLeads: leadRows.length,
          newLeads: statusCounts.new,
          qualifiedLeads: statusCounts.qualified,
          convertedLeads: statusCounts.converted,
          closedLeads: statusCounts.closed,
          consultations: consultationsCountRes.ok ? consultationsCountRes.count ?? 0 : 0,
          diagnostics: diagnosticsCountRes.ok ? diagnosticsCountRes.count ?? 0 : 0,
        },
        statusFunnel: Object.entries(statusCounts).map(([stage, count]) => ({ stage, count })),
        sourceDistribution: Array.from(sourceMap.entries()).map(([name, value]) => ({ name, value })),
        industryDistribution: Array.from(industryMap.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .map(([name, value]) => ({ name, value })),
        leadTrend: Array.from(trendMap.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, count]) => ({ date, count })),
      },
    });
  }

  if (req.method === 'PATCH') {
    const perm = dataset === 'leads' ? 'leads.write' : 'enquiries.write';
    const guard = await requirePermission(req, res, perm);
    if (!guard) return;

    const { id, status } = req.body || {};
    if (!id || !status) {
      return res.status(400).json({ error: 'id and status are required.' });
    }

    const allowedStatuses = ['new', 'contacted', 'qualified', 'in_progress', 'converted', 'closed'];
    if (!allowedStatuses.includes(String(status).toLowerCase())) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }

    if (dataset === 'consultations' || dataset === 'diagnostics') {
      return res.status(400).json({ error: 'Update the parent lead record status for this submission.' });
    }

    const updateRes = await sbUpdate<any[]>(
      tableName,
      `?id=eq.${encodeURIComponent(id)}`,
      { status: String(status).toLowerCase() }
    );
    if (!updateRes.ok) {
      return res.status(updateRes.status).json({ error: updateRes.error || 'Failed to update status.' });
    }

    await writeAdminAuditLog({
      eventName: 'LEAD_STATUS_UPDATED',
      actorUserId: guard.auth.userId,
      targetType: tableName,
      targetId: String(id),
      result: 'SUCCESS',
      metadata: { status: String(status).toLowerCase() },
    });

    return res.status(200).json({ success: true, record: updateRes.data?.[0] });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

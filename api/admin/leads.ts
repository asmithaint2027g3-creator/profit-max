import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requirePermission } from '../_lib/rbac.js';
import {
  isSupabaseConfigured,
  sbSelect,
  sbUpdate,
  writeAdminAuditLog,
} from '../_lib/supabase-admin.js';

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

    const result = await sbSelect<any[]>(tableName, query, { countExact: true });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error || `Failed to load ${dataset}.` });
    }

    return res.status(200).json({
      configured: true,
      dataSource: `Supabase PostgreSQL (${tableName})`,
      dataset,
      records: result.data || [],
      total: result.count ?? (result.data?.length || 0),
      page,
      pageSize,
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

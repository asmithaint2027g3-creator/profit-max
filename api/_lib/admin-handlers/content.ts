import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requirePermission } from '../rbac.js';
import { isSupabaseConfigured, sbSelect, sbUpdate, writeAdminAuditLog } from '../supabase-admin.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!isSupabaseConfigured()) {
    return res.status(200).json({
      configured: false,
      offerings: [],
      industries: [],
      capabilities: [],
      outcomes: [],
    });
  }

  if (req.method === 'GET') {
    const guard = await requirePermission(req, res, 'content.read');
    if (!guard) return;

    const [offRes, indRes, capRes, outRes] = await Promise.all([
      sbSelect<any[]>('offering', '?select=id,code,name,slug,status,summary,updated_at&order=code.asc'),
      sbSelect<any[]>('industry', '?select=id,code,name,slug&order=name.asc'),
      sbSelect<any[]>('capability', '?select=id,code,name,offering_id&order=code.asc&limit=50'),
      sbSelect<any[]>('outcome', '?select=id,code,name&order=code.asc&limit=30'),
    ]);

    return res.status(200).json({
      configured: true,
      dataSource: 'Supabase PostgreSQL (offering, industry, capability, outcome)',
      offerings: offRes.ok && Array.isArray(offRes.data) ? offRes.data : [],
      industries: indRes.ok && Array.isArray(indRes.data) ? indRes.data : [],
      capabilities: capRes.ok && Array.isArray(capRes.data) ? capRes.data : [],
      outcomes: outRes.ok && Array.isArray(outRes.data) ? outRes.data : [],
    });
  }

  if (req.method === 'PATCH') {
    const guard = await requirePermission(req, res, 'content.write');
    if (!guard) return;

    const { offeringId, status, summary } = req.body || {};
    if (!offeringId) {
      return res.status(400).json({ error: 'offeringId is required.' });
    }
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (status && ['draft', 'review', 'published', 'archived'].includes(String(status).toLowerCase())) {
      patch.status = String(status).toLowerCase();
    }
    if (typeof summary === 'string') {
      patch.summary = summary.trim().slice(0, 1000);
    }

    const upd = await sbUpdate('offering', `?id=eq.${encodeURIComponent(String(offeringId))}`, patch);
    if (!upd.ok) {
      return res.status(upd.status).json({ error: upd.error || 'Failed to update offering content.' });
    }

    await writeAdminAuditLog({
      eventName: 'CONTENT_OFFERING_UPDATED',
      actorUserId: guard.auth.userId,
      targetType: 'offering',
      targetId: String(offeringId),
      result: 'SUCCESS',
      metadata: { patch },
    }).catch(() => {});

    return res.status(200).json({ success: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

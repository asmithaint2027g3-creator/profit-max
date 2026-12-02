import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  ALL_ROLES,
  normalizeRole,
  PlatformRole,
  requirePermission,
} from '../_lib/rbac.js';
import {
  isSupabaseConfigured,
  sbSelect,
  sbUpdate,
  writeAdminAuditLog,
} from '../_lib/supabase-admin.js';
import { isAdminSheetsConfigured, listAdminUsersFromSheets } from '../_lib/google-sheets-admin.js';

const SAFE_USER_FIELDS =
  'id,user_id,email,full_name,mobile,company,job_title,country,industry,headcount,role,account_status,email_verified,auth_provider,last_login_at,created_at,updated_at';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!isSupabaseConfigured()) {
    if (req.method === 'GET' && isAdminSheetsConfigured()) {
      const guard = await requirePermission(req, res, 'users.read');
      if (!guard) return;
      const admins = await listAdminUsersFromSheets();
      return res.status(200).json({
        configured: true,
        dataSource: 'Google Sheets (Admin_Users)',
        users: admins,
        total: admins.length,
        page: 1,
        pageSize: 50,
      });
    }
    return res.status(200).json({
      configured: false,
      dataSource: 'Supabase PostgreSQL (Postponed / Not Connected)',
      users: [],
      total: 0,
    });
  }

  if (req.method === 'GET') {
    const guard = await requirePermission(req, res, 'users.read');
    if (!guard) return;

    const search = ((req.query.search as string) || '').trim();
    const roleFilter = ((req.query.role as string) || '').trim();
    const statusFilter = ((req.query.status as string) || '').trim();
    const page = Math.max(1, parseInt((req.query.page as string) || '1', 10) || 1);
    const pageSize = Math.min(50, Math.max(5, parseInt((req.query.pageSize as string) || '20', 10) || 20));
    const offset = (page - 1) * pageSize;

    const filters: string[] = [];
    if (roleFilter && roleFilter !== 'ALL') {
      filters.push(`role=eq.${encodeURIComponent(roleFilter)}`);
    }
    if (statusFilter && statusFilter !== 'ALL') {
      filters.push(`account_status=eq.${encodeURIComponent(statusFilter)}`);
    }
    if (search) {
      const q = encodeURIComponent(`*${search}*`);
      filters.push(`or=(full_name.ilike.${q},email.ilike.${q},user_id.ilike.${q},company.ilike.${q})`);
    }

    const filterStr = filters.length ? `&${filters.join('&')}` : '';
    const query = `?select=${SAFE_USER_FIELDS}${filterStr}&order=created_at.desc&limit=${pageSize}&offset=${offset}`;

    const result = await sbSelect<any[]>('platform_users', query, { countExact: true });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error || 'Failed to load users.' });
    }

    return res.status(200).json({
      configured: true,
      dataSource: 'Supabase PostgreSQL (platform_users)',
      users: result.data || [],
      total: result.count ?? (result.data?.length || 0),
      page,
      pageSize,
    });
  }

  if (req.method === 'PATCH') {
    const { targetUserId, role: nextRoleRaw, accountStatus } = req.body || {};
    if (!targetUserId || typeof targetUserId !== 'string') {
      return res.status(400).json({ error: 'targetUserId is required.' });
    }

    const wantsRoleChange = typeof nextRoleRaw === 'string' && nextRoleRaw.trim().length > 0;
    const requiredPerm = wantsRoleChange ? 'users.promote_admin' : 'users.write';
    const guard = await requirePermission(req, res, requiredPerm);
    if (!guard) return;

    const existingRes = await sbSelect<any[]>(
      'platform_users',
      `?id=eq.${encodeURIComponent(targetUserId)}&select=${SAFE_USER_FIELDS}&limit=1`
    );
    if (!existingRes.ok || !existingRes.data || existingRes.data.length === 0) {
      return res.status(404).json({ error: 'User record not found.' });
    }

    const target = existingRes.data[0];

    // Prevent admins from modifying their own role or deactivating themselves
    if (target.user_id === guard.auth.userId) {
      return res.status(403).json({
        error: 'Security policy: You cannot modify your own role or account status.',
        code: 'SELF_MODIFICATION_FORBIDDEN',
      });
    }

    const patch: Record<string, any> = {};
    if (wantsRoleChange) {
      const normalized = normalizeRole(nextRoleRaw);
      if (!ALL_ROLES.includes(normalized)) {
        return res.status(400).json({ error: 'Invalid role specified.' });
      }
      if (normalized === 'SUPER_ADMIN' && guard.role !== 'SUPER_ADMIN') {
        return res.status(403).json({ error: 'Only SUPER_ADMIN can assign SUPER_ADMIN.' });
      }
      patch.role = normalized as PlatformRole;
    }

    if (accountStatus && ['Active', 'Pending', 'Suspended'].includes(accountStatus)) {
      patch.account_status = accountStatus;
    }

    if (Object.keys(patch).length === 0) {
      return res.status(400).json({ error: 'No valid fields provided to update.' });
    }

    const updateRes = await sbUpdate<any[]>(
      'platform_users',
      `?id=eq.${encodeURIComponent(targetUserId)}`,
      patch
    );
    if (!updateRes.ok) {
      return res.status(updateRes.status).json({ error: updateRes.error || 'Failed to update user.' });
    }

    const clientIp =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      'unknown';

    await writeAdminAuditLog({
      eventName: wantsRoleChange ? 'ADMIN_ROLE_CHANGED' : 'ADMIN_USER_STATUS_CHANGED',
      actorUserId: guard.auth.userId,
      targetType: 'platform_users',
      targetId: target.user_id,
      result: 'SUCCESS',
      metadata: {
        previousRole: target.role,
        newRole: patch.role || target.role,
        previousStatus: target.account_status,
        newStatus: patch.account_status || target.account_status,
      },
      ipAddress: clientIp,
      userAgent: req.headers['user-agent'],
    });

    return res.status(200).json({
      success: true,
      user: updateRes.data?.[0] || null,
    });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  ALL_ROLES,
  normalizeRole,
  PlatformRole,
  requirePermission,
} from '../rbac.js';
import {
  isSupabaseConfigured,
  sbInsert,
  sbSelect,
  sbUpdate,
  writeAdminAuditLog,
} from '../supabase-admin.js';
import { isAdminSheetsConfigured, listAdminUsersFromSheets } from '../google-sheets-admin.js';
import { recordActivityEvent } from '../activity-logger.js';
import { hashPasswordSecure } from '../password.js';
import { buildDateFilter, getRangeBounds } from './date-range.js';

const SAFE_USER_FIELDS =
  'id,user_id,email,full_name,mobile,company,job_title,country,industry,headcount,role,account_status,email_verified,admin_access,tools_access,analytics_access,auth_provider,last_login_at,created_at,updated_at';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!isSupabaseConfigured()) {
    const perm = req.method === 'GET' ? 'users.read' : 'users.write';
    const guard = await requirePermission(req, res, perm);
    if (!guard) return;

    if (req.method === 'GET' && isAdminSheetsConfigured()) {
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

    // Detailed single-user profile view
    const detailId = ((req.query.detailId as string) || '').trim();
    if (detailId) {
      const userRes = await sbSelect<any[]>(
        'platform_users',
        `?id=eq.${encodeURIComponent(detailId)}&select=${SAFE_USER_FIELDS}&limit=1`
      );
      if (!userRes.ok || !userRes.data || userRes.data.length === 0) {
        return res.status(404).json({ error: 'User profile not found.' });
      }
      const profile = userRes.data[0];
      const [permRes, auditRes, calcRes, docsRes, appAccRes] = await Promise.all([
        sbSelect<any[]>('application_permissions', `?user_id=eq.${encodeURIComponent(profile.user_id)}&limit=1`),
        sbSelect<any[]>(
          'audit_logs',
          `?or=(metadata->>actorUserId.eq.${encodeURIComponent(profile.user_id)},metadata->>targetId.eq.${encodeURIComponent(profile.user_id)},metadata->>actorId.eq.${encodeURIComponent(profile.user_id)})&order=created_at.desc&limit=50`
        ),
        sbSelect<any[]>(
          'calculator_runs',
          `?visitor_id=eq.${encodeURIComponent(profile.user_id)}&order=created_at.desc&limit=50`
        ),
        sbSelect<any[]>(
          'user_documents',
          `?user_id=eq.${encodeURIComponent(profile.id)}&order=created_at.desc&limit=30`
        ),
        sbSelect<any[]>(
          'user_application_access',
          `?user_id=eq.${encodeURIComponent(profile.id)}`
        ),
      ]);

      const permRow = permRes.ok && Array.isArray(permRes.data) && permRes.data[0] ? permRes.data[0] : null;
      const audits = auditRes.ok && Array.isArray(auditRes.data) ? auditRes.data : [];
      const calcRuns = calcRes.ok && Array.isArray(calcRes.data) ? calcRes.data : [];
      const loginHistory = audits.filter((a) => String(a.event_name || '').toUpperCase().includes('LOGIN'));
      const permissionHistory = audits.filter((a) => {
        const n = String(a.event_name || '').toUpperCase();
        return n.includes('ROLE') || n.includes('PERMISSION') || n.includes('STATUS');
      });

      return res.status(200).json({
        configured: true,
        profile,
        permissions: permRow,
        loginHistory,
        permissionHistory,
        toolRuns: calcRuns.filter((c) => !String(c.calculator_name || '').toLowerCase().startsWith('model')),
        modelRuns: calcRuns.filter((c) => String(c.calculator_name || '').toLowerCase().startsWith('model')),
        documents: docsRes.ok && Array.isArray(docsRes.data) ? docsRes.data : [],
        applicationAccess: appAccRes.ok && Array.isArray(appAccRes.data) ? appAccRes.data : [],
        recentActivity: audits.slice(0, 20),
      });
    }

    const search = ((req.query.search as string) || '').trim();
    const roleFilter = ((req.query.role as string) || '').trim();
    const statusFilter = ((req.query.status as string) || '').trim();
    const appAccessFilter = ((req.query.appAccess as string) || '').trim();
    const sortByRaw = ((req.query.sortBy as string) || 'created_at').trim();
    const sortDir = ((req.query.sortDir as string) || 'desc').trim().toLowerCase() === 'asc' ? 'asc' : 'desc';
    const ALLOWED_SORT = new Set(['created_at', 'last_login_at', 'full_name', 'email', 'account_status', 'role']);
    const sortBy = ALLOWED_SORT.has(sortByRaw) ? sortByRaw : 'created_at';
    const page = Math.max(1, parseInt((req.query.page as string) || '1', 10) || 1);
    const pageSize = Math.min(100, Math.max(5, parseInt((req.query.pageSize as string) || '20', 10) || 20));
    const offset = (page - 1) * pageSize;

    const filters: string[] = [];
    if (roleFilter && roleFilter !== 'ALL') {
      filters.push(`role=eq.${encodeURIComponent(roleFilter)}`);
    }
    if (statusFilter && statusFilter !== 'ALL') {
      filters.push(`account_status=eq.${encodeURIComponent(statusFilter)}`);
    }
    if (appAccessFilter === 'tools') filters.push('tools_access=eq.true');
    else if (appAccessFilter === 'analytics') filters.push('analytics_access=eq.true');
    else if (appAccessFilter === 'admin') filters.push('admin_access=eq.true');
    else if (appAccessFilter === 'none') {
      filters.push('tools_access=eq.false&analytics_access=eq.false&admin_access=eq.false');
    }
    if (search) {
      const q = encodeURIComponent(`*${search}*`);
      filters.push(`or=(full_name.ilike.${q},email.ilike.${q},user_id.ilike.${q},company.ilike.${q})`);
    }

    const filterStr = filters.length ? `&${filters.join('&')}` : '';
    const query = `?select=${SAFE_USER_FIELDS}${filterStr}&order=${sortBy}.${sortDir}&limit=${pageSize}&offset=${offset}`;

    const rangeBounds = getRangeBounds(
      (req.query.range as string) || '30d',
      req.query.from as string | undefined,
      req.query.to as string | undefined
    );
    const [result, allUsersMetaRes, loginAuditRes, accessRes, appsListRes, appPermsRes] = await Promise.all([
      sbSelect<any[]>('platform_users', query, { countExact: true }),
      sbSelect<any[]>(
        'platform_users',
        '?select=id,account_status,email_verified,industry,company,role,created_at&limit=500'
      ),
      sbSelect<any[]>(
        'audit_logs',
        `?select=event_name,created_at&event_name=in.(user_login_success,admin_login_success,USER_LOGIN_SUCCESS,ADMIN_LOGIN_SUCCESS)&${buildDateFilter(
          rangeBounds.fromIso,
          rangeBounds.toIso
        )}&order=created_at.asc&limit=500`
      ),
      sbSelect<any[]>('user_application_access', '?select=id,user_id,application_id,access_level,status,created_at'),
      sbSelect<any[]>('applications', '?select=id,name,slug,status'),
      sbSelect<any[]>('application_permissions', '?limit=500'),
    ]);

    if (!result.ok) {
      return res.status(result.status).json({ error: result.error || 'Failed to load users.' });
    }

    const metaRows = allUsersMetaRes.ok && Array.isArray(allUsersMetaRes.data) ? allUsersMetaRes.data : [];
    const regTrendMap = new Map<string, number>();
    const statusMap = new Map<string, number>();
    const industryMap = new Map<string, number>();
    const companyMap = new Map<string, number>();
    let verifiedCount = 0;
    let unverifiedCount = 0;

    for (const r of metaRows) {
      const day = (r.created_at || '').slice(0, 10);
      if (day) regTrendMap.set(day, (regTrendMap.get(day) || 0) + 1);
      const st = r.account_status || 'Pending';
      statusMap.set(st, (statusMap.get(st) || 0) + 1);
      if (r.email_verified) verifiedCount++;
      else unverifiedCount++;
      if (r.industry) industryMap.set(r.industry, (industryMap.get(r.industry) || 0) + 1);
      if (r.company) companyMap.set(r.company, (companyMap.get(r.company) || 0) + 1);
    }

    const loginTrendMap = new Map<string, number>();
    for (const l of loginAuditRes.ok && Array.isArray(loginAuditRes.data) ? loginAuditRes.data : []) {
      const day = (l.created_at || '').slice(0, 10);
      if (day) loginTrendMap.set(day, (loginTrendMap.get(day) || 0) + 1);
    }

    const appsById = new Map<string, any>();
    for (const a of appsListRes.ok && Array.isArray(appsListRes.data) ? appsListRes.data : []) {
      appsById.set(a.id, a);
    }
    const accessByUser: Record<string, any[]> = {};
    for (const acc of accessRes.ok && Array.isArray(accessRes.data) ? accessRes.data : []) {
      if (acc.status !== 'Active') continue;
      if (!accessByUser[acc.user_id]) accessByUser[acc.user_id] = [];
      const app = appsById.get(acc.application_id);
      accessByUser[acc.user_id].push({
        id: acc.id,
        applicationId: acc.application_id,
        name: app?.name || 'Application',
        slug: app?.slug || '',
        accessLevel: acc.access_level,
      });
    }

    const permByUserId = new Map<string, any>();
    for (const p of appPermsRes.ok && Array.isArray(appPermsRes.data) ? appPermsRes.data : []) {
      permByUserId.set(p.user_id, p);
    }

    return res.status(200).json({
      configured: true,
      dataSource: 'Supabase PostgreSQL (platform_users)',
      users: (result.data || []).map((u) => ({
        ...u,
        applications: accessByUser[u.id] || [],
        permissionRecord: permByUserId.get(u.user_id) || null,
      })),
      availableApplications: appsListRes.ok ? appsListRes.data || [] : [],
      total: result.count ?? (result.data?.length || 0),
      page,
      pageSize,
      analytics: {
        registrationTrend: Array.from(regTrendMap.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, count]) => ({ date, count })),
        loginActivityTrend: Array.from(loginTrendMap.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, count]) => ({ date, count })),
        verificationBreakdown: [
          { name: 'Verified', value: verifiedCount },
          { name: 'Pending', value: unverifiedCount },
        ],
        statusBreakdown: Array.from(statusMap.entries()).map(([name, value]) => ({ name, value })),
        industryDistribution: Array.from(industryMap.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .map(([name, value]) => ({ name, value })),
        companyDistribution: Array.from(companyMap.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .map(([name, value]) => ({ name, value })),
      },
    });
  }

  if (req.method === 'PATCH') {
    const {
      targetUserId,
      role: nextRoleRaw,
      accountStatus,
      adminAccess,
      toolsAccess,
      analyticsAccess,
      toolPermissions,
      modelPermissions,
      fullName,
      company,
      jobTitle,
      country,
      industry,
    } = req.body || {};
    if (!targetUserId || typeof targetUserId !== 'string') {
      return res.status(400).json({ error: 'targetUserId is required.' });
    }

    const wantsRoleChange = typeof nextRoleRaw === 'string' && nextRoleRaw.trim().length > 0;
    const wantsAdminAccessChange = typeof adminAccess === 'boolean';
    const requiredPerm = wantsRoleChange || wantsAdminAccessChange ? 'users.promote_admin' : 'users.write';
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

    if (normalizeRole(target.role) === 'SUPER_ADMIN' && guard.role !== 'SUPER_ADMIN') {
      return res.status(403).json({
        error: 'Only SUPER_ADMIN can modify a Super Admin account.',
        code: 'SUPER_ADMIN_REQUIRED',
      });
    }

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

    if (typeof adminAccess === 'boolean') {
      if (guard.role !== 'SUPER_ADMIN') {
        return res.status(403).json({ error: 'Only SUPER_ADMIN can modify admin_access.' });
      }
      patch.admin_access = adminAccess;
    }
    if (typeof toolsAccess === 'boolean') patch.tools_access = toolsAccess;
    if (typeof analyticsAccess === 'boolean') patch.analytics_access = analyticsAccess;
    if (typeof fullName === 'string' && fullName.trim()) patch.full_name = fullName.trim().slice(0, 200);
    if (typeof company === 'string') patch.company = company.trim().slice(0, 200);
    if (typeof jobTitle === 'string') patch.job_title = jobTitle.trim().slice(0, 150);
    if (typeof country === 'string') patch.country = country.trim().slice(0, 100);
    if (typeof industry === 'string') patch.industry = industry.trim().slice(0, 120);

    const hasGranularUpdate = Array.isArray(toolPermissions) || Array.isArray(modelPermissions);

    if (Object.keys(patch).length === 0 && !hasGranularUpdate) {
      return res.status(400).json({ error: 'No valid fields provided to update.' });
    }

    let updateRes: any = null;
    if (Object.keys(patch).length > 0) {
      updateRes = await sbUpdate<any[]>(
        'platform_users',
        `?id=eq.${encodeURIComponent(targetUserId)}`,
        patch
      );
      if (!updateRes.ok) {
        return res.status(updateRes.status).json({ error: updateRes.error || 'Failed to update user.' });
      }
    }

    if (
      typeof adminAccess === 'boolean' ||
      typeof toolsAccess === 'boolean' ||
      typeof analyticsAccess === 'boolean' ||
      hasGranularUpdate
    ) {
      const permPatch: Record<string, any> = {
        granted_by: guard.auth.userId,
        updated_at: new Date().toISOString(),
      };
      if (typeof adminAccess === 'boolean') permPatch.admin_access = adminAccess;
      if (typeof toolsAccess === 'boolean') permPatch.tools_access = toolsAccess;
      if (typeof analyticsAccess === 'boolean') permPatch.analytics_access = analyticsAccess;
      if (Array.isArray(toolPermissions)) permPatch.tool_permissions = toolPermissions;
      if (Array.isArray(modelPermissions)) permPatch.model_permissions = modelPermissions;

      const existingPerm = await sbSelect<any[]>(
        'application_permissions',
        `?user_id=eq.${encodeURIComponent(target.user_id)}&limit=1`
      );
      if (existingPerm.ok && Array.isArray(existingPerm.data) && existingPerm.data.length > 0) {
        await sbUpdate(
          'application_permissions',
          `?user_id=eq.${encodeURIComponent(target.user_id)}`,
          permPatch
        );
      } else {
        await sbInsert('application_permissions', {
          user_id: target.user_id,
          admin_access: typeof adminAccess === 'boolean' ? adminAccess : Boolean(target.admin_access),
          tools_access: typeof toolsAccess === 'boolean' ? toolsAccess : Boolean(target.tools_access),
          analytics_access: typeof analyticsAccess === 'boolean' ? analyticsAccess : Boolean(target.analytics_access),
          ...permPatch,
        });
      }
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

    const nowIso = new Date().toISOString();
    if (wantsRoleChange) {
      await recordActivityEvent({
        tabName: 'Role_Permission_Logs',
        eventType: 'role_changed',
        actorId: guard.auth.userId,
        actorType: 'ADMIN',
        targetEntity: 'platform_users',
        targetRecordId: target.user_id,
        outcome: 'SUCCESS',
        row: [
          `ROL-${Date.now()}`,
          guard.auth.userId,
          target.user_id,
          target.role,
          patch.role || target.role,
          'role_updated',
          nowIso,
          'SUCCESS',
        ],
      }).catch(() => {});
    }
    await recordActivityEvent({
      tabName: 'Admin_Activity_Logs',
      eventType: wantsRoleChange ? 'admin_role_changed' : 'admin_user_status_changed',
      actorId: guard.auth.userId,
      actorType: 'ADMIN',
      targetEntity: 'platform_users',
      targetRecordId: target.user_id,
      outcome: 'SUCCESS',
      row: [
        `ADM-${Date.now()}`,
        guard.auth.userId,
        guard.auth.userId,
        wantsRoleChange ? 'UPDATE_USER_ROLE' : 'UPDATE_USER_STATUS',
        target.user_id,
        'platform_users',
        wantsRoleChange ? target.role : target.account_status,
        wantsRoleChange ? (patch.role || target.role) : (patch.account_status || target.account_status),
        nowIso,
        'SUCCESS',
        '',
      ],
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      user: updateRes?.data?.[0] || target,
    });
  }

  if (req.method === 'POST') {
    const { action } = req.body || {};

    if (action === 'create_admin') {
      const guard = await requirePermission(req, res, 'users.promote_admin');
      if (!guard) return;
      if (guard.role !== 'SUPER_ADMIN') {
        return res.status(403).json({
          error: 'Only SUPER_ADMIN can create or authorize Admin accounts.',
          code: 'SUPER_ADMIN_REQUIRED',
        });
      }

      const {
        userId: newUserId,
        email,
        fullName,
        password,
        role: adminRoleRaw,
        toolsAccess,
        analyticsAccess,
      } = req.body || {};

      const cleanUserId = String(newUserId || '').trim();
      const cleanEmail = String(email || '').trim().toLowerCase();
      const cleanName = String(fullName || '').trim();
      const normalizedAdminRole = normalizeRole(adminRoleRaw || 'ADMIN');

      if (!cleanUserId || !cleanEmail || !cleanName || !password || String(password).length < 10) {
        return res.status(400).json({
          error: 'userId, email, fullName, and a password of at least 10 characters are required.',
        });
      }
      if (!ALL_ROLES.includes(normalizedAdminRole) || normalizedAdminRole === 'USER') {
        return res.status(400).json({ error: 'Valid administrative role is required.' });
      }

      const passwordHash = await hashPasswordSecure(String(password));
      const nowIso = new Date().toISOString();
      const ins = await sbInsert('platform_users', {
        user_id: cleanUserId,
        email: cleanEmail,
        full_name: cleanName,
        role: normalizedAdminRole,
        account_status: 'Active',
        email_verified: true,
        admin_access: true,
        tools_access: Boolean(toolsAccess),
        analytics_access: Boolean(analyticsAccess),
        password_hash: passwordHash,
        auth_provider: 'supabase',
        created_at: nowIso,
        updated_at: nowIso,
      });
      if (!ins.ok) {
        return res.status(ins.status || 400).json({ error: ins.error || 'Unable to create admin account.' });
      }

      await sbInsert('application_permissions', {
        user_id: cleanUserId,
        admin_access: true,
        tools_access: Boolean(toolsAccess),
        analytics_access: Boolean(analyticsAccess),
        granted_by: guard.auth.userId,
      });

      await writeAdminAuditLog({
        eventName: 'SUPER_ADMIN_CREATED_ADMIN',
        actorUserId: guard.auth.userId,
        targetType: 'platform_users',
        targetId: cleanUserId,
        result: 'SUCCESS',
        metadata: {
          role: normalizedAdminRole,
          toolsAccess: Boolean(toolsAccess),
          analyticsAccess: Boolean(analyticsAccess),
        },
      });

      return res.status(201).json({ success: true, userId: cleanUserId, role: normalizedAdminRole });
    }

    const guard = await requirePermission(req, res, 'users.write');
    if (!guard) return;

    const { targetUserId, applicationId, accessLevel } = req.body || {};
    if (!targetUserId || !applicationId) {
      return res.status(400).json({ error: 'targetUserId and applicationId are required.' });
    }

    const existing = await sbSelect<any[]>(
      'user_application_access',
      `?user_id=eq.${encodeURIComponent(targetUserId)}&application_id=eq.${encodeURIComponent(applicationId)}&limit=1`
    );

    if (action === 'revoke_app_access') {
      if (existing.ok && existing.data && existing.data.length > 0) {
        const up = await sbUpdate('user_application_access', `?id=eq.${encodeURIComponent(existing.data[0].id)}`, {
          status: 'Revoked',
        });
        if (!up.ok) return res.status(up.status).json({ error: up.error || 'Failed to revoke access.' });
      }
      await writeAdminAuditLog({
        eventName: 'USER_APP_ACCESS_REVOKED',
        actorUserId: guard.auth.userId,
        targetType: 'user_application_access',
        targetId: `${targetUserId}:${applicationId}`,
        result: 'SUCCESS',
      });
      return res.status(200).json({ success: true });
    }

    const level = ['standard', 'manager', 'admin'].includes(accessLevel) ? accessLevel : 'standard';
    if (existing.ok && existing.data && existing.data.length > 0) {
      const up = await sbUpdate('user_application_access', `?id=eq.${encodeURIComponent(existing.data[0].id)}`, {
        status: 'Active',
        access_level: level,
        granted_by: guard.auth.userId,
      });
      if (!up.ok) return res.status(up.status).json({ error: up.error || 'Failed to update access.' });
    } else {
      const ins = await sbInsert('user_application_access', {
        user_id: targetUserId,
        application_id: applicationId,
        access_level: level,
        status: 'Active',
        granted_by: guard.auth.userId,
      });
      if (!ins.ok) return res.status(ins.status).json({ error: ins.error || 'Failed to grant access.' });
    }

    await writeAdminAuditLog({
      eventName: 'USER_APP_ACCESS_GRANTED',
      actorUserId: guard.auth.userId,
      targetType: 'user_application_access',
      targetId: `${targetUserId}:${applicationId}`,
      result: 'SUCCESS',
      metadata: { accessLevel: level },
    });
    return res.status(200).json({ success: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

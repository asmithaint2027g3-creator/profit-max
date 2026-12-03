import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requirePermission } from '../rbac.js';
import {
  isSupabaseConfigured,
  sbInsert,
  sbSelect,
  sbUpdate,
  writeAdminAuditLog,
} from '../supabase-admin.js';
import { buildDateFilter, getRangeBounds } from './date-range.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!isSupabaseConfigured()) {
    return res.status(200).json({
      configured: false,
      dataSource: 'Supabase PostgreSQL (Not Connected)',
      applications: [],
    });
  }

  if (req.method === 'GET') {
    const guard = await requirePermission(req, res, 'apps.read');
    if (!guard) return;

    const { fromIso, toIso } = getRangeBounds(
      (req.query.range as string) || '30d',
      req.query.from as string | undefined,
      req.query.to as string | undefined
    );
    const df = buildDateFilter(fromIso, toIso);

    const [appsRes, accessRes, calcRes, diagRes, appLogsRes] = await Promise.all([
      sbSelect<any[]>('applications', '?order=created_at.desc'),
      sbSelect<any[]>('user_application_access', '?select=user_id,application_id,status'),
      sbSelect<any[]>('calculator_runs', `?select=calculator_name,created_at&${df}&order=created_at.asc&limit=500`),
      sbSelect<any[]>('diagnostics', `?select=primary_leakage_area,created_at&${df}&order=created_at.asc&limit=500`),
      sbSelect<any[]>('audit_logs', `?select=metadata,created_at&event_category=eq.application_logs&${df}&order=created_at.desc&limit=500`),
    ]);

    if (!appsRes.ok) {
      return res.status(appsRes.status).json({ error: appsRes.error || 'Failed to load applications.' });
    }

    const apps = appsRes.data || [];
    const accessRows = accessRes.ok && Array.isArray(accessRes.data) ? accessRes.data : [];
    const calcRows = calcRes.ok && Array.isArray(calcRes.data) ? calcRes.data : [];
    const diagRows = diagRes.ok && Array.isArray(diagRes.data) ? diagRes.data : [];
    const appLogs = appLogsRes.ok && Array.isArray(appLogsRes.data) ? appLogsRes.data : [];

    const usersPerApp = new Map<string, Set<string>>();
    const uniqueUsers = new Set<string>();
    for (const acc of accessRows) {
      if (acc.status !== 'Active') continue;
      uniqueUsers.add(acc.user_id);
      if (!usersPerApp.has(acc.application_id)) usersPerApp.set(acc.application_id, new Set());
      usersPerApp.get(acc.application_id)!.add(acc.user_id);
    }

    const usagePerApp = new Map<string, { count: number; lastActivity: string | null }>();
    for (const log of appLogs) {
      const appId = log.metadata?.applicationId || log.metadata?.application_id;
      if (!appId) continue;
      const cur = usagePerApp.get(appId) || { count: 0, lastActivity: null };
      cur.count += 1;
      if (!cur.lastActivity || log.created_at > cur.lastActivity) cur.lastActivity = log.created_at;
      usagePerApp.set(appId, cur);
    }

    const calcTrendMap = new Map<string, number>();
    const calcByNameMap = new Map<string, number>();
    for (const c of calcRows) {
      const day = (c.created_at || '').slice(0, 10);
      if (day) calcTrendMap.set(day, (calcTrendMap.get(day) || 0) + 1);
      if (c.calculator_name) {
        calcByNameMap.set(c.calculator_name, (calcByNameMap.get(c.calculator_name) || 0) + 1);
      }
    }

    const diagTrendMap = new Map<string, number>();
    for (const d of diagRows) {
      const day = (d.created_at || '').slice(0, 10);
      if (day) diagTrendMap.set(day, (diagTrendMap.get(day) || 0) + 1);
    }

    const enrichedApps = apps.map((app) => ({
      ...app,
      uniqueUsers: usersPerApp.get(app.id)?.size ?? 0,
      usageCount: usagePerApp.get(app.id)?.count ?? 0,
      lastActivity: usagePerApp.get(app.id)?.lastActivity ?? null,
    }));

    return res.status(200).json({
      configured: true,
      dataSource: 'Supabase PostgreSQL (applications, calculator_runs, diagnostics)',
      applications: enrichedApps,
      summary: {
        totalApplications: apps.length,
        activeApplications: apps.filter((a) => a.status === 'Active').length,
        restrictedApplications: apps.filter((a) => a.access_type === 'Role-Restricted').length,
        uniqueAssignedUsers: uniqueUsers.size,
        calculatorExecutions: calcRows.length,
        diagnosticRuns: diagRows.length,
      },
      charts: {
        calculatorTrend: Array.from(calcTrendMap.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, count]) => ({ date, count })),
        diagnosticTrend: Array.from(diagTrendMap.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, count]) => ({ date, count })),
        topCalculators: Array.from(calcByNameMap.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .map(([name, count]) => ({ name, count })),
      },
    });
  }

  if (req.method === 'POST') {
    const guard = await requirePermission(req, res, 'apps.write');
    if (!guard) return;

    const {
      name,
      slug,
      description,
      category,
      appUrl,
      icon,
      status,
      deploymentStatus,
      accessType,
      publicationStatus,
      allowedRoles,
    } = req.body || {};

    if (!name || !slug || !appUrl) {
      return res.status(400).json({ error: 'name, slug, and appUrl are required.' });
    }

    const cleanSlug = String(slug)
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .slice(0, 100);

    const insertRes = await sbInsert<any[]>('applications', {
      name: String(name).trim(),
      slug: cleanSlug,
      description: String(description || '').trim(),
      category: String(category || 'Enterprise Platform').trim(),
      app_url: String(appUrl).trim(),
      icon: String(icon || 'Layers').trim(),
      status: ['Active', 'Disabled', 'Maintenance'].includes(status) ? status : 'Active',
      deployment_status: ['Verified', 'Staging', 'Unverified'].includes(deploymentStatus)
        ? deploymentStatus
        : 'Unverified',
      access_type: ['Public', 'Authenticated', 'Role-Restricted'].includes(accessType)
        ? accessType
        : 'Role-Restricted',
      publication_status: ['Published', 'Draft', 'Archived'].includes(publicationStatus)
        ? publicationStatus
        : 'Draft',
      allowed_roles: Array.isArray(allowedRoles) ? allowedRoles : ['SUPER_ADMIN', 'ADMIN'],
      created_by: guard.auth.userId,
    });

    if (!insertRes.ok) {
      return res.status(insertRes.status).json({ error: insertRes.error || 'Failed to register application.' });
    }

    await writeAdminAuditLog({
      eventName: 'APPLICATION_REGISTERED',
      actorUserId: guard.auth.userId,
      targetType: 'applications',
      targetId: cleanSlug,
      result: 'SUCCESS',
      metadata: { name, appUrl },
    });

    return res.status(201).json({ success: true, application: insertRes.data?.[0] });
  }

  if (req.method === 'PATCH') {
    const guard = await requirePermission(req, res, 'apps.write');
    if (!guard) return;

    const { id, status, publicationStatus, deploymentStatus, accessType, allowedRoles, description, appUrl } =
      req.body || {};
    if (!id) return res.status(400).json({ error: 'Application id is required.' });

    const patch: Record<string, any> = {};
    if (status && ['Active', 'Disabled', 'Maintenance'].includes(status)) patch.status = status;
    if (publicationStatus && ['Published', 'Draft', 'Archived'].includes(publicationStatus))
      patch.publication_status = publicationStatus;
    if (deploymentStatus && ['Verified', 'Staging', 'Unverified'].includes(deploymentStatus))
      patch.deployment_status = deploymentStatus;
    if (accessType && ['Public', 'Authenticated', 'Role-Restricted'].includes(accessType))
      patch.access_type = accessType;
    if (Array.isArray(allowedRoles)) patch.allowed_roles = allowedRoles;
    if (typeof description === 'string') patch.description = description;
    if (typeof appUrl === 'string') patch.app_url = appUrl;

    const updateRes = await sbUpdate<any[]>('applications', `?id=eq.${encodeURIComponent(id)}`, patch);
    if (!updateRes.ok) {
      return res.status(updateRes.status).json({ error: updateRes.error || 'Failed to update application.' });
    }

    await writeAdminAuditLog({
      eventName: 'APPLICATION_UPDATED',
      actorUserId: guard.auth.userId,
      targetType: 'applications',
      targetId: String(id),
      result: 'SUCCESS',
      metadata: patch,
    });

    return res.status(200).json({ success: true, application: updateRes.data?.[0] });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

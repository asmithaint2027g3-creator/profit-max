import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requirePermission } from '../_lib/rbac.js';
import {
  isSupabaseConfigured,
  sbInsert,
  sbSelect,
  sbUpdate,
  writeAdminAuditLog,
} from '../_lib/supabase-admin.js';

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

    const result = await sbSelect<any[]>('applications', '?order=created_at.desc');
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error || 'Failed to load applications.' });
    }

    return res.status(200).json({
      configured: true,
      dataSource: 'Supabase PostgreSQL (applications)',
      applications: result.data || [],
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

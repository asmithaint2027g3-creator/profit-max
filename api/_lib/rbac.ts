import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, AuthenticatedContext } from './auth-middleware.js';
import { isSupabaseConfigured, sbSelect } from './supabase-admin.js';

export type PlatformRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'OPERATIONS_MANAGER'
  | 'SALES_MANAGER'
  | 'CONTENT_MANAGER'
  | 'ANALYST'
  | 'USER';

export type Permission =
  | 'admin.access'
  | 'users.read'
  | 'users.write'
  | 'users.promote_admin'
  | 'apps.read'
  | 'apps.write'
  | 'leads.read'
  | 'leads.write'
  | 'enquiries.read'
  | 'enquiries.write'
  | 'analytics.read'
  | 'content.read'
  | 'content.write'
  | 'roles.read'
  | 'roles.write'
  | 'integrations.read'
  | 'audit.read'
  | 'settings.read'
  | 'settings.write';

export const ALL_ROLES: PlatformRole[] = [
  'SUPER_ADMIN',
  'ADMIN',
  'OPERATIONS_MANAGER',
  'SALES_MANAGER',
  'CONTENT_MANAGER',
  'ANALYST',
  'USER',
];

export const ROLE_PERMISSION_DEFAULTS: Record<PlatformRole, Permission[]> = {
  SUPER_ADMIN: [
    'admin.access',
    'users.read',
    'users.write',
    'users.promote_admin',
    'apps.read',
    'apps.write',
    'leads.read',
    'leads.write',
    'enquiries.read',
    'enquiries.write',
    'analytics.read',
    'content.read',
    'content.write',
    'roles.read',
    'roles.write',
    'integrations.read',
    'audit.read',
    'settings.read',
    'settings.write',
  ],
  ADMIN: [
    'admin.access',
    'users.read',
    'users.write',
    'apps.read',
    'apps.write',
    'leads.read',
    'leads.write',
    'enquiries.read',
    'enquiries.write',
    'analytics.read',
    'content.read',
    'content.write',
    'integrations.read',
    'audit.read',
  ],
  OPERATIONS_MANAGER: [
    'admin.access',
    'apps.read',
    'apps.write',
    'analytics.read',
    'integrations.read',
    'audit.read',
  ],
  SALES_MANAGER: [
    'admin.access',
    'leads.read',
    'leads.write',
    'enquiries.read',
    'enquiries.write',
    'analytics.read',
  ],
  CONTENT_MANAGER: [
    'admin.access',
    'content.read',
    'content.write',
  ],
  ANALYST: [
    'admin.access',
    'analytics.read',
    'leads.read',
    'enquiries.read',
    'apps.read',
  ],
  USER: [],
};

export function normalizeRole(raw?: string | null): PlatformRole {
  const upper = (raw || 'USER').trim().toUpperCase();
  if ((ALL_ROLES as string[]).includes(upper)) {
    return upper as PlatformRole;
  }
  return 'USER';
}

export function hasPermission(role: PlatformRole, permission: Permission): boolean {
  return ROLE_PERMISSION_DEFAULTS[role]?.includes(permission) ?? false;
}

export function getRedirectPathForRole(role: PlatformRole): string {
  return hasPermission(role, 'admin.access') ? '/admin' : '/workspace';
}

export async function resolveAuthoritativeRole(auth: AuthenticatedContext): Promise<PlatformRole> {
  // Always verify authoritative role from Supabase platform_users when configured
  if (isSupabaseConfigured()) {
    const res = await sbSelect<Array<{ role: string; account_status: string }>>(
      'platform_users',
      `?user_id=eq.${encodeURIComponent(auth.userId)}&select=role,account_status&limit=1`
    );
    if (res.ok && res.data && res.data.length > 0) {
      const record = res.data[0];
      if (record.account_status !== 'Active') {
        return 'USER';
      }
      return normalizeRole(record.role);
    }
  }
  return normalizeRole(auth.session.role || auth.role || auth.claims.role);
}

export async function requirePermission(
  req: VercelRequest,
  res: VercelResponse,
  permission: Permission
): Promise<{ auth: AuthenticatedContext; role: PlatformRole } | null> {
  const authRes = await authenticateRequest(req);
  if ('error' in authRes) {
    res.status(authRes.status).json({
      error: authRes.error,
      code: authRes.code,
    });
    return null;
  }

  const role = await resolveAuthoritativeRole(authRes.context);
  if (!hasPermission(role, permission)) {
    res.status(403).json({
      error: 'Forbidden: insufficient administrative permissions.',
      code: 'FORBIDDEN_INSUFFICIENT_ROLE',
      requiredPermission: permission,
      role,
    });
    return null;
  }

  return { auth: authRes.context, role };
}

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, AuthenticatedContext } from './auth-middleware.js';
import { isSupabaseConfigured, sbSelect } from './supabase-admin.js';
import { normalizeRole, PlatformRole } from './rbac.js';

export interface AppEntitlements {
  adminAccess: boolean;
  toolsAccess: boolean;
  analyticsAccess: boolean;
}

export type RequiredApp = 'admin' | 'tools' | 'analytics';

export function deriveDefaultEntitlementsForRole(role: PlatformRole): AppEntitlements {
  if (
    role === 'SUPER_ADMIN' ||
    role === 'ADMIN' ||
    role === 'OPERATIONS_MANAGER' ||
    role === 'SALES_MANAGER' ||
    role === 'CONTENT_MANAGER' ||
    role === 'ANALYST'
  ) {
    return { adminAccess: true, toolsAccess: false, analyticsAccess: false };
  }
  return { adminAccess: false, toolsAccess: false, analyticsAccess: false };
}

export async function getUserEntitlements(
  userId: string,
  role: PlatformRole
): Promise<AppEntitlements> {
  const defaults = deriveDefaultEntitlementsForRole(role);
  if (!isSupabaseConfigured()) {
    return defaults;
  }

  const [permRes, userRes] = await Promise.all([
    sbSelect<any[]>('application_permissions', `?user_id=eq.${encodeURIComponent(userId)}&limit=1`),
    sbSelect<any[]>('platform_users', `?user_id=eq.${encodeURIComponent(userId)}&select=admin_access,tools_access,analytics_access,account_status&limit=1`),
  ]);

  const permRow = Array.isArray(permRes.data) && permRes.data[0] ? permRes.data[0] : null;
  const userRow = Array.isArray(userRes.data) && userRes.data[0] ? userRes.data[0] : null;

  if (userRow && userRow.account_status && userRow.account_status !== 'Active') {
    return { adminAccess: false, toolsAccess: false, analyticsAccess: false };
  }

  if (permRow) {
    return {
      adminAccess: role === 'SUPER_ADMIN' ? true : Boolean(permRow.admin_access),
      toolsAccess: Boolean(permRow.tools_access),
      analyticsAccess: Boolean(permRow.analytics_access),
    };
  }

  if (userRow) {
    return {
      adminAccess: role === 'SUPER_ADMIN' ? true : Boolean(userRow.admin_access),
      toolsAccess: Boolean(userRow.tools_access),
      analyticsAccess: Boolean(userRow.analytics_access),
    };
  }

  return defaults;
}

export function hasEntitlement(entitlements: AppEntitlements, app: RequiredApp): boolean {
  if (app === 'admin') return entitlements.adminAccess;
  if (app === 'tools') return entitlements.toolsAccess;
  if (app === 'analytics') return entitlements.analyticsAccess;
  return false;
}

export async function requireAppEntitlement(
  req: VercelRequest,
  res: VercelResponse,
  app: RequiredApp
): Promise<{ auth: AuthenticatedContext; role: PlatformRole; entitlements: AppEntitlements } | null> {
  const auth = await authenticateRequest(req);
  if ('error' in auth) {
    res.status(auth.status).json({ error: auth.error, code: auth.code });
    return null;
  }

  const role = normalizeRole(auth.context.role);
  const entitlements = await getUserEntitlements(auth.context.userId, role);

  if (!hasEntitlement(entitlements, app)) {
    res.status(403).json({
      error: `Access denied: ${app} application permission is required.`,
      code: 'APP_ENTITLEMENT_REQUIRED',
      requiredApp: app,
    });
    return null;
  }

  return { auth: auth.context, role, entitlements };
}

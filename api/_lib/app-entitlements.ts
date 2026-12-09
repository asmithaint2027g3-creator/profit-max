import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, AuthenticatedContext } from './auth-middleware.js';
import { AppClientId, DEFAULT_APP_URLS } from './app-urls.js';
import { isSupabaseConfigured, sbSelect } from './supabase-admin.js';
import { normalizeRole, PlatformRole } from './rbac.js';

export interface AppEntitlements {
  adminAccess: boolean;
  toolsAccess: boolean;
  analyticsAccess: boolean;
}

export type RequiredApp = 'admin' | 'tools' | 'analytics' | 'customer';

export function deriveDefaultEntitlementsForRole(role: PlatformRole): AppEntitlements {
  if (role === 'SUPER_ADMIN') {
    return { adminAccess: true, toolsAccess: false, analyticsAccess: false };
  }
  return { adminAccess: false, toolsAccess: false, analyticsAccess: false };
}

export function resolveEntitlementsFromRows(params: {
  role: PlatformRole;
  permRow: Record<string, any> | null;
  userRow: Record<string, any> | null;
}): AppEntitlements {
  const { role, permRow, userRow } = params;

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

  return deriveDefaultEntitlementsForRole(role);
}

export async function getUserEntitlements(
  userId: string,
  role: PlatformRole
): Promise<AppEntitlements> {
  if (!isSupabaseConfigured()) {
    return deriveDefaultEntitlementsForRole(role);
  }

  const [permRes, userRes] = await Promise.all([
    sbSelect<any[]>('application_permissions', `?user_id=eq.${encodeURIComponent(userId)}&limit=1`),
    sbSelect<any[]>('platform_users', `?user_id=eq.${encodeURIComponent(userId)}&select=admin_access,tools_access,analytics_access,account_status&limit=1`),
  ]);

  const permRow = permRes.ok && Array.isArray(permRes.data) && permRes.data[0] ? permRes.data[0] : null;
  const userRow = userRes.ok && Array.isArray(userRes.data) && userRes.data[0] ? userRes.data[0] : null;

  return resolveEntitlementsFromRows({ role, permRow, userRow });
}

export function hasEntitlement(entitlements: AppEntitlements, app: RequiredApp): boolean {
  if (app === 'admin') return entitlements.adminAccess;
  if (app === 'tools') return entitlements.toolsAccess;
  if (app === 'analytics') return entitlements.analyticsAccess;
  if (app === 'customer') return entitlements.toolsAccess || entitlements.analyticsAccess;
  return false;
}

export interface PostLoginDestination {
  targetType: 'external_app' | 'launcher' | 'access_denied';
  clientId: AppClientId;
  url: string;
}

export function resolvePostLoginDestination(
  role: PlatformRole,
  entitlements: AppEntitlements,
  appUrls: Record<AppClientId, string> = DEFAULT_APP_URLS,
  requestedApp?: AppClientId | 'tools' | 'analytics' | null
): PostLoginDestination {
  const isAdminRole =
    role === 'SUPER_ADMIN' ||
    role === 'ADMIN' ||
    role === 'OPERATIONS_MANAGER' ||
    role === 'SALES_MANAGER' ||
    role === 'CONTENT_MANAGER' ||
    role === 'ANALYST';

  // Honor explicit module requests inside the Unified Customer Application
  if (requestedApp === 'tools') {
    if (entitlements.toolsAccess) {
      return { targetType: 'external_app', clientId: 'customer', url: `${appUrls.customer}/tools` };
    }
    return { targetType: 'access_denied', clientId: 'customer', url: '/workspace?denied=tools' };
  }
  if (requestedApp === 'analytics') {
    if (entitlements.analyticsAccess) {
      return { targetType: 'external_app', clientId: 'customer', url: `${appUrls.customer}/analytics` };
    }
    return { targetType: 'access_denied', clientId: 'customer', url: '/workspace?denied=analytics' };
  }
  if (requestedApp === 'customer') {
    if (entitlements.toolsAccess || entitlements.analyticsAccess) {
      return { targetType: 'external_app', clientId: 'customer', url: appUrls.customer };
    }
    return { targetType: 'access_denied', clientId: 'customer', url: '/workspace?denied=customer' };
  }

  if (isAdminRole && entitlements.adminAccess) {
    return { targetType: 'external_app', clientId: 'admin', url: appUrls.admin };
  }
  if (entitlements.toolsAccess || entitlements.analyticsAccess) {
    return { targetType: 'external_app', clientId: 'customer', url: appUrls.customer };
  }
  return { targetType: 'access_denied', clientId: 'digital_presence', url: '/workspace' };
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

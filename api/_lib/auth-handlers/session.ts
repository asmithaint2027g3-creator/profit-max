import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest } from '../auth-middleware.js';
import { updateRedisSessionActivity } from '../redis.js';
import {
  getRedirectPathForRole,
  ROLE_PERMISSION_DEFAULTS,
  resolveAuthoritativeRole,
} from '../rbac.js';
import { applyCorsHeaders, DEFAULT_APP_URLS } from '../app-urls.js';
import { getUserEntitlements, resolvePostLoginDestination } from '../app-entitlements.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCorsHeaders(req, res, 'GET, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const auth = await authenticateRequest(req);
  if ('error' in auth) {
    return res.status(auth.status).json({
      authenticated: false,
      error: auth.error,
      code: auth.code,
    });
  }

  const { context } = auth;
  const role = await resolveAuthoritativeRole(context);
  const entitlements = await getUserEntitlements(context.userId, role);
  const postLoginDestination = resolvePostLoginDestination(role, entitlements, DEFAULT_APP_URLS);
  const redirectTo = postLoginDestination.url;
  const permissions = ROLE_PERMISSION_DEFAULTS[role] || [];
  const now = new Date().toISOString();

  updateRedisSessionActivity(context.sessionId, now).catch(() => {});

  return res.status(200).json({
    authenticated: true,
    redirectTo,
    postLoginDestination,
    permissions,
    entitlements,
    appUrls: DEFAULT_APP_URLS,
    user: {
      userId: context.userId,
      email: context.email || context.session.user_email,
      role,
      accountStatus: 'Active',
    },
    session: {
      sessionId: context.sessionId,
      createdAt: context.session.created_at,
      expiresAt: context.session.expires_at,
      lastActive: now,
      status: context.session.status,
    },
  });
}

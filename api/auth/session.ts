import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest } from '../_lib/auth-middleware.js';
import { updateRedisSessionActivity } from '../_lib/redis.js';
import {
  getRedirectPathForRole,
  ROLE_PERMISSION_DEFAULTS,
  resolveAuthoritativeRole,
} from '../_lib/rbac.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-Token');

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
  const redirectTo = getRedirectPathForRole(role);
  const permissions = ROLE_PERMISSION_DEFAULTS[role] || [];
  const now = new Date().toISOString();

  updateRedisSessionActivity(context.sessionId, now).catch(() => {});

  return res.status(200).json({
    authenticated: true,
    redirectTo,
    permissions,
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

import type { VercelRequest, VercelResponse } from '@vercel/node';
import loginHandler from './_lib/auth-handlers/login.js';
import logoutHandler from './_lib/auth-handlers/logout.js';
import sessionHandler from './_lib/auth-handlers/session.js';
import testConnectionHandler from './_lib/auth-handlers/test-connection.js';
import registerHandler from './_lib/auth-handlers/register.js';
import authorizeHandler from './_lib/auth-handlers/authorize.js';
import tokenHandler from './_lib/auth-handlers/token.js';

type RouteHandler = (req: VercelRequest, res: VercelResponse) => Promise<unknown> | unknown;

const AUTH_ROUTES: Record<string, RouteHandler> = {
  login: loginHandler,
  logout: logoutHandler,
  session: sessionHandler,
  'test-connection': testConnectionHandler,
  register: registerHandler,
  authorize: authorizeHandler,
  token: tokenHandler,
};

function resolveAuthRoute(req: VercelRequest): string {
  const queryRoute = req.query?.route;
  if (typeof queryRoute === 'string' && queryRoute.trim()) {
    return queryRoute.replace(/^\/+|\/+$/g, '').split('/')[0];
  }
  if (Array.isArray(queryRoute) && queryRoute.length > 0) {
    return String(queryRoute[0]).replace(/^\/+|\/+$/g, '');
  }
  const urlPath = (req.url || '').split('?')[0];
  const match = urlPath.match(/^\/api\/auth\/([^/?#]+)/);
  return match ? match[1] : '';
}

/**
 * Unified Auth API router (consolidates /api/auth/* into a single Vercel
 * serverless function to stay well under the 12-function Hobby plan limit).
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const route = resolveAuthRoute(req);
  const target = AUTH_ROUTES[route];
  if (!target) {
    return res.status(404).json({
      error: `Auth API route not found: ${route || '(empty)'}`,
      code: 'AUTH_ROUTE_NOT_FOUND',
    });
  }
  return target(req, res);
}

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCorsHeaders } from './_lib/app-urls.js';
import overviewHandler from './_lib/admin-handlers/overview.js';
import usersHandler from './_lib/admin-handlers/users.js';
import applicationsHandler from './_lib/admin-handlers/applications.js';
import leadsHandler from './_lib/admin-handlers/leads.js';
import governanceHandler from './_lib/admin-handlers/governance.js';
import bootstrapHandler from './_lib/admin-handlers/bootstrap.js';
import linkedinGrowthHandler from './_lib/admin-handlers/linkedin-growth.js';
import analyticsHandler from './_lib/admin-handlers/analytics.js';
import contentHandler from './_lib/admin-handlers/content.js';

type RouteHandler = (req: VercelRequest, res: VercelResponse) => Promise<unknown> | unknown;

const ADMIN_ROUTES: Record<string, RouteHandler> = {
  overview: overviewHandler,
  users: usersHandler,
  applications: applicationsHandler,
  leads: leadsHandler,
  governance: governanceHandler,
  bootstrap: bootstrapHandler,
  'linkedin-growth': linkedinGrowthHandler,
  analytics: analyticsHandler,
  content: contentHandler,
};

function resolveAdminRoute(req: VercelRequest): string {
  const queryRoute = req.query?.route;
  if (typeof queryRoute === 'string' && queryRoute.trim()) {
    return queryRoute.replace(/^\/+|\/+$/g, '').split('/')[0];
  }
  if (Array.isArray(queryRoute) && queryRoute.length > 0) {
    return String(queryRoute[0]).replace(/^\/+|\/+$/g, '');
  }
  const urlPath = (req.url || '').split('?')[0];
  const match = urlPath.match(/^\/api\/admin\/([^/?#]+)/);
  return match ? match[1] : '';
}

/**
 * Unified Admin API router (consolidates /api/admin/* into a single Vercel
 * serverless function to stay within the Hobby plan 12-function limit).
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCorsHeaders(req, res, 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const route = resolveAdminRoute(req);
  const target = ADMIN_ROUTES[route];
  if (!target) {
    return res.status(404).json({
      error: `Admin API route not found: ${route || '(empty)'}`,
      code: 'ADMIN_ROUTE_NOT_FOUND',
    });
  }
  return target(req, res);
}

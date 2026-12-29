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
import {
  jiraCallbackAdminHandler,
  jiraWebhookHandler,
  workflowAdminHandler,
} from './_lib/admin-handlers/workflow.js';
import { profitPoolMonitorAdminHandler } from './_lib/admin-handlers/profitPoolMonitor.js';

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
  workflow: workflowAdminHandler,
  'profit-pool-monitor': profitPoolMonitorAdminHandler,
  'jira-callback': jiraCallbackAdminHandler,
  'jira-webhook': jiraWebhookHandler,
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

export const config = {
  api: {
    bodyParser: false,
  },
};

async function ensureRawAndParsedBody(req: VercelRequest): Promise<void> {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return;
  if (Buffer.isBuffer((req as any).rawBody)) return;
  if (typeof req.body === 'string') {
    (req as any).rawBody = Buffer.from(req.body, 'utf8');
    try {
      req.body = JSON.parse(req.body);
    } catch {
      // Leave string body if non-JSON
    }
    return;
  }
  if (Buffer.isBuffer(req.body)) {
    (req as any).rawBody = req.body;
    try {
      req.body = JSON.parse(req.body.toString('utf8'));
    } catch {
      // Leave buffer
    }
    return;
  }
  if (req.body && typeof req.body === 'object') {
    return;
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const rawBuffer = Buffer.concat(chunks);
  (req as any).rawBody = rawBuffer;
  if (rawBuffer.length > 0) {
    const contentType = String(req.headers['content-type'] || '').toLowerCase();
    if (contentType.includes('application/json') || rawBuffer.toString('utf8').trimStart().startsWith('{')) {
      try {
        req.body = JSON.parse(rawBuffer.toString('utf8'));
      } catch {
        req.body = undefined;
      }
    }
  }
}

/**
 * Unified Admin API router (consolidates /api/admin/* into a single Vercel
 * serverless function to stay within the Hobby plan 12-function limit).
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCorsHeaders(req, res, 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  await ensureRawAndParsedBody(req);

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

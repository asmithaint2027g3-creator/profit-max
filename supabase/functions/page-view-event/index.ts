// ProfitMachines Edge Function: page-view-event
// Endpoint: /functions/v1/page-view-event
// Target: public.audit_logs (Category: TRAFFIC, Event: page_view)

import { handleCors } from '../_shared/cors.ts';
import { jsonError, jsonSuccess } from '../_shared/response.ts';
import { sanitizeOptionalString, sanitizeString } from '../_shared/validator.ts';
import { getSupabaseServiceClient } from '../_shared/supabaseClient.ts';
import { checkRateLimit } from '../_shared/rateLimit.ts';
import { extractClientIp, extractUserAgent, writeAuditLog } from '../_shared/audit.ts';

export async function handler(req: Request): Promise<Response> {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== 'POST') {
    return jsonError('Method Not Allowed: Expected POST', 405);
  }

  const clientIp = extractClientIp(req);
  const userAgent = extractUserAgent(req);

  const rateCheck = checkRateLimit(`page-view:${clientIp || 'unknown'}`, 120, 60000);
  if (!rateCheck.allowed) {
    return jsonError('Rate limit exceeded. Please try again shortly.', 429);
  }

  let body: Record<string, unknown> = {};
  try {
    const rawBody = await req.text();
    if (rawBody.trim()) body = JSON.parse(rawBody);
  } catch {
    return jsonError('Invalid JSON payload in request body', 400);
  }

  const path = sanitizeString(body.path || body.pathname || '/', 500);
  const url = sanitizeOptionalString(body.url || body.href, 1000);
  const referrer = sanitizeOptionalString(body.referrer, 1000);
  const title = sanitizeOptionalString(body.title, 255);
  const visitorId = sanitizeOptionalString(body.visitor_id, 64);
  const sessionId = sanitizeOptionalString(body.session_id, 64);
  const durationMs = typeof body.duration_ms === 'number' ? body.duration_ms : null;

  const supabase = getSupabaseServiceClient();

  const auditResult = await writeAuditLog(supabase, {
    event_name: 'page_view',
    event_category: 'TRAFFIC',
    ip_address: clientIp,
    geo_country: sanitizeOptionalString(body.geo_country, 100),
    geo_city: sanitizeOptionalString(body.geo_city, 100),
    user_agent: userAgent,
    metadata: {
      path,
      url,
      referrer,
      title,
      visitor_id: visitorId,
      session_id: sessionId,
      duration_ms: durationMs,
      screen_resolution: sanitizeOptionalString(body.screen_resolution, 50),
      viewport_size: sanitizeOptionalString(body.viewport_size, 50),
    },
  });

  if (!auditResult.success) {
    return jsonError(auditResult.error || 'Failed to record page view event', 500);
  }

  return jsonSuccess(
    {
      success: true,
      event_id: auditResult.id,
      event_name: 'page_view',
    },
    201
  );
}

if (typeof Deno !== 'undefined' && typeof Deno.serve === 'function') {
  Deno.serve(handler);
}

// ProfitMachines Edge Function: session-event
// Endpoint: /functions/v1/session-event
// Target: public.audit_logs (Category: SESSION, Event: session_start | session_end)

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

  const rateCheck = checkRateLimit(`session-event:${clientIp || 'unknown'}`, 60, 60000);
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

  const rawEventName = sanitizeString(body.event_name || body.type || 'session_start', 50).toLowerCase();
  const eventName = ['session_start', 'session_end', 'session_heartbeat'].includes(rawEventName)
    ? rawEventName
    : 'session_start';

  const sessionId = sanitizeString(body.session_id, 64);
  const visitorId = sanitizeOptionalString(body.visitor_id, 64);

  if (!sessionId) {
    return jsonError('Validation error: session_id is required', 400);
  }

  const durationSeconds = typeof body.duration_seconds === 'number' ? body.duration_seconds : null;
  const pageViewsCount = typeof body.page_views_count === 'number' ? body.page_views_count : null;
  const initialLanding = sanitizeOptionalString(body.initial_landing || body.landing_page, 500);

  const supabase = getSupabaseServiceClient();

  // Strict Secret Exclusion: Sanitizer in audit module removes JWT/tokens/secrets automatically
  const auditResult = await writeAuditLog(supabase, {
    event_name: eventName,
    event_category: 'SESSION',
    ip_address: clientIp,
    geo_country: sanitizeOptionalString(body.geo_country, 100),
    geo_city: sanitizeOptionalString(body.geo_city, 100),
    user_agent: userAgent,
    metadata: {
      session_id: sessionId,
      visitor_id: visitorId,
      initial_landing: initialLanding,
      duration_seconds: durationSeconds,
      page_views_count: pageViewsCount,
      referrer: sanitizeOptionalString(body.referrer, 1000),
      utm_source: sanitizeOptionalString(body.utm_source, 100),
      utm_medium: sanitizeOptionalString(body.utm_medium, 100),
      utm_campaign: sanitizeOptionalString(body.utm_campaign, 100),
    },
  });

  if (!auditResult.success) {
    return jsonError(auditResult.error || 'Failed to record session event', 500);
  }

  return jsonSuccess(
    {
      success: true,
      event_id: auditResult.id,
      event_name: eventName,
      session_id: sessionId,
    },
    201
  );
}

if (typeof Deno !== 'undefined' && typeof Deno.serve === 'function') {
  Deno.serve(handler);
}

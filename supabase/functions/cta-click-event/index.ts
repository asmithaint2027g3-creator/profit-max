// ProfitMachines Edge Function: cta-click-event
// Endpoint: /functions/v1/cta-click-event
// Target: public.audit_logs (Category: INTERACTION, Event: cta_click)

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

  const rateCheck = checkRateLimit(`cta-click:${clientIp || 'unknown'}`, 120, 60000);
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

  const ctaId = sanitizeString(body.cta_id || body.button_id || 'unknown_cta', 100);
  const ctaText = sanitizeOptionalString(body.cta_text || body.text || body.label, 255);
  const targetUrl = sanitizeOptionalString(body.target_url || body.destination, 1000);
  const pageUrl = sanitizeOptionalString(body.page_url || body.current_url, 1000);
  const visitorId = sanitizeOptionalString(body.visitor_id, 64);
  const sessionId = sanitizeOptionalString(body.session_id, 64);

  const supabase = getSupabaseServiceClient();

  const auditResult = await writeAuditLog(supabase, {
    event_name: 'cta_click',
    event_category: 'INTERACTION',
    ip_address: clientIp,
    geo_country: sanitizeOptionalString(body.geo_country, 100),
    geo_city: sanitizeOptionalString(body.geo_city, 100),
    user_agent: userAgent,
    metadata: {
      cta_id: ctaId,
      cta_text: ctaText,
      target_url: targetUrl,
      page_url: pageUrl,
      visitor_id: visitorId,
      session_id: sessionId,
      section: sanitizeOptionalString(body.section, 100),
      placement: sanitizeOptionalString(body.placement, 100),
    },
  });

  if (!auditResult.success) {
    return jsonError(auditResult.error || 'Failed to record CTA click event', 500);
  }

  return jsonSuccess(
    {
      success: true,
      event_id: auditResult.id,
      event_name: 'cta_click',
      cta_id: ctaId,
    },
    201
  );
}

if (typeof Deno !== 'undefined' && typeof Deno.serve === 'function') {
  Deno.serve(handler);
}

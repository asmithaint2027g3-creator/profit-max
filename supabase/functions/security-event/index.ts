// ProfitMachines Edge Function: security-event
// Endpoint: /functions/v1/security-event
// Target: public.audit_logs (Category: SECURITY, Event: security_event | registration_rejected)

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

  const rateCheck = checkRateLimit(`security-event:${clientIp || 'unknown'}`, 40, 60000);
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

  const rawEventName = sanitizeString(body.event_name || body.type || 'security_event', 100);
  const reason = sanitizeString(body.reason || body.description || 'Unspecified security trigger', 500);
  const identifierAttempted = sanitizeOptionalString(body.email || body.username || body.identifier, 255);
  const severity = sanitizeString(body.severity || 'WARN', 20).toUpperCase();

  const supabase = getSupabaseServiceClient();

  // Audit sanitizer guarantees all passwords, OTPs, hashes and JWTs are stripped or replaced with [REDACTED]
  const auditResult = await writeAuditLog(supabase, {
    event_name: rawEventName,
    event_category: 'SECURITY',
    ip_address: clientIp,
    geo_country: sanitizeOptionalString(body.geo_country, 100),
    geo_city: sanitizeOptionalString(body.geo_city, 100),
    user_agent: userAgent,
    metadata: {
      reason,
      severity,
      attempted_identifier: identifierAttempted ? identifierAttempted.slice(0, 100) : null,
      visitor_id: sanitizeOptionalString(body.visitor_id, 64),
      session_id: sanitizeOptionalString(body.session_id, 64),
      details: typeof body.details === 'object' && body.details !== null ? body.details : {},
    },
  });

  if (!auditResult.success) {
    return jsonError(auditResult.error || 'Failed to record security event', 500);
  }

  return jsonSuccess(
    {
      success: true,
      event_id: auditResult.id,
      event_name: rawEventName,
      severity,
    },
    201
  );
}

if (typeof Deno !== 'undefined' && typeof Deno.serve === 'function') {
  Deno.serve(handler);
}

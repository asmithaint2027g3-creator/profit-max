// ProfitMachines Edge Function: chatbot-inquiry
// Endpoint: /functions/v1/chatbot-inquiry
// Target: public.leads (as inbound_lead with source=ChatBot) or public.audit_logs

import { handleCors } from '../_shared/cors.ts';
import { jsonError, jsonSuccess } from '../_shared/response.ts';
import {
  generateSubmissionId,
  isValidEmail,
  isValidSubmissionId,
  sanitizeOptionalString,
  sanitizeString,
} from '../_shared/validator.ts';
import { getSupabaseServiceClient } from '../_shared/supabaseClient.ts';
import { verifyHmacSignature } from '../_shared/hmac.ts';
import { executeIntakeSubmission } from '../_shared/idempotency.ts';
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

  const rateCheck = checkRateLimit(`chatbot:${clientIp || 'unknown'}`, 40, 60000);
  if (!rateCheck.allowed) {
    return jsonError('Rate limit exceeded. Please try again shortly.', 429);
  }

  let rawBody: string;
  let body: Record<string, unknown>;
  try {
    rawBody = await req.text();
    body = JSON.parse(rawBody);
  } catch {
    return jsonError('Invalid JSON payload in request body', 400);
  }

  const supabase = getSupabaseServiceClient();

  const hmacResult = await verifyHmacSignature(req, rawBody, supabase);
  if (!hmacResult.valid) {
    return jsonError(hmacResult.error || 'HMAC verification failed', hmacResult.status);
  }

  const leadInput = (body.lead || body) as Record<string, unknown>;
  const fullName = sanitizeString(leadInput.full_name || leadInput.name, 255);
  const email = sanitizeString(leadInput.email, 255).toLowerCase();
  const message = sanitizeString(leadInput.message || body.query || body.prompt || body.message, 2000);
  const visitorId = sanitizeOptionalString(leadInput.visitor_id || body.visitor_id, 64);
  const sessionId = sanitizeOptionalString(leadInput.session_id || body.session_id, 64);

  // Branch A: Lead captured through chatbot (full_name and valid email provided)
  if (fullName && email && isValidEmail(email)) {
    let submissionId = (body.submission_id || leadInput.submission_id) as string | undefined;
    if (submissionId) {
      if (!isValidSubmissionId(submissionId)) {
        return jsonError('Invalid submission_id format (must match ^[A-Za-z0-9_-]{1,64}$)', 400);
      }
    } else {
      submissionId = generateSubmissionId('chat');
    }

    const companyInput = (body.company || {}) as Record<string, unknown>;
    const intakePayload = {
      submission_type: 'inbound_lead',
      company: {
        name: sanitizeOptionalString(companyInput.name || leadInput.company, 255),
        domain: sanitizeOptionalString(companyInput.domain || leadInput.domain, 255),
      },
      lead: {
        full_name: fullName,
        email,
        phone: sanitizeOptionalString(leadInput.phone, 50),
        designation: sanitizeOptionalString(leadInput.designation, 100),
        visitor_id: visitorId,
        session_id: sessionId,
        ip_address: clientIp,
        user_agent: userAgent,
        source: 'ChatBot Lead Intake',
        utm_source: sanitizeOptionalString(leadInput.utm_source || body.utm_source, 100),
        utm_medium: sanitizeOptionalString(leadInput.utm_medium || body.utm_medium, 100),
        utm_campaign: sanitizeOptionalString(leadInput.utm_campaign || body.utm_campaign, 100),
        message: message || 'Inquiry initiated via ChatBot',
      },
    };

    const result = await executeIntakeSubmission(supabase, submissionId, 'leads', intakePayload);

    if (!result.success) {
      return jsonError(result.error || 'Chatbot lead processing failed', 400, {
        status: result.status,
        submission_id: submissionId,
      });
    }

    return jsonSuccess(
      {
        success: true,
        type: 'lead_captured',
        status: result.status,
        replayed: result.replayed || false,
        submission_id: submissionId,
        record_id: result.record_id,
        data: result.data,
      },
      result.replayed ? 200 : 201
    );
  }

  // Branch B: Anonymous Chatbot Interaction / Query
  const auditResult = await writeAuditLog(supabase, {
    event_name: 'chatbot_interaction',
    event_category: 'ENGAGEMENT',
    ip_address: clientIp,
    user_agent: userAgent,
    metadata: {
      visitor_id: visitorId,
      session_id: sessionId,
      query_snippet: message ? message.slice(0, 500) : null,
      intent: sanitizeOptionalString(body.intent, 100),
      duration_ms: typeof body.duration_ms === 'number' ? body.duration_ms : null,
    },
  });

  return jsonSuccess(
    {
      success: true,
      type: 'interaction_logged',
      status: 'LOGGED',
      audit_id: auditResult.id,
    },
    200
  );
}

if (typeof Deno !== 'undefined' && typeof Deno.serve === 'function') {
  Deno.serve(handler);
}

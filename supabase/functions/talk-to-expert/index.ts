// ProfitMachines Edge Function: talk-to-expert
// Endpoint: /functions/v1/talk-to-expert
// Target: public.leads & public.consultations (submission_type: expert_consulting) via M5 RPC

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
import { extractClientIp, extractUserAgent } from '../_shared/audit.ts';

export async function handler(req: Request): Promise<Response> {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== 'POST') {
    return jsonError('Method Not Allowed: Expected POST', 405);
  }

  const clientIp = extractClientIp(req);
  const userAgent = extractUserAgent(req);

  const rateCheck = checkRateLimit(`talk-to-expert:${clientIp || 'unknown'}`, 20, 60000);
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

  const leadInput = (body.lead || body) as Record<string, unknown>;
  const expertInput = (body.consultation || body.expert || body) as Record<string, unknown>;

  // Mandatory Affirmative Consent Guard (Evaluated prior to DB calls)
  const consentGiven =
    expertInput.consent_given === true ||
    body.consent_given === true ||
    expertInput.consentGiven === true;
  if (!consentGiven) {
    return jsonError(
      'Consent violation: Expert advisory requests require explicit affirmative consent (consent_given: true).',
      400
    );
  }

  const fullName = sanitizeString(leadInput.full_name || leadInput.name, 255);
  const email = sanitizeString(leadInput.email, 255).toLowerCase();

  if (!fullName) {
    return jsonError('Validation error: full_name is required', 400);
  }
  if (!email || !isValidEmail(email)) {
    return jsonError('Validation error: A valid email address is required', 400);
  }

  const supabase = getSupabaseServiceClient();

  const hmacResult = await verifyHmacSignature(req, rawBody, supabase);
  if (!hmacResult.valid) {
    return jsonError(hmacResult.error || 'HMAC verification failed', hmacResult.status);
  }

  let submissionId = (body.submission_id || leadInput.submission_id) as string | undefined;
  if (submissionId) {
    if (!isValidSubmissionId(submissionId)) {
      return jsonError('Invalid submission_id format (must match ^[A-Za-z0-9_-]{1,64}$)', 400);
    }
  } else {
    submissionId = generateSubmissionId('expert');
  }

  const companyInput = (body.company || {}) as Record<string, unknown>;
  const intakePayload = {
    submission_type: 'expert_consulting',
    company: {
      name: sanitizeOptionalString(companyInput.name || leadInput.company, 255),
      domain: sanitizeOptionalString(companyInput.domain || leadInput.domain, 255),
      website: sanitizeOptionalString(companyInput.website, 255),
      industry: sanitizeOptionalString(companyInput.industry, 100),
      annual_revenue: sanitizeOptionalString(companyInput.annual_revenue, 50),
      headcount: sanitizeOptionalString(companyInput.headcount, 50),
      country: sanitizeOptionalString(companyInput.country || body.geo_country, 100),
      city: sanitizeOptionalString(companyInput.city || body.geo_city, 100),
    },
    lead: {
      full_name: fullName,
      first_name: sanitizeOptionalString(leadInput.first_name, 100),
      last_name: sanitizeOptionalString(leadInput.last_name, 100),
      email,
      phone: sanitizeOptionalString(leadInput.phone, 50),
      designation: sanitizeOptionalString(leadInput.designation || leadInput.role, 100),
      visitor_id: sanitizeOptionalString(leadInput.visitor_id || body.visitor_id, 64),
      session_id: sanitizeOptionalString(leadInput.session_id || body.session_id, 64),
      ip_address: clientIp,
      user_agent: userAgent,
      source: sanitizeOptionalString(leadInput.source || body.source, 100) || 'Expert Consultation Request',
      utm_source: sanitizeOptionalString(leadInput.utm_source || body.utm_source, 100),
      utm_medium: sanitizeOptionalString(leadInput.utm_medium || body.utm_medium, 100),
      utm_campaign: sanitizeOptionalString(leadInput.utm_campaign || body.utm_campaign, 100),
      utm_term: sanitizeOptionalString(leadInput.utm_term || body.utm_term, 100),
      utm_content: sanitizeOptionalString(leadInput.utm_content || body.utm_content, 100),
      message: sanitizeOptionalString(expertInput.scope_notes || expertInput.primary_challenge || leadInput.message || body.message, 2000),
    },
    consultation: {
      interest_area: sanitizeOptionalString(expertInput.interest_area, 100) || 'Expert Consulting',
      target_timeline: sanitizeOptionalString(expertInput.target_timeline, 100),
      preferred_date: sanitizeOptionalString(expertInput.preferred_date, 30),
      preferred_time_slot: sanitizeOptionalString(expertInput.preferred_time_slot, 50),
      primary_challenge: sanitizeOptionalString(expertInput.primary_challenge, 1000),
      scope_notes: sanitizeOptionalString(expertInput.scope_notes, 2000),
      consent_given: true,
    },
  };

  const result = await executeIntakeSubmission(supabase, submissionId, 'leads', intakePayload);

  if (!result.success) {
    return jsonError(result.error || 'Expert consultation request failed', 400, {
      status: result.status,
      submission_id: submissionId,
    });
  }

  return jsonSuccess(
    {
      success: true,
      status: result.status,
      replayed: result.replayed || false,
      submission_id: submissionId,
      record_id: result.record_id,
      data: result.data,
    },
    result.replayed ? 200 : 201
  );
}

if (typeof Deno !== 'undefined' && typeof Deno.serve === 'function') {
  Deno.serve(handler);
}

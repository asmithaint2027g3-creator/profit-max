// ProfitMachines Edge Function: partner-application
// Endpoint: /functions/v1/partner-application
// Target: public.partner_applications via M5 RPC claim/process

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
import { extractClientIp } from '../_shared/audit.ts';

export async function handler(req: Request): Promise<Response> {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== 'POST') {
    return jsonError('Method Not Allowed: Expected POST', 405);
  }

  const clientIp = extractClientIp(req);
  const rateCheck = checkRateLimit(`partner-app:${clientIp || 'unknown'}`, 20, 60000);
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

  const partnerInput = (body.partner || body) as Record<string, unknown>;
  const fullName = sanitizeString(partnerInput.full_name || partnerInput.name, 255);
  const email = sanitizeString(partnerInput.email, 255).toLowerCase();

  if (!fullName) {
    return jsonError('Validation error: full_name is required', 400);
  }
  if (!email || !isValidEmail(email)) {
    return jsonError('Validation error: A valid email address is required', 400);
  }

  let submissionId = (body.submission_id || partnerInput.submission_id) as string | undefined;
  if (submissionId) {
    if (!isValidSubmissionId(submissionId)) {
      return jsonError('Invalid submission_id format (must match ^[A-Za-z0-9_-]{1,64}$)', 400);
    }
  } else {
    submissionId = generateSubmissionId('partner');
  }

  const companyInput = (body.company || {}) as Record<string, unknown>;
  const intakePayload = {
    submission_type: 'partner_application',
    company: {
      name: sanitizeOptionalString(companyInput.name || partnerInput.company, 255),
      domain: sanitizeOptionalString(companyInput.domain || partnerInput.domain, 255),
      website: sanitizeOptionalString(companyInput.website, 255),
      industry: sanitizeOptionalString(companyInput.industry, 100),
      country: sanitizeOptionalString(companyInput.country || body.geo_country, 100),
      city: sanitizeOptionalString(companyInput.city || body.geo_city, 100),
    },
    partner: {
      full_name: fullName,
      email,
      phone: sanitizeOptionalString(partnerInput.phone, 50),
      partner_type: sanitizeOptionalString(partnerInput.partner_type, 100) || 'Agency',
      primary_region: sanitizeOptionalString(partnerInput.primary_region, 100) || 'Global',
      value_proposition: sanitizeOptionalString(partnerInput.value_proposition || partnerInput.notes, 2000),
      ip_address: clientIp,
    },
  };

  const result = await executeIntakeSubmission(
    supabase,
    submissionId,
    'partner_applications',
    intakePayload
  );

  if (!result.success) {
    return jsonError(result.error || 'Partner application processing failed', 400, {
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

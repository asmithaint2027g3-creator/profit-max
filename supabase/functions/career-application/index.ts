// ProfitMachines Edge Function: career-application
// Endpoint: /functions/v1/career-application
// Target: public.career_applications via M5 RPC claim/process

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
  const rateCheck = checkRateLimit(`career-app:${clientIp || 'unknown'}`, 20, 60000);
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

  const careerInput = (body.career || body) as Record<string, unknown>;
  const fullName = sanitizeString(careerInput.full_name || careerInput.name, 255);
  const email = sanitizeString(careerInput.email, 255).toLowerCase();
  const roleApplied = sanitizeString(careerInput.role_applied || careerInput.role || body.role, 255);

  if (!fullName) {
    return jsonError('Validation error: full_name is required', 400);
  }
  if (!email || !isValidEmail(email)) {
    return jsonError('Validation error: A valid email address is required', 400);
  }
  if (!roleApplied) {
    return jsonError('Validation error: role_applied is required', 400);
  }

  let submissionId = (body.submission_id || careerInput.submission_id) as string | undefined;
  if (submissionId) {
    if (!isValidSubmissionId(submissionId)) {
      return jsonError('Invalid submission_id format (must match ^[A-Za-z0-9_-]{1,64}$)', 400);
    }
  } else {
    submissionId = generateSubmissionId('career');
  }

  const intakePayload = {
    submission_type: 'career_application',
    career: {
      full_name: fullName,
      email,
      phone: sanitizeOptionalString(careerInput.phone, 50),
      role_applied: roleApplied,
      experience_level: sanitizeOptionalString(careerInput.experience_level, 50),
      portfolio_url: sanitizeOptionalString(careerInput.portfolio_url || careerInput.linkedin_url, 500),
      cover_note: sanitizeOptionalString(careerInput.cover_note || careerInput.message, 2000),
      ticket_id: sanitizeOptionalString(careerInput.ticket_id, 64),
      ip_address: clientIp,
    },
  };

  const result = await executeIntakeSubmission(
    supabase,
    submissionId,
    'career_applications',
    intakePayload
  );

  if (!result.success) {
    return jsonError(result.error || 'Career application processing failed', 400, {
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

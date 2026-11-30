// ProfitMachines Edge Function: calculator-run
// Endpoint: /functions/v1/calculator-run
// Target: public.calculator_runs via M5 RFC 8785 Canonical Fingerprint & Two-Phase RPC

import { handleCors } from '../_shared/cors.ts';
import { jsonError, jsonSuccess } from '../_shared/response.ts';
import { canonicalJsonStringify, computeSha256Hex } from '../_shared/canonicalJson.ts';
import { isValidUuid, sanitizeOptionalString, sanitizeString } from '../_shared/validator.ts';
import { getSupabaseServiceClient } from '../_shared/supabaseClient.ts';
import { verifyHmacSignature } from '../_shared/hmac.ts';
import { executeCalculatorRun } from '../_shared/idempotency.ts';
import { checkRateLimit } from '../_shared/rateLimit.ts';
import { extractClientIp } from '../_shared/audit.ts';

export async function handler(req: Request): Promise<Response> {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== 'POST') {
    return jsonError('Method Not Allowed: Expected POST', 405);
  }

  const clientIp = extractClientIp(req);
  const rateCheck = checkRateLimit(`calc:${clientIp || 'unknown'}`, 40, 60000);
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

  const calculatorName = sanitizeString(body.calculator_name || body.name, 100);
  if (!calculatorName) {
    return jsonError('Validation error: calculator_name is required', 400);
  }

  const visitorId = sanitizeOptionalString(body.visitor_id, 64);
  const leadId = sanitizeOptionalString(body.lead_id, 64);

  // Identity verification (Database requires either visitor_id or lead_id)
  if (!visitorId && !leadId) {
    return jsonError(
      'Validation error: Stable identity required (either visitor_id or valid lead_id must be provided)',
      400
    );
  }

  if (leadId && !isValidUuid(leadId)) {
    return jsonError('Validation error: lead_id must be a valid UUID', 400);
  }

  const inputParams =
    typeof body.input_parameters === 'object' && body.input_parameters !== null
      ? (body.input_parameters as Record<string, unknown>)
      : typeof body.inputs === 'object' && body.inputs !== null
      ? (body.inputs as Record<string, unknown>)
      : {};

  const calculatedResults =
    typeof body.calculated_results === 'object' && body.calculated_results !== null
      ? (body.calculated_results as Record<string, unknown>)
      : typeof body.results === 'object' && body.results !== null
      ? (body.results as Record<string, unknown>)
      : {};

  // Deterministic RFC 8785 Canonical Fingerprint
  // Guarantees identical input parameters produce identical fingerprint hash
  const canonicalInputs = canonicalJsonStringify(inputParams);
  const fingerprintSource = `${calculatorName.toLowerCase()}:${canonicalInputs}`;
  const fingerprint = await computeSha256Hex(fingerprintSource);

  // Execute Idempotent Two-Phase RPC
  const result = await executeCalculatorRun(
    supabase,
    fingerprint,
    visitorId,
    leadId,
    calculatorName,
    inputParams,
    calculatedResults,
    30
  );

  if (!result.success) {
    return jsonError(result.error || 'Calculator run processing failed', 400, {
      status: result.status,
      fingerprint,
    });
  }

  return jsonSuccess(
    {
      success: true,
      status: result.status,
      replayed: result.replayed || false,
      run_id: result.run_id,
      fingerprint,
    },
    result.replayed ? 200 : 201
  );
}

if (typeof Deno !== 'undefined' && typeof Deno.serve === 'function') {
  Deno.serve(handler);
}

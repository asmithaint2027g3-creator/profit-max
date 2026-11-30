// ProfitMachines Edge Function: resume-upload-validate
// Endpoint: /functions/v1/resume-upload-validate
// Target: public.resume_upload_tickets (Lifecycle Step 2: Magic Byte & Archive Validation)

import { handleCors } from '../_shared/cors.ts';
import { jsonError, jsonSuccess } from '../_shared/response.ts';
import { isValidUuid, sanitizeString } from '../_shared/validator.ts';
import { getSupabaseServiceClient } from '../_shared/supabaseClient.ts';
import { verifyHmacSignature } from '../_shared/hmac.ts';
import { checkRateLimit } from '../_shared/rateLimit.ts';
import { extractClientIp } from '../_shared/audit.ts';

function checkMagicBytes(bytes: Uint8Array, expectedMime: string): { valid: boolean; detected: string } {
  if (bytes.length < 4) {
    return { valid: false, detected: 'unknown_short_file' };
  }

  // PDF: %PDF- (0x25, 0x50, 0x44, 0x46, 0x2D)
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return { valid: expectedMime.includes('pdf'), detected: 'application/pdf' };
  }

  // DOCX / Office Open XML (ZIP format): PK\x03\x04 (0x50, 0x4B, 0x03, 0x04)
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    return {
      valid: expectedMime.includes('wordprocessingml') || expectedMime.includes('zip'),
      detected: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    };
  }

  // Legacy Word DOC (Compound Binary File format): 0xD0, 0xCF, 0x11, 0xE0
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) {
    return { valid: expectedMime.includes('msword'), detected: 'application/msword' };
  }

  return { valid: false, detected: 'unrecognized_binary_format' };
}

export async function handler(req: Request): Promise<Response> {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== 'POST') {
    return jsonError('Method Not Allowed: Expected POST', 405);
  }

  const clientIp = extractClientIp(req);
  const rateCheck = checkRateLimit(`resume-validate:${clientIp || 'unknown'}`, 20, 60000);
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

  const ticketId = sanitizeString(body.ticket_id, 64);
  if (!ticketId || !isValidUuid(ticketId)) {
    return jsonError('Validation error: A valid ticket_id UUID is required', 400);
  }

  const workerId = sanitizeString(body.worker_id || `worker_${crypto.randomUUID().slice(0, 12)}`, 64);

  // 1. Claim ticket for validation lease via M5 RPC
  const { data: claimData, error: claimError } = await supabase.rpc('claim_resume_validation', {
    p_ticket_id: ticketId,
    p_worker_id: workerId,
    p_lock_seconds: 60,
  });

  if (claimError) {
    return jsonError(`Failed to acquire validation lease: ${claimError.message}`, 500);
  }

  if (!claimData?.success) {
    return jsonError(claimData?.error || 'Validation claim was rejected', 400, {
      status: claimData?.status,
    });
  }

  const storagePath = claimData.storage_path;
  const expectedMime = claimData.expected_mime;

  // 2. Download file header bytes from Supabase Storage
  const { data: fileBlob, error: downloadError } = await supabase.storage
    .from('resumes')
    .download(storagePath);

  if (downloadError || !fileBlob) {
    return jsonError(
      `File not found in storage or could not be downloaded: ${downloadError?.message || 'unknown'}`,
      404
    );
  }

  const arrayBuffer = await fileBlob.arrayBuffer();
  const fileBytes = new Uint8Array(arrayBuffer);

  // 3. Inspect magic bytes & MIME integrity
  const inspection = checkMagicBytes(fileBytes, expectedMime);
  if (!inspection.valid) {
    return jsonError(
      `File content does not match expected document format. Expected ${expectedMime}, detected ${inspection.detected}.`,
      422,
      { detected: inspection.detected }
    );
  }

  // 4. Mark ticket validated in database via M5 RPC
  const { data: markSuccess, error: markError } = await supabase.rpc('mark_resume_validated', {
    p_ticket_id: ticketId,
    p_worker_id: workerId,
  });

  if (markError || !markSuccess) {
    return jsonError(
      `Failed to mark ticket validated: ${markError?.message || 'Condition not met'}`,
      500
    );
  }

  return jsonSuccess({
    success: true,
    status: 'validated',
    ticket_id: ticketId,
    submission_id: claimData.submission_id,
    detected_mime: inspection.detected,
  });
}

if (typeof Deno !== 'undefined' && typeof Deno.serve === 'function') {
  Deno.serve(handler);
}

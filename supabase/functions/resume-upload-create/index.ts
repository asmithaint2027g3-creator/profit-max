// ProfitMachines Edge Function: resume-upload-create
// Endpoint: /functions/v1/resume-upload-create
// Target: public.resume_upload_tickets (Lifecycle Step 1: Create Ticket & Signed Upload URL)

import { handleCors } from '../_shared/cors.ts';
import { jsonError, jsonSuccess } from '../_shared/response.ts';
import {
  generateSubmissionId,
  isValidSubmissionId,
  sanitizeString,
  validateMimeType,
} from '../_shared/validator.ts';
import { getSupabaseServiceClient } from '../_shared/supabaseClient.ts';
import { verifyHmacSignature } from '../_shared/hmac.ts';
import { checkRateLimit } from '../_shared/rateLimit.ts';
import { extractClientIp } from '../_shared/audit.ts';

const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
];

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB maximum
const TICKET_EXPIRY_SECONDS = 900; // 15 minutes

export async function handler(req: Request): Promise<Response> {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== 'POST') {
    return jsonError('Method Not Allowed: Expected POST', 405);
  }

  const clientIp = extractClientIp(req);
  const rateCheck = checkRateLimit(`resume-create:${clientIp || 'unknown'}`, 15, 60000);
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

  // 1. Validate submission_id
  let submissionId = body.submission_id as string | undefined;
  if (submissionId) {
    if (!isValidSubmissionId(submissionId)) {
      return jsonError('Invalid submission_id format (must match ^[A-Za-z0-9_-]{1,64}$)', 400);
    }
  } else {
    submissionId = generateSubmissionId('career');
  }

  // 2. Validate MIME type
  const rawMime = sanitizeString(body.mime_type || body.contentType || body.type, 100).toLowerCase();
  if (!rawMime || !validateMimeType(rawMime, ALLOWED_MIME_TYPES)) {
    return jsonError(
      'Invalid file type. Only PDF (.pdf) and Word documents (.docx, .doc) are permitted.',
      400,
      { allowed: ALLOWED_MIME_TYPES }
    );
  }

  // 3. Validate file size
  const fileSizeBytes = Number(body.file_size_bytes || body.size || 0);
  if (!Number.isFinite(fileSizeBytes) || fileSizeBytes <= 0 || fileSizeBytes > MAX_FILE_SIZE_BYTES) {
    return jsonError(
      `File size must be between 1 byte and 10 MB (${MAX_FILE_SIZE_BYTES} bytes).`,
      400
    );
  }

  // 4. Sanitize file name
  const rawFileName = sanitizeString(body.filename || body.fileName || 'resume.pdf', 255);
  const safeFileName = rawFileName.replace(/[^a-zA-Z0-9._-]/g, '_');

  // 5. Generate secure ticket and server-managed storage path
  const ticketId = crypto.randomUUID();
  const fileUuid = crypto.randomUUID().slice(0, 8);
  const storagePath = `resumes/${ticketId}/${fileUuid}-${safeFileName}`;
  const expiresAt = new Date(Date.now() + TICKET_EXPIRY_SECONDS * 1000).toISOString();

  // 6. Record ticket in database
  const { error: insertError } = await supabase.from('resume_upload_tickets').insert({
    ticket_id: ticketId,
    submission_id: submissionId,
    storage_path: storagePath,
    expected_mime: rawMime,
    file_size_bytes: fileSizeBytes,
    status: 'created',
    expires_at: expiresAt,
  });

  if (insertError) {
    return jsonError(`Failed to initialize upload ticket: ${insertError.message}`, 500);
  }

  // 7. Generate single-use signed upload URL for the private resumes bucket
  const { data: uploadData, error: storageError } = await supabase.storage
    .from('resumes')
    .createSignedUploadUrl(storagePath);

  if (storageError) {
    // Revert ticket record if storage URL creation fails
    await supabase.from('resume_upload_tickets').delete().eq('ticket_id', ticketId);
    return jsonError(`Failed to generate signed upload URL: ${storageError.message}`, 500);
  }

  return jsonSuccess(
    {
      success: true,
      ticket_id: ticketId,
      submission_id: submissionId,
      storage_path: storagePath,
      upload_url: uploadData?.signedUrl,
      token: uploadData?.token,
      expires_at: expiresAt,
      allowed_mime: rawMime,
      max_bytes: fileSizeBytes,
    },
    201
  );
}

if (typeof Deno !== 'undefined' && typeof Deno.serve === 'function') {
  Deno.serve(handler);
}

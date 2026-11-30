// ProfitMachines Edge Function: resume-upload-cleanup
// Endpoint: /functions/v1/resume-upload-cleanup
// Target: public.resume_upload_tickets (Lifecycle Step 3: Background Purge & Storage Cleanup)

import { handleCors } from '../_shared/cors.ts';
import { jsonError, jsonSuccess } from '../_shared/response.ts';
import { sanitizeString } from '../_shared/validator.ts';
import { getSupabaseServiceClient } from '../_shared/supabaseClient.ts';

function getEnv(key: string): string | undefined {
  if (typeof Deno !== 'undefined' && typeof Deno.env !== 'undefined') {
    return Deno.env.get(key);
  }
  if (typeof process !== 'undefined' && process.env) {
    return process.env[key];
  }
  return undefined;
}

export async function handler(req: Request): Promise<Response> {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== 'POST' && req.method !== 'GET') {
    return jsonError('Method Not Allowed: Expected POST or GET', 405);
  }

  // Security Check: Protected Worker / Cron Endpoint
  const expectedWorkerSecret = getEnv('WORKER_SECRET') || getEnv('CRON_SECRET');
  const workerAuth = req.headers.get('x-worker-authorization');
  const authHeader = req.headers.get('authorization');

  if (expectedWorkerSecret) {
    const isWorkerHeaderMatch = workerAuth === expectedWorkerSecret || workerAuth === `Bearer ${expectedWorkerSecret}`;
    const isAuthHeaderMatch = authHeader === `Bearer ${expectedWorkerSecret}` || authHeader === expectedWorkerSecret;

    if (!isWorkerHeaderMatch && !isAuthHeaderMatch) {
      return jsonError('Unauthorized: Worker secret or bearer token mismatch', 401);
    }
  }

  let body: Record<string, unknown> = {};
  if (req.method === 'POST') {
    try {
      const text = await req.text();
      if (text.trim()) body = JSON.parse(text);
    } catch {
      // Body is optional
    }
  }

  const batchSize = Math.min(Math.max(Number(body.batch_size || 10), 1), 50);
  const workerId = sanitizeString(body.worker_id || `cleaner_${crypto.randomUUID().slice(0, 12)}`, 64);
  const supabase = getSupabaseServiceClient();

  // 1. Claim expired, unconsumed tickets for cleanup lease via M5 RPC
  const { data: tickets, error: claimError } = await supabase.rpc('claim_resume_cleanup_tickets', {
    p_worker_id: workerId,
    p_batch_size: batchSize,
    p_lock_seconds: 60,
  });

  if (claimError) {
    return jsonError(`Failed to claim cleanup tickets: ${claimError.message}`, 500);
  }

  const ticketList = (tickets || []) as Array<{ ticket_id: string; storage_path: string }>;
  if (ticketList.length === 0) {
    return jsonSuccess({
      success: true,
      message: 'No expired tickets pending cleanup.',
      cleaned_count: 0,
      tickets: [],
    });
  }

  const results: Array<{ ticket_id: string; storage_deleted: boolean; finalized: boolean; error?: string }> = [];

  // 2. Iterate claimed tickets, remove orphaned files from storage, and finalize status
  for (const item of ticketList) {
    let storageDeleted = false;
    let finalizeSuccess = false;
    let errorDetail: string | undefined;

    try {
      if (item.storage_path) {
        const { error: removeError } = await supabase.storage
          .from('resumes')
          .remove([item.storage_path]);
        storageDeleted = !removeError;
        if (removeError) {
          errorDetail = `Storage remove error: ${removeError.message}`;
        }
      } else {
        storageDeleted = true;
      }

      const { data: finalized, error: finalizeError } = await supabase.rpc('finalize_resume_cleanup', {
        p_ticket_id: item.ticket_id,
        p_worker_id: workerId,
      });

      finalizeSuccess = Boolean(finalized && !finalizeError);
      if (finalizeError) {
        errorDetail = errorDetail ? `${errorDetail}; ${finalizeError.message}` : finalizeError.message;
      }
    } catch (err: unknown) {
      errorDetail = err instanceof Error ? err.message : String(err);
    }

    results.push({
      ticket_id: item.ticket_id,
      storage_deleted: storageDeleted,
      finalized: finalizeSuccess,
      ...(errorDetail ? { error: errorDetail } : {}),
    });
  }

  const finalizedCount = results.filter((r) => r.finalized).length;

  return jsonSuccess({
    success: true,
    worker_id: workerId,
    cleaned_count: finalizedCount,
    total_claimed: ticketList.length,
    results,
  });
}

if (typeof Deno !== 'undefined' && typeof Deno.serve === 'function') {
  Deno.serve(handler);
}

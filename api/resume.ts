// ProfitMachines Vercel Serverless Function - Secure Resume Upload Lifecycle API
// Target: resume-upload-create, resume-upload-validate, resume-upload-cleanup
// Workspace: D:\profit-vector--main\api\resume.ts

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { invokeEdgeFunction } from './_lib/supabase-edge-client.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Worker-Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { action, ticket_id, submission_id, filename, mime_type, content_type, file_size_bytes, batch_size } = req.body || {};
  const effectiveMimeType = mime_type || content_type || 'application/pdf';

  if (!action) {
    return res.status(400).json({ error: 'Missing action parameter (create_ticket | validate_ticket | cleanup)' });
  }

  try {
    if (action === 'create_ticket' || action === 'create') {
      const result = await invokeEdgeFunction('resume-upload-create', {
        submission_id,
        filename,
        mime_type: effectiveMimeType,
        file_size_bytes,
      });

      return res.status(result.status).json(result.data || { error: result.error });
    }

    if (action === 'validate_ticket' || action === 'validate') {
      if (!ticket_id) {
        return res.status(400).json({ error: 'Missing ticket_id for validation' });
      }

      const result = await invokeEdgeFunction('resume-upload-validate', {
        ticket_id,
      });

      return res.status(result.status).json(result.data || { error: result.error });
    }

    if (action === 'cleanup') {
      // Worker authorization header check
      const authHeader = req.headers['x-worker-authorization'] as string;
      const expectedWorkerSecret = process.env.WORKER_SECRET;

      if (expectedWorkerSecret && authHeader !== expectedWorkerSecret) {
        return res.status(401).json({ error: 'Unauthorized: Worker authorization header mismatch' });
      }

      const result = await invokeEdgeFunction(
        'resume-upload-cleanup',
        { batch_size: batch_size || 10 },
        { workerAuth: true }
      );

      return res.status(result.status).json(result.data || { error: result.error });
    }

    return res.status(400).json({ error: `Unsupported action: ${action}` });
  } catch (err: any) {
    console.error('[Resume API Error]:', err.message);
    return res.status(500).json({ error: 'Resume API processing error', details: err.message });
  }
}

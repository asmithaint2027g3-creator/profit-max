// ProfitMachines Vercel Serverless Function - Calculator Execution & History API
// Target: calculator-run + user calculator_runs history
// Enforces server-side authentication, CSRF validation, and tools_access entitlement.

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAppEntitlement } from './_lib/app-entitlements.js';
import { applyCorsHeaders } from './_lib/app-urls.js';
import { validateCsrf } from './_lib/cookies.js';
import { isSupabaseConfigured, sbInsert, sbSelect } from './_lib/supabase-admin.js';
import { invokeEdgeFunction } from './_lib/supabase-edge-client.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCorsHeaders(req, res, 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const guard = await requireAppEntitlement(req, res, 'tools');
  if (!guard) return;

  if (req.method === 'GET') {
    if (!isSupabaseConfigured()) {
      return res.status(200).json({ runs: [], configured: false });
    }
    const runsRes = await sbSelect<any[]>(
      'calculator_runs',
      `?visitor_id=eq.${encodeURIComponent(guard.auth.userId)}&order=created_at.desc&limit=25`
    );
    return res.status(200).json({
      configured: true,
      runs: Array.isArray(runsRes.data) ? runsRes.data : [],
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!validateCsrf(req)) {
    return res.status(403).json({ error: 'Invalid or missing CSRF token.', code: 'CSRF_INVALID' });
  }

  const { calculator_name, lead_id, input_parameters, calculated_results } = req.body || {};

  if (!calculator_name) {
    return res.status(400).json({ error: 'calculator_name is required' });
  }

  const visitor_id = guard.auth.userId;

  try {
    if (isSupabaseConfigured()) {
      await sbInsert('calculator_runs', {
        visitor_id,
        calculator_name: String(calculator_name),
        input_parameters: input_parameters || {},
        calculated_results: calculated_results || {},
      });
    }

    const result = await invokeEdgeFunction('calculator-run', {
      calculator_name,
      visitor_id,
      lead_id: lead_id || null,
      input_parameters: input_parameters || {},
      calculated_results: calculated_results || {},
    }).catch(() => null);

    return res.status(200).json({
      success: true,
      saved: true,
      data: result?.data || null,
    });
  } catch (err: any) {
    console.error('[Calculator API Error]:', err.message);
    return res.status(500).json({ error: 'Calculator processing error', details: err.message });
  }
}

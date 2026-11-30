// ProfitMachines Vercel Serverless Function - Calculator Execution & Telemetry API
// Target: calculator-run (RFC 8785 Canonical Fingerprint)
// Workspace: D:\profit-vector--main\api\calculator.ts

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { invokeEdgeFunction } from './_lib/supabase-edge-client.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { calculator_name, visitor_id, lead_id, input_parameters, calculated_results } = req.body || {};

  if (!calculator_name) {
    return res.status(400).json({ error: 'calculator_name is required' });
  }

  if (!visitor_id && !lead_id) {
    return res.status(400).json({ error: 'Stable identity required (visitor_id or lead_id)' });
  }

  try {
    const result = await invokeEdgeFunction('calculator-run', {
      calculator_name,
      visitor_id,
      lead_id,
      input_parameters: input_parameters || {},
      calculated_results: calculated_results || {},
    });

    return res.status(result.status).json(result.data || { error: result.error });
  } catch (err: any) {
    console.error('[Calculator API Error]:', err.message);
    return res.status(500).json({ error: 'Calculator processing error', details: err.message });
  }
}

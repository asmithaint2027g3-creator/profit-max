// ProfitMachines Vercel Serverless Function - Diagnostic Assessment Dual-Dispatch API
// Target: Google Sheets (Diagnostics) + Supabase Edge (diagnostic-assessment)
// Workspace: D:\profit-vector--main\api\diagnostic.ts

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { submitToGoogleScript } from './_lib/google-sheets.js';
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

  const body = req.body || {};
  const companyName = body.companyName || body.company || body.company_name;
  const contactName = body.contactName || body.full_name || body.name || body.contact_name;
  const email = (body.email || body.Email || '').trim().toLowerCase();
  const industry = body.industry || 'Technology & B2B SaaS';
  const companySize = body.companySize || body.headcount || body.company_size;
  const annualRevenue = body.annualRevenue || body.revenue || body.annual_revenue;
  const website = body.website || body.domain;
  const geography = body.geography || body.location;
  const challenges = body.challenges || body.answers || body.primary_challenge;
  const objectives = body.objectives;
  const score = body.score || body.pipeline_stall_score;
  const estimatedLeakage = body.estimatedLeakage || body.estimated_leakage;
  const submission_id = body.submission_id;
  const visitor_id = body.visitor_id;
  const session_id = body.session_id;

  if (!companyName || !contactName || !email) {
    return res.status(400).json({ error: 'Missing required diagnostic fields (companyName, contactName, email)' });
  }

  const edgePayload = {
    submission_id: submission_id || null,
    company: {
      name: companyName,
      industry,
      annual_revenue: annualRevenue,
      headcount: companySize,
      website,
      country: geography,
    },
    lead: {
      full_name: contactName,
      email,
      visitor_id: visitor_id || null,
      session_id: session_id || null,
      source: 'Diagnostic Assessment Form',
      message: challenges || objectives || null,
    },
    diagnostic: {
      score: Number(score ?? 72),
      estimated_leakage: Number(estimatedLeakage ?? 65000),
      primary_leakage_area: challenges || 'Revenue Operations',
      assessment_answers: {
        challenges,
        objectives,
        industry,
        companySize,
        annualRevenue,
      },
    },
  };

  const [sheetsResult, supabaseResult] = await Promise.allSettled([
    // Destination A: Google Sheets
    submitToGoogleScript({
      table: 'Diagnostics',
      fields: {
        companyName,
        contactName,
        email,
        industry,
        companySize,
        annualRevenue,
        website,
        geography,
        challenges,
        objectives,
        submitted_at: new Date().toISOString(),
      },
    }),

    // Destination B: Supabase Edge Function
    invokeEdgeFunction('diagnostic-assessment', edgePayload),
  ]);

  const sheetsSuccess = sheetsResult.status === 'fulfilled';
  const supabaseSuccess =
    supabaseResult.status === 'fulfilled' && supabaseResult.value.ok;

  return res.status(200).json({
    success: true,
    destinations: {
      google_sheets: {
        status: sheetsSuccess ? 'dispatched' : 'failed',
      },
      supabase: {
        status: supabaseSuccess ? 'confirmed' : 'failed',
        ...(supabaseResult.status === 'fulfilled' ? { data: supabaseResult.value.data } : {}),
      },
    },
  });
}

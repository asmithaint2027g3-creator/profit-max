// ProfitMachines Vercel Serverless Function - Universal Dual-Dispatch Submission API
// Target: Google Sheets (Destination A) + Individual Supabase Edge Functions (Destination B)
// Workspace: D:\profit-vector--main\api\submit.ts

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { submitToGoogleScript } from './_lib/google-sheets.js';
import { invokeEdgeFunction } from './_lib/supabase-edge-client.js';

function resolveEdgeOperation(table: string, formName?: string): string {
  const normTable = (table || '').toLowerCase();
  const normForm = (formName || '').toLowerCase();

  if (normTable.includes('consultation') || normForm.includes('consultation')) {
    return 'book-consultation';
  }
  if (normTable.includes('expert') || normForm.includes('expert')) {
    return 'talk-to-expert';
  }
  if (normTable.includes('diagnostic') || normForm.includes('diagnostic')) {
    return 'diagnostic-assessment';
  }
  if (normTable.includes('partner') || normForm.includes('partner')) {
    return 'partner-application';
  }
  if (normTable.includes('job') || normTable.includes('career') || normForm.includes('career') || normForm.includes('job')) {
    return 'career-application';
  }

  return 'inbound-lead';
}

function mapToEdgePayload(operation: string, fields: Record<string, any>): Record<string, any> {
  const fullName =
    fields.full_name ||
    fields.fullName ||
    fields.name ||
    `${fields.first_name || fields.firstName || ''} ${fields.last_name || fields.lastName || ''}`.trim() ||
    'Valued Executive';
  const email = (fields.email || fields.Email || fields.primary_contact_email || '').trim().toLowerCase();
  const phone = fields.phone || fields.Phone || fields.primary_contact_phone || null;
  const company = fields.company || fields.Company || fields.company_name || fields.companyName || null;
  const designation = fields.designation || fields.jobTitle || fields.job_title || fields.Designation || null;
  const submissionId = fields.submission_id || null;
  const visitorId = fields.visitor_id || null;
  const sessionId = fields.session_id || null;
  const source = fields.source || fields.lead_source || fields.form_name || 'Website Inbound Form';
  const message = fields.message || fields.Message || fields.requirement || fields.notes || null;

  const basePayload: Record<string, any> = {
    submission_id: submissionId,
    company: {
      name: company,
      domain: fields.domain || null,
      industry: fields.industry || null,
    },
    visitor_id: visitorId,
    session_id: sessionId,
  };

  if (operation === 'book-consultation' || operation === 'talk-to-expert') {
    const consentGiven = fields.consent_given === true || fields.consent === true || fields.consentGiven === true;
    return {
      ...basePayload,
      lead: {
        full_name: fullName,
        email,
        phone,
        designation,
        visitor_id: visitorId,
        session_id: sessionId,
        source,
        message,
        utm_source: fields.utm_source || null,
        utm_medium: fields.utm_medium || null,
        utm_campaign: fields.utm_campaign || null,
      },
      consultation: {
        interest_area: fields.interest || fields.industry || 'Enterprise Consultation',
        target_timeline: fields.timeline || fields.target_timeline || 'Q4 Target',
        preferred_date: fields.date || fields.preferred_date || null,
        preferred_time_slot: fields.time || fields.preferred_time_slot || null,
        primary_challenge: fields.primary_challenge || fields.challenge || message,
        scope_notes: message,
        consent_given: consentGiven,
      },
    };
  }

  if (operation === 'diagnostic-assessment') {
    return {
      ...basePayload,
      lead: {
        full_name: fullName,
        email,
        phone,
        designation,
        visitor_id: visitorId,
        session_id: sessionId,
        source,
      },
      diagnostic: {
        score: Number(fields.score ?? 75),
        estimated_leakage: Number(fields.estimated_leakage ?? fields.leakage ?? 50000),
        primary_leakage_area: fields.primary_leakage_area || fields.leakage_area || 'Revenue Engineering',
        assessment_answers: fields.assessment_answers || fields.answers || {},
      },
    };
  }

  if (operation === 'partner-application') {
    return {
      ...basePayload,
      partner: {
        full_name: fullName,
        email,
        phone,
        partner_type: fields.partner_type || fields.type || 'Agency',
        primary_region: fields.primary_region || fields.region || 'Global',
        value_proposition: fields.value_proposition || message,
      },
    };
  }

  if (operation === 'career-application') {
    return {
      ...basePayload,
      career: {
        full_name: fullName,
        email,
        phone,
        role_applied: fields.role_applied || designation || 'Engineering Fellowship',
        experience_level: fields.experience_level || 'Senior',
        portfolio_url: fields.portfolio_url || fields.linkedin || null,
        ticket_id: fields.ticket_id || fields.resume_ticket_id || null,
        cover_note: message,
      },
    };
  }

  // Default: inbound-lead
  return {
    ...basePayload,
    lead: {
      full_name: fullName,
      email,
      phone,
      designation,
      visitor_id: visitorId,
      session_id: sessionId,
      source,
      message,
      utm_source: fields.utm_source || null,
      utm_medium: fields.utm_medium || null,
      utm_campaign: fields.utm_campaign || null,
    },
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-ProfitMachines-Timestamp, X-ProfitMachines-Nonce, X-ProfitMachines-Signature');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawBody = req.body || {};
  const table = rawBody.table || rawBody.tableOrFormName || rawBody.action || 'FORM_SUBMISSIONS';
  const fields = rawBody.fields || rawBody;

  if (!fields || Object.keys(fields).length === 0) {
    return res.status(400).json({ error: 'Missing table or fields' });
  }

  const formName = fields.form_name || fields.formName || table;
  const operation = resolveEdgeOperation(table, formName);
  const edgePayload = mapToEdgePayload(operation, fields);

  // Mandatory Affirmative Consent Guard for Consultations
  if (
    (operation === 'book-consultation' || operation === 'talk-to-expert') &&
    !edgePayload.consultation?.consent_given
  ) {
    return res.status(400).json({
      error: 'Consent violation: Consultation bookings require explicit affirmative consent (consent_given: true).',
      code: 'CONSENT_REQUIRED',
    });
  }

  // Dual Dispatch execution: Google Sheets (Destination A) + Supabase Edge (Destination B)
  const [sheetsResult, supabaseResult] = await Promise.allSettled([
    // Destination A: Google Sheets via existing Apps Script integration
    submitToGoogleScript({
      table,
      fields: {
        ...fields,
        submitted_at: new Date().toISOString(),
      },
    }),

    // Destination B: Supabase Edge Function via HMAC-signed client
    invokeEdgeFunction(operation, edgePayload),
  ]);

  const sheetsSuccess = sheetsResult.status === 'fulfilled';
  const supabaseSuccess =
    supabaseResult.status === 'fulfilled' && supabaseResult.value.ok;

  // Build dual-delivery audit response
  const responseData: Record<string, any> = {
    success: sheetsSuccess || supabaseSuccess,
    submission_id: fields.submission_id || edgePayload.submission_id,
    operation,
    destinations: {
      google_sheets: {
        status: sheetsSuccess ? 'dispatched' : 'failed',
        ...(sheetsResult.status === 'rejected' ? { error: sheetsResult.reason?.message } : {}),
      },
      supabase: {
        status: supabaseSuccess ? 'confirmed' : 'failed',
        http_status: supabaseResult.status === 'fulfilled' ? supabaseResult.value.status : 500,
        replayed: supabaseResult.status === 'fulfilled' ? supabaseResult.value.replayed : false,
        ...(supabaseResult.status === 'fulfilled' && !supabaseResult.value.ok
          ? { error: supabaseResult.value.error }
          : {}),
        ...(supabaseResult.status === 'rejected' ? { error: supabaseResult.reason?.message } : {}),
      },
    },
  };

  const httpStatus = supabaseSuccess || sheetsSuccess ? 200 : 500;
  return res.status(httpStatus).json(responseData);
}

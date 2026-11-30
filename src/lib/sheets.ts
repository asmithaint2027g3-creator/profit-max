/**
 * sheets.ts — Enterprise Form Submission & Google Sheets Bridge for ProfitMachines
 */

import { getVisitorId, getSessionId, getStoredUTMs, isIgnoredAttributionSource } from './analytics';

export interface FormSubmissionPayload {
    formName?: string;
    firstName?: string;
    lastName?: string;
    name?: string;
    email: string;
    phone?: string;
    company?: string;
    designation?: string;
    jobTitle?: string;
    industry?: string;
    interest?: string;
    revenue?: string;
    message?: string;
    date?: string;
    time?: string;
    source?: string;
    [key: string]: any;
}

export interface SubmissionResponse {
    success: boolean;
    submissionId: string;
    timestamp: string;
    message?: string;
    destinations?: {
        google_sheets: string;
        supabase: string;
    };
}

/**
 * Generates a standard formatted reference ID (e.g., PV-FRM-20260910-1492)
 */
export function generateSubmissionId(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const random = Math.floor(1000 + Math.random() * 9000);
    return `PV-FRM-${year}${month}${day}-${random}`;
}

/**
 * Universal submit function for all enterprise forms
 */
export const submitToSheet = async (
    tableOrFormName: string,
    fields: FormSubmissionPayload
): Promise<SubmissionResponse> => {
    const submissionId = fields.submission_id || generateSubmissionId();
    const timestamp = new Date().toISOString();
    const visitorId = getVisitorId();
    const sessionId = getSessionId();
    const utms = getStoredUTMs();

    // Compile standardized enterprise payload with attribution sanitization
    const formDisplayName = fields.formName || tableOrFormName || 'Enterprise Lead Form';
    const rawUtm = utms.utm_source || '';
    const cleanUtmSource = isIgnoredAttributionSource(rawUtm) ? '' : rawUtm;
    
    const rawRef = typeof document !== 'undefined' ? document.referrer : '';
    const cleanReferrer = isIgnoredAttributionSource(rawRef) ? '' : rawRef;

    const rawSrc = fields.source || '';
    const cleanLeadSource = (rawSrc && !isIgnoredAttributionSource(rawSrc) && rawSrc !== 'Website Inbound Form')
        ? rawSrc
        : formDisplayName;

    const enrichedFields = {
        ...fields,
        submission_id: submissionId,
        timestamp,
        form_name: formDisplayName,
        name: fields.name || (fields.firstName ? `${fields.firstName} ${fields.lastName || ''}`.trim() : fields.Name || ''),
        first_name: fields.firstName || '',
        last_name: fields.lastName || '',
        email: fields.email || fields.Email || '',
        phone: fields.phone || fields.Phone || '',
        company: fields.company || fields.Company || '',
        designation: fields.designation || fields.jobTitle || fields.Designation || '',
        industry: fields.industry || fields.Industry || fields.interest || '',
        interest: fields.interest || fields.industry || 'Enterprise AI Consultation',
        annual_revenue: fields.revenue || fields.annual_revenue || '',
        message: fields.message || fields.Message || fields.requirement || '',
        page_url: typeof window !== 'undefined' ? window.location.href : '',
        page_title: typeof document !== 'undefined' ? document.title : '',
        referrer: cleanReferrer,
        utm_medium: isIgnoredAttributionSource(utms.utm_medium) ? '' : (utms.utm_medium || ''),
        utm_campaign: isIgnoredAttributionSource(utms.utm_campaign) ? '' : (utms.utm_campaign || ''),
        utm_term: utms.utm_term || '',
        utm_content: utms.utm_content || '',
        visitor_id: visitorId,
        session_id: sessionId,
        device: typeof navigator !== 'undefined' ? (/Mobi/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop') : 'Desktop',
        browser: typeof navigator !== 'undefined' ? navigator.userAgent : '',
        lead_source: cleanLeadSource,
        utm_source: cleanUtmSource,
        source: cleanLeadSource
    };

    // ── Local Conversion Audit Store (Preserved for Client Analytics) ──
    if (typeof window !== 'undefined') {
        try {
            const submissions = JSON.parse(localStorage.getItem('pv_recent_submissions') || '[]');
            submissions.unshift({
                submissionId,
                timestamp,
                formName: enrichedFields.form_name,
                name: enrichedFields.name,
                email: enrichedFields.email,
                company: enrichedFields.company
            });
            localStorage.setItem('pv_recent_submissions', JSON.stringify(submissions.slice(0, 20)));
        } catch (e) {
            // Ignore storage errors
        }
    }

    // ── Sole Authoritative Dispatch via Vercel /api/submit ──
    // /api/submit manages concurrent dual-dispatch server-side to:
    // Destination A: Google Apps Script / Google Sheets (submitToGoogleScript)
    // Destination B: Supabase Edge Functions (invokeEdgeFunction)
    try {
        const response = await fetch('/api/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                table: tableOrFormName || 'FORM_SUBMISSIONS',
                fields: enrichedFields
            })
        });

        const data = await response.json().catch(() => null);

        if (!response.ok) {
            const errorMsg = data?.error || `Server responded with HTTP ${response.status}`;
            console.error('[Submit] Submission error:', errorMsg);
            return {
                success: false,
                submissionId,
                timestamp,
                message: errorMsg,
                destinations: {
                    google_sheets: 'failed',
                    supabase: 'failed'
                }
            };
        }

        const sheetsStatus = data?.destinations?.google_sheets?.status === 'dispatched' ? 'dispatched' : 'failed';
        const supabaseStatus = data?.destinations?.supabase?.status === 'confirmed' ? 'confirmed' : 'failed';

        return {
            success: data?.success ?? true,
            submissionId: data?.submission_id || submissionId,
            timestamp,
            message: data?.message || 'Your request has been securely registered with our executive consulting team.',
            destinations: {
                google_sheets: sheetsStatus,
                supabase: supabaseStatus
            }
        };
    } catch (err: any) {
        console.error('[Submit] Network transport error:', err.message);
        return {
            success: false,
            submissionId,
            timestamp,
            message: 'Network communication error. Please check your connection and try again.',
            destinations: {
                google_sheets: 'unconfirmed',
                supabase: 'unconfirmed'
            }
        };
    }
};

// ProfitMachines Vercel Serverless Function - Telemetry Dual-Dispatch API
// Target: Google Sheets (User Behavior) + Supabase Edge (page-view-event, session-event, cta-click-event, security-event)
// Workspace: D:\profit-vector--main\api\analytics.ts

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { submitToGoogleScript, fetchAnalyticsFromGoogleScript } from './_lib/google-sheets.js';
import { invokeEdgeFunction } from './_lib/supabase-edge-client.js';

const ALLOWED_GET_ACTIONS = ['daily_analytics', 'weekly_analytics', 'dashboard_data', 'sheet2_dashboard', 'sheet2_tab'];

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'GET') {
    const action = String(req.query.action || 'sheet2_dashboard');
    const tab = req.query.tab ? String(req.query.tab) : undefined;
    if (!ALLOWED_GET_ACTIONS.includes(action)) {
      return res.status(400).json({ error: 'Invalid action' });
    }

    try {
      const result = await fetchAnalyticsFromGoogleScript(action, tab);
      return res.status(200).json(result);
    } catch (error: any) {
      console.error('Analytics Fetch Error:', error);
      return res.status(500).json({ error: 'Failed to fetch analytics', details: error.message });
    }
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { events, event } = req.body || {};
  const eventList: Array<Record<string, any>> = Array.isArray(events)
    ? events
    : event && typeof event === 'object'
    ? [event]
    : [];

  if (eventList.length === 0) {
    return res.status(400).json({ error: 'Invalid events payload' });
  }

  // 1. Google Sheets Delivery (Destination A)
  const sheetsPromise = submitToGoogleScript({
    table: 'User Behavior',
    events: eventList,
  }).catch((err) => {
    console.warn('[Analytics] Sheets dispatch warning:', err.message);
    return null;
  });

  // 2. Supabase Edge Delivery (Destination B)
  const supabasePromises = eventList.map(async (item) => {
    const eventName = (item.event_name || item.eventName || '').toLowerCase();
    const eventCat = (item.event_category || item.category || '').toUpperCase();

    if (eventName.includes('page') || eventName.includes('view')) {
      return invokeEdgeFunction('page-view-event', {
        path: item.page_url || item.path || '/',
        title: item.title || item.page_title,
        visitor_id: item.visitor_id,
        session_id: item.session_id,
        duration_ms: item.duration_ms,
      });
    }

    if (eventName.includes('session')) {
      return invokeEdgeFunction('session-event', {
        event_name: eventName.includes('end') ? 'session_end' : 'session_start',
        session_id: item.session_id || 'unknown_session',
        visitor_id: item.visitor_id,
        initial_landing: item.landing_page || item.page_url,
        duration_seconds: item.duration_seconds,
      });
    }

    if (eventName.includes('security') || eventName.includes('rejected') || eventName.includes('alert')) {
      return invokeEdgeFunction('security-event', {
        event_name: item.event_name || 'security_event',
        reason: item.reason || item.description || 'Security Telemetry Event',
        severity: item.severity || 'WARN',
        visitor_id: item.visitor_id,
        session_id: item.session_id,
      });
    }

    // Default: CTA Click / Interaction
    return invokeEdgeFunction('cta-click-event', {
      cta_id: item.cta_id || item.element_id || item.eventId || 'generic_cta',
      cta_text: item.element_text || item.cta_text || item.label || 'Interaction',
      target_url: item.target_url || item.destination,
      page_url: item.page_url,
      visitor_id: item.visitor_id,
      session_id: item.session_id,
    });
  });

  const [sheetsResult, ...supabaseResults] = await Promise.allSettled([
    sheetsPromise,
    ...supabasePromises,
  ]);

  const sheetsSuccess = sheetsResult.status === 'fulfilled' && sheetsResult.value !== null;
  const supabaseConfirmed = supabaseResults.filter(
    (r) => r.status === 'fulfilled' && (r.value as any)?.ok
  ).length;

  return res.status(200).json({
    success: true,
    total_events: eventList.length,
    destinations: {
      google_sheets: { status: sheetsSuccess ? 'dispatched' : 'unconfirmed' },
      supabase: { confirmed_count: supabaseConfirmed, total: eventList.length },
    },
  });
}

import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  ALL_ROLES,
  requirePermission,
  ROLE_PERMISSION_DEFAULTS,
} from '../rbac.js';
import {
  isSupabaseConfigured,
  sbInsert,
  sbSelect,
  sbUpdate,
  writeAdminAuditLog,
} from '../supabase-admin.js';
import { getRedisClient } from '../redis.js';
import { isAdminSheetsConfigured } from '../google-sheets-admin.js';
import { flushPendingSheetsEvents } from '../activity-logger.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const section = ((req.query.section as string) || 'integrations').trim();

  if (section === 'integrations') {
    const guard = await requirePermission(req, res, 'integrations.read');
    if (!guard) return;

    let redisHealthy = false;
    let redisError: string | null = null;
    if (process.env.REDIS_URL) {
      try {
        const client = await getRedisClient();
        const pong = await client.ping();
        redisHealthy = pong === 'PONG';
      } catch (e: any) {
        redisError = e.message || 'Redis connection failed';
      }
    }

    const supabaseConfigured = isSupabaseConfigured();
    let supabaseHealthy = false;
    if (supabaseConfigured) {
      const check = await sbSelect('platform_users', '?select=id&limit=1');
      supabaseHealthy = check.ok;
    }

    const adminSheetsConfigured = isAdminSheetsConfigured();
    let sheetsHealthy = false;
    let sheetsError: string | null = null;
    if (process.env.GOOGLE_SCRIPT_URL) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const sRes = await fetch(process.env.GOOGLE_SCRIPT_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'sheets_health_check' }),
          signal: controller.signal,
        });
        clearTimeout(timer);
        const sText = await sRes.text();
        const sJson = sText ? JSON.parse(sText) : null;
        sheetsHealthy = Boolean(sRes.ok && sJson && sJson.status === 'ok');
        if (!sheetsHealthy) sheetsError = sJson?.message || `HTTP ${sRes.status}`;
      } catch (e: any) {
        sheetsError = e?.message || 'Apps Script health check failed';
      }
    }

    return res.status(200).json({
      configured: true,
      integrations: [
        {
          name: 'Google Sheets (Admin_Users Tab)',
          status: sheetsHealthy ? 'Connected' : adminSheetsConfigured ? 'Error' : 'Not Connected',
          dataSource: 'Administrator authentication & centralized 10-tab operational logbook',
          configured: adminSheetsConfigured,
          error: sheetsError,
        },
        {
          name: 'Supabase PostgreSQL & Edge Functions',
          status: supabaseHealthy ? 'Connected' : supabaseConfigured ? 'Error' : 'Not Connected',
          dataSource: 'Authoritative relational database (users, leads, consultations, apps, audit_logs)',
          configured: supabaseConfigured,
          error: supabaseConfigured && !supabaseHealthy ? 'Unable to query Supabase REST API or migrations not applied' : null,
        },
        {
          name: 'Redis Cloud',
          status: redisHealthy ? 'Connected' : process.env.REDIS_URL ? 'Error' : 'Not Connected',
          dataSource: 'Session store, rate limiting, and retry queue',
          configured: Boolean(process.env.REDIS_URL),
          error: redisError,
        },
        {
          name: 'Google Sheets & Apps Script',
          status: sheetsHealthy ? 'Connected' : process.env.GOOGLE_SCRIPT_URL ? 'Error' : 'Not Connected',
          dataSource: 'User registrations, activity logbooks & session telemetry',
          configured: Boolean(process.env.GOOGLE_SCRIPT_URL),
          error: sheetsError,
        },
        {
          name: 'Google Analytics / Traffic Script',
          status: process.env.GOOGLE_ANALYTICS_SCRIPT_URL ? 'Configured' : 'Not Connected',
          dataSource: 'Website traffic & spreadsheet telemetry',
          configured: Boolean(process.env.GOOGLE_ANALYTICS_SCRIPT_URL),
          error: null,
        },
        {
          name: 'Resend Email Service',
          status: process.env.RESEND_API_KEY ? 'Configured' : 'Not Connected',
          dataSource: 'Transactional notifications & verification emails',
          configured: Boolean(process.env.RESEND_API_KEY),
          error: null,
        },
      ],
    });
  }

  if (section === 'flush-sheets-queue' && req.method === 'POST') {
    const guard = await requirePermission(req, res, 'integrations.read');
    if (!guard) return;
    const flushed = await flushPendingSheetsEvents(20);
    return res.status(200).json({ success: true, ...flushed });
  }

  if (section === 'roles') {
    const guard = await requirePermission(req, res, 'roles.read');
    if (!guard) return;

    return res.status(200).json({
      configured: true,
      roles: ALL_ROLES.map((role) => ({
        role,
        permissions: ROLE_PERMISSION_DEFAULTS[role],
      })),
    });
  }

  if (section === 'analytics') {
    const guard = await requirePermission(req, res, 'analytics.read');
    if (!guard) return;

    if (!isSupabaseConfigured()) {
      return res.status(200).json({
        configured: false,
        dataSource: 'Data source not connected.',
        summary: null,
        events: [],
      });
    }

    const [pageViews, ctaClicks, calcRuns, recentEvents] = await Promise.all([
      sbSelect('audit_logs', '?select=id&event_name=eq.page_view', { countExact: true }),
      sbSelect('audit_logs', '?select=id&event_name=eq.cta_click', { countExact: true }),
      sbSelect('calculator_runs', '?select=id', { countExact: true }),
      sbSelect<any[]>(
        'audit_logs',
        '?select=id,event_name,event_category,metadata,created_at&event_category=in.(ANALYTICS,CONVERSION,CALCULATOR)&order=created_at.desc&limit=30'
      ),
    ]);

    return res.status(200).json({
      configured: true,
      dataSource: 'Supabase PostgreSQL (audit_logs & calculator_runs)',
      summary: {
        pageViews: pageViews.ok ? pageViews.count ?? 0 : 0,
        ctaClicks: ctaClicks.ok ? ctaClicks.count ?? 0 : 0,
        calculatorRuns: calcRuns.ok ? calcRuns.count ?? 0 : 0,
      },
      events: recentEvents.ok ? recentEvents.data || [] : [],
    });
  }

  if (section === 'audit') {
    const guard = await requirePermission(req, res, 'audit.read');
    if (!guard) return;

    if (!isSupabaseConfigured()) {
      return res.status(200).json({ configured: false, logs: [] });
    }

    const result = await sbSelect<any[]>(
      'audit_logs',
      '?select=id,event_name,event_category,metadata,created_at&order=created_at.desc&limit=100'
    );
    return res.status(200).json({
      configured: true,
      dataSource: 'Supabase PostgreSQL (audit_logs)',
      logs: result.ok ? result.data || [] : [],
    });
  }

  if (section === 'content') {
    if (req.method === 'GET') {
      const guard = await requirePermission(req, res, 'content.read');
      if (!guard) return;
      if (!isSupabaseConfigured()) return res.status(200).json({ configured: false, items: [] });

      const result = await sbSelect<any[]>('platform_content', '?order=updated_at.desc');
      return res.status(200).json({
        configured: true,
        dataSource: 'Supabase PostgreSQL (platform_content)',
        items: result.ok ? result.data || [] : [],
      });
    }

    if (req.method === 'POST') {
      const guard = await requirePermission(req, res, 'content.write');
      if (!guard) return;
      const { contentKey, title, contentType, body, status } = req.body || {};
      if (!contentKey || !title) return res.status(400).json({ error: 'contentKey and title are required.' });

      const insertRes = await sbInsert<any[]>('platform_content', {
        content_key: String(contentKey).trim(),
        title: String(title).trim(),
        content_type: String(contentType || 'Announcement').trim(),
        body: String(body || ''),
        status: ['Published', 'Draft', 'Archived'].includes(status) ? status : 'Draft',
        updated_by: guard.auth.userId,
      });
      if (!insertRes.ok) return res.status(insertRes.status).json({ error: insertRes.error });

      await writeAdminAuditLog({
        eventName: 'CONTENT_ITEM_CREATED',
        actorUserId: guard.auth.userId,
        targetType: 'platform_content',
        targetId: String(contentKey),
        result: 'SUCCESS',
      });
      return res.status(201).json({ success: true, item: insertRes.data?.[0] });
    }
  }

  if (section === 'settings') {
    if (req.method === 'GET') {
      const guard = await requirePermission(req, res, 'settings.read');
      if (!guard) return;
      if (!isSupabaseConfigured()) return res.status(200).json({ configured: false, settings: [] });

      const result = await sbSelect<any[]>('platform_settings', '?order=setting_key.asc');
      return res.status(200).json({
        configured: true,
        dataSource: 'Supabase PostgreSQL (platform_settings)',
        settings: result.ok ? result.data || [] : [],
      });
    }

    if (req.method === 'PATCH') {
      const guard = await requirePermission(req, res, 'settings.write');
      if (!guard) return;
      const { settingKey, settingValue } = req.body || {};
      if (!settingKey) return res.status(400).json({ error: 'settingKey is required.' });

      const existing = await sbSelect<any[]>(
        'platform_settings',
        `?setting_key=eq.${encodeURIComponent(settingKey)}&limit=1`
      );
      const op =
        existing.ok && existing.data && existing.data.length > 0
          ? sbUpdate('platform_settings', `?setting_key=eq.${encodeURIComponent(settingKey)}`, {
              setting_value: settingValue ?? {},
              updated_by: guard.auth.userId,
            })
          : sbInsert('platform_settings', {
              setting_key: String(settingKey),
              setting_value: settingValue ?? {},
              updated_by: guard.auth.userId,
            });
      const r = await op;
      if (!r.ok) return res.status(r.status).json({ error: r.error });

      await writeAdminAuditLog({
        eventName: 'PLATFORM_SETTING_UPDATED',
        actorUserId: guard.auth.userId,
        targetType: 'platform_settings',
        targetId: String(settingKey),
        result: 'SUCCESS',
      });
      return res.status(200).json({ success: true });
    }
  }

  return res.status(400).json({ error: 'Unsupported section or method.' });
}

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
import { flushPendingSheetsEvents, sanitizeLogValue } from '../activity-logger.js';
import { buildDateFilter, getRangeBounds } from './date-range.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const section = ((req.query.section as string) || 'integrations').trim();

  if (section === 'integrations') {
    const guard = await requirePermission(req, res, 'integrations.read');
    if (!guard) return;

    let redisHealthy = false;
    let redisError: string | null = null;
    let redisLatencyMs: number | null = null;
    if (process.env.REDIS_URL) {
      const t0 = Date.now();
      try {
        const client = await getRedisClient();
        const pong = await client.ping();
        redisLatencyMs = Date.now() - t0;
        redisHealthy = pong === 'PONG';
      } catch (e: any) {
        redisLatencyMs = Date.now() - t0;
        redisError = e.message || 'Redis connection failed';
      }
    }

    const supabaseConfigured = isSupabaseConfigured();
    let supabaseHealthy = false;
    let supabaseLatencyMs: number | null = null;
    if (supabaseConfigured) {
      const t0 = Date.now();
      const check = await sbSelect('platform_users', '?select=id&limit=1');
      supabaseLatencyMs = Date.now() - t0;
      supabaseHealthy = check.ok;
    }

    const adminSheetsConfigured = isAdminSheetsConfigured();
    let sheetsHealthy = false;
    let sheetsError: string | null = null;
    let sheetsLatencyMs: number | null = null;
    if (process.env.GOOGLE_SCRIPT_URL) {
      const t0 = Date.now();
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
        sheetsLatencyMs = Date.now() - t0;
        const sText = await sRes.text();
        const sJson = sText ? JSON.parse(sText) : null;
        sheetsHealthy = Boolean(sRes.ok && sJson && sJson.status === 'ok');
        if (!sheetsHealthy) sheetsError = sJson?.message || `HTTP ${sRes.status}`;
      } catch (e: any) {
        sheetsLatencyMs = Date.now() - t0;
        sheetsError = e?.message || 'Apps Script health check failed';
      }
    }

    const [pendingQueueRes, failedQueueRes, deliveredQueueRes, recentErrorsRes, custIntRes] = supabaseConfigured
      ? await Promise.all([
          sbSelect('sheets_delivery_queue', '?select=id&status=eq.pending', { countExact: true }),
          sbSelect('sheets_delivery_queue', '?select=id&status=eq.failed', { countExact: true }),
          sbSelect('sheets_delivery_queue', '?select=id&status=eq.delivered', { countExact: true }),
          sbSelect<any[]>(
            'sheets_delivery_queue',
            '?select=id,event_id,tab_name,status,attempts,last_error,created_at&status=in.(pending,failed)&order=created_at.desc&limit=15'
          ),
          sbSelect<any[]>(
            'tenant_integrations',
            '?select=id,user_id,provider_key,connection_status,last_successful_sync_at,last_sync_attempt_at,imported_record_count,last_error&order=updated_at.desc&limit=50'
          ),
        ])
      : [null, null, null, null, null];

    const customerIntegrations = (
      custIntRes && custIntRes.ok && Array.isArray(custIntRes.data) ? custIntRes.data : []
    ).map((row) => ({
      id: row.id,
      tenantMasked: String(row.user_id || '').slice(0, 6) + '***',
      providerKey: row.provider_key,
      connectionStatus: row.connection_status,
      lastSuccessfulSyncAt: row.last_successful_sync_at,
      lastSyncAttemptAt: row.last_sync_attempt_at,
      importedRecordCount: row.imported_record_count ?? 0,
      lastError: row.last_error || null,
    }));

    return res.status(200).json({
      configured: true,
      checkedAt: new Date().toISOString(),
      queueSummary: {
        pending: pendingQueueRes?.ok ? pendingQueueRes.count ?? 0 : 0,
        failed: failedQueueRes?.ok ? failedQueueRes.count ?? 0 : 0,
        delivered: deliveredQueueRes?.ok ? deliveredQueueRes.count ?? 0 : 0,
        recentErrors: recentErrorsRes?.ok ? recentErrorsRes.data || [] : [],
      },
      customerIntegrations,
      integrations: [
        {
          name: 'Google Sheets (Admin_Users Tab)',
          status: sheetsHealthy ? 'Connected' : adminSheetsConfigured ? 'Error' : 'Not Connected',
          dataSource: 'Administrator authentication & centralized 10-tab operational logbook',
          configured: adminSheetsConfigured,
          latencyMs: sheetsLatencyMs,
          error: sheetsError,
        },
        {
          name: 'Supabase PostgreSQL & Edge Functions',
          status: supabaseHealthy ? 'Connected' : supabaseConfigured ? 'Error' : 'Not Connected',
          dataSource: 'Authoritative relational database (users, leads, consultations, apps, audit_logs)',
          configured: supabaseConfigured,
          latencyMs: supabaseLatencyMs,
          error: supabaseConfigured && !supabaseHealthy ? 'Unable to query Supabase REST API or migrations not applied' : null,
        },
        {
          name: 'Redis Cloud',
          status: redisHealthy ? 'Connected' : process.env.REDIS_URL ? 'Error' : 'Not Connected',
          dataSource: 'Session store, rate limiting, and retry queue',
          configured: Boolean(process.env.REDIS_URL),
          latencyMs: redisLatencyMs,
          error: redisError,
        },
        {
          name: 'Google Sheets & Apps Script',
          status: sheetsHealthy ? 'Connected' : process.env.GOOGLE_SCRIPT_URL ? 'Error' : 'Not Connected',
          dataSource: 'User registrations, activity logbooks & session telemetry',
          configured: Boolean(process.env.GOOGLE_SCRIPT_URL),
          latencyMs: sheetsLatencyMs,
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

    const [usersRoleRes, roleAuditRes, deniedAuditRes] = isSupabaseConfigured()
      ? await Promise.all([
          sbSelect<any[]>('platform_users', '?select=role,account_status&limit=500'),
          sbSelect<any[]>(
            'audit_logs',
            '?select=id,event_name,event_category,metadata,created_at&event_name=in.(ADMIN_ROLE_CHANGED,role_changed)&order=created_at.desc&limit=30'
          ),
          sbSelect<any[]>(
            'audit_logs',
            '?select=id,event_name,event_category,metadata,created_at&event_category=in.(SECURITY,security_logs)&order=created_at.desc&limit=30'
          ),
        ])
      : [null, null, null];

    const roleCounts: Record<string, number> = {};
    for (const r of ALL_ROLES) roleCounts[r] = 0;
    for (const u of usersRoleRes?.ok && Array.isArray(usersRoleRes.data) ? usersRoleRes.data : []) {
      const rl = String(u.role || 'USER');
      roleCounts[rl] = (roleCounts[rl] || 0) + 1;
    }

    return res.status(200).json({
      configured: true,
      roles: ALL_ROLES.map((role) => ({
        role,
        userCount: roleCounts[role] ?? 0,
        permissions: ROLE_PERMISSION_DEFAULTS[role],
      })),
      roleDistribution: Object.entries(roleCounts).map(([name, value]) => ({ name, value })),
      roleChangeHistory: roleAuditRes?.ok ? roleAuditRes.data || [] : [],
      securityEvents: deniedAuditRes?.ok ? deniedAuditRes.data || [] : [],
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

    const { fromIso, toIso } = getRangeBounds(
      (req.query.range as string) || '30d',
      req.query.from as string | undefined,
      req.query.to as string | undefined
    );
    const df = buildDateFilter(fromIso, toIso);

    const [pageViews, ctaClicks, calcRuns, leadsCount, consultCount, trafficRowsRes, leadsUaRes] =
      await Promise.all([
        sbSelect('audit_logs', `?select=id&event_name=eq.page_view&${df}`, { countExact: true }),
        sbSelect('audit_logs', `?select=id&event_name=eq.cta_click&${df}`, { countExact: true }),
        sbSelect('calculator_runs', `?select=id&${df}`, { countExact: true }),
        sbSelect('leads', `?select=id&${df}`, { countExact: true }),
        sbSelect('consultations', `?select=id&${df}`, { countExact: true }),
        sbSelect<any[]>(
          'audit_logs',
          `?select=id,event_name,event_category,metadata,created_at&event_name=in.(page_view,cta_click)&${df}&order=created_at.desc&limit=1000`
        ),
        sbSelect<any[]>('leads', `?select=user_agent,source&${df}&limit=500`),
      ]);

    const rows = trafficRowsRes.ok && Array.isArray(trafficRowsRes.data) ? trafficRowsRes.data : [];
    const visitorSet = new Set<string>();
    const dailyMap = new Map<string, { date: string; pageViews: number; ctaClicks: number }>();
    const pageMap = new Map<string, { path: string; pageViews: number; ctaClicks: number }>();
    const refMap = new Map<string, number>();

    for (const r of rows) {
      const m = r.metadata || {};
      if (m.visitor_id) visitorSet.add(String(m.visitor_id));
      const day = (r.created_at || '').slice(0, 10);
      if (day) {
        const d = dailyMap.get(day) || { date: day, pageViews: 0, ctaClicks: 0 };
        if (r.event_name === 'page_view') d.pageViews += 1;
        if (r.event_name === 'cta_click') d.ctaClicks += 1;
        dailyMap.set(day, d);
      }
      const p = String(m.path || m.page_url || '/').trim() || '/';
      const pe = pageMap.get(p) || { path: p, pageViews: 0, ctaClicks: 0 };
      if (r.event_name === 'page_view') pe.pageViews += 1;
      if (r.event_name === 'cta_click') pe.ctaClicks += 1;
      pageMap.set(p, pe);

      if (m.referrer) {
        refMap.set(String(m.referrer), (refMap.get(String(m.referrer)) || 0) + 1);
      }
    }

    const deviceMap = new Map<string, number>();
    const browserMap = new Map<string, number>();
    for (const l of leadsUaRes.ok && Array.isArray(leadsUaRes.data) ? leadsUaRes.data : []) {
      const ua = String(l.user_agent || '');
      if (!ua) continue;
      const dev = /mobile|android|iphone/i.test(ua) ? 'Mobile' : /ipad|tablet/i.test(ua) ? 'Tablet' : 'Desktop';
      deviceMap.set(dev, (deviceMap.get(dev) || 0) + 1);
      const br = /edg/i.test(ua)
        ? 'Edge'
        : /chrome/i.test(ua)
        ? 'Chrome'
        : /firefox/i.test(ua)
        ? 'Firefox'
        : /safari/i.test(ua)
        ? 'Safari'
        : 'Other';
      browserMap.set(br, (browserMap.get(br) || 0) + 1);
    }

    const pagesSorted = Array.from(pageMap.values()).sort((a, b) => b.pageViews - a.pageViews);
    const pvCount = pageViews.ok ? pageViews.count ?? 0 : 0;
    const ctaCount = ctaClicks.ok ? ctaClicks.count ?? 0 : 0;
    const lCount = leadsCount.ok ? leadsCount.count ?? 0 : 0;
    const cCount = consultCount.ok ? consultCount.count ?? 0 : 0;

    return res.status(200).json({
      configured: true,
      dataSource: 'Supabase PostgreSQL (audit_logs, calculator_runs, leads)',
      summary: {
        pageViews: pvCount,
        uniqueVisitors: visitorSet.size > 0 ? visitorSet.size : null,
        ctaClicks: ctaCount,
        calculatorRuns: calcRuns.ok ? calcRuns.count ?? 0 : 0,
        leads: lCount,
        consultations: cCount,
      },
      charts: {
        dailyTraffic: Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
        topPages: pagesSorted.slice(0, 12),
        leastVisitedPages: [...pagesSorted].reverse().slice(0, 8),
        referrerDistribution: Array.from(refMap.entries()).map(([name, value]) => ({ name, value })),
        deviceDistribution: Array.from(deviceMap.entries()).map(([name, value]) => ({ name, value })),
        browserDistribution: Array.from(browserMap.entries()).map(([name, value]) => ({ name, value })),
        conversionFunnel: [
          { stage: 'Page Views', count: pvCount },
          { stage: 'CTA Clicks', count: ctaCount },
          { stage: 'Leads', count: lCount },
          { stage: 'Consultations', count: cCount },
        ],
      },
      events: rows.slice(0, 30),
    });
  }

  if (section === 'audit') {
    const guard = await requirePermission(req, res, 'audit.read');
    if (!guard) return;

    if (!isSupabaseConfigured()) {
      return res.status(200).json({ configured: false, logs: [], total: 0 });
    }

    const search = ((req.query.search as string) || '').trim().toLowerCase();
    const category = ((req.query.category as string) || '').trim();
    const outcome = ((req.query.outcome as string) || '').trim().toUpperCase();
    const page = Math.max(1, parseInt((req.query.page as string) || '1', 10) || 1);
    const pageSize = Math.min(50, Math.max(10, parseInt((req.query.pageSize as string) || '25', 10) || 25));

    const { fromIso, toIso } = getRangeBounds(
      (req.query.range as string) || '30d',
      req.query.from as string | undefined,
      req.query.to as string | undefined
    );
    const filters: string[] = [buildDateFilter(fromIso, toIso)];
    if (category && category !== 'ALL') {
      filters.push(`event_category=eq.${encodeURIComponent(category)}`);
    }

    const result = await sbSelect<any[]>(
      'audit_logs',
      `?select=id,event_name,event_category,metadata,created_at&${filters.join('&')}&order=created_at.desc&limit=300`
    );

    const rawLogs = (result.ok ? result.data || [] : []).map((row) => ({
      ...row,
      metadata: sanitizeLogValue(row.metadata || {}),
    }));

    const filtered = rawLogs.filter((row) => {
      const m = (row.metadata || {}) as Record<string, any>;
      if (outcome && outcome !== 'ALL') {
        const rowOutcome = String(m.outcome || m.result || '').toUpperCase();
        if (rowOutcome !== outcome) return false;
      }
      if (search) {
        const hay = `${row.id} ${row.event_name} ${row.event_category} ${m.actorId || m.actor_user_id || ''} ${m.eventId || ''} ${m.targetRecordId || m.target_id || ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const start = (page - 1) * pageSize;
    return res.status(200).json({
      configured: true,
      dataSource: 'Supabase PostgreSQL (audit_logs)',
      logs: filtered.slice(start, start + pageSize),
      total: filtered.length,
      page,
      pageSize,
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

      const [settingsRes, bootstrapRes, queuePendingRes, configHistoryRes] = await Promise.all([
        sbSelect<any[]>('platform_settings', '?order=setting_key.asc'),
        sbSelect<any[]>('bootstrap_state', '?select=completed,bootstrapped_user_id,completed_at&limit=1'),
        sbSelect('sheets_delivery_queue', '?select=id&status=eq.pending', { countExact: true }),
        sbSelect<any[]>(
          'audit_logs',
          '?select=id,event_name,metadata,created_at&event_name=eq.PLATFORM_SETTING_UPDATED&order=created_at.desc&limit=20'
        ),
      ]);

      return res.status(200).json({
        configured: true,
        dataSource: 'Supabase PostgreSQL (platform_settings)',
        settings: settingsRes.ok ? settingsRes.data || [] : [],
        platformPolicy: {
          jwtIssuer: process.env.JWT_ISSUER || 'profitmachines-auth',
          jwtAudience: process.env.JWT_AUDIENCE || 'profitmachines-client',
          accessTokenTtlSeconds: Number(process.env.JWT_ACCESS_TTL_SECONDS || 900),
          redisSessionTtlDays: 7,
          redisConfigured: Boolean(process.env.REDIS_URL),
          supabaseConfigured: isSupabaseConfigured(),
          sheetsConfigured: Boolean(process.env.GOOGLE_SCRIPT_URL),
          bootstrapCompleted: Boolean(bootstrapRes.ok && bootstrapRes.data?.[0]?.completed),
          pendingSheetsQueue: queuePendingRes.ok ? queuePendingRes.count ?? 0 : 0,
        },
        configHistory: configHistoryRes.ok ? configHistoryRes.data || [] : [],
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

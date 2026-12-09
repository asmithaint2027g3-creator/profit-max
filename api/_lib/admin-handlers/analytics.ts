import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requirePermission } from '../rbac.js';
import { isSupabaseConfigured, sbSelect, writeAdminAuditLog } from '../supabase-admin.js';
import { DEFAULT_APP_URLS } from '../app-urls.js';
import { DISABLED_SPEC_REVIEW_MODELS } from '../model-engine/types.js';
import { buildDateFilter, getRangeBounds } from './date-range.js';

const NINE_TOOLS_CATALOG = [
  'TOOL 01: Revenue Calculator',
  'TOOL 02: Sales Velocity Calculator',
  'TOOL 03: CAC & LTV Calculator',
  'TOOL 04: Marketing ROI Calculator',
  'TOOL 05: Pipeline Coverage Calculator',
  'TOOL 06: Churn Impact Calculator',
  'TOOL 07: Pricing Elasticity Calculator',
  'TOOL 08: GTM Capacity Calculator',
  'TOOL 09: AI Readiness Diagnostic',
];

async function probeUrl(name: string, url: string) {
  const t0 = Date.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(url, { method: 'GET', signal: controller.signal });
    clearTimeout(timer);
    return {
      name,
      url,
      healthy: res.ok,
      statusCode: res.status,
      latencyMs: Date.now() - t0,
      checkedAt: new Date().toISOString(),
    };
  } catch (err: any) {
    return {
      name,
      url,
      healthy: false,
      statusCode: 0,
      latencyMs: Date.now() - t0,
      error: err?.message || 'Health probe failed',
      checkedAt: new Date().toISOString(),
    };
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const section = ((req.query.section as string) || 'tools').trim();
  const { range, fromIso, toIso } = getRangeBounds(
    (req.query.range as string) || '30d',
    req.query.from as string | undefined,
    req.query.to as string | undefined
  );
  const df = buildDateFilter(fromIso, toIso);

  if (section === 'tools' || section === 'models') {
    const guard = await requirePermission(req, res, 'analytics.read');
    if (!guard) return;
    if (!isSupabaseConfigured()) {
      return res.status(200).json({ configured: false, section, data: null });
    }

    const toolFilter = ((req.query.tool as string) || '').trim();
    const userFilter = ((req.query.user as string) || '').trim();

    const calcRes = await sbSelect<any[]>(
      'calculator_runs',
      `?select=id,visitor_id,calculator_name,input_parameters,calculated_results,created_at&${df}&order=created_at.desc&limit=1000`
    );
    if (!calcRes.ok) {
      return res.status(calcRes.status).json({ error: calcRes.error || 'Failed to load execution records.' });
    }

    const allRows = calcRes.data || [];
    const isModelSection = section === 'models';
    let filtered = allRows.filter((r) => {
      const isModel = String(r.calculator_name || '').toLowerCase().startsWith('model');
      return isModelSection ? isModel : !isModel;
    });

    if (toolFilter) {
      filtered = filtered.filter((r) =>
        String(r.calculator_name || '').toLowerCase().includes(toolFilter.toLowerCase())
      );
    }
    if (userFilter) {
      filtered = filtered.filter((r) =>
        String(r.visitor_id || '').toLowerCase().includes(userFilter.toLowerCase())
      );
    }

    const byName = new Map<string, number>();
    const byDay = new Map<string, number>();
    const byMonth = new Map<string, number>();
    const byUser = new Map<string, number>();
    let successCount = 0;
    let failedCount = 0;

    for (const r of filtered) {
      const name = r.calculator_name || 'Unknown';
      byName.set(name, (byName.get(name) || 0) + 1);
      const day = (r.created_at || '').slice(0, 10);
      const month = (r.created_at || '').slice(0, 7);
      if (day) byDay.set(day, (byDay.get(day) || 0) + 1);
      if (month) byMonth.set(month, (byMonth.get(month) || 0) + 1);
      const userKey = r.visitor_id || 'anonymous';
      byUser.set(userKey, (byUser.get(userKey) || 0) + 1);

      const hasResult = r.calculated_results && Object.keys(r.calculated_results).length > 0;
      if (hasResult) successCount++;
      else failedCount++;
    }

    const usageBreakdown = Array.from(byName.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    const recentRuns = filtered.slice(0, 50).map((r) => ({
      id: r.id,
      name: r.calculator_name,
      userId: r.visitor_id || 'anonymous',
      status: r.calculated_results && Object.keys(r.calculated_results).length > 0 ? 'Success' : 'Incomplete',
      createdAt: r.created_at,
    }));

    return res.status(200).json({
      configured: true,
      section,
      range: { range, fromIso, toIso },
      catalogCount: isModelSection ? 25 : 9,
      catalogNames: isModelSection ? undefined : NINE_TOOLS_CATALOG,
      summary: {
        totalExecutions: filtered.length,
        successfulExecutions: successCount,
        failedExecutions: failedCount,
        uniqueUsers: byUser.size,
        mostUsed: usageBreakdown[0] || null,
        leastUsed: usageBreakdown[usageBreakdown.length - 1] || null,
      },
      usageBreakdown,
      dailyTrend: Array.from(byDay.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({ date, count })),
      monthlyTrend: Array.from(byMonth.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, count]) => ({ month, count })),
      userBreakdown: Array.from(byUser.entries())
        .map(([userId, count]) => ({ userId, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 20),
      recentRuns,
    });
  }

  if (section === 'app-health') {
    const guard = await requirePermission(req, res, 'apps.read');
    if (!guard) return;

    const [probes, appsRes, usersRes, errLogsRes] = await Promise.all([
      Promise.all([
        probeUrl('Digital Presence', DEFAULT_APP_URLS.digital_presence),
        probeUrl('Unified Customer Application', DEFAULT_APP_URLS.customer),
        probeUrl('Admin Console', DEFAULT_APP_URLS.admin),
      ]),
      sbSelect<any[]>('applications', '?order=created_at.desc'),
      sbSelect<any[]>('platform_users', '?select=admin_access,tools_access,analytics_access,account_status'),
      sbSelect<any[]>(
        'audit_logs',
        '?select=id,event_name,event_category,metadata,created_at&order=created_at.desc&limit=100'
      ),
    ]);

    const userRows = usersRes.ok && Array.isArray(usersRes.data) ? usersRes.data : [];
    const activeUsers = userRows.filter((u) => u.account_status === 'Active');
    const errLogs = (errLogsRes.ok && Array.isArray(errLogsRes.data) ? errLogsRes.data : []).filter((l) => {
      const n = String(l.event_name || '').toUpperCase();
      return n.includes('FAILED') || n.includes('ERROR') || n.includes('DENIED');
    });

    return res.status(200).json({
      configured: true,
      checkedAt: new Date().toISOString(),
      deployments: probes,
      registeredApps: appsRes.ok ? appsRes.data || [] : [],
      disabledModels: Array.from(DISABLED_SPEC_REVIEW_MODELS).sort(),
      entitlementCounts: {
        digitalPresence: activeUsers.length,
        customerWorkspace: activeUsers.filter((u) => u.tools_access || u.analytics_access).length,
        tools: activeUsers.filter((u) => u.tools_access).length,
        analytics: activeUsers.filter((u) => u.analytics_access).length,
        admin: activeUsers.filter((u) => u.admin_access).length,
      },
      recentErrors: errLogs.slice(0, 20),
    });
  }

  if (section === 'search') {
    const guard = await requirePermission(req, res, 'admin.access');
    if (!guard) return;

    const q = ((req.query.q as string) || '').trim();
    if (!q || q.length < 2) {
      return res.status(200).json({ users: [], leads: [], applications: [], audits: [] });
    }
    const pattern = encodeURIComponent(`*${q}*`);
    const [usersRes, leadsRes, appsRes, auditsRes] = await Promise.all([
      sbSelect<any[]>(
        'platform_users',
        `?select=id,user_id,full_name,email,role,account_status&or=(full_name.ilike.${pattern},email.ilike.${pattern},user_id.ilike.${pattern})&limit=8`
      ),
      sbSelect<any[]>(
        'leads',
        `?select=id,submission_id,full_name,email,status,created_at&or=(full_name.ilike.${pattern},email.ilike.${pattern})&limit=8`
      ),
      sbSelect<any[]>(
        'applications',
        `?select=id,name,slug,app_url,status&or=(name.ilike.${pattern},slug.ilike.${pattern})&limit=6`
      ),
      sbSelect<any[]>(
        'audit_logs',
        `?select=id,event_name,event_category,created_at&event_name=ilike.${pattern}&order=created_at.desc&limit=8`
      ),
    ]);

    return res.status(200).json({
      users: usersRes.ok ? usersRes.data || [] : [],
      leads: leadsRes.ok ? leadsRes.data || [] : [],
      applications: appsRes.ok ? appsRes.data || [] : [],
      audits: auditsRes.ok ? auditsRes.data || [] : [],
    });
  }

  if (section === 'notifications') {
    const guard = await requirePermission(req, res, 'admin.access');
    if (!guard) return;

    const [auditRes, queueRes] = await Promise.all([
      sbSelect<any[]>(
        'audit_logs',
        '?select=id,event_name,event_category,metadata,created_at&order=created_at.desc&limit=80'
      ),
      sbSelect<any[]>(
        'sheets_delivery_queue',
        '?select=id,event_id,tab_name,status,last_error,created_at&status=in.(pending,failed)&order=created_at.desc&limit=15'
      ),
    ]);

    const alerts: Array<{ id: string; severity: 'high' | 'medium' | 'info'; title: string; detail: string; createdAt: string }> = [];
    for (const a of auditRes.ok && Array.isArray(auditRes.data) ? auditRes.data : []) {
      const name = String(a.event_name || '').toUpperCase();
      if (name.includes('FAILED') || name.includes('DENIED') || name.includes('ERROR')) {
        alerts.push({
          id: a.id,
          severity: name.includes('DENIED') || name.includes('LOGIN') ? 'high' : 'medium',
          title: a.event_name,
          detail: a.metadata?.actorId || a.metadata?.actorUserId || a.event_category || 'Security event',
          createdAt: a.created_at,
        });
      }
    }
    for (const q of queueRes.ok && Array.isArray(queueRes.data) ? queueRes.data : []) {
      alerts.push({
        id: q.id,
        severity: q.status === 'failed' ? 'high' : 'info',
        title: `Sheets Sync ${q.status}: ${q.tab_name}`,
        detail: q.last_error || q.event_id,
        createdAt: q.created_at,
      });
    }

    alerts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return res.status(200).json({ configured: true, notifications: alerts.slice(0, 25) });
  }

  if (section === 'export') {
    const guard = await requirePermission(req, res, 'audit.read');
    if (!guard) return;
    const reportType = ((req.query.type as string) || 'users').trim();

    await writeAdminAuditLog({
      eventName: 'SENSITIVE_REPORT_EXPORT',
      actorUserId: guard.auth.userId,
      targetType: 'report',
      targetId: reportType,
      result: 'SUCCESS',
      metadata: { reportType, range, fromIso, toIso },
    });

    let rows: any[] = [];
    if (reportType === 'users' || reportType === 'permissions') {
      const r = await sbSelect<any[]>(
        'platform_users',
        '?select=user_id,full_name,email,role,account_status,admin_access,tools_access,analytics_access,last_login_at,created_at&order=created_at.desc&limit=500'
      );
      rows = r.ok ? r.data || [] : [];
    } else if (reportType === 'leads') {
      const r = await sbSelect<any[]>('leads', `?select=submission_id,full_name,email,status,source,created_at&${df}&order=created_at.desc&limit=500`);
      rows = r.ok ? r.data || [] : [];
    } else if (reportType === 'consultations') {
      const r = await sbSelect<any[]>('consultations', `?select=*&${df}&order=created_at.desc&limit=500`);
      rows = r.ok ? r.data || [] : [];
    } else if (reportType === 'tools' || reportType === 'models') {
      const r = await sbSelect<any[]>('calculator_runs', `?select=id,visitor_id,calculator_name,created_at&${df}&order=created_at.desc&limit=500`);
      const all = r.ok ? r.data || [] : [];
      rows = all.filter((x) =>
        reportType === 'models'
          ? String(x.calculator_name || '').toLowerCase().startsWith('model')
          : !String(x.calculator_name || '').toLowerCase().startsWith('model')
      );
    } else if (reportType === 'security' || reportType === 'admin_activity') {
      const r = await sbSelect<any[]>('audit_logs', `?select=id,event_name,event_category,created_at&${df}&order=created_at.desc&limit=500`);
      rows = r.ok ? r.data || [] : [];
    }

    return res.status(200).json({
      configured: true,
      reportType,
      generatedBy: guard.auth.userId,
      generatedAt: new Date().toISOString(),
      count: rows.length,
      rows,
    });
  }

  return res.status(400).json({ error: 'Invalid analytics section parameter.' });
}

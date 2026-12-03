import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requirePermission } from '../rbac.js';
import { isSupabaseConfigured, sbSelect } from '../supabase-admin.js';

function getRangeBounds(range: string, fromParam?: string, toParam?: string): { fromIso: string; toIso: string } {
  const now = new Date();
  const toIso = toParam && !isNaN(Date.parse(toParam)) ? new Date(toParam).toISOString() : now.toISOString();
  let start = new Date(now);

  switch (range) {
    case 'today':
      start.setHours(0, 0, 0, 0);
      break;
    case '7d':
      start.setDate(start.getDate() - 7);
      break;
    case '90d':
      start.setDate(start.getDate() - 90);
      break;
    case 'custom':
      if (fromParam && !isNaN(Date.parse(fromParam))) {
        start = new Date(fromParam);
      } else {
        start.setDate(start.getDate() - 30);
      }
      break;
    case '30d':
    default:
      start.setDate(start.getDate() - 30);
      break;
  }

  return { fromIso: start.toISOString(), toIso };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const guard = await requirePermission(req, res, 'admin.access');
  if (!guard) return;

  const range = (req.query.range as string) || '30d';
  const { fromIso, toIso } = getRangeBounds(
    range,
    req.query.from as string | undefined,
    req.query.to as string | undefined
  );

  if (!isSupabaseConfigured()) {
    return res.status(200).json({
      configured: false,
      dataSource: 'Supabase PostgreSQL (Not Connected)',
      refreshedAt: new Date().toISOString(),
      range: { range, fromIso, toIso },
      metrics: null,
      charts: null,
      recentActivity: [],
    });
  }

  const dateFilter = `created_at=gte.${encodeURIComponent(fromIso)}&created_at=lte.${encodeURIComponent(toIso)}`;

  const [
    totalUsersRes,
    newUsersRes,
    activeUsersRes,
    pendingUsersRes,
    verifiedUsersRes,
    suspendedUsersRes,
    totalAdminsRes,
    totalLeadsRes,
    newEnquiriesRes,
    consultationsRes,
    diagnosticsRes,
    totalAppsRes,
    activeAppsRes,
    pageViewsRes,
    securityEventsRes,
    sheetsQueueRes,
    recentLeadsRes,
    recentAuditRes,
  ] = await Promise.all([
    sbSelect('platform_users', '?select=id', { countExact: true }),
    sbSelect('platform_users', `?select=id&${dateFilter}`, { countExact: true }),
    sbSelect('platform_users', '?select=id&account_status=eq.Active', { countExact: true }),
    sbSelect('platform_users', '?select=id&account_status=eq.Pending', { countExact: true }),
    sbSelect('platform_users', '?select=id&email_verified=eq.true', { countExact: true }),
    sbSelect('platform_users', '?select=id&account_status=eq.Suspended', { countExact: true }),
    sbSelect('platform_users', '?select=id&role=neq.USER', { countExact: true }),
    sbSelect('leads', `?select=id,status,source,created_at&${dateFilter}`, { countExact: true }),
    sbSelect('leads', `?select=id&status=eq.new&${dateFilter}`, { countExact: true }),
    sbSelect('consultations', `?select=id&${dateFilter}`, { countExact: true }),
    sbSelect('diagnostics', `?select=id&${dateFilter}`, { countExact: true }),
    sbSelect('applications', '?select=id', { countExact: true }),
    sbSelect('applications', '?select=id&status=eq.Active', { countExact: true }),
    sbSelect('audit_logs', `?select=id,created_at&event_name=eq.page_view&${dateFilter}`, { countExact: true }),
    sbSelect('audit_logs', `?select=id&event_category=in.(SECURITY,security_logs)&${dateFilter}`, { countExact: true }),
    sbSelect('sheets_delivery_queue', '?select=id&status=eq.pending', { countExact: true }),
    sbSelect<any[]>('leads', `?select=id,full_name,email,status,source,submission_type,created_at&${dateFilter}&order=created_at.desc&limit=100`),
    sbSelect<any[]>('audit_logs', `?select=id,event_name,event_category,metadata,created_at&order=created_at.desc&limit=15`),
  ]);

  const leadsRows = recentLeadsRes.ok && Array.isArray(recentLeadsRes.data) ? recentLeadsRes.data : [];

  // Build real status & source distributions from actual records
  const statusMap = new Map<string, number>();
  const sourceMap = new Map<string, number>();
  const dailyLeadMap = new Map<string, number>();

  for (const row of leadsRows) {
    const st = row.status || 'new';
    statusMap.set(st, (statusMap.get(st) || 0) + 1);

    const src = row.source || row.submission_type || 'direct';
    sourceMap.set(src, (sourceMap.get(src) || 0) + 1);

    const day = (row.created_at || '').slice(0, 10);
    if (day) dailyLeadMap.set(day, (dailyLeadMap.get(day) || 0) + 1);
  }

  return res.status(200).json({
    configured: true,
    dataSource: 'Supabase PostgreSQL',
    refreshedAt: new Date().toISOString(),
    range: { range, fromIso, toIso },
    metrics: {
      totalUsers: totalUsersRes.ok ? totalUsersRes.count ?? 0 : null,
      newRegistrations: newUsersRes.ok ? newUsersRes.count ?? 0 : null,
      activeUsers: activeUsersRes.ok ? activeUsersRes.count ?? 0 : null,
      pendingRegistrations: pendingUsersRes.ok ? pendingUsersRes.count ?? 0 : null,
      verifiedUsers: verifiedUsersRes.ok ? verifiedUsersRes.count ?? 0 : null,
      suspendedUsers: suspendedUsersRes.ok ? suspendedUsersRes.count ?? 0 : null,
      totalAdmins: totalAdminsRes.ok ? totalAdminsRes.count ?? 0 : null,
      totalLeads: totalLeadsRes.ok ? totalLeadsRes.count ?? 0 : null,
      newEnquiries: newEnquiriesRes.ok ? newEnquiriesRes.count ?? 0 : null,
      consultationRequests: consultationsRes.ok ? consultationsRes.count ?? 0 : null,
      diagnosticRequests: diagnosticsRes.ok ? diagnosticsRes.count ?? 0 : null,
      websiteTrafficEvents: pageViewsRes.ok ? pageViewsRes.count ?? 0 : null,
      registeredApplications: totalAppsRes.ok ? totalAppsRes.count ?? 0 : null,
      activeApplications: activeAppsRes.ok ? activeAppsRes.count ?? 0 : null,
      securityEvents: securityEventsRes.ok ? securityEventsRes.count ?? 0 : null,
      sheetsPendingQueue: sheetsQueueRes.ok ? sheetsQueueRes.count ?? 0 : null,
    },
    charts: {
      leadStatusDistribution: Array.from(statusMap.entries()).map(([name, value]) => ({ name, value })),
      enquirySourceDistribution: Array.from(sourceMap.entries()).map(([name, value]) => ({ name, value })),
      leadTrend: Array.from(dailyLeadMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({ date, count })),
    },
    recentActivity: recentAuditRes.ok && Array.isArray(recentAuditRes.data) ? recentAuditRes.data : [],
  });
}

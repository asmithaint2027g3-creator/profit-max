import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requirePermission } from '../rbac.js';
import { isSupabaseConfigured, sbSelect } from '../supabase-admin.js';
import { buildDateFilter, getRangeBounds } from './date-range.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const guard = await requirePermission(req, res, 'admin.access');
  if (!guard) return;

  const { range, fromIso, toIso, prevFromIso, prevToIso } = getRangeBounds(
    (req.query.range as string) || '30d',
    req.query.from as string | undefined,
    req.query.to as string | undefined
  );

  if (!isSupabaseConfigured()) {
    return res.status(200).json({
      configured: false,
      dataSource: 'Supabase PostgreSQL (Not Connected)',
      refreshedAt: new Date().toISOString(),
      range: { range, fromIso, toIso, prevFromIso, prevToIso },
      metrics: null,
      previousMetrics: null,
      charts: null,
      recentActivity: [],
      widgets: null,
    });
  }

  const dateFilter = buildDateFilter(fromIso, toIso);
  const prevDateFilter = buildDateFilter(prevFromIso, prevToIso);
  const now = new Date();
  const todayIso = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
  const weekIso = new Date(now.getTime() - 7 * 86400_000).toISOString();
  const monthIso = new Date(now.getTime() - 30 * 86400_000).toISOString();

  const [
    totalUsersRes,
    newUsersRes,
    prevNewUsersRes,
    regsTodayRes,
    regsWeekRes,
    regsMonthRes,
    activeUsersRes,
    pendingUsersRes,
    verifiedUsersRes,
    suspendedUsersRes,
    totalAdminsRes,
    toolsEntitledRes,
    analyticsEntitledRes,
    adminEntitledRes,
    totalLeadsRes,
    prevLeadsRes,
    newEnquiriesRes,
    consultationsRes,
    prevConsultationsRes,
    diagnosticsRes,
    partnersRes,
    careersRes,
    totalAppsRes,
    activeAppsRes,
    pageViewsRes,
    prevPageViewsRes,
    ctaClicksRes,
    prevCtaClicksRes,
    calcRunsRes,
    calcRunsDetailRes,
    securityEventsRes,
    sheetsQueueRes,
    recentLeadsRes,
    recentRegsRes,
    recentAuditRes,
    userGrowthRes,
    trafficTrendRes,
  ] = await Promise.all([
    sbSelect('platform_users', '?select=id', { countExact: true }),
    sbSelect('platform_users', `?select=id&${dateFilter}`, { countExact: true }),
    sbSelect('platform_users', `?select=id&${prevDateFilter}`, { countExact: true }),
    sbSelect('platform_users', `?select=id&created_at=gte.${encodeURIComponent(todayIso)}`, { countExact: true }),
    sbSelect('platform_users', `?select=id&created_at=gte.${encodeURIComponent(weekIso)}`, { countExact: true }),
    sbSelect('platform_users', `?select=id&created_at=gte.${encodeURIComponent(monthIso)}`, { countExact: true }),
    sbSelect('platform_users', '?select=id&account_status=eq.Active', { countExact: true }),
    sbSelect('platform_users', '?select=id&account_status=eq.Pending', { countExact: true }),
    sbSelect('platform_users', '?select=id&email_verified=eq.true', { countExact: true }),
    sbSelect('platform_users', '?select=id&account_status=eq.Suspended', { countExact: true }),
    sbSelect('platform_users', '?select=id&role=neq.USER', { countExact: true }),
    sbSelect('platform_users', '?select=id&tools_access=eq.true', { countExact: true }),
    sbSelect('platform_users', '?select=id&analytics_access=eq.true', { countExact: true }),
    sbSelect('platform_users', '?select=id&admin_access=eq.true', { countExact: true }),
    sbSelect('leads', `?select=id&${dateFilter}`, { countExact: true }),
    sbSelect('leads', `?select=id&${prevDateFilter}`, { countExact: true }),
    sbSelect('leads', `?select=id&status=eq.new&${dateFilter}`, { countExact: true }),
    sbSelect('consultations', `?select=id&${dateFilter}`, { countExact: true }),
    sbSelect('consultations', `?select=id&${prevDateFilter}`, { countExact: true }),
    sbSelect('diagnostics', `?select=id&${dateFilter}`, { countExact: true }),
    sbSelect('partner_applications', `?select=id&${dateFilter}`, { countExact: true }),
    sbSelect('career_applications', `?select=id&${dateFilter}`, { countExact: true }),
    sbSelect('applications', '?select=id', { countExact: true }),
    sbSelect('applications', '?select=id&status=eq.Active', { countExact: true }),
    sbSelect('audit_logs', `?select=id&event_name=eq.page_view&${dateFilter}`, { countExact: true }),
    sbSelect('audit_logs', `?select=id&event_name=eq.page_view&${prevDateFilter}`, { countExact: true }),
    sbSelect('audit_logs', `?select=id&event_name=eq.cta_click&${dateFilter}`, { countExact: true }),
    sbSelect('audit_logs', `?select=id&event_name=eq.cta_click&${prevDateFilter}`, { countExact: true }),
    sbSelect('calculator_runs', `?select=id&${dateFilter}`, { countExact: true }),
    sbSelect<any[]>('calculator_runs', `?select=id,calculator_name,visitor_id,created_at&${dateFilter}&order=created_at.desc&limit=500`),
    sbSelect('audit_logs', `?select=id&event_category=in.(SECURITY,security_logs)&${dateFilter}`, { countExact: true }),
    sbSelect('sheets_delivery_queue', '?select=id&status=eq.pending', { countExact: true }),
    sbSelect<any[]>('leads', `?select=id,submission_id,full_name,email,status,source,submission_type,created_at&${dateFilter}&order=created_at.desc&limit=100`),
    sbSelect<any[]>('platform_users', '?select=id,user_id,full_name,email,company,role,account_status,email_verified,created_at&order=created_at.desc&limit=8'),
    sbSelect<any[]>('audit_logs', `?select=id,event_name,event_category,metadata,created_at&order=created_at.desc&limit=100`),
    sbSelect<any[]>('platform_users', `?select=created_at&${dateFilter}&order=created_at.asc&limit=500`),
    sbSelect<any[]>('audit_logs', `?select=event_name,created_at&event_name=in.(page_view,cta_click)&${dateFilter}&order=created_at.asc&limit=1000`),
  ]);

  const leadsRows = recentLeadsRes.ok && Array.isArray(recentLeadsRes.data) ? recentLeadsRes.data : [];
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

  const dailyRegMap = new Map<string, number>();
  for (const row of userGrowthRes.ok && Array.isArray(userGrowthRes.data) ? userGrowthRes.data : []) {
    const day = (row.created_at || '').slice(0, 10);
    if (day) dailyRegMap.set(day, (dailyRegMap.get(day) || 0) + 1);
  }

  const dailyTrafficMap = new Map<string, { date: string; pageViews: number; ctaClicks: number }>();
  for (const row of trafficTrendRes.ok && Array.isArray(trafficTrendRes.data) ? trafficTrendRes.data : []) {
    const day = (row.created_at || '').slice(0, 10);
    if (!day) continue;
    const entry = dailyTrafficMap.get(day) || { date: day, pageViews: 0, ctaClicks: 0 };
    if (row.event_name === 'page_view') entry.pageViews += 1;
    if (row.event_name === 'cta_click') entry.ctaClicks += 1;
    dailyTrafficMap.set(day, entry);
  }

  const auditRows = recentAuditRes.ok && Array.isArray(recentAuditRes.data) ? recentAuditRes.data : [];
  const calcRows = calcRunsDetailRes.ok && Array.isArray(calcRunsDetailRes.data) ? calcRunsDetailRes.data : [];
  const toolRunRows = calcRows.filter((r) => !String(r.calculator_name || '').toLowerCase().startsWith('model'));
  const modelRunRows = calcRows.filter((r) => String(r.calculator_name || '').toLowerCase().startsWith('model'));

  const toolTrendMap = new Map<string, number>();
  for (const r of toolRunRows) {
    const day = (r.created_at || '').slice(0, 10);
    if (day) toolTrendMap.set(day, (toolTrendMap.get(day) || 0) + 1);
  }
  const modelTrendMap = new Map<string, number>();
  for (const r of modelRunRows) {
    const day = (r.created_at || '').slice(0, 10);
    if (day) modelTrendMap.set(day, (modelTrendMap.get(day) || 0) + 1);
  }

  let successOps = 0;
  let failedOps = 0;
  let digitalPresenceActivity = 0;
  let toolsActivity = toolRunRows.length;
  let analyticsActivity = modelRunRows.length;
  let adminActivityCount = 0;
  const userActivityMap = new Map<string, number>();

  for (const a of auditRows) {
    const nameUpper = String(a.event_name || '').toUpperCase();
    const catLower = String(a.event_category || '').toLowerCase();
    const outcome = String(a.metadata?.outcome || '').toUpperCase();
    if (nameUpper.includes('FAILED') || nameUpper.includes('DENIED') || nameUpper.includes('ERROR') || outcome === 'FAILED' || outcome === 'DENIED') {
      failedOps++;
    } else {
      successOps++;
    }
    if (catLower.includes('admin') || nameUpper.includes('ADMIN')) {
      adminActivityCount++;
    } else if (a.metadata?.clientId === 'tools') {
      toolsActivity++;
    } else if (a.metadata?.clientId === 'analytics') {
      analyticsActivity++;
    } else {
      digitalPresenceActivity++;
    }
    const day = (a.created_at || '').slice(0, 10);
    if (day) userActivityMap.set(day, (userActivityMap.get(day) || 0) + 1);
  }

  const recentAdminActivity = auditRows.filter((a) =>
    String(a.event_category || '').toLowerCase().includes('admin') ||
    String(a.event_name || '').toUpperCase().includes('ADMIN')
  ).slice(0, 10);
  const recentLogins = auditRows.filter((a) =>
    String(a.event_name || '').toUpperCase().includes('LOGIN')
  ).slice(0, 10);
  const securityAlerts = auditRows.filter((a) =>
    String(a.event_category || '').toLowerCase().includes('security') ||
    String(a.event_name || '').toUpperCase().includes('FAILED') ||
    String(a.event_name || '').toUpperCase().includes('DENIED')
  ).slice(0, 10);

  const pageViews = pageViewsRes.ok ? pageViewsRes.count ?? 0 : null;
  const ctaClicks = ctaClicksRes.ok ? ctaClicksRes.count ?? 0 : null;
  const totalLeads = totalLeadsRes.ok ? totalLeadsRes.count ?? 0 : null;
  const consultationRequests = consultationsRes.ok ? consultationsRes.count ?? 0 : null;
  const totalUsersCount = totalUsersRes.ok ? totalUsersRes.count ?? 0 : null;
  const activeUsersCount = activeUsersRes.ok ? activeUsersRes.count ?? 0 : null;

  return res.status(200).json({
    configured: true,
    dataSource: 'Supabase PostgreSQL',
    refreshedAt: new Date().toISOString(),
    range: { range, fromIso, toIso, prevFromIso, prevToIso },
    metrics: {
      totalUsers: totalUsersCount,
      newRegistrations: newUsersRes.ok ? newUsersRes.count ?? 0 : null,
      newRegistrationsToday: regsTodayRes.ok ? regsTodayRes.count ?? 0 : null,
      newRegistrationsWeek: regsWeekRes.ok ? regsWeekRes.count ?? 0 : null,
      newRegistrationsMonth: regsMonthRes.ok ? regsMonthRes.count ?? 0 : null,
      activeUsers: activeUsersCount,
      inactiveUsers: totalUsersCount !== null && activeUsersCount !== null ? Math.max(0, totalUsersCount - activeUsersCount) : null,
      pendingRegistrations: pendingUsersRes.ok ? pendingUsersRes.count ?? 0 : null,
      verifiedUsers: verifiedUsersRes.ok ? verifiedUsersRes.count ?? 0 : null,
      suspendedUsers: suspendedUsersRes.ok ? suspendedUsersRes.count ?? 0 : null,
      totalAdmins: totalAdminsRes.ok ? totalAdminsRes.count ?? 0 : null,
      toolsEntitledUsers: toolsEntitledRes.ok ? toolsEntitledRes.count ?? 0 : null,
      analyticsEntitledUsers: analyticsEntitledRes.ok ? analyticsEntitledRes.count ?? 0 : null,
      adminEntitledUsers: adminEntitledRes.ok ? adminEntitledRes.count ?? 0 : null,
      totalLeads,
      newEnquiries: newEnquiriesRes.ok ? newEnquiriesRes.count ?? 0 : null,
      consultationRequests,
      diagnosticRequests: diagnosticsRes.ok ? diagnosticsRes.count ?? 0 : null,
      partnerApplications: partnersRes.ok ? partnersRes.count ?? 0 : null,
      careerApplications: careersRes.ok ? careersRes.count ?? 0 : null,
      websiteTrafficEvents: pageViews,
      ctaInteractions: ctaClicks,
      calculatorRuns: calcRunsRes.ok ? calcRunsRes.count ?? 0 : null,
      toolExecutions: toolRunRows.length,
      modelExecutions: modelRunRows.length,
      digitalPresenceActivity,
      toolsActivity,
      analyticsActivity,
      adminActivityCount,
      failedOperations: failedOps,
      successfulOperations: successOps,
      registeredApplications: totalAppsRes.ok ? totalAppsRes.count ?? 0 : null,
      activeApplications: activeAppsRes.ok ? activeAppsRes.count ?? 0 : null,
      securityEvents: securityEventsRes.ok ? securityEventsRes.count ?? 0 : null,
      sheetsPendingQueue: sheetsQueueRes.ok ? sheetsQueueRes.count ?? 0 : null,
      databaseHealthy: totalUsersRes.ok,
    },
    previousMetrics: {
      newRegistrations: prevNewUsersRes.ok ? prevNewUsersRes.count ?? 0 : null,
      totalLeads: prevLeadsRes.ok ? prevLeadsRes.count ?? 0 : null,
      consultationRequests: prevConsultationsRes.ok ? prevConsultationsRes.count ?? 0 : null,
      websiteTrafficEvents: prevPageViewsRes.ok ? prevPageViewsRes.count ?? 0 : null,
      ctaInteractions: prevCtaClicksRes.ok ? prevCtaClicksRes.count ?? 0 : null,
    },
    charts: {
      leadStatusDistribution: Array.from(statusMap.entries()).map(([name, value]) => ({ name, value })),
      enquirySourceDistribution: Array.from(sourceMap.entries()).map(([name, value]) => ({ name, value })),
      leadTrend: Array.from(dailyLeadMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({ date, count })),
      registrationTrend: Array.from(dailyRegMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({ date, count })),
      trafficTrend: Array.from(dailyTrafficMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
      toolsUsageTrend: Array.from(toolTrendMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({ date, count })),
      modelsUsageTrend: Array.from(modelTrendMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({ date, count })),
      userActivityTrend: Array.from(userActivityMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({ date, count })),
      applicationUsageDistribution: [
        { name: 'Digital Presence', value: digitalPresenceActivity },
        { name: 'Tools App', value: toolsActivity },
        { name: 'Analytics App', value: analyticsActivity },
        { name: 'Admin Console', value: adminActivityCount },
      ],
      operationsOutcome: [
        { name: 'Successful', value: successOps },
        { name: 'Failed / Denied', value: failedOps },
      ],
      appUserDistribution: [
        { name: 'Tools Access', value: toolsEntitledRes.ok ? toolsEntitledRes.count ?? 0 : 0 },
        { name: 'Analytics Access', value: analyticsEntitledRes.ok ? analyticsEntitledRes.count ?? 0 : 0 },
        { name: 'Admin Access', value: adminEntitledRes.ok ? adminEntitledRes.count ?? 0 : 0 },
      ],
      conversionFunnel: [
        { stage: 'Page Views', count: pageViews ?? 0 },
        { stage: 'CTA Clicks', count: ctaClicks ?? 0 },
        { stage: 'Leads', count: totalLeads ?? 0 },
        { stage: 'Consultations', count: consultationRequests ?? 0 },
      ],
    },
    recentActivity: auditRows.slice(0, 15),
    widgets: {
      recentRegistrations: recentRegsRes.ok && Array.isArray(recentRegsRes.data) ? recentRegsRes.data : [],
      recentLeads: leadsRows.slice(0, 6),
      recentToolRuns: toolRunRows.slice(0, 8),
      recentModelRuns: modelRunRows.slice(0, 8),
      recentLogins,
      recentAdminActivity,
      securityAlerts,
    },
  });
}

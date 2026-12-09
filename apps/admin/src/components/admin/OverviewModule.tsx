import React from 'react';
import { HorizontalBreakdown, KpiCard, TrendBarChart } from './AdminCharts';

export function OverviewModule({
  overview,
  onNavigate,
}: {
  overview: any;
  onNavigate?: (tab: string) => void;
}) {
  if (!overview) {
    return (
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-8 text-center text-xs text-slate-500">
        Loading live platform telemetry...
      </div>
    );
  }

  const m = overview.metrics || {};
  const c = overview.charts || {};
  const w = overview.widgets || {};

  return (
    <div className="space-y-6">
      {/* 1. User Statistics */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">User Statistics</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          <KpiCard label="Total Registered" value={m.totalUsers} tone="blue" />
          <KpiCard label="Active Users" value={m.activeUsers} tone="emerald" />
          <KpiCard label="Inactive / Pending" value={m.inactiveUsers} />
          <KpiCard label="Today" value={m.newRegistrationsToday} tone="blue" />
          <KpiCard label="This Week" value={m.newRegistrationsWeek} />
          <KpiCard label="This Month" value={m.newRegistrationsMonth} />
          <KpiCard label="Suspended" value={m.suspendedUsers} tone="rose" />
          <KpiCard label="Admin Accounts" value={m.totalAdmins} tone="amber" />
        </div>
      </section>

      {/* 2. Application & Business & System Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Application Statistics
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <KpiCard label="Digital Presence" value={m.digitalPresenceActivity} sub="Events in log" />
            <KpiCard label="Tools Usage" value={m.toolExecutions} tone="blue" sub="Calculator runs" />
            <KpiCard label="Analytics Usage" value={m.modelExecutions} tone="emerald" sub="Model runs" />
            <KpiCard label="Admin Activity" value={m.adminActivityCount} />
            <KpiCard label="Tools Entitled" value={m.toolsEntitledUsers} />
            <KpiCard label="Analytics Entitled" value={m.analyticsEntitledUsers} />
          </div>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Business Statistics
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <KpiCard label="Total Leads" value={m.totalLeads} tone="blue" />
            <KpiCard label="New Enquiries" value={m.newEnquiries} tone="emerald" />
            <KpiCard label="Consultations" value={m.consultationRequests} />
            <KpiCard label="Partner Apps" value={m.partnerApplications} />
            <KpiCard label="Career Apps" value={m.careerApplications} />
            <KpiCard label="Diagnostics" value={m.diagnosticRequests} />
          </div>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            System Statistics
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <KpiCard label="Successful Ops" value={m.successfulOperations} tone="emerald" />
            <KpiCard label="Failed / Denied" value={m.failedOperations} tone="rose" />
            <KpiCard label="Security Events" value={m.securityEvents} tone="amber" />
            <KpiCard
              label="Database Health"
              value={m.databaseHealthy ? 'Healthy' : 'Degraded'}
              tone={m.databaseHealthy ? 'emerald' : 'rose'}
            />
            <KpiCard label="Pending Sheets Sync" value={m.sheetsPendingQueue} />
            <KpiCard label="Registered Apps" value={m.registeredApplications} />
          </div>
        </section>
      </div>

      {/* 3. Dashboard Charts (8 Charts) */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Platform Trends &amp; Distributions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <TrendBarChart
            title="1. User Registration Growth"
            color="#2563EB"
            data={(c.registrationTrend || []).map((x: any) => ({ label: x.date, value: x.count }))}
          />
          <HorizontalBreakdown
            title="2. Application Usage Distribution"
            color="#0F172A"
            items={c.applicationUsageDistribution || []}
          />
          <TrendBarChart
            title="3. Business Tools Usage Trends"
            color="#10B981"
            data={(c.toolsUsageTrend || []).map((x: any) => ({ label: x.date, value: x.count }))}
          />
          <TrendBarChart
            title="4. Analytical Models Usage Trends"
            color="#2563EB"
            data={(c.modelsUsageTrend || []).map((x: any) => ({ label: x.date, value: x.count }))}
          />
          <TrendBarChart
            title="5. Leads & Enquiries Trends"
            color="#10B981"
            data={(c.leadTrend || []).map((x: any) => ({ label: x.date, value: x.count }))}
          />
          <TrendBarChart
            title="6. User Activity Trends"
            color="#2563EB"
            data={(c.userActivityTrend || []).map((x: any) => ({ label: x.date, value: x.count }))}
          />
          <HorizontalBreakdown
            title="7. Successful vs Failed Operations"
            color="#10B981"
            items={c.operationsOutcome || []}
          />
          <HorizontalBreakdown
            title="8. App-Wise User Distribution"
            color="#2563EB"
            items={c.appUserDistribution || []}
          />
        </div>
      </section>

      {/* 4. Recent Activity Feeds */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-2.5">
          <h3 className="text-xs font-bold text-[#020617]">Recent Registrations &amp; Logins</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {(w.recentRegistrations || []).slice(0, 5).map((u: any) => (
              <div key={u.id} className="py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-[#020617] truncate">{u.full_name}</div>
                  <div className="text-[11px] text-slate-500 truncate">{u.email}</div>
                </div>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-semibold">
                  {u.role}
                </span>
              </div>
            ))}
            {(w.recentRegistrations || []).length === 0 && (
              <div className="py-4 text-slate-400">No recent registrations.</div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-2.5">
          <h3 className="text-xs font-bold text-[#020617]">Recent Tool &amp; Model Executions</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {[...(w.recentToolRuns || []), ...(w.recentModelRuns || [])].slice(0, 6).map((r: any) => (
              <div key={r.id} className="py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-[#020617] truncate">{r.calculator_name}</div>
                  <div className="text-[11px] text-slate-500 truncate">{r.visitor_id || 'anonymous'}</div>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">
                  {String(r.created_at || '').slice(0, 10)}
                </span>
              </div>
            ))}
            {(w.recentToolRuns || []).length + (w.recentModelRuns || []).length === 0 && (
              <div className="py-4 text-slate-400">No executions in selected range.</div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-2.5">
          <h3 className="text-xs font-bold text-[#020617]">Recent Admin Actions &amp; Security Alerts</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {[...(w.securityAlerts || []), ...(w.recentAdminActivity || [])].slice(0, 6).map((a: any) => (
              <div key={a.id} className="py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-[#020617] truncate">{a.event_name}</div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {a.metadata?.actorUserId || a.event_category}
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">
                  {String(a.created_at || '').slice(0, 10)}
                </span>
              </div>
            ))}
            {(w.securityAlerts || []).length + (w.recentAdminActivity || []).length === 0 && (
              <div className="py-4 text-slate-400">No recent alerts.</div>
            )}
          </div>
        </div>
      </div>

      {/* Action Centre */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">Action Centre</h3>
          <span className="text-[11px] text-[#64748B]">Click any item to open its management queue</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onNavigate?.('users')}
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-left hover:border-[#2563EB]"
          >
            <div className="text-[11px] text-[#64748B]">Pending Account Reviews</div>
            <div className="mt-1 text-lg font-bold text-[#0F172A]">{m.inactiveUsers ?? 0}</div>
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.('leads')}
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-left hover:border-[#2563EB]"
          >
            <div className="text-[11px] text-[#64748B]">New Enquiries &amp; Leads</div>
            <div className="mt-1 text-lg font-bold text-[#2563EB]">{m.newEnquiries ?? 0}</div>
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.('infra')}
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-left hover:border-[#2563EB]"
          >
            <div className="text-[11px] text-[#64748B]">Pending Sync Queue</div>
            <div className="mt-1 text-lg font-bold text-[#F59E0B]">{m.pendingSheetsQueue ?? 0}</div>
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.('audit')}
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-left hover:border-[#2563EB]"
          >
            <div className="text-[11px] text-[#64748B]">Security Events</div>
            <div className="mt-1 text-lg font-bold text-[#DC2626]">{m.securityEvents ?? 0}</div>
          </button>
        </div>
      </section>
    </div>
  );
}

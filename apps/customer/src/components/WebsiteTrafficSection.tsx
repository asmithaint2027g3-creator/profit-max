import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Eye, Globe, Info, MousePointerClick, Percent, UserCheck, UserPlus, Users } from 'lucide-react';
import type { ExecutiveAnalyticsOutput } from '../lib/executiveAnalyticsEngine';

const TRAFFIC_COLORS = ['#2563EB', '#10B981', '#0F172A', '#38BDF8', '#F59E0B', '#64748B'];

function UnavailableBox({ title, reason, onConnect }: { title: string; reason: string; onConnect?: () => void }) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-[#0F172A]">{title}</h4>
          <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[10px] font-semibold text-[#64748B]">
            UNAVAILABLE
          </span>
        </div>
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-xs text-[#64748B]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
          <span>{reason}</span>
        </div>
      </div>
      {onConnect && (
        <button
          type="button"
          onClick={onConnect}
          className="mt-3 text-left text-xs font-semibold text-[#2563EB] hover:underline"
        >
          Connect Website Traffic Google Sheet →
        </button>
      )}
    </div>
  );
}

export function WebsiteTrafficSection({
  analytics,
  periodLabel,
  prevPeriodLabel,
  onNavigate,
}: {
  analytics: ExecutiveAnalyticsOutput;
  periodLabel: string;
  prevPeriodLabel: string | null;
  onNavigate: (tab: string) => void;
}) {
  const { current, deltas } = analytics;

  const trafficKpis = [
    {
      label: 'Total Website Visitors',
      value: current.visitors !== null ? current.visitors.toLocaleString() : 'Data not available',
      delta: deltas.visitors,
      icon: Users,
    },
    {
      label: 'Total Sessions',
      value: current.sessions !== null ? current.sessions.toLocaleString() : 'Data not available',
      delta: deltas.sessions,
      icon: Globe,
    },
    {
      label: 'Total Page Views',
      value: current.pageViews !== null ? current.pageViews.toLocaleString() : 'Data not available',
      delta: deltas.pageViews,
      icon: Eye,
    },
    ...(current.newVisitors !== null
      ? [
          {
            label: 'New Visitors',
            value: current.newVisitors.toLocaleString(),
            delta: null as number | null,
            icon: UserPlus,
          },
        ]
      : []),
    ...(current.returningVisitors !== null
      ? [
          {
            label: 'Returning Visitors',
            value: current.returningVisitors.toLocaleString(),
            delta: null as number | null,
            icon: UserCheck,
          },
        ]
      : []),
    {
      label: 'Website Leads',
      value: current.websiteLeads !== null ? current.websiteLeads.toLocaleString() : 'Data not available',
      delta: deltas.websiteLeads,
      icon: MousePointerClick,
    },
    {
      label: 'Visitor-to-Lead Rate',
      value: analytics.cohort.visitorToLeadRate !== null ? `${analytics.cohort.visitorToLeadRate}%` : 'Data not available',
      delta: deltas.visitorToLeadRate,
      icon: Percent,
    },
  ];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E2E8F0] bg-white px-5 py-4 shadow-xs">
        <div>
          <h3 className="text-base font-bold text-[#0F172A]">Website Traffic &amp; Acquisition Performance</h3>
          <p className="text-xs text-[#64748B]">
            Driven by imported <code>WEBSITE_TRAFFIC_DATA</code> Google Sheets &amp; velocity records · {periodLabel} ·{' '}
            <span className="font-medium text-[#0F172A]">{analytics.granularity.toUpperCase()}</span> granularity
          </p>
        </div>
        {!analytics.hasTrafficData && (
          <button
            type="button"
            onClick={() => onNavigate('integrations')}
            className="rounded-full bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Connect Traffic Sheet
          </button>
        )}
      </div>

      {/* 7 Traffic KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7">
        {trafficKpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-2xl border border-[#E2E8F0] bg-white p-3.5 shadow-xs">
              <div className="flex items-center justify-between gap-1">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB]">
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[9px] font-semibold text-[#64748B]">
                  PERIOD
                </span>
              </div>
              <div className="mt-2 text-[11px] font-medium text-[#64748B]">{k.label}</div>
              <div className={`mt-0.5 text-base font-bold ${k.value === 'Data not available' ? 'text-[#94A3B8]' : 'text-[#020617]'}`}>
                {k.value}
              </div>
              <div className="mt-0.5 text-[10px] text-[#64748B]">
                {k.delta !== null ? (
                  <span className={k.delta >= 0 ? 'font-semibold text-[#10B981]' : 'font-semibold text-[#DC2626]'}>
                    {k.delta >= 0 ? `+${k.delta}%` : `${k.delta}%`} vs {prevPeriodLabel || 'prior'}
                  </span>
                ) : (
                  periodLabel
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Traffic Charts Grid (7 Charts) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Chart 1: Website Traffic Trends */}
        {analytics.trafficTrendsSeries.length > 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h4 className="text-sm font-bold text-[#0F172A]">Website Traffic Trends</h4>
            <p className="mb-3 text-xs text-[#64748B]">Visitors &amp; Sessions ({analytics.granularity})</p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.trafficTrendsSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 10, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Area type="monotone" dataKey="visitors" name="Visitors" stroke="#2563EB" fill="#DBEAFE" />
                  <Area type="monotone" dataKey="sessions" name="Sessions" stroke="#10B981" fill="#D1FAE5" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <UnavailableBox
            title="Website Traffic Trends"
            reason="Requires dated Visitors / Sessions rows from a Website Traffic Google Sheet."
            onConnect={() => onNavigate('integrations')}
          />
        )}

        {/* Chart 2: Traffic Source Distribution */}
        {analytics.trafficSourceDistribution.length > 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h4 className="text-sm font-bold text-[#0F172A]">Traffic Source Distribution</h4>
            <p className="mb-3 text-xs text-[#64748B]">Organic, Direct, Referral, Social &amp; Paid</p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={analytics.trafficSourceDistribution} dataKey="visitors" nameKey="name" innerRadius={42} outerRadius={70} paddingAngle={2}>
                    {analytics.trafficSourceDistribution.map((_, i) => (
                      <Cell key={i} fill={TRAFFIC_COLORS[i % TRAFFIC_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <UnavailableBox
            title="Traffic Source Distribution"
            reason="Requires Organic, Direct, Referral, Social, or Paid visitor columns."
          />
        )}

        {/* Chart 3: Website Visitor Acquisition (New vs Returning) */}
        {analytics.visitorAcquisitionSeries.length > 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h4 className="text-sm font-bold text-[#0F172A]">Website Visitor Acquisition</h4>
            <p className="mb-3 text-xs text-[#64748B]">New vs. Returning Visitors ({periodLabel})</p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.visitorAcquisitionSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="value" name="Visitors" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <UnavailableBox
            title="Website Visitor Acquisition"
            reason="Requires New Visitors and/or Returning Visitors columns in your Traffic Sheet."
          />
        )}

        {/* Chart 4: Landing Page Performance */}
        {analytics.landingPageRows.length > 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h4 className="text-sm font-bold text-[#0F172A]">Landing Page Performance</h4>
            <p className="mb-3 text-xs text-[#64748B]">Top landing pages by visitors, sessions &amp; leads</p>
            <div className="max-h-52 overflow-y-auto">
              <table className="min-w-full divide-y divide-[#E2E8F0] text-xs">
                <thead className="bg-[#F8FAFC]">
                  <tr>
                    <th className="px-2 py-1.5 text-left font-semibold">Page</th>
                    <th className="px-2 py-1.5 text-right font-semibold">Visitors</th>
                    <th className="px-2 py-1.5 text-right font-semibold">Sessions</th>
                    <th className="px-2 py-1.5 text-right font-semibold">Leads</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {analytics.landingPageRows.slice(0, 8).map((r) => (
                    <tr key={r.page}>
                      <td className="px-2 py-1.5 font-medium text-[#0F172A] truncate max-w-[140px]">{r.page}</td>
                      <td className="px-2 py-1.5 text-right">{r.visitors.toLocaleString()}</td>
                      <td className="px-2 py-1.5 text-right">{r.sessions.toLocaleString()}</td>
                      <td className="px-2 py-1.5 text-right">{r.leads !== null ? r.leads.toLocaleString() : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <UnavailableBox
            title="Landing Page Performance"
            reason="Map a Landing Page column in your Website Traffic Google Sheet to view page performance."
          />
        )}

        {/* Chart 5: Traffic-to-Lead Conversion Funnel */}
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <h4 className="text-sm font-bold text-[#0F172A]">Traffic-to-Lead Conversion Funnel</h4>
          <p className="mb-3 text-xs text-[#64748B]">Visitors → Engaged → Website Leads → Qualified Leads</p>
          <div className="space-y-2.5">
            {analytics.trafficFunnelRows.map((row, idx) => {
              const colors = ['#2563EB', '#38BDF8', '#2DD4BF', '#10B981'];
              const topW = 100 - idx * 16;
              const botW = 100 - (idx + 1) * 16;
              return (
                <div key={row.stage} className="grid grid-cols-12 items-center gap-2 text-xs">
                  <div className="col-span-5">
                    <div
                      className="h-6 w-full"
                      style={{
                        backgroundColor: row.count !== null ? colors[idx % colors.length] : '#E2E8F0',
                        clipPath: `polygon(${(100 - topW) / 2}% 0%, ${100 - (100 - topW) / 2}% 0%, ${
                          100 - (100 - botW) / 2
                        }% 100%, ${(100 - botW) / 2}% 100%)`,
                      }}
                    />
                  </div>
                  <div className="col-span-4 font-semibold text-[#0F172A] truncate">{row.stage}</div>
                  <div className="col-span-3 text-right font-bold text-[#020617]">
                    {row.count !== null ? row.count.toLocaleString() : <span className="font-normal text-[#94A3B8]">N/A</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart 6 & 7: Traffic Channel Performance + Page Engagement Performance */}
        {analytics.trafficSourceDistribution.length > 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h4 className="text-sm font-bold text-[#0F172A]">Traffic Channel Performance</h4>
            <p className="mb-3 text-xs text-[#64748B]">Visitors by acquisition channel ({periodLabel})</p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.trafficSourceDistribution} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#64748B' }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#0F172A' }} width={68} />
                  <Tooltip />
                  <Bar dataKey="visitors" name="Visitors" fill="#10B981" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : analytics.pageEngagementSeries.length > 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h4 className="text-sm font-bold text-[#0F172A]">Page Engagement Performance</h4>
            <p className="mb-3 text-xs text-[#64748B]">Page Views &amp; Conversions ({analytics.granularity})</p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.pageEngagementSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 10, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="pageViews" name="Page Views" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="conversions" name="Conversions" fill="#10B981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <UnavailableBox
            title="Traffic Channel & Engagement"
            reason="Requires channel breakdown or Page Views / Conversions columns."
          />
        )}
      </div>

      {/* Dedicated Page Engagement Row when both Channel Performance and Page Engagement exist */}
      {analytics.trafficSourceDistribution.length > 0 && analytics.pageEngagementSeries.length > 0 && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <h4 className="text-sm font-bold text-[#0F172A]">Page Engagement Performance</h4>
          <p className="mb-3 text-xs text-[#64748B]">Page Views &amp; Conversions ({analytics.granularity})</p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.pageEngagementSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="bucket" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="pageViews" name="Page Views" fill="#2563EB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="conversions" name="Conversions" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </section>
  );
}

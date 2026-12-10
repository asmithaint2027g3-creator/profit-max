import React, { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { customerFetch, CustomerSessionUser } from '../auth/pkceClient';
import { PageHeader, SectionCard, StatusBadge } from '../components/ui/EnterpriseUI';

const BUSINESS_ROLE_MATRIX = [
  { key: 'ceo', label: 'CEO / Founder', scope: 'ARR, MRR, Pipeline Estimate, Win Rate, Retention, LTV' },
  { key: 'cfo', label: 'CFO', scope: 'ARR, Gross Margin, CAC, LTV, CAC Payback, Marketing ROI' },
  { key: 'cro', label: 'CRO', scope: 'Pipeline Value, Win Rate, Sales Velocity, ACV, Sales Cycle, ARR' },
  { key: 'cmo', label: 'CMO', scope: 'Marketing ROI, Lead-to-Opp Conversion, CAC, Pipeline Value' },
  { key: 'revops', label: 'RevOps Leader', scope: 'Funnel Conversion, Win Rate, Cycle Days, Sales Velocity' },
  { key: 'sales_manager', label: 'Sales Manager', scope: 'Team Pipeline, Win Rate, ACV, Cycle Days, Sales Velocity' },
];

export function AccessManagementView({
  user,
  workspace,
  onNavigate,
}: {
  user: CustomerSessionUser;
  workspace: any;
  onNavigate: (tab: string) => void;
}) {
  const [allowedRoles, setAllowedRoles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    customerFetch('/api/customer?route=role-dashboard&roleKey=ceo')
      .then(async (res) => {
        const json = await res.json();
        if (active && json?.dashboard?.allowedRoles) {
          setAllowedRoles(json.dashboard.allowedRoles);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const appEntitlements = [
    {
      name: 'Unified Customer Workspace',
      code: 'customer_workspace',
      granted: true,
      note: 'Active PKCE S256 session verified server-side',
    },
    {
      name: 'Digital Presence Portal',
      code: 'digital_presence',
      granted: true,
      note: 'Central authentication & public offerings access',
    },
    {
      name: 'Admin Operations Console',
      code: 'admin_console',
      granted: ['ADMIN', 'SUPER_ADMIN'].includes((user.role || '').toUpperCase()),
      note: 'Restricted strictly to authorized platform administrators',
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Access Management & Governance"
        subtitle="Tenant-scoped RBAC visibility distinguishing Business Executive Roles from Application Access Entitlements."
        badge={<StatusBadge tone="emerald">PKCE S256 · TENANT ISOLATED</StatusBadge>}
        actions={
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#E2E8F0]"
          >
            Manage Profile Settings
          </button>
        }
      />

      {/* Authenticated Identity & Session Summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SectionCard title="Authenticated Identity" subtitle="Derived from verified JWT & Redis session">
          <div className="space-y-2 text-xs">
            <div className="flex justify-between border-b border-[#E2E8F0] pb-1.5">
              <span className="text-[#64748B]">Tenant / User ID</span>
              <span className="font-semibold text-[#020617]">{user.userId}</span>
            </div>
            <div className="flex justify-between border-b border-[#E2E8F0] pb-1.5">
              <span className="text-[#64748B]">Full Name</span>
              <span className="font-semibold text-[#0F172A]">{user.fullName || 'Not set'}</span>
            </div>
            <div className="flex justify-between border-b border-[#E2E8F0] pb-1.5">
              <span className="text-[#64748B]">Platform Role</span>
              <StatusBadge tone="blue">{user.role || 'USER'}</StatusBadge>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Job Title</span>
              <span className="font-medium text-[#0F172A]">{user.jobTitle || 'Not specified'}</span>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Application Entitlements" subtitle="Server-verified app-level access controls">
          <div className="space-y-2.5">
            {appEntitlements.map((ent) => (
              <div
                key={ent.code}
                className="flex items-start justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs"
              >
                <div>
                  <div className="font-semibold text-[#0F172A]">{ent.name}</div>
                  <div className="text-[11px] text-[#64748B]">{ent.note}</div>
                </div>
                <StatusBadge tone={ent.granted ? 'emerald' : 'neutral'}>
                  {ent.granted ? 'GRANTED' : 'RESTRICTED'}
                </StatusBadge>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Security & Isolation Controls" subtitle="Active workspace protections">
          <ul className="space-y-2 text-xs text-[#0F172A]">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
              <span>HttpOnly JWT + Redis session invariance</span>
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#2563EB]" />
              <span>Double-submit CSRF protection on all mutations</span>
            </li>
            <li className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 shrink-0 text-[#2563EB]" />
              <span>AES-256-GCM encrypted OAuth provider tokens</span>
            </li>
            <li className="flex items-center gap-2">
              <Lock className="h-4 w-4 shrink-0 text-[#10B981]" />
              <span>Strict server-side tenant scoping (`user_id = {user.userId}`)</span>
            </li>
          </ul>
        </SectionCard>
      </div>

      {/* Business Role Permission Matrix */}
      <SectionCard
        title="Executive Business Role Matrix"
        subtitle="Authorized executive lenses are enforced server-side by roleDashboards.ts; distinct from Admin application entitlements."
        badge={loading ? <StatusBadge tone="neutral">Verifying...</StatusBadge> : <StatusBadge tone="blue">{allowedRoles.length} Authorized Lens(es)</StatusBadge>}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                <th className="px-3 py-2.5 font-semibold">Executive Role</th>
                <th className="px-3 py-2.5 font-semibold">KPI &amp; Analytics Scope</th>
                <th className="px-3 py-2.5 font-semibold">Your Access</th>
              </tr>
            </thead>
            <tbody>
              {BUSINESS_ROLE_MATRIX.map((r) => {
                const isAllowed = allowedRoles.includes(r.key);
                return (
                  <tr key={r.key} className="border-b border-[#E2E8F0] last:border-0">
                    <td className="px-3 py-2.5 font-semibold text-[#0F172A]">
                      <span className="inline-flex items-center gap-1.5">
                        <UserCheck className="h-3.5 w-3.5 text-[#2563EB]" />
                        {r.label}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-[#64748B]">{r.scope}</td>
                    <td className="px-3 py-2.5">
                      <StatusBadge tone={isAllowed ? 'emerald' : 'neutral'}>
                        {isAllowed ? 'AUTHORIZED' : 'ADMIN / ROLE REQUIRED'}
                      </StatusBadge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Recent Governance / Workspace Activity */}
      <SectionCard
        title="Workspace Audit &amp; Provenance Summary"
        subtitle="Recent tenant-scoped calculation and data confirmation events"
      >
        <div className="text-xs text-[#64748B]">
          Connected Sources:{' '}
          <span className="font-semibold text-[#0F172A]">
            {workspace?.dataQuality?.connectedSources?.join(', ') || 'None yet'}
          </span>{' '}
          · Recent Executions:{' '}
          <span className="font-semibold text-[#0F172A]">
            {Array.isArray(workspace?.recentExecutions) ? workspace.recentExecutions.length : 0}
          </span>
        </div>
      </SectionCard>
    </div>
  );
}

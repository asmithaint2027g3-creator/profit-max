import React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

export function PageHeader({
  title,
  subtitle,
  badge,
  actions,
}: {
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white px-5 py-4 shadow-xs">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">{title}</h2>
          {badge}
        </div>
        {subtitle && <p className="text-xs text-[#64748B]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </section>
  );
}

export function SectionCard({
  title,
  subtitle,
  badge,
  actions,
  children,
  className = '',
}: {
  title?: string;
  subtitle?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs ${className}`}>
      {(title || actions || badge) && (
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {title && <h3 className="text-sm font-bold text-[#0F172A]">{title}</h3>}
              {badge}
            </div>
            {subtitle && <p className="mt-0.5 text-xs text-[#64748B]">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export type BadgeTone = 'neutral' | 'blue' | 'emerald' | 'amber' | 'rose';

export function StatusBadge({
  children,
  tone = 'neutral',
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
}) {
  const styles: Record<BadgeTone, string> = {
    neutral: 'bg-[#F1F5F9] text-[#0F172A] border border-[#E2E8F0]',
    blue: 'bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]',
    emerald: 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]',
    amber: 'bg-amber-50 text-amber-800 border border-amber-200',
    rose: 'bg-rose-50 text-rose-700 border border-rose-200',
  };
  return (
    <span className={`inline-flex items-center rounded px-2 py-0.5 text-[10px] font-semibold ${styles[tone]}`}>
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  subtext,
  delta,
  badge,
  onClick,
}: {
  label: string;
  value: string;
  subtext?: string;
  delta?: { text: string; positive: boolean } | null;
  badge?: React.ReactNode;
  onClick?: () => void;
}) {
  const Comp: any = onClick ? 'button' : 'div';
  return (
    <Comp
      {...(onClick ? { type: 'button', onClick } : {})}
      className={`rounded-xl border border-[#E2E8F0] bg-white p-4 text-left shadow-xs transition ${
        onClick ? 'hover:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#64748B]">{label}</span>
        {badge}
      </div>
      <div className="mt-1.5 text-xl font-bold text-[#0F172A]">{value}</div>
      {(subtext || delta) && (
        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
          <span>{subtext}</span>
          {delta && (
            <span className={delta.positive ? 'font-semibold text-[#10B981]' : 'font-semibold text-[#DC2626]'}>
              {delta.text}
            </span>
          )}
        </div>
      )}
    </Comp>
  );
}

export function PersistenceNotice({
  persistedToSupabase,
  persistenceError,
  successText,
  fallbackPrefix = 'Saved in active session memory only (database persistence failed):',
}: {
  persistedToSupabase?: boolean;
  persistenceError?: string;
  successText: string;
  fallbackPrefix?: string;
}) {
  if (persistedToSupabase === undefined) return null;
  if (persistedToSupabase) {
    return (
      <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-[#ECFDF5] px-3 py-2 text-xs text-[#047857]">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
        <span>{successText}</span>
      </div>
    );
  }
  return (
    <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
      <span>
        {fallbackPrefix} {persistenceError || 'Database persistence unavailable.'}
      </span>
    </div>
  );
}

export function ChartCard({
  title,
  subtitle,
  badge,
  sourceContext,
  children,
}: {
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  sourceContext?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold text-[#0F172A]">{title}</h4>
        {badge}
      </div>
      {subtitle && <p className="mt-0.5 mb-3 text-xs text-[#64748B]">{subtitle}</p>}
      {children}
      {sourceContext && (
        <div className="mt-2 border-t border-[#F1F5F9] pt-2 text-[11px] text-[#64748B]">{sourceContext}</div>
      )}
    </div>
  );
}

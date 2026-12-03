import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  ArrowUpRight,
  Database,
  Download,
  RefreshCw,
} from 'lucide-react';

export const CHART_COLORS = [
  '#2563EB',
  '#10B981',
  '#0EA5E9',
  '#6366F1',
  '#F59E0B',
  '#EF4444',
  '#64748B',
];

export function getCsrfTokenFromCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith('pm_csrf_token='));
  if (!match) return null;
  const val = match.slice('pm_csrf_token='.length).trim();
  return val ? decodeURIComponent(val) : null;
}

export async function adminMutateFetch(url: string, options: RequestInit): Promise<Response> {
  const csrfToken = getCsrfTokenFromCookie();
  if (!csrfToken) {
    throw new Error('CSRF security cookie missing. Please sign out and sign in again.');
  }
  const headers = new Headers(options.headers || {});
  headers.set('X-CSRF-Token', csrfToken);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(url, {
    ...options,
    credentials: 'include',
    headers,
  });
}

export function exportRowsToCsv(filename: string, rows: Array<Record<string, unknown>>): void {
  if (!rows || rows.length === 0) return;
  const keys = Array.from(
    rows.reduce((set, row) => {
      Object.keys(row || {}).forEach((k) => set.add(k));
      return set;
    }, new Set<string>())
  );
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [keys.join(','), ...rows.map((r) => keys.map((k) => esc(r[k])).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function DataSourceBanner({
  configured,
  dataSource,
  error,
}: {
  configured?: boolean;
  dataSource?: string;
  error?: string | null;
}) {
  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800 flex items-center gap-2">
        <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }
  if (configured === false) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900 flex items-center gap-2">
        <Database className="w-4 h-4 text-amber-600 shrink-0" />
        <span>Data source not connected. Configure backend environment variables to enable live metrics.</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 text-xs text-slate-600">
      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
      <span>Connected Source: {dataSource || 'Supabase PostgreSQL'}</span>
    </div>
  );
}

export function AnalyticsToolbar({
  range,
  onRangeChange,
  customFrom,
  customTo,
  onCustomFromChange,
  onCustomToChange,
  comparePrevious,
  onCompareChange,
  onRefresh,
  onExport,
  exportLabel = 'Export CSV',
  refreshedAt,
  loading,
}: {
  range: string;
  onRangeChange: (r: string) => void;
  customFrom: string;
  customTo: string;
  onCustomFromChange: (v: string) => void;
  onCustomToChange: (v: string) => void;
  comparePrevious: boolean;
  onCompareChange: (v: boolean) => void;
  onRefresh: () => void;
  onExport?: () => void;
  exportLabel?: string;
  refreshedAt?: string;
  loading?: boolean;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { id: 'today', label: 'Today' },
          { id: '7d', label: '7D' },
          { id: '30d', label: '30D' },
          { id: '90d', label: '90D' },
          { id: 'custom', label: 'Custom' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onRangeChange(item.id)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              range === item.id
                ? 'bg-[#2563EB] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}

        {range === 'custom' && (
          <div className="flex items-center gap-1.5 ml-1">
            <input
              type="date"
              value={customFrom}
              onChange={(e) => onCustomFromChange(e.target.value)}
              className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => onCustomToChange(e.target.value)}
              className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
            />
          </div>
        )}

        <label className="ml-2 inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={comparePrevious}
            onChange={(e) => onCompareChange(e.target.checked)}
            className="rounded border-slate-300 text-[#2563EB]"
          />
          Compare prev period
        </label>
      </div>

      <div className="flex items-center gap-2">
        {refreshedAt && (
          <span className="text-[11px] text-slate-500 hidden sm:inline">
            Updated {new Date(refreshedAt).toLocaleTimeString()}
          </span>
        )}
        {onExport && (
          <button
            type="button"
            onClick={onExport}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" />
            {exportLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>
    </div>
  );
}

export function KpiCard({
  label,
  value,
  previousValue,
  showCompare,
  tone = 'neutral',
  onClick,
  loading,
}: {
  label: string;
  value: number | string | null | undefined;
  previousValue?: number | null;
  showCompare?: boolean;
  tone?: 'neutral' | 'blue' | 'emerald' | 'amber' | 'red';
  onClick?: () => void;
  loading?: boolean;
}) {
  const num = typeof value === 'number' ? value : null;
  let deltaText: string | null = null;
  let deltaPositive = true;
  if (showCompare && num !== null && typeof previousValue === 'number') {
    if (previousValue === 0) {
      deltaText = num > 0 ? `+${num}` : '0%';
      deltaPositive = num >= 0;
    } else {
      const pct = Math.round(((num - previousValue) / previousValue) * 100);
      deltaText = `${pct >= 0 ? '+' : ''}${pct}%`;
      deltaPositive = pct >= 0;
    }
  }

  const dotClass =
    tone === 'emerald'
      ? 'bg-emerald-500'
      : tone === 'blue'
      ? 'bg-[#2563EB]'
      : tone === 'amber'
      ? 'bg-amber-500'
      : tone === 'red'
      ? 'bg-red-500'
      : 'bg-slate-300';

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) onClick();
      }}
      className={`bg-white border border-slate-200 rounded-xl p-3.5 transition-all ${
        onClick ? 'cursor-pointer hover:border-[#2563EB] hover:shadow-sm group' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`} />
          <span className="text-[11px] font-medium text-slate-500 truncate">{label}</span>
        </div>
        {onClick && (
          <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#2563EB] shrink-0" />
        )}
      </div>

      {loading ? (
        <div className="h-6 w-16 bg-slate-100 animate-pulse rounded mt-1.5" />
      ) : (
        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          <span className="text-xl font-bold text-[#020617] tabular-nums">
            {value === null || value === undefined ? '—' : typeof value === 'number' ? value.toLocaleString() : value}
          </span>
          {deltaText && (
            <span
              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                deltaPositive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
              }`}
            >
              {deltaText} vs prev
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function ChartCard({
  title,
  subtitle,
  empty,
  emptyMessage = 'No records in the selected period.',
  loading,
  children,
}: {
  title: string;
  subtitle?: string;
  empty?: boolean;
  emptyMessage?: string;
  loading?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <div>
          <h3 className="text-xs font-bold text-[#020617] uppercase tracking-wider">{title}</h3>
          {subtitle && <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {loading ? (
        <div className="h-52 bg-slate-50 animate-pulse rounded-lg" />
      ) : empty ? (
        <div className="h-52 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
          {emptyMessage}
        </div>
      ) : (
        children
      )}
    </div>
  );
}

export function TrendLineChart({
  data,
  dataKey = 'count',
  secondaryKey,
  xKey = 'date',
  color = '#2563EB',
  secondaryColor = '#10B981',
}: {
  data: any[];
  dataKey?: string;
  secondaryKey?: string;
  xKey?: string;
  color?: string;
  secondaryColor?: string;
}) {
  return (
    <div className="h-52">
      <ResponsiveContainer width="100%" height="100%">
        {secondaryKey ? (
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey={xKey} tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
            <Tooltip />
            <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} dot={{ r: 2 }} />
            <Line type="monotone" dataKey={secondaryKey} stroke={secondaryColor} strokeWidth={2} dot={{ r: 2 }} />
          </LineChart>
        ) : (
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey={xKey} tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
            <Tooltip />
            <Area type="monotone" dataKey={dataKey} stroke={color} fill={color} fillOpacity={0.14} strokeWidth={2} />
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

export function ComparisonBarChart({
  data,
  xKey = 'name',
  yKey = 'value',
  color = '#2563EB',
}: {
  data: any[];
  xKey?: string;
  yKey?: string;
  color?: string;
}) {
  return (
    <div className="h-52">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey={xKey} tick={{ fontSize: 10 }} />
          <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
          <Tooltip />
          <Bar dataKey={yKey} fill={color} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DistributionDonutChart({ data }: { data: Array<{ name: string; value: number }> }) {
  const nonZero = data.filter((d) => d.value > 0);
  if (nonZero.length === 0) {
    return (
      <div className="h-52 flex items-center justify-center text-xs text-slate-400">
        No distribution data yet.
      </div>
    );
  }
  return (
    <div className="h-52 flex items-center gap-3">
      <div className="w-1/2 h-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={nonZero} dataKey="value" nameKey="name" innerRadius={38} outerRadius={64} paddingAngle={2}>
              {nonZero.map((_, i) => (
                <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="w-1/2 space-y-1.5 text-xs overflow-y-auto max-h-48 pr-1">
        {nonZero.map((item, i) => (
          <div key={item.name} className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
              />
              <span className="text-slate-700 truncate">{item.name}</span>
            </div>
            <span className="font-semibold text-[#020617] tabular-nums">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ConversionFunnelChart({
  stages,
}: {
  stages: Array<{ stage: string; count: number }>;
}) {
  const max = Math.max(1, ...stages.map((s) => s.count));
  return (
    <div className="space-y-2.5 py-1">
      {stages.map((s, idx) => {
        const pct = Math.round((s.count / max) * 100);
        const prev = idx > 0 ? stages[idx - 1].count : null;
        const stepRate = prev && prev > 0 ? `${Math.round((s.count / prev) * 100)}% conv` : null;
        return (
          <div key={s.stage} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">{s.stage}</span>
              <div className="flex items-center gap-2">
                {stepRate && <span className="text-[11px] text-slate-400">{stepRate}</span>}
                <span className="font-bold text-[#020617] tabular-nums">{s.count.toLocaleString()}</span>
              </div>
            </div>
            <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(s.count > 0 ? 4 : 0, pct)}%`,
                  backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

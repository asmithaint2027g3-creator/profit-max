import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, ArrowUpDown, BarChart3, ChevronLeft, ChevronRight, Globe2, Info, Layers, Search, Table2, X } from 'lucide-react';
import { formatCurrencyValue } from '../lib/currency';
import {
  BoxPlotChartView,
  BulletChartView,
  DrillSelection,
  ExpandableChartHeaderButton,
  ForecastFanChart,
  FullScreenChartModal,
  InteractiveHeatmap,
  InteractiveSankey,
  InteractiveScatterQuadrant,
  InteractiveTreemap,
  InteractiveWaterfall,
} from './AdvancedVisualizations';

const PALETTE = ['#4F46E5', '#6366F1', '#10B981', '#7C3AED', '#F59E0B', '#64748B'];

export interface DomainMetricCardProps {
  label: string;
  value: string;
  badge: 'PERIOD' | 'SNAPSHOT' | 'COHORT' | 'ESTIMATED' | 'INSIGHT';
  sub?: string;
  missingHint?: string;
  onDetails?: () => void;
}

export function DomainMetricCard({
  label,
  value,
  badge,
  sub,
  missingHint,
  onDetails,
}: DomainMetricCardProps) {
  const unavailable = value === 'Data not available' || value === 'Unavailable';
  const badgeClass =
    badge === 'SNAPSHOT'
      ? 'bg-[#F3E8FF] text-[#7C3AED]'
      : badge === 'COHORT'
        ? 'bg-[#ECFDF5] text-[#059669]'
        : badge === 'ESTIMATED'
          ? 'bg-[#FEF3C7] text-[#B45309]'
          : badge === 'INSIGHT'
            ? 'bg-[#E0F2FE] text-[#0369A1]'
            : 'bg-[#EEF2FF] text-[#4F46E5]';

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs transition hover:border-[#4F46E5] hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-2">
          <span className="text-[11.5px] font-medium text-[#64748B]">{label}</span>
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold ${badgeClass}`}>{badge}</span>
        </div>
        <div
          className={`mt-1.5 text-lg font-bold tracking-tight ${
            unavailable ? 'text-[#94A3B8]' : 'text-[#0F172A]'
          }`}
        >
          {value}
        </div>
        {sub && <div className="mt-0.5 text-[11px] text-[#64748B]">{sub}</div>}
        {unavailable && missingHint && (
          <div className="mt-1.5 flex items-start gap-1 rounded-lg bg-[#F8FAFC] px-2 py-1 text-[10px] text-[#64748B]">
            <AlertCircle className="mt-0.5 h-3 w-3 shrink-0 text-[#4F46E5]" />
            <span>{missingHint}</span>
          </div>
        )}
      </div>
      {onDetails && (
        <button
          type="button"
          onClick={onDetails}
          className="mt-2.5 text-left text-[11px] font-semibold text-[#4F46E5] hover:underline"
        >
          View Calculation Details →
        </button>
      )}
    </div>
  );
}

export interface ChartSeriesSpec {
  key: string;
  label: string;
  color?: string;
  isCurrency?: boolean;
  isPercent?: boolean;
}

export type DomainChartType =
  | 'bar'
  | 'line'
  | 'pie'
  | 'funnel'
  | 'heatmap'
  | 'waterfall'
  | 'sankey'
  | 'treemap'
  | 'scatter'
  | 'forecast_fan'
  | 'bullet'
  | 'boxplot';

export function DomainChartCard({
  title,
  subtitle,
  badge,
  type,
  data,
  xKey = 'name',
  series = [],
  currency,
  emptyHint,
  xLabel,
  yLabel,
  onDrillSelect,
}: {
  title: string;
  subtitle?: string;
  badge: string;
  type: DomainChartType;
  data: Array<Record<string, any>>;
  xKey?: string;
  series?: ChartSeriesSpec[];
  currency: string;
  emptyHint: string;
  xLabel?: string;
  yLabel?: string;
  onDrillSelect?: (sel: DrillSelection) => void;
}) {
  const [fullscreen, setFullscreen] = useState(false);
  const hasData = Array.isArray(data) && data.length > 0;
  const primaryIsCurrency = Boolean(series[0]?.isCurrency);

  const renderBody = () => {
    if (!hasData) {
      return (
        <div className="flex items-start gap-2.5 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" />
          <span>{emptyHint}</span>
        </div>
      );
    }
    if (type === 'heatmap') {
      return <InteractiveHeatmap cells={data as any} isCurrency={primaryIsCurrency} currency={currency} onSelect={onDrillSelect} />;
    }
    if (type === 'waterfall') {
      return <InteractiveWaterfall steps={data as any} isCurrency={primaryIsCurrency} currency={currency} onSelect={onDrillSelect} />;
    }
    if (type === 'sankey') {
      return <InteractiveSankey links={data as any} isCurrency={primaryIsCurrency} currency={currency} onSelect={onDrillSelect} />;
    }
    if (type === 'treemap') {
      return <InteractiveTreemap nodes={data as any} isCurrency={primaryIsCurrency} currency={currency} onSelect={onDrillSelect} />;
    }
    if (type === 'scatter') {
      return (
        <InteractiveScatterQuadrant
          points={data as any}
          xLabel={xLabel || 'X'}
          yLabel={yLabel || 'Y'}
          xCurrency={Boolean(series[0]?.isCurrency)}
          yCurrency={Boolean(series[1]?.isCurrency)}
          currency={currency}
          onSelect={onDrillSelect}
        />
      );
    }
    if (type === 'forecast_fan') {
      return <ForecastFanChart series={data as any} currency={currency} />;
    }
    if (type === 'bullet') {
      return <BulletChartView items={data as any} isCurrency={primaryIsCurrency} currency={currency} />;
    }
    if (type === 'boxplot') {
      return <BoxPlotChartView items={data as any} isCurrency={primaryIsCurrency} currency={currency} />;
    }
    if (type === 'funnel') {
      return (
        <div className="space-y-2 py-1">
          {data.map((row, idx) => {
            const count = typeof row.value === 'number' ? row.value : null;
            const prevCount = idx > 0 && typeof data[idx - 1].value === 'number' ? data[idx - 1].value : null;
            const conv =
              count !== null && prevCount !== null && prevCount > 0
                ? `${((count / prevCount) * 100).toFixed(1)}% conv`
                : null;
            const topW = Math.max(36, 100 - idx * 14);
            const botW = Math.max(24, 100 - (idx + 1) * 14);
            const topLeft = (100 - topW) / 2;
            const botLeft = (100 - botW) / 2;
            return (
              <button
                key={String(row[xKey] ?? idx)}
                type="button"
                onClick={() => onDrillSelect?.({ label: String(row[xKey] ?? ''), matchIds: row.matchIds })}
                className="grid w-full grid-cols-12 items-center gap-3 rounded-lg px-1 py-0.5 text-left text-xs transition hover:bg-[#F8FAFC]"
              >
                <div className="col-span-5">
                  <div
                    className="h-7 w-full"
                    style={{
                      backgroundColor: count !== null ? PALETTE[idx % PALETTE.length] : '#E2E8F0',
                      clipPath: `polygon(${topLeft}% 0%, ${100 - topLeft}% 0%, ${100 - botLeft}% 100%, ${botLeft}% 100%)`,
                    }}
                  />
                </div>
                <div className="col-span-4 truncate font-semibold text-[#0F172A]">{String(row[xKey] ?? '')}</div>
                <div className="col-span-3 text-right text-[#64748B]">
                  {count !== null ? (
                    <>
                      <strong className="text-[#0F172A]">{count.toLocaleString()}</strong>
                      {conv && <span className="block text-[10px]">{conv}</span>}
                    </>
                  ) : (
                    <span className="text-[10px] text-[#94A3B8]">—</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      );
    }
    if (type === 'pie') {
      return (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey={series[0]?.key || 'value'}
                nameKey={xKey}
                innerRadius={48}
                outerRadius={78}
                paddingAngle={2}
              >
                {data.map((_, i) => (
                  <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(v: any) =>
                  series[0]?.isCurrency ? formatCurrencyValue(Number(v), currency) : Number(v).toLocaleString()
                }
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      );
    }
    if (type === 'line') {
      return (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey={xKey} tick={{ fontSize: 10, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
              <Tooltip
                formatter={(v: any, name: any) => {
                  const spec = series.find((s) => s.label === name || s.key === name);
                  if (spec?.isCurrency) return formatCurrencyValue(Number(v), currency);
                  if (spec?.isPercent) return `${Number(v)}%`;
                  return Number(v).toLocaleString();
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              {series.map((s, idx) => (
                <Line
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color || PALETTE[idx % PALETTE.length]}
                  strokeWidth={2.2}
                  dot={{ r: 3 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      );
    }
    return (
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey={xKey} tick={{ fontSize: 10, fill: '#64748B' }} />
            <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
            <Tooltip
              formatter={(v: any, name: any) => {
                const spec = series.find((s) => s.label === name || s.key === name);
                if (spec?.isCurrency) return formatCurrencyValue(Number(v), currency);
                if (spec?.isPercent) return `${Number(v)}%`;
                return Number(v).toLocaleString();
              }}
            />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            {series.map((s, idx) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                fill={s.color || PALETTE[idx % PALETTE.length]}
                radius={[4, 4, 0, 0]}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  };

  return (
    <>
      <div className="pm-card flex flex-col">
        <div className="pm-card-header flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="flex items-center gap-2 truncate text-sm font-bold text-white">
              <BarChart3 className="h-4 w-4 shrink-0 text-[#A5B4FC]" />
              <span className="truncate">{title}</span>
            </h3>
            {subtitle && <p className="mt-0.5 truncate text-[11px] text-slate-300">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="pm-card-badge shrink-0">{hasData ? badge : 'Data Not Available'}</span>
            {hasData && <ExpandableChartHeaderButton onClick={() => setFullscreen(true)} />}
          </div>
        </div>

        <div className="flex-1 p-4">{renderBody()}</div>
      </div>

      {fullscreen && (
        <FullScreenChartModal title={title} subtitle={subtitle} onClose={() => setFullscreen(false)}>
          {renderBody()}
        </FullScreenChartModal>
      )}
    </>
  );
}

export interface TableColumnSpec {
  key: string;
  label: string;
  align?: 'left' | 'right';
}

export function AnalyticalDataTable({
  title,
  subtitle,
  columns,
  rows,
  emptyHint,
}: {
  title: string;
  subtitle?: string;
  columns: TableColumnSpec[];
  rows: Array<Record<string, any>>;
  emptyHint: string;
}) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    setPage(1);
  }, [rows, search]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      columns.some((col) => String(row[col.key] ?? '').toLowerCase().includes(q))
    );
  }, [rows, columns, search]);

  const sortedRows = useMemo(() => {
    if (!sortKey) return filteredRows;
    const parseSortable = (val: unknown): number | string => {
      if (typeof val === 'number') return val;
      const s = String(val ?? '').trim();
      const numStr = s.replace(/[₹$€£,%+\s]/g, '').replace(/,/g, '');
      const n = Number(numStr);
      if (s && numStr && Number.isFinite(n)) return n;
      return s.toLowerCase();
    };
    return [...filteredRows].sort((a, b) => {
      const av = parseSortable(a[sortKey]);
      const bv = parseSortable(b[sortKey]);
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [filteredRows, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = sortedRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  return (
    <div className="pm-card">
      <div className="pm-card-header flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <Table2 className="h-4 w-4 text-[#A5B4FC]" />
            <span>{title}</span>
          </h3>
          {subtitle && <p className="mt-0.5 text-[11px] text-slate-300">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {rows.length > 0 && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search table..."
                className="w-40 rounded-lg border border-white/20 bg-white/10 py-1 pl-7 pr-2 text-[11px] text-white placeholder:text-slate-300 focus:outline-none focus:ring-1 focus:ring-[#A5B4FC]"
              />
            </div>
          )}
          <span className="pm-card-badge shrink-0">{filteredRows.length} rows</span>
        </div>
      </div>
      <div className="p-4">
        {rows.length === 0 ? (
          <div className="flex items-start gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" />
            <span>{emptyHint}</span>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="flex items-center justify-between rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
            <span>No rows match "{search}".</span>
            <button type="button" onClick={() => setSearch('')} className="font-semibold text-[#4F46E5] hover:underline">
              Clear search
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
              <table className="min-w-full divide-y divide-[#E2E8F0] text-xs">
                <thead className="bg-[#F8FAFC]">
                  <tr>
                    {columns.map((col) => (
                      <th
                        key={col.key}
                        className={`px-3 py-2 font-bold text-[#0F172A] ${
                          col.align === 'right' ? 'text-right' : 'text-left'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleSort(col.key)}
                          className={`inline-flex items-center gap-1 hover:text-[#4F46E5] ${
                            col.align === 'right' ? 'flex-row-reverse' : ''
                          }`}
                        >
                          <span>{col.label}</span>
                          <ArrowUpDown className={`h-3 w-3 ${sortKey === col.key ? 'text-[#4F46E5]' : 'text-slate-400'}`} />
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3FA] bg-white">
                  {pagedRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-[#F8FAFC]">
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          className={`px-3 py-2 text-[#0F172A] ${
                            col.align === 'right' ? 'text-right' : 'text-left'
                          }`}
                        >
                          {row[col.key] ?? '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="mt-3 flex items-center justify-between text-[11px] text-[#64748B]">
                <span>
                  Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, sortedRows.length)} of {sortedRows.length}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-0.5 rounded-lg border border-[#E2E8F0] px-2 py-1 font-semibold text-[#0F172A] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> Prev
                  </button>
                  <span className="px-1.5 font-semibold text-[#0F172A]">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-0.5 rounded-lg border border-[#E2E8F0] px-2 py-1 font-semibold text-[#0F172A] disabled:opacity-40"
                  >
                    Next <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function GeoLeadDrilldownPanel({
  geoBreakdown,
  currency,
  onSelectRecords,
}: {
  geoBreakdown: Array<{
    region: string;
    country: string;
    state: string;
    city: string;
    leads: number;
    qualified: number;
    disqualified: number;
    wonDeals: number;
    wonRevenue: number;
    matchIds: string[];
  }>;
  currency: any;
  onSelectRecords: (sel: DrillSelection) => void;
}) {
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [selectedState, setSelectedState] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const map = new Map<
      string,
      { label: string; leads: number; qualified: number; wonDeals: number; wonRevenue: number; matchIds: string[] }
    >();
    for (const row of geoBreakdown) {
      if (selectedCountry && row.country !== selectedCountry) continue;
      if (selectedState && row.state !== selectedState) continue;
      const key = !selectedCountry ? row.country : !selectedState ? row.state : row.city;
      const cur = map.get(key) || { label: key, leads: 0, qualified: 0, wonDeals: 0, wonRevenue: 0, matchIds: [] };
      cur.leads += row.leads;
      cur.qualified += row.qualified;
      cur.wonDeals += row.wonDeals;
      cur.wonRevenue += row.wonRevenue;
      cur.matchIds.push(...row.matchIds);
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.leads - a.leads || b.wonRevenue - a.wonRevenue);
  }, [geoBreakdown, selectedCountry, selectedState]);

  const levelLabel = !selectedCountry ? 'Country' : !selectedState ? 'State / Province' : 'City';

  return (
    <div className="pm-card">
      <div className="pm-card-header flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <Globe2 className="h-4 w-4 text-[#A5B4FC]" />
            <span>Geographical Lead Intelligence — Country → State → City</span>
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-300">
            CRM Leads & Deals only — excludes website sessions & ad reach. Click a {levelLabel.toLowerCase()} to drill down.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => {
              setSelectedCountry(null);
              setSelectedState(null);
            }}
            className={`rounded-full px-2.5 py-0.5 font-semibold ${
              !selectedCountry ? 'bg-[#4F46E5] text-white' : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
          >
            All Countries
          </button>
          {selectedCountry && (
            <>
              <span className="text-slate-400">›</span>
              <button
                type="button"
                onClick={() => setSelectedState(null)}
                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                  !selectedState ? 'bg-[#4F46E5] text-white' : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {selectedCountry}
              </button>
            </>
          )}
          {selectedState && (
            <>
              <span className="text-slate-400">›</span>
              <span className="rounded-full bg-[#4F46E5] px-2.5 py-0.5 font-semibold text-white">{selectedState}</span>
            </>
          )}
        </div>
      </div>
      <div className="p-4">
        {grouped.length === 0 ? (
          <div className="flex items-start gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" />
            <span>No CRM records with Country / State / City metadata in the selected window.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {grouped.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  if (!selectedCountry) {
                    setSelectedCountry(item.label);
                  } else if (!selectedState) {
                    setSelectedState(item.label);
                  } else {
                    onSelectRecords({
                      label: `${selectedCountry} › ${selectedState} › ${item.label}`,
                      matchIds: item.matchIds,
                    });
                  }
                }}
                className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-left transition hover:border-[#4F46E5] hover:bg-white hover:shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F172A]">{item.label}</span>
                  <span className="rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[10px] font-bold text-[#4F46E5]">
                    {item.leads} leads
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 border-t border-[#E2E8F0] pt-2 text-[11px]">
                  <div>
                    <div className="text-[#64748B]">Qualified</div>
                    <div className="font-semibold text-[#0F172A]">{item.qualified}</div>
                  </div>
                  <div>
                    <div className="text-[#64748B]">Won Deals</div>
                    <div className="font-semibold text-[#0F172A]">{item.wonDeals}</div>
                  </div>
                  <div>
                    <div className="text-[#64748B]">Revenue</div>
                    <div className="font-semibold text-[#059669]">{formatCurrencyValue(item.wonRevenue, currency)}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function DomainDrillDownDrawer({
  entities,
  onClose,
}: {
  entities: any[];
  onClose: () => void;
}) {
  return (
    <div className="pm-card">
      <div className="pm-card-header flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-white">
          <Layers className="h-4 w-4 text-[#A5B4FC]" />
          <span>Underlying Source Records ({entities.length})</span>
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
        >
          <X className="h-3 w-3" /> Close
        </button>
      </div>
      <div className="p-4">
        {entities.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
            No source records match the active reporting period and filters.
          </div>
        ) : (
          <div className="max-h-72 overflow-auto rounded-lg border border-[#E2E8F0]">
            <table className="min-w-full divide-y divide-[#E2E8F0] text-xs">
              <thead className="sticky top-0 bg-[#F8FAFC]">
                <tr>
                  <th className="px-3 py-2 text-left font-bold text-[#0F172A]">Source</th>
                  <th className="px-3 py-2 text-left font-bold text-[#0F172A]">Entity Type</th>
                  <th className="px-3 py-2 text-left font-bold text-[#0F172A]">Record ID</th>
                  <th className="px-3 py-2 text-left font-bold text-[#0F172A]">Period / Date</th>
                  <th className="px-3 py-2 text-left font-bold text-[#0F172A]">Name / Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3FA] bg-white">
                {entities.slice(0, 100).map((e, i) => {
                  const p = e.payload || {};
                  return (
                    <tr key={e.id || i} className="hover:bg-[#F8FAFC]">
                      <td className="px-3 py-1.5 font-medium text-[#4F46E5]">{e.provider || 'workspace'}</td>
                      <td className="px-3 py-1.5 text-[#0F172A]">{e.entityType || '—'}</td>
                      <td className="px-3 py-1.5 text-[#64748B]">{e.providerRecordId || e.id || '—'}</td>
                      <td className="px-3 py-1.5 text-[#64748B]">
                        {p.event_date || p.lead_created_date || p.closing_date || e.reportingPeriod || '—'}
                      </td>
                      <td className="px-3 py-1.5 text-[#0F172A]">
                        {p.lead_name || p.campaign_name || p.landing_page || p.opportunity_stage || p.account_name || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function DomainCalculationModal({
  title,
  value,
  formula,
  sourceFields,
  notes,
  recordCount,
  onClose,
}: {
  title: string;
  value: string;
  formula: string;
  sourceFields: string;
  notes?: string;
  recordCount: number;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061A35]/55 p-4">
      <div className="pm-card w-full max-w-lg">
        <div className="pm-card-header flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white">Calculation Details — {title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/15 p-1 text-white hover:bg-white/25"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-3 p-5 text-xs text-[#0F172A]">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Evaluated Value</div>
            <div className="mt-1 text-xl font-bold text-[#0F172A]">{value}</div>
          </div>
          <div>
            <div className="font-bold text-[#0F172A]">Formula</div>
            <p className="mt-0.5 rounded-lg bg-[#F8FAFC] px-3 py-2 text-[#334155]">{formula}</p>
          </div>
          <div>
            <div className="font-bold text-[#0F172A]">Required Source Fields</div>
            <p className="mt-0.5 text-[#64748B]">{sourceFields}</p>
          </div>
          <div className="flex items-center justify-between border-t border-[#EEF3FA] pt-3 text-[#64748B]">
            <span>Matching Entities Evaluated:</span>
            <strong className="text-[#0F172A]">{recordCount}</strong>
          </div>
          {notes && <p className="text-[11px] italic text-[#64748B]">{notes}</p>}
        </div>
      </div>
    </div>
  );
}

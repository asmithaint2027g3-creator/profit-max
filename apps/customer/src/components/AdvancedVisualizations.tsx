import React, { useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { BarChart3, Info, Maximize2, X } from 'lucide-react';
import { formatCurrencyValue } from '../lib/currency';

export interface DrillSelection {
  label: string;
  matchIds?: string[];
  predicate?: (entity: any) => boolean;
}

export interface HeatmapCellDatum {
  row: string;
  col: string;
  value: number;
  displayValue?: string;
  matchIds?: string[];
}

export interface WaterfallStepDatum {
  name: string;
  value: number;
  kind: 'start' | 'delta' | 'total';
  matchIds?: string[];
}

export interface SankeyLinkDatum {
  source: string;
  target: string;
  value: number;
  matchIds?: string[];
}

export interface TreemapNodeDatum {
  name: string;
  value: number;
  sublabel?: string;
  matchIds?: string[];
}

export interface ScatterPointDatum {
  name: string;
  x: number;
  y: number;
  z?: number;
  category?: string;
  entityId?: string;
}

export interface ForecastFanDatum {
  period: string;
  actual: number | null;
  forecast: number | null;
  low: number | null;
  high: number | null;
  assumption?: string;
}

export interface BulletDatum {
  label: string;
  actual: number;
  target: number;
  max: number;
}

export interface BoxPlotDatum {
  label: string;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  count: number;
}

export function InteractiveHeatmap({
  cells,
  isCurrency,
  currency,
  onSelect,
}: {
  cells: HeatmapCellDatum[];
  isCurrency?: boolean;
  currency: string;
  onSelect?: (sel: DrillSelection) => void;
}) {
  const rows = Array.from(new Set(cells.map((c) => c.row)));
  const cols = Array.from(new Set(cells.map((c) => c.col)));
  const maxVal = Math.max(1, ...cells.map((c) => Math.abs(c.value)));
  const cellMap = new Map(cells.map((c) => [`${c.row}::${c.col}`, c]));

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border-separate border-spacing-1 text-[11px]">
        <thead>
          <tr>
            <th className="px-2 py-1 text-left font-bold text-[#0F172A]" />
            {cols.map((col) => (
              <th key={col} className="px-2 py-1 text-center font-semibold text-[#64748B]">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <td className="whitespace-nowrap px-2 py-1.5 font-semibold text-[#0F172A]">{row}</td>
              {cols.map((col) => {
                const cell = cellMap.get(`${row}::${col}`);
                const val = cell?.value ?? 0;
                const intensity = Math.min(1, Math.max(0.08, Math.abs(val) / maxVal));
                const bg =
                  val > 0
                    ? `rgba(37, 99, 235, ${0.12 + intensity * 0.72})`
                    : 'rgba(241, 245, 249, 0.9)';
                const txtColor = val > 0 && intensity > 0.5 ? '#FFFFFF' : '#0F172A';
                return (
                  <td key={col} className="p-0">
                    <button
                      type="button"
                      onClick={() =>
                        cell &&
                        onSelect?.({
                          label: `${row} · ${col}`,
                          matchIds: cell.matchIds,
                        })
                      }
                      title={`${row} / ${col}: ${cell?.displayValue ?? (isCurrency ? formatCurrencyValue(val, currency) : val.toLocaleString())}`}
                      className="flex h-9 w-full min-w-[54px] items-center justify-center rounded-md px-1.5 font-semibold transition hover:ring-2 hover:ring-[#2563EB]"
                      style={{ backgroundColor: bg, color: txtColor }}
                    >
                      {cell
                        ? cell.displayValue ??
                          (isCurrency ? formatCurrencyValue(val, currency) : val.toLocaleString())
                        : '—'}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function InteractiveWaterfall({
  steps,
  isCurrency,
  currency,
  onSelect,
}: {
  steps: WaterfallStepDatum[];
  isCurrency?: boolean;
  currency: string;
  onSelect?: (sel: DrillSelection) => void;
}) {
  let running = 0;
  const computed = steps.map((s) => {
    if (s.kind === 'start' || s.kind === 'total') {
      running = s.value;
      return { ...s, base: 0, top: s.value };
    }
    const start = running;
    running += s.value;
    return { ...s, base: Math.min(start, running), top: Math.max(start, running) };
  });

  const maxTop = Math.max(1, ...computed.map((c) => Math.abs(c.top)), ...computed.map((c) => Math.abs(c.base)));

  return (
    <div className="space-y-2.5">
      <div className="flex h-52 items-end gap-2 border-b border-[#E2E8F0] px-2 pb-2">
        {computed.map((step, i) => {
          const heightPct = Math.max(6, (Math.abs(step.top - step.base) / maxTop) * 82);
          const bottomPct = (Math.max(0, step.base) / maxTop) * 82;
          const color =
            step.kind === 'start'
              ? '#0F172A'
              : step.kind === 'total'
                ? '#2563EB'
                : step.value >= 0
                  ? '#10B981'
                  : '#EF4444';
          return (
            <button
              key={`${step.name}-${i}`}
              type="button"
              onClick={() => onSelect?.({ label: step.name, matchIds: step.matchIds })}
              className="group relative flex h-full flex-1 flex-col items-center justify-end text-center"
              title={`${step.name}: ${isCurrency ? formatCurrencyValue(step.value, currency) : step.value.toLocaleString()}`}
            >
              <div
                className="absolute w-full max-w-[54px] rounded-md shadow-xs transition group-hover:opacity-85"
                style={{
                  bottom: `${bottomPct}%`,
                  height: `${heightPct}%`,
                  backgroundColor: color,
                }}
              />
              <span
                className="absolute text-[10px] font-bold text-[#0F172A]"
                style={{ bottom: `${Math.min(92, bottomPct + heightPct + 2)}%` }}
              >
                {isCurrency ? formatCurrencyValue(step.value, currency) : step.value.toLocaleString()}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex gap-2 px-2">
        {computed.map((step, i) => (
          <div key={i} className="flex-1 truncate text-center text-[10px] font-semibold text-[#64748B]">
            {step.name}
          </div>
        ))}
      </div>
    </div>
  );
}

export function InteractiveSankey({
  links,
  isCurrency,
  currency,
  onSelect,
}: {
  links: SankeyLinkDatum[];
  isCurrency?: boolean;
  currency: string;
  onSelect?: (sel: DrillSelection) => void;
}) {
  const sources = Array.from(new Set(links.map((l) => l.source)));
  const targets = Array.from(new Set(links.map((l) => l.target)));
  const totalFlow = Math.max(1, links.reduce((a, b) => a + Math.max(0, b.value), 0));

  const svgH = Math.max(210, Math.max(sources.length, targets.length) * 44);
  const svgW = 540;

  const srcY = new Map<string, { y: number; h: number; total: number }>();
  let curY = 14;
  for (const s of sources) {
    const t = links.filter((l) => l.source === s).reduce((a, b) => a + b.value, 0);
    const h = Math.max(18, (t / totalFlow) * (svgH - 28 - sources.length * 6));
    srcY.set(s, { y: curY, h, total: t });
    curY += h + 8;
  }

  const tgtY = new Map<string, { y: number; h: number; total: number }>();
  curY = 14;
  for (const tName of targets) {
    const t = links.filter((l) => l.target === tName).reduce((a, b) => a + b.value, 0);
    const h = Math.max(18, (t / totalFlow) * (svgH - 28 - targets.length * 6));
    tgtY.set(tName, { y: curY, h, total: t });
    curY += h + 8;
  }

  const palette = ['#2563EB', '#10B981', '#0F172A', '#6366F1', '#F59E0B'];

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="h-56 w-full min-w-[380px]">
        {links.map((link, idx) => {
          const sBox = srcY.get(link.source);
          const tBox = tgtY.get(link.target);
          if (!sBox || !tBox) return null;
          const sy = sBox.y + sBox.h / 2;
          const ty = tBox.y + tBox.h / 2;
          const strokeW = Math.max(3, (link.value / totalFlow) * 34);
          const color = palette[idx % palette.length];
          const pathD = `M 142 ${sy} C 260 ${sy}, 280 ${ty}, 398 ${ty}`;
          return (
            <path
              key={`${link.source}-${link.target}-${idx}`}
              d={pathD}
              fill="none"
              stroke={color}
              strokeOpacity={0.42}
              strokeWidth={strokeW}
              className="cursor-pointer transition hover:stroke-opacity-80"
              onClick={() =>
                onSelect?.({
                  label: `${link.source} → ${link.target}`,
                  matchIds: link.matchIds,
                })
              }
            >
              <title>{`${link.source} → ${link.target}: ${isCurrency ? formatCurrencyValue(link.value, currency) : link.value.toLocaleString()}`}</title>
            </path>
          );
        })}
        {sources.map((s, idx) => {
          const box = srcY.get(s)!;
          return (
            <g
              key={s}
              className="cursor-pointer"
              onClick={() =>
                onSelect?.({
                  label: s,
                  matchIds: links.filter((l) => l.source === s).flatMap((l) => l.matchIds || []),
                })
              }
            >
              <rect x={120} y={box.y} width={22} height={box.h} rx={4} fill={palette[idx % palette.length]} />
              <text x={114} y={box.y + box.h / 2 + 4} textAnchor="end" fontSize={11} fill="#0F172A" fontWeight="bold">
                {s.slice(0, 18)}
              </text>
            </g>
          );
        })}
        {targets.map((t, idx) => {
          const box = tgtY.get(t)!;
          return (
            <g
              key={t}
              className="cursor-pointer"
              onClick={() =>
                onSelect?.({
                  label: t,
                  matchIds: links.filter((l) => l.target === t).flatMap((l) => l.matchIds || []),
                })
              }
            >
              <rect x={398} y={box.y} width={22} height={box.h} rx={4} fill="#020617" />
              <text x={426} y={box.y + box.h / 2 + 4} textAnchor="start" fontSize={11} fill="#0F172A" fontWeight="bold">
                {`${t.slice(0, 16)} (${isCurrency ? formatCurrencyValue(box.total, currency) : box.total.toLocaleString()})`}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function InteractiveTreemap({
  nodes,
  isCurrency,
  currency,
  onSelect,
}: {
  nodes: TreemapNodeDatum[];
  isCurrency?: boolean;
  currency: string;
  onSelect?: (sel: DrillSelection) => void;
}) {
  const total = Math.max(1, nodes.reduce((a, b) => a + Math.max(0, b.value), 0));
  const bgColors = ['#0F172A', '#2563EB', '#10B981', '#1E40AF', '#047857', '#475569'];

  return (
    <div className="flex flex-wrap gap-2">
      {nodes.map((node, i) => {
        const sharePct = Math.round((Math.max(0, node.value) / total) * 100);
        const basisPct = Math.max(22, Math.min(100, sharePct));
        return (
          <button
            key={`${node.name}-${i}`}
            type="button"
            onClick={() => onSelect?.({ label: node.name, matchIds: node.matchIds })}
            style={{ flexBasis: `calc(${basisPct}% - 0.5rem)`, backgroundColor: bgColors[i % bgColors.length] }}
            className="flex min-h-[76px] flex-grow flex-col justify-between rounded-xl p-3 text-left text-white shadow-xs transition hover:opacity-90"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="truncate text-xs font-bold">{node.name}</span>
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">{sharePct}%</span>
            </div>
            <div>
              <div className="text-base font-bold">
                {isCurrency ? formatCurrencyValue(node.value, currency) : node.value.toLocaleString()}
              </div>
              {node.sublabel && <div className="text-[10px] text-white/80">{node.sublabel}</div>}
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function InteractiveScatterQuadrant({
  points,
  xLabel,
  yLabel,
  xCurrency,
  yCurrency,
  currency,
  onSelect,
}: {
  points: ScatterPointDatum[];
  xLabel: string;
  yLabel: string;
  xCurrency?: boolean;
  yCurrency?: boolean;
  currency: string;
  onSelect?: (sel: DrillSelection) => void;
}) {
  const avgX = points.reduce((a, b) => a + b.x, 0) / Math.max(1, points.length);
  const avgY = points.reduce((a, b) => a + b.y, 0) / Math.max(1, points.length);

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 10, right: 16, bottom: 14, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis
            type="number"
            dataKey="x"
            name={xLabel}
            tick={{ fontSize: 10, fill: '#64748B' }}
            tickFormatter={(v) => (xCurrency ? formatCurrencyValue(Number(v), currency) : String(v))}
          />
          <YAxis
            type="number"
            dataKey="y"
            name={yLabel}
            tick={{ fontSize: 10, fill: '#64748B' }}
            tickFormatter={(v) => (yCurrency ? formatCurrencyValue(Number(v), currency) : String(v))}
          />
          <ZAxis type="number" dataKey="z" range={[60, 320]} />
          <ReferenceLine x={avgX} stroke="#94A3B8" strokeDasharray="4 4" />
          <ReferenceLine y={avgY} stroke="#94A3B8" strokeDasharray="4 4" />
          <Tooltip
            cursor={{ strokeDasharray: '3 3' }}
            content={({ payload }) => {
              const p = payload?.[0]?.payload as ScatterPointDatum | undefined;
              if (!p) return null;
              return (
                <div className="rounded-lg border border-[#E2E8F0] bg-white p-2.5 text-xs shadow-md">
                  <div className="font-bold text-[#0F172A]">{p.name}</div>
                  <div className="text-[#64748B]">
                    {xLabel}: {xCurrency ? formatCurrencyValue(p.x, currency) : p.x}
                  </div>
                  <div className="text-[#64748B]">
                    {yLabel}: {yCurrency ? formatCurrencyValue(p.y, currency) : p.y}
                  </div>
                </div>
              );
            }}
          />
          <Scatter
            data={points}
            fill="#2563EB"
            onClick={(pt: any) => {
              if (pt?.name) {
                onSelect?.({
                  label: pt.name,
                  matchIds: pt.entityId ? [pt.entityId] : undefined,
                });
              }
            }}
          />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ForecastFanChart({
  series,
  currency,
}: {
  series: ForecastFanDatum[];
  currency: string;
}) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={series}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="period" tick={{ fontSize: 10, fill: '#64748B' }} />
          <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
          <Tooltip
            formatter={(v: any) => (v !== null && v !== undefined ? formatCurrencyValue(Number(v), currency) : '—')}
          />
          <Area type="monotone" dataKey="high" name="Upper Band" stroke="none" fill="#2563EB" fillOpacity={0.14} />
          <Area type="monotone" dataKey="low" name="Lower Band" stroke="none" fill="#FFFFFF" fillOpacity={1} />
          <Line type="monotone" dataKey="actual" name="Actual" stroke="#0F172A" strokeWidth={2.5} dot={{ r: 3 }} />
          <Line
            type="monotone"
            dataKey="forecast"
            name="Projected"
            stroke="#2563EB"
            strokeDasharray="5 5"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BulletChartView({
  items,
  isCurrency,
  currency,
}: {
  items: BulletDatum[];
  isCurrency?: boolean;
  currency: string;
}) {
  return (
    <div className="space-y-4 py-1">
      {items.map((item) => {
        const scaleMax = Math.max(1, item.max, item.target * 1.15, item.actual * 1.15);
        const actualPct = Math.min(100, (item.actual / scaleMax) * 100);
        const targetPct = Math.min(100, (item.target / scaleMax) * 100);
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0F172A]">{item.label}</span>
              <span className="text-[#64748B]">
                Actual: <strong className="text-[#0F172A]">{isCurrency ? formatCurrencyValue(item.actual, currency) : item.actual}</strong> · Target:{' '}
                <strong>{isCurrency ? formatCurrencyValue(item.target, currency) : item.target}</strong>
              </span>
            </div>
            <div className="relative h-6 w-full overflow-hidden rounded-md bg-[#E2E8F0]">
              <div className="absolute inset-y-0 left-0 w-3/4 bg-[#CBD5E1]/70" />
              <div className="absolute inset-y-1 left-0 rounded-r bg-[#2563EB]" style={{ width: `${actualPct}%` }} />
              <div className="absolute inset-y-0 w-1 bg-[#020617]" style={{ left: `${targetPct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function BoxPlotChartView({
  items,
  isCurrency,
  currency,
}: {
  items: BoxPlotDatum[];
  isCurrency?: boolean;
  currency: string;
}) {
  const globalMax = Math.max(1, ...items.map((i) => i.max));
  const fmt = (v: number) => (isCurrency ? formatCurrencyValue(v, currency) : v.toLocaleString());

  return (
    <div className="space-y-3 py-1">
      {items.map((b) => {
        const leftMin = (b.min / globalMax) * 100;
        const leftQ1 = (b.q1 / globalMax) * 100;
        const leftMed = (b.median / globalMax) * 100;
        const widthBox = Math.max(2, ((b.q3 - b.q1) / globalMax) * 100);
        const widthWhisker = Math.max(2, ((b.max - b.min) / globalMax) * 100);
        return (
          <div key={b.label} className="space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#0F172A]">
                {b.label} ({b.count})
              </span>
              <span className="text-[11px] text-[#64748B]">
                Min {fmt(b.min)} · Median {fmt(b.median)} · Max {fmt(b.max)}
              </span>
            </div>
            <div className="relative h-7 w-full rounded bg-[#F8FAFC]">
              <div
                className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-[#64748B]"
                style={{ left: `${leftMin}%`, width: `${widthWhisker}%` }}
              />
              <div
                className="absolute top-1.5 bottom-1.5 rounded border border-[#2563EB] bg-[#2563EB]/25"
                style={{ left: `${leftQ1}%`, width: `${widthBox}%` }}
              />
              <div className="absolute top-1 bottom-1 w-0.5 bg-[#020617]" style={{ left: `${leftMed}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function FullScreenChartModal({
  title,
  subtitle,
  children,
  onClose,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/70 p-4">
      <div className="pm-card flex max-h-[90vh] w-full max-w-5xl flex-col bg-white">
        <div className="pm-card-header flex items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <BarChart3 className="h-4 w-4 text-[#A5B4FC]" />
              <span>{title}</span>
            </h3>
            {subtitle && <p className="mt-0.5 text-[11px] text-slate-300">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/15 p-1.5 text-white hover:bg-white/25"
            aria-label="Close fullscreen chart"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export function ExpandableChartHeaderButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title="View full-screen"
      aria-label="View full-screen"
      className="rounded-md bg-white/10 p-1 text-slate-200 hover:bg-white/20 hover:text-white"
    >
      <Maximize2 className="h-3.5 w-3.5" />
    </button>
  );
}

export function HonestEmptyVisualization({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
      <span>{message}</span>
    </div>
  );
}

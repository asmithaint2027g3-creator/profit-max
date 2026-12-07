import React from 'react';

export function KpiCard({
  label,
  value,
  sub,
  tone = 'default',
}: {
  label: string;
  value: string | number | null | undefined;
  sub?: string;
  tone?: 'default' | 'blue' | 'emerald' | 'amber' | 'rose';
}) {
  const toneClass =
    tone === 'blue'
      ? 'border-t-2 border-t-[#2563EB]'
      : tone === 'emerald'
        ? 'border-t-2 border-t-[#10B981]'
        : tone === 'amber'
          ? 'border-t-2 border-t-amber-500'
          : tone === 'rose'
            ? 'border-t-2 border-t-rose-500'
            : '';

  return (
    <div className={`bg-white rounded-xl border border-[#E2E8F0] p-4 ${toneClass}`}>
      <div className="text-[11px] font-medium text-slate-500">{label}</div>
      <div className="text-xl font-bold text-[#020617] mt-1 tabular-nums">
        {value === null || value === undefined ? 'Unavailable' : value}
      </div>
      {sub && <div className="text-[11px] text-slate-500 mt-1 truncate">{sub}</div>}
    </div>
  );
}

export function TrendBarChart({
  title,
  data,
  color = '#2563EB',
  emptyText = 'No recorded events in selected range.',
}: {
  title: string;
  data: Array<{ label: string; value: number }>;
  color?: string;
  emptyText?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold text-[#020617]">{title}</h3>
        <span className="text-[11px] text-slate-500 tabular-nums">
          Total: {data.reduce((a, b) => a + b.value, 0)}
        </span>
      </div>
      {data.length === 0 ? (
        <div className="h-32 flex items-center justify-center text-xs text-slate-400">{emptyText}</div>
      ) : (
        <div className="h-32 flex items-end gap-1 pt-2">
          {data.slice(-24).map((d) => {
            const pct = Math.max(6, Math.round((d.value / max) * 100));
            return (
              <div
                key={d.label}
                className="flex-1 flex flex-col items-center justify-end h-full group relative"
                title={`${d.label}: ${d.value}`}
              >
                <div
                  className="w-full rounded-t transition-opacity group-hover:opacity-80"
                  style={{ height: `${pct}%`, backgroundColor: color }}
                />
              </div>
            );
          })}
        </div>
      )}
      {data.length > 0 && (
        <div className="flex justify-between text-[10px] text-slate-400 font-mono">
          <span>{data[Math.max(0, data.length - 24)]?.label}</span>
          <span>{data[data.length - 1]?.label}</span>
        </div>
      )}
    </div>
  );
}

export function HorizontalBreakdown({
  title,
  items,
  color = '#2563EB',
  emptyText = 'No data recorded.',
}: {
  title: string;
  items: Array<{ name: string; value: number }>;
  color?: string;
  emptyText?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));

  return (
    <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-3">
      <h3 className="text-xs font-bold text-[#020617]">{title}</h3>
      {items.length === 0 ? (
        <div className="text-xs text-slate-400 py-6 text-center">{emptyText}</div>
      ) : (
        <div className="space-y-2.5">
          {items.slice(0, 8).map((item) => {
            const pct = Math.round((item.value / max) * 100);
            return (
              <div key={item.name} className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-700 font-medium truncate pr-2">{item.name}</span>
                  <span className="text-[#020617] font-bold tabular-nums">{item.value}</span>
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.max(3, pct)}%`, backgroundColor: color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

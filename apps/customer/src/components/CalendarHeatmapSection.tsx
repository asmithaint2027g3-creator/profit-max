import React, { useMemo, useState } from 'react';
import { Calendar, Info, Layers, RefreshCw } from 'lucide-react';
import {
  buildCalendarHeatmapData,
  CalendarDayCell,
  CalendarMetricKey,
  LeadCalendarMetricKey,
  TrafficCalendarMetricKey,
} from '../lib/calendarHeatmapEngine';
import { ResolvedDateWindow } from '../lib/reportingPeriod';
import { DrillSelection } from './AdvancedVisualizations';

const TRAFFIC_METRIC_OPTIONS: Array<{ key: TrafficCalendarMetricKey; label: string }> = [
  { key: 'visitors', label: 'Unique Visitors' },
  { key: 'sessions', label: 'Sessions' },
  { key: 'page_views', label: 'Page Views' },
  { key: 'new_visitors', label: 'New Visitors' },
  { key: 'returning_visitors', label: 'Returning Visitors' },
];

const LEAD_METRIC_OPTIONS: Array<{ key: LeadCalendarMetricKey; label: string }> = [
  { key: 'new_leads', label: 'New Leads' },
  { key: 'qualified_leads', label: 'Qualified Leads' },
  { key: 'opportunities_created', label: 'Opportunities Created' },
];

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function CalendarHeatmapSection({
  mode,
  entities,
  resolvedWindow,
  lastSyncedAt,
  onSelectDateRecords,
}: {
  mode: 'traffic' | 'leads';
  entities: any[];
  resolvedWindow: ResolvedDateWindow;
  lastSyncedAt?: string | null;
  onSelectDateRecords?: (sel: DrillSelection) => void;
}) {
  const options = mode === 'traffic' ? TRAFFIC_METRIC_OPTIONS : LEAD_METRIC_OPTIONS;
  const [metricKey, setMetricKey] = useState<CalendarMetricKey>(options[0].key);
  const [selectedDay, setSelectedDay] = useState<CalendarDayCell | null>(null);
  const [hoveredDay, setHoveredDay] = useState<CalendarDayCell | null>(null);

  const result = useMemo(
    () =>
      buildCalendarHeatmapData({
        mode,
        metricKey,
        entities,
        resolvedWindow,
      }),
    [mode, metricKey, entities, resolvedWindow]
  );

  // Arrange days into Sunday-Saturday columns (GitHub-style grid)
  const { weeks, monthHeaders, maxVal } = useMemo(() => {
    const validVals = result.days.map((d) => d.value).filter((v): v is number => v !== null && v > 0);
    const maxV = validVals.length > 0 ? Math.max(...validVals) : 1;

    if (result.days.length === 0) {
      return { weeks: [] as Array<Array<CalendarDayCell | null>>, monthHeaders: [] as Array<{ col: number; label: string }>, maxVal: maxV };
    }

    const firstDate = new Date(`${result.days[0].date}T00:00:00Z`);
    const leadingBlanks = firstDate.getUTCDay(); // 0=Sun..6=Sat
    const padded: Array<CalendarDayCell | null> = [
      ...Array.from({ length: leadingBlanks }, () => null),
      ...result.days,
    ];
    while (padded.length % 7 !== 0) padded.push(null);

    const cols: Array<Array<CalendarDayCell | null>> = [];
    const mHeaders: Array<{ col: number; label: string }> = [];
    let lastMonth = -1;

    for (let c = 0; c < padded.length / 7; c++) {
      const week = padded.slice(c * 7, c * 7 + 7);
      cols.push(week);
      const firstReal = week.find((d) => d !== null);
      if (firstReal) {
        const m = new Date(`${firstReal.date}T00:00:00Z`).getUTCMonth();
        if (m !== lastMonth) {
          mHeaders.push({ col: c, label: MONTH_NAMES[m] });
          lastMonth = m;
        }
      }
    }

    return { weeks: cols, monthHeaders: mHeaders, maxVal: maxV };
  }, [result.days]);

  function getCellStyle(cell: CalendarDayCell | null): { bg: string; border: string; level: string } {
    if (!cell || cell.value === null) {
      return { bg: '#F8FAFC', border: '1px dashed #CBD5E1', level: 'Unavailable' };
    }
    if (cell.value === 0) {
      return { bg: '#F1F5F9', border: '1px solid #E2E8F0', level: 'Zero (0)' };
    }
    const ratio = cell.value / maxVal;
    if (ratio <= 0.25) return { bg: '#DBEAFE', border: '1px solid #BFDBFE', level: 'Low' };
    if (ratio <= 0.5) return { bg: '#93C5FD', border: '1px solid #60A5FA', level: 'Moderate' };
    if (ratio <= 0.75) return { bg: '#2563EB', border: '1px solid #1D4ED8', level: 'High' };
    return { bg: '#0F172A', border: '1px solid #020617', level: 'Very High' };
  }

  return (
    <section className="pm-card">
      <div className="pm-card-header flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <Calendar className="h-4 w-4 text-[#A5B4FC]" />
            <span>{result.title}</span>
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-300">
            Daily activity from actual event timestamps · {result.windowStart} → {result.windowEnd}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={metricKey}
            onChange={(e) => {
              setMetricKey(e.target.value as CalendarMetricKey);
              setSelectedDay(null);
            }}
            aria-label={`${result.title} metric selector`}
            className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white focus:outline-none"
          >
            {options.map((opt) => (
              <option key={opt.key} value={opt.key} className="text-[#0F172A]">
                {opt.label}
              </option>
            ))}
          </select>
          <span className="pm-card-badge">
            {result.totalInWindow !== null ? `${result.totalInWindow.toLocaleString()} Total` : 'No Daily Data'}
          </span>
        </div>
      </div>

      <div className="space-y-4 p-5">
        {/* Top Metadata & Comparison Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              <strong>Sources:</strong>{' '}
              {result.sourcesUsed.length > 0 ? result.sourcesUsed.join(', ') : 'None in window'}
            </span>
            <span className="inline-flex items-center gap-1">
              <RefreshCw className="h-3 w-3 text-[#4F46E5]" />
              <strong>Last Sync:</strong>{' '}
              {lastSyncedAt ? new Date(lastSyncedAt).toLocaleString() : 'Not synced yet'}
            </span>
          </div>
          {result.deltaPct !== null && result.previousTotal !== null && (
            <span className={result.deltaPct >= 0 ? 'font-bold text-[#10B981]' : 'font-bold text-[#EF4444]'}>
              {result.deltaPct >= 0 ? '↗ +' : '↘ '}
              {result.deltaPct}% vs previous period ({result.previousTotal.toLocaleString()})
            </span>
          )}
        </div>

        {/* Partial Data Warning when aggregate/monthly records exist without daily dates */}
        {result.skippedAggregateRecords > 0 && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              {result.skippedAggregateRecords} aggregate/monthly record(s) without daily <code>YYYY-MM-DD</code>{' '}
              timestamps were excluded so monthly totals are never fabricated across individual days.
            </span>
          </div>
        )}

        {/* Calendar Grid or Honest Empty State */}
        {!result.hasAnyDailyTimestamps ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-5 text-xs text-[#64748B]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" />
            <div>
              <div className="font-semibold text-[#0F172A]">Daily {result.metricLabel} data not available</div>
              <p className="mt-0.5">
                {mode === 'traffic'
                  ? 'Connect Google Analytics 4 or import a Website Traffic Google Sheet with daily event_date (YYYY-MM-DD) timestamps.'
                  : 'Connect a CRM (HubSpot, Zoho, Salesforce, Pipedrive) or import a Leads Google Sheet with daily lead_created_date timestamps.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="overflow-x-auto pb-1">
              <div className="inline-block min-w-full">
                {/* Month labels */}
                <div className="mb-1 flex pl-8 text-[10px] font-semibold text-[#64748B]">
                  {weeks.map((_, colIdx) => {
                    const mh = monthHeaders.find((m) => m.col === colIdx);
                    return (
                      <div key={colIdx} className="w-4 shrink-0 text-left">
                        {mh ? mh.label : ''}
                      </div>
                    );
                  })}
                </div>
                <div className="flex gap-1">
                  {/* Weekday labels */}
                  <div className="flex w-7 shrink-0 flex-col justify-between py-0.5 text-[10px] text-[#64748B]">
                    <span>Sun</span>
                    <span>Mon</span>
                    <span className="opacity-0">Tue</span>
                    <span>Wed</span>
                    <span className="opacity-0">Thu</span>
                    <span>Fri</span>
                    <span className="opacity-0">Sat</span>
                  </div>
                  {/* Week columns */}
                  <div className="flex gap-1">
                    {weeks.map((week, wIdx) => (
                      <div key={wIdx} className="flex flex-col gap-1">
                        {week.map((cell, dIdx) => {
                          const st = getCellStyle(cell);
                          const isSelected = cell && selectedDay?.date === cell.date;
                          if (!cell) {
                            return <div key={dIdx} className="h-3.5 w-3.5 rounded-[3px] opacity-0" />;
                          }
                          return (
                            <button
                              key={cell.date}
                              type="button"
                              onMouseEnter={() => setHoveredDay(cell)}
                              onMouseLeave={() => setHoveredDay(null)}
                              onClick={() => setSelectedDay(cell)}
                              aria-label={`${cell.date}: ${cell.value !== null ? cell.value : 'Unavailable'}`}
                              title={`${cell.date} · ${result.metricLabel}: ${
                                cell.value !== null ? cell.value.toLocaleString() : 'Unavailable'
                              }`}
                              className={`h-3.5 w-3.5 rounded-[3px] transition ${
                                isSelected ? 'ring-2 ring-[#4F46E5] ring-offset-1' : 'hover:ring-1 hover:ring-[#0F172A]'
                              }`}
                              style={{ backgroundColor: st.bg, border: st.border }}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Hover Readout + Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2 text-[11px]">
              <div className="text-[#0F172A]">
                {hoveredDay ? (
                  <span>
                    <strong>{hoveredDay.date}</strong> · {result.metricLabel}:{' '}
                    <strong>{hoveredDay.value !== null ? hoveredDay.value.toLocaleString() : 'Unavailable'}</strong>
                  </span>
                ) : (
                  <span className="text-[#64748B]">Hover or click any day cell to inspect daily activity.</span>
                )}
              </div>
              <div className="flex items-center gap-2 text-[10px] text-[#64748B]">
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block h-3 w-3 rounded-[2px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC]" />
                  Unavailable
                </span>
                <span>Low</span>
                <span className="inline-block h-3 w-3 rounded-[2px] bg-[#DBEAFE]" />
                <span className="inline-block h-3 w-3 rounded-[2px] bg-[#93C5FD]" />
                <span className="inline-block h-3 w-3 rounded-[2px] bg-[#2563EB]" />
                <span className="inline-block h-3 w-3 rounded-[2px] bg-[#0F172A]" />
                <span>Very High</span>
              </div>
            </div>
          </div>
        )}

        {/* Selected Date Detail Panel */}
        {selectedDay && (
          <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/60 p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#4F46E5]">
                  Selected Date Breakdown
                </div>
                <div className="text-sm font-bold text-[#0F172A]">{selectedDay.date}</div>
              </div>
              {selectedDay.matchIds.length > 0 && onSelectDateRecords && (
                <button
                  type="button"
                  onClick={() =>
                    onSelectDateRecords({
                      label: `${result.title} on ${selectedDay.date}`,
                      matchIds: selectedDay.matchIds,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#4F46E5] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#4338CA]"
                >
                  <Layers className="h-3 w-3" />
                  Inspect {selectedDay.matchIds.length} Matching Record(s) →
                </button>
              )}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {Object.entries(selectedDay.breakdown).map(([k, v]) => (
                <div key={k} className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2">
                  <div className="text-[10px] capitalize text-[#64748B]">{k.replace(/_/g, ' ')}</div>
                  <div className="mt-0.5 text-sm font-bold text-[#0F172A]">
                    {v !== null ? v.toLocaleString() : 'Unavailable'}
                  </div>
                </div>
              ))}
            </div>
            {selectedDay.channels && selectedDay.channels.length > 0 && (
              <div className="mt-2 text-[11px] text-[#475569]">
                <strong>Active Channels:</strong> {selectedDay.channels.join(', ')}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

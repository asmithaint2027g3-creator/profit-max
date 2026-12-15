import { ResolvedDateWindow } from './reportingPeriod';

export type TrafficCalendarMetricKey =
  | 'visitors'
  | 'sessions'
  | 'page_views'
  | 'new_visitors'
  | 'returning_visitors';

export type LeadCalendarMetricKey =
  | 'new_leads'
  | 'qualified_leads'
  | 'opportunities_created';

export type CalendarMetricKey = TrafficCalendarMetricKey | LeadCalendarMetricKey;

export interface CalendarDayCell {
  date: string; // YYYY-MM-DD
  value: number | null; // null = no daily record (unavailable), 0+ = confirmed count
  matchIds: string[];
  breakdown: Record<string, number | null>;
  channels?: string[];
}

export interface CalendarHeatmapResult {
  title: string;
  metricKey: CalendarMetricKey;
  metricLabel: string;
  windowStart: string;
  windowEnd: string;
  days: CalendarDayCell[];
  totalInWindow: number | null;
  previousTotal: number | null;
  deltaPct: number | null;
  hasAnyDailyTimestamps: boolean;
  skippedAggregateRecords: number;
  sourcesUsed: string[];
}

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * Extracts a genuine day-level YYYY-MM-DD date ONLY from real daily timestamps.
 * Never fabricates daily dates from monthly/quarterly reportingPeriod labels.
 */
export function extractGenuineDailyDate(entity: any, mode: 'traffic' | 'leads'): string | null {
  const p = entity?.payload || {};
  const candidates =
    mode === 'leads'
      ? [p.lead_created_date, p.created_at, p.event_date, entity?.sourceTimestamp]
      : [p.event_date, entity?.sourceTimestamp];

  for (const raw of candidates) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
      return trimmed.slice(0, 10);
    }
  }
  return null;
}

function enumerateDays(startIso: string, endIso: string): string[] {
  const start = new Date(`${startIso}T00:00:00Z`);
  const end = new Date(`${endIso}T00:00:00Z`);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end < start) return [];

  // Cap grid to at most 366 days for clean calendar rendering
  const diffDays = Math.round((end.getTime() - start.getTime()) / 86400000);
  const effectiveStart =
    diffDays > 365 ? new Date(end.getTime() - 365 * 86400000) : start;

  const out: string[] = [];
  for (let d = new Date(effectiveStart); d <= end; d = new Date(d.getTime() + 86400000)) {
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export function buildCalendarHeatmapData(params: {
  mode: 'traffic' | 'leads';
  metricKey: CalendarMetricKey;
  entities: any[];
  resolvedWindow: ResolvedDateWindow;
  now?: Date;
}): CalendarHeatmapResult {
  const { mode, metricKey, entities, resolvedWindow, now } = params;
  const active = (entities || []).filter((e) => e?.payload?.is_deleted !== true);

  const endIso = resolvedWindow.endDate || (now || new Date()).toISOString().slice(0, 10);
  let startIso = resolvedWindow.startDate;
  if (!startIso) {
    // For All Time, span min genuine date up to endIso (or last 90 days if empty)
    const dates = active
      .map((e) => extractGenuineDailyDate(e, mode))
      .filter((d): d is string => Boolean(d))
      .sort();
    startIso =
      dates.length > 0
        ? dates[0]
        : new Date(new Date(`${endIso}T00:00:00Z`).getTime() - 89 * 86400000).toISOString().slice(0, 10);
  }

  const labelMap: Record<CalendarMetricKey, string> = {
    visitors: 'Unique Visitors',
    sessions: 'Sessions',
    page_views: 'Page Views',
    new_visitors: 'New Visitors',
    returning_visitors: 'Returning Visitors',
    new_leads: 'New Leads',
    qualified_leads: 'Qualified Leads',
    opportunities_created: 'Opportunities Created',
  };

  let skippedAggregateRecords = 0;
  const sourcesSet = new Set<string>();
  const seenDedup = new Set<string>();

  type DayBucket = {
    matchIds: Set<string>;
    channels: Set<string>;
    visitors: number | null;
    sessions: number | null;
    page_views: number | null;
    new_visitors: number | null;
    returning_visitors: number | null;
    new_leads: number;
    qualified_leads: number;
    opportunities_created: number;
    hasTrafficRow: boolean;
    hasLeadRow: boolean;
  };

  const dayMap = new Map<string, DayBucket>();
  const ensureDay = (d: string): DayBucket => {
    let b = dayMap.get(d);
    if (!b) {
      b = {
        matchIds: new Set(),
        channels: new Set(),
        visitors: null,
        sessions: null,
        page_views: null,
        new_visitors: null,
        returning_visitors: null,
        new_leads: 0,
        qualified_leads: 0,
        opportunities_created: 0,
        hasTrafficRow: false,
        hasLeadRow: false,
      };
      dayMap.set(d, b);
    }
    return b;
  };

  for (const e of active) {
    const type = String(e.entityType || '');
    if (mode === 'traffic' && type !== 'website_analytics') continue;
    if (mode === 'leads' && type !== 'leads' && type !== 'opportunities') continue;

    // Prevent double-counting across GA4 secondary breakdowns when aggregating daily traffic
    if (mode === 'traffic' && e.provider === 'google_analytics_4') {
      const rt = e.payload?.ga4_report_type;
      if (rt && rt !== 'daily') {
        // Still collect channel names for daily context if same date
        const chDate = extractGenuineDailyDate(e, mode);
        if (chDate && e.payload?.channel) {
          ensureDay(chDate).channels.add(String(e.payload.channel));
        }
        continue;
      }
    }

    const dedupKey = `${type}::${e.provider || 'ws'}::${e.providerRecordId || e.id || ''}`;
    if (seenDedup.has(dedupKey)) continue;
    seenDedup.add(dedupKey);

    const iso = extractGenuineDailyDate(e, mode);
    if (!iso) {
      skippedAggregateRecords++;
      continue;
    }

    if (e.provider) sourcesSet.add(String(e.provider));
    const b = ensureDay(iso);
    const id = String(e.providerRecordId || e.id || '');
    if (id) b.matchIds.add(id);

    const p = e.payload || {};
    if (mode === 'traffic') {
      b.hasTrafficRow = true;
      const addOpt = (cur: number | null, v: unknown) => {
        const n = numOrNull(v);
        if (n === null) return cur;
        return (cur ?? 0) + n;
      };
      b.visitors = addOpt(b.visitors, p.visitors);
      b.sessions = addOpt(b.sessions, p.sessions);
      b.page_views = addOpt(b.page_views, p.page_views);
      b.new_visitors = addOpt(b.new_visitors, p.new_visitors);
      b.returning_visitors = addOpt(b.returning_visitors, p.returning_visitors);
      if (p.channel) b.channels.add(String(p.channel));
    } else {
      b.hasLeadRow = true;
      if (type === 'leads') {
        b.new_leads += 1;
        if (/qualif|sql|mql|opportunity/i.test(String(p.lead_status || ''))) {
          b.qualified_leads += 1;
        }
      } else if (type === 'opportunities') {
        b.opportunities_created += 1;
      }
    }
  }

  const readMetric = (b: DayBucket | undefined, key: CalendarMetricKey): number | null => {
    if (!b) return null;
    if (mode === 'traffic') {
      if (!b.hasTrafficRow) return null;
      return b[key as TrafficCalendarMetricKey];
    }
    if (!b.hasLeadRow) return null;
    return b[key as LeadCalendarMetricKey];
  };

  const dayList = enumerateDays(startIso, endIso);
  const days: CalendarDayCell[] = dayList.map((date) => {
    const b = dayMap.get(date);
    const val = readMetric(b, metricKey);
    const breakdown: Record<string, number | null> =
      mode === 'traffic'
        ? {
            visitors: b?.visitors ?? null,
            sessions: b?.sessions ?? null,
            page_views: b?.page_views ?? null,
            new_visitors: b?.new_visitors ?? null,
            returning_visitors: b?.returning_visitors ?? null,
          }
        : {
            new_leads: b ? b.new_leads : null,
            qualified_leads: b ? b.qualified_leads : null,
            opportunities_created: b ? b.opportunities_created : null,
          };
    return {
      date,
      value: val,
      matchIds: b ? Array.from(b.matchIds) : [],
      channels: b ? Array.from(b.channels) : [],
      breakdown,
    };
  });

  const validValues = days.map((d) => d.value).filter((v): v is number => v !== null);
  const totalInWindow = validValues.length > 0 ? validValues.reduce((a, b) => a + b, 0) : null;

  let previousTotal: number | null = null;
  if (resolvedWindow.previousStartDate && resolvedWindow.previousEndDate) {
    const prevDays = enumerateDays(resolvedWindow.previousStartDate, resolvedWindow.previousEndDate);
    const prevVals = prevDays
      .map((d) => readMetric(dayMap.get(d), metricKey))
      .filter((v): v is number => v !== null);
    if (prevVals.length > 0) {
      previousTotal = prevVals.reduce((a, b) => a + b, 0);
    }
  }

  const deltaPct =
    totalInWindow !== null && previousTotal !== null && previousTotal > 0
      ? Number((((totalInWindow - previousTotal) / previousTotal) * 100).toFixed(1))
      : null;

  return {
    title: mode === 'traffic' ? 'Daily Traffic Activity' : 'Daily Lead Generation Activity',
    metricKey,
    metricLabel: labelMap[metricKey],
    windowStart: dayList[0] || startIso,
    windowEnd: dayList[dayList.length - 1] || endIso,
    days,
    totalInWindow,
    previousTotal,
    deltaPct,
    hasAnyDailyTimestamps: validValues.length > 0,
    skippedAggregateRecords,
    sourcesUsed: Array.from(sourcesSet),
  };
}

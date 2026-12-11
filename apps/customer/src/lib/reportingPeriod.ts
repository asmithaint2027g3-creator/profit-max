export type ReportingPeriodPreset =
  | 'today'
  | 'yesterday'
  | 'last_7_days'
  | 'last_30_days'
  | 'this_month'
  | 'last_month'
  | 'this_quarter'
  | 'last_quarter'
  | 'ytd'
  | 'last_year'
  | 'custom'
  | 'all_time';

export interface ReportingPeriodFilterState {
  preset: ReportingPeriodPreset;
  customStart: string; // YYYY-MM-DD
  customEnd: string;   // YYYY-MM-DD
}

export interface ResolvedDateWindow {
  preset: ReportingPeriodPreset;
  label: string;
  startDate: string | null; // YYYY-MM-DD (null for unbounded All Time start)
  endDate: string | null;   // YYYY-MM-DD
  isPartial: boolean;
  partialTag: 'MTD' | 'QTD' | 'YTD' | null;
  previousLabel: string | null;
  previousStartDate: string | null;
  previousEndDate: string | null;
}

export type MetricNature = 'PERIOD' | 'SNAPSHOT' | 'COHORT';

export const REPORTING_PERIOD_OPTIONS: Array<{ value: ReportingPeriodPreset; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last_7_days', label: 'Last 7 Days' },
  { value: 'last_30_days', label: 'Last 30 Days' },
  { value: 'this_month', label: 'This Month (Month to Date)' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'this_quarter', label: 'This Quarter (Quarter to Date)' },
  { value: 'last_quarter', label: 'Last Quarter' },
  { value: 'ytd', label: 'Year to Date' },
  { value: 'last_year', label: 'Last Year' },
  { value: 'custom', label: 'Custom Date Range' },
  { value: 'all_time', label: 'All Time' },
];

export const DEFAULT_REPORTING_FILTER: ReportingPeriodFilterState = {
  preset: 'all_time',
  customStart: '',
  customEnd: '',
};

export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function endOfMonth(year: number, monthZeroIdx: number): Date {
  return new Date(year, monthZeroIdx + 1, 0);
}

export function validateCustomDateRange(customStart: string, customEnd: string): {
  valid: boolean;
  error: string | null;
} {
  if (customStart && customEnd && customStart > customEnd) {
    return {
      valid: false,
      error: `Start date (${customStart}) cannot be after end date (${customEnd}).`,
    };
  }
  return { valid: true, error: null };
}

export function resolveReportingWindow(
  state: ReportingPeriodFilterState,
  now = new Date()
): ResolvedDateWindow {
  const y = now.getFullYear();
  const m = now.getMonth(); // 0..11
  const todayIso = toIsoDate(now);

  switch (state.preset) {
    case 'today': {
      const yest = new Date(y, m, now.getDate() - 1);
      const yestIso = toIsoDate(yest);
      return {
        preset: 'today',
        label: 'Today',
        startDate: todayIso,
        endDate: todayIso,
        isPartial: true,
        partialTag: 'MTD',
        previousLabel: 'Yesterday',
        previousStartDate: yestIso,
        previousEndDate: yestIso,
      };
    }
    case 'yesterday': {
      const yest = new Date(y, m, now.getDate() - 1);
      const yestIso = toIsoDate(yest);
      const dayBefore = toIsoDate(new Date(y, m, now.getDate() - 2));
      return {
        preset: 'yesterday',
        label: 'Yesterday',
        startDate: yestIso,
        endDate: yestIso,
        isPartial: false,
        partialTag: null,
        previousLabel: 'Day Before Yesterday',
        previousStartDate: dayBefore,
        previousEndDate: dayBefore,
      };
    }
    case 'last_7_days': {
      const start = toIsoDate(new Date(y, m, now.getDate() - 6));
      const prevEnd = toIsoDate(new Date(y, m, now.getDate() - 7));
      const prevStart = toIsoDate(new Date(y, m, now.getDate() - 13));
      return {
        preset: 'last_7_days',
        label: 'Last 7 Days',
        startDate: start,
        endDate: todayIso,
        isPartial: true,
        partialTag: 'MTD',
        previousLabel: 'Prior 7 Days',
        previousStartDate: prevStart,
        previousEndDate: prevEnd,
      };
    }
    case 'last_30_days': {
      const start = toIsoDate(new Date(y, m, now.getDate() - 29));
      const prevEnd = toIsoDate(new Date(y, m, now.getDate() - 30));
      const prevStart = toIsoDate(new Date(y, m, now.getDate() - 59));
      return {
        preset: 'last_30_days',
        label: 'Last 30 Days',
        startDate: start,
        endDate: todayIso,
        isPartial: true,
        partialTag: 'MTD',
        previousLabel: 'Prior 30 Days',
        previousStartDate: prevStart,
        previousEndDate: prevEnd,
      };
    }
    case 'this_month': {
      const start = toIsoDate(new Date(y, m, 1));
      const prevStartDateObj = new Date(y, m - 1, 1);
      const prevMonthEndObj = endOfMonth(y, m - 1);
      const prevElapsedDay = Math.min(now.getDate(), prevMonthEndObj.getDate());
      const prevEnd = toIsoDate(new Date(prevStartDateObj.getFullYear(), prevStartDateObj.getMonth(), prevElapsedDay));
      return {
        preset: 'this_month',
        label: 'This Month (Month to Date)',
        startDate: start,
        endDate: todayIso,
        isPartial: true,
        partialTag: 'MTD',
        previousLabel: `Last Month (Days 1–${prevElapsedDay})`,
        previousStartDate: toIsoDate(prevStartDateObj),
        previousEndDate: prevEnd,
      };
    }
    case 'last_month': {
      const start = toIsoDate(new Date(y, m - 1, 1));
      const end = toIsoDate(endOfMonth(y, m - 1));
      const prevStart = toIsoDate(new Date(y, m - 2, 1));
      const prevEnd = toIsoDate(endOfMonth(y, m - 2));
      return {
        preset: 'last_month',
        label: 'Last Month',
        startDate: start,
        endDate: end,
        isPartial: false,
        partialTag: null,
        previousLabel: 'Prior Month',
        previousStartDate: prevStart,
        previousEndDate: prevEnd,
      };
    }
    case 'this_quarter': {
      const qStartMonth = Math.floor(m / 3) * 3;
      const startDateObj = new Date(y, qStartMonth, 1);
      const start = toIsoDate(startDateObj);
      const elapsedMs = new Date(y, m, now.getDate()).getTime() - startDateObj.getTime();
      const prevQStart = new Date(y, qStartMonth - 3, 1);
      const prevQEnd = endOfMonth(prevQStart.getFullYear(), prevQStart.getMonth() + 2);
      const prevElapsedEndMs = Math.min(prevQEnd.getTime(), prevQStart.getTime() + elapsedMs);
      return {
        preset: 'this_quarter',
        label: 'This Quarter (Quarter to Date)',
        startDate: start,
        endDate: todayIso,
        isPartial: true,
        partialTag: 'QTD',
        previousLabel: 'Last Quarter (Equivalent Elapsed)',
        previousStartDate: toIsoDate(prevQStart),
        previousEndDate: toIsoDate(new Date(prevElapsedEndMs)),
      };
    }
    case 'last_quarter': {
      const qStartMonth = Math.floor(m / 3) * 3;
      const lqStart = new Date(y, qStartMonth - 3, 1);
      const lqEnd = endOfMonth(lqStart.getFullYear(), lqStart.getMonth() + 2);
      const pqStart = new Date(y, qStartMonth - 6, 1);
      const pqEnd = endOfMonth(pqStart.getFullYear(), pqStart.getMonth() + 2);
      return {
        preset: 'last_quarter',
        label: 'Last Quarter',
        startDate: toIsoDate(lqStart),
        endDate: toIsoDate(lqEnd),
        isPartial: false,
        partialTag: null,
        previousLabel: 'Prior Quarter',
        previousStartDate: toIsoDate(pqStart),
        previousEndDate: toIsoDate(pqEnd),
      };
    }
    case 'ytd': {
      return {
        preset: 'ytd',
        label: 'Year to Date',
        startDate: `${y}-01-01`,
        endDate: todayIso,
        isPartial: true,
        partialTag: 'YTD',
        previousLabel: 'Last Year',
        previousStartDate: `${y - 1}-01-01`,
        previousEndDate: `${y - 1}-12-31`,
      };
    }
    case 'last_year': {
      return {
        preset: 'last_year',
        label: 'Last Year',
        startDate: `${y - 1}-01-01`,
        endDate: `${y - 1}-12-31`,
        isPartial: false,
        partialTag: null,
        previousLabel: `${y - 2}`,
        previousStartDate: `${y - 2}-01-01`,
        previousEndDate: `${y - 2}-12-31`,
      };
    }
    case 'custom': {
      const s = state.customStart || todayIso;
      const e = state.customEnd || todayIso;
      const start = s <= e ? s : e;
      const end = s <= e ? e : s;
      const startMs = new Date(`${start}T00:00:00Z`).getTime();
      const endMs = new Date(`${end}T00:00:00Z`).getTime();
      const spanDays = Math.max(1, Math.round((endMs - startMs) / 86400000) + 1);
      const prevEndDate = new Date(startMs - 86400000);
      const prevStartDate = new Date(prevEndDate.getTime() - (spanDays - 1) * 86400000);
      return {
        preset: 'custom',
        label: 'Custom Date Range',
        startDate: start,
        endDate: end,
        isPartial: false,
        partialTag: null,
        previousLabel: `Previous ${spanDays}d`,
        previousStartDate: prevStartDate.toISOString().slice(0, 10),
        previousEndDate: prevEndDate.toISOString().slice(0, 10),
      };
    }
    case 'all_time':
    default:
      return {
        preset: 'all_time',
        label: 'All Time',
        startDate: null,
        endDate: todayIso,
        isPartial: false,
        partialTag: null,
        previousLabel: 'Previous Stored Period',
        previousStartDate: null,
        previousEndDate: null,
      };
  }
}

const MONTH_MAP: Record<string, number> = {
  january: 0, jan: 0,
  february: 1, feb: 1,
  march: 2, mar: 2,
  april: 3, apr: 3,
  may: 4,
  june: 5, jun: 5,
  july: 6, jul: 6,
  august: 7, aug: 7,
  september: 8, sep: 8, sept: 8,
  october: 9, oct: 9,
  november: 10, nov: 10,
  december: 11, dec: 11,
};

export function resolveRecordBounds(
  reportingPeriod?: string,
  fallbackIso?: string | null
): { start: string; end: string } | null {
  const clean = (reportingPeriod || '').trim().toLowerCase();
  const monthYear = clean.match(/^([a-z]+)\s+(\d{4})$/);
  if (monthYear && MONTH_MAP[monthYear[1]] !== undefined) {
    const yr = Number(monthYear[2]);
    const mo = MONTH_MAP[monthYear[1]];
    return {
      start: toIsoDate(new Date(yr, mo, 1)),
      end: toIsoDate(endOfMonth(yr, mo)),
    };
  }
  const quarterYear = clean.match(/^q([1-4])\s+(\d{4})$/);
  if (quarterYear) {
    const q = Number(quarterYear[1]);
    const yr = Number(quarterYear[2]);
    const startMo = (q - 1) * 3;
    return {
      start: toIsoDate(new Date(yr, startMo, 1)),
      end: toIsoDate(endOfMonth(yr, startMo + 2)),
    };
  }
  const fyYear = clean.match(/^fy\s+(\d{4})$/);
  if (fyYear) {
    const yr = Number(fyYear[1]);
    return { start: `${yr}-01-01`, end: `${yr}-12-31` };
  }
  const isoYm = clean.match(/^(\d{4})-(\d{2})$/);
  if (isoYm) {
    const yr = Number(isoYm[1]);
    const mo = Number(isoYm[2]) - 1;
    return {
      start: toIsoDate(new Date(yr, mo, 1)),
      end: toIsoDate(endOfMonth(yr, mo)),
    };
  }
  if (fallbackIso) {
    const d = new Date(fallbackIso);
    if (!Number.isNaN(d.getTime())) {
      const iso = toIsoDate(d);
      return { start: iso, end: iso };
    }
  }
  return null;
}

export function doesRecordMatchWindow(
  record: { reportingPeriod?: string; updatedAt?: string; createdAt?: string },
  windowStart: string | null,
  windowEnd: string | null
): boolean {
  if (!windowStart && !windowEnd) return true;
  const bounds = resolveRecordBounds(record.reportingPeriod, record.updatedAt || record.createdAt);
  if (!bounds) return false;
  if (windowStart && bounds.end < windowStart) return false;
  if (windowEnd && bounds.start > windowEnd) return false;
  return true;
}

export function filterRecordsByWindow<T extends { reportingPeriod?: string; updatedAt?: string; createdAt?: string }>(
  records: T[],
  windowStart: string | null,
  windowEnd: string | null
): T[] {
  return records.filter((r) => doesRecordMatchWindow(r, windowStart, windowEnd));
}

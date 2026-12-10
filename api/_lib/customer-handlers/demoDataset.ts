export interface ManualPeriodRecord {
  id?: string;
  reportingPeriod: string;
  currency: string;
  metrics: Record<string, number>;
  status: string;
  updatedAt: string;
  createdAt?: string;
  dataClassification?: 'ACTUAL_DATA' | 'DEMO_DATA';
  companyName?: string;
  source?: string;
}

export const APEX_DEMO_COMPANY = 'Apex Growth Solutions';
export const VIHANA_DEMO_TENANT_ID = 'Vihaana_V';

export function isVihanaDemoAccount(tenantId: string): boolean {
  return (tenantId || '').trim() === VIHANA_DEMO_TENANT_ID;
}

export const APEX_DEMO_RECORDS: Array<{
  reportingPeriod: string;
  currency: string;
  metrics: Record<string, number>;
}> = [
  {
    reportingPeriod: 'October 2026',
    currency: 'INR',
    metrics: {
      totalRevenue: 800000,
      grossMargin: 55,
      marketingSpend: 80000,
      salesSpend: 180000,
      opportunities: 65,
      newCustomers: 13,
      winRate: 20,
      acv: 45000,
      cycleDays: 35,
      arpaMonthly: 9000,
      monthlyChurn: 3,
    },
  },
  {
    reportingPeriod: 'November 2026',
    currency: 'INR',
    metrics: {
      totalRevenue: 1000000,
      grossMargin: 60,
      marketingSpend: 100000,
      salesSpend: 200000,
      opportunities: 80,
      newCustomers: 20,
      winRate: 25,
      acv: 50000,
      cycleDays: 30,
      arpaMonthly: 10000,
      monthlyChurn: 2,
    },
  },
];

const MONTH_INDEX: Record<string, number> = {
  january: 1, jan: 1,
  february: 2, feb: 2,
  march: 3, mar: 3,
  april: 4, apr: 4,
  may: 5,
  june: 6, jun: 6,
  july: 7, jul: 7,
  august: 8, aug: 8,
  september: 9, sep: 9, sept: 9,
  october: 10, oct: 10,
  november: 11, nov: 11,
  december: 12, dec: 12,
};

export function parseReportingPeriodSortKey(period: string): number {
  const clean = (period || '').trim().toLowerCase();
  const monthYear = clean.match(/^([a-z]+)\s+(\d{4})$/);
  if (monthYear && MONTH_INDEX[monthYear[1]]) {
    return Number(monthYear[2]) * 100 + MONTH_INDEX[monthYear[1]];
  }
  const quarterYear = clean.match(/^q([1-4])\s+(\d{4})$/);
  if (quarterYear) {
    return Number(quarterYear[2]) * 100 + Number(quarterYear[1]) * 3;
  }
  const fyYear = clean.match(/^fy\s+(\d{4})$/);
  if (fyYear) {
    return Number(fyYear[1]) * 100 + 12;
  }
  const isoYm = clean.match(/^(\d{4})-(\d{2})$/);
  if (isoYm) {
    return Number(isoYm[1]) * 100 + Number(isoYm[2]);
  }
  return 0;
}

export function sortManualHistoryChronologically(records: ManualPeriodRecord[]): ManualPeriodRecord[] {
  return [...records].sort((a, b) => {
    const ka = parseReportingPeriodSortKey(a.reportingPeriod);
    const kb = parseReportingPeriodSortKey(b.reportingPeriod);
    if (ka !== 0 && kb !== 0 && ka !== kb) return ka - kb;
    const ta = new Date(a.createdAt || a.updatedAt || 0).getTime();
    const tb = new Date(b.createdAt || b.updatedAt || 0).getTime();
    return ta - tb;
  });
}

import * as XLSX from 'xlsx';
import type { VelocityPeriodRecord } from '../calculation-engine/fiveVelocityEvaluator.js';

export interface VelocityUploadRowPreview {
  rowIndex: number;
  reportingPeriod: string;
  valid: boolean;
  errors: string[];
  missingFields: string[];
  record: VelocityPeriodRecord;
}

export interface VelocityUploadPreview {
  filename: string;
  fileFormat: string;
  recognizedColumns: string[];
  unrecognizedColumns: string[];
  rows: VelocityUploadRowPreview[];
  duplicatePeriods: string[];
  validRowCount: number;
  invalidRowCount: number;
}

const COLUMN_ALIASES: Record<string, keyof VelocityPeriodRecord> = {
  reporting_period: 'reportingPeriod',
  reportingperiod: 'reportingPeriod',
  period: 'reportingPeriod',
  previous_visitors: 'previousVisitors',
  previousvisitors: 'previousVisitors',
  prev_visitors: 'previousVisitors',
  current_visitors: 'currentVisitors',
  currentvisitors: 'currentVisitors',
  visitors: 'currentVisitors',
  previous_leads: 'previousLeads',
  previousleads: 'previousLeads',
  prev_leads: 'previousLeads',
  current_leads: 'currentLeads',
  currentleads: 'currentLeads',
  new_leads: 'currentLeads',
  previous_mqls: 'previousMqls',
  previousmqls: 'previousMqls',
  prev_mqls: 'previousMqls',
  current_mqls: 'currentMqls',
  currentmqls: 'currentMqls',
  new_mqls: 'currentMqls',
  previous_sqls: 'previousSqls',
  previoussqls: 'previousSqls',
  prev_sqls: 'previousSqls',
  current_sqls: 'currentSqls',
  currentsqls: 'currentSqls',
  new_sqls: 'currentSqls',
  qualified_opportunities: 'qualifiedOpportunities',
  qualifiedopportunities: 'qualifiedOpportunities',
  opportunities: 'qualifiedOpportunities',
  win_rate: 'winRatePct',
  win_rate_pct: 'winRatePct',
  winratepct: 'winRatePct',
  average_deal_value: 'avgDealValue',
  avg_deal_value: 'avgDealValue',
  avgdealvalue: 'avgDealValue',
  acv: 'avgDealValue',
  average_sales_cycle_length: 'avgSalesCycleDays',
  avg_sales_cycle_days: 'avgSalesCycleDays',
  avgsalescycledays: 'avgSalesCycleDays',
  sales_cycle_days: 'avgSalesCycleDays',
};

function parseCellNumber(raw: unknown): { value: number | null; invalid: boolean } {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return { value: null, invalid: false };
  }
  const cleaned = String(raw).replace(/[$,%\s,]/g, '').trim();
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return { value: null, invalid: true };
  return { value: n, invalid: false };
}

export function parseVelocitySpreadsheet(params: {
  filename: string;
  buffer: Buffer;
  existingPeriods?: string[];
}): VelocityUploadPreview {
  const { filename, buffer, existingPeriods = [] } = params;
  const ext = (filename.split('.').pop() || '').toLowerCase();

  const wb = XLSX.read(buffer, { type: 'buffer' });
  const firstSheet = wb.SheetNames[0];
  const sheet = wb.Sheets[firstSheet];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const headerKeys = rawRows.length > 0 ? Object.keys(rawRows[0]) : [];
  const recognizedColumns: string[] = [];
  const unrecognizedColumns: string[] = [];

  for (const h of headerKeys) {
    const norm = h.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    if (COLUMN_ALIASES[norm]) recognizedColumns.push(h);
    else unrecognizedColumns.push(h);
  }

  const seenPeriods = new Set<string>(existingPeriods.map((p) => p.trim().toLowerCase()));
  const duplicatePeriods: string[] = [];
  const rows: VelocityUploadRowPreview[] = [];

  rawRows.forEach((rawRow, idx) => {
    const record: VelocityPeriodRecord = { reportingPeriod: '' };
    const errors: string[] = [];
    const missingFields: string[] = [];

    for (const [colName, cellVal] of Object.entries(rawRow)) {
      const norm = colName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
      const targetKey = COLUMN_ALIASES[norm];
      if (!targetKey) continue;

      if (targetKey === 'reportingPeriod') {
        record.reportingPeriod = String(cellVal ?? '').trim();
        continue;
      }

      const parsed = parseCellNumber(cellVal);
      if (parsed.invalid) {
        errors.push(`Invalid number in "${colName}"`);
      } else if (parsed.value !== null && parsed.value < 0) {
        errors.push(`"${colName}" must be >= 0`);
      } else {
        (record as any)[targetKey] = parsed.value;
      }
    }

    if (!record.reportingPeriod) {
      errors.push('Missing reporting_period');
      missingFields.push('reporting_period');
    } else {
      const periodKey = record.reportingPeriod.toLowerCase();
      if (seenPeriods.has(periodKey)) {
        errors.push(`Duplicate reporting_period "${record.reportingPeriod}"`);
        duplicatePeriods.push(record.reportingPeriod);
      } else {
        seenPeriods.add(periodKey);
      }
    }

    if (record.winRatePct !== null && record.winRatePct !== undefined && record.winRatePct > 100) {
      errors.push('win_rate_pct must be <= 100');
    }
    if (record.avgSalesCycleDays !== null && record.avgSalesCycleDays !== undefined && record.avgSalesCycleDays < 1) {
      errors.push('avg_sales_cycle_days must be >= 1');
    }

    const numericKeys: Array<keyof VelocityPeriodRecord> = [
      'previousVisitors', 'currentVisitors', 'previousLeads', 'currentLeads',
      'previousMqls', 'currentMqls', 'previousSqls', 'currentSqls',
      'qualifiedOpportunities', 'winRatePct', 'avgDealValue', 'avgSalesCycleDays',
    ];
    for (const k of numericKeys) {
      if (record[k] === undefined || record[k] === null) missingFields.push(k);
    }

    rows.push({
      rowIndex: idx + 1,
      reportingPeriod: record.reportingPeriod || `Row ${idx + 1}`,
      valid: errors.length === 0,
      errors,
      missingFields,
      record,
    });
  });

  return {
    filename,
    fileFormat: ext,
    recognizedColumns,
    unrecognizedColumns,
    rows,
    duplicatePeriods: Array.from(new Set(duplicatePeriods)),
    validRowCount: rows.filter((r) => r.valid).length,
    invalidRowCount: rows.filter((r) => !r.valid).length,
  };
}

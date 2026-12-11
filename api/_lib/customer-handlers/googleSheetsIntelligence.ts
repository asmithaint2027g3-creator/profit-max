import { resolveCanonicalMetricDefinition } from './canonicalMetrics.js';
import {
  GoogleSheetBusinessCategory,
  parseSheetDate,
  saveGoogleSheetConnection,
  suggestMultiSheetMappings,
  syncGoogleSheetConnection,
} from './googleSheetsConnections.js';
import {
  extractSpreadsheetId,
  FetchLike,
  getGoogleSpreadsheetMetadata,
  previewGoogleSheetRange,
} from './googleSheetsOAuth.js';

export type InferredDataType = 'date' | 'currency' | 'number' | 'email' | 'url' | 'identifier' | 'text' | 'empty';
export type MappingConfidence = 'HIGH' | 'MEDIUM' | 'AMBIGUOUS' | 'NONE';

export interface ColumnProfile {
  header: string;
  inferredType: InferredDataType;
  nonEmptyCount: number;
  isEmptyColumn: boolean;
  isDuplicateHeader: boolean;
  sampleValues: string[];
}

export interface SemanticMappingDecision {
  sourceColumn: string;
  destinationKey: string; // canonical field or '__UNMAPPED__'
  confidence: MappingConfidence;
  inferredType: InferredDataType;
  reason: string;
  ambiguousCandidates?: string[];
  sampleValues: string[];
}

export interface DiscoveredTabAnalysis {
  sheetId: number | null;
  sheetTitle: string;
  rowCount: number;
  columnCount: number;
  category: GoogleSheetBusinessCategory | 'UNCLASSIFIED';
  categoryConfidence: 'HIGH' | 'MEDIUM' | 'LOW';
  categoryReason: string;
  columnProfiles: ColumnProfile[];
  mappings: SemanticMappingDecision[];
  recognizedFields: string[];
  unrecognizedColumns: string[];
  ambiguousColumns: Array<{ column: string; candidates: string[]; reason: string }>;
  warnings: string[];
}

export interface SpreadsheetDiscoveryReport {
  spreadsheetId: string;
  spreadsheetName: string;
  tabsDiscovered: number;
  classifiedTabsCount: number;
  detectedCategories: GoogleSheetBusinessCategory[];
  tabs: DiscoveredTabAnalysis[];
  warnings: string[];
}

const AMBIGUOUS_PATTERNS: Array<{ pattern: RegExp; candidates: string[]; reason: string }> = [
  {
    pattern: /^rate$/i,
    candidates: ['winRate', 'renewal_rate', 'bounce_rate'],
    reason: 'Column header "Rate" is ambiguous without context (Win Rate, Renewal Rate, or Bounce Rate).',
  },
  {
    pattern: /^value$/i,
    candidates: ['deal_value', 'totalRevenue', 'acv'],
    reason: 'Column header "Value" is ambiguous without context (Opportunity Value, Total Revenue, or ACV).',
  },
  {
    pattern: /^amount$/i,
    candidates: ['deal_value', 'totalRevenue', 'marketingSpend'],
    reason: 'Column header "Amount" is ambiguous without transaction/deal context.',
  },
  {
    pattern: /^count$/i,
    candidates: ['visitors', 'newLeads', 'opportunities', 'newCustomers'],
    reason: 'Column header "Count" is ambiguous without entity context.',
  },
];

const EXTRA_SEMANTIC_RULES: Array<{ test: RegExp; dest: string; reason: string; conf: 'HIGH' | 'MEDIUM' }> = [
  { test: /^(transaction_?date|order_?date|invoice_?date)$/i, dest: 'event_date', reason: 'Matched transaction date header', conf: 'HIGH' },
  { test: /^(purchase_?date|signup_?date|joined_?date)$/i, dest: 'event_date', reason: 'Matched customer/purchase date header', conf: 'HIGH' },
  { test: /^(received_?at|client_?timestamp|event_?timestamp)$/i, dest: 'event_date', reason: 'Matched event timestamp header', conf: 'HIGH' },
  { test: /^(deal_?amount|opportunity_?amount|pipeline_?amount)$/i, dest: 'deal_value', reason: 'Matched opportunity amount header', conf: 'HIGH' },
  { test: /^(deal_?stage|pipeline_?stage|stage_?name)$/i, dest: 'opportunity_stage', reason: 'Matched pipeline stage header', conf: 'HIGH' },
  { test: /^(revenue_?amount|total_?sales|gross_?revenue)$/i, dest: 'totalRevenue', reason: 'Matched revenue amount header', conf: 'HIGH' },
  { test: /^(campaign_?cost|ad_?cost|media_?spend)$/i, dest: 'marketingSpend', reason: 'Matched marketing spend header', conf: 'HIGH' },
  { test: /^(unique_?visitors|website_?visitors|users)$/i, dest: 'visitors', reason: 'Matched visitor count header', conf: 'HIGH' },
  { test: /^(visitor_?id|user_?id|session_?id)$/i, dest: 'external_record_id', reason: 'Matched unique visitor/session identifier', conf: 'MEDIUM' },
  { test: /^(page_?url|page_?path|landing_?url)$/i, dest: 'landing_page', reason: 'Matched landing page URL/path header', conf: 'HIGH' },
  { test: /^(sales_?rep|rep_?name|account_?executive|ae_?name)$/i, dest: 'owner_name', reason: 'Matched salesperson/owner header', conf: 'HIGH' },
  { test: /^(country|region|geo|territory)$/i, dest: 'country', reason: 'Matched region/country header', conf: 'HIGH' },
  { test: /^(product|product_?name|sku|plan_?name)$/i, dest: 'product_name', reason: 'Matched product/service header', conf: 'HIGH' },
];

export function profileColumns(headers: string[], rows: any[][]): ColumnProfile[] {
  const seenHeaders = new Set<string>();
  return headers.map((header, idx) => {
    const normH = header.trim().toLowerCase();
    const isDuplicateHeader = normH !== '' && seenHeaders.has(normH);
    if (normH) seenHeaders.add(normH);

    const rawVals = rows
      .map((r) => r[idx])
      .filter((v) => v !== null && v !== undefined && String(v).trim() !== '');
    const sampleValues = rawVals.slice(0, 3).map((v) => String(v).trim());

    if (rawVals.length === 0) {
      return { header, inferredType: 'empty', nonEmptyCount: 0, isEmptyColumn: true, isDuplicateHeader, sampleValues: [] };
    }

    const strs = rawVals.map((v) => String(v).trim());
    let inferredType: InferredDataType = 'text';

    if (strs.every((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s))) {
      inferredType = 'email';
    } else if (strs.every((s) => /^https?:\/\//i.test(s) || s.startsWith('/'))) {
      inferredType = 'url';
    } else if (
      strs.every((s) => parseSheetDate(s) !== null && (typeof rawVals[0] !== 'number' || (rawVals[0] > 20000 && rawVals[0] < 90000))) &&
      (normH.includes('date') || normH.includes('time') || normH.includes('created') || normH.includes('at') || strs.some((s) => /[-/]/.test(s)))
    ) {
      inferredType = 'date';
    } else if (strs.every((s) => /^[$€£₹]\s*-?[\d,]+(\.\d+)?$/.test(s))) {
      inferredType = 'currency';
    } else if (strs.every((s) => /^-?[\d,]+(\.\d+)?%?$/.test(s.replace(/[$€£₹,\s]/g, '')))) {
      inferredType = normH.includes('revenue') || normH.includes('spend') || normH.includes('cost') || normH.includes('amount') || normH.includes('price')
        ? 'currency'
        : 'number';
    } else if (normH.includes('id') || normH.endsWith('_key')) {
      inferredType = 'identifier';
    }

    return {
      header,
      inferredType,
      nonEmptyCount: rawVals.length,
      isEmptyColumn: false,
      isDuplicateHeader,
      sampleValues,
    };
  });
}

export function mapColumnsSemantically(
  headers: string[],
  rows: any[][],
  profiles: ColumnProfile[]
): SemanticMappingDecision[] {
  const baseSuggestions = suggestMultiSheetMappings(headers, rows);

  return headers.map((header, idx) => {
    const prof = profiles[idx];
    const clean = header.trim();

    if (!clean || prof.isEmptyColumn) {
      return {
        sourceColumn: header,
        destinationKey: '__UNMAPPED__',
        confidence: 'NONE',
        inferredType: prof.inferredType,
        reason: prof.isEmptyColumn ? 'Column has no non-empty sample rows.' : 'Blank header.',
        sampleValues: prof.sampleValues,
      };
    }

    // Check explicit ambiguous column headers first (never silently guess!)
    const ambig = AMBIGUOUS_PATTERNS.find((a) => a.pattern.test(clean));
    if (ambig) {
      return {
        sourceColumn: header,
        destinationKey: '__UNMAPPED__',
        confidence: 'AMBIGUOUS',
        inferredType: prof.inferredType,
        reason: ambig.reason,
        ambiguousCandidates: ambig.candidates,
        sampleValues: prof.sampleValues,
      };
    }

    // Check extended semantic rules (normalized to snake_case so spaces/hyphens match)
    const snake = clean.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    const rule = EXTRA_SEMANTIC_RULES.find((r) => r.test.test(snake) || r.test.test(clean));
    if (rule) {
      return {
        sourceColumn: header,
        destinationKey: rule.dest,
        confidence: rule.conf,
        inferredType: prof.inferredType,
        reason: rule.reason,
        sampleValues: prof.sampleValues,
      };
    }

    // Check base canonical/multi-sheet synonyms
    const base = baseSuggestions[idx];
    if (base && base.destinationKey !== '__UNMAPPED__') {
      return {
        sourceColumn: header,
        destinationKey: base.destinationKey,
        confidence: base.confidence === 'HIGH' ? 'HIGH' : 'MEDIUM',
        inferredType: prof.inferredType,
        reason: 'Matched canonical ProfitMachines business field synonym.',
        sampleValues: prof.sampleValues,
      };
    }

    const canonical = resolveCanonicalMetricDefinition(clean);
    if (canonical) {
      return {
        sourceColumn: header,
        destinationKey: canonical.canonicalKey,
        confidence: 'HIGH',
        inferredType: prof.inferredType,
        reason: `Matched canonical metric "${canonical.label}".`,
        sampleValues: prof.sampleValues,
      };
    }

    return {
      sourceColumn: header,
      destinationKey: '__UNMAPPED__',
      confidence: 'NONE',
      inferredType: prof.inferredType,
      reason: 'No unambiguous ProfitMachines canonical match.',
      sampleValues: prof.sampleValues,
    };
  });
}

export function classifyTabByContent(
  tabTitle: string,
  decisions: SemanticMappingDecision[]
): { category: GoogleSheetBusinessCategory | 'UNCLASSIFIED'; confidence: 'HIGH' | 'MEDIUM' | 'LOW'; reason: string } {
  const mappedKeys = new Set(decisions.filter((d) => d.destinationKey !== '__UNMAPPED__').map((d) => d.destinationKey));
  if (mappedKeys.size === 0) {
    return { category: 'UNCLASSIFIED', confidence: 'LOW', reason: 'No recognizable business fields detected in tab.' };
  }

  const scores: Record<GoogleSheetBusinessCategory, number> = {
    WEBSITE_TRAFFIC_DATA: 0,
    CRM_DATA: 0,
    MARKETING_DATA: 0,
    SALES_DATA: 0,
    CUSTOMER_DATA: 0,
    OTHER_BUSINESS_DATA: 0,
  };

  for (const k of mappedKeys) {
    if (['visitors', 'sessions', 'page_views', 'new_visitors', 'returning_visitors', 'organic_visitors', 'direct_visitors', 'referral_visitors', 'social_visitors', 'paid_visitors', 'landing_page', 'bounce_rate', 'avg_session_duration'].includes(k)) {
      scores.WEBSITE_TRAFFIC_DATA += 3;
    }
    if (['lead_name', 'email', 'lead_status', 'lead_created_date', 'deal_value', 'opportunity_stage', 'closing_date', 'account_name', 'lead_source'].includes(k)) {
      scores.CRM_DATA += 3;
    }
    if (['campaign_name', 'channel', 'marketingSpend', 'impressions', 'clicks', 'attributed_revenue', 'mqls', 'sqls'].includes(k)) {
      scores.MARKETING_DATA += 3;
    }
    if (['totalRevenue', 'grossMargin', 'opportunities', 'winRate', 'acv', 'cycleDays', 'salesSpend', 'operating_expenses', 'target_revenue', 'product_name'].includes(k)) {
      scores.SALES_DATA += 3;
    }
    if (['customer_name', 'newCustomers', 'active_customers', 'repeat_customers', 'arpaMonthly', 'monthlyChurn', 'renewal_rate', 'expansion_revenue'].includes(k)) {
      scores.CUSTOMER_DATA += 3;
    }
  }

  // Tie-break gently with tab title only when scores > 0
  const lowTitle = tabTitle.toLowerCase();
  if (lowTitle.includes('traffic') || lowTitle.includes('web') || lowTitle.includes('ga4')) scores.WEBSITE_TRAFFIC_DATA += 1;
  if (lowTitle.includes('crm') || lowTitle.includes('lead') || lowTitle.includes('deal')) scores.CRM_DATA += 1;
  if (lowTitle.includes('market') || lowTitle.includes('campaign') || lowTitle.includes('ad')) scores.MARKETING_DATA += 1;
  if (lowTitle.includes('sale') || lowTitle.includes('rev')) scores.SALES_DATA += 1;
  if (lowTitle.includes('cust') || lowTitle.includes('churn') || lowTitle.includes('retent')) scores.CUSTOMER_DATA += 1;

  const sorted = (Object.entries(scores) as Array<[GoogleSheetBusinessCategory, number]>).sort((a, b) => b[1] - a[1]);
  const [bestCat, bestScore] = sorted[0];
  if (bestScore === 0) {
    return { category: 'OTHER_BUSINESS_DATA', confidence: 'LOW', reason: 'Only metadata/generic fields detected.' };
  }
  return {
    category: bestCat,
    confidence: bestScore >= 6 ? 'HIGH' : 'MEDIUM',
    reason: `Classified by ${bestScore} content-signal points from mapped fields (${Array.from(mappedKeys).join(', ')}).`,
  };
}

export async function discoverAndAnalyzeSpreadsheet(params: {
  tenantId: string;
  spreadsheetId: string;
  fetchImpl?: FetchLike;
}): Promise<{ ok: true; report: SpreadsheetDiscoveryReport } | { ok: false; status: number; code: string; error: string }> {
  const cleanId = extractSpreadsheetId(params.spreadsheetId);
  const meta = await getGoogleSpreadsheetMetadata({
    tenantId: params.tenantId,
    spreadsheetId: cleanId,
    fetchImpl: params.fetchImpl,
  });
  if (!meta.ok) return meta;

  const tabsToInspect = meta.sheets.slice(0, 20);
  const globalWarnings: string[] = [];
  if (meta.sheets.length > 20) {
    globalWarnings.push(`Spreadsheet has ${meta.sheets.length} tabs; automatic discovery inspected the first 20 tabs.`);
  }

  const tabAnalyses: DiscoveredTabAnalysis[] = [];
  for (const sheet of tabsToInspect) {
    const preview = await previewGoogleSheetRange({
      tenantId: params.tenantId,
      spreadsheetId: meta.spreadsheetId,
      sheetTitle: sheet.title,
      range: 'A1:Z25',
      maxRows: 25,
      fetchImpl: params.fetchImpl,
    });
    if (!preview.ok) {
      tabAnalyses.push({
        sheetId: sheet.sheetId ?? null,
        sheetTitle: sheet.title,
        rowCount: sheet.rowCount,
        columnCount: sheet.columnCount,
        category: 'UNCLASSIFIED',
        categoryConfidence: 'LOW',
        categoryReason: `Failed to inspect tab: ${preview.error}`,
        columnProfiles: [],
        mappings: [],
        recognizedFields: [],
        unrecognizedColumns: [],
        ambiguousColumns: [],
        warnings: [preview.error],
      });
      continue;
    }

    const profiles = profileColumns(preview.headers, preview.rows);
    const mappings = mapColumnsSemantically(preview.headers, preview.rows, profiles);
    const classification = classifyTabByContent(sheet.title, mappings);

    const recognizedFields = mappings.filter((m) => m.destinationKey !== '__UNMAPPED__').map((m) => m.destinationKey);
    const unrecognizedColumns = mappings.filter((m) => m.confidence === 'NONE').map((m) => m.sourceColumn);
    const ambiguousColumns = mappings
      .filter((m) => m.confidence === 'AMBIGUOUS')
      .map((m) => ({
        column: m.sourceColumn,
        candidates: m.ambiguousCandidates || [],
        reason: m.reason,
      }));
    const warnings: string[] = [];
    if (profiles.some((p) => p.isDuplicateHeader)) {
      warnings.push('Duplicate column header(s) detected in this tab.');
    }
    if (ambiguousColumns.length > 0) {
      warnings.push(`${ambiguousColumns.length} ambiguous column(s) left unmapped for safety.`);
    }

    tabAnalyses.push({
      sheetId: sheet.sheetId ?? null,
      sheetTitle: sheet.title,
      rowCount: sheet.rowCount,
      columnCount: sheet.columnCount,
      category: classification.category,
      categoryConfidence: classification.confidence,
      categoryReason: classification.reason,
      columnProfiles: profiles,
      mappings,
      recognizedFields,
      unrecognizedColumns,
      ambiguousColumns,
      warnings,
    });
  }

  const detectedCategories = Array.from(
    new Set(
      tabAnalyses
        .map((t) => t.category)
        .filter((c): c is GoogleSheetBusinessCategory => c !== 'UNCLASSIFIED')
    )
  );

  return {
    ok: true,
    report: {
      spreadsheetId: meta.spreadsheetId,
      spreadsheetName: meta.title,
      tabsDiscovered: meta.sheets.length,
      classifiedTabsCount: tabAnalyses.filter((t) => t.category !== 'UNCLASSIFIED').length,
      detectedCategories,
      tabs: tabAnalyses,
      warnings: globalWarnings,
    },
  };
}

export async function autoConnectAndSyncSpreadsheet(params: {
  tenantId: string;
  spreadsheetId: string;
  reportingPeriod?: string;
  currency?: string;
  fetchImpl?: FetchLike;
}) {
  const discovery = await discoverAndAnalyzeSpreadsheet({
    tenantId: params.tenantId,
    spreadsheetId: params.spreadsheetId,
    fetchImpl: params.fetchImpl,
  });
  if (!discovery.ok) return discovery;

  const { report } = discovery;
  const syncedTabs: Array<{
    sheetTitle: string;
    category: GoogleSheetBusinessCategory;
    connectionId: string;
    recordsProcessed: number;
    recordsImported: number;
    recordsSkipped: number;
    recordsFailed: number;
    duplicateCount: number;
    truncated: boolean;
    warning?: string | null;
  }> = [];

  let totalProcessed = 0;
  let totalImported = 0;
  let totalSkipped = 0;
  let totalFailed = 0;
  const mergedMetrics: Record<string, number> = {};
  const syncWarnings: string[] = [...report.warnings];

  for (const tab of report.tabs) {
    if (tab.category === 'UNCLASSIFIED') continue;

    const columnMappings: Record<string, string> = {};
    for (const m of tab.mappings) {
      columnMappings[m.sourceColumn] = m.destinationKey;
    }

    const saved = await saveGoogleSheetConnection(params.tenantId, {
      connectionName: `${report.spreadsheetName} · ${tab.sheetTitle}`,
      spreadsheetId: report.spreadsheetId,
      spreadsheetName: report.spreadsheetName,
      sheetId: tab.sheetId,
      sheetTitle: tab.sheetTitle,
      sheetRange: 'A1:Z500',
      businessCategory: tab.category,
      columnMappings,
      syncSchedule: 'MANUAL',
    });

    const syncRes = await syncGoogleSheetConnection({
      tenantId: params.tenantId,
      connection: saved.connection,
      reportingPeriod: params.reportingPeriod,
      currency: params.currency,
      fetchImpl: params.fetchImpl,
    });

    if (syncRes.ok) {
      totalProcessed += syncRes.validation.recordsProcessed;
      totalImported += syncRes.validation.recordsValid;
      totalSkipped += syncRes.validation.recordsSkipped;
      totalFailed += syncRes.validation.recordsFailed;
      Object.assign(mergedMetrics, syncRes.mergedMetrics);
      if (syncRes.truncationWarning) syncWarnings.push(`${tab.sheetTitle}: ${syncRes.truncationWarning}`);
      syncedTabs.push({
        sheetTitle: tab.sheetTitle,
        category: tab.category,
        connectionId: saved.connection.id,
        recordsProcessed: syncRes.validation.recordsProcessed,
        recordsImported: syncRes.validation.recordsValid,
        recordsSkipped: syncRes.validation.recordsSkipped,
        recordsFailed: syncRes.validation.recordsFailed,
        duplicateCount: syncRes.validation.duplicateCount,
        truncated: syncRes.truncated,
        warning: syncRes.truncationWarning,
      });
    } else {
      syncWarnings.push(`${tab.sheetTitle}: ${syncRes.error}`);
    }
  }

  return {
    ok: true as const,
    discovery: report,
    syncedTabs,
    totals: {
      recordsProcessed: totalProcessed,
      recordsImported: totalImported,
      recordsSkipped: totalSkipped,
      recordsFailed: totalFailed,
    },
    mergedMetrics,
    warnings: syncWarnings,
    syncedAt: new Date().toISOString(),
  };
}

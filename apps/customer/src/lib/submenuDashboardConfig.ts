import { formatCurrencyValue } from './currency';
import { DomainFilterEvaluation } from './domainFilterEngine';
import type { ChartSeriesSpec, TableColumnSpec } from '../components/DomainDashboardWidgets';

export type DomainKey = 'crm' | 'marketing' | 'ads' | 'customer' | 'revenue' | 'insights';

export interface SubmenuEvalContext {
  evaluation: DomainFilterEvaluation;
  aaarrr?: any;
  currency: string;
}

export interface SubmenuKpiSpec {
  id: string;
  label: string;
  badge: 'PERIOD' | 'SNAPSHOT' | 'COHORT' | 'ESTIMATED' | 'INSIGHT';
  formula: string;
  sourceFields: string;
  notes?: string;
  missingHint?: string;
  metricRegistryId?: string;
  getValue: (ctx: SubmenuEvalContext) => string;
  getSub?: (ctx: SubmenuEvalContext) => string | undefined;
}

export interface SubmenuChartSpec {
  id: string;
  title: string;
  subtitle?: string;
  badge: string;
  type: 'bar' | 'line' | 'pie' | 'funnel';
  xKey?: string;
  series: ChartSeriesSpec[];
  emptyHint: string;
  getData: (ctx: SubmenuEvalContext) => Array<Record<string, any>>;
}

export interface SubmenuTableSpec {
  title: string;
  subtitle?: string;
  columns: TableColumnSpec[];
  emptyHint: string;
  getRows: (ctx: SubmenuEvalContext) => Array<Record<string, any>>;
}

export interface SubmenuDashboardSpec {
  routeId: string;
  domain: DomainKey;
  title: string;
  subtitle: string;
  kpis: SubmenuKpiSpec[];
  charts: SubmenuChartSpec[];
  table: SubmenuTableSpec;
  showTrafficWidget?: boolean;
}

function fmtNum(v: number | null | undefined, suffix = ''): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return 'Data not available';
  return `${v.toLocaleString()}${suffix}`;
}

function fmtCurr(v: number | null | undefined, currency: string, suffix = ''): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return 'Data not available';
  return `${formatCurrencyValue(v, currency)}${suffix}`;
}

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function sumField(rows: any[], key: string): number | null {
  const vals = rows.map((r) => numOrNull(r?.payload?.[key])).filter((v): v is number => v !== null);
  return vals.length > 0 ? vals.reduce((a, b) => a + b, 0) : null;
}

function groupCount(rows: any[], keyFn: (r: any) => string, valFn?: (r: any) => number) {
  const map = new Map<string, { name: string; count: number; value: number }>();
  for (const r of rows) {
    const k = keyFn(r);
    if (!k) continue;
    const cur = map.get(k) || { name: k, count: 0, value: 0 };
    cur.count += 1;
    cur.value += valFn ? valFn(r) : 0;
    map.set(k, cur);
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

function leadRowsOf(ctx: SubmenuEvalContext) {
  return ctx.evaluation.matchingEntities.filter((e) => e.entityType === 'leads');
}
function oppRowsOf(ctx: SubmenuEvalContext) {
  return ctx.evaluation.matchingEntities.filter((e) => e.entityType === 'opportunities');
}
function webRowsOf(ctx: SubmenuEvalContext) {
  return ctx.evaluation.matchingEntities.filter((e) => e.entityType === 'website_analytics');
}
function adRowsOf(ctx: SubmenuEvalContext) {
  return ctx.evaluation.matchingEntities.filter((e) => e.entityType === 'marketing_campaigns');
}
function customerRowsOf(ctx: SubmenuEvalContext) {
  return ctx.evaluation.matchingEntities.filter((e) => e.entityType === 'customers' || e.entityType === 'accounts');
}
function txRowsOf(ctx: SubmenuEvalContext) {
  return ctx.evaluation.matchingEntities.filter((e) => e.entityType === 'transactions' || e.entityType === 'invoices');
}

function buildLeadTableRows(ctx: SubmenuEvalContext) {
  return leadRowsOf(ctx).slice(0, 50).map((r) => {
    const p = r.payload || {};
    return {
      name: p.lead_name || p.source_metadata?.name || r.providerRecordId || '—',
      company: p.company || p.account_name || '—',
      source: p.lead_source || '—',
      status: p.lead_status || '—',
      owner: p.owner_name || p.salesperson || '—',
      created: p.lead_created_date || p.event_date || r.reportingPeriod || '—',
      activity: p.last_activity_date || '—',
    };
  });
}

function buildOppTableRows(ctx: SubmenuEvalContext) {
  return oppRowsOf(ctx).slice(0, 50).map((r) => {
    const p = r.payload || {};
    const amt = numOrNull(p.deal_value);
    return {
      deal: p.deal_name || p.lead_name || p.account_name || r.providerRecordId || '—',
      account: p.account_name || p.company || '—',
      amount: amt !== null ? formatCurrencyValue(amt, ctx.currency) : '—',
      stage: p.opportunity_stage || '—',
      owner: p.owner_name || p.salesperson || '—',
      prob: numOrNull(p.probability) !== null ? `${p.probability}%` : '—',
      closeDate: p.closing_date || p.expected_close_date || '—',
    };
  });
}

// ── Shared builders for CRM Lead Source rows ─────────────────────────────────
function buildSourceTableRows(ctx: SubmenuEvalContext) {
  const leads = leadRowsOf(ctx);
  const opps = oppRowsOf(ctx);
  const map = new Map<string, { source: string; leads: number; qualified: number; opps: number; won: number; rev: number }>();
  for (const r of leads) {
    const src = String(r.payload?.lead_source || 'Unspecified').trim();
    const cur = map.get(src) || { source: src, leads: 0, qualified: 0, opps: 0, won: 0, rev: 0 };
    cur.leads++;
    if (/qualif|sql|mql/i.test(String(r.payload?.lead_status || ''))) cur.qualified++;
    map.set(src, cur);
  }
  for (const r of opps) {
    const src = String(r.payload?.lead_source || 'Unspecified').trim();
    const cur = map.get(src) || { source: src, leads: 0, qualified: 0, opps: 0, won: 0, rev: 0 };
    cur.opps++;
    if (r.payload?.closed_status === 'won') {
      cur.won++;
      cur.rev += numOrNull(r.payload?.deal_value) ?? 0;
    }
    map.set(src, cur);
  }
  return Array.from(map.values())
    .sort((a, b) => b.leads + b.opps - (a.leads + a.opps))
    .map((x) => ({
      source: x.source,
      leads: x.leads,
      qualified: x.qualified,
      opps: x.opps,
      won: x.won,
      rev: x.rev > 0 ? formatCurrencyValue(x.rev, ctx.currency) : '—',
      convRate: x.leads > 0 ? `${((x.qualified / x.leads) * 100).toFixed(1)}%` : '—',
    }));
}

export const SUBMENU_DASHBOARDS: Record<string, SubmenuDashboardSpec> = {
  // ═══════════════════════════════════════════════════════════════════════════
  // B. CRM INTELLIGENCE (8 Independent Dashboards)
  // ═══════════════════════════════════════════════════════════════════════════
  'crm/lead-intelligence': {
    routeId: 'crm/lead-intelligence',
    domain: 'crm',
    title: 'Lead Intelligence',
    subtitle: 'Analyze lead volume, qualification status, ownership, and aging across the active reporting window.',
    kpis: [
      {
        id: 'total_leads', label: 'Total Leads', badge: 'PERIOD',
        formula: 'Count of active non-deleted lead records inside the selected reporting window.',
        sourceFields: 'leads.event_date / leads.lead_created_date',
        getValue: (c) => fmtNum(c.evaluation.crm.totalLeads),
      },
      {
        id: 'qualified_leads', label: 'Qualified Leads', badge: 'COHORT',
        formula: 'Count of leads with qualified / MQL / SQL status.',
        sourceFields: 'leads.lead_status',
        getValue: (c) => fmtNum(c.evaluation.crm.qualifiedLeads),
      },
      {
        id: 'unqualified_leads', label: 'Unqualified Leads', badge: 'PERIOD',
        formula: 'Count of leads whose status matches unqualified/disqualified/junk.',
        sourceFields: 'leads.lead_status',
        getValue: (c) => {
          const rows = leadRowsOf(c);
          if (rows.length === 0) return 'Data not available';
          return fmtNum(rows.filter((r) => /unqual|disqual|junk|bad/i.test(String(r.payload?.lead_status || ''))).length);
        },
      },
      {
        id: 'open_leads', label: 'Open Leads', badge: 'SNAPSHOT',
        formula: 'Leads not yet converted, lost, or disqualified.',
        sourceFields: 'leads.lead_status, leads.closed_status',
        getValue: (c) => {
          const rows = leadRowsOf(c);
          if (rows.length === 0) return 'Data not available';
          return fmtNum(rows.filter((r) => !/converted|won|lost|unqual|disqual/i.test(String(r.payload?.lead_status || ''))).length);
        },
      },
      {
        id: 'lead_qual_rate', label: 'Lead Qualification Rate', badge: 'COHORT',
        formula: 'Qualified Leads ÷ Eligible Leads × 100',
        sourceFields: 'leads.lead_status',
        getValue: (c) => fmtNum(c.evaluation.crm.leadConversionRate, '%'),
      },
      {
        id: 'avg_lead_age', label: 'Average Lead Age', badge: 'SNAPSHOT',
        formula: 'Mean days elapsed since lead creation date for open leads.',
        sourceFields: 'leads.lead_created_date',
        getValue: (c) => {
          const ages = c.evaluation.crm.dealAgingRows.map((d) => d.daysOpen).filter((v): v is number => v !== null);
          return ages.length > 0 ? `${Math.round(ages.reduce((a, b) => a + b, 0) / ages.length)} days` : 'Data not available';
        },
      },
    ],
    charts: [
      {
        id: 'lead_status_dist', title: 'Lead Status Distribution', subtitle: 'Breakdown by lead status', badge: 'Live Counts',
        type: 'bar', xKey: 'name',
        series: [{ key: 'count', label: 'Leads', color: '#4F46E5' }],
        emptyHint: 'Connect a CRM or import a Leads Google Sheet with lead_status values.',
        getData: (c) => groupCount(leadRowsOf(c), (r) => String(r.payload?.lead_status || '').trim()),
      },
      {
        id: 'lead_owner_perf', title: 'Lead Owner Performance', subtitle: 'Assigned leads per owner', badge: 'Owners',
        type: 'bar', xKey: 'name',
        series: [{ key: 'count', label: 'Leads', color: '#10B981' }],
        emptyHint: 'Requires owner_name or salesperson column on lead records.',
        getData: (c) => groupCount(leadRowsOf(c), (r) => String(r.payload?.owner_name || r.payload?.salesperson || '').trim()),
      },
    ],
    table: {
      title: 'Lead Records', subtitle: 'Lead Name, Company, Source, Status, Owner, Created Date, Last Activity',
      columns: [
        { key: 'name', label: 'Lead Name' },
        { key: 'company', label: 'Company' },
        { key: 'source', label: 'Source' },
        { key: 'status', label: 'Status' },
        { key: 'owner', label: 'Owner' },
        { key: 'created', label: 'Created Date' },
        { key: 'activity', label: 'Last Activity' },
      ],
      emptyHint: 'No lead records match the selected date window and filters.',
      getRows: buildLeadTableRows,
    },
  },

  'crm/lead-sources': {
    routeId: 'crm/lead-sources',
    domain: 'crm',
    title: 'Lead Sources',
    subtitle: 'Compare lead volume, qualification rates, and attributed won revenue across acquisition sources.',
    kpis: [
      {
        id: 'sources_count', label: 'Active Lead Sources', badge: 'PERIOD',
        formula: 'Distinct lead_source values in matching CRM records.',
        sourceFields: 'leads.lead_source, opportunities.lead_source',
        getValue: (c) => {
          const rows = buildSourceTableRows(c);
          return rows.length > 0 ? String(rows.length) : 'Data not available';
        },
      },
      {
        id: 'top_source_leads', label: 'Total Attributed Leads', badge: 'PERIOD',
        formula: 'Sum of leads grouped by lead_source.',
        sourceFields: 'leads.lead_source',
        getValue: (c) => fmtNum(c.evaluation.crm.totalLeads),
      },
      {
        id: 'qualified_by_src', label: 'Qualified Leads (All Sources)', badge: 'COHORT',
        formula: 'Total qualified leads across tracked sources.',
        sourceFields: 'leads.lead_status, leads.lead_source',
        getValue: (c) => fmtNum(c.evaluation.crm.qualifiedLeads),
      },
      {
        id: 'src_conv_rate', label: 'Blended Qualification Rate', badge: 'COHORT',
        formula: 'Qualified Leads ÷ Total Leads × 100',
        sourceFields: 'leads.lead_status',
        getValue: (c) => fmtNum(c.evaluation.crm.leadConversionRate, '%'),
      },
    ],
    charts: [
      {
        id: 'src_dist', title: 'Lead Source Distribution', subtitle: 'Share of leads by source', badge: 'Attribution',
        type: 'pie', xKey: 'source',
        series: [{ key: 'leads', label: 'Leads' }],
        emptyHint: 'Import CRM or Google Sheets records containing a lead_source column.',
        getData: (c) => c.evaluation.crm.leadSourcePerformance.map((r) => ({ source: r.source, leads: r.leads })),
      },
      {
        id: 'src_val', title: 'Attributed Value by Source', subtitle: 'Pipeline/deal value per lead source', badge: 'Value',
        type: 'bar', xKey: 'source',
        series: [{ key: 'value', label: 'Deal Value', color: '#6366F1', isCurrency: true }],
        emptyHint: 'Requires lead_source and deal_value on CRM opportunity records.',
        getData: (c) => c.evaluation.crm.leadSourcePerformance,
      },
    ],
    table: {
      title: 'Lead Source Performance',
      columns: [
        { key: 'source', label: 'Source' },
        { key: 'leads', label: 'Total Leads', align: 'right' },
        { key: 'qualified', label: 'Qualified Leads', align: 'right' },
        { key: 'convRate', label: 'Qual. Rate', align: 'right' },
        { key: 'opps', label: 'Opportunities', align: 'right' },
        { key: 'won', label: 'Won Deals', align: 'right' },
        { key: 'rev', label: 'Attributed Revenue', align: 'right' },
      ],
      emptyHint: 'No lead source attribution data available in the selected window.',
      getRows: buildSourceTableRows,
    },
  },

  'crm/lead-conversion': {
    routeId: 'crm/lead-conversion',
    domain: 'crm',
    title: 'Lead Conversion',
    subtitle: 'Track funnel progression from Lead to Qualified, Opportunity, and Closed Won deals.',
    kpis: [
      {
        id: 'l2q', label: 'Lead-to-Qualified Rate', badge: 'COHORT',
        formula: 'Qualified Leads ÷ Total Leads × 100',
        sourceFields: 'leads.lead_status',
        getValue: (c) => fmtNum(c.evaluation.crm.leadConversionRate, '%'),
      },
      {
        id: 'q2o', label: 'Qualified-to-Opportunity Rate', badge: 'COHORT',
        formula: 'Open/Total Opportunities ÷ Qualified Leads × 100',
        sourceFields: 'opportunities, leads.lead_status',
        getValue: (c) => {
          const q = c.evaluation.crm.qualifiedLeads;
          const o = c.evaluation.crm.openOpportunities;
          return q && q > 0 && o !== null ? `${((o / q) * 100).toFixed(1)}%` : 'Data not available';
        },
      },
      {
        id: 'l2w', label: 'Lead-to-Won Rate', badge: 'COHORT',
        formula: 'Won Deals ÷ Total Leads × 100',
        sourceFields: 'opportunities.closed_status, leads',
        getValue: (c) => {
          const l = c.evaluation.crm.totalLeads;
          const w = c.evaluation.crm.wonDeals;
          return l && l > 0 && w !== null ? `${((w / l) * 100).toFixed(1)}%` : 'Data not available';
        },
      },
      {
        id: 'avg_cycle', label: 'Avg Conversion Cycle', badge: 'COHORT',
        formula: 'Mean days from opportunity/lead creation to close.',
        sourceFields: 'cycleDays (manual/CRM)',
        getValue: (c) => fmtNum(c.evaluation.crm.avgSalesCycle, ' days'),
      },
    ],
    charts: [
      {
        id: 'lead_funnel', title: 'Lead Conversion Funnel', subtitle: 'Leads → Qualified → Opportunities → Won', badge: 'Funnel',
        type: 'funnel', xKey: 'stage',
        series: [{ key: 'value', label: 'Count' }],
        emptyHint: 'Connect CRM or velocity records to compute conversion funnel counts.',
        getData: (c) => {
          const { totalLeads, qualifiedLeads, openOpportunities, wonDeals } = c.evaluation.crm;
          if ([totalLeads, qualifiedLeads, openOpportunities, wonDeals].every((v) => v === null)) return [];
          return [
            { stage: 'Leads', value: totalLeads },
            { stage: 'Qualified', value: qualifiedLeads },
            { stage: 'Opportunities', value: openOpportunities },
            { stage: 'Won Deals', value: wonDeals },
          ];
        },
      },
      {
        id: 'conv_by_source', title: 'Qualification by Source', subtitle: 'Total vs qualified leads by source', badge: 'Sources',
        type: 'bar', xKey: 'source',
        series: [
          { key: 'leads', label: 'Total Leads', color: '#4F46E5' },
          { key: 'qualified', label: 'Qualified', color: '#10B981' },
        ],
        emptyHint: 'Requires lead_source and lead_status fields.',
        getData: (c) => buildSourceTableRows(c),
      },
    ],
    table: {
      title: 'Conversion Cohort Breakdown by Source',
      columns: [
        { key: 'source', label: 'Source' },
        { key: 'leads', label: 'Leads', align: 'right' },
        { key: 'qualified', label: 'Qualified', align: 'right' },
        { key: 'convRate', label: 'L→Q Rate', align: 'right' },
        { key: 'won', label: 'Won Deals', align: 'right' },
      ],
      emptyHint: 'No conversion records available for this window.',
      getRows: buildSourceTableRows,
    },
  },

  'crm/pipeline-management': {
    routeId: 'crm/pipeline-management',
    domain: 'crm',
    title: 'Pipeline Management',
    subtitle: 'Monitor active pipeline coverage, deal aging, stalled opportunities, and stage distribution.',
    kpis: [
      {
        id: 'open_opps', label: 'Open Opportunities', badge: 'SNAPSHOT',
        formula: 'Count of non-closed opportunities.',
        sourceFields: 'opportunities.closed_status',
        getValue: (c) => fmtNum(c.evaluation.crm.openOpportunities),
      },
      {
        id: 'open_pipe_val', label: 'Open Pipeline Value', badge: 'SNAPSHOT',
        formula: 'Sum of deal_value across open opportunities.',
        sourceFields: 'opportunities.deal_value',
        metricRegistryId: 'pipeline_value',
        getValue: (c) => fmtCurr(c.evaluation.crm.openPipelineValue, c.currency),
      },
      {
        id: 'weighted_pipe', label: 'Weighted Pipeline Value', badge: 'ESTIMATED',
        formula: 'Sum of (deal_value × probability / 100) for open deals.',
        sourceFields: 'opportunities.deal_value, opportunities.probability',
        getValue: (c) => {
          const open = oppRowsOf(c).filter((r) => r.payload?.closed_status !== 'won' && r.payload?.closed_status !== 'lost');
          const weighted = open
            .map((r) => {
              const v = numOrNull(r.payload?.deal_value);
              const p = numOrNull(r.payload?.probability);
              return v !== null && p !== null ? v * (p / 100) : null;
            })
            .filter((v): v is number => v !== null);
          return weighted.length > 0 ? fmtCurr(Math.round(weighted.reduce((a, b) => a + b, 0)), c.currency) : 'Data not available';
        },
      },
      {
        id: 'stalled_opps', label: 'Stalled Opportunities (>30d)', badge: 'SNAPSHOT',
        formula: 'Open deals aged more than 30 days without closure.',
        sourceFields: 'opportunities.created_at / event_date',
        getValue: (c) => {
          const rows = c.evaluation.crm.dealAgingRows;
          return rows.length > 0 ? String(rows.filter((d) => d.stalled).length) : 'Data not available';
        },
      },
      {
        id: 'pipe_coverage', label: 'Pipeline Coverage', badge: 'SNAPSHOT',
        formula: 'Open Pipeline Value ÷ Period Recognized Revenue',
        sourceFields: 'opportunities.deal_value, totalRevenue',
        getValue: (c) => (c.evaluation.crm.pipelineCoverage !== null ? `${c.evaluation.crm.pipelineCoverage}x` : 'Data not available'),
      },
    ],
    charts: [
      {
        id: 'pipe_stage', title: 'Pipeline by Stage', subtitle: 'Deal count and value per CRM stage', badge: 'Stages',
        type: 'bar', xKey: 'name',
        series: [
          { key: 'count', label: 'Deals', color: '#4F46E5' },
          { key: 'value', label: 'Value', color: '#10B981', isCurrency: true },
        ],
        emptyHint: 'Requires opportunity_stage and deal_value records.',
        getData: (c) => c.evaluation.crm.stageDistribution,
      },
      {
        id: 'deal_aging', title: 'Deal Aging Overview', subtitle: 'Open days per active deal', badge: 'Aging',
        type: 'bar', xKey: 'name',
        series: [{ key: 'daysOpen', label: 'Days Open', color: '#F59E0B' }],
        emptyHint: 'Requires open opportunity creation dates.',
        getData: (c) => c.evaluation.crm.dealAgingRows.filter((d) => d.daysOpen !== null).slice(0, 12),
      },
    ],
    table: {
      title: 'Active Pipeline Opportunities',
      columns: [
        { key: 'deal', label: 'Deal' },
        { key: 'account', label: 'Account' },
        { key: 'amount', label: 'Amount', align: 'right' },
        { key: 'stage', label: 'Stage' },
        { key: 'owner', label: 'Owner' },
        { key: 'prob', label: 'Probability', align: 'right' },
        { key: 'closeDate', label: 'Expected Close' },
      ],
      emptyHint: 'No active CRM opportunities found for this window.',
      getRows: buildOppTableRows,
    },
  },

  'crm/deal-opportunity-analysis': {
    routeId: 'crm/deal-opportunity-analysis',
    domain: 'crm',
    title: 'Deal & Opportunity Analysis',
    subtitle: 'Examine deal sizing, largest opportunities, owner performance, and open vs. closed values.',
    kpis: [
      {
        id: 'total_opps', label: 'Total Opportunities', badge: 'PERIOD',
        formula: 'Count of opportunity records in window.',
        sourceFields: 'opportunities',
        getValue: (c) => {
          const rows = oppRowsOf(c);
          return rows.length > 0 ? String(rows.length) : fmtNum(c.evaluation.crm.openOpportunities);
        },
      },
      {
        id: 'avg_deal_val', label: 'Average Deal Value', badge: 'COHORT',
        formula: 'Mean deal_value across CRM opportunities (or ACV).',
        sourceFields: 'opportunities.deal_value',
        getValue: (c) => fmtCurr(c.evaluation.crm.avgDealValue, c.currency),
      },
      {
        id: 'largest_deal', label: 'Largest Deal', badge: 'SNAPSHOT',
        formula: 'Maximum deal_value among matching opportunities.',
        sourceFields: 'opportunities.deal_value',
        getValue: (c) => {
          const vals = oppRowsOf(c).map((r) => numOrNull(r.payload?.deal_value)).filter((v): v is number => v !== null);
          return vals.length > 0 ? fmtCurr(Math.max(...vals), c.currency) : 'Data not available';
        },
      },
      {
        id: 'won_deal_val', label: 'Won Deal Value', badge: 'PERIOD',
        formula: 'Sum of deal_value where closed_status = won.',
        sourceFields: 'opportunities.deal_value, closed_status',
        getValue: (c) => {
          const won = oppRowsOf(c).filter((r) => r.payload?.closed_status === 'won');
          const sum = sumField(won, 'deal_value');
          return fmtCurr(sum, c.currency);
        },
      },
      {
        id: 'lost_deal_val', label: 'Lost Deal Value', badge: 'PERIOD',
        formula: 'Sum of deal_value where closed_status = lost.',
        sourceFields: 'opportunities.deal_value, closed_status',
        getValue: (c) => {
          const lost = oppRowsOf(c).filter((r) => r.payload?.closed_status === 'lost');
          const sum = sumField(lost, 'deal_value');
          return fmtCurr(sum, c.currency);
        },
      },
    ],
    charts: [
      {
        id: 'deal_stage_chart', title: 'Deal Stage Distribution', subtitle: 'Value by stage', badge: 'Stages',
        type: 'pie', xKey: 'name',
        series: [{ key: 'value', label: 'Value', isCurrency: true }],
        emptyHint: 'Requires opportunity stage & deal value fields.',
        getData: (c) => c.evaluation.crm.stageDistribution,
      },
      {
        id: 'owner_opp_chart', title: 'Opportunity Owner Performance', subtitle: 'Total deal value per salesperson', badge: 'Owners',
        type: 'bar', xKey: 'owner',
        series: [
          { key: 'value', label: 'Pipeline Value', color: '#4F46E5', isCurrency: true },
          { key: 'won', label: 'Won Deals', color: '#10B981' },
        ],
        emptyHint: 'Requires owner_name/salesperson on opportunity records.',
        getData: (c) => c.evaluation.crm.salespersonPerformance,
      },
    ],
    table: {
      title: 'Opportunity Ledger',
      columns: [
        { key: 'deal', label: 'Opportunity' },
        { key: 'account', label: 'Account' },
        { key: 'amount', label: 'Amount', align: 'right' },
        { key: 'stage', label: 'Stage' },
        { key: 'owner', label: 'Owner' },
        { key: 'prob', label: 'Probability', align: 'right' },
        { key: 'closeDate', label: 'Expected Close' },
      ],
      emptyHint: 'No opportunity records found.',
      getRows: buildOppTableRows,
    },
  },

  'crm/sales-velocity': {
    routeId: 'crm/sales-velocity',
    domain: 'crm',
    title: 'Sales Velocity',
    subtitle: 'Measure revenue generation speed using Opportunities × Average Deal Value × Win Rate ÷ Sales Cycle.',
    kpis: [
      {
        id: 'sales_velocity', label: 'Sales Velocity', badge: 'COHORT',
        formula: '(Opportunities × Average Deal Value × (Win Rate / 100)) ÷ Average Sales Cycle',
        sourceFields: 'openOpportunities, avgDealValue, winRate, avgSalesCycle',
        getValue: (c) => fmtCurr(c.evaluation.crm.salesVelocity, c.currency, '/day'),
      },
      {
        id: 'vel_opps', label: 'Opportunity Count', badge: 'SNAPSHOT',
        formula: 'Open qualified opportunities used in velocity equation.',
        sourceFields: 'opportunities.closed_status',
        getValue: (c) => fmtNum(c.evaluation.crm.openOpportunities),
      },
      {
        id: 'vel_acv', label: 'Average Deal Value', badge: 'COHORT',
        formula: 'Mean deal value / ACV.',
        sourceFields: 'opportunities.deal_value / acv',
        getValue: (c) => fmtCurr(c.evaluation.crm.avgDealValue, c.currency),
      },
      {
        id: 'vel_win', label: 'Win Rate', badge: 'COHORT',
        formula: 'Won Deals ÷ (Won Deals + Lost Deals) × 100',
        sourceFields: 'opportunities.closed_status',
        metricRegistryId: 'win_rate',
        getValue: (c) => fmtNum(c.evaluation.crm.winRate, '%'),
      },
      {
        id: 'vel_cycle', label: 'Average Sales Cycle', badge: 'COHORT',
        formula: 'Average days from opportunity creation to close.',
        sourceFields: 'cycleDays',
        getValue: (c) => fmtNum(c.evaluation.crm.avgSalesCycle, ' days'),
      },
    ],
    charts: [
      {
        id: 'vel_owner', title: 'Deal Value & Wins by Owner', subtitle: 'Owner contribution to sales velocity', badge: 'Team',
        type: 'bar', xKey: 'owner',
        series: [
          { key: 'deals', label: 'Deals', color: '#4F46E5' },
          { key: 'won', label: 'Won', color: '#10B981' },
        ],
        emptyHint: 'Requires owner_name/salesperson columns.',
        getData: (c) => c.evaluation.crm.salespersonPerformance,
      },
      {
        id: 'vel_stage', title: 'Stage Volume Profile', subtitle: 'Opportunities currently in each stage', badge: 'Stages',
        type: 'bar', xKey: 'name',
        series: [{ key: 'count', label: 'Opportunities', color: '#6366F1' }],
        emptyHint: 'Requires opportunity stage records.',
        getData: (c) => c.evaluation.crm.stageDistribution,
      },
    ],
    table: {
      title: 'Salesperson Velocity Inputs',
      columns: [
        { key: 'owner', label: 'Owner' },
        { key: 'deals', label: 'Deals', align: 'right' },
        { key: 'won', label: 'Won', align: 'right' },
        { key: 'value', label: 'Total Value', align: 'right' },
      ],
      emptyHint: 'No salesperson records available.',
      getRows: (c) =>
        c.evaluation.crm.salespersonPerformance.map((r) => ({
          owner: r.owner,
          deals: r.deals,
          won: r.won,
          value: formatCurrencyValue(r.value, c.currency),
        })),
    },
  },

  'crm/win-loss-analysis': {
    routeId: 'crm/win-loss-analysis',
    domain: 'crm',
    title: 'Win/Loss Analysis',
    subtitle: 'Compare closed-won vs closed-lost outcomes, win/loss rates, and owner conversion performance.',
    kpis: [
      {
        id: 'won_deals', label: 'Won Deals', badge: 'PERIOD',
        formula: 'Count of opportunities with closed_status = won.',
        sourceFields: 'opportunities.closed_status',
        getValue: (c) => fmtNum(c.evaluation.crm.wonDeals),
      },
      {
        id: 'lost_deals', label: 'Lost Deals', badge: 'PERIOD',
        formula: 'Count of opportunities with closed_status = lost.',
        sourceFields: 'opportunities.closed_status',
        getValue: (c) => fmtNum(c.evaluation.crm.lostDeals),
      },
      {
        id: 'win_rate', label: 'Win Rate', badge: 'COHORT',
        formula: 'Won Deals ÷ (Won Deals + Lost Deals) × 100',
        sourceFields: 'opportunities.closed_status',
        metricRegistryId: 'win_rate',
        getValue: (c) => fmtNum(c.evaluation.crm.winRate, '%'),
      },
      {
        id: 'loss_rate', label: 'Loss Rate', badge: 'COHORT',
        formula: '100 − Win Rate',
        sourceFields: 'opportunities.closed_status',
        getValue: (c) => fmtNum(c.evaluation.crm.lossRate, '%'),
      },
      {
        id: 'avg_won', label: 'Average Won Deal Value', badge: 'COHORT',
        formula: 'Mean deal_value of won opportunities.',
        sourceFields: 'opportunities.deal_value, closed_status',
        getValue: (c) => {
          const won = oppRowsOf(c).filter((r) => r.payload?.closed_status === 'won');
          const sum = sumField(won, 'deal_value');
          return sum !== null && won.length > 0 ? fmtCurr(Math.round(sum / won.length), c.currency) : 'Data not available';
        },
      },
    ],
    charts: [
      {
        id: 'won_vs_lost', title: 'Won vs Lost Comparison', subtitle: 'Closed deal counts', badge: 'Outcomes',
        type: 'pie', xKey: 'name',
        series: [{ key: 'value', label: 'Deals' }],
        emptyHint: 'Requires closed_status (won/lost) on CRM opportunities.',
        getData: (c) => {
          const { wonDeals, lostDeals } = c.evaluation.crm;
          if (wonDeals === null && lostDeals === null) return [];
          return [
            { name: 'Won', value: wonDeals ?? 0 },
            { name: 'Lost', value: lostDeals ?? 0 },
          ];
        },
      },
      {
        id: 'win_by_owner', title: 'Wins by Salesperson', subtitle: 'Won deals per rep', badge: 'Team',
        type: 'bar', xKey: 'owner',
        series: [{ key: 'won', label: 'Won Deals', color: '#10B981' }],
        emptyHint: 'Requires owner_name and closed_status fields.',
        getData: (c) => c.evaluation.crm.salespersonPerformance,
      },
    ],
    table: {
      title: 'Salesperson Win/Loss Breakdown',
      columns: [
        { key: 'owner', label: 'Salesperson' },
        { key: 'deals', label: 'Total Deals', align: 'right' },
        { key: 'won', label: 'Won', align: 'right' },
        { key: 'value', label: 'Value', align: 'right' },
      ],
      emptyHint: 'No closed deal records available.',
      getRows: (c) =>
        c.evaluation.crm.salespersonPerformance.map((r) => ({
          owner: r.owner,
          deals: r.deals,
          won: r.won,
          value: formatCurrencyValue(r.value, c.currency),
        })),
    },
  },

  'crm/sales-forecasting': {
    routeId: 'crm/sales-forecasting',
    domain: 'crm',
    title: 'Sales Forecasting',
    subtitle: 'Project expected closing revenue from open pipeline and stage probabilities.',
    kpis: [
      {
        id: 'open_pipe_fc', label: 'Open Pipeline', badge: 'SNAPSHOT',
        formula: 'Sum of deal_value across open opportunities.',
        sourceFields: 'opportunities.deal_value',
        getValue: (c) => fmtCurr(c.evaluation.crm.openPipelineValue, c.currency),
      },
      {
        id: 'weighted_fc', label: 'Weighted Pipeline Forecast', badge: 'ESTIMATED',
        formula: 'Sum of deal_value × (probability ÷ 100) for open deals.',
        sourceFields: 'opportunities.deal_value, opportunities.probability',
        getValue: (c) => {
          const open = oppRowsOf(c).filter((r) => r.payload?.closed_status !== 'won' && r.payload?.closed_status !== 'lost');
          const vals = open
            .map((r) => {
              const v = numOrNull(r.payload?.deal_value);
              const p = numOrNull(r.payload?.probability);
              return v !== null && p !== null ? v * (p / 100) : null;
            })
            .filter((v): v is number => v !== null);
          return vals.length > 0 ? fmtCurr(Math.round(vals.reduce((a, b) => a + b, 0)), c.currency) : 'Data not available';
        },
      },
      {
        id: 'commit_fc', label: 'Commit Forecast (≥70% Prob)', badge: 'ESTIMATED',
        formula: 'Sum of open deal_value where probability ≥ 70%.',
        sourceFields: 'opportunities.deal_value, opportunities.probability',
        getValue: (c) => {
          const open = oppRowsOf(c).filter((r) => r.payload?.closed_status !== 'won' && r.payload?.closed_status !== 'lost' && (numOrNull(r.payload?.probability) ?? 0) >= 70);
          return open.length > 0 ? fmtCurr(sumField(open, 'deal_value'), c.currency) : 'Data not available';
        },
      },
      {
        id: 'rev_actual', label: 'Recognized Revenue (Actual)', badge: 'PERIOD',
        formula: 'Confirmed period revenue.',
        sourceFields: 'totalRevenue',
        getValue: (c) => fmtCurr(c.evaluation.analytics.current.totalRevenue, c.currency),
      },
    ],
    charts: [
      {
        id: 'fc_stage', title: 'Pipeline Forecast by Stage', subtitle: 'Value distributed across CRM stages', badge: 'Stages',
        type: 'bar', xKey: 'name',
        series: [{ key: 'value', label: 'Value', color: '#4F46E5', isCurrency: true }],
        emptyHint: 'Requires opportunity stage and deal_value records.',
        getData: (c) => c.evaluation.crm.stageDistribution,
      },
      {
        id: 'fc_trend', title: 'Actual Revenue Trend', subtitle: 'Multi-period revenue baseline', badge: 'History',
        type: 'line', xKey: 'period',
        series: [{ key: 'revenue', label: 'Revenue', color: '#10B981', isCurrency: true }],
        emptyHint: 'Add 2+ reporting periods to compare historical trend.',
        getData: (c) => c.evaluation.analytics.revenueTrendSeries,
      },
    ],
    table: {
      title: 'Forecastable Open Opportunities',
      columns: [
        { key: 'deal', label: 'Deal' },
        { key: 'account', label: 'Account' },
        { key: 'amount', label: 'Amount', align: 'right' },
        { key: 'stage', label: 'Stage' },
        { key: 'prob', label: 'Probability', align: 'right' },
        { key: 'closeDate', label: 'Expected Close' },
      ],
      emptyHint: 'No open opportunities available for forecasting.',
      getRows: buildOppTableRows,
    },
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // C. MARKETING INTELLIGENCE (6 Independent Dashboards)
  // ═══════════════════════════════════════════════════════════════════════════
  'marketing/traffic-overview': {
    routeId: 'marketing/traffic-overview',
    domain: 'marketing',
    title: 'Traffic Overview',
    subtitle: 'Monitor website visitors, sessions, page views, and channel acquisition across your site.',
    showTrafficWidget: true,
    kpis: [
      { id: 'mkt_vis', label: 'Unique Visitors', badge: 'PERIOD', formula: 'Sum of unique website visitors in window.', sourceFields: 'website_analytics.visitors', getValue: (c) => fmtNum(c.evaluation.analytics.current.visitors) },
      { id: 'mkt_ses', label: 'Sessions', badge: 'PERIOD', formula: 'Sum of sessions recorded.', sourceFields: 'website_analytics.sessions', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'sessions')) },
      { id: 'mkt_pv', label: 'Page Views', badge: 'PERIOD', formula: 'Sum of page_views recorded.', sourceFields: 'website_analytics.page_views', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'page_views')) },
      { id: 'mkt_new', label: 'New Visitors', badge: 'PERIOD', formula: 'Sum of new_visitors.', sourceFields: 'website_analytics.new_visitors', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'new_visitors')) },
      { id: 'mkt_ret', label: 'Returning Visitors', badge: 'PERIOD', formula: 'Sum of returning_visitors.', sourceFields: 'website_analytics.returning_visitors', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'returning_visitors')) },
    ],
    charts: [
      {
        id: 'mkt_ch', title: 'Traffic by Channel', subtitle: 'Organic, Direct, Referral, Social, Paid', badge: 'Channels',
        type: 'pie', xKey: 'channel',
        series: [{ key: 'value', label: 'Visitors' }],
        emptyHint: 'Connect a Website Traffic Google Sheet with channel columns.',
        getData: (c) => {
          const rows = webRowsOf(c);
          const list = [
            { channel: 'Organic', value: sumField(rows, 'organic_visitors') ?? 0 },
            { channel: 'Direct', value: sumField(rows, 'direct_visitors') ?? 0 },
            { channel: 'Referral', value: sumField(rows, 'referral_visitors') ?? 0 },
            { channel: 'Social', value: sumField(rows, 'social_visitors') ?? 0 },
            { channel: 'Paid', value: sumField(rows, 'paid_visitors') ?? 0 },
          ].filter((x) => x.value > 0);
          return list;
        },
      },
      {
        id: 'mkt_dev', title: 'Traffic by Device', subtitle: 'Desktop, Mobile, Tablet breakdown', badge: 'Devices',
        type: 'bar', xKey: 'name',
        series: [{ key: 'count', label: 'Records', color: '#6366F1' }],
        emptyHint: 'Requires device column in website_analytics records.',
        getData: (c) => groupCount(webRowsOf(c), (r) => String(r.payload?.device || '').trim()),
      },
    ],
    table: {
      title: 'Website Traffic Records',
      columns: [
        { key: 'date', label: 'Date / Period' },
        { key: 'visitors', label: 'Visitors', align: 'right' },
        { key: 'sessions', label: 'Sessions', align: 'right' },
        { key: 'pageViews', label: 'Page Views', align: 'right' },
        { key: 'landing', label: 'Landing Page' },
      ],
      emptyHint: 'No website analytics records match the active filter.',
      getRows: (c) =>
        webRowsOf(c).slice(0, 50).map((r) => ({
          date: r.payload?.event_date || r.reportingPeriod || '—',
          visitors: r.payload?.visitors ?? '—',
          sessions: r.payload?.sessions ?? '—',
          pageViews: r.payload?.page_views ?? '—',
          landing: r.payload?.landing_page || '—',
        })),
    },
  },

  'marketing/website-analytics': {
    routeId: 'marketing/website-analytics',
    domain: 'marketing',
    title: 'Website Analytics',
    subtitle: 'Track sessions, page views, bounce rate, engagement, and device performance.',
    showTrafficWidget: true,
    kpis: [
      { id: 'wa_ses', label: 'Sessions', badge: 'PERIOD', formula: 'Sum of sessions.', sourceFields: 'website_analytics.sessions', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'sessions')) },
      { id: 'wa_pv', label: 'Page Views', badge: 'PERIOD', formula: 'Sum of page_views.', sourceFields: 'website_analytics.page_views', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'page_views')) },
      {
        id: 'wa_pps', label: 'Pages per Session', badge: 'COHORT',
        formula: 'Total Page Views ÷ Total Sessions',
        sourceFields: 'page_views, sessions',
        getValue: (c) => {
          const pv = sumField(webRowsOf(c), 'page_views');
          const s = sumField(webRowsOf(c), 'sessions');
          return pv !== null && s !== null && s > 0 ? (pv / s).toFixed(2) : 'Data not available';
        },
      },
      { id: 'wa_vis', label: 'Website Visitors', badge: 'PERIOD', formula: 'Total visitors.', sourceFields: 'website_analytics.visitors', getValue: (c) => fmtNum(c.evaluation.analytics.current.visitors) },
    ],
    charts: [
      {
        id: 'wa_dev', title: 'Device Distribution', subtitle: 'Sessions grouped by device', badge: 'Devices',
        type: 'pie', xKey: 'name',
        series: [{ key: 'count', label: 'Events' }],
        emptyHint: 'Requires device column in website_analytics.',
        getData: (c) => groupCount(webRowsOf(c), (r) => String(r.payload?.device || '').trim()),
      },
      {
        id: 'wa_pages', title: 'Top Pages by Volume', subtitle: 'Page records by landing_page', badge: 'Pages',
        type: 'bar', xKey: 'name',
        series: [{ key: 'count', label: 'Records', color: '#4F46E5' }],
        emptyHint: 'Requires landing_page column.',
        getData: (c) => groupCount(webRowsOf(c), (r) => String(r.payload?.landing_page || '').trim()).slice(0, 10),
      },
    ],
    table: {
      title: 'Session & Page Metrics',
      columns: [
        { key: 'date', label: 'Date' },
        { key: 'landing', label: 'Page' },
        { key: 'device', label: 'Device' },
        { key: 'sessions', label: 'Sessions', align: 'right' },
        { key: 'pageViews', label: 'Page Views', align: 'right' },
      ],
      emptyHint: 'No website analytics records found.',
      getRows: (c) =>
        webRowsOf(c).slice(0, 50).map((r) => ({
          date: r.payload?.event_date || r.reportingPeriod || '—',
          landing: r.payload?.landing_page || '—',
          device: r.payload?.device || '—',
          sessions: r.payload?.sessions ?? '—',
          pageViews: r.payload?.page_views ?? '—',
        })),
    },
  },

  'marketing/visitor-behaviour': {
    routeId: 'marketing/visitor-behaviour',
    domain: 'marketing',
    title: 'Visitor Behaviour',
    subtitle: 'Understand engaged sessions, returning visitors, and most visited entry pages.',
    kpis: [
      { id: 'vb_ret', label: 'Returning Visitors', badge: 'PERIOD', formula: 'Sum of returning_visitors.', sourceFields: 'returning_visitors', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'returning_visitors')) },
      { id: 'vb_new', label: 'New Visitors', badge: 'PERIOD', formula: 'Sum of new_visitors.', sourceFields: 'new_visitors', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'new_visitors')) },
      {
        id: 'vb_pps', label: 'Pages per Session', badge: 'COHORT',
        formula: 'Page Views ÷ Sessions',
        sourceFields: 'page_views, sessions',
        getValue: (c) => {
          const pv = sumField(webRowsOf(c), 'page_views');
          const s = sumField(webRowsOf(c), 'sessions');
          return pv !== null && s !== null && s > 0 ? (pv / s).toFixed(2) : 'Data not available';
        },
      },
      { id: 'vb_pv', label: 'Total Page Views', badge: 'PERIOD', formula: 'Sum of page_views.', sourceFields: 'page_views', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'page_views')) },
    ],
    charts: [
      {
        id: 'vb_pages', title: 'Most Visited Pages', subtitle: 'Ranked by recorded traffic rows', badge: 'Pages',
        type: 'bar', xKey: 'name',
        series: [{ key: 'value', label: 'Page Views', color: '#4F46E5' }],
        emptyHint: 'Requires landing_page and page_views fields.',
        getData: (c) =>
          groupCount(webRowsOf(c), (r) => String(r.payload?.landing_page || '').trim(), (r) => numOrNull(r.payload?.page_views) ?? 0).slice(0, 10),
      },
      {
        id: 'vb_nvr', title: 'New vs Returning Visitors', subtitle: 'Visitor loyalty mix', badge: 'Loyalty',
        type: 'pie', xKey: 'name',
        series: [{ key: 'value', label: 'Visitors' }],
        emptyHint: 'Requires new_visitors and returning_visitors columns.',
        getData: (c) => {
          const nv = sumField(webRowsOf(c), 'new_visitors');
          const rv = sumField(webRowsOf(c), 'returning_visitors');
          if (nv === null && rv === null) return [];
          return [
            { name: 'New Visitors', value: nv ?? 0 },
            { name: 'Returning Visitors', value: rv ?? 0 },
          ];
        },
      },
    ],
    table: {
      title: 'Entry Page Engagement',
      columns: [
        { key: 'page', label: 'Page URL' },
        { key: 'records', label: 'Events', align: 'right' },
        { key: 'views', label: 'Page Views', align: 'right' },
      ],
      emptyHint: 'No page behaviour records available.',
      getRows: (c) =>
        groupCount(webRowsOf(c), (r) => String(r.payload?.landing_page || '').trim(), (r) => numOrNull(r.payload?.page_views) ?? 0).map((x) => ({
          page: x.name,
          records: x.count,
          views: x.value,
        })),
    },
  },

  'marketing/acquisition-channels': {
    routeId: 'marketing/acquisition-channels',
    domain: 'marketing',
    title: 'Acquisition Channels',
    subtitle: 'Compare Organic, Direct, Referral, Social, and Paid visitor acquisition.',
    kpis: [
      { id: 'ac_org', label: 'Organic Visitors', badge: 'PERIOD', formula: 'Sum of organic_visitors.', sourceFields: 'organic_visitors', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'organic_visitors')) },
      { id: 'ac_dir', label: 'Direct Visitors', badge: 'PERIOD', formula: 'Sum of direct_visitors.', sourceFields: 'direct_visitors', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'direct_visitors')) },
      { id: 'ac_ref', label: 'Referral Visitors', badge: 'PERIOD', formula: 'Sum of referral_visitors.', sourceFields: 'referral_visitors', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'referral_visitors')) },
      { id: 'ac_soc', label: 'Social Visitors', badge: 'PERIOD', formula: 'Sum of social_visitors.', sourceFields: 'social_visitors', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'social_visitors')) },
      { id: 'ac_paid', label: 'Paid Visitors', badge: 'PERIOD', formula: 'Sum of paid_visitors.', sourceFields: 'paid_visitors', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'paid_visitors')) },
    ],
    charts: [
      {
        id: 'ac_dist', title: 'Channel Distribution', subtitle: 'Share of traffic per acquisition channel', badge: 'Mix',
        type: 'pie', xKey: 'name',
        series: [{ key: 'value', label: 'Visitors' }],
        emptyHint: 'Requires Organic/Direct/Referral/Social/Paid visitor columns.',
        getData: (c) => {
          const rows = webRowsOf(c);
          return [
            { name: 'Organic', value: sumField(rows, 'organic_visitors') ?? 0 },
            { name: 'Direct', value: sumField(rows, 'direct_visitors') ?? 0 },
            { name: 'Referral', value: sumField(rows, 'referral_visitors') ?? 0 },
            { name: 'Social', value: sumField(rows, 'social_visitors') ?? 0 },
            { name: 'Paid', value: sumField(rows, 'paid_visitors') ?? 0 },
          ].filter((x) => x.value > 0);
        },
      },
      {
        id: 'ac_bar', title: 'Channel Volume Comparison', subtitle: 'Visitors by channel', badge: 'Comparison',
        type: 'bar', xKey: 'name',
        series: [{ key: 'value', label: 'Visitors', color: '#10B981' }],
        emptyHint: 'Requires channel visitor columns.',
        getData: (c) => {
          const rows = webRowsOf(c);
          return [
            { name: 'Organic', value: sumField(rows, 'organic_visitors') ?? 0 },
            { name: 'Direct', value: sumField(rows, 'direct_visitors') ?? 0 },
            { name: 'Referral', value: sumField(rows, 'referral_visitors') ?? 0 },
            { name: 'Social', value: sumField(rows, 'social_visitors') ?? 0 },
            { name: 'Paid', value: sumField(rows, 'paid_visitors') ?? 0 },
          ].filter((x) => x.value > 0);
        },
      },
    ],
    table: {
      title: 'Acquisition Channel Summary',
      columns: [
        { key: 'channel', label: 'Channel' },
        { key: 'visitors', label: 'Visitors', align: 'right' },
      ],
      emptyHint: 'No channel-level visitor columns found in website_analytics.',
      getRows: (c) => {
        const rows = webRowsOf(c);
        return [
          { channel: 'Organic', visitors: sumField(rows, 'organic_visitors') },
          { channel: 'Direct', visitors: sumField(rows, 'direct_visitors') },
          { channel: 'Referral', visitors: sumField(rows, 'referral_visitors') },
          { channel: 'Social', visitors: sumField(rows, 'social_visitors') },
          { channel: 'Paid', visitors: sumField(rows, 'paid_visitors') },
        ].filter((x) => x.visitors !== null).map((x) => ({ channel: x.channel, visitors: x.visitors!.toLocaleString() }));
      },
    },
  },

  'marketing/landing-page-performance': {
    routeId: 'marketing/landing-page-performance',
    domain: 'marketing',
    title: 'Landing Page Performance',
    subtitle: 'Evaluate landing page traffic volume, sessions, and conversions.',
    kpis: [
      { id: 'lp_count', label: 'Tracked Landing Pages', badge: 'PERIOD', formula: 'Distinct landing_page URLs.', sourceFields: 'landing_page', getValue: (c) => { const g = groupCount(webRowsOf(c), (r) => String(r.payload?.landing_page || '').trim()); return g.length > 0 ? String(g.length) : 'Data not available'; } },
      { id: 'lp_ses', label: 'Landing Page Sessions', badge: 'PERIOD', formula: 'Total sessions across landing pages.', sourceFields: 'sessions', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'sessions')) },
      { id: 'lp_conv', label: 'Conversions / Leads', badge: 'PERIOD', formula: 'Total leads/conversions recorded.', sourceFields: 'newLeads', getValue: (c) => fmtNum(c.evaluation.analytics.current.newLeads) },
    ],
    charts: [
      {
        id: 'lp_top', title: 'Top Landing Pages', subtitle: 'Ranked by sessions', badge: 'Pages',
        type: 'bar', xKey: 'name',
        series: [{ key: 'value', label: 'Sessions', color: '#4F46E5' }],
        emptyHint: 'Map a landing_page column in your Website Traffic Google Sheet.',
        getData: (c) => groupCount(webRowsOf(c), (r) => String(r.payload?.landing_page || '').trim(), (r) => numOrNull(r.payload?.sessions) ?? 0).slice(0, 10),
      },
    ],
    table: {
      title: 'Landing Page Table',
      columns: [
        { key: 'url', label: 'Landing Page URL' },
        { key: 'events', label: 'Records', align: 'right' },
        { key: 'sessions', label: 'Sessions', align: 'right' },
      ],
      emptyHint: 'No landing_page records found.',
      getRows: (c) =>
        groupCount(webRowsOf(c), (r) => String(r.payload?.landing_page || '').trim(), (r) => numOrNull(r.payload?.sessions) ?? 0).map((x) => ({
          url: x.name,
          events: x.count,
          sessions: x.value,
        })),
    },
  },

  'marketing/visitor-to-lead-conversion': {
    routeId: 'marketing/visitor-to-lead-conversion',
    domain: 'marketing',
    title: 'Visitor-to-Lead Conversion',
    subtitle: 'Connect website visitor demand to identified leads and qualified opportunities.',
    kpis: [
      { id: 'v2l_vis', label: 'Unique Visitors', badge: 'PERIOD', formula: 'Total website visitors.', sourceFields: 'websiteVisitors', getValue: (c) => fmtNum(c.evaluation.analytics.current.visitors) },
      { id: 'v2l_leads', label: 'Identified Leads', badge: 'PERIOD', formula: 'Total leads generated.', sourceFields: 'newLeads', getValue: (c) => fmtNum(c.evaluation.analytics.current.newLeads) },
      {
        id: 'v2l_rate', label: 'Visitor-to-Lead Rate', badge: 'COHORT',
        formula: 'Identified Leads ÷ Unique Visitors × 100',
        sourceFields: 'newLeads, websiteVisitors',
        getValue: (c) => {
          const v = c.evaluation.analytics.current.visitors;
          const l = c.evaluation.analytics.current.newLeads;
          return v && v > 0 && l !== null ? `${((l / v) * 100).toFixed(2)}%` : 'Data not available';
        },
      },
    ],
    charts: [
      {
        id: 'v2l_funnel', title: 'Visitor-to-Lead Funnel', subtitle: 'Visitors → Leads → Qualified', badge: 'Funnel',
        type: 'funnel', xKey: 'stage',
        series: [{ key: 'value', label: 'Count' }],
        emptyHint: 'Requires website visitors and lead counts in the active window.',
        getData: (c) => {
          const v = c.evaluation.analytics.current.visitors;
          const l = c.evaluation.analytics.current.newLeads;
          const q = c.evaluation.crm.qualifiedLeads;
          if (v === null && l === null && q === null) return [];
          return [
            { stage: 'Website Visitors', value: v },
            { stage: 'Identified Leads', value: l },
            { stage: 'Qualified Leads', value: q },
          ];
        },
      },
    ],
    table: {
      title: 'Demand-to-Lead Sources',
      columns: [
        { key: 'source', label: 'Source' },
        { key: 'leads', label: 'Leads', align: 'right' },
        { key: 'qualified', label: 'Qualified', align: 'right' },
        { key: 'convRate', label: 'L→Q Rate', align: 'right' },
      ],
      emptyHint: 'No attributed lead source records available.',
      getRows: buildSourceTableRows,
    },
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // D. ADS & SOCIAL INTELLIGENCE (6 Independent Dashboards)
  // ═══════════════════════════════════════════════════════════════════════════
  'ads/campaign-overview': {
    routeId: 'ads/campaign-overview',
    domain: 'ads',
    title: 'Campaign Overview',
    subtitle: 'Track campaign spend, impressions, clicks, CTR, and conversions across ad platforms.',
    kpis: [
      { id: 'ad_spend', label: 'Campaign Spend', badge: 'PERIOD', formula: 'Sum of marketing_campaigns.spend.', sourceFields: 'spend', getValue: (c) => fmtCurr(sumField(adRowsOf(c), 'spend') ?? c.evaluation.analytics.current.marketingSpend, c.currency) },
      { id: 'ad_imp', label: 'Impressions', badge: 'PERIOD', formula: 'Sum of impressions.', sourceFields: 'impressions', getValue: (c) => fmtNum(sumField(adRowsOf(c), 'impressions')) },
      { id: 'ad_clk', label: 'Clicks', badge: 'PERIOD', formula: 'Sum of clicks.', sourceFields: 'clicks', getValue: (c) => fmtNum(sumField(adRowsOf(c), 'clicks')) },
      {
        id: 'ad_ctr', label: 'CTR', badge: 'COHORT',
        formula: 'Clicks ÷ Impressions × 100',
        sourceFields: 'clicks, impressions',
        getValue: (c) => {
          const clk = sumField(adRowsOf(c), 'clicks');
          const imp = sumField(adRowsOf(c), 'impressions');
          return clk !== null && imp !== null && imp > 0 ? `${((clk / imp) * 100).toFixed(2)}%` : 'Data not available';
        },
      },
      { id: 'ad_conv', label: 'Conversions', badge: 'PERIOD', formula: 'Sum of conversions.', sourceFields: 'conversions', getValue: (c) => fmtNum(sumField(adRowsOf(c), 'conversions')) },
    ],
    charts: [
      {
        id: 'ad_camp_bar', title: 'Campaign Spend Comparison', subtitle: 'Spend by campaign name', badge: 'Campaigns',
        type: 'bar', xKey: 'name',
        series: [{ key: 'value', label: 'Spend', color: '#4F46E5', isCurrency: true }],
        emptyHint: 'Direct ad connectors are awaiting OAuth. Import campaign rows via Google Sheets.',
        getData: (c) => groupCount(adRowsOf(c), (r) => String(r.payload?.campaign_name || '').trim(), (r) => numOrNull(r.payload?.spend) ?? 0),
      },
    ],
    table: {
      title: 'Campaign Records',
      columns: [
        { key: 'campaign', label: 'Campaign' },
        { key: 'channel', label: 'Platform' },
        { key: 'spend', label: 'Spend', align: 'right' },
        { key: 'impressions', label: 'Impressions', align: 'right' },
        { key: 'clicks', label: 'Clicks', align: 'right' },
        { key: 'conversions', label: 'Conversions', align: 'right' },
      ],
      emptyHint: 'No marketing campaign records available in this window.',
      getRows: (c) =>
        adRowsOf(c).slice(0, 50).map((r) => ({
          campaign: r.payload?.campaign_name || '—',
          channel: r.payload?.channel || r.payload?.platform || '—',
          spend: numOrNull(r.payload?.spend) !== null ? formatCurrencyValue(Number(r.payload.spend), c.currency) : '—',
          impressions: r.payload?.impressions ?? '—',
          clicks: r.payload?.clicks ?? '—',
          conversions: r.payload?.conversions ?? '—',
        })),
    },
  },

  'ads/paid-advertising': {
    routeId: 'ads/paid-advertising',
    domain: 'ads',
    title: 'Paid Advertising',
    subtitle: 'Monitor CPC, CPL, CTR, and platform-level spend efficiency.',
    kpis: [
      { id: 'pa_spend', label: 'Advertising Spend', badge: 'PERIOD', formula: 'Sum of ad spend.', sourceFields: 'spend', getValue: (c) => fmtCurr(sumField(adRowsOf(c), 'spend'), c.currency) },
      {
        id: 'pa_cpc', label: 'CPC (Cost per Click)', badge: 'COHORT',
        formula: 'Total Spend ÷ Total Clicks',
        sourceFields: 'spend, clicks',
        getValue: (c) => {
          const sp = sumField(adRowsOf(c), 'spend');
          const cl = sumField(adRowsOf(c), 'clicks');
          return sp !== null && cl !== null && cl > 0 ? fmtCurr(sp / cl, c.currency) : 'Data not available';
        },
      },
      {
        id: 'pa_cpl', label: 'CPL (Cost per Lead/Conv)', badge: 'COHORT',
        formula: 'Total Spend ÷ Total Conversions',
        sourceFields: 'spend, conversions',
        getValue: (c) => {
          const sp = sumField(adRowsOf(c), 'spend');
          const cv = sumField(adRowsOf(c), 'conversions');
          return sp !== null && cv !== null && cv > 0 ? fmtCurr(sp / cv, c.currency) : 'Data not available';
        },
      },
      { id: 'pa_clk', label: 'Total Clicks', badge: 'PERIOD', formula: 'Sum of clicks.', sourceFields: 'clicks', getValue: (c) => fmtNum(sumField(adRowsOf(c), 'clicks')) },
    ],
    charts: [
      {
        id: 'pa_plat', title: 'Platform Spend Breakdown', subtitle: 'Spend by advertising channel', badge: 'Platforms',
        type: 'pie', xKey: 'name',
        series: [{ key: 'value', label: 'Spend', isCurrency: true }],
        emptyHint: 'Import paid ads data via Google Sheets.',
        getData: (c) => groupCount(adRowsOf(c), (r) => String(r.payload?.channel || r.payload?.platform || '').trim(), (r) => numOrNull(r.payload?.spend) ?? 0),
      },
    ],
    table: {
      title: 'Paid Campaign Breakdown',
      columns: [
        { key: 'campaign', label: 'Campaign' },
        { key: 'channel', label: 'Platform' },
        { key: 'spend', label: 'Spend', align: 'right' },
        { key: 'clicks', label: 'Clicks', align: 'right' },
      ],
      emptyHint: 'No paid advertising records found.',
      getRows: (c) =>
        adRowsOf(c).slice(0, 50).map((r) => ({
          campaign: r.payload?.campaign_name || '—',
          channel: r.payload?.channel || r.payload?.platform || '—',
          spend: numOrNull(r.payload?.spend) !== null ? formatCurrencyValue(Number(r.payload.spend), c.currency) : '—',
          clicks: r.payload?.clicks ?? '—',
        })),
    },
  },

  'ads/social-media-performance': {
    routeId: 'ads/social-media-performance',
    domain: 'ads',
    title: 'Social Media Performance',
    subtitle: 'Track reach, impressions, engagement, and social traffic contribution.',
    kpis: [
      { id: 'sm_imp', label: 'Impressions', badge: 'PERIOD', formula: 'Sum of impressions.', sourceFields: 'impressions', getValue: (c) => fmtNum(sumField(adRowsOf(c), 'impressions')) },
      { id: 'sm_clk', label: 'Link Clicks', badge: 'PERIOD', formula: 'Sum of clicks.', sourceFields: 'clicks', getValue: (c) => fmtNum(sumField(adRowsOf(c), 'clicks')) },
      { id: 'sm_vis', label: 'Social Visitors', badge: 'PERIOD', formula: 'Sum of social_visitors.', sourceFields: 'website_analytics.social_visitors', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'social_visitors')) },
    ],
    charts: [
      {
        id: 'sm_plat', title: 'Social / Platform Impressions', subtitle: 'By channel', badge: 'Reach',
        type: 'bar', xKey: 'name',
        series: [{ key: 'value', label: 'Impressions', color: '#6366F1' }],
        emptyHint: 'Direct social connectors are awaiting OAuth. Import social campaign sheets via Google Sheets.',
        getData: (c) => groupCount(adRowsOf(c), (r) => String(r.payload?.channel || r.payload?.platform || '').trim(), (r) => numOrNull(r.payload?.impressions) ?? 0),
      },
    ],
    table: {
      title: 'Social Campaign Records',
      columns: [
        { key: 'campaign', label: 'Campaign' },
        { key: 'channel', label: 'Platform' },
        { key: 'impressions', label: 'Impressions', align: 'right' },
        { key: 'clicks', label: 'Clicks', align: 'right' },
      ],
      emptyHint: 'No social media campaign records available.',
      getRows: (c) =>
        adRowsOf(c).slice(0, 50).map((r) => ({
          campaign: r.payload?.campaign_name || '—',
          channel: r.payload?.channel || r.payload?.platform || '—',
          impressions: r.payload?.impressions ?? '—',
          clicks: r.payload?.clicks ?? '—',
        })),
    },
  },

  'ads/campaign-spend-roi': {
    routeId: 'ads/campaign-spend-roi',
    domain: 'ads',
    title: 'Campaign Spend & ROI',
    subtitle: 'Evaluate campaign expenditure against attributed revenue and calculate ROI.',
    kpis: [
      { id: 'roi_spend', label: 'Total Spend', badge: 'PERIOD', formula: 'Sum of campaign spend.', sourceFields: 'spend', getValue: (c) => fmtCurr(sumField(adRowsOf(c), 'spend') ?? c.evaluation.analytics.current.marketingSpend, c.currency) },
      { id: 'roi_rev', label: 'Attributed Revenue', badge: 'PERIOD', formula: 'Sum of marketing_campaigns.revenue.', sourceFields: 'revenue', getValue: (c) => fmtCurr(sumField(adRowsOf(c), 'revenue'), c.currency) },
      {
        id: 'roi_pct', label: 'ROI', badge: 'COHORT',
        formula: '(Attributed Revenue − Campaign Cost) ÷ Campaign Cost × 100',
        sourceFields: 'revenue, spend',
        getValue: (c) => {
          const rev = sumField(adRowsOf(c), 'revenue');
          const sp = sumField(adRowsOf(c), 'spend');
          return rev !== null && sp !== null && sp > 0 ? `${(((rev - sp) / sp) * 100).toFixed(1)}%` : 'Data not available';
        },
      },
    ],
    charts: [
      {
        id: 'roi_bar', title: 'Spend by Campaign', subtitle: 'Budget allocation', badge: 'Spend',
        type: 'bar', xKey: 'name',
        series: [{ key: 'value', label: 'Spend', color: '#F59E0B', isCurrency: true }],
        emptyHint: 'Import campaign spend & revenue columns via Google Sheets.',
        getData: (c) => groupCount(adRowsOf(c), (r) => String(r.payload?.campaign_name || '').trim(), (r) => numOrNull(r.payload?.spend) ?? 0),
      },
    ],
    table: {
      title: 'Campaign Spend & Return Ledger',
      columns: [
        { key: 'campaign', label: 'Campaign' },
        { key: 'spend', label: 'Spend', align: 'right' },
        { key: 'revenue', label: 'Revenue', align: 'right' },
      ],
      emptyHint: 'No campaign ROI records found.',
      getRows: (c) =>
        adRowsOf(c).slice(0, 50).map((r) => ({
          campaign: r.payload?.campaign_name || '—',
          spend: numOrNull(r.payload?.spend) !== null ? formatCurrencyValue(Number(r.payload.spend), c.currency) : '—',
          revenue: numOrNull(r.payload?.revenue) !== null ? formatCurrencyValue(Number(r.payload.revenue), c.currency) : '—',
        })),
    },
  },

  'ads/roas-cac': {
    routeId: 'ads/roas-cac',
    domain: 'ads',
    title: 'ROAS & CAC',
    subtitle: 'Measure Return on Ad Spend and Customer Acquisition Cost using verified spend and customer data.',
    kpis: [
      {
        id: 'roas', label: 'ROAS', badge: 'COHORT',
        formula: 'Attributed Revenue ÷ Advertising Spend',
        sourceFields: 'marketing_campaigns.revenue, spend',
        getValue: (c) => {
          const rev = sumField(adRowsOf(c), 'revenue');
          const sp = sumField(adRowsOf(c), 'spend');
          return rev !== null && sp !== null && sp > 0 ? `${(rev / sp).toFixed(2)}x` : 'Data not available';
        },
      },
      { id: 'cac', label: 'CAC', badge: 'COHORT', formula: 'Eligible Acquisition Costs ÷ New Customers Acquired', sourceFields: 'salesMarketingSpend, newCustomers', getValue: (c) => fmtCurr(c.evaluation.analytics.cohort.cac, c.currency) },
      { id: 'ltv_cac', label: 'LTV : CAC Ratio', badge: 'COHORT', formula: 'LTV ÷ CAC', sourceFields: 'ltv, cac', getValue: (c) => (c.evaluation.analytics.cohort.ltvCacRatio !== null ? `${c.evaluation.analytics.cohort.ltvCacRatio}:1` : 'Data not available') },
    ],
    charts: [
      {
        id: 'cac_ltv_ch', title: 'CAC vs LTV Comparison', subtitle: 'Unit economics balance', badge: 'Unit Econ',
        type: 'bar', xKey: 'metric',
        series: [{ key: 'value', label: 'Value', color: '#10B981', isCurrency: true }],
        emptyHint: 'Requires Marketing & Sales spend, New Customers, ARPA, Gross Margin, and Churn.',
        getData: (c) => c.evaluation.analytics.cacLtvSeries,
      },
    ],
    table: {
      title: 'Campaign Attribution Inputs',
      columns: [
        { key: 'campaign', label: 'Campaign' },
        { key: 'spend', label: 'Spend', align: 'right' },
        { key: 'revenue', label: 'Revenue', align: 'right' },
      ],
      emptyHint: 'No campaign spend/revenue records available.',
      getRows: (c) =>
        adRowsOf(c).slice(0, 50).map((r) => ({
          campaign: r.payload?.campaign_name || '—',
          spend: numOrNull(r.payload?.spend) !== null ? formatCurrencyValue(Number(r.payload.spend), c.currency) : '—',
          revenue: numOrNull(r.payload?.revenue) !== null ? formatCurrencyValue(Number(r.payload.revenue), c.currency) : '—',
        })),
    },
  },

  'ads/campaign-attribution': {
    routeId: 'ads/campaign-attribution',
    domain: 'ads',
    title: 'Campaign Attribution',
    subtitle: 'Connect campaigns to attributed leads, opportunities, won deals, and revenue.',
    kpis: [
      { id: 'attr_leads', label: 'Attributed Leads', badge: 'PERIOD', formula: 'Leads carrying lead_source / campaign attribution.', sourceFields: 'leads.lead_source', getValue: (c) => fmtNum(c.evaluation.crm.totalLeads) },
      { id: 'attr_opps', label: 'Attributed Opportunities', badge: 'SNAPSHOT', formula: 'Open opportunities.', sourceFields: 'opportunities', getValue: (c) => fmtNum(c.evaluation.crm.openOpportunities) },
      { id: 'attr_won', label: 'Attributed Won Deals', badge: 'PERIOD', formula: 'Won deals with source attribution.', sourceFields: 'opportunities.closed_status', getValue: (c) => fmtNum(c.evaluation.crm.wonDeals) },
    ],
    charts: [
      {
        id: 'attr_funnel', title: 'Campaign-to-Revenue Funnel', subtitle: 'Leads → Opportunities → Won', badge: 'Funnel',
        type: 'funnel', xKey: 'stage',
        series: [{ key: 'value', label: 'Count' }],
        emptyHint: 'Requires attributed CRM leads & opportunities.',
        getData: (c) => {
          const { totalLeads, openOpportunities, wonDeals } = c.evaluation.crm;
          if ([totalLeads, openOpportunities, wonDeals].every((v) => v === null)) return [];
          return [
            { stage: 'Attributed Leads', value: totalLeads },
            { stage: 'Opportunities', value: openOpportunities },
            { stage: 'Won Deals', value: wonDeals },
          ];
        },
      },
    ],
    table: {
      title: 'Source Attribution Table',
      columns: [
        { key: 'source', label: 'Source / Campaign' },
        { key: 'leads', label: 'Leads', align: 'right' },
        { key: 'opps', label: 'Opportunities', align: 'right' },
        { key: 'won', label: 'Won', align: 'right' },
        { key: 'rev', label: 'Attributed Revenue', align: 'right' },
      ],
      emptyHint: 'No attribution records found.',
      getRows: buildSourceTableRows,
    },
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // E. CUSTOMER INTELLIGENCE (5 Independent Dashboards)
  // ═══════════════════════════════════════════════════════════════════════════
  'customer-intel/customer-overview': {
    routeId: 'customer-intel/customer-overview',
    domain: 'customer',
    title: 'Customer Overview',
    subtitle: 'Monitor active customer base, new customers, and retention health.',
    kpis: [
      { id: 'co_new', label: 'New Customers', badge: 'PERIOD', formula: 'New customers acquired in window.', sourceFields: 'newCustomers', getValue: (c) => fmtNum(c.evaluation.analytics.current.newCustomers) },
      { id: 'co_ret', label: 'Customer Retention Rate', badge: 'COHORT', formula: '100 − Monthly Churn Rate', sourceFields: 'monthlyChurn', getValue: (c) => fmtNum(c.evaluation.analytics.cohort.retentionPct, '%') },
      { id: 'co_arpa', label: 'Monthly ARPA', badge: 'COHORT', formula: 'Average revenue per active customer.', sourceFields: 'arpaMonthly', getValue: (c) => fmtCurr(c.evaluation.analytics.current.arpaMonthly, c.currency) },
      { id: 'co_cnt', label: 'Synced Customer Records', badge: 'SNAPSHOT', formula: 'Count of customer/account entities.', sourceFields: 'customers / accounts', getValue: (c) => { const n = customerRowsOf(c).length; return n > 0 ? String(n) : 'Data not available'; } },
    ],
    charts: [
      {
        id: 'co_trend', title: 'Revenue & Margin Trend', subtitle: 'Historical customer revenue performance', badge: 'History',
        type: 'line', xKey: 'period',
        series: [{ key: 'revenue', label: 'Revenue', color: '#4F46E5', isCurrency: true }],
        emptyHint: 'Add 2+ reporting periods to plot customer growth trend.',
        getData: (c) => c.evaluation.analytics.revenueTrendSeries,
      },
    ],
    table: {
      title: 'Customer / Account Directory',
      columns: [
        { key: 'name', label: 'Account / Customer' },
        { key: 'region', label: 'Region' },
        { key: 'source', label: 'Source' },
      ],
      emptyHint: 'Connect a CRM or Customer Google Sheet to inspect account records.',
      getRows: (c) =>
        customerRowsOf(c).slice(0, 50).map((r) => ({
          name: r.payload?.account_name || r.payload?.name || r.providerRecordId || '—',
          region: r.payload?.region || r.payload?.country || '—',
          source: r.provider || '—',
        })),
    },
  },

  'customer-intel/customer-acquisition': {
    routeId: 'customer-intel/customer-acquisition',
    domain: 'customer',
    title: 'Customer Acquisition',
    subtitle: 'Track new customer growth, CAC, and acquisition source effectiveness.',
    kpis: [
      { id: 'ca_new', label: 'New Customers', badge: 'PERIOD', formula: 'New customers acquired.', sourceFields: 'newCustomers', getValue: (c) => fmtNum(c.evaluation.analytics.current.newCustomers) },
      { id: 'ca_cac', label: 'Customer Acquisition Cost', badge: 'COHORT', formula: 'Eligible Acquisition Costs ÷ New Customers', sourceFields: 'salesMarketingSpend, newCustomers', getValue: (c) => fmtCurr(c.evaluation.analytics.cohort.cac, c.currency) },
      { id: 'ca_spend', label: 'Marketing & Sales Spend', badge: 'PERIOD', formula: 'Total acquisition spend.', sourceFields: 'salesMarketingSpend', getValue: (c) => fmtCurr(c.evaluation.analytics.current.salesMarketingSpend, c.currency) },
    ],
    charts: [
      {
        id: 'ca_src', title: 'Acquisition by Source', subtitle: 'Won deals & leads by source', badge: 'Sources',
        type: 'bar', xKey: 'source',
        series: [{ key: 'won', label: 'Won Customers', color: '#10B981' }],
        emptyHint: 'Requires lead_source attribution on won deals.',
        getData: (c) => buildSourceTableRows(c),
      },
    ],
    table: {
      title: 'Acquisition Source Breakdown',
      columns: [
        { key: 'source', label: 'Source' },
        { key: 'leads', label: 'Leads', align: 'right' },
        { key: 'won', label: 'Won Customers', align: 'right' },
        { key: 'rev', label: 'Attributed Revenue', align: 'right' },
      ],
      emptyHint: 'No customer acquisition source data available.',
      getRows: buildSourceTableRows,
    },
  },

  'customer-intel/retention-churn': {
    routeId: 'customer-intel/retention-churn',
    domain: 'customer',
    title: 'Retention & Churn',
    subtitle: 'Monitor customer retention rate, monthly churn, and loyalty stability.',
    kpis: [
      { id: 'rc_ret', label: 'Retention Rate', badge: 'COHORT', formula: '100 − Monthly Churn Rate', sourceFields: 'monthlyChurn', getValue: (c) => fmtNum(c.evaluation.analytics.cohort.retentionPct, '%') },
      { id: 'rc_churn', label: 'Monthly Churn Rate', badge: 'COHORT', formula: 'Reported monthly churn percentage.', sourceFields: 'monthlyChurn', getValue: (c) => fmtNum(c.evaluation.analytics.current.monthlyChurn, '%') },
      { id: 'rc_new', label: 'New Customers Added', badge: 'PERIOD', formula: 'New customers in window.', sourceFields: 'newCustomers', getValue: (c) => fmtNum(c.evaluation.analytics.current.newCustomers) },
    ],
    charts: [
      {
        id: 'rc_pie', title: 'Retained vs Churned Split', subtitle: 'Based on active monthly churn rate', badge: 'Cohort',
        type: 'pie', xKey: 'name',
        series: [{ key: 'value', label: 'Share (%)' }],
        emptyHint: 'Requires monthlyChurn input to calculate retention vs churn split.',
        getData: (c) => {
          const ret = c.evaluation.analytics.cohort.retentionPct;
          const ch = c.evaluation.analytics.current.monthlyChurn;
          if (ret === null || ch === null) return [];
          return [
            { name: 'Retained (%)', value: ret },
            { name: 'Churned (%)', value: ch },
          ];
        },
      },
    ],
    table: {
      title: 'Retention Policy Notes',
      columns: [
        { key: 'metric', label: 'Metric' },
        { key: 'value', label: 'Current Value', align: 'right' },
        { key: 'note', label: 'Methodology' },
      ],
      emptyHint: 'No retention records available.',
      getRows: (c) => [
        { metric: 'Retention Rate', value: fmtNum(c.evaluation.analytics.cohort.retentionPct, '%'), note: '100% − Monthly Churn Rate' },
        { metric: 'Monthly Churn', value: fmtNum(c.evaluation.analytics.current.monthlyChurn, '%'), note: 'Reported / synced cohort churn' },
      ],
    },
  },

  'customer-intel/customer-lifetime-value': {
    routeId: 'customer-intel/customer-lifetime-value',
    domain: 'customer',
    title: 'Customer Lifetime Value',
    subtitle: 'Analyze LTV, ARPA, and LTV:CAC unit economics.',
    kpis: [
      { id: 'clv_ltv', label: 'Customer Lifetime Value', badge: 'COHORT', formula: '(ARPA × Gross Margin%) ÷ Monthly Churn%', sourceFields: 'arpaMonthly, grossMargin, monthlyChurn', getValue: (c) => fmtCurr(c.evaluation.analytics.cohort.ltv, c.currency) },
      { id: 'clv_arpa', label: 'Monthly ARPA', badge: 'COHORT', formula: 'Average revenue per customer per month.', sourceFields: 'arpaMonthly', getValue: (c) => fmtCurr(c.evaluation.analytics.current.arpaMonthly, c.currency) },
      { id: 'clv_cac', label: 'CAC', badge: 'COHORT', formula: 'Acquisition Spend ÷ New Customers', sourceFields: 'salesMarketingSpend, newCustomers', getValue: (c) => fmtCurr(c.evaluation.analytics.cohort.cac, c.currency) },
      { id: 'clv_ratio', label: 'LTV : CAC Ratio', badge: 'COHORT', formula: 'LTV ÷ CAC', sourceFields: 'ltv, cac', getValue: (c) => (c.evaluation.analytics.cohort.ltvCacRatio !== null ? `${c.evaluation.analytics.cohort.ltvCacRatio}:1` : 'Data not available') },
    ],
    charts: [
      {
        id: 'clv_chart', title: 'LTV vs CAC Comparison', subtitle: 'Lifetime value relative to acquisition cost', badge: 'Unit Econ',
        type: 'bar', xKey: 'metric',
        series: [{ key: 'value', label: 'Value', color: '#10B981', isCurrency: true }],
        emptyHint: 'Requires ARPA, Gross Margin, Churn, Spend, and New Customers.',
        getData: (c) => c.evaluation.analytics.cacLtvSeries,
      },
    ],
    table: {
      title: 'Unit Economics Summary',
      columns: [
        { key: 'metric', label: 'Metric' },
        { key: 'value', label: 'Value', align: 'right' },
      ],
      emptyHint: 'No unit economics inputs available.',
      getRows: (c) => [
        { metric: 'Customer Lifetime Value (LTV)', value: fmtCurr(c.evaluation.analytics.cohort.ltv, c.currency) },
        { metric: 'Customer Acquisition Cost (CAC)', value: fmtCurr(c.evaluation.analytics.cohort.cac, c.currency) },
        { metric: 'Monthly ARPA', value: fmtCurr(c.evaluation.analytics.current.arpaMonthly, c.currency) },
        { metric: 'LTV : CAC Ratio', value: c.evaluation.analytics.cohort.ltvCacRatio !== null ? `${c.evaluation.analytics.cohort.ltvCacRatio}:1` : 'Data not available' },
      ],
    },
  },

  'customer-intel/customer-segmentation': {
    routeId: 'customer-intel/customer-segmentation',
    domain: 'customer',
    title: 'Customer Segmentation',
    subtitle: 'Group customers by region, account profile, and revenue contribution.',
    kpis: [
      { id: 'cs_cnt', label: 'Tracked Accounts', badge: 'SNAPSHOT', formula: 'Count of synced customer/account rows.', sourceFields: 'customers / accounts', getValue: (c) => { const n = customerRowsOf(c).length; return n > 0 ? String(n) : 'Data not available'; } },
      { id: 'cs_reg', label: 'Distinct Regions', badge: 'SNAPSHOT', formula: 'Distinct region/country values.', sourceFields: 'region, country', getValue: (c) => { const n = c.evaluation.options.regions.length; return n > 0 ? String(n) : 'Data not available'; } },
    ],
    charts: [
      {
        id: 'cs_reg_ch', title: 'Accounts by Region', subtitle: 'Geographic segmentation', badge: 'Segments',
        type: 'pie', xKey: 'name',
        series: [{ key: 'count', label: 'Accounts' }],
        emptyHint: 'Requires region/country columns on customer or opportunity records.',
        getData: (c) => groupCount(c.evaluation.matchingEntities, (r) => String(r.payload?.region || r.payload?.country || '').trim()),
      },
    ],
    table: {
      title: 'Regional Segment Counts',
      columns: [
        { key: 'region', label: 'Region' },
        { key: 'records', label: 'Records', align: 'right' },
      ],
      emptyHint: 'No geographic segment attributes found.',
      getRows: (c) => groupCount(c.evaluation.matchingEntities, (r) => String(r.payload?.region || r.payload?.country || '').trim()).map((x) => ({ region: x.name, records: x.count })),
    },
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // F. REVENUE & PROFITABILITY (6 Independent Dashboards)
  // ═══════════════════════════════════════════════════════════════════════════
  'revenue-profit/revenue-performance': {
    routeId: 'revenue-profit/revenue-performance',
    domain: 'revenue',
    title: 'Revenue Performance',
    subtitle: 'Track recognized revenue, growth trends, and breakdowns by product, region, and salesperson.',
    kpis: [
      { id: 'rp_rev', label: 'Recognized Revenue', badge: 'PERIOD', formula: 'Sum of validated period revenue.', sourceFields: 'totalRevenue', metricRegistryId: 'total_revenue', getValue: (c) => fmtCurr(c.evaluation.analytics.current.totalRevenue, c.currency) },
      { id: 'rp_tx', label: 'Transaction Records', badge: 'PERIOD', formula: 'Count of invoices/transactions.', sourceFields: 'transactions / invoices', getValue: (c) => { const n = txRowsOf(c).length; return n > 0 ? String(n) : 'Data not available'; } },
      { id: 'rp_gp', label: 'Gross Profit', badge: 'PERIOD', formula: 'Revenue × (Gross Margin ÷ 100)', sourceFields: 'totalRevenue, grossMargin', getValue: (c) => { const r = c.evaluation.analytics.current.totalRevenue; const m = c.evaluation.analytics.current.grossMargin; return r !== null && m !== null ? fmtCurr(Math.round(r * (m / 100)), c.currency) : 'Data not available'; } },
    ],
    charts: [
      {
        id: 'rp_trend', title: 'Revenue Trend', subtitle: 'Confirmed revenue across periods', badge: 'Trend',
        type: 'line', xKey: 'period',
        series: [{ key: 'revenue', label: 'Revenue', color: '#4F46E5', isCurrency: true }],
        emptyHint: 'Add 2+ reporting periods to plot revenue trend.',
        getData: (c) => c.evaluation.analytics.revenueTrendSeries,
      },
      {
        id: 'rp_owner', title: 'Revenue / Value by Salesperson', subtitle: 'Salesperson attribution', badge: 'Team',
        type: 'bar', xKey: 'owner',
        series: [{ key: 'value', label: 'Value', color: '#10B981', isCurrency: true }],
        emptyHint: 'Requires salesperson/owner_name column.',
        getData: (c) => c.evaluation.crm.salespersonPerformance,
      },
    ],
    table: {
      title: 'Revenue Period History',
      columns: [
        { key: 'period', label: 'Period' },
        { key: 'revenue', label: 'Revenue', align: 'right' },
        { key: 'margin', label: 'Gross Margin (%)', align: 'right' },
      ],
      emptyHint: 'No multi-period revenue series available.',
      getRows: (c) =>
        c.evaluation.analytics.revenueTrendSeries.map((r) => ({
          period: r.period,
          revenue: formatCurrencyValue(r.revenue, c.currency),
          margin: r.grossMargin !== null && r.grossMargin !== undefined ? `${r.grossMargin}%` : '—',
        })),
    },
  },

  'revenue-profit/revenue-forecasting': {
    routeId: 'revenue-profit/revenue-forecasting',
    domain: 'revenue',
    title: 'Revenue Forecasting',
    subtitle: 'Compare recognized revenue against weighted pipeline forecast.',
    kpis: [
      { id: 'rf_act', label: 'Actual Revenue', badge: 'PERIOD', formula: 'Confirmed period revenue.', sourceFields: 'totalRevenue', getValue: (c) => fmtCurr(c.evaluation.analytics.current.totalRevenue, c.currency) },
      { id: 'rf_pipe', label: 'Open Pipeline', badge: 'SNAPSHOT', formula: 'Sum of open opportunity values.', sourceFields: 'opportunities.deal_value', getValue: (c) => fmtCurr(c.evaluation.crm.openPipelineValue, c.currency) },
      { id: 'rf_cov', label: 'Pipeline Coverage', badge: 'SNAPSHOT', formula: 'Open Pipeline ÷ Actual Revenue', sourceFields: 'pipelineValue, totalRevenue', getValue: (c) => (c.evaluation.crm.pipelineCoverage !== null ? `${c.evaluation.crm.pipelineCoverage}x` : 'Data not available') },
    ],
    charts: [
      {
        id: 'rf_trend', title: 'Historical Revenue Baseline', subtitle: 'Foundation for forecasting', badge: 'History',
        type: 'line', xKey: 'period',
        series: [{ key: 'revenue', label: 'Actual Revenue', color: '#4F46E5', isCurrency: true }],
        emptyHint: 'Add 2+ reporting periods to plot revenue baseline.',
        getData: (c) => c.evaluation.analytics.revenueTrendSeries,
      },
    ],
    table: {
      title: 'Revenue Forecast Inputs',
      columns: [
        { key: 'period', label: 'Period' },
        { key: 'revenue', label: 'Actual Revenue', align: 'right' },
      ],
      emptyHint: 'No historical revenue periods available.',
      getRows: (c) =>
        c.evaluation.analytics.revenueTrendSeries.map((r) => ({
          period: r.period,
          revenue: formatCurrencyValue(r.revenue, c.currency),
        })),
    },
  },

  'revenue-profit/gross-profit-margin': {
    routeId: 'revenue-profit/gross-profit-margin',
    domain: 'revenue',
    title: 'Gross Profit & Margin',
    subtitle: 'Track revenue, gross profit, and gross margin percentage across reporting periods.',
    kpis: [
      { id: 'gp_rev', label: 'Revenue', badge: 'PERIOD', formula: 'Confirmed period revenue.', sourceFields: 'totalRevenue', getValue: (c) => fmtCurr(c.evaluation.analytics.current.totalRevenue, c.currency) },
      { id: 'gp_prof', label: 'Gross Profit', badge: 'PERIOD', formula: 'Revenue × (Gross Margin ÷ 100)', sourceFields: 'totalRevenue, grossMargin', getValue: (c) => { const r = c.evaluation.analytics.current.totalRevenue; const m = c.evaluation.analytics.current.grossMargin; return r !== null && m !== null ? fmtCurr(Math.round(r * (m / 100)), c.currency) : 'Data not available'; } },
      { id: 'gp_pct', label: 'Gross Margin (%)', badge: 'COHORT', formula: 'Gross Profit ÷ Revenue × 100', sourceFields: 'grossMargin', getValue: (c) => fmtNum(c.evaluation.analytics.current.grossMargin, '%') },
    ],
    charts: [
      {
        id: 'gp_trend', title: 'Gross Margin Trend (%)', subtitle: 'Margin evolution over periods', badge: 'Margin',
        type: 'line', xKey: 'period',
        series: [{ key: 'grossMargin', label: 'Gross Margin (%)', color: '#10B981', isPercent: true }],
        emptyHint: 'Store 2+ periods with grossMargin to chart margin trend.',
        getData: (c) => c.evaluation.analytics.revenueTrendSeries,
      },
    ],
    table: {
      title: 'Gross Profit & Margin Table',
      columns: [
        { key: 'period', label: 'Period' },
        { key: 'revenue', label: 'Revenue', align: 'right' },
        { key: 'margin', label: 'Gross Margin', align: 'right' },
      ],
      emptyHint: 'No gross margin records found.',
      getRows: (c) =>
        c.evaluation.analytics.revenueTrendSeries.map((r) => ({
          period: r.period,
          revenue: formatCurrencyValue(r.revenue, c.currency),
          margin: r.grossMargin !== null && r.grossMargin !== undefined ? `${r.grossMargin}%` : '—',
        })),
    },
  },

  'revenue-profit/expenses': {
    routeId: 'revenue-profit/expenses',
    domain: 'revenue',
    title: 'Expenses',
    subtitle: 'Analyze marketing and sales expenditure relative to recognized revenue.',
    kpis: [
      { id: 'ex_tot', label: 'Marketing & Sales Spend', badge: 'PERIOD', formula: 'Marketing Spend + Sales Spend', sourceFields: 'marketingSpend, salesSpend', getValue: (c) => fmtCurr(c.evaluation.analytics.current.salesMarketingSpend, c.currency) },
      { id: 'ex_mkt', label: 'Marketing Spend', badge: 'PERIOD', formula: 'Reported marketing expenditure.', sourceFields: 'marketingSpend', getValue: (c) => fmtCurr(c.evaluation.analytics.current.marketingSpend, c.currency) },
      { id: 'ex_sls', label: 'Sales Spend', badge: 'PERIOD', formula: 'Reported sales expenditure.', sourceFields: 'salesSpend', getValue: (c) => fmtCurr(c.evaluation.analytics.current.salesSpend, c.currency) },
    ],
    charts: [
      {
        id: 'ex_trend', title: 'Revenue vs Spend', subtitle: 'Commercial efficiency across periods', badge: 'Efficiency',
        type: 'bar', xKey: 'period',
        series: [
          { key: 'revenue', label: 'Revenue', color: '#4F46E5', isCurrency: true },
          { key: 'marketingSpend', label: 'Marketing Spend', color: '#6366F1', isCurrency: true },
          { key: 'salesSpend', label: 'Sales Spend', color: '#F59E0B', isCurrency: true },
        ],
        emptyHint: 'Enter or sync revenue and spend records to compare.',
        getData: (c) => c.evaluation.analytics.revVsSpendSeries,
      },
    ],
    table: {
      title: 'Revenue vs Spend Ledger',
      columns: [
        { key: 'period', label: 'Period' },
        { key: 'revenue', label: 'Revenue', align: 'right' },
        { key: 'spend', label: 'Marketing + Sales Spend', align: 'right' },
      ],
      emptyHint: 'No expense records available.',
      getRows: (c) =>
        c.evaluation.analytics.revVsSpendSeries.map((r) => ({
          period: r.period,
          revenue: r.revenue !== null && r.revenue !== undefined ? formatCurrencyValue(r.revenue, c.currency) : '—',
          spend: (() => {
            const sp = (r.marketingSpend ?? 0) + (r.salesSpend ?? 0);
            return r.marketingSpend !== null || r.salesSpend !== null ? formatCurrencyValue(sp, c.currency) : '—';
          })(),
        })),
    },
  },

  'revenue-profit/revenue-targets': {
    routeId: 'revenue-profit/revenue-targets',
    domain: 'revenue',
    title: 'Revenue Targets',
    subtitle: 'Track actual revenue performance against configured revenue targets.',
    kpis: [
      { id: 'rt_act', label: 'Actual Revenue', badge: 'PERIOD', formula: 'Recognized revenue in selected window.', sourceFields: 'totalRevenue', getValue: (c) => fmtCurr(c.evaluation.analytics.current.totalRevenue, c.currency) },
      { id: 'rt_tgt', label: 'Revenue Target', badge: 'PERIOD', formula: 'Target revenue configured in workspace.', sourceFields: 'targetRevenue', missingHint: 'Configure targetRevenue in Settings or Google Sheets.', getValue: () => 'Data not available' },
      { id: 'rt_gap', label: 'Remaining Target Gap', badge: 'PERIOD', formula: 'Target Revenue − Actual Revenue', sourceFields: 'targetRevenue, totalRevenue', getValue: () => 'Data not available' },
    ],
    charts: [
      {
        id: 'rt_trend', title: 'Actual Revenue Progress', subtitle: 'Recognized revenue by period', badge: 'Progress',
        type: 'bar', xKey: 'period',
        series: [{ key: 'revenue', label: 'Actual Revenue', color: '#4F46E5', isCurrency: true }],
        emptyHint: 'Add reporting periods with totalRevenue.',
        getData: (c) => c.evaluation.analytics.revenueTrendSeries,
      },
    ],
    table: {
      title: 'Period Revenue Progress',
      columns: [
        { key: 'period', label: 'Period' },
        { key: 'revenue', label: 'Actual Revenue', align: 'right' },
      ],
      emptyHint: 'No revenue target or period records available.',
      getRows: (c) =>
        c.evaluation.analytics.revenueTrendSeries.map((r) => ({
          period: r.period,
          revenue: formatCurrencyValue(r.revenue, c.currency),
        })),
    },
  },

  'revenue-profit/profitability-analysis': {
    routeId: 'revenue-profit/profitability-analysis',
    domain: 'revenue',
    title: 'Profitability Analysis',
    subtitle: 'Evaluate gross profit, commercial spend, and contribution margin.',
    kpis: [
      { id: 'pa_gp', label: 'Gross Profit', badge: 'PERIOD', formula: 'Revenue × (Gross Margin ÷ 100)', sourceFields: 'totalRevenue, grossMargin', getValue: (c) => { const r = c.evaluation.analytics.current.totalRevenue; const m = c.evaluation.analytics.current.grossMargin; return r !== null && m !== null ? fmtCurr(Math.round(r * (m / 100)), c.currency) : 'Data not available'; } },
      { id: 'pa_gm', label: 'Gross Margin (%)', badge: 'COHORT', formula: 'Gross Profit ÷ Revenue × 100', sourceFields: 'grossMargin', getValue: (c) => fmtNum(c.evaluation.analytics.current.grossMargin, '%') },
      { id: 'pa_sp', label: 'Commercial Spend', badge: 'PERIOD', formula: 'Marketing Spend + Sales Spend', sourceFields: 'salesMarketingSpend', getValue: (c) => fmtCurr(c.evaluation.analytics.current.salesMarketingSpend, c.currency) },
    ],
    charts: [
      {
        id: 'pa_rvs', title: 'Revenue vs Commercial Cost', subtitle: 'Period profitability comparison', badge: 'Profitability',
        type: 'bar', xKey: 'period',
        series: [
          { key: 'revenue', label: 'Revenue', color: '#10B981', isCurrency: true },
          { key: 'marketingSpend', label: 'Marketing Spend', color: '#6366F1', isCurrency: true },
          { key: 'salesSpend', label: 'Sales Spend', color: '#F59E0B', isCurrency: true },
        ],
        emptyHint: 'Requires revenue and marketing/sales spend records.',
        getData: (c) => c.evaluation.analytics.revVsSpendSeries,
      },
    ],
    table: {
      title: 'Profitability Comparison',
      columns: [
        { key: 'period', label: 'Period' },
        { key: 'revenue', label: 'Revenue', align: 'right' },
        { key: 'spend', label: 'Spend', align: 'right' },
      ],
      emptyHint: 'No profitability comparison data available.',
      getRows: (c) =>
        c.evaluation.analytics.revVsSpendSeries.map((r) => ({
          period: r.period,
          revenue: r.revenue !== null && r.revenue !== undefined ? formatCurrencyValue(r.revenue, c.currency) : '—',
          spend: (() => {
            const sp = (r.marketingSpend ?? 0) + (r.salesSpend ?? 0);
            return r.marketingSpend !== null || r.salesSpend !== null ? formatCurrencyValue(sp, c.currency) : '—';
          })(),
        })),
    },
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // G. AI REVENUE INSIGHTS (5 Independent Dashboards)
  // ═══════════════════════════════════════════════════════════════════════════
  'ai-insights/revenue-opportunities': {
    routeId: 'ai-insights/revenue-opportunities',
    domain: 'insights',
    title: 'Revenue Opportunities',
    subtitle: 'Evidence-based revenue expansion and optimization opportunities grounded in your data.',
    kpis: [
      { id: 'ai_opp_cnt', label: 'Evidence-Backed Insights', badge: 'INSIGHT', formula: 'Count of engine-verified insights.', sourceFields: 'executiveAnalyticsEngine.insights', getValue: (c) => String(c.evaluation.analytics.insights.length) },
      { id: 'ai_pipe', label: 'Open Pipeline Value', badge: 'SNAPSHOT', formula: 'Current open opportunity pool.', sourceFields: 'opportunities.deal_value', getValue: (c) => fmtCurr(c.evaluation.crm.openPipelineValue, c.currency) },
    ],
    charts: [
      {
        id: 'ai_opp_stage', title: 'Opportunity Pool by Stage', subtitle: 'Where addressable revenue sits', badge: 'Pipeline',
        type: 'bar', xKey: 'name',
        series: [{ key: 'value', label: 'Value', color: '#10B981', isCurrency: true }],
        emptyHint: 'Connect CRM opportunities to surface stage-level opportunities.',
        getData: (c) => c.evaluation.crm.stageDistribution,
      },
    ],
    table: {
      title: 'Detected Growth Opportunities',
      columns: [
        { key: 'insight', label: 'Evidence-Based Insight' },
        { key: 'source', label: 'Basis' },
      ],
      emptyHint: 'Connect business data to generate evidence-based opportunities.',
      getRows: (c) => c.evaluation.analytics.insights.map((txt) => ({ insight: txt, source: 'Verified Analytics Engine' })),
    },
  },

  'ai-insights/pipeline-risks': {
    routeId: 'ai-insights/pipeline-risks',
    domain: 'insights',
    title: 'Pipeline Risks',
    subtitle: 'Flag stalled, aging (>30 days), and overdue open opportunities.',
    kpis: [
      { id: 'pr_stalled', label: 'Stalled Deals (>30 Days)', badge: 'SNAPSHOT', formula: 'Open deals aged > 30 days.', sourceFields: 'opportunities.created_at', getValue: (c) => String(c.evaluation.crm.dealAgingRows.filter((d) => d.stalled).length) },
      { id: 'pr_open', label: 'Monitored Open Deals', badge: 'SNAPSHOT', formula: 'Count of open opportunities reviewed.', sourceFields: 'opportunities', getValue: (c) => String(c.evaluation.crm.dealAgingRows.length) },
    ],
    charts: [
      {
        id: 'pr_age', title: 'Deal Aging Risk Profile', subtitle: 'Open days per deal', badge: 'Risk',
        type: 'bar', xKey: 'name',
        series: [{ key: 'daysOpen', label: 'Days Open', color: '#F59E0B' }],
        emptyHint: 'No open opportunities with creation dates found.',
        getData: (c) => c.evaluation.crm.dealAgingRows.filter((d) => d.daysOpen !== null).slice(0, 12),
      },
    ],
    table: {
      title: 'At-Risk & Aging Opportunities',
      columns: [
        { key: 'name', label: 'Deal' },
        { key: 'owner', label: 'Owner' },
        { key: 'stage', label: 'Stage' },
        { key: 'days', label: 'Days Open', align: 'right' },
        { key: 'flag', label: 'Status' },
      ],
      emptyHint: 'No stalled or aging opportunities detected.',
      getRows: (c) =>
        c.evaluation.crm.dealAgingRows.map((d) => ({
          name: d.name,
          owner: d.owner,
          stage: d.stage,
          days: d.daysOpen !== null ? `${d.daysOpen}d` : '—',
          flag: d.stalled ? 'Stalled (>30d)' : 'Active',
        })),
    },
  },

  'ai-insights/conversion-bottlenecks': {
    routeId: 'ai-insights/conversion-bottlenecks',
    domain: 'insights',
    title: 'Conversion Bottlenecks',
    subtitle: 'Spot weak stage transitions and measurable drop-offs across your funnel.',
    kpis: [
      { id: 'cb_l2q', label: 'Lead-to-Qualified Rate', badge: 'COHORT', formula: 'Qualified Leads ÷ Total Leads × 100', sourceFields: 'leads', getValue: (c) => fmtNum(c.evaluation.crm.leadConversionRate, '%') },
      { id: 'cb_win', label: 'Win Rate', badge: 'COHORT', formula: 'Won Deals ÷ Closed Deals × 100', sourceFields: 'opportunities', getValue: (c) => fmtNum(c.evaluation.crm.winRate, '%') },
    ],
    charts: [
      {
        id: 'cb_funnel', title: 'Funnel Drop-off View', subtitle: 'Leads → Qualified → Opportunities → Won', badge: 'Bottlenecks',
        type: 'funnel', xKey: 'stage',
        series: [{ key: 'value', label: 'Count' }],
        emptyHint: 'Connect CRM leads & opportunities to detect funnel bottlenecks.',
        getData: (c) => {
          const { totalLeads, qualifiedLeads, openOpportunities, wonDeals } = c.evaluation.crm;
          if ([totalLeads, qualifiedLeads, openOpportunities, wonDeals].every((v) => v === null)) return [];
          return [
            { stage: 'Leads', value: totalLeads },
            { stage: 'Qualified', value: qualifiedLeads },
            { stage: 'Opportunities', value: openOpportunities },
            { stage: 'Won', value: wonDeals },
          ];
        },
      },
    ],
    table: {
      title: 'Conversion Diagnostics',
      columns: [
        { key: 'insight', label: 'Diagnostic Observation' },
      ],
      emptyHint: 'No conversion diagnostics available yet.',
      getRows: (c) => c.evaluation.analytics.insights.map((txt) => ({ insight: txt })),
    },
  },

  'ai-insights/forecast-explanations': {
    routeId: 'ai-insights/forecast-explanations',
    domain: 'insights',
    title: 'Forecast Explanations',
    subtitle: 'Explain shifts in pipeline coverage and revenue baselines using verified records.',
    kpis: [
      { id: 'fe_rev', label: 'Confirmed Revenue', badge: 'PERIOD', formula: 'Recognized revenue.', sourceFields: 'totalRevenue', getValue: (c) => fmtCurr(c.evaluation.analytics.current.totalRevenue, c.currency) },
      { id: 'fe_cov', label: 'Pipeline Coverage', badge: 'SNAPSHOT', formula: 'Open Pipeline ÷ Revenue', sourceFields: 'pipelineValue, totalRevenue', getValue: (c) => (c.evaluation.crm.pipelineCoverage !== null ? `${c.evaluation.crm.pipelineCoverage}x` : 'Data not available') },
    ],
    charts: [
      {
        id: 'fe_trend', title: 'Revenue Baseline', subtitle: 'Historical periods powering forecast context', badge: 'Baseline',
        type: 'line', xKey: 'period',
        series: [{ key: 'revenue', label: 'Revenue', color: '#4F46E5', isCurrency: true }],
        emptyHint: 'Add 2+ reporting periods to explain forecast variance.',
        getData: (c) => c.evaluation.analytics.revenueTrendSeries,
      },
    ],
    table: {
      title: 'Forecast Evidence Summary',
      columns: [
        { key: 'insight', label: 'Evidence Statement' },
      ],
      emptyHint: 'No forecast explanation statements available.',
      getRows: (c) => c.evaluation.analytics.insights.map((txt) => ({ insight: txt })),
    },
  },

  'ai-insights/recommended-actions': {
    routeId: 'ai-insights/recommended-actions',
    domain: 'insights',
    title: 'Recommended Actions',
    subtitle: 'Prioritized executive actions backed by connected KPI evidence.',
    kpis: [
      { id: 'ra_cnt', label: 'Active Recommendations', badge: 'INSIGHT', formula: 'Data-backed insights generated from current window.', sourceFields: 'analytics.insights', getValue: (c) => String(c.evaluation.analytics.insights.length) },
      { id: 'ra_stalled', label: 'Stalled Deals Needing Action', badge: 'SNAPSHOT', formula: 'Open deals aged > 30 days.', sourceFields: 'dealAgingRows', getValue: (c) => String(c.evaluation.crm.dealAgingRows.filter((d) => d.stalled).length) },
    ],
    charts: [
      {
        id: 'ra_owners', title: 'Deals by Owner', subtitle: 'Assign follow-up ownership', badge: 'Ownership',
        type: 'bar', xKey: 'owner',
        series: [{ key: 'deals', label: 'Deals', color: '#4F46E5' }],
        emptyHint: 'Requires owner_name on CRM records.',
        getData: (c) => c.evaluation.crm.salespersonPerformance,
      },
    ],
    table: {
      title: 'Action Queue',
      columns: [
        { key: 'action', label: 'Recommended Action' },
        { key: 'evidence', label: 'Supporting Source' },
      ],
      emptyHint: 'Connect data sources to generate prioritized action recommendations.',
      getRows: (c) =>
        c.evaluation.analytics.insights.map((txt) => ({
          action: txt,
          evidence: `Window: ${c.evaluation.resolvedWindow.label}`,
        })),
    },
  },
};

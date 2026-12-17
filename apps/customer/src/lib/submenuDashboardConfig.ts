import { formatCurrencyValue } from './currency';
import { computeSignupCohortRetention } from './cohortRetentionEngine';
import { DomainFilterEvaluation } from './domainFilterEngine';
import type { ChartSeriesSpec, DomainChartType, TableColumnSpec } from '../components/DomainDashboardWidgets';

export type DomainKey = 'crm' | 'marketing' | 'ads' | 'customer' | 'revenue' | 'insights';

export interface SubmenuEvalContext {
  evaluation: DomainFilterEvaluation;
  manualHistory?: any[];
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
  type: DomainChartType;
  xKey?: string;
  xLabel?: string;
  yLabel?: string;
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

function eid(r: any): string {
  return String(r?.providerRecordId || r?.id || '');
}

function groupCount(rows: any[], keyFn: (r: any) => string, valFn?: (r: any) => number) {
  const map = new Map<string, { name: string; count: number; value: number; matchIds: string[] }>();
  for (const r of rows) {
    const k = keyFn(r);
    if (!k) continue;
    const cur = map.get(k) || { name: k, count: 0, value: 0, matchIds: [] };
    cur.count += 1;
    cur.value += valFn ? valFn(r) : 0;
    const id = eid(r);
    if (id) cur.matchIds.push(id);
    map.set(k, cur);
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

function leadRowsOf(c: SubmenuEvalContext) {
  return c.evaluation.matchingEntities.filter((e) => e.entityType === 'leads');
}
function oppRowsOf(c: SubmenuEvalContext) {
  return c.evaluation.matchingEntities.filter((e) => e.entityType === 'opportunities');
}
function webRowsOf(c: SubmenuEvalContext) {
  return c.evaluation.matchingEntities.filter((e) => e.entityType === 'website_analytics');
}
function adRowsOf(c: SubmenuEvalContext) {
  return c.evaluation.matchingEntities.filter((e) => e.entityType === 'marketing_campaigns');
}
function customerRowsOf(c: SubmenuEvalContext) {
  return c.evaluation.matchingEntities.filter((e) => e.entityType === 'customers' || e.entityType === 'accounts');
}

function buildHeatmapFromPairs(rows: any[], rowFn: (r: any) => string, colFn: (r: any) => string, valFn?: (r: any) => number) {
  const map = new Map<string, { row: string; col: string; value: number; matchIds: string[] }>();
  for (const r of rows) {
    const row = rowFn(r);
    const col = colFn(r);
    if (!row || !col) continue;
    const key = `${row}::${col}`;
    const cur = map.get(key) || { row, col, value: 0, matchIds: [] };
    cur.value += valFn ? valFn(r) : 1;
    const id = eid(r);
    if (id) cur.matchIds.push(id);
    map.set(key, cur);
  }
  return Array.from(map.values());
}

function buildQuantileBox(label: string, values: number[]) {
  if (values.length < 3) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const q = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1)))];
  return {
    label,
    min: sorted[0],
    q1: q(0.25),
    median: q(0.5),
    q3: q(0.75),
    max: sorted[sorted.length - 1],
    count: sorted.length,
  };
}

function buildForecastFan(series: Array<{ period: string; revenue: number }>) {
  if (series.length < 2) return [];
  const last = series[series.length - 1].revenue;
  const prev = series[series.length - 2].revenue;
  const step = last - prev;
  const spread = Math.max(Math.abs(step) * 0.6, last * 0.08);
  const out = series.map((s) => ({
    period: s.period,
    actual: s.revenue as number | null,
    forecast: null as number | null,
    low: null as number | null,
    high: null as number | null,
  }));
  const proj1 = Math.max(0, Math.round(last + step));
  const proj2 = Math.max(0, Math.round(last + step * 2));
  out.push({ period: 'Next +1', actual: null, forecast: proj1, low: Math.max(0, Math.round(proj1 - spread)), high: Math.round(proj1 + spread) });
  out.push({ period: 'Next +2', actual: null, forecast: proj2, low: Math.max(0, Math.round(proj2 - spread * 1.4)), high: Math.round(proj2 + spread * 1.4) });
  return out;
}

export const SUBMENU_DASHBOARDS: Record<string, SubmenuDashboardSpec> = {
  // ═══════════════════════════════════════════════════════════════════════════
  // CRM INTELLIGENCE (4 Consolidated Dashboards)
  // ═══════════════════════════════════════════════════════════════════════════
  'crm/lead-analytics': {
    routeId: 'crm/lead-analytics',
    domain: 'crm',
    title: 'Lead Analytics',
    subtitle: 'Analyze lead intake, source-to-status Sankey flows, owner performance matrix, and aging.',
    kpis: [
      { id: 'la_tot', label: 'Total Leads', badge: 'PERIOD', formula: 'Count of active lead records in window.', sourceFields: 'leads', getValue: (c) => fmtNum(c.evaluation.crm.totalLeads) },
      { id: 'la_qual', label: 'Qualified Leads', badge: 'COHORT', formula: 'Leads with MQL/SQL/Qualified status.', sourceFields: 'leads.lead_status', getValue: (c) => fmtNum(c.evaluation.crm.qualifiedLeads) },
      { id: 'la_rate', label: 'Lead Qualification Rate', badge: 'COHORT', formula: 'Qualified Leads ÷ Total Leads × 100', sourceFields: 'leads.lead_status', getValue: (c) => fmtNum(c.evaluation.crm.leadConversionRate, '%') },
      {
        id: 'la_disq', label: 'Disqualification Rate', badge: 'COHORT',
        formula: 'Disqualified Leads ÷ Eligible Leads × 100', sourceFields: 'leads.lead_status',
        getValue: (c) => fmtNum(c.evaluation.crm.qualification.disqualificationRatePct, '%'),
      },
      {
        id: 'la_resp', label: 'Avg First Response', badge: 'COHORT',
        formula: 'Mean (first_contacted_at − created_at) across valid leads', sourceFields: 'leads.first_contacted_at',
        missingHint: 'Requires first_contacted_at and created_at on CRM leads.',
        getValue: (c) =>
          c.evaluation.crm.responseTime.avgHours !== null
            ? `${c.evaluation.crm.responseTime.avgHours}h (${c.evaluation.crm.responseTime.leadsWithResponse} leads)`
            : 'Data not available',
      },
      {
        id: 'la_age', label: 'Average Lead Age', badge: 'SNAPSHOT',
        formula: 'Mean days elapsed since lead creation.', sourceFields: 'leads.lead_created_date',
        getValue: (c) => {
          const ages = c.evaluation.crm.dealAgingRows.map((d) => d.daysOpen).filter((v): v is number => v !== null);
          return ages.length > 0 ? `${Math.round(ages.reduce((a, b) => a + b, 0) / ages.length)} days` : 'Data not available';
        },
      },
    ],
    charts: [
      {
        id: 'la_sankey', title: 'Lead Source → Status Flow', subtitle: 'Interactive Sankey from acquisition source to status', badge: 'Sankey',
        type: 'sankey', series: [{ key: 'value', label: 'Leads' }],
        emptyHint: 'Requires lead_source and lead_status on synced lead records.',
        getData: (c) => {
          const map = new Map<string, { source: string; target: string; value: number; matchIds: string[] }>();
          for (const r of leadRowsOf(c)) {
            const src = String(r.payload?.lead_source || '').trim();
            const tgt = String(r.payload?.lead_status || '').trim();
            if (!src || !tgt) continue;
            const k = `${src}::${tgt}`;
            const cur = map.get(k) || { source: src, target: tgt, value: 0, matchIds: [] };
            cur.value++;
            const id = eid(r);
            if (id) cur.matchIds.push(id);
            map.set(k, cur);
          }
          return Array.from(map.values());
        },
      },
      {
        id: 'la_heatmap', title: 'Owner × Status Performance Matrix', subtitle: 'Click any cell to inspect matching leads', badge: 'Heatmap',
        type: 'heatmap', series: [{ key: 'value', label: 'Leads' }],
        emptyHint: 'Requires owner_name and lead_status on lead records.',
        getData: (c) => buildHeatmapFromPairs(leadRowsOf(c), (r) => String(r.payload?.owner_name || r.payload?.salesperson || 'Unassigned'), (r) => String(r.payload?.lead_status || 'Open')),
      },
      {
        id: 'la_geo_treemap', title: 'Geographical Lead Distribution', subtitle: 'Lead volume by Country / Region (CRM records only)', badge: 'Treemap',
        type: 'treemap', series: [{ key: 'value', label: 'Leads' }],
        emptyHint: 'Requires country or region on CRM lead records.',
        getData: (c) =>
          groupCount(leadRowsOf(c), (r) => String(r.payload?.country || r.payload?.region || '').trim())
            .filter((x) => x.name && x.count > 0)
            .map((x) => ({ name: x.name, value: x.count, matchIds: x.matchIds })),
      },
    ],
    table: {
      title: 'Lead Record Drill-Down',
      columns: [
        { key: 'name', label: 'Lead' },
        { key: 'source', label: 'Source' },
        { key: 'country', label: 'Country / Region' },
        { key: 'status', label: 'Status' },
        { key: 'owner', label: 'Owner' },
        { key: 'created', label: 'Created' },
      ],
      emptyHint: 'No lead records match the active window and filters.',
      getRows: (c) =>
        leadRowsOf(c).slice(0, 50).map((r) => ({
          name: r.payload?.lead_name || r.providerRecordId || '—',
          source: r.payload?.lead_source || '—',
          country: r.payload?.country || r.payload?.region || '—',
          status: r.payload?.lead_status || '—',
          owner: r.payload?.owner_name || r.payload?.salesperson || '—',
          created: r.payload?.lead_created_date || r.payload?.event_date || '—',
        })),
    },
  },

  'crm/lead-to-revenue-attribution': {
    routeId: 'crm/lead-to-revenue-attribution',
    domain: 'crm',
    title: 'Lead-to-Revenue Attribution',
    subtitle: 'Trace original lead sources and geographies through unique deal outcomes to won revenue.',
    kpis: [
      { id: 'lra_won', label: 'Attributed Won Revenue', badge: 'PERIOD', formula: 'SUM(deal_value) across unique Closed Won deals.', sourceFields: 'opportunities.deal_value, closed_status', metricRegistryId: 'attributed_won_revenue', getValue: (c) => fmtCurr(c.evaluation.crm.attributedWonRevenue, c.currency) },
      { id: 'lra_rpl', label: 'Revenue per Lead', badge: 'COHORT', formula: 'Attributed Won Revenue ÷ Total Leads', sourceFields: 'deal_value, totalLeads', metricRegistryId: 'revenue_per_lead', getValue: (c) => fmtCurr(c.evaluation.crm.revenuePerLead, c.currency) },
      {
        id: 'lra_ltc', label: 'Lead-to-Customer Rate', badge: 'COHORT',
        formula: 'Won Deals ÷ Total Leads × 100', sourceFields: 'wonDeals, totalLeads',
        getValue: (c) => {
          const w = c.evaluation.crm.wonDeals;
          const l = c.evaluation.crm.totalLeads;
          return w !== null && l !== null && l > 0 ? `${((w / l) * 100).toFixed(1)}%` : 'Data not available';
        },
      },
      {
        id: 'lra_adv', label: 'Avg Won Deal Value', badge: 'COHORT',
        formula: 'Attributed Won Revenue ÷ Won Deals', sourceFields: 'deal_value, wonDeals',
        getValue: (c) => {
          const rev = c.evaluation.crm.attributedWonRevenue;
          const w = c.evaluation.crm.wonDeals;
          return rev !== null && w !== null && w > 0 ? fmtCurr(rev / w, c.currency) : 'Data not available';
        },
      },
    ],
    charts: [
      {
        id: 'lra_sankey', title: 'Lead Source → Deal Outcome Sankey', subtitle: 'Unique deal value flow (no double-counting)', badge: 'Sankey',
        type: 'sankey', series: [{ key: 'value', label: 'Value', isCurrency: true }],
        emptyHint: 'Requires CRM opportunities with lead_source and deal_value.',
        getData: (c) => {
          const map = new Map<string, { source: string; target: string; value: number; matchIds: string[] }>();
          for (const r of oppRowsOf(c)) {
            const src = String(r.payload?.lead_source || 'Direct / Unattributed').trim();
            const out = r.payload?.closed_status === 'won' ? 'Closed Won' : r.payload?.closed_status === 'lost' ? 'Closed Lost' : 'Open Pipeline';
            const val = numOrNull(r.payload?.deal_value) ?? 0;
            if (val <= 0) continue;
            const k = `${src}::${out}`;
            const cur = map.get(k) || { source: src, target: out, value: 0, matchIds: [] };
            cur.value += val;
            const id = eid(r);
            if (id) cur.matchIds.push(id);
            map.set(k, cur);
          }
          return Array.from(map.values()).slice(0, 20);
        },
      },
      {
        id: 'lra_source_treemap', title: 'Won Revenue by Lead Source', subtitle: 'Click a source to inspect attributed deals', badge: 'Treemap',
        type: 'treemap', series: [{ key: 'value', label: 'Won Revenue', isCurrency: true }],
        emptyHint: 'Requires Closed Won opportunities with lead_source and deal_value.',
        getData: (c) =>
          groupCount(
            oppRowsOf(c).filter((r) => r.payload?.closed_status === 'won'),
            (r) => String(r.payload?.lead_source || 'Direct / Unattributed').trim(),
            (r) => numOrNull(r.payload?.deal_value) ?? 0
          ).filter((x) => x.value > 0),
      },
      {
        id: 'lra_geo_heatmap', title: 'Region × Lead Source Won Value', subtitle: 'Attributed won deal value by geography & source', badge: 'Heatmap',
        type: 'heatmap', series: [{ key: 'value', label: 'Won Revenue', isCurrency: true }],
        emptyHint: 'Requires country/region and lead_source on Closed Won deals.',
        getData: (c) =>
          buildHeatmapFromPairs(
            oppRowsOf(c).filter((r) => r.payload?.closed_status === 'won'),
            (r) => String(r.payload?.country || r.payload?.region || 'Unspecified'),
            (r) => String(r.payload?.lead_source || 'Direct'),
            (r) => numOrNull(r.payload?.deal_value) ?? 0
          ),
      },
    ],
    table: {
      title: 'Attributed Lead-to-Revenue Ledger',
      columns: [
        { key: 'region', label: 'Country / Region' },
        { key: 'leads', label: 'Leads', align: 'right' },
        { key: 'qualified', label: 'Qualified', align: 'right' },
        { key: 'wonDeals', label: 'Won Deals', align: 'right' },
        { key: 'wonRevenue', label: 'Won Revenue', align: 'right' },
      ],
      emptyHint: 'No geographical or source-attributed CRM records in active window.',
      getRows: (c) =>
        c.evaluation.crm.geoBreakdown.map((g) => ({
          region: g.region,
          leads: g.leads,
          qualified: g.qualified,
          wonDeals: g.wonDeals,
          wonRevenue: fmtCurr(g.wonRevenue, c.currency),
        })),
    },
  },

  'crm/pipeline-deal-intelligence': {
    routeId: 'crm/pipeline-deal-intelligence',
    domain: 'crm',
    title: 'Pipeline & Deal Intelligence',
    subtitle: 'Stage funnel, deal aging heatmap, pipeline concentration treemap, and size vs cycle scatter.',
    kpis: [
      { id: 'pdi_opps', label: 'Open Opportunities', badge: 'SNAPSHOT', formula: 'Count of non-closed deals.', sourceFields: 'opportunities.closed_status', getValue: (c) => fmtNum(c.evaluation.crm.openOpportunities) },
      { id: 'pdi_val', label: 'Open Pipeline Value', badge: 'SNAPSHOT', formula: 'Sum of open deal_value.', sourceFields: 'opportunities.deal_value', metricRegistryId: 'pipeline_value', getValue: (c) => fmtCurr(c.evaluation.crm.openPipelineValue, c.currency) },
      {
        id: 'pdi_stalled', label: 'Stalled Deals (>30d)', badge: 'SNAPSHOT',
        formula: 'Open deals aged > 30 days.', sourceFields: 'opportunities.created_at',
        getValue: (c) => (c.evaluation.crm.dealAgingRows.length > 0 ? String(c.evaluation.crm.dealAgingRows.filter((d) => d.stalled).length) : 'Data not available'),
      },
      { id: 'pdi_cov', label: 'Pipeline Coverage', badge: 'SNAPSHOT', formula: 'Open Pipeline ÷ Recognized Revenue', sourceFields: 'pipelineValue, totalRevenue', getValue: (c) => (c.evaluation.crm.pipelineCoverage !== null ? `${c.evaluation.crm.pipelineCoverage}x` : 'Data not available') },
    ],
    charts: [
      {
        id: 'pdi_funnel', title: 'Pipeline Stage Funnel', subtitle: 'Click a stage to inspect deals', badge: 'Funnel',
        type: 'funnel', xKey: 'name', series: [{ key: 'value', label: 'Count' }],
        emptyHint: 'Connect CRM or import opportunities with opportunity_stage.',
        getData: (c) =>
          c.evaluation.crm.stageDistribution.map((s) => ({
            name: s.name,
            value: s.count,
            matchIds: oppRowsOf(c)
              .filter((r) => String(r.payload?.opportunity_stage || r.payload?.lead_status || '').trim() === s.name)
              .map(eid)
              .filter(Boolean) as string[],
          })),
      },
      {
        id: 'pdi_treemap', title: 'Pipeline Concentration Treemap', subtitle: 'Share of pipeline value by stage', badge: 'Treemap',
        type: 'treemap', series: [{ key: 'value', label: 'Value', isCurrency: true }],
        emptyHint: 'Requires opportunity_stage and deal_value.',
        getData: (c) =>
          c.evaluation.crm.stageDistribution
            .filter((s) => s.value > 0)
            .map((s) => ({
              name: s.name,
              value: s.value,
              sublabel: `${s.count} deals`,
              matchIds: oppRowsOf(c)
                .filter((r) => String(r.payload?.opportunity_stage || r.payload?.lead_status || '').trim() === s.name)
                .map(eid)
                .filter(Boolean) as string[],
            })),
      },
      {
        id: 'pdi_scatter', title: 'Deal Size vs Age Scatter', subtitle: 'Identify large aging deals at risk', badge: 'Scatter',
        type: 'scatter', xLabel: 'Days Open', yLabel: 'Deal Value',
        series: [{ key: 'x', label: 'Days Open' }, { key: 'y', label: 'Deal Value', isCurrency: true }],
        emptyHint: 'Requires open opportunities with deal_value and creation dates.',
        getData: (c) =>
          c.evaluation.crm.dealAgingRows
            .filter((d) => d.daysOpen !== null && d.value !== null)
            .map((d) => ({ name: d.name, x: d.daysOpen!, y: d.value!, z: d.value!, entityId: d.id })),
      },
      {
        id: 'pdi_heatmap', title: 'Owner × Stage Pipeline Heatmap', subtitle: 'Deal value concentration across owners', badge: 'Heatmap',
        type: 'heatmap', series: [{ key: 'value', label: 'Value', isCurrency: true }],
        emptyHint: 'Requires owner_name and opportunity_stage.',
        getData: (c) => buildHeatmapFromPairs(oppRowsOf(c), (r) => String(r.payload?.owner_name || r.payload?.salesperson || 'Unassigned'), (r) => String(r.payload?.opportunity_stage || 'Open'), (r) => numOrNull(r.payload?.deal_value) ?? 0),
      },
    ],
    table: {
      title: 'Open & Stalled Deal Monitor',
      columns: [
        { key: 'name', label: 'Deal' },
        { key: 'owner', label: 'Owner' },
        { key: 'stage', label: 'Stage' },
        { key: 'value', label: 'Value', align: 'right' },
        { key: 'days', label: 'Days Open', align: 'right' },
      ],
      emptyHint: 'No active deals found in window.',
      getRows: (c) =>
        c.evaluation.crm.dealAgingRows.map((d) => ({
          name: d.name,
          owner: d.owner,
          stage: d.stage,
          value: d.value !== null ? formatCurrencyValue(d.value, c.currency) : '—',
          days: d.daysOpen !== null ? `${d.daysOpen}d${d.stalled ? ' (Stalled)' : ''}` : '—',
        })),
    },
  },

  'crm/sales-performance': {
    routeId: 'crm/sales-performance',
    domain: 'crm',
    title: 'Sales Performance',
    subtitle: 'Salesperson performance matrix, Sales Velocity equation, and Win Rate vs Deal Size quadrant.',
    kpis: [
      { id: 'sp_vel', label: 'Sales Velocity', badge: 'COHORT', formula: '(Opportunities × Avg Deal Value × (Win Rate / 100)) ÷ Avg Sales Cycle', sourceFields: 'openOpportunities, avgDealValue, winRate, avgSalesCycle', getValue: (c) => fmtCurr(c.evaluation.crm.salesVelocity, c.currency, '/day') },
      { id: 'sp_acv', label: 'Average Deal Value', badge: 'COHORT', formula: 'Mean deal_value across CRM opportunities.', sourceFields: 'opportunities.deal_value', getValue: (c) => fmtCurr(c.evaluation.crm.avgDealValue, c.currency) },
      { id: 'sp_win', label: 'Win Rate', badge: 'COHORT', formula: 'Won Deals ÷ (Won + Lost) × 100', sourceFields: 'opportunities.closed_status', metricRegistryId: 'win_rate', getValue: (c) => fmtNum(c.evaluation.crm.winRate, '%') },
      { id: 'sp_cyc', label: 'Avg Sales Cycle', badge: 'COHORT', formula: 'Average days to close.', sourceFields: 'cycleDays', getValue: (c) => fmtNum(c.evaluation.crm.avgSalesCycle, ' days') },
    ],
    charts: [
      {
        id: 'sp_quad', title: 'Owner Win Rate vs Deal Value Quadrant', subtitle: 'Bubble size = total deals owned', badge: 'Quadrant',
        type: 'scatter', xLabel: 'Total Deal Value', yLabel: 'Won Deals',
        series: [{ key: 'x', label: 'Value', isCurrency: true }, { key: 'y', label: 'Won Deals' }],
        emptyHint: 'Requires owner_name and deal_value on CRM opportunities.',
        getData: (c) => c.evaluation.crm.salespersonPerformance.map((p) => ({ name: p.owner, x: p.value, y: p.won, z: p.deals })),
      },
      {
        id: 'sp_box', title: 'Deal Value Distribution (Box Plot)', subtitle: 'Min, Q1, Median, Q3, Max across deals', badge: 'Box Plot',
        type: 'boxplot', series: [{ key: 'median', label: 'Median', isCurrency: true }],
        emptyHint: 'Requires at least 3 opportunity deal_value records.',
        getData: (c) => {
          const vals = oppRowsOf(c).map((r) => numOrNull(r.payload?.deal_value)).filter((v): v is number => v !== null);
          const box = buildQuantileBox('All Deals', vals);
          return box ? [box] : [];
        },
      },
    ],
    table: {
      title: 'Team / Owner Comparison',
      columns: [
        { key: 'owner', label: 'Salesperson' },
        { key: 'deals', label: 'Deals', align: 'right' },
        { key: 'won', label: 'Won', align: 'right' },
        { key: 'value', label: 'Total Value', align: 'right' },
      ],
      emptyHint: 'No salesperson performance records available.',
      getRows: (c) =>
        c.evaluation.crm.salespersonPerformance.map((r) => ({
          owner: r.owner,
          deals: r.deals,
          won: r.won,
          value: formatCurrencyValue(r.value, c.currency),
        })),
    },
  },

  'crm/forecast-win-loss': {
    routeId: 'crm/forecast-win-loss',
    domain: 'crm',
    title: 'Forecast & Win/Loss',
    subtitle: 'Forecast fan chart, weighted pipeline bridge, and won vs lost outcome treemap.',
    kpis: [
      { id: 'fwl_won', label: 'Won Deals', badge: 'PERIOD', formula: 'Closed won count.', sourceFields: 'closed_status', getValue: (c) => fmtNum(c.evaluation.crm.wonDeals) },
      { id: 'fwl_lost', label: 'Lost Deals', badge: 'PERIOD', formula: 'Closed lost count.', sourceFields: 'closed_status', getValue: (c) => fmtNum(c.evaluation.crm.lostDeals) },
      { id: 'fwl_win', label: 'Win Rate', badge: 'COHORT', formula: 'Won ÷ (Won + Lost) × 100', sourceFields: 'closed_status', getValue: (c) => fmtNum(c.evaluation.crm.winRate, '%') },
      { id: 'fwl_pipe', label: 'Open Pipeline', badge: 'SNAPSHOT', formula: 'Sum of open deal_value.', sourceFields: 'deal_value', getValue: (c) => fmtCurr(c.evaluation.crm.openPipelineValue, c.currency) },
      {
        id: 'fwl_slip', label: 'Close-Date Slippage', badge: 'COHORT',
        formula: 'Deals closed after expected_close_date.', sourceFields: 'expected_close_date, actual_close_date',
        missingHint: 'Requires expected_close_date and actual_close_date on CRM deals.',
        getValue: (c) =>
          c.evaluation.crm.stageHistory.closeDateSlippageCount !== null
            ? `${c.evaluation.crm.stageHistory.closeDateSlippageCount} deals`
            : 'Data not available',
      },
    ],
    charts: [
      {
        id: 'fwl_fan', title: 'Revenue Forecast Fan Chart', subtitle: 'Historical baseline + variance band (requires 2+ periods)', badge: 'Forecast Fan',
        type: 'forecast_fan', series: [{ key: 'actual', label: 'Revenue', isCurrency: true }],
        emptyHint: 'Store 2+ reporting periods with recognized revenue to generate a forecast fan.',
        getData: (c) => buildForecastFan(c.evaluation.analytics.revenueTrendSeries),
      },
      {
        id: 'fwl_treemap', title: 'Won vs Lost Outcome Treemap', subtitle: 'Proportional deal outcome breakdown', badge: 'Treemap',
        type: 'treemap', series: [{ key: 'value', label: 'Deals' }],
        emptyHint: 'Requires closed_status (won/lost) on CRM deals.',
        getData: (c) => {
          const { wonDeals, lostDeals } = c.evaluation.crm;
          if (wonDeals === null && lostDeals === null) return [];
          return [
            { name: 'Closed Won', value: wonDeals ?? 0 },
            { name: 'Closed Lost', value: lostDeals ?? 0 },
          ].filter((x) => x.value > 0);
        },
      },
      {
        id: 'fwl_loss_reasons', title: 'Lost Deal Reasons Treemap', subtitle: 'Lost pipeline value by recorded loss reason', badge: 'Treemap',
        type: 'treemap', series: [{ key: 'value', label: 'Lost Value', isCurrency: true }],
        emptyHint: 'Requires closed_status = lost and loss_reason on CRM opportunities.',
        getData: (c) =>
          c.evaluation.crm.lossAnalysis.lossReasons
            .filter((r) => r.value > 0 || r.count > 0)
            .map((r) => ({
              name: r.reason,
              value: r.value > 0 ? r.value : r.count,
              sublabel: `${r.count} lost`,
              matchIds: r.matchIds,
            })),
      },
    ],
    table: {
      title: 'Forecastable Deals & Outcomes',
      columns: [
        { key: 'deal', label: 'Deal' },
        { key: 'stage', label: 'Stage' },
        { key: 'status', label: 'Outcome' },
        { key: 'val', label: 'Value', align: 'right' },
      ],
      emptyHint: 'No deal outcome records found.',
      getRows: (c) =>
        oppRowsOf(c).slice(0, 40).map((r) => ({
          deal: r.payload?.deal_name || r.providerRecordId || '—',
          stage: r.payload?.opportunity_stage || '—',
          status: r.payload?.closed_status || 'open',
          val: numOrNull(r.payload?.deal_value) !== null ? formatCurrencyValue(Number(r.payload.deal_value), c.currency) : '—',
        })),
    },
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // MARKETING INTELLIGENCE (3 Consolidated Dashboards)
  // ═══════════════════════════════════════════════════════════════════════════
  'marketing/traffic-acquisition': {
    routeId: 'marketing/traffic-acquisition',
    domain: 'marketing',
    title: 'Traffic & Acquisition',
    subtitle: 'Acquisition channel Sankey, traffic contribution treemap, and engagement KPIs from GA4 & Sheets.',
    showTrafficWidget: true,
    kpis: [
      { id: 'ta_vis', label: 'Unique Visitors', badge: 'PERIOD', formula: 'Sum of unique visitors.', sourceFields: 'visitors', getValue: (c) => fmtNum(c.evaluation.analytics.current.visitors) },
      { id: 'ta_ses', label: 'Sessions', badge: 'PERIOD', formula: 'Sum of sessions (GA4/Sheets or Clarity).', sourceFields: 'sessions / clarity_sessions', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'sessions') ?? sumField(webRowsOf(c), 'clarity_sessions')) },
      { id: 'ta_pv', label: 'Page Views', badge: 'PERIOD', formula: 'Sum of page_views.', sourceFields: 'page_views', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'page_views')) },
      {
        id: 'ta_eng', label: 'Engagement Rate', badge: 'COHORT', formula: 'Engaged Sessions ÷ Sessions × 100', sourceFields: 'engaged_sessions, sessions',
        getValue: (c) => {
          const eng = sumField(webRowsOf(c), 'engaged_sessions');
          const s = sumField(webRowsOf(c), 'sessions');
          return eng !== null && s !== null && s > 0 ? `${((eng / s) * 100).toFixed(1)}%` : 'Data not available';
        },
      },
      {
        id: 'ta_clarity_friction', label: 'UX Friction Signals (Clarity)', badge: 'COHORT',
        formula: 'Rage Clicks + Dead Clicks from Microsoft Clarity.', sourceFields: 'rage_clicks, dead_clicks',
        missingHint: 'Connect Microsoft Clarity in Integration Centre to measure UX friction.',
        getValue: (c) => {
          const clarityRows = webRowsOf(c).filter((r) => r.provider === 'microsoft_clarity');
          if (clarityRows.length === 0) return 'Data not available';
          const rage = sumField(clarityRows, 'rage_clicks') ?? 0;
          const dead = sumField(clarityRows, 'dead_clicks') ?? 0;
          return fmtNum(rage + dead);
        },
      },
    ],
    charts: [
      {
        id: 'ta_treemap', title: 'Traffic Contribution Treemap', subtitle: 'Visitor share by acquisition channel', badge: 'Treemap',
        type: 'treemap', series: [{ key: 'value', label: 'Visitors' }],
        emptyHint: 'Connect GA4 or import a Website Traffic sheet with channel columns.',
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
        id: 'ta_sankey', title: 'Source → Channel Acquisition Sankey', subtitle: 'Click a flow to inspect matching traffic rows', badge: 'Sankey',
        type: 'sankey', series: [{ key: 'value', label: 'Sessions' }],
        emptyHint: 'Requires source and channel fields (provided automatically by GA4 acquisition sync).',
        getData: (c) => {
          const map = new Map<string, { source: string; target: string; value: number; matchIds: string[] }>();
          for (const r of webRowsOf(c)) {
            const src = String(r.payload?.source || '').trim();
            const ch = String(r.payload?.channel || '').trim();
            const ses = numOrNull(r.payload?.channel_sessions ?? r.payload?.sessions) ?? 0;
            if (!src || !ch || ses <= 0) continue;
            const k = `${src}::${ch}`;
            const cur = map.get(k) || { source: src, target: ch, value: 0, matchIds: [] };
            cur.value += ses;
            const id = eid(r);
            if (id) cur.matchIds.push(id);
            map.set(k, cur);
          }
          return Array.from(map.values()).slice(0, 15);
        },
      },
    ],
    table: {
      title: 'Channel & Traffic Breakdown',
      columns: [
        { key: 'date', label: 'Date / Period' },
        { key: 'channel', label: 'Channel' },
        { key: 'visitors', label: 'Visitors', align: 'right' },
        { key: 'sessions', label: 'Sessions', align: 'right' },
      ],
      emptyHint: 'No traffic records available in active window.',
      getRows: (c) =>
        webRowsOf(c).slice(0, 50).map((r) => ({
          date: r.payload?.event_date || r.reportingPeriod || '—',
          channel: r.payload?.channel || r.payload?.ga4_report_type || '—',
          visitors: r.payload?.visitors ?? '—',
          sessions: r.payload?.sessions ?? r.payload?.channel_sessions ?? r.payload?.clarity_sessions ?? '—',
        })),
    },
  },

  'marketing/visitor-behaviour-landing': {
    routeId: 'marketing/visitor-behaviour-landing',
    domain: 'marketing',
    title: 'Visitor Behaviour & Landing Pages',
    subtitle: 'Landing page treemap, device × country heatmap, and Microsoft Clarity UX friction & scroll depth.',
    kpis: [
      { id: 'vbl_ret', label: 'Returning Visitors', badge: 'PERIOD', formula: 'Sum of returning_visitors.', sourceFields: 'returning_visitors', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'returning_visitors')) },
      { id: 'vbl_ses', label: 'Landing Page Sessions', badge: 'PERIOD', formula: 'Sum of landing page sessions.', sourceFields: 'landing_page_sessions / sessions / clarity_sessions', getValue: (c) => fmtNum(sumField(webRowsOf(c), 'landing_page_sessions') ?? sumField(webRowsOf(c), 'sessions') ?? sumField(webRowsOf(c), 'clarity_sessions')) },
      {
        id: 'vbl_pps', label: 'Pages per Session', badge: 'COHORT', formula: 'Page Views ÷ Sessions', sourceFields: 'page_views, sessions',
        getValue: (c) => {
          const pv = sumField(webRowsOf(c), 'page_views');
          const s = sumField(webRowsOf(c), 'sessions');
          return pv !== null && s !== null && s > 0 ? (pv / s).toFixed(2) : 'Data not available';
        },
      },
      {
        id: 'vbl_scroll', label: 'Avg Scroll Depth (Clarity)', badge: 'COHORT',
        formula: 'Mean scroll depth % across Microsoft Clarity records.', sourceFields: 'avg_scroll_depth',
        missingHint: 'Connect Microsoft Clarity to measure scroll depth.',
        getValue: (c) => {
          const vals = webRowsOf(c)
            .filter((r) => r.provider === 'microsoft_clarity')
            .map((r) => numOrNull(r.payload?.avg_scroll_depth))
            .filter((v): v is number => v !== null);
          return vals.length > 0 ? `${(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)}%` : 'Data not available';
        },
      },
      {
        id: 'vbl_rage', label: 'Rage & Dead Clicks (Clarity)', badge: 'COHORT',
        formula: 'Sum of rage_clicks + dead_clicks from Microsoft Clarity.', sourceFields: 'rage_clicks, dead_clicks',
        missingHint: 'Connect Microsoft Clarity to measure rage and dead clicks.',
        getValue: (c) => {
          const clarityRows = webRowsOf(c).filter((r) => r.provider === 'microsoft_clarity');
          if (clarityRows.length === 0) return 'Data not available';
          return fmtNum((sumField(clarityRows, 'rage_clicks') ?? 0) + (sumField(clarityRows, 'dead_clicks') ?? 0));
        },
      },
    ],
    charts: [
      {
        id: 'vbl_treemap', title: 'Landing Page Traffic Treemap', subtitle: 'Click a page to inspect matching records', badge: 'Treemap',
        type: 'treemap', series: [{ key: 'value', label: 'Sessions' }],
        emptyHint: 'Requires landing_page and sessions columns (from GA4, Clarity, or Google Sheets).',
        getData: (c) =>
          groupCount(webRowsOf(c), (r) => String(r.payload?.landing_page || '').trim(), (r) => numOrNull(r.payload?.landing_page_sessions ?? r.payload?.sessions ?? r.payload?.clarity_sessions) ?? 0)
            .filter((x) => x.value > 0)
            .slice(0, 12),
      },
      {
        id: 'vbl_heatmap', title: 'Device × Country Activity Heatmap', subtitle: 'Sessions across devices and geographies', badge: 'Heatmap',
        type: 'heatmap', series: [{ key: 'value', label: 'Sessions' }],
        emptyHint: 'Requires device and country dimensions (synced via GA4).',
        getData: (c) => buildHeatmapFromPairs(webRowsOf(c), (r) => String(r.payload?.device || '').trim(), (r) => String(r.payload?.country || '').trim(), (r) => numOrNull(r.payload?.geo_sessions ?? r.payload?.sessions) ?? 1).slice(0, 30),
      },
      {
        id: 'vbl_clarity_friction', title: 'Page UX Friction (Microsoft Clarity)', subtitle: 'Rage clicks and dead clicks by landing page', badge: 'Bar',
        type: 'bar', xKey: 'page',
        series: [
          { key: 'rageClicks', label: 'Rage Clicks', color: '#EF4444' },
          { key: 'deadClicks', label: 'Dead Clicks', color: '#F59E0B' },
        ],
        emptyHint: 'Connect Microsoft Clarity in Integration Centre to inspect page-level rage & dead clicks.',
        getData: (c) =>
          webRowsOf(c)
            .filter((r) => r.provider === 'microsoft_clarity' && r.payload?.landing_page)
            .map((r) => ({
              page: String(r.payload.landing_page).slice(0, 36),
              rageClicks: numOrNull(r.payload.rage_clicks) ?? 0,
              deadClicks: numOrNull(r.payload.dead_clicks) ?? 0,
            }))
            .filter((x) => x.rageClicks > 0 || x.deadClicks > 0)
            .slice(0, 10),
      },
    ],
    table: {
      title: 'Landing Page Performance Table',
      columns: [
        { key: 'url', label: 'Landing Page' },
        { key: 'records', label: 'Records', align: 'right' },
        { key: 'sessions', label: 'Sessions', align: 'right' },
      ],
      emptyHint: 'No landing page records found.',
      getRows: (c) =>
        groupCount(webRowsOf(c), (r) => String(r.payload?.landing_page || '').trim(), (r) => numOrNull(r.payload?.landing_page_sessions ?? r.payload?.sessions) ?? 0).map((x) => ({
          url: x.name,
          records: x.count,
          sessions: x.value,
        })),
    },
  },

  'marketing/visitor-conversion': {
    routeId: 'marketing/visitor-conversion',
    domain: 'marketing',
    title: 'Visitor Conversion',
    subtitle: 'Connect website demand to identified leads and qualified CRM opportunities.',
    kpis: [
      { id: 'vc_vis', label: 'Unique Visitors', badge: 'PERIOD', formula: 'Total website visitors.', sourceFields: 'visitors', getValue: (c) => fmtNum(c.evaluation.analytics.current.visitors) },
      { id: 'vc_leads', label: 'Identified Leads', badge: 'PERIOD', formula: 'Total leads in window.', sourceFields: 'newLeads', getValue: (c) => fmtNum(c.evaluation.analytics.current.newLeads) },
      {
        id: 'vc_rate', label: 'Visitor-to-Lead Rate', badge: 'COHORT',
        formula: 'Identified Leads ÷ Unique Visitors × 100', sourceFields: 'newLeads, visitors',
        getValue: (c) => {
          const v = c.evaluation.analytics.current.visitors;
          const l = c.evaluation.analytics.current.newLeads;
          return v && v > 0 && l !== null ? `${((l / v) * 100).toFixed(2)}%` : 'Data not available';
        },
      },
    ],
    charts: [
      {
        id: 'vc_funnel', title: 'Visitor-to-Lead Funnel', subtitle: 'Visitors → Identified Leads → Qualified Leads', badge: 'Funnel',
        type: 'funnel', xKey: 'stage', series: [{ key: 'value', label: 'Count' }],
        emptyHint: 'Requires website visitors and CRM lead counts.',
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
      {
        id: 'vc_sankey', title: 'Lead Source → Qualification Sankey', subtitle: 'Attributed lead progression', badge: 'Sankey',
        type: 'sankey', series: [{ key: 'value', label: 'Leads' }],
        emptyHint: 'Requires CRM leads with lead_source and lead_status.',
        getData: (c) => {
          const map = new Map<string, { source: string; target: string; value: number; matchIds: string[] }>();
          for (const r of leadRowsOf(c)) {
            const src = String(r.payload?.lead_source || '').trim();
            const st = String(r.payload?.lead_status || '').trim();
            if (!src || !st) continue;
            const k = `${src}::${st}`;
            const cur = map.get(k) || { source: src, target: st, value: 0, matchIds: [] };
            cur.value++;
            map.set(k, cur);
          }
          return Array.from(map.values());
        },
      },
    ],
    table: {
      title: 'Conversion Sources',
      columns: [
        { key: 'source', label: 'Source' },
        { key: 'leads', label: 'Leads', align: 'right' },
        { key: 'value', label: 'Pipeline Value', align: 'right' },
      ],
      emptyHint: 'No attributed lead source records found.',
      getRows: (c) => c.evaluation.crm.leadSourcePerformance.map((r) => ({ source: r.source, leads: r.leads, value: formatCurrencyValue(r.value, c.currency) })),
    },
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // ADS & SOCIAL INTELLIGENCE (3 Consolidated Dashboards)
  // ═══════════════════════════════════════════════════════════════════════════
  'ads/campaign-performance': {
    routeId: 'ads/campaign-performance',
    domain: 'ads',
    title: 'Campaign Performance',
    subtitle: 'Campaign spend vs conversion bubble chart, budget treemap, and ROI bridge.',
    kpis: [
      { id: 'cp_spend', label: 'Campaign Spend', badge: 'PERIOD', formula: 'Sum of marketing_campaigns.spend.', sourceFields: 'spend', getValue: (c) => fmtCurr(sumField(adRowsOf(c), 'spend') ?? c.evaluation.analytics.current.marketingSpend, c.currency) },
      { id: 'cp_imp', label: 'Impressions', badge: 'PERIOD', formula: 'Sum of impressions.', sourceFields: 'impressions', getValue: (c) => fmtNum(sumField(adRowsOf(c), 'impressions')) },
      { id: 'cp_clk', label: 'Clicks', badge: 'PERIOD', formula: 'Sum of clicks.', sourceFields: 'clicks', getValue: (c) => fmtNum(sumField(adRowsOf(c), 'clicks')) },
      { id: 'cp_conv', label: 'Conversions', badge: 'PERIOD', formula: 'Sum of conversions.', sourceFields: 'conversions', getValue: (c) => fmtNum(sumField(adRowsOf(c), 'conversions')) },
    ],
    charts: [
      {
        id: 'cp_bubble', title: 'Spend vs Conversions Bubble Chart', subtitle: 'Bubble size = impressions', badge: 'Bubble',
        type: 'scatter', xLabel: 'Spend', yLabel: 'Conversions',
        series: [{ key: 'x', label: 'Spend', isCurrency: true }, { key: 'y', label: 'Conversions' }],
        emptyHint: 'Import campaign spend & conversions via Google Sheets (direct ad connectors awaiting OAuth).',
        getData: (c) =>
          adRowsOf(c)
            .filter((r) => numOrNull(r.payload?.spend) !== null && numOrNull(r.payload?.conversions) !== null)
            .map((r) => ({
              name: String(r.payload?.campaign_name || eid(r)),
              x: Number(r.payload.spend),
              y: Number(r.payload.conversions),
              z: numOrNull(r.payload?.impressions) ?? 100,
              entityId: eid(r),
            })),
      },
      {
        id: 'cp_treemap', title: 'Campaign Spend Treemap', subtitle: 'Share of budget per campaign', badge: 'Treemap',
        type: 'treemap', series: [{ key: 'value', label: 'Spend', isCurrency: true }],
        emptyHint: 'Requires campaign_name and spend.',
        getData: (c) => groupCount(adRowsOf(c), (r) => String(r.payload?.campaign_name || '').trim(), (r) => numOrNull(r.payload?.spend) ?? 0).filter((x) => x.value > 0),
      },
    ],
    table: {
      title: 'Campaign Performance Table',
      columns: [
        { key: 'campaign', label: 'Campaign' },
        { key: 'channel', label: 'Platform' },
        { key: 'spend', label: 'Spend', align: 'right' },
        { key: 'conversions', label: 'Conversions', align: 'right' },
      ],
      emptyHint: 'No campaign records found.',
      getRows: (c) =>
        adRowsOf(c).slice(0, 50).map((r) => ({
          campaign: r.payload?.campaign_name || '—',
          channel: r.payload?.channel || r.payload?.platform || '—',
          spend: numOrNull(r.payload?.spend) !== null ? formatCurrencyValue(Number(r.payload.spend), c.currency) : '—',
          conversions: r.payload?.conversions ?? '—',
        })),
    },
  },

  'ads/paid-social-analytics': {
    routeId: 'ads/paid-social-analytics',
    domain: 'ads',
    title: 'Paid & Social Analytics',
    subtitle: 'Platform performance heatmap, CPC, CPL, and paid/social engagement metrics.',
    kpis: [
      { id: 'ps_spend', label: 'Ad Spend', badge: 'PERIOD', formula: 'Sum of spend.', sourceFields: 'spend', getValue: (c) => fmtCurr(sumField(adRowsOf(c), 'spend'), c.currency) },
      {
        id: 'ps_cpc', label: 'CPC', badge: 'COHORT', formula: 'Spend ÷ Clicks', sourceFields: 'spend, clicks',
        getValue: (c) => {
          const sp = sumField(adRowsOf(c), 'spend');
          const cl = sumField(adRowsOf(c), 'clicks');
          return sp !== null && cl !== null && cl > 0 ? fmtCurr(sp / cl, c.currency) : 'Data not available';
        },
      },
      {
        id: 'ps_cpl', label: 'CPL', badge: 'COHORT', formula: 'Spend ÷ Conversions', sourceFields: 'spend, conversions',
        getValue: (c) => {
          const sp = sumField(adRowsOf(c), 'spend');
          const cv = sumField(adRowsOf(c), 'conversions');
          return sp !== null && cv !== null && cv > 0 ? fmtCurr(sp / cv, c.currency) : 'Data not available';
        },
      },
    ],
    charts: [
      {
        id: 'ps_heatmap', title: 'Platform × Campaign Spend Heatmap', subtitle: 'Click a cell to inspect campaign records', badge: 'Heatmap',
        type: 'heatmap', series: [{ key: 'value', label: 'Spend', isCurrency: true }],
        emptyHint: 'Requires platform/channel and campaign_name records.',
        getData: (c) => buildHeatmapFromPairs(adRowsOf(c), (r) => String(r.payload?.channel || r.payload?.platform || 'Paid'), (r) => String(r.payload?.campaign_name || 'Campaign'), (r) => numOrNull(r.payload?.spend) ?? 0),
      },
    ],
    table: {
      title: 'Platform & Ad Details',
      columns: [
        { key: 'channel', label: 'Platform' },
        { key: 'campaign', label: 'Campaign' },
        { key: 'clicks', label: 'Clicks', align: 'right' },
        { key: 'impressions', label: 'Impressions', align: 'right' },
      ],
      emptyHint: 'No paid/social records found.',
      getRows: (c) =>
        adRowsOf(c).slice(0, 50).map((r) => ({
          channel: r.payload?.channel || r.payload?.platform || '—',
          campaign: r.payload?.campaign_name || '—',
          clicks: r.payload?.clicks ?? '—',
          impressions: r.payload?.impressions ?? '—',
        })),
    },
  },

  'ads/attribution-return': {
    routeId: 'ads/attribution-return',
    domain: 'ads',
    title: 'Attribution & Return',
    subtitle: 'Campaign ROI waterfall, ROAS, and CAC vs LTV unit-economics quadrant.',
    kpis: [
      {
        id: 'ar_roas', label: 'ROAS', badge: 'COHORT', formula: 'Attributed Revenue ÷ Advertising Spend', sourceFields: 'revenue, spend',
        getValue: (c) => {
          const rev = sumField(adRowsOf(c), 'revenue');
          const sp = sumField(adRowsOf(c), 'spend');
          return rev !== null && sp !== null && sp > 0 ? `${(rev / sp).toFixed(2)}x` : 'Data not available';
        },
      },
      {
        id: 'ar_roi', label: 'Campaign ROI', badge: 'COHORT', formula: '(Attributed Revenue − Spend) ÷ Spend × 100', sourceFields: 'revenue, spend',
        getValue: (c) => {
          const rev = sumField(adRowsOf(c), 'revenue');
          const sp = sumField(adRowsOf(c), 'spend');
          return rev !== null && sp !== null && sp > 0 ? `${(((rev - sp) / sp) * 100).toFixed(1)}%` : 'Data not available';
        },
      },
      { id: 'ar_cac', label: 'CAC', badge: 'COHORT', formula: 'Acquisition Spend ÷ New Customers', sourceFields: 'salesMarketingSpend, newCustomers', getValue: (c) => fmtCurr(c.evaluation.analytics.cohort.cac, c.currency) },
    ],
    charts: [
      {
        id: 'ar_waterfall', title: 'Campaign Spend-to-Return Waterfall', subtitle: 'Attributed revenue minus ad spend', badge: 'Waterfall',
        type: 'waterfall', series: [{ key: 'value', label: 'Amount', isCurrency: true }],
        emptyHint: 'Requires marketing_campaigns.spend and revenue.',
        getData: (c) => {
          const rev = sumField(adRowsOf(c), 'revenue');
          const sp = sumField(adRowsOf(c), 'spend');
          if (rev === null || sp === null) return [];
          return [
            { name: 'Attributed Rev', value: rev, kind: 'start' },
            { name: 'Ad Spend', value: -sp, kind: 'delta' },
            { name: 'Net Return', value: rev - sp, kind: 'total' },
          ];
        },
      },
    ],
    table: {
      title: 'Attributed Campaign Return',
      columns: [
        { key: 'campaign', label: 'Campaign' },
        { key: 'spend', label: 'Spend', align: 'right' },
        { key: 'revenue', label: 'Attributed Revenue', align: 'right' },
      ],
      emptyHint: 'No attributed campaign records found.',
      getRows: (c) =>
        adRowsOf(c).slice(0, 50).map((r) => ({
          campaign: r.payload?.campaign_name || '—',
          spend: numOrNull(r.payload?.spend) !== null ? formatCurrencyValue(Number(r.payload.spend), c.currency) : '—',
          revenue: numOrNull(r.payload?.revenue) !== null ? formatCurrencyValue(Number(r.payload.revenue), c.currency) : '—',
        })),
    },
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // CUSTOMER INTELLIGENCE (3 Consolidated Dashboards)
  // ═══════════════════════════════════════════════════════════════════════════
  'customer-intel/overview-segmentation': {
    routeId: 'customer-intel/overview-segmentation',
    domain: 'customer',
    title: 'Customer Overview & Segmentation',
    subtitle: 'Customer segment treemap, regional distribution heatmap, and acquisition metrics.',
    kpis: [
      { id: 'cos_new', label: 'New Customers', badge: 'PERIOD', formula: 'New customers acquired.', sourceFields: 'newCustomers', getValue: (c) => fmtNum(c.evaluation.analytics.current.newCustomers) },
      { id: 'cos_ret', label: 'Retention Rate', badge: 'COHORT', formula: '100 − Monthly Churn Rate', sourceFields: 'monthlyChurn', getValue: (c) => fmtNum(c.evaluation.analytics.cohort.retentionPct, '%') },
      { id: 'cos_cnt', label: 'Synced Accounts', badge: 'SNAPSHOT', formula: 'Customer/account entity count.', sourceFields: 'accounts / customers', getValue: (c) => { const n = customerRowsOf(c).length; return n > 0 ? String(n) : 'Data not available'; } },
    ],
    charts: [
      {
        id: 'cos_treemap', title: 'Customer Industry / Region Treemap', subtitle: 'Account distribution by industry or region', badge: 'Treemap',
        type: 'treemap', series: [{ key: 'value', label: 'Accounts' }],
        emptyHint: 'Connect CRM accounts or Customer sheets with industry/region.',
        getData: (c) => groupCount(customerRowsOf(c), (r) => String(r.payload?.industry || r.payload?.region || r.payload?.country || 'Unspecified')).map((x) => ({ name: x.name, value: x.count, matchIds: x.matchIds })),
      },
      {
        id: 'cos_heatmap', title: 'Source × Region Account Heatmap', subtitle: 'Account density by provider and region', badge: 'Heatmap',
        type: 'heatmap', series: [{ key: 'value', label: 'Accounts' }],
        emptyHint: 'Requires customer/account records with region or country.',
        getData: (c) => buildHeatmapFromPairs(customerRowsOf(c), (r) => String(r.provider || 'workspace'), (r) => String(r.payload?.region || r.payload?.country || 'Global')),
      },
    ],
    table: {
      title: 'Customer & Account Directory',
      columns: [
        { key: 'name', label: 'Account' },
        { key: 'industry', label: 'Industry' },
        { key: 'region', label: 'Region' },
        { key: 'source', label: 'Source' },
      ],
      emptyHint: 'No customer/account records found.',
      getRows: (c) =>
        customerRowsOf(c).slice(0, 50).map((r) => ({
          name: r.payload?.account_name || r.payload?.name || r.providerRecordId || '—',
          industry: r.payload?.industry || '—',
          region: r.payload?.region || r.payload?.country || '—',
          source: r.provider || '—',
        })),
    },
  },

  'customer-intel/retention-churn': {
    routeId: 'customer-intel/retention-churn',
    domain: 'customer',
    title: 'Retention & Churn',
    subtitle: 'Cohort retention rate, monthly churn, and historical retention curve.',
    kpis: [
      { id: 'rc_ret', label: 'Retention Rate', badge: 'COHORT', formula: '100 − Monthly Churn Rate', sourceFields: 'monthlyChurn', getValue: (c) => fmtNum(c.evaluation.analytics.cohort.retentionPct, '%') },
      { id: 'rc_churn', label: 'Monthly Churn Rate', badge: 'COHORT', formula: 'Reported monthly churn.', sourceFields: 'monthlyChurn', getValue: (c) => fmtNum(c.evaluation.analytics.current.monthlyChurn, '%') },
      { id: 'rc_new', label: 'New Customers', badge: 'PERIOD', formula: 'New customers in window.', sourceFields: 'newCustomers', getValue: (c) => fmtNum(c.evaluation.analytics.current.newCustomers) },
      {
        id: 'rc_m1', label: 'Month-1 Cohort Retention', badge: 'COHORT',
        formula: 'Retained Customers at Month 1 ÷ Original Cohort Size × 100', sourceFields: 'customers.signup_date, churn_date',
        missingHint: 'Requires customer/account records with signup_date.',
        getValue: (c) => fmtNum(computeSignupCohortRetention(c.evaluation.matchingEntities).month1RetentionPct, '%'),
      },
      {
        id: 'rc_m3', label: 'Month-3 Cohort Retention', badge: 'COHORT',
        formula: 'Retained Customers at Month 3 ÷ Original Cohort Size × 100', sourceFields: 'customers.signup_date, churn_date',
        missingHint: 'Requires customer/account records with signup_date (3+ months history).',
        getValue: (c) => fmtNum(computeSignupCohortRetention(c.evaluation.matchingEntities).month3RetentionPct, '%'),
      },
    ],
    charts: [
      {
        id: 'rc_cohort_matrix', title: 'Signup-Month Cohort Retention Matrix', subtitle: 'Retained % by signup month and months since signup', badge: 'Cohort Matrix',
        type: 'heatmap', series: [{ key: 'value', label: 'Retention %', isPercent: true }],
        emptyHint: 'Requires customer/account records with signup_date (and optional churn_date). Does not substitute 100 - monthlyChurn.',
        getData: (c) =>
          computeSignupCohortRetention(c.evaluation.matchingEntities).cells.map((cell) => ({
            row: cell.cohortMonth,
            col: `M+${cell.monthOffset}`,
            value: cell.retentionPct,
            label: `${cell.cohortMonth} M+${cell.monthOffset}: ${cell.retentionPct}% (${cell.retainedCount}/${cell.cohortSize})`,
            matchIds: cell.matchIds,
          })),
      },
      {
        id: 'rc_curve', title: 'Retention Curve Across Periods', subtitle: 'Period retention % across reporting history', badge: 'Retention Curve',
        type: 'line', xKey: 'period', series: [{ key: 'retentionPct', label: 'Retention (%)', color: '#10B981', isPercent: true }],
        emptyHint: 'Requires 2+ periods with monthlyChurn to plot cohort retention curve.',
        getData: (c) => c.evaluation.analytics.customerAcqRetSeries.filter((x) => x.retentionPct !== null),
      },
    ],
    table: {
      title: 'Retention Summary',
      columns: [
        { key: 'period', label: 'Period' },
        { key: 'newCust', label: 'New Customers', align: 'right' },
        { key: 'retention', label: 'Retention %', align: 'right' },
      ],
      emptyHint: 'No retention records available.',
      getRows: (c) =>
        c.evaluation.analytics.customerAcqRetSeries.map((r) => ({
          period: r.period,
          newCust: r.newCustomers ?? '—',
          retention: r.retentionPct !== null ? `${r.retentionPct}%` : '—',
        })),
    },
  },

  'customer-intel/customer-lifetime-value': {
    routeId: 'customer-intel/customer-lifetime-value',
    domain: 'customer',
    title: 'Customer Lifetime Value',
    subtitle: 'LTV vs CAC bullet & unit-economics balance, ARPA, and deal value box plot.',
    kpis: [
      { id: 'clv_ltv', label: 'Customer Lifetime Value', badge: 'COHORT', formula: '(ARPA × Gross Margin%) ÷ Monthly Churn%', sourceFields: 'arpaMonthly, grossMargin, monthlyChurn', getValue: (c) => fmtCurr(c.evaluation.analytics.cohort.ltv, c.currency) },
      { id: 'clv_cac', label: 'CAC', badge: 'COHORT', formula: 'Acquisition Spend ÷ New Customers', sourceFields: 'salesMarketingSpend, newCustomers', getValue: (c) => fmtCurr(c.evaluation.analytics.cohort.cac, c.currency) },
      { id: 'clv_arpa', label: 'Monthly ARPA', badge: 'COHORT', formula: 'Average revenue per customer.', sourceFields: 'arpaMonthly', getValue: (c) => fmtCurr(c.evaluation.analytics.current.arpaMonthly, c.currency) },
      { id: 'clv_ratio', label: 'LTV : CAC Ratio', badge: 'COHORT', formula: 'LTV ÷ CAC', sourceFields: 'ltv, cac', getValue: (c) => (c.evaluation.analytics.cohort.ltvCacRatio !== null ? `${c.evaluation.analytics.cohort.ltvCacRatio}:1` : 'Data not available') },
    ],
    charts: [
      {
        id: 'clv_bullet', title: 'LTV vs CAC Benchmark Bullet', subtitle: 'LTV relative to 3× CAC target', badge: 'Bullet',
        type: 'bullet', series: [{ key: 'actual', label: 'LTV', isCurrency: true }],
        emptyHint: 'Requires valid LTV and CAC unit economics.',
        getData: (c) => {
          const ltv = c.evaluation.analytics.cohort.ltv;
          const cac = c.evaluation.analytics.cohort.cac;
          if (ltv === null || cac === null) return [];
          return [{ label: 'Customer LTV vs 3x CAC Target', actual: ltv, target: cac * 3, max: Math.max(ltv, cac * 4) }];
        },
      },
    ],
    table: {
      title: 'Unit Economics Ledger',
      columns: [
        { key: 'metric', label: 'Metric' },
        { key: 'value', label: 'Value', align: 'right' },
      ],
      emptyHint: 'No unit economics inputs available.',
      getRows: (c) => [
        { metric: 'LTV', value: fmtCurr(c.evaluation.analytics.cohort.ltv, c.currency) },
        { metric: 'CAC', value: fmtCurr(c.evaluation.analytics.cohort.cac, c.currency) },
        { metric: 'Monthly ARPA', value: fmtCurr(c.evaluation.analytics.current.arpaMonthly, c.currency) },
      ],
    },
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // REVENUE & PROFITABILITY (3 Consolidated Dashboards)
  // ═══════════════════════════════════════════════════════════════════════════
  'revenue-profit/revenue-performance': {
    routeId: 'revenue-profit/revenue-performance',
    domain: 'revenue',
    title: 'Revenue Performance',
    subtitle: 'Period revenue bridge waterfall and salesperson/region revenue treemap.',
    kpis: [
      { id: 'rp_rev', label: 'Recognized Revenue', badge: 'PERIOD', formula: 'Sum of recognized revenue.', sourceFields: 'totalRevenue', metricRegistryId: 'total_revenue', getValue: (c) => fmtCurr(c.evaluation.analytics.current.totalRevenue, c.currency) },
      { id: 'rp_gp', label: 'Gross Profit', badge: 'PERIOD', formula: 'Revenue × (Gross Margin ÷ 100)', sourceFields: 'totalRevenue, grossMargin', getValue: (c) => { const r = c.evaluation.analytics.current.totalRevenue; const m = c.evaluation.analytics.current.grossMargin; return r !== null && m !== null ? fmtCurr(Math.round(r * (m / 100)), c.currency) : 'Data not available'; } },
    ],
    charts: [
      {
        id: 'rp_waterfall', title: 'Period Revenue Waterfall', subtitle: 'Period-over-period revenue bridge', badge: 'Waterfall',
        type: 'waterfall', series: [{ key: 'value', label: 'Revenue', isCurrency: true }],
        emptyHint: 'Store 2+ reporting periods with recognized revenue to build a revenue waterfall.',
        getData: (c) => {
          const s = c.evaluation.analytics.revenueTrendSeries;
          if (s.length < 2) return [];
          return [
            { name: s[0].period, value: s[0].revenue, kind: 'start' },
            ...s.slice(1).map((cur, idx) => ({
              name: `Δ ${cur.period}`,
              value: cur.revenue - s[idx].revenue,
              kind: 'delta' as const,
            })),
            { name: 'Latest Total', value: s[s.length - 1].revenue, kind: 'total' },
          ];
        },
      },
      {
        id: 'rp_treemap', title: 'Salesperson / Owner Value Treemap', subtitle: 'Attributed value share', badge: 'Treemap',
        type: 'treemap', series: [{ key: 'value', label: 'Value', isCurrency: true }],
        emptyHint: 'Requires salesperson/owner_name on CRM deals.',
        getData: (c) => c.evaluation.crm.salespersonPerformance.filter((p) => p.value > 0).map((p) => ({ name: p.owner, value: p.value, sublabel: `${p.deals} deals` })),
      },
    ],
    table: {
      title: 'Revenue Period History',
      columns: [
        { key: 'period', label: 'Period' },
        { key: 'revenue', label: 'Revenue', align: 'right' },
        { key: 'margin', label: 'Gross Margin (%)', align: 'right' },
      ],
      emptyHint: 'No revenue history available.',
      getRows: (c) => c.evaluation.analytics.revenueTrendSeries.map((r) => ({ period: r.period, revenue: formatCurrencyValue(r.revenue, c.currency), margin: r.grossMargin !== null ? `${r.grossMargin}%` : '—' })),
    },
  },

  'revenue-profit/profitability-expenses': {
    routeId: 'revenue-profit/profitability-expenses',
    domain: 'revenue',
    title: 'Profitability & Expenses',
    subtitle: 'Gross profit bridge waterfall, expense treemap, and revenue vs expense scatter.',
    kpis: [
      { id: 'pe_gp', label: 'Gross Profit', badge: 'PERIOD', formula: 'Revenue × (Gross Margin ÷ 100)', sourceFields: 'totalRevenue, grossMargin', getValue: (c) => { const r = c.evaluation.analytics.current.totalRevenue; const m = c.evaluation.analytics.current.grossMargin; return r !== null && m !== null ? fmtCurr(Math.round(r * (m / 100)), c.currency) : 'Data not available'; } },
      { id: 'pe_gm', label: 'Gross Margin (%)', badge: 'COHORT', formula: 'Gross Profit ÷ Revenue × 100', sourceFields: 'grossMargin', getValue: (c) => fmtNum(c.evaluation.analytics.current.grossMargin, '%') },
      { id: 'pe_sp', label: 'Marketing + Sales Spend', badge: 'PERIOD', formula: 'Marketing Spend + Sales Spend', sourceFields: 'marketingSpend, salesSpend', getValue: (c) => fmtCurr(c.evaluation.analytics.current.salesMarketingSpend, c.currency) },
    ],
    charts: [
      {
        id: 'pe_waterfall', title: 'Gross Profit & Commercial Spend Bridge', subtitle: 'Revenue → Direct Cost → Gross Profit → Commercial Spend', badge: 'Waterfall',
        type: 'waterfall', series: [{ key: 'value', label: 'Amount', isCurrency: true }],
        emptyHint: 'Requires totalRevenue, grossMargin, and marketing/sales spend.',
        getData: (c) => {
          const rev = c.evaluation.analytics.current.totalRevenue;
          const gm = c.evaluation.analytics.current.grossMargin;
          const spend = c.evaluation.analytics.current.salesMarketingSpend;
          if (rev === null || gm === null) return [];
          const gp = Math.round(rev * (gm / 100));
          const cogs = rev - gp;
          const steps: any[] = [
            { name: 'Revenue', value: rev, kind: 'start' },
            { name: 'Direct Costs', value: -cogs, kind: 'delta' },
            { name: 'Gross Profit', value: gp, kind: 'total' },
          ];
          if (spend !== null) {
            steps.push({ name: 'Mktg+Sales', value: -spend, kind: 'delta' });
            steps.push({ name: 'Contribution', value: gp - spend, kind: 'total' });
          }
          return steps;
        },
      },
      {
        id: 'pe_treemap', title: 'Commercial Expense Treemap', subtitle: 'Marketing vs Sales spend share', badge: 'Treemap',
        type: 'treemap', series: [{ key: 'value', label: 'Spend', isCurrency: true }],
        emptyHint: 'Requires marketingSpend and/or salesSpend.',
        getData: (c) => {
          const m = c.evaluation.analytics.current.marketingSpend;
          const s = c.evaluation.analytics.current.salesSpend;
          const out: any[] = [];
          if (m !== null && m > 0) out.push({ name: 'Marketing Spend', value: m });
          if (s !== null && s > 0) out.push({ name: 'Sales Spend', value: s });
          return out;
        },
      },
    ],
    table: {
      title: 'Revenue vs Spend Ledger',
      columns: [
        { key: 'period', label: 'Period' },
        { key: 'revenue', label: 'Revenue', align: 'right' },
        { key: 'spend', label: 'Marketing + Sales Spend', align: 'right' },
      ],
      emptyHint: 'No expense records found.',
      getRows: (c) =>
        c.evaluation.analytics.revVsSpendSeries.map((r) => ({
          period: r.period,
          revenue: r.revenue !== null ? formatCurrencyValue(r.revenue, c.currency) : '—',
          spend: r.marketingSpend !== null || r.salesSpend !== null ? formatCurrencyValue((r.marketingSpend ?? 0) + (r.salesSpend ?? 0), c.currency) : '—',
        })),
    },
  },

  'revenue-profit/targets-forecasting': {
    routeId: 'revenue-profit/targets-forecasting',
    domain: 'revenue',
    title: 'Targets & Forecasting',
    subtitle: 'Forecast fan chart, actual vs target bullet, and historical baseline.',
    kpis: [
      { id: 'tf_act', label: 'Actual Revenue', badge: 'PERIOD', formula: 'Confirmed period revenue.', sourceFields: 'totalRevenue', getValue: (c) => fmtCurr(c.evaluation.analytics.current.totalRevenue, c.currency) },
      { id: 'tf_pipe', label: 'Open Pipeline', badge: 'SNAPSHOT', formula: 'Open CRM opportunity pool.', sourceFields: 'opportunities.deal_value', getValue: (c) => fmtCurr(c.evaluation.crm.openPipelineValue, c.currency) },
      {
        id: 'tf_tgt', label: 'Revenue Target', badge: 'PERIOD', formula: 'Configured targetRevenue.', sourceFields: 'targetRevenue',
        missingHint: 'Configure targetRevenue in Settings or Google Sheets.',
        getValue: (c) => {
          const hist = Array.isArray(c.manualHistory) ? c.manualHistory : [];
          const latest = hist.length > 0 ? hist[hist.length - 1] : null;
          const t = numOrNull(latest?.metrics?.targetRevenue);
          return t !== null ? fmtCurr(t, c.currency) : 'Data not available';
        },
      },
    ],
    charts: [
      {
        id: 'tf_fan', title: 'Revenue Forecast Fan Chart', subtitle: 'Multi-period actuals + confidence band', badge: 'Forecast Fan',
        type: 'forecast_fan', series: [{ key: 'actual', label: 'Revenue', isCurrency: true }],
        emptyHint: 'Store 2+ reporting periods with totalRevenue to plot forecast fan.',
        getData: (c) => buildForecastFan(c.evaluation.analytics.revenueTrendSeries),
      },
      {
        id: 'tf_bullet', title: 'Actual Revenue vs 3× Pipeline Benchmark', subtitle: 'Bullet comparison', badge: 'Bullet',
        type: 'bullet', series: [{ key: 'actual', label: 'Revenue', isCurrency: true }],
        emptyHint: 'Requires totalRevenue and openPipelineValue.',
        getData: (c) => {
          const rev = c.evaluation.analytics.current.totalRevenue;
          const pipe = c.evaluation.crm.openPipelineValue;
          if (rev === null || pipe === null) return [];
          return [{ label: 'Open Pipeline vs 3× Revenue Coverage Target', actual: pipe, target: rev * 3, max: Math.max(pipe, rev * 4) }];
        },
      },
    ],
    table: {
      title: 'Forecast Baseline Periods',
      columns: [
        { key: 'period', label: 'Period' },
        { key: 'revenue', label: 'Actual Revenue', align: 'right' },
      ],
      emptyHint: 'No historical revenue periods found.',
      getRows: (c) => c.evaluation.analytics.revenueTrendSeries.map((r) => ({ period: r.period, revenue: formatCurrencyValue(r.revenue, c.currency) })),
    },
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // AI REVENUE INSIGHTS (3 Consolidated Dashboards)
  // ═══════════════════════════════════════════════════════════════════════════
  'ai-insights/growth-opportunities': {
    routeId: 'ai-insights/growth-opportunities',
    domain: 'insights',
    title: 'Growth Opportunities',
    subtitle: 'Opportunity stage treemap and evidence-backed revenue expansion signals.',
    kpis: [
      { id: 'go_cnt', label: 'Evidence-Backed Insights', badge: 'INSIGHT', formula: 'Engine-verified insights count.', sourceFields: 'analytics.insights', getValue: (c) => String(c.evaluation.analytics.insights.length) },
      { id: 'go_pipe', label: 'Open Pipeline Value', badge: 'SNAPSHOT', formula: 'Addressable open pipeline.', sourceFields: 'opportunities.deal_value', getValue: (c) => fmtCurr(c.evaluation.crm.openPipelineValue, c.currency) },
    ],
    charts: [
      {
        id: 'go_treemap', title: 'Addressable Pipeline Treemap', subtitle: 'Click a stage to inspect underlying deals', badge: 'Treemap',
        type: 'treemap', series: [{ key: 'value', label: 'Value', isCurrency: true }],
        emptyHint: 'Connect CRM opportunities to visualize addressable pipeline.',
        getData: (c) => c.evaluation.crm.stageDistribution.filter((s) => s.value > 0).map((s) => ({ name: s.name, value: s.value, sublabel: `${s.count} opps` })),
      },
    ],
    table: {
      title: 'Detected Growth Opportunities',
      columns: [{ key: 'insight', label: 'Evidence-Backed Opportunity' }],
      emptyHint: 'Connect business data to generate evidence-backed insights.',
      getRows: (c) => c.evaluation.analytics.insights.map((txt) => ({ insight: txt })),
    },
  },

  'ai-insights/risks-bottlenecks': {
    routeId: 'ai-insights/risks-bottlenecks',
    domain: 'insights',
    title: 'Risks & Bottlenecks',
    subtitle: 'Deal aging heatmap, funnel conversion bottlenecks, and stalled opportunity monitor.',
    kpis: [
      { id: 'rb_stalled', label: 'Stalled Deals (>30d)', badge: 'SNAPSHOT', formula: 'Open deals aged > 30 days.', sourceFields: 'dealAgingRows', getValue: (c) => String(c.evaluation.crm.dealAgingRows.filter((d) => d.stalled).length) },
      { id: 'rb_win', label: 'Win Rate', badge: 'COHORT', formula: 'Won ÷ Closed × 100', sourceFields: 'opportunities', getValue: (c) => fmtNum(c.evaluation.crm.winRate, '%') },
    ],
    charts: [
      {
        id: 'rb_heatmap', title: 'Owner × Stage Aging Risk Heatmap', subtitle: 'Click a cell to inspect stalled deals', badge: 'Heatmap',
        type: 'heatmap', series: [{ key: 'value', label: 'Deals' }],
        emptyHint: 'Requires open opportunities with owner_name and stage.',
        getData: (c) => buildHeatmapFromPairs(oppRowsOf(c), (r) => String(r.payload?.owner_name || 'Unassigned'), (r) => String(r.payload?.opportunity_stage || 'Open')),
      },
      {
        id: 'rb_funnel', title: 'Conversion Bottleneck Funnel', subtitle: 'Leads → Qualified → Opportunities → Won', badge: 'Funnel',
        type: 'funnel', xKey: 'stage', series: [{ key: 'value', label: 'Count' }],
        emptyHint: 'Connect CRM leads & opportunities to detect funnel drop-offs.',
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
      title: 'Stalled & Aging Deals',
      columns: [
        { key: 'name', label: 'Deal' },
        { key: 'owner', label: 'Owner' },
        { key: 'stage', label: 'Stage' },
        { key: 'days', label: 'Days Open', align: 'right' },
      ],
      emptyHint: 'No stalled deals detected.',
      getRows: (c) => c.evaluation.crm.dealAgingRows.map((d) => ({ name: d.name, owner: d.owner, stage: d.stage, days: d.daysOpen !== null ? `${d.daysOpen}d` : '—' })),
    },
  },

  'ai-insights/ai-recommendations': {
    routeId: 'ai-insights/ai-recommendations',
    domain: 'insights',
    title: 'AI Recommendations',
    subtitle: 'Prioritized executive recommendations backed by connected workspace evidence.',
    kpis: [
      { id: 'rec_cnt', label: 'Actionable Recommendations', badge: 'INSIGHT', formula: 'Verified engine insights count.', sourceFields: 'analytics.insights', getValue: (c) => String(c.evaluation.analytics.insights.length) },
      { id: 'rec_stalled', label: 'Stalled Deals Needing Action', badge: 'SNAPSHOT', formula: 'Open deals aged > 30 days.', sourceFields: 'dealAgingRows', getValue: (c) => String(c.evaluation.crm.dealAgingRows.filter((d) => d.stalled).length) },
    ],
    charts: [
      {
        id: 'rec_quad', title: 'Owner Deal Value vs Win Quadrant', subtitle: 'Prioritize coaching & deal support by owner', badge: 'Quadrant',
        type: 'scatter', xLabel: 'Total Value', yLabel: 'Won Deals',
        series: [{ key: 'x', label: 'Value', isCurrency: true }, { key: 'y', label: 'Won Deals' }],
        emptyHint: 'Requires owner_name and deal_value on CRM opportunities.',
        getData: (c) => c.evaluation.crm.salespersonPerformance.map((p) => ({ name: p.owner, x: p.value, y: p.won, z: p.deals })),
      },
    ],
    table: {
      title: 'Prioritized Action Queue',
      columns: [
        { key: 'action', label: 'Recommended Action' },
        { key: 'basis', label: 'Supporting Window' },
      ],
      emptyHint: 'Connect data sources to generate prioritized recommendations.',
      getRows: (c) => c.evaluation.analytics.insights.map((txt) => ({ action: txt, basis: c.evaluation.resolvedWindow.label })),
    },
  },
};

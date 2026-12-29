import React, { useEffect, useMemo, useState } from 'react';
import { Layers, X } from 'lucide-react';
import { DrillSelection } from '../components/AdvancedVisualizations';
import { CalendarHeatmapSection } from '../components/CalendarHeatmapSection';
import { DemandDiscoveryPanel } from '../components/DemandDiscoveryPanel';
import { ProfitPoolWorkflowPanel } from '../components/ProfitPoolWorkflowPanel';
import {
  AnalyticalDataTable,
  DomainCalculationModal,
  DomainChartCard,
  DomainDrillDownDrawer,
  DomainMetricCard,
  GeoLeadDrilldownPanel,
} from '../components/DomainDashboardWidgets';
import { CalculationDetailsModal } from '../components/ExecutiveDomainSections';
import { SharedFilterBar } from '../components/SharedFilterBar';
import { WebsiteTrafficSection } from '../components/WebsiteTrafficSection';
import { computeAaarrrAssessment } from '../lib/aaarrrFunnelEngine';
import { evaluateDomainIntelligence, SharedDomainFilters } from '../lib/domainFilterEngine';
import { getMetricCalculationDetail } from '../lib/metricRegistry';
import { findRouteLabel, resolveCanonicalRoute } from '../lib/navigationSchema';
import { DomainKey, SUBMENU_DASHBOARDS, SubmenuKpiSpec } from '../lib/submenuDashboardConfig';

export function DomainIntelligenceView({
  routeId,
  workspace,
  velocityHistory,
  filters,
  setFilters,
  onNavigate,
}: {
  routeId: string;
  workspace: any;
  velocityHistory: any[];
  filters: SharedDomainFilters;
  setFilters: React.Dispatch<React.SetStateAction<SharedDomainFilters>>;
  onNavigate?: (tab: string) => void;
}) {
  const canonicalRoute = resolveCanonicalRoute(routeId);
  const spec = SUBMENU_DASHBOARDS[canonicalRoute];
  const domain: DomainKey = spec?.domain
    ?? (canonicalRoute.startsWith('crm/')
      ? 'crm'
      : canonicalRoute.startsWith('marketing/')
        ? 'marketing'
        : canonicalRoute.startsWith('ads/')
          ? 'ads'
          : canonicalRoute.startsWith('customer-intel/')
            ? 'customer'
            : canonicalRoute.startsWith('revenue-profit/')
              ? 'revenue'
              : 'insights');

  const [inspectRegistryId, setInspectRegistryId] = useState<string | null>(null);
  const [inspectKpi, setInspectKpi] = useState<SubmenuKpiSpec | null>(null);
  const [showDrilldown, setShowDrilldown] = useState(false);
  const [activeDrillFilter, setActiveDrillFilter] = useState<DrillSelection | null>(null);

  useEffect(() => {
    setActiveDrillFilter(null);
  }, [canonicalRoute]);

  const evaluation = useMemo(
    () =>
      evaluateDomainIntelligence({
        manualHistory: Array.isArray(workspace?.manualHistory) ? workspace.manualHistory : [],
        velocityHistory: Array.isArray(velocityHistory) ? velocityHistory : [],
        standardEntities: Array.isArray(workspace?.standardEntities) ? workspace.standardEntities : [],
        filters,
        domain,
      }),
    [workspace, velocityHistory, filters, domain]
  );

  const aaarrr = useMemo(
    () =>
      computeAaarrrAssessment({
        manualHistory: Array.isArray(workspace?.manualHistory) ? workspace.manualHistory : [],
        velocityHistory: Array.isArray(velocityHistory) ? velocityHistory : [],
        standardEntities: Array.isArray(workspace?.standardEntities) ? workspace.standardEntities : [],
        resolvedWindow: evaluation.resolvedWindow,
        currency: filters.currency,
      }),
    [workspace, velocityHistory, evaluation.resolvedWindow, filters.currency]
  );

  const ctx = useMemo(
    () => ({
      evaluation,
      manualHistory: Array.isArray(workspace?.manualHistory) ? workspace.manualHistory : [],
      aaarrr,
      currency: filters.currency,
    }),
    [evaluation, workspace, aaarrr, filters.currency]
  );

  const drillEntities = useMemo(() => {
    if (!activeDrillFilter) return evaluation.matchingEntities;
    if (activeDrillFilter.matchIds && activeDrillFilter.matchIds.length > 0) {
      const idSet = new Set(activeDrillFilter.matchIds);
      const byId = evaluation.matchingEntities.filter((e) => idSet.has(String(e.providerRecordId || e.id || '')));
      if (byId.length > 0) return byId;
    }
    const q = activeDrillFilter.label.toLowerCase();
    return evaluation.matchingEntities.filter((e) => JSON.stringify(e.payload || {}).toLowerCase().includes(q));
  }, [evaluation.matchingEntities, activeDrillFilter]);

  const pageTitle = spec?.title || findRouteLabel(canonicalRoute);
  const pageSubtitle =
    spec?.subtitle ||
    `Independent analytics view for ${findRouteLabel(canonicalRoute)}. Calculated strictly from connected tenant data.`;

  const gridCols =
    spec && spec.kpis.length <= 2
      ? 'sm:grid-cols-2'
      : spec && spec.kpis.length === 3
        ? 'sm:grid-cols-3'
        : spec && spec.kpis.length === 4
          ? 'sm:grid-cols-2 lg:grid-cols-4'
          : 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6';

  const chartGridCols = spec && spec.charts.length === 1 ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2';

  const domainFocusMap: Record<string, { label: string; accent: string }> = {
    crm: { label: 'Pipeline & Velocity Intelligence', accent: 'border-l-4 border-l-[#2563EB]' },
    marketing: { label: 'Acquisition & Funnel Telemetry', accent: 'border-l-4 border-l-[#10B981]' },
    ads: { label: 'Paid Spend & ROAS Attribution', accent: 'border-l-4 border-l-[#2563EB]' },
    'customer-intel': { label: 'Retention & Unit Economics', accent: 'border-l-4 border-l-[#10B981]' },
    'revenue-profit': { label: 'Profitability & Target Realization', accent: 'border-l-4 border-l-[#0F172A]' },
    'ai-insights': { label: 'AI-Grounded Risks & Opportunities', accent: 'border-l-4 border-l-[#2563EB]' },
  };
  const domainMeta = domainFocusMap[domain] || { label: 'Domain Intelligence', accent: 'border-l-4 border-l-[#2563EB]' };
  const primaryKpi = spec && spec.kpis.length > 0 ? spec.kpis[0] : null;
  const secondaryKpis = spec && spec.kpis.length > 1 ? spec.kpis.slice(1) : [];

  return (
    <div className="space-y-5">
      {/* Deep Navy Hero Banner */}
      <section className="pm-hero-banner flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#020617] px-6 py-4 text-white">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-block rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-[#60A5FA]">
              {domainMeta.label}
            </span>
            {workspace?.isDemoMode && (
              <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-amber-200">
                DEMO DATA — ILLUSTRATIVE ONLY
              </span>
            )}
          </div>
          <h2 className="mt-1.5 text-xl font-bold text-white">{pageTitle}</h2>
          <p className="mt-0.5 text-xs text-slate-300">{pageSubtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white">
            {evaluation.resolvedWindow.label}
          </span>
          <button
            type="button"
            onClick={() => setShowDrilldown((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
          >
            <Layers className="h-3.5 w-3.5 text-white" />
            {showDrilldown ? 'Hide Underlying Records' : `Drill Down (${drillEntities.length})`}
          </button>
        </div>
      </section>

      {/* Shared Reporting & Domain-Specific Filter Bar */}
      <SharedFilterBar domain={domain} filters={filters} setFilters={setFilters} evaluation={evaluation} />

      {activeDrillFilter && (
        <div className="flex items-center justify-between rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2 text-xs text-[#0F172A]">
          <span>
            <strong>Chart Selection Filter:</strong> {activeDrillFilter.label} ({drillEntities.length} matching records)
          </span>
          <button
            type="button"
            onClick={() => setActiveDrillFilter(null)}
            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-semibold text-[#2563EB] hover:bg-slate-100"
          >
            <X className="h-3 w-3" /> Clear Filter
          </button>
        </div>
      )}

      {spec ? (
        <>
          {/* Primary Hero KPI + Secondary KPIs */}
          <section className="grid grid-cols-1 gap-3 lg:grid-cols-12">
            {primaryKpi && (
              <div className={`lg:col-span-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs ${domainMeta.accent}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    Primary · {primaryKpi.label}
                  </span>
                  <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-bold text-[#2563EB]">
                    {primaryKpi.badge}
                  </span>
                </div>
                <div className="mt-2 text-2xl font-bold tracking-tight text-[#0F172A]">
                  {primaryKpi.getValue(ctx)}
                </div>
                {primaryKpi.getSub?.(ctx) && (
                  <div className="mt-1 text-xs font-medium text-[#10B981]">{primaryKpi.getSub(ctx)}</div>
                )}
                <div className="mt-3 flex items-center justify-between border-t border-[#F1F5F9] pt-2 text-[11px] text-[#64748B]">
                  <span>{evaluation.resolvedWindow.label}</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (primaryKpi.metricRegistryId) {
                        setInspectRegistryId(primaryKpi.metricRegistryId);
                      } else {
                        setInspectKpi(primaryKpi);
                      }
                    }}
                    className="font-semibold text-[#2563EB] hover:underline"
                  >
                    Calculation Details →
                  </button>
                </div>
              </div>
            )}
            <div className={`${primaryKpi ? 'lg:col-span-8' : 'lg:col-span-12'} grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3`}>
              {(primaryKpi ? secondaryKpis : spec.kpis).map((kpi) => {
                const val = kpi.getValue(ctx);
                return (
                  <DomainMetricCard
                    key={kpi.id}
                    label={kpi.label}
                    value={val}
                    badge={kpi.badge}
                    sub={kpi.getSub?.(ctx)}
                    missingHint={kpi.missingHint}
                    onDetails={() => {
                      if (kpi.metricRegistryId) {
                        setInspectRegistryId(kpi.metricRegistryId);
                      } else {
                        setInspectKpi(kpi);
                      }
                    }}
                  />
                );
              })}
            </div>
          </section>

          {/* Optional Live Website Traffic Telemetry Widget */}
          {spec.showTrafficWidget && (
            <WebsiteTrafficSection
              analytics={evaluation.analytics}
              periodLabel={evaluation.resolvedWindow.label}
              prevPeriodLabel={evaluation.resolvedWindow.previousLabel}
              onNavigate={onNavigate || (() => {})}
            />
          )}

          {/* Calendar Heatmap — STRICTLY ONLY on Traffic & Acquisition and Lead Analytics */}
          {(canonicalRoute === 'marketing/traffic-acquisition' || canonicalRoute === 'crm/lead-analytics') && (
            <CalendarHeatmapSection
              mode={canonicalRoute === 'marketing/traffic-acquisition' ? 'traffic' : 'leads'}
              entities={evaluation.matchingEntities}
              resolvedWindow={evaluation.resolvedWindow}
              lastSyncedAt={
                (Array.isArray(workspace?.integrations) ? workspace.integrations : [])
                  .map((i: any) => i.lastSuccessfulSyncAt)
                  .filter(Boolean)
                  .sort()
                  .pop() || null
              }
              onSelectDateRecords={(sel) => {
                setActiveDrillFilter(sel);
                setShowDrilldown(true);
              }}
            />
          )}

          {/* Dedicated Advanced Interactive Charts Row */}
          <section className={`grid gap-4 ${chartGridCols}`}>
            {spec.charts.map((chart) => (
              <DomainChartCard
                key={chart.id}
                title={chart.title}
                subtitle={chart.subtitle}
                badge={chart.badge}
                type={chart.type}
                data={chart.getData(ctx)}
                xKey={chart.xKey}
                xLabel={chart.xLabel}
                yLabel={chart.yLabel}
                series={chart.series}
                currency={filters.currency}
                emptyHint={chart.emptyHint}
                onDrillSelect={(sel) => {
                  setActiveDrillFilter(sel);
                  setShowDrilldown(true);
                }}
              />
            ))}
          </section>

          {/* Geographical Lead Intelligence (Country -> State -> City) — CRM Lead Analytics */}
          {canonicalRoute === 'crm/lead-analytics' && (
            <GeoLeadDrilldownPanel
              geoBreakdown={evaluation.crm.geoBreakdown}
              currency={filters.currency}
              onSelectRecords={(sel) => {
                setActiveDrillFilter(sel);
                setShowDrilldown(true);
              }}
            />
          )}

          {/* Profit Pool Discovery (3-Agent Workflow: Agent 01 -> Agent 02 -> Agent 03) + Demand Discovery */}
          {canonicalRoute === 'ai-insights/growth-opportunities' && (
            <>
              <ProfitPoolWorkflowPanel isDemoMode={Boolean(workspace?.isDemoMode)} />
              <DemandDiscoveryPanel
                resolvedWindow={evaluation.resolvedWindow}
                currency={filters.currency}
                isDemoMode={Boolean(workspace?.isDemoMode)}
                onNavigate={onNavigate}
              />
            </>
          )}

          {/* Dedicated Analytical Table */}
          <AnalyticalDataTable
            title={spec.table.title}
            subtitle={spec.table.subtitle}
            columns={spec.table.columns}
            rows={spec.table.getRows(ctx)}
            emptyHint={spec.table.emptyHint}
          />
        </>
      ) : (
        <div className="pm-card p-6 text-xs text-[#64748B]">
          No dashboard specification registered for route <strong>{routeId}</strong>.
        </div>
      )}

      {/* Drill-Down Source Records Drawer */}
      {showDrilldown && (
        <DomainDrillDownDrawer
          entities={drillEntities}
          onClose={() => setShowDrilldown(false)}
        />
      )}

      {/* Calculation Details Modal (Registry-Backed) */}
      <CalculationDetailsModal
        detail={
          inspectRegistryId
            ? getMetricCalculationDetail(
                inspectRegistryId,
                evaluation.analytics,
                evaluation.resolvedWindow,
                filters.currency,
                null
              )
            : null
        }
        onClose={() => setInspectRegistryId(null)}
      />

      {/* Calculation Details Modal (Domain KPI Formula) */}
      {inspectKpi && (
        <DomainCalculationModal
          title={inspectKpi.label}
          value={inspectKpi.getValue(ctx)}
          formula={inspectKpi.formula}
          sourceFields={inspectKpi.sourceFields}
          notes={inspectKpi.notes}
          recordCount={evaluation.matchingEntities.length}
          onClose={() => setInspectKpi(null)}
        />
      )}
    </div>
  );
}

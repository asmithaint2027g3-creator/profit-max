import React, { useEffect, useMemo, useState } from 'react';
import { Layers, X } from 'lucide-react';
import { DrillSelection } from '../components/AdvancedVisualizations';
import { CalendarHeatmapSection } from '../components/CalendarHeatmapSection';
import {
  AnalyticalDataTable,
  DomainCalculationModal,
  DomainChartCard,
  DomainDrillDownDrawer,
  DomainMetricCard,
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

  return (
    <div className="space-y-5">
      {/* Deep Navy Hero Banner */}
      <section className="pm-hero-banner flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <div>
          <span className="inline-block rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-[#A5B4FC]">
            Revenue Intelligence · {domain.toUpperCase()}
          </span>
          <h2 className="mt-1 text-xl font-bold text-white">{pageTitle}</h2>
          <p className="mt-0.5 text-xs text-slate-200/90">{pageSubtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white">
            {evaluation.resolvedWindow.label}
          </span>
          <button
            type="button"
            onClick={() => setShowDrilldown((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
          >
            <Layers className="h-3.5 w-3.5 text-[#A5B4FC]" />
            {showDrilldown ? 'Hide Underlying Records' : `Drill Down (${drillEntities.length})`}
          </button>
        </div>
      </section>

      {/* Shared Reporting & Domain-Specific Filter Bar */}
      <SharedFilterBar domain={domain} filters={filters} setFilters={setFilters} evaluation={evaluation} />

      {activeDrillFilter && (
        <div className="flex items-center justify-between rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-4 py-2 text-xs text-[#0F172A]">
          <span>
            <strong>Chart Selection Filter:</strong> {activeDrillFilter.label} ({drillEntities.length} matching records)
          </span>
          <button
            type="button"
            onClick={() => setActiveDrillFilter(null)}
            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-semibold text-[#4F46E5] hover:bg-slate-100"
          >
            <X className="h-3 w-3" /> Clear Filter
          </button>
        </div>
      )}

      {spec ? (
        <>
          {/* Dedicated Business-Specific KPIs */}
          <section className={`grid grid-cols-1 gap-3 ${gridCols}`}>
            {spec.kpis.map((kpi) => {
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

import React from 'react';
import { Filter, RotateCcw } from 'lucide-react';
import { SUPPORTED_CURRENCIES } from '../lib/currency';
import { DEFAULT_SHARED_DOMAIN_FILTERS, DomainFilterEvaluation, SharedDomainFilters } from '../lib/domainFilterEngine';
import {
  REPORTING_PERIOD_OPTIONS,
  ReportingPeriodPreset,
  validateCustomDateRange,
} from '../lib/reportingPeriod';

export function SharedFilterBar({
  domain,
  filters,
  setFilters,
  evaluation,
}: {
  domain: 'crm' | 'marketing' | 'ads' | 'customer' | 'revenue' | 'insights';
  filters: SharedDomainFilters;
  setFilters: React.Dispatch<React.SetStateAction<SharedDomainFilters>>;
  evaluation: DomainFilterEvaluation;
}) {
  const customCheck =
    filters.dateFilter.preset === 'custom'
      ? validateCustomDateRange(filters.dateFilter.customStart, filters.dateFilter.customEnd)
      : { valid: true, error: null };

  const activeChips: string[] = [];
  if (filters.dataSource !== 'all') activeChips.push(`Source: ${filters.dataSource}`);
  if (filters.region !== 'all') activeChips.push(`Region: ${filters.region}`);
  if (filters.country && filters.country !== 'all') activeChips.push(`Country: ${filters.country}`);
  if (filters.state && filters.state !== 'all') activeChips.push(`State: ${filters.state}`);
  if (filters.city && filters.city !== 'all') activeChips.push(`City: ${filters.city}`);
  if (filters.industry && filters.industry !== 'all') activeChips.push(`Industry: ${filters.industry}`);
  if (domain === 'crm') {
    if (filters.team && filters.team !== 'all') activeChips.push(`Team: ${filters.team}`);
    if (filters.salesOwner !== 'all') activeChips.push(`Owner: ${filters.salesOwner}`);
    if (filters.leadSource !== 'all') activeChips.push(`Lead Source: ${filters.leadSource}`);
    if (filters.leadStatus && filters.leadStatus !== 'all') activeChips.push(`Lead Status: ${filters.leadStatus}`);
    if (filters.dealStage !== 'all') activeChips.push(`Stage: ${filters.dealStage}`);
    if (filters.dealStatus !== 'all') activeChips.push(`Status: ${filters.dealStatus}`);
  }
  if (domain === 'marketing') {
    if (filters.trafficSource !== 'all') activeChips.push(`Traffic: ${filters.trafficSource}`);
    if (filters.landingPage !== 'all') activeChips.push(`Page: ${filters.landingPage}`);
    if (filters.device !== 'all') activeChips.push(`Device: ${filters.device}`);
  }
  if (domain === 'ads') {
    if (filters.platform !== 'all') activeChips.push(`Platform: ${filters.platform}`);
    if (filters.campaign !== 'all') activeChips.push(`Campaign: ${filters.campaign}`);
  }

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3.5 shadow-xs space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 font-bold text-[#0F172A]">
            <Filter className="h-3.5 w-3.5 text-[#2563EB]" /> Filters:
          </span>
          <select
            value={filters.dateFilter.preset}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                dateFilter: { ...f.dateFilter, preset: e.target.value as ReportingPeriodPreset },
              }))
            }
            aria-label="Reporting period"
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 font-semibold text-[#0F172A]"
          >
            {REPORTING_PERIOD_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          {filters.dateFilter.preset === 'custom' && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={filters.dateFilter.customStart}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, dateFilter: { ...f.dateFilter, customStart: e.target.value } }))
                }
                className="rounded-lg border border-[#E2E8F0] px-2 py-1"
              />
              <span>to</span>
              <input
                type="date"
                value={filters.dateFilter.customEnd}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, dateFilter: { ...f.dateFilter, customEnd: e.target.value } }))
                }
                className="rounded-lg border border-[#E2E8F0] px-2 py-1"
              />
            </div>
          )}

          <select
            value={filters.currency}
            onChange={(e) => setFilters((f) => ({ ...f, currency: e.target.value }))}
            aria-label="Currency"
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 font-semibold text-[#0F172A]"
          >
            {SUPPORTED_CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}
              </option>
            ))}
          </select>

          <select
            value={filters.dataSource}
            onChange={(e) => setFilters((f) => ({ ...f, dataSource: e.target.value }))}
            aria-label="Data source"
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 font-medium text-[#0F172A]"
          >
            <option value="all">All Data Sources</option>
            <option value="manual">Manual / Workspace</option>
            {evaluation.options.dataSources.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {evaluation.options.regions.length > 0 && (
            <select
              value={filters.region}
              onChange={(e) => setFilters((f) => ({ ...f, region: e.target.value }))}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 font-medium text-[#0F172A]"
            >
              <option value="all">All Regions</option>
              {evaluation.options.regions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          )}
          {evaluation.options.states.length > 0 && (
            <select
              value={filters.state}
              onChange={(e) => setFilters((f) => ({ ...f, state: e.target.value }))}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 font-medium text-[#0F172A]"
            >
              <option value="all">All States</option>
              {evaluation.options.states.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          )}
          {evaluation.options.cities.length > 0 && (
            <select
              value={filters.city}
              onChange={(e) => setFilters((f) => ({ ...f, city: e.target.value }))}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 font-medium text-[#0F172A]"
            >
              <option value="all">All Cities</option>
              {evaluation.options.cities.map((ct) => (
                <option key={ct} value={ct}>
                  {ct}
                </option>
              ))}
            </select>
          )}

          {/* Domain-specific filters */}
          {domain === 'crm' && (
            <>
              {evaluation.options.teams.length > 0 && (
                <select
                  value={filters.team}
                  onChange={(e) => setFilters((f) => ({ ...f, team: e.target.value }))}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5"
                >
                  <option value="all">All Teams</option>
                  {evaluation.options.teams.map((tm) => (
                    <option key={tm} value={tm}>
                      {tm}
                    </option>
                  ))}
                </select>
              )}
              <select
                value={filters.salesOwner}
                onChange={(e) => setFilters((f) => ({ ...f, salesOwner: e.target.value }))}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5"
              >
                <option value="all">All Owners</option>
                {evaluation.options.salesOwners.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
              <select
                value={filters.leadSource}
                onChange={(e) => setFilters((f) => ({ ...f, leadSource: e.target.value }))}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5"
              >
                <option value="all">All Lead Sources</option>
                {evaluation.options.leadSources.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              {evaluation.options.leadStatuses.length > 0 && (
                <select
                  value={filters.leadStatus}
                  onChange={(e) => setFilters((f) => ({ ...f, leadStatus: e.target.value }))}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5"
                >
                  <option value="all">All Lead Statuses</option>
                  {evaluation.options.leadStatuses.map((ls) => (
                    <option key={ls} value={ls}>
                      {ls}
                    </option>
                  ))}
                </select>
              )}
              <select
                value={filters.dealStage}
                onChange={(e) => setFilters((f) => ({ ...f, dealStage: e.target.value }))}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5"
              >
                <option value="all">All Stages</option>
                {evaluation.options.dealStages.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <select
                value={filters.dealStatus}
                onChange={(e) => setFilters((f) => ({ ...f, dealStatus: e.target.value }))}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5"
              >
                <option value="all">All Statuses</option>
                <option value="open">Open</option>
                <option value="won">Won</option>
                <option value="lost">Lost</option>
              </select>
              {evaluation.options.industries.length > 0 && (
                <select
                  value={filters.industry}
                  onChange={(e) => setFilters((f) => ({ ...f, industry: e.target.value }))}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5"
                >
                  <option value="all">All Industries</option>
                  {evaluation.options.industries.map((ind) => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  ))}
                </select>
              )}
              {evaluation.options.products.length > 0 && (
                <select
                  value={filters.product}
                  onChange={(e) => setFilters((f) => ({ ...f, product: e.target.value }))}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5"
                >
                  <option value="all">All Products</option>
                  {evaluation.options.products.map((pr) => (
                    <option key={pr} value={pr}>
                      {pr}
                    </option>
                  ))}
                </select>
              )}
            </>
          )}

          {domain === 'customer' && evaluation.options.industries.length > 0 && (
            <select
              value={filters.industry}
              onChange={(e) => setFilters((f) => ({ ...f, industry: e.target.value }))}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5"
            >
              <option value="all">All Industries</option>
              {evaluation.options.industries.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
          )}

          {domain === 'marketing' && (
            <>
              <select
                value={filters.trafficSource}
                onChange={(e) => setFilters((f) => ({ ...f, trafficSource: e.target.value }))}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5"
              >
                <option value="all">All Traffic Sources</option>
                <option value="organic">Organic</option>
                <option value="direct">Direct</option>
                <option value="referral">Referral</option>
                <option value="social">Social</option>
                <option value="paid">Paid</option>
              </select>
              {evaluation.options.landingPages.length > 0 && (
                <select
                  value={filters.landingPage}
                  onChange={(e) => setFilters((f) => ({ ...f, landingPage: e.target.value }))}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5"
                >
                  <option value="all">All Landing Pages</option>
                  {evaluation.options.landingPages.map((lp) => (
                    <option key={lp} value={lp}>
                      {lp}
                    </option>
                  ))}
                </select>
              )}
              {evaluation.options.devices.length > 0 && (
                <select
                  value={filters.device}
                  onChange={(e) => setFilters((f) => ({ ...f, device: e.target.value }))}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5"
                >
                  <option value="all">All Devices</option>
                  {evaluation.options.devices.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              )}
            </>
          )}

          {domain === 'ads' && (
            <>
              {evaluation.options.platforms.length > 0 && (
                <select
                  value={filters.platform}
                  onChange={(e) => setFilters((f) => ({ ...f, platform: e.target.value }))}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5"
                >
                  <option value="all">All Platforms</option>
                  {evaluation.options.platforms.map((pl) => (
                    <option key={pl} value={pl}>
                      {pl}
                    </option>
                  ))}
                </select>
              )}
              {evaluation.options.campaigns.length > 0 && (
                <select
                  value={filters.campaign}
                  onChange={(e) => setFilters((f) => ({ ...f, campaign: e.target.value }))}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5"
                >
                  <option value="all">All Campaigns</option>
                  {evaluation.options.campaigns.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setFilters((prev) => ({ ...DEFAULT_SHARED_DOMAIN_FILTERS, currency: prev.currency }))}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] px-2.5 py-1.5 font-medium text-[#0F172A] hover:bg-[#E2E8F0]"
        >
          <RotateCcw className="h-3 w-3" /> Reset
        </button>
      </div>

      {!customCheck.valid && customCheck.error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs text-[#DC2626]">
          {customCheck.error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
        <span>
          <strong className="text-[#0F172A]">Window:</strong>{' '}
          {evaluation.resolvedWindow.startDate
            ? `${evaluation.resolvedWindow.startDate} → ${evaluation.resolvedWindow.endDate}`
            : `All Time (to ${evaluation.resolvedWindow.endDate})`}
        </span>
        {evaluation.resolvedWindow.previousLabel && (
          <span>· Comparison: {evaluation.resolvedWindow.previousLabel}</span>
        )}
        {activeChips.map((c) => (
          <span key={c} className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#2563EB]">
            {c}
          </span>
        ))}
      </div>
    </section>
  );
}

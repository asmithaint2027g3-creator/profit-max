import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Compass,
  Gauge,
  Layers,
  Search,
  TrendingUp,
  Users
} from 'lucide-react';
import { profitPoolDiscoveryData } from '../../../data/offerings/profitPoolDiscoveryData';
import {
  CAPABILITY_EXTENSIONS,
  DISCOVERY_PROCESS_STAGES,
  HERO_SNAPSHOT_KPIS
} from '../../../data/offerings/profitPoolDiscoveryShowcaseData';
import OfferingsIntakeForm from '../../components/forms/OfferingsIntakeForm';
import { CapabilityItem } from '../../types/offeringsIndustries';

function CapabilityDetailsBlock({ cap }: { cap: CapabilityItem }) {
  const ext = CAPABILITY_EXTENSIONS[cap.id];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="px-2.5 py-0.5 rounded bg-[#2563EB] text-white text-[11px] font-bold">
          CAPABILITY {ext?.num ?? '01'}
        </span>
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
          {cap.groupName}
        </span>
      </div>

      <div className="space-y-1">
        <h2 className="text-2xl sm:text-[28px] font-extrabold text-[#020617] font-heading leading-tight">
          {cap.title}
        </h2>
        <p className="text-sm sm:text-[15px] font-semibold text-[#2563EB]">
          {ext?.businessQuestion}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-[13px]">
        <div className="p-3.5 rounded-xl border bg-slate-50 border-[#E2E8F0]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB] mb-1">
            What It Does
          </div>
          <p className="text-slate-600 leading-relaxed">{cap.whatProfitMachinesDoes}</p>
        </div>

        <div className="p-3.5 rounded-xl border bg-slate-50 border-[#E2E8F0]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A] mb-1">
            Why It Matters
          </div>
          <p className="text-slate-600 leading-relaxed">{cap.whyItMatters}</p>
        </div>
      </div>

      {/* Numbered Methodology */}
      <div className="space-y-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          How It Works
        </div>
        <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {cap.howItWorks.map((step, idx) => (
            <li
              key={step}
              className="p-3 rounded-lg border text-[13px] flex items-start gap-2 bg-white border-[#E2E8F0] text-slate-700"
            >
              <span className="font-bold text-[#2563EB] shrink-0">
                {String(idx + 1).padStart(2, '0')}.
              </span>
              <span className="leading-snug">{step}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Deliverables + Target KPI Values */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
        <div className="p-4 rounded-xl border bg-white border-[#E2E8F0]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB] mb-2">
            Key Deliverables
          </div>
          <ul className="space-y-1.5">
            {cap.deliverables.map((del) => (
              <li key={del} className="text-[13px] flex items-center gap-2 text-slate-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                <span>{del}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-4 rounded-xl border bg-white border-[#E2E8F0]">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
              Key Performance Indicators
            </span>
            <span className="text-[10px] text-slate-400"></span>
          </div>
          <div className="space-y-2.5">
            {ext?.kpis.map((kpi) => (
              <div
                key={kpi.name}
                className="flex items-center justify-between gap-3 border-b last:border-b-0 border-slate-100 pb-2 last:pb-0"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-bold text-[#020617]">{kpi.name}</div>
                  <div className="text-xs text-slate-500 leading-snug">{kpi.explanation}</div>
                </div>
                <span className="text-xl sm:text-2xl font-extrabold text-[#2563EB] tracking-tight shrink-0">
                  {kpi.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Related Capabilities Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-500">Related:</span>
          {cap.relatedCapabilities.map((rel) => (
            <Link
              key={rel.path}
              to={rel.path}
              className="text-[11px] font-semibold px-2.5 py-1 rounded-md border bg-slate-50 border-[#E2E8F0] text-slate-700 hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
            >
              {rel.name} →
            </Link>
          ))}
        </div>
        <a
          href="#consultation"
          className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline"
        >
          <span>{cap.nextStepCta.label}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}

export default function ProfitPoolDiscovery() {
  const data = profitPoolDiscoveryData;
  const location = useLocation();

  useEffect(() => {
    document.title = 'Profit Pool Discovery | ProfitMachines';
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const el = document.getElementById(id);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      }
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.hash, location.pathname]);

  const byId = (id: string) =>
    data.capabilities.find((c) => c.id === id) ?? data.capabilities[0];

  const cap01 = byId('market-opportunity-mapping');
  const cap02 = byId('market-whitespace');
  const cap03 = byId('customer-segmentation');
  const cap04 = byId('profit-pool-mapping');
  const cap05 = byId('buyer-intent-intelligence');
  const cap06 = byId('demand-forecasting');
  const cap07 = byId('icp-discovery');
  const cap08 = byId('buying-committee-intelligence');
  const cap09 = byId('value-pool-roi-modeling');
  const cap10 = byId('competitive-intelligence-pmf');

  return (
    <div className="min-h-screen bg-white text-[#0F172A] font-sans">
      {/* SECTION 01 – HERO (CLEAN WHITE) */}
      <section className="bg-white pt-16 pb-10 sm:pt-20 sm:pb-12 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-4">
            <Link to="/offerings" className="hover:text-[#2563EB] transition-colors">
              Offerings
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[#2563EB] font-bold">{data.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-[11px] font-bold uppercase tracking-wider">
                <Search className="w-3 h-3" />
                <span>MARKET &amp; SEGMENT INTELLIGENCE</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#020617] tracking-tight font-heading leading-[1.1]">
                Discover Where Profitable Growth Exists.
              </h1>
              <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                Identify attractive markets, uncover underserved opportunities, understand
                profitability and prioritise the market segments that deserve business attention.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href="#capabilities"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  <span>Explore Capabilities</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-[#020617] border border-[#E2E8F0] text-xs sm:text-sm font-bold transition-colors"
                >
                  <span>Book a Consultation</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl bg-slate-50 border border-[#E2E8F0] overflow-hidden shadow-md p-2.5 sm:p-3 space-y-3">
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#E2E8F0] bg-slate-900">
                <img
                  src="/images/hero-profit-pool.png"
                  alt="Global market opportunity map with regional opportunity markers and segment attractiveness intelligence"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                  <div className="text-[10px] text-slate-500">Regional Focus</div>
                  <div className="text-xs font-bold text-[#020617] mt-0.5">High-Yield Corridors</div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                  <div className="text-[10px] text-slate-500">Segment Signal</div>
                  <div className="text-xs font-bold text-[#2563EB] mt-0.5">Margin Concentration</div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                  <div className="text-[10px] text-slate-500">Coverage Lens</div>
                  <div className="text-xs font-bold text-[#020617] mt-0.5">Whitespace Detection</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02 – EXECUTIVE OPPORTUNITY SNAPSHOT */}
      <section className="py-8 bg-slate-50/70 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB] flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5" />
                <span>Executive Opportunity Snapshot</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">
                Your Market Opportunity at a Glance.
              </h2>
            </div>
            <p className="inline-flex items-center px-2.5 py-1 rounded-md bg-white border border-[#E2E8F0] text-[11px] font-semibold text-slate-600 self-start sm:self-auto">
              
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {HERO_SNAPSHOT_KPIS.map((kpi) => (
              <div
                key={kpi.code}
                className={`p-4 sm:p-5 rounded-xl bg-white border shadow-2xs flex flex-col justify-between gap-2.5 ${kpi.cardBorder}`}
              >
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {kpi.code}
                  </span>
                  <h3 className="text-sm sm:text-base font-extrabold text-[#020617] font-heading">
                    {kpi.name}
                  </h3>
                </div>
                <div className="space-y-2">
                  <div className={`text-3xl sm:text-4xl font-extrabold tracking-tight ${kpi.valueColor}`}>
                    {kpi.value}
                  </div>
                  <div className="w-full h-1 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${kpi.accentBar}`}
                      style={{ width: `${kpi.barPct}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-600 leading-snug">{kpi.explanation}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CAPABILITIES CONTINUOUS SHOWCASE (CLEAN WHITE / SOFT SLATE) */}
      <div id="capabilities" className="scroll-mt-24">
        {/* 01: MARKET OPPORTUNITY MAPPING */}
        <section id={cap01.id} className="py-8 sm:py-10 bg-white border-b border-[#E2E8F0] scroll-mt-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <CapabilityDetailsBlock cap={cap01} />
            </div>
            <div className="lg:col-span-6 space-y-3">
              <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-sm bg-slate-50 aspect-[16/10] p-2.5 sm:p-3">
                <img
                  src={CAPABILITY_EXTENSIONS[cap01.id].imageSrc}
                  alt={CAPABILITY_EXTENSIONS[cap01.id].imageAlt}
                  loading="lazy"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0] grid grid-cols-3 gap-3">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase">Region A</div>
                  <div className="text-xs font-bold text-[#020617]">High Readiness</div>
                  <div className="h-1.5 w-full rounded bg-slate-200 mt-1 overflow-hidden">
                    <div className="h-full w-4/5 bg-[#2563EB]" />
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase">Region B</div>
                  <div className="text-xs font-bold text-[#020617]">Selective Fit</div>
                  <div className="h-1.5 w-full rounded bg-slate-200 mt-1 overflow-hidden">
                    <div className="h-full w-3/5 bg-[#2563EB]" />
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase">Region C</div>
                  <div className="text-xs font-bold text-[#020617]">Blocked Access</div>
                  <div className="h-1.5 w-full rounded bg-slate-200 mt-1 overflow-hidden">
                    <div className="h-full w-1/4 bg-[#0F172A]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 02: MARKET WHITESPACE IDENTIFICATION */}
        <section id={cap02.id} className="py-8 sm:py-10 bg-slate-50/70 border-b border-[#E2E8F0] scroll-mt-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1 space-y-3">
              <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-sm bg-white aspect-[16/10] p-2.5 sm:p-3">
                <img
                  src={CAPABILITY_EXTENSIONS[cap02.id].imageSrc}
                  alt={CAPABILITY_EXTENSIONS[cap02.id].imageAlt}
                  loading="lazy"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] space-y-2">
                <div className="text-[11px] font-bold uppercase text-[#2563EB]">
                  Annotated Coverage Heatmap (Executive View)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div className="p-2 rounded bg-blue-50 border border-blue-200 text-[#020617] font-semibold">
                    Mid-Tier Compliance · High Gap
                  </div>
                  <div className="p-2 rounded bg-blue-50 border border-blue-200 text-[#020617] font-semibold">
                    Rapid Onboarding · Underserved
                  </div>
                  <div className="p-2 rounded bg-slate-100 border border-slate-200 text-slate-700 font-semibold">
                    Legacy Enterprise · Saturated
                  </div>
                  <div className="p-2 rounded bg-slate-100 border border-slate-200 text-slate-700 font-semibold">
                    Self-Serve SMB · Low Margin
                  </div>
                </div>
              </div>
            </div>
            <div className="lg:col-span-6 order-1 lg:order-2">
              <CapabilityDetailsBlock cap={cap02} />
            </div>
          </div>
        </section>

        {/* 03: MARKET SEGMENTATION & TARGETING */}
        <section id={cap03.id} className="py-8 sm:py-10 bg-white border-b border-[#E2E8F0] scroll-mt-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7">
                <CapabilityDetailsBlock cap={cap03} />
              </div>
              <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-sm bg-slate-50 aspect-[16/10] p-2.5 sm:p-3">
                <img
                  src={CAPABILITY_EXTENSIONS[cap03.id].imageSrc}
                  alt={CAPABILITY_EXTENSIONS[cap03.id].imageAlt}
                  loading="lazy"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {[
                {
                  tier: 'High-Yield Core Segments',
                  tone: 'border-t-[#2563EB]',
                  focus: 'Concentrate commercial capacity where gross margin and retention align.',
                  action: 'Prioritize dedicated outbound & executive sponsorship'
                },
                {
                  tier: 'Uncontested Market Whitespace',
                  tone: 'border-t-[#2563EB]',
                  focus: 'Capture underserved buyer cohorts ignored by legacy horizontal competitors.',
                  action: 'Launch targeted market-entry positioning and ICP pilots'
                },
                {
                  tier: 'Margin-Eroding / Low-Fit Accounts',
                  tone: 'border-t-[#0F172A]',
                  focus: 'Diagnose where discounting and high service overhead quietly destroy profit.',
                  action: 'Re-price, re-package, or re-allocate acquisition spend'
                }
              ].map((seg) => (
                <div
                  key={seg.tier}
                  className={`p-4 rounded-xl bg-slate-50 border border-[#E2E8F0] border-t-2 ${seg.tone} space-y-1.5`}
                >
                  <div className="text-sm font-extrabold text-[#020617] font-heading">{seg.tier}</div>
                  <p className="text-xs text-slate-600 leading-snug">{seg.focus}</p>
                  <div className="text-[11px] font-semibold text-[#2563EB] pt-1">
                    Action: {seg.action}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 04: PROFIT POOL ANALYSIS (WHITE BACKGROUND) */}
        <section id={cap04.id} className="py-8 sm:py-10 bg-slate-50/70 border-b border-[#E2E8F0] scroll-mt-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1 space-y-3">
              <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-sm bg-white aspect-[16/10] p-2.5 sm:p-3">
                <img
                  src={CAPABILITY_EXTENSIONS[cap04.id].imageSrc}
                  alt={CAPABILITY_EXTENSIONS[cap04.id].imageAlt}
                  loading="lazy"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#2563EB] font-bold uppercase">
                    Profit Concentration View (Executive View)
                  </span>
                  <span className="text-slate-500">Contribution vs Cost-to-Serve</span>
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-28 text-slate-700 shrink-0">Core Enterprise</span>
                    <div className="flex-1 h-2 rounded bg-slate-100 overflow-hidden">
                      <div className="h-full w-4/5 bg-[#2563EB]" />
                    </div>
                    <span className="font-bold text-[#2563EB] text-[11px]">High Margin</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-28 text-slate-700 shrink-0">Mid-Market SaaS</span>
                    <div className="flex-1 h-2 rounded bg-slate-100 overflow-hidden">
                      <div className="h-full w-3/5 bg-[#2563EB]/75" />
                    </div>
                    <span className="font-bold text-[#020617] text-[11px]">Balanced</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-28 text-slate-700 shrink-0">Custom Heavy</span>
                    <div className="flex-1 h-2 rounded bg-slate-100 overflow-hidden">
                      <div className="h-full w-1/4 bg-slate-400" />
                    </div>
                    <span className="font-bold text-slate-600 text-[11px]">High Drag</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="lg:col-span-6 order-1 lg:order-2">
              <CapabilityDetailsBlock cap={cap04} />
            </div>
          </div>
        </section>

        {/* 05: BUYER INTENT ANALYSIS */}
        <section id={cap05.id} className="py-8 sm:py-10 bg-white border-b border-[#E2E8F0] scroll-mt-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <CapabilityDetailsBlock cap={cap05} />
            </div>
            <div className="lg:col-span-6 space-y-3">
              <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-sm bg-slate-50 aspect-[16/10] p-2.5 sm:p-3">
                <img
                  src={CAPABILITY_EXTENSIONS[cap05.id].imageSrc}
                  alt={CAPABILITY_EXTENSIONS[cap05.id].imageAlt}
                  loading="lazy"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-[#E2E8F0]">
                  <div className="text-[10px] text-[#2563EB] font-bold">1st-Party</div>
                  <div className="font-bold text-[#020617] mt-0.5">Pricing &amp; Docs</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-[#E2E8F0]">
                  <div className="text-[10px] text-[#2563EB] font-bold">Category</div>
                  <div className="font-bold text-[#020617] mt-0.5">Research Spikes</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-[#E2E8F0]">
                  <div className="text-[10px] text-slate-500 font-bold">Triggers</div>
                  <div className="font-bold text-[#020617] mt-0.5">Hiring &amp; Tech</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 06: DEMAND FORECASTING */}
        <section id={cap06.id} className="py-8 sm:py-10 bg-slate-50/70 border-b border-[#E2E8F0] scroll-mt-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1 space-y-3">
              <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-sm bg-white aspect-[16/10] p-2.5 sm:p-3">
                <img
                  src={CAPABILITY_EXTENSIONS[cap06.id].imageSrc}
                  alt={CAPABILITY_EXTENSIONS[cap06.id].imageAlt}
                  loading="lazy"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#2563EB]" />
                  <span className="font-bold text-[#020617]">Scenario Envelopes (Executive View)</span>
                </div>
                <div className="flex gap-2 text-[11px]">
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">P10 Conservative</span>
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-[#2563EB] font-bold">P50 Expected</span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-[#020617]">P90 Upside</span>
                </div>
              </div>
            </div>
            <div className="lg:col-span-6 order-1 lg:order-2">
              <CapabilityDetailsBlock cap={cap06} />
            </div>
          </div>
        </section>

        {/* 07: IDEAL CUSTOMER PROFILE DISCOVERY */}
        <section id={cap07.id} className="py-8 sm:py-10 bg-white border-b border-[#E2E8F0] scroll-mt-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <CapabilityDetailsBlock cap={cap07} />
            </div>
            <div className="lg:col-span-6 space-y-3">
              <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-sm bg-slate-50 aspect-[16/10] p-2.5 sm:p-3">
                <img
                  src={CAPABILITY_EXTENSIONS[cap07.id].imageSrc}
                  alt={CAPABILITY_EXTENSIONS[cap07.id].imageAlt}
                  loading="lazy"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0] grid grid-cols-3 gap-2.5 text-center text-xs">
                <div className="p-2.5 rounded-lg bg-white border border-blue-200">
                  <div className="font-bold text-[#2563EB]">Tier 1 ICP</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">Fastest Cycle</div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-blue-200">
                  <div className="font-bold text-[#2563EB]">Tier 2 ICP</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">Selective Fit</div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                  <div className="font-bold text-slate-600">Non-ICP</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">Disqualify Early</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 08: BUYING COMMITTEE MAPPING */}
        <section id={cap08.id} className="py-8 sm:py-10 bg-slate-50/70 border-b border-[#E2E8F0] scroll-mt-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1 space-y-3">
              <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-sm bg-white aspect-[16/10] p-2.5 sm:p-3">
                <img
                  src={CAPABILITY_EXTENSIONS[cap08.id].imageSrc}
                  alt={CAPABILITY_EXTENSIONS[cap08.id].imageAlt}
                  loading="lazy"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] space-y-2">
                <div className="text-[11px] font-bold uppercase text-[#2563EB] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  <span>5-Role Buying Committee Topology</span>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {[
                    'Economic Buyer',
                    'Internal Champion',
                    'Technical Evaluator',
                    'Security / Compliance Gate',
                    'Procurement Controller'
                  ].map((role) => (
                    <span
                      key={role}
                      className="px-2.5 py-1 rounded-md bg-slate-50 border border-[#E2E8F0] font-semibold text-[#020617]"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="lg:col-span-6 order-1 lg:order-2">
              <CapabilityDetailsBlock cap={cap08} />
            </div>
          </div>
        </section>

        {/* 09: OPPORTUNITY SIZING & ROI MODELING (WHITE BACKGROUND) */}
        <section id={cap09.id} className="py-8 sm:py-10 bg-white border-b border-[#E2E8F0] scroll-mt-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <CapabilityDetailsBlock cap={cap09} />
            </div>
            <div className="lg:col-span-6 space-y-3">
              <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-sm bg-slate-50 aspect-[16/10] p-2.5 sm:p-3">
                <img
                  src={CAPABILITY_EXTENSIONS[cap09.id].imageSrc}
                  alt={CAPABILITY_EXTENSIONS[cap09.id].imageAlt}
                  loading="lazy"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0] grid grid-cols-3 gap-2.5 text-center text-xs">
                <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                  <div className="text-[10px] text-slate-500">Conservative</div>
                  <div className="font-bold text-[#020617] mt-0.5">Baseline Case</div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-blue-200">
                  <div className="text-[10px] text-[#2563EB]">Expected</div>
                  <div className="font-bold text-[#2563EB] mt-0.5">Target Case</div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-blue-200">
                  <div className="text-[10px] text-[#2563EB]">Upside</div>
                  <div className="font-bold text-[#020617] mt-0.5">Expansion Case</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 10: COMPETITIVE POSITIONING & MARKET FIT */}
        <section id={cap10.id} className="py-8 sm:py-10 bg-slate-50/70 border-b border-[#E2E8F0] scroll-mt-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1 space-y-3">
              <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-sm bg-white aspect-[16/10] p-2.5 sm:p-3">
                <img
                  src={CAPABILITY_EXTENSIONS[cap10.id].imageSrc}
                  alt={CAPABILITY_EXTENSIONS[cap10.id].imageAlt}
                  loading="lazy"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] space-y-2">
                <div className="text-[11px] font-bold uppercase text-[#2563EB] flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" />
                  <span>Competitive Positioning Matrix (Executive View)</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded bg-slate-50 border border-[#E2E8F0]">
                    <div className="font-bold text-[#020617]">TCO Transparency</div>
                    <div className="text-[11px] text-slate-600">Clear multi-year cost visibility</div>
                  </div>
                  <div className="p-2.5 rounded bg-slate-50 border border-[#E2E8F0]">
                    <div className="font-bold text-[#020617]">Time-to-Value</div>
                    <div className="text-[11px] text-slate-600">Focused segment deployment</div>
                  </div>
                </div>
              </div>
            </div>
            <div className="lg:col-span-6 order-1 lg:order-2">
              <CapabilityDetailsBlock cap={cap10} />
            </div>
          </div>
        </section>
      </div>

      {/* PROCESS SECTION */}
      <section id="methodology" className="py-8 sm:py-10 bg-white border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>Discovery Process</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">
                From Market Discovery to Opportunity Prioritisation.
              </h2>
            </div>
            <span className="text-[11px] text-slate-500">Proposed 5-stage discovery flow</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {DISCOVERY_PROCESS_STAGES.map((st) => (
              <div
                key={st.num}
                className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0] space-y-1.5 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-[#2563EB] text-white text-[10px] font-bold">
                    {st.num}
                  </span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB]" />
                </div>
                <h3 className="text-sm font-extrabold text-[#020617] font-heading">{st.title}</h3>
                <p className="text-xs text-slate-600 leading-snug">{st.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONSULTATION CTA (CLEAN WHITE) */}
      <section id="consultation" className="py-10 bg-slate-50/70 scroll-mt-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2.5">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Find Your Next Profitable Market Opportunity.
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Discover where your business can compete more effectively, identify underserved
              markets and prioritise opportunities with stronger commercial potential.
            </p>
            <div className="pt-1">
              <Link
                to="/book-consultation"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs sm:text-sm font-bold transition-colors"
              >
                <span>Book a Consultation</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <OfferingsIntakeForm pageContext={data.title} defaultObjective={data.title} />
        </div>
      </section>
    </div>
  );
}

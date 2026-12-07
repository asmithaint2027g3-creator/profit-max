import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  Eye,
  Gauge,
  Layers,
  Lock,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';
import OfferingsIntakeForm from '../components/forms/OfferingsIntakeForm';
import {
  BUSINESS_MODELS,
  CORE_ARCH_FLOW,
  ECOSYSTEM_STAGES,
  EIGHT_OFFERINGS,
  EXECUTION_STAGES,
  EXECUTIVE_KPI_AREAS,
  GROWTH_CHALLENGES,
  HERO_SIGNALS,
  OfferingModule
} from '../../data/offerings/offeringsMainData';

function OfferingCapabilitiesFooter({
  off,
  dark
}: {
  off: OfferingModule;
  dark: boolean;
}) {
  return (
    <div
      className={`pt-3 border-t flex flex-wrap items-center justify-between gap-2 ${dark ? 'border-slate-800' : 'border-[#E2E8F0]'
        }`}
    >
      <div className="flex flex-wrap gap-1.5">
        {off.capabilities.map((cap) => (
          <Link
            key={cap.path}
            to={cap.path}
            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border transition-colors ${dark
                ? 'bg-[#0F172A] border-slate-800 text-slate-300 hover:border-blue-500 hover:text-white'
                : 'bg-white border-[#E2E8F0] text-slate-700 hover:border-[#2563EB] hover:text-[#2563EB]'
              }`}
          >
            {cap.label}
          </Link>
        ))}
      </div>
      <Link
        to={off.path}
        className={`inline-flex items-center gap-1 text-xs font-bold shrink-0 hover:underline ${dark ? 'text-blue-400 hover:text-blue-300' : 'text-[#2563EB]'
          }`}
      >
        <span>Explore {off.title}</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}

export default function Offerings() {
  const location = useLocation();
  const [selectedSignalId, setSelectedSignalId] = useState<string>('whitespace');
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>('pipeline');
  const [offerings, setOfferings] = useState<OfferingModule[]>(EIGHT_OFFERINGS);
  const [ecosystemStages, setEcosystemStages] = useState(ECOSYSTEM_STAGES);
  const [executionStages, setExecutionStages] = useState(EXECUTION_STAGES);
  const [businessModels, setBusinessModels] = useState(BUSINESS_MODELS);
  const [executiveKpis, setExecutiveKpis] = useState(EXECUTIVE_KPI_AREAS);
  const [coreArchFlow, setCoreArchFlow] = useState(CORE_ARCH_FLOW);
  const [growthChallenges, setGrowthChallenges] = useState(GROWTH_CHALLENGES);

  useEffect(() => {
    let active = true;
    fetch('/api/offerings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.offerings) && data.offerings.length >= 8) {
          setOfferings(
            data.offerings.map((remote: any, idx: number) => {
              const fallback = EIGHT_OFFERINGS.find((o) => o.id === remote.id) || EIGHT_OFFERINGS[idx];
              return {
                ...fallback,
                ...remote,
                icon: fallback?.icon || Layers,
                capabilities:
                  Array.isArray(remote.capabilities) && remote.capabilities.length > 0
                    ? remote.capabilities
                    : fallback?.capabilities || [],
              };
            })
          );
        }
        if (Array.isArray(data.ecosystemStages) && data.ecosystemStages.length > 0) {
          setEcosystemStages(data.ecosystemStages);
        }
        if (Array.isArray(data.executionStages) && data.executionStages.length > 0) {
          setExecutionStages(data.executionStages);
        }
        if (Array.isArray(data.businessModels) && data.businessModels.length > 0) {
          setBusinessModels(data.businessModels);
        }
        if (Array.isArray(data.executiveKpiAreas) && data.executiveKpiAreas.length > 0) {
          setExecutiveKpis(data.executiveKpiAreas);
        }
        if (Array.isArray(data.coreArchFlow) && data.coreArchFlow.length > 0) {
          setCoreArchFlow(data.coreArchFlow);
        }
        if (Array.isArray(data.growthChallenges) && data.growthChallenges.length > 0) {
          setGrowthChallenges(
            data.growthChallenges.map((remote: any, idx: number) => {
              const fallback =
                GROWTH_CHALLENGES.find((c) => c.id === remote.id) || GROWTH_CHALLENGES[idx];
              return {
                ...fallback,
                ...remote,
                icon: fallback?.icon || AlertTriangle,
              };
            })
          );
        }
      })
      .catch(() => {
        // Keep static TypeScript fallback silently
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedSignal =
    HERO_SIGNALS.find((s) => s.id === selectedSignalId) ?? HERO_SIGNALS[0];
  const selectedChallenge =
    growthChallenges.find((c) => c.id === selectedChallengeId) ?? growthChallenges[0];

  useEffect(() => {
    document.title = 'Offerings | ProfitMachines AI-Native Revenue Transformation Platform';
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

  const offering01 = offerings[0] || EIGHT_OFFERINGS[0];
  const offering02 = offerings[1] || EIGHT_OFFERINGS[1];
  const offering03 = offerings[2] || EIGHT_OFFERINGS[2];
  const offering04 = offerings[3] || EIGHT_OFFERINGS[3];
  const offering05 = offerings[4] || EIGHT_OFFERINGS[4];
  const offering06 = offerings[5] || EIGHT_OFFERINGS[5];
  const offering07 = offerings[6] || EIGHT_OFFERINGS[6];
  const offering08 = offerings[7] || EIGHT_OFFERINGS[7];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* SECTION 1 – HERO */}
      <section className="relative pt-16 pb-8 sm:pt-20 sm:pb-10 bg-[#020617] text-white border-b border-slate-800 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-3.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-[11px] font-bold tracking-widest uppercase font-mono">
                <Layers className="w-3 h-3 text-blue-400" />
                <span>AI-Native Revenue Transformation Platform</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-extrabold text-white tracking-tight font-heading leading-[1.1]">
                Turn Revenue Opportunities Into Measurable Business Growth.
              </h1>
              <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed">
                Discover where growth is hiding, identify revenue constraints and connect the
                decisions that improve business performance.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <a
                  href="#explore-offerings"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  <span>Explore Our Offerings</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white border border-slate-700 text-xs sm:text-sm font-bold transition-colors"
                >
                  <span>Book a Consultation</span>
                </Link>
              </div>
            </div>

            {/* Right: Revenue Opportunity Intelligence Panel + Integrated Market Visual */}
            <div className="lg:col-span-7 rounded-2xl bg-[#0F172A] border border-slate-800 overflow-hidden shadow-xl">
              <div className="relative h-28 sm:h-32 w-full overflow-hidden border-b border-slate-800">
                <img
                  src="/images/hero-profit-pool.png"
                  alt="Enterprise market opportunity map and revenue pool intelligence visualization"
                  className="w-full h-full object-cover opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-[#0F172A]/45 to-transparent" />
                <div className="absolute bottom-2.5 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-300">
                    Revenue Opportunity Intelligence Panel
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#020617]/85 border border-slate-700 text-slate-300">
                    
                  </span>
                </div>
              </div>

              <div className="p-3.5 sm:p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {HERO_SIGNALS.map((sig) => {
                    const isSelected = sig.id === selectedSignal.id;
                    return (
                      <button
                        key={sig.id}
                        type="button"
                        onClick={() => setSelectedSignalId(sig.id)}
                        className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${isSelected
                            ? 'bg-[#020617] border-[#2563EB] ring-1 ring-[#2563EB]/40'
                            : 'bg-[#020617]/75 border-slate-800 hover:border-slate-700'
                          }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-xs font-bold text-white">{sig.label}</span>
                          <span
                            className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border shrink-0 ${sig.statusTone}`}
                          >
                            {sig.status}
                          </span>
                        </div>
                        <div className="w-full h-1 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#10B981]"
                            style={{ width: `${sig.barPct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Signal Detail Strip */}
                <div className="p-3 rounded-xl bg-[#020617] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="space-y-0.5">
                    <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#10B981]">
                      Selected Signal – {selectedSignal.label}
                    </div>
                    <p className="text-xs text-slate-300 leading-snug">
                      {selectedSignal.summary}
                    </p>
                  </div>
                  <Link
                    to={selectedSignal.linkedPath}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2563EB]/15 border border-blue-500/40 text-[11px] font-bold text-blue-300 hover:text-white hover:bg-[#2563EB] transition-colors shrink-0"
                  >
                    <span>Associated offering: {selectedSignal.linkedOffering}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 – CONNECTED REVENUE ECOSYSTEM */}
      <section className="py-7 sm:py-8 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="max-w-3xl space-y-1">
            <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563EB]">
              Connected Revenue Ecosystem
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">
              One Connected System for Revenue Transformation.
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Revenue growth is not created by isolated activities. It comes from connecting market
              opportunity, demand, sales execution, operations and customer value.
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-[#E2E8F0] p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {ecosystemStages.map((item, idx) => (
                <Link
                  key={item.stage}
                  to={item.path}
                  className="group p-3 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#2563EB] transition-colors flex flex-col justify-between gap-1.5 shadow-2xs"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-mono font-bold text-[#2563EB] mb-0.5">
                      <span>
                        {item.step}. {item.stage}
                      </span>
                      {idx < ecosystemStages.length - 1 ? (
                        <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-[#2563EB]" />
                      ) : (
                        <RefreshCw className="w-3 h-3 text-[#10B981]" />
                      )}
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-[#020617] font-heading">
                      {item.offering}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">{item.summary}</p>
                </Link>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <Link
                to="/offerings/gtm-transformation"
                className="p-3 rounded-xl bg-white border border-blue-200 hover:border-[#2563EB] transition-colors flex items-start gap-2.5"
              >
                <Compass className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                <div>
                  <div className="text-[10px] font-mono font-bold uppercase text-[#2563EB]">
                    Cross-Functional Capability
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-[#020617]">
                    GTM Transformation
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Aligns market entry, territory design, and commercial operating models across every stage.
                  </p>
                </div>
              </Link>

              <Link
                to="/offerings/growth-intelligence"
                className="p-3 rounded-xl bg-white border border-blue-200 hover:border-[#2563EB] transition-colors flex items-start gap-2.5"
              >
                <Eye className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                <div>
                  <div className="text-[10px] font-mono font-bold uppercase text-[#2563EB]">
                    Cross-Functional Capability
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-[#020617]">
                    Growth Intelligence
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Connects revenue drivers, unit economics, and scenario modeling for leadership decisions.
                  </p>
                </div>
              </Link>

              <Link
                to="/offerings/ai-trust-governance"
                className="p-3 rounded-xl bg-[#020617] border border-slate-800 hover:border-[#10B981] transition-colors flex items-start gap-2.5 text-white"
              >
                <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                <div>
                  <div className="text-[10px] font-mono font-bold uppercase text-[#10B981]">
                    Trust &amp; Control Layer
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-white">
                    AI Trust &amp; Governance
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Enforces policy boundaries, access permissions, and auditability across the system.
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 – BUSINESS CHALLENGE EXPLORER */}
      <section id="challenges" className="py-7 sm:py-8 bg-slate-50 border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="max-w-3xl space-y-1">
            <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563EB] flex items-center gap-1.5">
              <AlertTriangle className="w-3 h-3" />
              <span>Business Challenge Explorer</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">
              Where Is Your Revenue Growth Getting Stuck?
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {growthChallenges.map((ch) => {
              const Icon = ch.icon;
              const isActive = ch.id === selectedChallenge.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedChallengeId(ch.id)}
                  className={`text-left p-3.5 rounded-xl border flex flex-col justify-between gap-2 transition-all cursor-pointer ${isActive
                      ? 'bg-white border-[#2563EB] ring-2 ring-[#2563EB]/20 shadow-sm'
                      : 'bg-white border-[#E2E8F0] hover:border-slate-300 shadow-2xs'
                    }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-[#2563EB]">
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-[10px] font-mono font-semibold text-[#10B981]">
                        {ch.offering}
                      </span>
                    </div>
                    <h3 className="text-xs sm:text-sm font-extrabold text-[#020617] font-heading">
                      {ch.label}
                    </h3>
                    <p className="text-[11px] text-slate-600 leading-snug">{ch.issue}</p>
                  </div>
                  <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-[#2563EB]">
                    <span>{isActive ? 'Selected in diagnosis' : 'Inspect diagnosis'}</span>
                    <ArrowRight className="w-3 h-3" />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl bg-[#020617] text-white border border-slate-800 p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-4 space-y-1">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#10B981]">
                Recommended: {selectedChallenge.offering}
              </div>
              <h3 className="text-base sm:text-lg font-extrabold font-heading text-white">
                {selectedChallenge.label}
              </h3>
            </div>
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="text-[10px] font-mono font-bold uppercase text-blue-300 mb-0.5">
                  Business Issue
                </div>
                <p className="text-xs text-slate-300 leading-snug">
                  {selectedChallenge.issue}
                </p>
              </div>
              <div>
                <div className="text-[10px] font-mono font-bold uppercase text-emerald-300 mb-0.5">
                  Why It Matters
                </div>
                <p className="text-xs text-slate-300 leading-snug">
                  {selectedChallenge.whyMatters}
                </p>
              </div>
            </div>
            <div className="lg:col-span-3 flex lg:justify-end">
              <Link
                to={selectedChallenge.path}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-xs font-bold transition-colors"
              >
                <span>Explore {selectedChallenge.offering}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4 – EIGHT CONNECTED OFFERINGS */}
      <section id="explore-offerings" className="py-8 sm:py-9 bg-white border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="max-w-3xl space-y-1">
            <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563EB]">
              Eight Connected Offerings
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">
              Eight Connected Capabilities. One Revenue Transformation System.
            </h2>
          </div>

          <div className="space-y-4">
            {/* 01: Featured Dark Full-Width Flagship Row */}
            <article className="rounded-2xl bg-[#020617] text-white border border-slate-800 p-5 sm:p-6 shadow-lg">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#2563EB] text-white font-mono text-[11px] font-bold">
                      {offering01.num}
                    </span>
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#10B981]">
                      {offering01.title}
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold font-heading text-white leading-snug">
                    {offering01.question}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                    {offering01.problemSummary}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {offering01.focusAreas.map((area) => (
                      <span
                        key={area}
                        className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#0F172A] border border-slate-700 text-slate-200"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                  <OfferingCapabilitiesFooter off={offering01} dark={true} />
                </div>
                <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-800 aspect-[16/9] bg-slate-900">
                  <img
                    src={offering01.imageSrc}
                    alt={offering01.imageAlt}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </article>

            {/* 02 & 03 & 04: Asymmetric 12-Col Bento */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <article className="lg:col-span-6 rounded-2xl bg-slate-50 border border-[#E2E8F0] overflow-hidden flex flex-col justify-between">
                <div className="aspect-[16/9] w-full overflow-hidden bg-slate-900 border-b border-[#E2E8F0]">
                  <img
                    src={offering02.imageSrc}
                    alt={offering02.imageAlt}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 sm:p-5 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#2563EB] text-white font-mono text-[11px] font-bold">
                        {offering02.num}
                      </span>
                      <span className="text-[11px] font-mono font-bold uppercase text-[#2563EB]">
                        {offering02.title}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-extrabold font-heading text-[#020617]">
                      {offering02.question}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {offering02.problemSummary}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {offering02.focusAreas.map((area) => (
                        <span
                          key={area}
                          className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-[#E2E8F0] text-slate-700"
                        >
                          {area}
                        </span>
                      ))}
                    </div>
                  </div>
                  <OfferingCapabilitiesFooter off={offering02} dark={false} />
                </div>
              </article>

              <div className="lg:col-span-6 flex flex-col gap-4">
                {[offering03, offering04].map((off) => (
                  <article
                    key={off.id}
                    className="rounded-2xl bg-slate-50 border border-[#E2E8F0] p-4 sm:p-5 flex flex-col justify-between gap-3 flex-1"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center">
                      <div className="sm:col-span-7 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-[#2563EB] text-white font-mono text-[11px] font-bold">
                            {off.num}
                          </span>
                          <span className="text-[11px] font-mono font-bold uppercase text-[#2563EB]">
                            {off.title}
                          </span>
                        </div>
                        <h3 className="text-base font-extrabold font-heading text-[#020617]">
                          {off.question}
                        </h3>
                        <p className="text-xs text-slate-600 leading-snug">
                          {off.problemSummary}
                        </p>
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {off.focusAreas.map((area) => (
                            <span
                              key={area}
                              className="text-[10px] font-mono px-2 py-0.5 rounded bg-white border border-[#E2E8F0] text-slate-700"
                            >
                              {area}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="sm:col-span-5 rounded-xl overflow-hidden border border-[#E2E8F0] aspect-[16/10] bg-slate-900">
                        <img
                          src={off.imageSrc}
                          alt={off.imageAlt}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                    <OfferingCapabilitiesFooter off={off} dark={false} />
                  </article>
                ))}
              </div>
            </div>

            {/* 05 & 06 & 07: Balanced 3-Column Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {[offering05, offering06, offering07].map((off) => (
                <article
                  key={off.id}
                  className="rounded-2xl bg-white border border-[#E2E8F0] shadow-2xs overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/9] w-full overflow-hidden bg-slate-900 border-b border-[#E2E8F0]">
                      <img
                        src={off.imageSrc}
                        alt={off.imageAlt}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4 space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#2563EB] text-white font-mono text-[11px] font-bold">
                          {off.num}
                        </span>
                        <span className="text-[11px] font-mono font-bold uppercase text-[#2563EB]">
                          {off.title}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold font-heading text-[#020617] leading-snug">
                        {off.question}
                      </h3>
                      <p className="text-xs text-slate-600 leading-snug">
                        {off.problemSummary}
                      </p>
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {off.focusAreas.map((area) => (
                          <span
                            key={area}
                            className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-50 border border-[#E2E8F0] text-slate-700"
                          >
                            {area}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="px-4 pb-4">
                    <OfferingCapabilitiesFooter off={off} dark={false} />
                  </div>
                </article>
              ))}
            </div>

            {/* 08: Full-Width Trust & Governance Foundation Banner */}
            <article className="rounded-2xl bg-[#0F172A] text-white border border-slate-800 p-5 sm:p-6 shadow-lg">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-800 aspect-[16/9] bg-slate-950">
                  <img
                    src={offering08.imageSrc}
                    alt={offering08.imageAlt}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#10B981] text-[#020617] font-mono text-[11px] font-bold">
                      {offering08.num}
                    </span>
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#10B981]">
                      {offering08.title}
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold font-heading text-white leading-snug">
                    {offering08.question}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {offering08.problemSummary}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {offering08.focusAreas.map((area) => (
                      <span
                        key={area}
                        className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#020617] border border-slate-700 text-slate-200"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                  <OfferingCapabilitiesFooter off={offering08} dark={true} />
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* SECTION 5 – CONNECTED REVENUE ARCHITECTURE */}
      <section id="architecture" className="py-7 sm:py-8 bg-[#020617] text-white border-b border-slate-800 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="max-w-3xl space-y-1">
            <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#10B981]">
              Connected Revenue Architecture
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white font-heading">
              One Connected System for Revenue Transformation.
            </h2>
          </div>

          <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-4 sm:p-5 space-y-3.5">
            <Link
              to="/offerings/growth-intelligence"
              className="block p-3.5 rounded-xl bg-[#020617] border border-cyan-500/40 hover:border-cyan-400 transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                    Feedback &amp; Decision-Intelligence Layer
                  </span>
                </div>
                <span className="text-xs font-bold text-cyan-300">Growth Intelligence →</span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                Connects revenue drivers, unit economics and scenarios to guide decisions across every execution stage.
              </p>
            </Link>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 items-stretch">
              {coreArchFlow.map((node, idx) => (
                <div key={node.title} className="flex items-center gap-1.5">
                  <Link
                    to={node.path}
                    className="flex-1 h-full p-3 rounded-xl bg-[#020617] border border-slate-800 hover:border-[#2563EB] transition-colors flex flex-col justify-between gap-1.5"
                  >
                    <div className="text-[10px] font-mono text-blue-400">{node.num}</div>
                    <div className="text-xs sm:text-sm font-extrabold text-white font-heading">
                      {node.title}
                    </div>
                    <div className="text-[11px] text-slate-400">{node.role}</div>
                  </Link>
                  {idx < coreArchFlow.length - 1 && (
                    <ArrowRight className="hidden md:block w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                  )}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Link
                to="/offerings/gtm-transformation"
                className="p-3.5 rounded-xl bg-[#020617] border border-blue-900/70 hover:border-blue-500 transition-colors"
              >
                <div className="text-[10px] font-mono font-bold uppercase text-blue-400">
                  Operating Alignment Layer
                </div>
                <div className="text-sm font-extrabold text-white mt-0.5">
                  GTM Transformation
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Aligns market, demand, sales and customer success execution.
                </p>
              </Link>

              <Link
                to="/offerings/ai-trust-governance"
                className="p-3.5 rounded-xl bg-[#020617] border border-emerald-900/70 hover:border-emerald-500 transition-colors"
              >
                <div className="text-[10px] font-mono font-bold uppercase text-[#10B981] flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  <span>Cross-Cutting Control Foundation</span>
                </div>
                <div className="text-sm font-extrabold text-white mt-0.5">
                  AI Trust &amp; Governance
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Supports permissions, risk controls and auditability.
                </p>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6 – EXECUTION PROCESS */}
      <section className="py-7 sm:py-8 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="max-w-2xl space-y-1">
              <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563EB]">
                Execution Process
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">
                From Business Challenges to Revenue Transformation.
              </h2>
            </div>
            <Link
              to="/growth-science"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-bold transition-colors shrink-0 self-start sm:self-auto"
            >
              <span>Explore Approach</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {executionStages.map((st) => (
              <div
                key={st.num}
                className="p-3.5 rounded-xl bg-slate-50 border border-[#E2E8F0] space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-[#2563EB] text-white font-mono text-[10px] font-bold">
                    {st.num}
                  </span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                </div>
                <h3 className="text-sm font-extrabold text-[#020617] font-heading">{st.title}</h3>
                <div className="text-[11px] font-bold text-[#2563EB]">{st.short}</div>
                <p className="text-[11px] text-slate-600 leading-snug">{st.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 7 – EXECUTIVE KPI INTELLIGENCE (MATCHED PALETTE, COMPACT FONT & SPACING) */}
      <section id="kpi-framework" className="py-7 sm:py-8 bg-slate-50 border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div className="space-y-1">
              <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563EB] flex items-center gap-1.5">
                <Gauge className="w-3 h-3" />
                <span>Executive KPI Intelligence</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">
                Make Business Performance Easier to Understand.
              </h2>
            </div>
            <p className="inline-flex items-center px-2.5 py-1 rounded-md bg-white border border-[#E2E8F0] text-[11px] font-mono font-semibold text-slate-600 self-start sm:self-auto">
              
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {executiveKpis.map((kpi) => (
              <div
                key={kpi.code}
                className={`p-4 sm:p-5 rounded-xl border shadow-2xs flex flex-col justify-between gap-2.5 ${kpi.cardBg} ${kpi.cardBorder}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                      {kpi.code}
                    </span>
                    <h3 className="text-base font-extrabold text-[#020617] font-heading">
                      {kpi.name}
                    </h3>
                  </div>
                  <span
                    className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border shrink-0 ${kpi.badgeClasses}`}
                  >
                    {kpi.label}
                  </span>
                </div>

                <div className="space-y-2">
                  <div
                    className={`text-2xl sm:text-3xl font-extrabold font-mono tracking-tight ${kpi.valueColor}`}
                  >
                    {kpi.value}
                  </div>
                  <div className="w-full h-1 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${kpi.accentBar}`}
                      style={{ width: `${kpi.barPct}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-600 leading-snug">{kpi.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 8 – BUSINESS MODELS */}
      <section className="py-7 sm:py-8 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-5 space-y-2.5">
              <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563EB] flex items-center gap-1.5">
                <Building2 className="w-3 h-3" />
                <span>Business Models</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">
                Revenue Transformation Across Business Models.
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Apply connected revenue intelligence, pipeline discipline, and AI governance across
                your commercial model.
              </p>
              <div className="rounded-xl overflow-hidden border border-[#E2E8F0] aspect-[16/9] bg-slate-900">
                <img
                  src="/images/company-hero.png"
                  alt="Enterprise headquarters and global commercial network environment"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {businessModels.map((model) => (
                <Link
                  key={model.path}
                  to={model.path}
                  className="group p-3.5 rounded-xl bg-slate-50 hover:bg-blue-50/60 border border-[#E2E8F0] hover:border-[#2563EB] transition-colors flex flex-col justify-between gap-1.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-[#020617] font-heading">
                        {model.title}
                      </h3>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#2563EB]" />
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-snug">{model.focus}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 9 – EXECUTIVE CONSULTATION */}
      <section id="intake" className="py-8 sm:py-10 bg-slate-50 border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-3.5 lg:sticky lg:top-24">
              <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563EB]">
                Executive Consultation
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">
                Find Your Next Revenue Opportunity.
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Let&apos;s identify commercial opportunities, operational constraints and growth
                decisions that matter most to your business.
              </p>
              <div className="rounded-xl overflow-hidden border border-[#E2E8F0] shadow-sm aspect-[16/9] bg-slate-900">
                <img
                  src="/images/book-demo-preview.png"
                  alt="Executive workstation displaying revenue intelligence and pipeline telemetry"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#E2E8F0] space-y-1.5 text-xs text-slate-600">
                <div className="font-bold text-[#020617]">Session Focus Areas:</div>
                <ul className="space-y-1">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                    <span>Commercial bottleneck and pipeline progression review</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                    <span>Prioritized offering sequence across your GTM model</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                    <span>AI governance and operational handoff readiness</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="lg:col-span-7">
              <OfferingsIntakeForm />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 10 – FINAL CONVERSION CTA */}
      <section className="py-9 sm:py-11 bg-[#020617] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3.5">
          <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-[11px] font-mono font-bold uppercase tracking-wider">
            <span>Enterprise Revenue Transformation</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-heading">
            Build Your Next Enterprise AI Revenue Engine.
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Identify your revenue opportunities, address execution constraints and create a
            connected path to sustainable growth.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-1">
            <Link
              to="/book-consultation"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-xs sm:text-sm font-bold transition-colors"
            >
              <span>Book a Consultation</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <a
              href="#intake"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white border border-slate-700 text-xs sm:text-sm font-bold transition-colors"
            >
              <span>Schedule Architecture Session</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

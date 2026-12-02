import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  Network,
  Handshake,
  Building2,
  Cloud,
  Compass
} from 'lucide-react';
import { page07EcosystemRevenueGrowth } from './data/page07EcosystemRevenueGrowth';
import {
  AiSalesCapabilityShowcase,
  useAiSalesHashNavigation
} from './AiSalesCapabilityShowcase';

const PARTNER_SPOKES = [
  {
    id: 'resellers',
    label: 'Resellers & VARs',
    icon: Building2,
    motion: 'Territory & vertical co-selling with automated deal registration',
    routingRule: 'Routes regional mid-market leads to certified partners with SLA tracking.'
  },
  {
    id: 'integrators',
    label: 'Systems Integrators',
    icon: Handshake,
    motion: 'Enterprise implementation & transformation co-delivery',
    routingRule: 'Shares buying committee & architecture readiness briefs with SI leads.'
  },
  {
    id: 'marketplaces',
    label: 'Cloud Marketplaces',
    icon: Cloud,
    motion: 'Committed cloud spend drawdown & private offer orchestration',
    routingRule: 'Flags accounts with active cloud commitments to accelerate procurement.'
  },
  {
    id: 'alliances',
    label: 'Strategic Tech Alliances',
    icon: Network,
    motion: 'Joint solution plays & shared customer expansion signals',
    routingRule: 'Matches overlapping customer footprints without exposing raw PII.'
  }
];

export default function EcosystemRevenueGrowthPage() {
  const data = page07EcosystemRevenueGrowth;
  const { activeCapId, setActiveCapId } = useAiSalesHashNavigation(data);
  const selected = data.subSubmenus.find((s) => s.id === activeCapId) || data.subSubmenus[0];
  const [spokeId, setSpokeId] = useState<string>(PARTNER_SPOKES[0].id);
  const activeSpoke = PARTNER_SPOKES.find((s) => s.id === spokeId) || PARTNER_SPOKES[0];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. HERO: Centered Hub-and-Spoke Commercial Ecosystem Atlas */}
      <section className="bg-slate-50 border-b border-[#E2E8F0] pt-20 pb-10 sm:pt-24 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center gap-2 text-xs text-slate-500 mb-5">
            <Link to="/ai-native-sales" className="hover:text-[#020617]">
              AI-Native Sales
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#2563EB] font-semibold">{data.title}</span>
          </div>

          <div className="max-w-4xl mx-auto text-center mb-8">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] font-mono text-xs font-bold uppercase tracking-widest mb-4">
              <Network className="w-3.5 h-3.5" />
              <span>Commercial Ecosystem Atlas</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#020617] tracking-tight font-heading mb-4 leading-[1.1]">
              {data.heroHeadline}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-3xl mx-auto mb-6">
              {data.heroSupporting}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <a
                href="#ecosystem-network"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold"
              >
                <span>Open Partner Atlas Navigator</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <Link
                to="/book-consultation"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-100 text-[#020617] border border-[#E2E8F0] text-sm font-bold"
              >
                <span>Book Consultation</span>
              </Link>
            </div>
          </div>

          {/* Hub-and-Spoke Atlas Interactive Panel */}
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-5 shadow-lg">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              {/* Left 4 Partner Spokes */}
              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                {PARTNER_SPOKES.map((spoke) => {
                  const Icon = spoke.icon;
                  const isSelected = spoke.id === activeSpoke.id;
                  return (
                    <button
                      key={spoke.id}
                      type="button"
                      onClick={() => setSpokeId(spoke.id)}
                      className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                        isSelected
                          ? 'bg-[#020617] text-white border-[#020617] shadow-sm'
                          : 'bg-slate-50 text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          isSelected ? 'text-[#10B981]' : 'text-[#2563EB]'
                        }`}
                      />
                      <div>
                        <div className="text-xs font-bold">{spoke.label}</div>
                        <div
                          className={`text-[11px] mt-0.5 ${
                            isSelected ? 'text-slate-300' : 'text-slate-600'
                          }`}
                        >
                          {spoke.motion}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Center-Right Hub Visual + Active Spoke Telemetry */}
              <div className="lg:col-span-7 rounded-2xl bg-[#020617] text-white p-4 border border-slate-800 space-y-4">
                <div className="rounded-xl overflow-hidden border border-slate-800">
                  <img
                    src="/images/offerings/gtm-transformation.jpg"
                    alt="Connected partner and co-selling ecosystem network"
                    className="w-full h-56 object-cover"
                  />
                </div>
                <div className="p-3.5 rounded-xl bg-[#0F172A] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-mono font-bold uppercase text-[#10B981]">
                      Active Hub-to-Spoke Rule · {activeSpoke.label}
                    </div>
                    <p className="text-xs text-slate-200 mt-1">{activeSpoke.routingRule}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. DEAL REGISTRATION & ATTRIBUTION FLOW */}
      <section className="py-8 bg-[#020617] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { step: '01 · Account Overlap Match', desc: 'Identify shared target accounts across direct and partner rosters.' },
              { step: '02 · Conflict-Free Registration', desc: 'Automate partner deal registration with clear channel protection rules.' },
              { step: '03 · Joint Co-Sell Brief', desc: 'Share curated account context and technical milestones with partners.' },
              { step: '04 · Transparent Attribution', desc: 'Track partner-sourced and partner-influenced revenue cleanly.' }
            ].map((item) => (
              <div key={item.step} className="p-4 rounded-xl bg-[#0F172A] border border-slate-800">
                <div className="text-xs font-mono font-bold text-[#10B981] mb-1">{item.step}</div>
                <p className="text-xs text-slate-300 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. PARTNER ATLAS NAVIGATOR + 8 ECOSYSTEM CAPABILITIES */}
      <section id="ecosystem-network" className="py-10 sm:py-12 bg-white scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" />
              <span>Partner Atlas Navigator · 8 Ecosystem Capabilities</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Scale Channel, Alliance &amp; Marketplace Revenue Systematically
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-6">
            {data.subSubmenus.map((cap, idx) => {
              const isSelected = cap.id === selected.id;
              return (
                <button
                  key={cap.id}
                  type="button"
                  onClick={() => setActiveCapId(cap.id)}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-md'
                      : 'bg-slate-50 text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  <div
                    className={`text-[10px] font-mono font-bold uppercase ${
                      isSelected ? 'text-blue-100' : 'text-[#2563EB]'
                    }`}
                  >
                    Spoke 0{idx + 1} · {cap.badge}
                  </div>
                  <div className="text-xs font-bold mt-1">{cap.title}</div>
                </button>
              );
            })}
          </div>

          {data.subSubmenus.map((cap) => (
            <div key={cap.id} id={cap.id} className="scroll-mt-28" />
          ))}

          <AiSalesCapabilityShowcase
            cap={selected}
            pattern="signal-observatory"
            allCaps={data.subSubmenus}
          />
        </div>
      </section>

      {/* 4. CONSULTATION CTA */}
      <section className="py-10 bg-slate-50 border-t border-[#E2E8F0]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-extrabold text-[#020617] font-heading">
              Turn partner ecosystems into a repeatable revenue engine.
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Design co-selling workflows, marketplace plays, and channel attribution governance.
            </p>
          </div>
          <Link
            to="/book-consultation"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold shrink-0"
          >
            <span>Book Partner Ecosystem Review</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

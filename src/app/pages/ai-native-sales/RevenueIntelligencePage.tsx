import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  Radar,
  Users,
  Eye,
  Activity,
  Compass,
  Layers
} from 'lucide-react';
import { page01RevenueIntelligence } from './data/page01RevenueIntelligence';
import {
  AiSalesCapabilityShowcase,
  useAiSalesHashNavigation
} from './AiSalesCapabilityShowcase';

export default function RevenueIntelligencePage() {
  const data = page01RevenueIntelligence;
  const { activeCapId, setActiveCapId } = useAiSalesHashNavigation(data);
  const selected = data.subSubmenus.find((s) => s.id === activeCapId) || data.subSubmenus[0];

  const signalStreams = [
    { label: 'Dark-Funnel Intent', detail: 'Off-site research & comparison clusters', tone: 'text-blue-400' },
    { label: 'Committee Mapping', detail: 'Economic buyer, champion & blocker graph', tone: 'text-emerald-400' },
    { label: 'Trigger Velocity', detail: 'Hiring spikes, tech installs & leadership shifts', tone: 'text-cyan-400' },
    { label: 'Account Whitespace', detail: 'Unpenetrated subsidiaries & product gaps', tone: 'text-indigo-300' }
  ];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. HERO: Centered Editorial Observatory + Panoramic Signal Frame */}
      <section className="relative bg-[#020617] text-white pt-20 pb-10 sm:pt-24 sm:pb-12 overflow-hidden border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center gap-2 text-xs text-slate-400 mb-5">
            <Link to="/ai-native-sales" className="hover:text-white transition-colors">
              AI-Native Sales
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-blue-400 font-semibold">{data.title}</span>
          </div>

          {/* Centered Editorial Stack */}
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 font-mono text-xs font-bold uppercase tracking-widest mb-4">
              <Radar className="w-3.5 h-3.5" />
              <span>Buyer Intelligence &amp; Market Signal Observatory</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight font-heading mb-4 leading-[1.1]">
              {data.heroHeadline}
            </h1>
            <p className="text-base sm:text-lg text-slate-300 mb-6 leading-relaxed max-w-3xl mx-auto">
              {data.heroSupporting}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 mb-8">
              <a
                href="#ri-observatory"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold transition-colors"
              >
                <span>Open Signal Navigator</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <Link
                to="/book-consultation"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white border border-slate-700 text-sm font-bold transition-colors"
              >
                <span>Book Consultation</span>
              </Link>
            </div>
          </div>

          {/* Panoramic Observatory Frame */}
          <div className="rounded-2xl border border-slate-800 bg-[#0F172A]/90 p-3 sm:p-4 shadow-2xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-8 rounded-xl overflow-hidden border border-slate-800 bg-[#020617]">
                <img
                  src="/images/hero-profit-pool.png"
                  alt="Enterprise account intelligence and market signal observatory"
                  className="w-full h-full max-h-[340px] object-cover"
                />
              </div>
              <div className="lg:col-span-4 flex flex-col justify-between gap-2.5 bg-[#020617] rounded-xl border border-slate-800 p-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5" />
                    Active Signal Feeds
                  </span>
                  <span className="text-[10px] font-mono text-[#10B981]">4 Telemetry Layers</span>
                </div>
                <div className="space-y-2.5">
                  {signalStreams.map((stream) => (
                    <div
                      key={stream.label}
                      className="p-2.5 rounded-lg bg-[#0F172A] border border-slate-800/80"
                    >
                      <div className={`text-xs font-bold ${stream.tone}`}>{stream.label}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{stream.detail}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ACCOUNT SIGNAL & BUYING COMMITTEE OBSERVATORY */}
      <section className="py-8 sm:py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 p-6 rounded-2xl bg-white border border-[#E2E8F0] space-y-4">
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#2563EB] flex items-center gap-1.5">
              <Eye className="w-4 h-4" />
              <span>From Market Signals to Commercial Decisions</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">
              {data.businessProblemTitle}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {data.businessProblems.map((bp) => (
                <div key={bp.id} className="p-3.5 rounded-xl bg-slate-50 border border-[#E2E8F0]">
                  <div className="text-xs font-bold text-[#020617] mb-1">{bp.title}</div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{bp.symptom}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 p-6 rounded-2xl bg-[#020617] text-white border border-slate-800 space-y-4">
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#10B981] flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              <span>Buying Committee &amp; Dark-Funnel Signals</span>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-[#0F172A] border border-slate-800">
                <div className="font-bold text-white">Economic Buyer &amp; Champion</div>
                <p className="text-slate-400 mt-0.5">
                  Tracks executive priorities, tenure changes, and internal sponsor movement.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#0F172A] border border-slate-800">
                <div className="font-bold text-white">Technical &amp; Procurement Evaluators</div>
                <p className="text-slate-400 mt-0.5">
                  Captures integration research, security review activity, and vendor comparisons.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#0F172A] border border-slate-800">
                <div className="font-bold text-[#10B981]">Prioritized Timing Window</div>
                <p className="text-slate-400 mt-0.5">
                  Routes accounts only when multi-stakeholder intent crosses commercial readiness.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SIGNAL NAVIGATOR + 8 CAPABILITY OBSERVATORY */}
      <section id="ri-observatory" className="py-10 sm:py-12 bg-white scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                <span>Signal Navigator · 8 Intelligence Modules</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
                Inspect Every Buyer Signal &amp; Account Intelligence Layer
              </h2>
            </div>
            <div className="text-xs font-mono text-slate-500 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>Active: {selected.title}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Vertical Dark Signal Navigator */}
            <aside className="lg:col-span-4 rounded-2xl bg-[#020617] text-white p-3.5 border border-slate-800 space-y-2 lg:sticky lg:top-24">
              <div className="px-2 py-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                Select Intelligence Stream
              </div>
              {data.subSubmenus.map((cap, idx) => {
                const isActive = cap.id === selected.id;
                return (
                  <button
                    key={cap.id}
                    type="button"
                    onClick={() => setActiveCapId(cap.id)}
                    className={`w-full text-left px-3.5 py-3 rounded-xl transition-all cursor-pointer border ${
                      isActive
                        ? 'bg-[#2563EB] border-blue-400 text-white shadow-md'
                        : 'bg-[#0F172A] border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-mono font-bold uppercase ${
                          isActive ? 'text-blue-100' : 'text-[#10B981]'
                        }`}
                      >
                        0{idx + 1} · {cap.badge}
                      </span>
                      <span className="text-[10px] font-mono opacity-75">Signal</span>
                    </div>
                    <div className="text-xs font-bold mt-1 leading-snug">{cap.title}</div>
                  </button>
                );
              })}
            </aside>

            {/* Right Observatory Canvas with all 8 anchor IDs preserved */}
            <div className="lg:col-span-8 space-y-2">
              {data.subSubmenus.map((cap) => (
                <div key={cap.id} id={cap.id} className="scroll-mt-28" />
              ))}
              <AiSalesCapabilityShowcase
                cap={selected}
                pattern="signal-observatory"
                allCaps={data.subSubmenus}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4. CONSULTATION CTA */}
      <section className="py-10 bg-[#020617] text-white border-t border-slate-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-extrabold font-heading text-white">
              Turn fragmented buyer signals into prioritized revenue decisions.
            </h3>
            <p className="text-sm text-slate-400 mt-1">
              Review your target account landscape and dark-funnel visibility with our commercial architects.
            </p>
          </div>
          <Link
            to="/book-consultation"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold shrink-0"
          >
            <span>Book Revenue Intelligence Review</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

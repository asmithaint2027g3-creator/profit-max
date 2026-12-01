import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, HeartPulse, CheckCircle2, ChevronRight, Users, TrendingUp, RefreshCw
} from 'lucide-react';
import { customerSuccessData } from '../../../data/offerings/customerSuccessData';
import { CustomerSuccessVisual } from '../../components/offerings/visuals/OfferingVisuals';
import OfferingsIntakeForm from '../../components/forms/OfferingsIntakeForm';
import {
  useCapabilityHashNavigation,
  CapabilityBusinessDetail,
  CategoryUsersAndKpis
} from '../../components/offerings/CapabilityExplorerUtils';

export default function CustomerSuccess() {
  const data = customerSuccessData;
  const { expandedCapId, setExpandedCapId, scrollToSection } = useCapabilityHashNavigation(data);
  const [lifecycleStage, setLifecycleStage] = useState<'onboarding' | 'health' | 'renewal' | 'expansion'>('onboarding');

  const selectedCap = data.capabilities.find((c) => c.id === expandedCapId) || data.capabilities[0];

  const navItems = [
    { id: 'customer-journey', label: 'Customer Journey' },
    { id: 'health', label: 'Health' },
    { id: 'retention', label: 'Retention' },
    { id: 'renewals', label: 'Renewals' },
    { id: 'capabilities', label: 'Expansion' },
    { id: 'customer-value', label: 'Customer Value' }
  ];

  const lifecycleMap = {
    onboarding: {
      title: 'Structured Onboarding & Time-to-Value',
      summary: 'Guide new customers from contract signature to first measurable business outcome without implementation stall.',
      milestones: ['Clear 30-60-90 day activation milestones', 'Clean sales-to-customer-success handoff context', 'Early tracking of feature adoption depth']
    },
    health: {
      title: 'Proactive Customer Health & Risk Detection',
      summary: 'Combine product usage trends, stakeholder engagement, and support signals to spot churn risk months before renewal.',
      milestones: ['Unified account health indicators', 'Early warning on sponsor departures or usage drops', 'Guided intervention playbooks for at-risk accounts']
    },
    renewal: {
      title: 'Disciplined Renewal Management',
      summary: 'Turn renewals into a predictable operating cadence anchored in documented customer value realization.',
      milestones: ['90-day pre-renewal executive business reviews', 'Quantified value-delivered summaries for buyers', 'Zero surprise last-minute renewal negotiations']
    },
    expansion: {
      title: 'Systematic Cross-Sell & Upsell Growth',
      summary: 'Identify usage thresholds and adjacent team needs to expand recurring revenue across existing accounts.',
      milestones: ['Usage-triggered expansion readiness alerts', 'Structured cross-sell playbooks by customer tier', 'Aligned account management & CS incentives']
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans">
      {/* ── CUSTOMER JOURNEY-LED HERO ── */}
      <section id="customer-journey" className="bg-gradient-to-b from-slate-50 to-white pt-20 pb-8 sm:pt-24 sm:pb-10 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center gap-2 text-xs font-mono text-slate-500 mb-5">
            <Link to="/offerings" className="hover:text-[#2563EB] transition-colors">Offerings</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[#2563EB] font-bold">{data.title}</span>
          </div>

          <div className="max-w-3xl mx-auto text-center mb-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-mono font-bold uppercase tracking-wider mb-4">
              <HeartPulse className="w-3.5 h-3.5" />
              <span>Customer Lifecycle & Expansion</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight font-heading leading-[1.12] mb-4">
              Retain Customers, Improve Account Value and Grow Expansion Revenue.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-7">
              Connect onboarding velocity, customer health monitoring, proactive churn prevention, and structured expansion into one repeatable customer growth engine.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                to="/book-consultation"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold transition-all shadow-md"
              >
                <span>Book Consultation</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#health"
                onClick={(e) => scrollToSection(e, 'health')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-sm font-bold transition-all"
              >
                <span>Explore Customer Lifecycle</span>
              </a>
            </div>
          </div>

          <div className="max-w-5xl mx-auto rounded-2xl overflow-hidden border border-slate-200 shadow-2xl bg-white aspect-[16/9]">
            <img
              src="/images/offerings/customer-growth.jpg"
              alt="Customer lifecycle, health monitoring, retention and expansion trajectory"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* ── INTERACTIVE CUSTOMER LIFECYCLE & HEALTH SECTION ── */}
      <section id="health" className="py-8 sm:py-10 bg-white border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-5">
              <span className="text-xs font-mono font-bold text-emerald-700 uppercase tracking-widest block">
                Lifecycle Intelligence
              </span>
              <h2 className="text-3xl font-extrabold text-slate-900 font-heading">
                Manage Every Stage of the Post-Sale Journey
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {([
                  { key: 'onboarding', label: '01. Onboarding' },
                  { key: 'health', label: '02. Health' },
                  { key: 'renewal', label: '03. Renewal' },
                  { key: 'expansion', label: '04. Expansion' }
                ] as const).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setLifecycleStage(tab.key)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      lifecycleStage === tab.key
                        ? 'bg-[#0F172A] border-[#0F172A] text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-blue-400'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h3 className="text-xl font-bold text-slate-900 font-heading">
                  {lifecycleMap[lifecycleStage].title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {lifecycleMap[lifecycleStage].summary}
                </p>
                <div className="space-y-2 pt-2">
                  {lifecycleMap[lifecycleStage].milestones.map((m) => (
                    <div key={m} className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                      <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                      <span>{m}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div id="retention" className="lg:col-span-6 scroll-mt-28">
              <CustomerSuccessVisual />
            </div>
          </div>
        </div>
      </section>

      {/* ── RETENTION & RENEWAL TIMELINE ── */}
      <section id="renewals" className="py-8 sm:py-10 bg-slate-50 border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-8">
            <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block mb-2">
              Retention & Renewal Cadence
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-heading">
              Prevent Silent Churn Before the Renewal Window
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            {data.workflow.map((step) => (
              <div key={step.stepNumber} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <span className="inline-block text-[11px] font-mono font-bold px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 mb-3">
                  Stage {step.stepNumber}
                </span>
                <h3 className="text-base font-bold text-slate-900 mb-2">{step.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{step.objective}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── EXPANSION & LIFECYCLE CAPABILITIES (ALL 10 ANCHORS) ── */}
      <section id="capabilities" className="py-8 sm:py-10 bg-white border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block mb-2">
              Customer Growth Capabilities
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-heading">
              Ten Customer Growth Capabilities
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-2">
              {data.capabilities.map((cap, idx) => {
                const isSelected = selectedCap.id === cap.id;
                return (
                  <button
                    key={cap.id}
                    id={cap.id}
                    type="button"
                    onClick={() => setExpandedCapId(cap.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-2 scroll-mt-32 cursor-pointer ${
                      isSelected
                        ? 'bg-[#0F172A] border-[#0F172A] text-white shadow-md'
                        : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-blue-400 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`text-xs font-mono font-bold shrink-0 ${isSelected ? 'text-emerald-400' : 'text-slate-400'}`}>
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-sm font-bold truncate">{cap.title}</span>
                    </div>
                    <ChevronRight className={`w-4 h-4 shrink-0 ${isSelected ? 'text-emerald-400' : 'text-slate-400'}`} />
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-700 block mb-1">
                {selectedCap.groupName}
              </span>
              <h3 className="text-2xl font-extrabold text-slate-900 font-heading mb-5">
                {selectedCap.title}
              </h3>
              <CapabilityBusinessDetail cap={selectedCap} />
            </div>
          </div>
        </div>
      </section>

      {/* ── TARGET USERS & KPI MEASUREMENT FRAMEWORK ── */}
      <section className="py-8 sm:py-10 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <CategoryUsersAndKpis data={data} theme="light" layoutStyle="formula-panels" />
        </div>
      </section>

      {/* ── CUSTOMER VALUE CONVERSION ── */}
      <section id="customer-value" className="py-8 sm:py-10 bg-[#020617] text-white scroll-mt-28">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-6">
          <h2 className="text-3xl font-extrabold text-white font-heading mb-3">
            Build Predictable Retention & Account Expansion
          </h2>
          <p className="text-base text-slate-300">
            Schedule a conversation to review your onboarding velocity, customer health telemetry, and expansion playbooks.
          </p>
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <OfferingsIntakeForm pageContext={data.title} defaultObjective={data.title} />
        </div>
      </section>
    </div>
  );
}

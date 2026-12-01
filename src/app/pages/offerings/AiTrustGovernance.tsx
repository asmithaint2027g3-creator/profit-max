import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ShieldCheck, Lock, Eye, CheckCircle2, ChevronRight, AlertTriangle
} from 'lucide-react';
import { aiTrustGovernanceData } from '../../../data/offerings/aiTrustGovernanceData';
import { AiTrustGovernanceVisual } from '../../components/offerings/visuals/OfferingVisuals';
import OfferingsIntakeForm from '../../components/forms/OfferingsIntakeForm';
import {
  useCapabilityHashNavigation,
  CapabilityBusinessDetail,
  CategoryUsersAndKpis
} from '../../components/offerings/CapabilityExplorerUtils';

export default function AiTrustGovernance() {
  const data = aiTrustGovernanceData;
  const { expandedCapId, setExpandedCapId, scrollToSection } = useCapabilityHashNavigation(data);
  const [riskTier, setRiskTier] = useState<'low' | 'medium' | 'high'>('high');

  const selectedCap = data.capabilities.find((c) => c.id === expandedCapId) || data.capabilities[0];

  const navItems = [
    { id: 'governance-architecture', label: 'Governance Architecture' },
    { id: 'risk-matrix', label: 'Risk' },
    { id: 'security', label: 'Security' },
    { id: 'oversight', label: 'Human Oversight' },
    { id: 'capabilities', label: 'Explainability' },
    { id: 'monitoring', label: 'Monitoring' }
  ];

  const riskControls = {
    low: {
      tier: 'Standard / Low-Risk Workflows',
      examples: 'Internal research summaries, meeting notes, and draft content preparation.',
      controls: ['Role-based access permissions', 'Zero-data-retention API boundaries', 'Automated output logging']
    },
    medium: {
      tier: 'Customer-Facing / Operational Workflows',
      examples: 'Lead scoring, account prioritization, and CRM record updates.',
      controls: ['Deterministic validation rules', 'Periodic bias and drift monitoring', 'Configurable confidence thresholds']
    },
    high: {
      tier: 'Commercial & Regulated Workflows',
      examples: 'Contract pricing guidance, compliance checks, and regulated data handling.',
      controls: ['Mandatory human-in-the-loop approval', 'Immutable audit trail per decision', 'Strict policy and privacy enforcement']
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans">
      {/* ── ARCHITECTURE-FOCUSED GOVERNANCE HERO ── */}
      <section id="governance-architecture" className="bg-[#020617] text-white pt-20 pb-8 sm:pt-24 sm:pb-10 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400 mb-5">
            <Link to="/offerings" className="hover:text-blue-400 transition-colors">Offerings</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            <span className="text-emerald-400 font-bold">{data.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-mono font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Enterprise AI Governance & Trust</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight font-heading leading-[1.12]">
                Support Secure, Accountable and Governed Enterprise AI Adoption.
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
                Establish clear AI risk classification, data privacy controls, human oversight checkpoints, and auditable workflow governance across revenue operations.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#2563EB] hover:bg-blue-500 text-white text-sm font-bold transition-all"
                >
                  <span>Book Governance Review</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#risk-matrix"
                  onClick={(e) => scrollToSection(e, 'risk-matrix')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-sm font-bold transition-all"
                >
                  <span>Inspect Risk Matrix</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-slate-700 shadow-2xl bg-slate-900 aspect-[16/10]">
                <img
                  src="/images/offerings/ai-trust-governance.jpg"
                  alt="Enterprise AI governance architecture, policy guardrails, and human oversight layers"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── RISK CLASSIFICATION MATRIX & ARCHITECTURE DIAGRAM ── */}
      <section id="risk-matrix" className="py-8 sm:py-10 bg-slate-50 border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6">
              <AiTrustGovernanceVisual />
            </div>

            <div id="security" className="lg:col-span-6 space-y-5 scroll-mt-28">
              <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block">
                Risk Classification Matrix
              </span>
              <h2 className="text-3xl font-extrabold text-slate-900 font-heading">
                Match Control Rigor to Workflow Risk
              </h2>

              <div className="grid grid-cols-3 gap-2">
                {([
                  { key: 'low', label: 'Low Risk' },
                  { key: 'medium', label: 'Operational' },
                  { key: 'high', label: 'High / Regulated' }
                ] as const).map((tier) => (
                  <button
                    key={tier.key}
                    type="button"
                    onClick={() => setRiskTier(tier.key)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      riskTier === tier.key
                        ? 'bg-[#0F172A] border-[#0F172A] text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-blue-400'
                    }`}
                  >
                    {tier.label}
                  </button>
                ))}
              </div>

              <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
                <h3 className="text-lg font-bold text-slate-900 font-heading">{riskControls[riskTier].tier}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong className="text-slate-800">Typical Scope:</strong> {riskControls[riskTier].examples}
                </p>
                <div className="space-y-2 pt-2">
                  {riskControls[riskTier].controls.map((ctrl) => (
                    <div key={ctrl} className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                      <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                      <span>{ctrl}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── HUMAN OVERSIGHT & LIFECYCLE WORKFLOW ── */}
      <section id="oversight" className="py-8 sm:py-10 bg-white border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-8">
            <span className="text-xs font-mono font-bold text-emerald-700 uppercase tracking-widest block mb-2">
              AI Lifecycle & Human Oversight
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-heading">
              Accountable Oversight From Design to Production Monitoring
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            {data.workflow.map((step) => (
              <div key={step.stepNumber} className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-mono font-bold text-emerald-700 mb-2">CHECKPOINT {step.stepNumber}</div>
                <h3 className="text-base font-bold text-slate-900 mb-2">{step.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{step.objective}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── GOVERNANCE CAPABILITIES EXPLORER (ALL 10 ANCHORS) ── */}
      <section id="capabilities" className="py-8 sm:py-10 bg-slate-50 border-b border-slate-200 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-8">
            <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest block mb-2">
              Governance & Explainability Capabilities
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-heading">
              Ten AI Trust & Governance Capabilities
            </h2>
          </div>

          <div className="flex flex-wrap gap-2 mb-6">
            {data.capabilities.map((cap, idx) => {
              const isSelected = selectedCap.id === cap.id;
              return (
                <button
                  key={cap.id}
                  id={cap.id}
                  type="button"
                  onClick={() => setExpandedCapId(cap.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all scroll-mt-32 cursor-pointer ${
                    isSelected
                      ? 'bg-[#0F172A] border-[#0F172A] text-white shadow-sm'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-blue-400'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}. {cap.title}
                </button>
              );
            })}
          </div>

          <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-700 block mb-1">
              {selectedCap.groupName}
            </span>
            <h3 className="text-2xl font-extrabold text-slate-900 font-heading mb-5">
              {selectedCap.title}
            </h3>
            <CapabilityBusinessDetail cap={selectedCap} />
          </div>
        </div>
      </section>

      {/* ── TARGET USERS & KPI MEASUREMENT FRAMEWORK ── */}
      <section className="py-8 sm:py-10 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <CategoryUsersAndKpis data={data} theme="light" layoutStyle="grouped-cards" />
        </div>
      </section>

      {/* ── MONITORING & GOVERNANCE INTAKE ── */}
      <section id="monitoring" className="py-8 sm:py-10 bg-[#020617] text-white scroll-mt-28">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-6">
          <h2 className="text-3xl font-extrabold text-white font-heading mb-3">
            Establish Enterprise AI Governance Controls
          </h2>
          <p className="text-base text-slate-300">
            Schedule a confidential review to evaluate AI risk controls, data privacy safeguards, and audit readiness.
          </p>
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <OfferingsIntakeForm pageContext={data.title} defaultObjective={data.title} />
        </div>
      </section>
    </div>
  );
}

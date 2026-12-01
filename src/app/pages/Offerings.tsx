import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Compass, ArrowRight, ShieldCheck, CheckCircle2, TrendingUp, Target,
  Layers, Search, Lock, ChevronRight, Zap, Sliders, Workflow,
  HeartPulse, Eye, HelpCircle, Gauge, AlertTriangle, ChevronDown
} from 'lucide-react';
import OfferingsIntakeForm from '../components/forms/OfferingsIntakeForm';

interface OfferingSummary {
  number: string;
  id: string;
  title: string;
  path: string;
  icon: any;
  commercialPurpose: string;
  businessChallenge: string;
  whatWeDo: string;
  imageSrc: string;
  imageAlt: string;
  keyCapabilities: { label: string; path: string }[];
}

export default function Offerings() {
  const location = useLocation();

  useEffect(() => {
    document.title = 'Offerings | ProfitMachines Revenue Transformation Platform';
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const el = document.getElementById(id);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 150);
      }
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.hash, location.pathname]);

  // 8 Core Offerings in Approved Level 2 Order
  const offerings: OfferingSummary[] = [
    {
      number: '01',
      id: 'profit-pool-discovery',
      title: 'Profit Pool Discovery',
      path: '/offerings/profit-pool-discovery',
      icon: Search,
      commercialPurpose: 'Discover profitable markets, customer segments and overlooked revenue opportunities.',
      businessChallenge: 'Leadership teams often chase top-line volume in low-margin or saturated segments while overlooking higher-yield customer cohorts and pricing leakage.',
      whatWeDo: 'We map addressable profit pools, isolate market whitespace, segment buyers by economic fit, and identify where margin and revenue leak across your commercial footprint.',
      imageSrc: '/images/offerings/profit-pool-discovery.jpg',
      imageAlt: 'Strategic market landscape and profit pool mapping visualization',
      keyCapabilities: [
        { label: 'Market Opportunity Mapping', path: '/offerings/profit-pool-discovery#market-opportunity-mapping' },
        { label: 'Profit Pool Analysis', path: '/offerings/profit-pool-discovery#profit-pool-mapping' },
        { label: 'Market Whitespace Identification', path: '/offerings/profit-pool-discovery#market-whitespace' }
      ]
    },
    {
      number: '02',
      id: 'demand-engineering',
      title: 'Demand Engineering',
      path: '/offerings/demand-engineering',
      icon: Zap,
      commercialPurpose: 'Identify potential buyers, create demand and generate qualified sales pipeline.',
      businessChallenge: 'Unfocused outbound activity and broad top-of-funnel campaigns generate low-intent inquiries that drain sales capacity without creating qualified pipeline.',
      whatWeDo: 'We structure ideal customer profiles, align account-based campaigns to active buyer intent signals, and build disciplined qualification and routing workflows.',
      imageSrc: '/images/offerings/demand-engineering.jpg',
      imageAlt: 'Demand generation and multi-channel pipeline orchestration workflow',
      keyCapabilities: [
        { label: 'Target Account Identification', path: '/offerings/demand-engineering#icp-target-account-engineering' },
        { label: 'Account-Based Demand Generation', path: '/offerings/demand-engineering#account-based-marketing' },
        { label: 'Buyer Intent & Lead Scoring', path: '/offerings/demand-engineering#buyer-intent-lead-scoring' }
      ]
    },
    {
      number: '03',
      id: 'sales-acceleration',
      title: 'Sales Acceleration',
      path: '/offerings/sales-acceleration',
      icon: TrendingUp,
      commercialPurpose: 'Improve sales execution, opportunity conversion and deal progression.',
      businessChallenge: 'Complex deals stall in multi-stakeholder buying committees when reps lack clear stakeholder visibility, competitive positioning, and structured deal execution.',
      whatWeDo: 'We equip sales teams with structured playbooks, buying committee mapping, competitive deal strategy, and automated workflow support to advance opportunities cleanly.',
      imageSrc: '/images/offerings/sales-acceleration.jpg',
      imageAlt: 'Enterprise sales pipeline progression and buying committee alignment illustration',
      keyCapabilities: [
        { label: 'Opportunity & Deal Progression', path: '/offerings/sales-acceleration#opportunity-deal-intelligence' },
        { label: 'Buying Committee Mapping', path: '/offerings/sales-acceleration#buying-committee-stakeholder-mapping' },
        { label: 'Win-Loss & Conversion Analysis', path: '/offerings/sales-acceleration#win-rate-deal-velocity-analytics' }
      ]
    },
    {
      number: '04',
      id: 'revenue-operations',
      title: 'Revenue Operations',
      path: '/offerings/revenue-operations',
      icon: Gauge,
      commercialPurpose: 'Connect teams, processes, systems and revenue information.',
      businessChallenge: 'Disconnected CRM tools, inconsistent handoffs between marketing and sales, and fragmented reporting make forecasting unreliable and slow down execution.',
      whatWeDo: 'We unify revenue process architecture, clean CRM data models, automate cross-system workflows, and establish clear territory, capacity, and forecast visibility.',
      imageSrc: '/images/offerings/revenue-operations.jpg',
      imageAlt: 'Connected enterprise revenue operations architecture diagram',
      keyCapabilities: [
        { label: 'Revenue Process Architecture', path: '/offerings/revenue-operations#revenue-architecture-operating-model' },
        { label: 'CRM Optimization & Data Quality', path: '/offerings/revenue-operations#crm-optimization-data-quality' },
        { label: 'Pipeline & Forecast Management', path: '/offerings/revenue-operations#pipeline-forecast-management' }
      ]
    },
    {
      number: '05',
      id: 'customer-success',
      title: 'Customer Growth',
      path: '/offerings/customer-success',
      icon: HeartPulse,
      commercialPurpose: 'Retain customers, improve account value and increase expansion revenue.',
      businessChallenge: 'Slow onboarding, reactive customer health tracking, and missed expansion timing cap net retention and allow preventable churn before renewals.',
      whatWeDo: 'We design structured onboarding and time-to-value milestones, monitor customer health signals, prevent churn early, and systematize cross-sell and upsell motion.',
      imageSrc: '/images/offerings/customer-growth.jpg',
      imageAlt: 'Customer lifecycle, retention, and multi-tier expansion visual',
      keyCapabilities: [
        { label: 'Customer Onboarding & Adoption', path: '/offerings/customer-success#customer-onboarding-activation' },
        { label: 'Churn Risk Identification & Prevention', path: '/offerings/customer-success#churn-risk-detection' },
        { label: 'Expansion Revenue Strategy', path: '/offerings/customer-success#expansion-opportunity-intelligence' }
      ]
    },
    {
      number: '06',
      id: 'gtm-transformation',
      title: 'GTM Transformation',
      path: '/offerings/gtm-transformation',
      icon: Workflow,
      commercialPurpose: 'Improve go-to-market strategy, team alignment and execution.',
      businessChallenge: 'Misaligned value propositions, fragmented product launches, and disconnected channel motions create friction when scaling into new markets or segments.',
      whatWeDo: 'We align ICP positioning, commercial packaging, partner strategy, and cross-functional operating models into a coordinated go-to-market execution roadmap.',
      imageSrc: '/images/offerings/gtm-transformation.jpg',
      imageAlt: 'Executive go-to-market strategy and transformation roadmap diagram',
      keyCapabilities: [
        { label: 'Go-to-Market Strategy & Market Entry', path: '/offerings/gtm-transformation#gtm-strategy-market-entry' },
        { label: 'Value Proposition & Positioning', path: '/offerings/gtm-transformation#positioning-value-proposition' },
        { label: 'GTM Operating Model Design', path: '/offerings/gtm-transformation#gtm-workflow-orchestration' }
      ]
    },
    {
      number: '07',
      id: 'growth-intelligence',
      title: 'Growth Intelligence',
      path: '/offerings/growth-intelligence',
      icon: Eye,
      commercialPurpose: 'Help leadership understand revenue performance and make better growth decisions.',
      businessChallenge: 'Executives often rely on backward-looking spreadsheets that obscure unit economics, customer profitability differences, and true return on growth investments.',
      whatWeDo: 'We connect revenue drivers, customer economics, pricing analysis, and scenario modeling so leadership can prioritize capital and focus on the highest-yield levers.',
      imageSrc: '/images/offerings/growth-intelligence.jpg',
      imageAlt: 'Revenue driver analysis and customer economics decision matrix',
      keyCapabilities: [
        { label: 'Revenue Driver Analysis', path: '/offerings/growth-intelligence#business-growth-diagnostics' },
        { label: 'Customer Economics & Profitability', path: '/offerings/growth-intelligence#customer-profitability-analytics' },
        { label: 'Revenue Scenario Modeling', path: '/offerings/growth-intelligence#scenario-financial-modeling' }
      ]
    },
    {
      number: '08',
      id: 'ai-trust-governance',
      title: 'AI Trust & Governance',
      path: '/offerings/ai-trust-governance',
      icon: ShieldCheck,
      commercialPurpose: 'Support secure, accountable and governed enterprise AI adoption.',
      businessChallenge: 'Deploying AI across revenue workflows without clear access controls, privacy boundaries, or human oversight exposes the enterprise to compliance and operational risk.',
      whatWeDo: 'We establish enterprise AI governance frameworks, risk assessments, data privacy safeguards, human-in-the-loop checkpoints, and auditable workflow controls.',
      imageSrc: '/images/offerings/ai-trust-governance.jpg',
      imageAlt: 'Enterprise AI governance architecture and human oversight layers',
      keyCapabilities: [
        { label: 'AI Governance Framework', path: '/offerings/ai-trust-governance#ai-strategy-governance-framework' },
        { label: 'Human Oversight & Intervention', path: '/offerings/ai-trust-governance#responsible-ai-human-oversight' },
        { label: 'AI Compliance & Audit Management', path: '/offerings/ai-trust-governance#ai-risk-compliance-management' }
      ]
    }
  ];

  // Interactive Business Challenge Explorer State
  const businessChallenges = [
    {
      id: 'profit-opportunities',
      label: 'Unidentified profit opportunities',
      symptom: 'Revenue is concentrated in low-margin accounts while higher-value market segments and whitespace remain unexplored.',
      impact: 'Commercial teams invest sales capacity in accounts with weak unit economics and recurring discount pressure.',
      recommendedOffering: offerings[0]
    },
    {
      id: 'weak-demand',
      label: 'Weak demand generation',
      symptom: 'Top-of-funnel campaigns generate broad activity without reaching decision-makers in target enterprise accounts.',
      impact: 'Pipeline coverage stays unpredictable and customer acquisition costs climb quarter over quarter.',
      recommendedOffering: offerings[1]
    },
    {
      id: 'low-quality-pipeline',
      label: 'Low-quality sales pipeline',
      symptom: 'Leads enter the CRM without consistent qualification criteria, intent validation, or account readiness.',
      impact: 'Account executives spend selling hours disqualifying poor-fit prospects instead of closing real opportunities.',
      recommendedOffering: offerings[1]
    },
    {
      id: 'slow-deals',
      label: 'Slow deal progression',
      symptom: 'Qualified enterprise opportunities stall in late stages due to unmapped buying committees and unclear next steps.',
      impact: 'Sales cycles stretch across quarters and late-stage deal slippage disrupts revenue predictability.',
      recommendedOffering: offerings[2]
    },
    {
      id: 'revops-fragmentation',
      label: 'Revenue process fragmentation',
      symptom: 'Marketing, sales, and customer teams operate on disconnected workflows, inconsistent CRM fields, and manual handoffs.',
      impact: 'Leadership lacks a single reliable view of pipeline health, territory capacity, and forecast accuracy.',
      recommendedOffering: offerings[3]
    },
    {
      id: 'churn-expansion',
      label: 'Customer churn & missed expansion',
      symptom: 'Onboarding takes too long, early risk signals go unnoticed, and expansion conversations start too late.',
      impact: 'Net retention stagnates and recurring growth depends entirely on expensive net-new customer acquisition.',
      recommendedOffering: offerings[4]
    },
    {
      id: 'gtm-disconnect',
      label: 'Disconnected go-to-market execution',
      symptom: 'Positioning, pricing, channel strategy, and field enablement evolve separately across product lines or regions.',
      impact: 'New market entries and product launches lose momentum before gaining commercial traction.',
      recommendedOffering: offerings[5]
    },
    {
      id: 'poor-visibility',
      label: 'Poor growth visibility',
      symptom: 'Financial and commercial reporting shows what happened last quarter but cannot explain underlying unit economics.',
      impact: 'Capital allocation and headcount decisions rely on intuition instead of clear revenue driver evidence.',
      recommendedOffering: offerings[6]
    },
    {
      id: 'ai-risk',
      label: 'Uncontrolled AI adoption',
      symptom: 'Teams experiment with disconnected AI tools without data privacy controls, human approval gates, or audit logs.',
      impact: 'Security, legal, and compliance leaders block automation initiatives due to unacceptable enterprise risk.',
      recommendedOffering: offerings[7]
    }
  ];

  const [selectedChallengeId, setSelectedChallengeId] = useState<string>(businessChallenges[0].id);
  const activeChallenge = businessChallenges.find(c => c.id === selectedChallengeId) || businessChallenges[0];

  // Interactive Category Spotlight State (for Exploration)
  const [activeOfferingIdx, setActiveOfferingIdx] = useState<number>(0);

  // Executive FAQs
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const executiveFaqs = [
    {
      q: 'How does ProfitMachines integrate with our existing CRM and revenue systems?',
      a: 'ProfitMachines operates as a structured intelligence and workflow layer across your existing CRM, marketing automation, and billing systems. Rather than forcing a disruptive platform replacement, we connect your existing commercial data and workflows so teams work from one consistent operating view.'
    },
    {
      q: 'Which executive roles derive the most value from the platform?',
      a: 'CEOs, CROs, CFOs, CMOs, COOs, and VP Sales/RevOps leaders use ProfitMachines to align commercial strategy with daily execution—from identifying profitable market segments to governing pipeline quality, forecast reliability, and customer retention.'
    },
    {
      q: 'Do we need to adopt all eight offerings at once?',
      a: 'No. While the eight offerings form a connected revenue transformation system, organizations typically start with their highest-priority commercial bottleneck—such as Profit Pool Discovery, Demand Engineering, or Sales Acceleration—and expand sequentially across the lifecycle.'
    },
    {
      q: 'How do you govern AI usage and enterprise data privacy?',
      a: 'AI Trust & Governance is built into the foundation of the platform. Every automated workflow supports explicit access controls, data privacy boundaries, human-in-the-loop approval gates, and verifiable audit trails.'
    }
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-blue-600 selection:text-white">

      {/* ── A. EXECUTIVE HERO ── */}
      <section className="relative pt-20 pb-8 sm:pt-24 sm:pb-10 bg-[#020617] text-white overflow-hidden border-b border-slate-800">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-0 opacity-[0.14]" style={{ backgroundImage: 'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)', backgroundSize: '4rem 4rem' }} />
          <div className="absolute -top-40 right-1/4 w-[560px] h-[560px] bg-blue-600/15 rounded-full blur-[130px]" />
          <div className="absolute bottom-0 left-1/4 w-[460px] h-[460px] bg-emerald-500/10 rounded-full blur-[120px]" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-xs font-bold tracking-widest uppercase font-mono mb-6">
                <Layers className="w-3.5 h-3.5 text-blue-400" />
                <span>AI-Native Revenue Transformation Platform</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-white tracking-tight font-heading mb-6 leading-[1.1]">
                Turn Revenue Opportunities Into{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-sky-300 to-emerald-300">
                  Measurable Business Growth.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-2xl mb-8 leading-relaxed">
                ProfitMachines connects market discovery, demand generation, sales execution, revenue operations, and customer growth into one governed operating system—built for CEOs, CROs, CFOs, and commercial leaders.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl bg-[#2563EB] hover:bg-blue-500 text-white font-bold text-sm tracking-wide shadow-lg shadow-blue-600/30 transition-all"
                >
                  <span>Book Consultation</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#architecture"
                  className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-slate-700 font-bold text-sm tracking-wide transition-all"
                >
                  <span>Explore Offerings</span>
                  <ChevronRight className="w-4 h-4 text-blue-400" />
                </a>
              </div>
            </div>

            {/* Original Hero Ecosystem Composition */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 sm:p-6 shadow-2xl">
                <div className="flex items-center justify-between pb-3.5 border-b border-slate-800 mb-4">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-blue-400">
                    Connected Revenue Ecosystem
                  </span>
                  <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Governed Architecture</span>
                  </span>
                </div>

                {/* 5 Core Lifecycle Stages */}
                <div className="space-y-2 mb-4">
                  {offerings.slice(0, 5).map((stage) => {
                    const StageIcon = stage.icon;
                    return (
                      <Link
                        key={stage.id}
                        to={stage.path}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/80 hover:bg-slate-900 border border-slate-800 hover:border-blue-500/60 transition-all group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-7 h-7 rounded-lg bg-blue-500/15 border border-blue-400/30 text-blue-400 flex items-center justify-center shrink-0">
                            <StageIcon className="w-3.5 h-3.5" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white group-hover:text-blue-300 transition-colors truncate">{stage.title}</div>
                            <div className="text-[11px] text-slate-400 truncate">{stage.commercialPurpose}</div>
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                      </Link>
                    );
                  })}
                </div>

                {/* Cross-Functional & Governance Base */}
                <div className="pt-3 border-t border-slate-800 grid grid-cols-3 gap-2 text-center">
                  <Link to="/offerings/gtm-transformation" className="p-2 rounded-lg bg-blue-950/40 border border-blue-800/50 hover:border-blue-500 transition-colors">
                    <div className="text-[10px] font-mono text-blue-300 font-bold">GTM Strategy</div>
                  </Link>
                  <Link to="/offerings/growth-intelligence" className="p-2 rounded-lg bg-blue-950/40 border border-blue-800/50 hover:border-blue-500 transition-colors">
                    <div className="text-[10px] font-mono text-blue-300 font-bold">Growth Intel</div>
                  </Link>
                  <Link to="/offerings/ai-trust-governance" className="p-2 rounded-lg bg-emerald-950/40 border border-emerald-800/50 hover:border-emerald-500 transition-colors">
                    <div className="text-[10px] font-mono text-emerald-300 font-bold">AI Governance</div>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── B. INTERACTIVE BUSINESS CHALLENGE EXPLORER ── */}
      <section id="challenges" className="py-8 sm:py-10 bg-slate-50 border-b border-slate-200 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest mb-2">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Business Challenge Explorer</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mb-3">
              Identify Where Growth Is Constrained
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Select the commercial challenge your leadership team is addressing to inspect the operational root cause and the recommended ProfitMachines offering.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Challenge Selector Pills */}
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              {businessChallenges.map((ch) => {
                const isSelected = ch.id === selectedChallengeId;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChallengeId(ch.id)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-bold transition-all flex items-center justify-between cursor-pointer ${isSelected
                        ? 'bg-[#0F172A] border-[#0F172A] text-white shadow-md'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-blue-400 hover:text-blue-600'
                      }`}
                  >
                    <span>{ch.label}</span>
                    <ChevronRight className={`w-4 h-4 shrink-0 ${isSelected ? 'text-blue-400' : 'text-slate-400'}`} />
                  </button>
                );
              })}
            </div>

            {/* Active Challenge Diagnostic & Recommended Offering */}
            <div className="lg:col-span-7 rounded-3xl bg-white border border-slate-200 shadow-lg overflow-hidden">
              <div className="grid grid-cols-1 md:grid-cols-12">
                <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-rose-600 block mb-2">
                      Challenge Diagnosis
                    </span>
                    <h3 className="text-2xl font-extrabold text-slate-900 font-heading mb-4">
                      {activeChallenge.label}
                    </h3>
                    <div className="space-y-4 text-sm text-slate-600 mb-6">
                      <div>
                        <strong className="text-slate-900 block mb-1">What Happens Operationally:</strong>
                        <p className="leading-relaxed">{activeChallenge.symptom}</p>
                      </div>
                      <div>
                        <strong className="text-slate-900 block mb-1">Commercial Consequence:</strong>
                        <p className="leading-relaxed">{activeChallenge.impact}</p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-5 border-t border-slate-100">
                    <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2563EB] mb-1">
                      Recommended Offering
                    </div>
                    <div className="text-lg font-bold text-slate-900 mb-2">
                      {activeChallenge.recommendedOffering.title}
                    </div>
                    <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                      {activeChallenge.recommendedOffering.commercialPurpose}
                    </p>
                    <Link
                      to={activeChallenge.recommendedOffering.path}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold transition-all"
                    >
                      <span>Explore {activeChallenge.recommendedOffering.title}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                <div className="md:col-span-5 bg-slate-50 border-t md:border-t-0 md:border-l border-slate-200 p-5 flex flex-col justify-center">
                  <div className="rounded-xl overflow-hidden border border-slate-200 bg-white shadow-xs aspect-[16/10] mb-3">
                    <img
                      src={activeChallenge.recommendedOffering.imageSrc}
                      alt={activeChallenge.recommendedOffering.imageAlt}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="text-[11px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Core Capabilities Applied
                  </div>
                  <div className="space-y-1.5">
                    {activeChallenge.recommendedOffering.keyCapabilities.map((cap) => (
                      <Link
                        key={cap.path}
                        to={cap.path}
                        className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200 hover:border-blue-400 text-xs font-semibold text-slate-800 hover:text-blue-600 transition-colors"
                      >
                        <span className="truncate">{cap.label}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── C. REVENUE GROWTH ARCHITECTURE (CONNECTED ECOSYSTEM DIAGRAM) ── */}
      <section id="architecture" className="py-8 sm:py-10 bg-white border-b border-slate-200 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] font-mono text-xs font-bold uppercase tracking-widest mb-3">
              <Workflow className="w-3.5 h-3.5" />
              <span>Revenue Growth Architecture</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mb-3">
              How All Eight Offerings Work Together
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Sustainable revenue transformation requires connecting five sequential commercial stages with two cross-functional strategy layers and one enterprise AI governance foundation.
            </p>
          </div>

          {/* Layered Architectural Diagram (Not a generic horizontal card row) */}
          <div className="rounded-3xl bg-[#020617] text-white p-6 sm:p-10 border border-slate-800 shadow-2xl space-y-6">
            {/* Layer 1: Cross-Functional Strategic Capabilities */}
            <div>
              <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-blue-400 mb-3">
                Cross-Functional Strategic Capabilities
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Link
                  to="/offerings/gtm-transformation"
                  className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-blue-500/30 hover:border-blue-400 transition-all flex items-center justify-between gap-4 group"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-400/30 text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Workflow className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="text-xs font-mono text-blue-400 font-bold mb-1">GTM Transformation</div>
                      <div className="text-base font-bold text-white group-hover:text-blue-300">Go-to-Market Strategy, Positioning & Team Alignment</div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-blue-400 shrink-0 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link
                  to="/offerings/growth-intelligence"
                  className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-blue-500/30 hover:border-blue-400 transition-all flex items-center justify-between gap-4 group"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-400/30 text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Eye className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="text-xs font-mono text-blue-400 font-bold mb-1">Growth Intelligence</div>
                      <div className="text-base font-bold text-white group-hover:text-blue-300">Revenue Drivers, Unit Economics & Decision Support</div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-blue-400 shrink-0 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>

            {/* Layer 2: Core Sequential Revenue Engine */}
            <div className="relative py-2">
              <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-emerald-400 mb-3">
                Core Sequential Revenue Lifecycle
              </div>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                {offerings.slice(0, 5).map((item, idx) => {
                  const ItemIcon = item.icon;
                  return (
                    <Link
                      key={item.id}
                      to={item.path}
                      className="relative p-4 rounded-2xl bg-[#0F172A] hover:bg-slate-800 border border-slate-700 hover:border-emerald-400 transition-all group flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2.5">
                          <span className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 flex items-center justify-center">
                            <ItemIcon className="w-3.5 h-3.5" />
                          </span>
                          {idx < 4 && (
                            <ArrowRight className="w-3.5 h-3.5 text-slate-500 hidden md:block" />
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-white group-hover:text-emerald-300 mb-1.5">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {item.commercialPurpose}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Layer 3: Governance Foundation */}
            <div>
              <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-slate-400 mb-3">
                Enterprise Governance Foundation
              </div>
              <Link
                to="/offerings/ai-trust-governance"
                className="p-4 sm:p-5 rounded-2xl bg-emerald-950/30 hover:bg-emerald-950/50 border border-emerald-500/40 hover:border-emerald-400 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
              >
                <div className="flex items-start sm:items-center gap-3">
                  <ShieldCheck className="w-6 h-6 text-[#10B981] shrink-0" />
                  <div>
                    <div className="text-xs font-mono text-emerald-400 font-bold">AI Trust & Governance</div>
                    <div className="text-sm sm:text-base font-bold text-white">
                      Security Controls, Data Privacy, Human Oversight & Auditable Compliance Across Every Workflow
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 shrink-0">
                  <span>Inspect Governance</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── D. EIGHT OFFERING EXPLORATION (VISUAL EDITORIAL + INTERACTIVE SPOTLIGHT) ── */}
      <section id="explore-offerings" className="py-8 sm:py-10 bg-slate-50 border-b border-slate-200 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest mb-2">
              <Compass className="w-3.5 h-3.5" />
              <span>Eight Offering Exploration</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mb-3">
              Explore Each Revenue Capability Domain
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Select any offering below to preview its commercial focus and visual architecture, or browse the editorial breakdown of all eight domains.
            </p>
          </div>

          {/* Interactive Spotlight Selector */}
          <div className="mb-8 rounded-3xl bg-white border border-slate-200 shadow-lg overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50/80 p-3 flex flex-wrap gap-1.5">
              {offerings.map((off, idx) => (
                <button
                  key={off.id}
                  type="button"
                  onClick={() => setActiveOfferingIdx(idx)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeOfferingIdx === idx
                      ? 'bg-[#2563EB] text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:border-blue-400 hover:text-blue-600'
                    }`}
                >
                  {off.title}
                </button>
              ))}
            </div>

            {(() => {
              const current = offerings[activeOfferingIdx];
              return (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 sm:p-8 items-center">
                  <div className="lg:col-span-6 space-y-4">
                    <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-wider block">
                      {current.commercialPurpose}
                    </span>
                    <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-heading">
                      {current.title}
                    </h3>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-1">Business Challenge</div>
                      <p className="text-sm text-slate-600 leading-relaxed">{current.businessChallenge}</p>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-1">What ProfitMachines Does</div>
                      <p className="text-sm text-slate-600 leading-relaxed">{current.whatWeDo}</p>
                    </div>
                    <div className="pt-2 flex flex-wrap items-center gap-3">
                      <Link
                        to={current.path}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold transition-all"
                      >
                        <span>Explore {current.title}</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                      <Link
                        to="/book-consultation"
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-all"
                      >
                        <span>Discuss This Offering</span>
                      </Link>
                    </div>
                  </div>

                  <div className="lg:col-span-6">
                    <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-md bg-white aspect-[16/10]">
                      <img
                        src={current.imageSrc}
                        alt={current.imageAlt}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Alternating Editorial Showcase of All 8 Offerings */}
          <div className="space-y-8">
            {offerings.map((off, idx) => {
              const isReversed = idx % 2 === 1;
              const OffIcon = off.icon;
              return (
                <div
                  key={off.id}
                  className="rounded-2xl bg-white border border-slate-200 shadow-xs hover:border-blue-400 hover:shadow-md transition-all overflow-hidden"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
                    <div className={`lg:col-span-7 p-6 sm:p-8 ${isReversed ? 'lg:order-2' : ''}`}>
                      <div className="flex items-center gap-2.5 mb-2">
                        <span className="w-7 h-7 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-200 flex items-center justify-center shrink-0">
                          <OffIcon className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-xs font-semibold text-slate-500">{off.commercialPurpose}</span>
                      </div>
                      <h3 className="text-2xl font-extrabold text-slate-900 font-heading mb-3">
                        <Link to={off.path} className="hover:text-[#2563EB] transition-colors">
                          {off.title}
                        </Link>
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed mb-4">
                        <strong className="text-slate-800">Challenge:</strong> {off.businessChallenge}
                      </p>
                      <p className="text-sm text-slate-600 leading-relaxed mb-5">
                        <strong className="text-slate-800">Approach:</strong> {off.whatWeDo}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
                        <div className="flex flex-wrap gap-2">
                          {off.keyCapabilities.map((cap) => (
                            <Link
                              key={cap.path}
                              to={cap.path}
                              className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-xs font-semibold text-slate-700 hover:text-blue-600 transition-colors"
                            >
                              {cap.label}
                            </Link>
                          ))}
                        </div>
                        <Link
                          to={off.path}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] hover:text-blue-700 shrink-0"
                        >
                          <span>Explore Category</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>

                    <div className={`lg:col-span-5 bg-slate-50 p-5 sm:p-6 border-t lg:border-t-0 ${isReversed ? 'lg:order-1 lg:border-r' : 'lg:border-l'} border-slate-200`}>
                      <Link to={off.path} className="block rounded-xl overflow-hidden border border-slate-200 shadow-xs aspect-[16/10] bg-white">
                        <img
                          src={off.imageSrc}
                          alt={off.imageAlt}
                          className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                        />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── E. INTEGRATED REVENUE TRANSFORMATION METHODOLOGY ── */}
      <section className="py-8 sm:py-10 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest mb-2">
              <Sliders className="w-3.5 h-3.5" />
              <span>Integrated Transformation</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mb-3">
              Coordinated Execution Across Four Phases
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              We sequence transformation so every improvement compounds the next—from diagnosing profit pools to governing ongoing expansion.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            {[
              {
                step: 'Phase 01',
                title: 'Diagnose & Isolate',
                desc: 'Map profit pools, market whitespace, and revenue leakage across your existing customer base and commercial footprint.',
                links: ['Profit Pool Discovery', 'Growth Intelligence']
              },
              {
                step: 'Phase 02',
                title: 'Align & Architect',
                desc: 'Establish shared ICP definitions, value positioning, and unified CRM data workflows across marketing, sales, and customer teams.',
                links: ['GTM Transformation', 'Revenue Operations']
              },
              {
                step: 'Phase 03',
                title: 'Generate & Convert',
                desc: 'Orchestrate target account demand, buyer intent prioritization, and structured sales execution across buying committees.',
                links: ['Demand Engineering', 'Sales Acceleration']
              },
              {
                step: 'Phase 04',
                title: 'Expand & Govern',
                desc: 'Systematize customer onboarding, health monitoring, and expansion while maintaining strict AI and data governance controls.',
                links: ['Customer Growth', 'AI Trust & Governance']
              }
            ].map((phase) => (
              <div key={phase.step} className="p-6 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-mono font-bold text-[#2563EB] uppercase tracking-wider block mb-2">
                    {phase.step}
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 font-heading mb-2">{phase.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">{phase.desc}</p>
                </div>
                <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-1.5">
                  {phase.links.map((l) => (
                    <span key={l} className="text-[11px] font-semibold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                      {l}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TARGET USERS & KPI MEASUREMENT FRAMEWORK ── */}
      <section id="kpi-framework" className="py-8 sm:py-10 bg-slate-50 border-b border-slate-200 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#2563EB] uppercase tracking-widest mb-2">
              <Target className="w-3.5 h-3.5" />
              <span>Target Users & Business KPIs</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mb-3">
              Who Uses ProfitMachines and Which KPIs Improve
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Every offering is structured around specific executive owners and formula-defined commercial KPIs—never vanity activity metrics.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: Search,
                title: 'Profit Pool Discovery',
                path: '/offerings/profit-pool-discovery',
                users: 'CEOs, CFOs, Chief Strategy Officers',
                kpis: ['Gross Contribution Margin', 'Addressable Whitespace Value', 'Cost-to-Serve Efficiency']
              },
              {
                icon: Zap,
                title: 'Demand Engineering',
                path: '/offerings/demand-engineering',
                users: 'CMOs, VP Marketing, Demand Gen Leads',
                kpis: ['Target Account Engagement Rate', 'Lead-to-Opportunity Conversion', 'Pipeline Coverage Ratio']
              },
              {
                icon: TrendingUp,
                title: 'Sales Acceleration',
                path: '/offerings/sales-acceleration',
                users: 'CROs, VP Sales, Sales Enablement',
                kpis: ['Opportunity Win Rate', 'Sales Cycle Duration', 'Buying Committee Coverage']
              },
              {
                icon: Gauge,
                title: 'Revenue Operations',
                path: '/offerings/revenue-operations',
                users: 'VP RevOps, Sales Ops, Finance Ops',
                kpis: ['Revenue Forecast Accuracy', 'CRM Data Completeness', 'Lead Routing Efficiency']
              },
              {
                icon: HeartPulse,
                title: 'Customer Growth',
                path: '/offerings/customer-success',
                users: 'CCOs, VP Customer Success, Account Mgmt',
                kpis: ['Net Revenue Retention (NRR)', 'Gross Revenue Retention (GRR)', 'Expansion Revenue Contribution']
              },
              {
                icon: Workflow,
                title: 'GTM Transformation',
                path: '/offerings/gtm-transformation',
                users: 'CEOs, COOs, Product Marketing & GTM Leads',
                kpis: ['ICP Alignment Score', 'Market Entry Readiness', 'GTM Investment Efficiency']
              },
              {
                icon: Eye,
                title: 'Growth Intelligence',
                path: '/offerings/growth-intelligence',
                users: 'CFOs, CROs, Executive Boards, PE Teams',
                kpis: ['LTV-to-CAC Ratio', 'Customer Payback Period', 'Pricing Realization']
              },
              {
                icon: ShieldCheck,
                title: 'AI Trust & Governance',
                path: '/offerings/ai-trust-governance',
                users: 'CIOs, CISOs, Legal & Compliance Leaders',
                kpis: ['AI Governance Coverage', 'Audit Coverage', 'Human Intervention Rate']
              }
            ].map((row) => {
              const RowIcon = row.icon;
              return (
                <Link
                  key={row.title}
                  to={row.path}
                  className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-[#2563EB] hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="w-7 h-7 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-200 flex items-center justify-center">
                        <RowIcon className="w-3.5 h-3.5" />
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#2563EB] group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 font-heading group-hover:text-[#2563EB] mb-2">
                      {row.title}
                    </h3>
                    <div className="text-[11px] text-slate-500 mb-3">
                      <strong className="text-slate-700 block">Target Users:</strong>
                      {row.users}
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-100 space-y-1.5">
                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-700">
                      Core KPIs Governed
                    </div>
                    {row.kpis.map((k) => (
                      <div key={k} className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                        <span>{k}</span>
                      </div>
                    ))}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── EXECUTIVE FAQS ── */}
      <section className="py-8 sm:py-10 bg-slate-50 border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] font-mono text-xs font-bold uppercase tracking-widest mb-3">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Executive Questions</span>
            </div>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight font-heading">
              How ProfitMachines Engages With Your Team
            </h2>
          </div>

          <div className="space-y-3">
            {executiveFaqs.map((faq, idx) => (
              <div key={idx} className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50 transition-colors"
                >
                  <span className="font-bold text-slate-900 text-base font-heading">{faq.q}</span>
                  <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform shrink-0 ${openFaq === idx ? 'rotate-180 text-[#2563EB]' : ''}`} />
                </button>
                {openFaq === idx && (
                  <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-4">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── F. EXECUTIVE CONVERSION & INTAKE ── */}
      <section id="intake" className="py-8 sm:py-10 bg-[#020617] text-white relative overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 font-mono text-xs font-bold uppercase tracking-widest mb-4">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span>Executive Consultation</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight font-heading mb-4">
            Plan Your Revenue Transformation
          </h2>
          <p className="text-base text-slate-300 max-w-2xl mx-auto">
            Schedule a confidential consultation with our revenue architecture team to evaluate your current commercial bottlenecks and prioritize your highest-impact opportunities.
          </p>
        </div>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <OfferingsIntakeForm
            pageContext="Offerings Master Hub"
            defaultObjective="Revenue Operations"
          />
        </div>
      </section>
    </div>
  );
}

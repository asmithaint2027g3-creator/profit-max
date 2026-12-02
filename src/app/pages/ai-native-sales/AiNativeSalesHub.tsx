import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  BrainCircuit,
  CheckCircle2,
  ChevronRight,
  DollarSign,
  Gauge,
  HeartPulse,
  Mail,
  Network,
  Radar,
  Target,
  TrendingUp,
} from 'lucide-react';

interface AiSalesCategoryCard {
  id: string;
  title: string;
  route: string;
  eyebrow: string;
  summary: string;
  imageSrc: string;
  imageAlt: string;
  icon: React.ComponentType<{ className?: string }>;
  capabilitiesPreview: string[];
}

const aiSalesCategories: AiSalesCategoryCard[] = [
  {
    id: 'revenue-intelligence',
    title: 'Revenue Intelligence',
    route: '/ai-native-sales/revenue-intelligence',
    eyebrow: 'BUYER & MARKET OBSERVATORY',
    summary:
      'Identify in-market accounts, map buying committees, and detect competitive displacement signals before outreach.',
    imageSrc: '/images/hero-profit-pool.png',
    imageAlt: 'Buyer intelligence and enterprise account relationship visualization',
    icon: Radar,
    capabilitiesPreview: [
      'Buyer Intelligence',
      'Buying Committee Intelligence',
      'Dark-Funnel Intent Capture',
    ],
  },
  {
    id: 'autonomous-pipeline-generation',
    title: 'Autonomous Pipeline Generation',
    route: '/ai-native-sales/autonomous-pipeline-generation',
    eyebrow: 'PROSPECTING & PIPELINE FACTORY',
    summary:
      'Verify ideal customer fit, enrich incomplete lead records, and route qualified opportunities without manual drag.',
    imageSrc: '/images/demand-pulse-dashboard.png',
    imageAlt: 'Account discovery and lead qualification workflow visualization',
    icon: Target,
    capabilitiesPreview: [
      'Autonomous Account Prospecting',
      'Dynamic ICP Verification',
      'Zero-Decay Lead Handoff',
    ],
  },
  {
    id: 'autonomous-sales-engagement',
    title: 'Autonomous Sales Engagement',
    route: '/ai-native-sales/autonomous-sales-engagement',
    eyebrow: 'BUYER CONVERSATION STUDIO',
    summary:
      'Deliver context-aware messaging, multi-threaded outreach, objection handling, and localized follow-ups.',
    imageSrc: '/images/offerings/demand-engineering.jpg',
    imageAlt: 'Personalized sales engagement workspace visualization',
    icon: Mail,
    capabilitiesPreview: [
      'Hyper-Personalized Account Messaging',
      'Dynamic Objection Handling Engine',
      'Context-Aware Meeting Prep Briefs',
    ],
  },
  {
    id: 'intelligent-sales-agents',
    title: 'Intelligent Sales Agents',
    route: '/ai-native-sales/intelligent-sales-agents',
    eyebrow: 'AGENT OPERATIONS LAB',
    summary:
      'Assist sales teams with live call copilots, technical scoping, contract review, and CRM sync under human approval.',
    imageSrc: '/images/hero-agentic-ai.png',
    imageAlt: 'AI sales agent collaboration and human-in-the-loop workflow',
    icon: Bot,
    capabilitiesPreview: [
      'Autonomous SDR Swarm',
      'In-Call Real-Time Meeting Copilot',
      'Contract Review & Redline Agent',
    ],
  },
  {
    id: 'revenue-acceleration',
    title: 'Revenue Acceleration',
    route: '/ai-native-sales/revenue-acceleration',
    eyebrow: 'DEAL MOMENTUM CONTROL ROOM',
    summary:
      'Detect deal slippage early, align multi-buyer consensus, and improve stage-to-stage conversion velocity.',
    imageSrc: '/images/hero-revenue-acceleration.png',
    imageAlt: 'Sales pipeline progression and deal momentum visualization',
    icon: TrendingUp,
    capabilitiesPreview: [
      'Sales Cycle Compression Algorithms',
      'Deal Slippage Early-Warning Radar',
      'Forecasting Accuracy Optimizer',
    ],
  },
  {
    id: 'pricing-intelligence',
    title: 'Pricing Intelligence',
    route: '/ai-native-sales/pricing-intelligence',
    eyebrow: 'VALUE & MARGIN STUDIO',
    summary:
      'Align tiers with willingness to pay, govern discretionary discounting, and defend margins during procurement.',
    imageSrc: '/images/offerings/growth-intelligence.jpg',
    imageAlt: 'Pricing tiers, value comparison, and margin analysis visualization',
    icon: DollarSign,
    capabilitiesPreview: [
      'Dynamic Willingness-to-Pay Estimation',
      'Value-Based Discount Governance',
      'Margin Defense Against Procurement',
    ],
  },
  {
    id: 'ecosystem-revenue-growth',
    title: 'Ecosystem Revenue Growth',
    route: '/ai-native-sales/ecosystem-revenue-growth',
    eyebrow: 'PARTNER & CHANNEL NETWORK',
    summary:
      'Match co-selling opportunities, prevent channel conflict, and streamline deal registration across partner tiers.',
    imageSrc: '/images/offerings/gtm-transformation.jpg',
    imageAlt: 'Connected commercial partner network and co-selling map',
    icon: Network,
    capabilitiesPreview: [
      'Partner Co-Selling Opportunity Matching',
      'Automated Deal Registration Pipeline',
      'Hyperscaler Marketplace Co-Sell OS',
    ],
  },
  {
    id: 'customer-growth-intelligence',
    title: 'Customer Growth Intelligence',
    route: '/ai-native-sales/customer-growth-intelligence',
    eyebrow: 'LIFECYCLE & EXPANSION',
    summary:
      'Protect renewals early, track consumption surges, and systematically compound Net Revenue Retention.',
    imageSrc: '/images/offerings/customer-growth.jpg',
    imageAlt: 'Customer lifecycle, expansion, and retention intelligence visual',
    icon: HeartPulse,
    capabilitiesPreview: [
      'Account Expansion Propensity Models',
      'Pre-Emptive Churn Risk Interception',
      'NRR Compounding Simulator',
    ],
  },
  {
    id: 'autonomous-gtm-command-center',
    title: 'Autonomous GTM Command Center',
    route: '/ai-native-sales/autonomous-gtm-command-center',
    eyebrow: 'EXECUTIVE GTM COMMAND',
    summary:
      'Unify revenue telemetry, audit commercial friction, model quota capacity, and coordinate AI agents cleanly.',
    imageSrc: '/images/home-hero-dashboard.png',
    imageAlt: 'Executive GTM revenue operations command interface',
    icon: Gauge,
    capabilitiesPreview: [
      'Unified Revenue Telemetry HUD',
      'Board-Ready Forecast Generator',
      'Executive Strategic Decision Copilot',
    ],
  },
];

export default function AiNativeSalesHub() {
  useEffect(() => {
    document.title = 'AI-Native Sales | Connected Revenue Transformation | ProfitMachines';
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="bg-white text-[#020617] font-sans">
      {/* 1. CLEAN WHITE EDITORIAL HERO */}
      <section className="bg-white border-b border-slate-200/80 pt-24 pb-12 lg:pt-28 lg:pb-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-semibold uppercase tracking-wider mb-4">
                <BrainCircuit className="w-3.5 h-3.5" />
                <span>AI-Native Sales Operating System</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-[#020617] tracking-tight font-heading mb-4 leading-[1.14]">
                Turn Revenue Opportunities Into{' '}
                <span className="text-[#2563EB]">Measurable Business Growth.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 mb-6 leading-relaxed">
                ProfitMachines connects buyer intelligence, pipeline generation, sales engagement, pricing discipline, partner ecosystems, and customer growth into one governed commercial system.
              </p>

              <div className="flex flex-wrap gap-3 mb-7">
                <a
                  href="#ai-sales-categories"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold transition-colors shadow-xs"
                >
                  <span>Explore 9 Sales Areas</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white hover:bg-slate-50 text-[#020617] border border-slate-300 text-sm font-semibold transition-colors"
                >
                  <span>Book Revenue Audit</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 shadow-sm">
                <img
                  src="/images/home-hero-dashboard.png"
                  alt="AI-Native Sales Connected Commercial Architecture"
                  className="w-full h-[280px] sm:h-[340px] lg:h-[380px] object-cover"
                />
                <div className="bg-white border-t border-slate-200 px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#020617]">
                      9 Connected Domains · Zero Hidden Tabs
                    </span>
                  </div>
                  <Link
                    to="/ai-native-sales/autonomous-gtm-command-center"
                    className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Command Center</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. CONNECTED COMMERCIAL JOURNEY */}
      <section className="py-10 bg-slate-50/70 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#2563EB] mb-1">
              Connected Revenue Lifecycle
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#020617] font-heading">
              How AI Supports Every Stage of Commercial Execution
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {[
              {
                stage: '1. Signal & Fit',
                link: '/ai-native-sales/revenue-intelligence',
                desc: 'Understand buyers & intent before outreach',
              },
              {
                stage: '2. Pipeline Build',
                link: '/ai-native-sales/autonomous-pipeline-generation',
                desc: 'Verify ICP & route qualified accounts',
              },
              {
                stage: '3. Engagement & Agents',
                link: '/ai-native-sales/autonomous-sales-engagement',
                desc: 'Personalize outreach & assist live calls',
              },
              {
                stage: '4. Deals & Pricing',
                link: '/ai-native-sales/revenue-acceleration',
                desc: 'Compress cycles & protect deal margins',
              },
              {
                stage: '5. Partners & NRR',
                link: '/ai-native-sales/customer-growth-intelligence',
                desc: 'Expand ecosystems & recurring retention',
              },
            ].map((item) => (
              <Link
                key={item.stage}
                to={item.link}
                className="p-4 rounded-xl bg-white border border-slate-200 hover:border-[#2563EB] transition-colors flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="text-xs font-bold text-[#2563EB]">{item.stage}</div>
                  <p className="text-xs text-slate-600 mt-1 leading-snug">{item.desc}</p>
                </div>
                <span className="text-xs font-semibold text-[#020617] inline-flex items-center gap-1">
                  Explore <ChevronRight className="w-3.5 h-3.5 text-[#2563EB]" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. NINE SALES AREAS — ALTERNATING LEFT-RIGHT / RIGHT-LEFT LAYOUT (FULLY VISIBLE) */}
      <section id="ai-sales-categories" className="py-14 bg-white border-b border-slate-200/80 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-12">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#2563EB] mb-1.5">
              9 Specialized Domains · 72 Capabilities
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#020617] font-heading mb-2">
              Explore AI-Native Sales Capabilities by Function
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Every commercial domain is directly visible below—no hidden tabs or collapsed menus.
            </p>
          </div>

          <div className="space-y-12">
            {aiSalesCategories.map((cat, idx) => {
              const Icon = cat.icon;
              const isImageLeft = idx % 2 === 0;
              return (
                <div
                  key={cat.id}
                  id={cat.id}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center rounded-2xl border border-slate-200 bg-slate-50/50 p-6 sm:p-8 scroll-mt-24"
                >
                  {/* Visual Column */}
                  <div
                    className={`lg:col-span-6 ${
                      isImageLeft ? 'lg:order-1' : 'lg:order-2'
                    }`}
                  >
                    <div className="rounded-xl overflow-hidden border border-slate-200 bg-white shadow-xs aspect-video">
                      <img
                        src={cat.imageSrc}
                        alt={cat.imageAlt}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>

                  {/* Content Column */}
                  <div
                    className={`lg:col-span-6 flex flex-col justify-center ${
                      isImageLeft ? 'lg:order-2' : 'lg:order-1'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-semibold uppercase tracking-wider">
                        <Icon className="w-3.5 h-3.5" />
                        <span>{cat.eyebrow}</span>
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {String(idx + 1).padStart(2, '0')} · 8 Capabilities
                      </span>
                    </div>

                    <h3 className="text-2xl font-bold text-[#020617] font-heading mb-2.5">
                      {cat.title}
                    </h3>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-5">
                      {cat.summary}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-6">
                      {cat.capabilitiesPreview.map((capName) => (
                        <div
                          key={capName}
                          className="flex items-start gap-2 rounded-lg bg-white border border-slate-200/90 px-3 py-2.5 text-xs font-medium text-slate-700"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                          <span>{capName}</span>
                        </div>
                      ))}
                    </div>

                    <div>
                      <Link
                        to={cat.route}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                      >
                        <span>Explore {cat.title}</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. CONVERSION CTA */}
      <section className="py-12 bg-slate-50/70">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#020617] font-heading mb-3">
            Ready to Modernize Your Sales Operating System?
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto mb-6">
            Schedule a scoping session to review your pipeline generation, sales execution, pricing governance, and customer growth priorities.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/offerings"
              className="px-5 py-2.5 rounded-lg bg-white border border-slate-300 hover:border-[#2563EB] text-[#020617] text-sm font-semibold transition-colors"
            >
              Explore Offerings
            </Link>
            <Link
              to="/book-consultation"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold shadow-xs transition-colors"
            >
              <span>Book Consultation</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

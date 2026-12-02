import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Target, ShoppingBag, Building2, Zap, Rocket, Layers,
  CheckCircle2, ChevronRight, TrendingUp, Users, Globe, ShieldCheck,
  Search, Gauge, HeartPulse, Eye, BookOpen, Compass, Activity
} from 'lucide-react';

interface IndustryCardItem {
  id: string;
  path: string;
  name: string;
  eyebrow: string;
  description: string;
  challenges: string[];
  visualSrc: string;
  visualAlt: string;
  icon: any;
  accentBadge: string;
}

interface IndustryVerticalDetail {
  num: string;
  id: string;
  name: string;
  path: string;
  headline: string;
  description: string;
  situations: string[];
  painPoints: string[];
  benefits: string[];
  offeringImpacts: {
    offering: string;
    kpiName: string;
    kpiMeasure: string;
  }[];
}

const industryVerticalDetails: IndustryVerticalDetail[] = [
  {
    num: '01',
    id: 'b2b',
    name: 'B2B Businesses',
    path: '/industries/b2b',
    headline: 'Align Multi-Stakeholder Buying Committees and Shorten Complex Sales Cycles',
    description:
      'Designed for B2B organizations managing high-value, relationship-driven sales cycles across multiple decision-makers, technical evaluators, and procurement teams.',
    situations: [
      'Deals require consensus across finance, IT, operations, and executive sponsors.',
      'Account executives spend excessive time on manual account research and deal prep.'
    ],
    painPoints: [
      'Single-threaded deals stalling silently after initial discovery.',
      'Inconsistent qualification and unpredictable quarter-end close rates.',
      'Channel and partner overlap without clear attribution.'
    ],
    benefits: [
      'Maps buying committee roles and engagement gaps before deals slip.',
      'Standardizes stage exit criteria and executive business-case readiness.'
    ],
    offeringImpacts: [
      {
        offering: 'AI-Native Sales & Deal Execution',
        kpiName: 'Sales Cycle Duration',
        kpiMeasure: 'Tracks median days from qualified discovery to signed agreement.'
      },
      {
        offering: 'Revenue Acceleration & Profit Pool Discovery',
        kpiName: 'Multi-Thread Coverage',
        kpiMeasure: 'Measures active stakeholder roles engaged per qualified opportunity.'
      }
    ]
  },
  {
    num: '02',
    id: 'enterprise',
    name: 'Enterprise Organizations',
    path: '/industries/enterprise',
    headline: 'Unify Multi-Division Revenue Operations and Global Commercial Governance',
    description:
      'Built for large multi-business-unit enterprises seeking standardized RevOps telemetry, governed pricing floors, and coordinated global account expansion.',
    situations: [
      'Multiple regional divisions or acquired product lines run disconnected CRM workflows.',
      'Leadership needs consolidated forecast confidence and margin governance across BUs.'
    ],
    painPoints: [
      'Fragmented pipeline definitions across regions and business units.',
      'Procurement and legal bottlenecks delaying late-stage enterprise signatures.',
      'Ungoverned discounting eroding global gross margin.'
    ],
    benefits: [
      'Establishes a unified commercial taxonomy and executive forecast cockpit.',
      'Enforces price-floor guardrails and cross-BU account whitespace visibility.'
    ],
    offeringImpacts: [
      {
        offering: 'Executive Revenue Command Center',
        kpiName: 'Forecast Variance',
        kpiMeasure: 'Measures variance between committed forecast and realized quarterly revenue.'
      },
      {
        offering: 'Value Capture & Pricing Governance',
        kpiName: 'Realized Price Index',
        kpiMeasure: 'Tracks net pocket price vs. list price after approved concessions.'
      }
    ]
  },
  {
    num: '03',
    id: 'b2c',
    name: 'B2C & Consumer-Facing Businesses',
    path: '/industries/b2c',
    headline: 'Connect Omnichannel Acquisition, Elasticity, and Repeat-Purchase Retention',
    description:
      'Tailored for high-volume consumer brands optimizing acquisition efficiency, checkout conversion, promotional margin, and customer lifetime value.',
    situations: [
      'Paid acquisition costs are rising while first-order profitability remains tight.',
      'Promotional campaigns drive short-term volume but weaken net contribution margin.'
    ],
    painPoints: [
      'Drop-offs between product discovery, cart, and checkout completion.',
      'Broad, untargeted discounting that cannibalizes full-price demand.',
      'Low second-purchase conversion after initial customer acquisition.'
    ],
    benefits: [
      'Identifies high-intent segments and optimizes channel-level CAC payback.',
      'Structures lifecycle retention triggers and margin-safe offer bundling.'
    ],
    offeringImpacts: [
      {
        offering: 'Demand Engineering & Bundling',
        kpiName: 'Contribution Margin per Order',
        kpiMeasure: 'Tracks net order margin after fulfillment, promos, and acquisition cost.'
      },
      {
        offering: 'Customer Growth Intelligence',
        kpiName: 'Repeat Purchase Rate',
        kpiMeasure: 'Measures share of first-time buyers completing a second order within cohort window.'
      }
    ]
  },
  {
    num: '04',
    id: 'midmarket',
    name: 'Mid-Market & Scaling Businesses',
    path: '/industries/midmarket',
    headline: 'Professionalize Sales Execution and Build Scalable RevOps for Upmarket Growth',
    description:
      'Engineered for growing mid-market firms transitioning from ad-hoc commercial processes to repeatable, data-driven pipeline, pricing, and quota execution.',
    situations: [
      'Revenue has outgrown spreadsheets, yet CRM hygiene and forecasting remain inconsistent.',
      'The team is moving upmarket into larger, more complex customer contracts.'
    ],
    painPoints: [
      'Wide quota attainment gaps between top reps and the rest of the team.',
      'Disconnected marketing demand generation and sales follow-up.',
      'Legacy pricing packages that under-monetize larger mid-market accounts.'
    ],
    benefits: [
      'Replicates top-performer qualification and deal progression workflows across pods.',
      'Aligns territory capacity, ramp timelines, and modular offer tiering.'
    ],
    offeringImpacts: [
      {
        offering: 'Revenue Physics & Sales Acceleration',
        kpiName: 'Quota Attainment Consistency',
        kpiMeasure: 'Measures percentage of ramped reps meeting quarterly pipeline & close targets.'
      },
      {
        offering: 'Revenue Bundling & Offer Engineering',
        kpiName: 'Average Contract Value (ACV)',
        kpiMeasure: 'Tracks annualized contract value across newly engineered tier bundles.'
      }
    ]
  },
  {
    num: '05',
    id: 'startups',
    name: 'Startups & Scaleups',
    path: '/industries/startups',
    headline: 'Transition from Founder-Led Sales to a Repeatable Commercial Growth Engine',
    description:
      'Focused on early- and growth-stage companies validating ICP fit, codifying founder sales playbooks, and proving capital-efficient unit economics.',
    situations: [
      'Founders still close most deals and need a structured playbook for their first AEs.',
      'Board and investors require clearer CAC payback and early cohort retention proof.'
    ],
    painPoints: [
      'Chasing non-ICP logos that require custom work and churn early.',
      'Slow founder-to-team handoff causing pipeline conversion drops.',
      'High commercial burn without clear channel attribution.'
    ],
    benefits: [
      'Defines sharp ICP qualification rules and repeatable discovery frameworks.',
      'Focuses limited GTM capital on highest-converting segments and channels.'
    ],
    offeringImpacts: [
      {
        offering: 'Revenue Potential Discovery',
        kpiName: 'ICP Win-Rate Lift',
        kpiMeasure: 'Compares win rates of strict-ICP deals against unsegmented pipeline.'
      },
      {
        offering: 'Commercial Burn & Efficiency',
        kpiName: 'CAC Payback Period',
        kpiMeasure: 'Measures months of gross margin required to recover customer acquisition cost.'
      }
    ]
  },
  {
    num: '06',
    id: 'saas',
    name: 'SaaS & Recurring-Revenue Businesses',
    path: '/industries/saas',
    headline: 'Compound ARR, Maximize Net Revenue Retention, and Optimize Rule of 40 Economics',
    description:
      'Built for subscription and usage-based software businesses aligning product-led adoption, enterprise sales, renewal risk prevention, and expansion ARR.',
    situations: [
      'New-logo acquisition is healthy, but silent churn or flat expansion caps NRR.',
      'Product-led free trials or usage tiers are not cleanly routed to sales expansion.'
    ],
    painPoints: [
      'Trial-to-paid conversion leaks and unmonitored onboarding stalls.',
      'Late visibility into renewal risk prior to 90-day notice windows.',
      'Under-monetized usage growth and uncaptured cross-sell headroom.'
    ],
    benefits: [
      'Surfaces early adoption decay and product-qualified expansion triggers.',
      'Connects usage telemetry, tier packaging, and renewal governance.'
    ],
    offeringImpacts: [
      {
        offering: 'Customer Growth & Leakage Recovery',
        kpiName: 'Net Revenue Retention (NRR)',
        kpiMeasure: 'Tracks cohort ARR retained plus expansion minus contraction and churn.'
      },
      {
        offering: 'Product Innovation & Expansion',
        kpiName: 'Product-Qualified Expansion Rate',
        kpiMeasure: 'Measures usage-triggered accounts converting to higher tiers or add-ons.'
      }
    ]
  }
];

const industryCards: IndustryCardItem[] = [
  {
    id: 'b2b',
    path: '/industries/b2b',
    name: 'B2B Businesses',
    eyebrow: 'ENTERPRISE B2B REVENUE ECOSYSTEM',
    description: 'Coordinate complex buying committees, shorten long sales cycles, and grow high-value B2B accounts.',
    challenges: ['Multi-stakeholder consensus gaps', 'Long-cycle deal slippage', 'Channel & partner yield variability'],
    visualSrc: '/images/hero-profit-pool.png',
    visualAlt: 'Enterprise buying committee and account relationship visualization',
    icon: Target,
    accentBadge: 'bg-blue-50 text-[#2563EB] border-blue-200'
  },
  {
    id: 'enterprise',
    path: '/industries/enterprise',
    name: 'Enterprise Organizations',
    eyebrow: 'GLOBAL COMMERCIAL COMMAND ARCHITECTURE',
    description: 'Align multi-business-unit sales teams, standardize RevOps, and govern global account expansion.',
    challenges: ['Cross-BU pipeline fragmentation', 'Enterprise procurement friction', 'Multi-region pricing governance'],
    visualSrc: '/images/hero-end-to-end-transformation.png',
    visualAlt: 'Global enterprise commercial operating architecture',
    icon: Building2,
    accentBadge: 'bg-slate-100 text-[#0F172A] border-slate-300'
  },
  {
    id: 'b2c',
    path: '/industries/b2c',
    name: 'B2C & Consumer-Facing Businesses',
    eyebrow: 'CONSUMER DEMAND & LIFECYCLE INTELLIGENCE',
    description: 'Connect omnichannel acquisition, dynamic pricing elasticity, and repeat-purchase retention.',
    challenges: ['Rising acquisition costs across channels', 'Cart and checkout conversion drop-offs', 'Low repeat-purchase compounding'],
    visualSrc: '/images/industry-retail.png',
    visualAlt: 'Consumer journey and omnichannel conversion visualization',
    icon: ShoppingBag,
    accentBadge: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },
  {
    id: 'midmarket',
    path: '/industries/midmarket',
    name: 'Mid-Market & Scaling Businesses',
    eyebrow: 'COMMERCIAL SCALING & OPERATIONAL MATURITY',
    description: 'Professionalize sales execution, modernize pricing, and build scalable RevOps for upmarket growth.',
    challenges: ['Inconsistent quota attainment', 'Disconnected demand & CRM systems', 'Upmarket transition bottlenecks'],
    visualSrc: '/images/hero-revenue-acceleration.png',
    visualAlt: 'Commercial scaling and operational maturity visualization',
    icon: Zap,
    accentBadge: 'bg-blue-50 text-[#2563EB] border-blue-200'
  },
  {
    id: 'startups',
    path: '/industries/startups',
    name: 'Startups & Scaleups',
    eyebrow: 'STARTUP COMMERCIAL GROWTH JOURNEY',
    description: 'Move from early market validation and founder-led sales to a repeatable commercial growth engine.',
    challenges: ['Unvalidated ICP & positioning', 'Founder-to-team sales handoff', 'Early cohort churn & CAC payback'],
    visualSrc: '/images/hero-data-intelligence.png',
    visualAlt: 'Startup growth and go-to-market validation journey',
    icon: Rocket,
    accentBadge: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },
  {
    id: 'saas',
    path: '/industries/saas',
    name: 'SaaS & Recurring-Revenue Businesses',
    eyebrow: 'RECURRING REVENUE & CUSTOMER ECONOMICS',
    description: 'Compound ARR, maximize Net Revenue Retention, align PLG with sales, and optimize Rule of 40 economics.',
    challenges: ['Trial-to-paid conversion leaks', 'Silent churn & flat expansion', 'CAC payback & Rule of 40 pressure'],
    visualSrc: '/images/industry-saas.png',
    visualAlt: 'Recurring revenue and customer lifecycle architecture',
    icon: Layers,
    accentBadge: 'bg-slate-100 text-[#0F172A] border-slate-300'
  }
];

const challengeGroups = [
  { title: 'Finding & Reaching Qualified Customers', detail: 'Separating high-fit buyers from low-yield segments across crowded markets.', icon: Search },
  { title: 'Converting Demand Into Revenue', detail: 'Eliminating funnel leaks between marketing engagement, qualification, and sales follow-up.', icon: Zap },
  { title: 'Managing Complex Sales Cycles', detail: 'Navigating multi-stakeholder buying committees, procurement reviews, and deal slippage.', icon: Users },
  { title: 'Improving Pricing & Commercial Performance', detail: 'Aligning packaging, discounting discipline, and value realization with margin goals.', icon: TrendingUp },
  { title: 'Retaining & Expanding Customers', detail: 'Detecting churn risk early and systematically driving renewals, upsells, and cross-sells.', icon: HeartPulse },
  { title: 'Building Scalable Revenue Operations', detail: 'Connecting CRM data, workflows, territory planning, and forecasting into one operating rhythm.', icon: Gauge },
  { title: 'Entering New Markets', detail: 'De-risking adjacent segments, upmarket transitions, and cross-border expansion.', icon: Globe },
  { title: 'Using Business Data to Improve Decisions', detail: 'Replacing intuition with driver-based unit economics and governed commercial telemetry.', icon: Eye }
];

const capabilityPillars = [
  { name: 'Revenue Opportunity Discovery', link: '/offerings/profit-pool-discovery', summary: 'Locate profitable segments, buyer intent, and market whitespace before deploying budget.' },
  { name: 'Demand Generation', link: '/offerings/demand-engineering', summary: 'Convert target account intelligence into qualified pipeline across inbound and outbound channels.' },
  { name: 'Sales Acceleration', link: '/offerings/sales-acceleration', summary: 'Improve buying committee coverage, deal progression, and competitive win rates.' },
  { name: 'Pricing & Commercial Optimization', link: '/offerings/gtm-transformation', summary: 'Structure value-tier packaging, discounting guardrails, and commercial positioning.' },
  { name: 'Revenue Operations', link: '/offerings/revenue-operations', summary: 'Unify CRM data quality, cross-team handoffs, territory capacity, and forecast accuracy.' },
  { name: 'Customer Growth & Retention', link: '/offerings/customer-growth', summary: 'Accelerate onboarding time-to-value, protect renewals, and expand net revenue retention.' },
  { name: 'Growth Intelligence', link: '/offerings/growth-intelligence', summary: 'Connect unit economics, KPI driver trees, and scenario modeling to capital allocation.' },
  { name: 'AI-Enabled Business Processes', link: '/offerings/ai-trust-governance', summary: 'Deploy governed AI workflows with human oversight, privacy controls, and auditability.' }
];

const transformationSteps = [
  { step: '01', title: 'Understand the Business Model', detail: 'Assess revenue model, deal economics, buyer structure, and current commercial constraints.' },
  { step: '02', title: 'Identify Commercial Challenges', detail: 'Pinpoint where pipeline creation, conversion, pricing, or retention is losing momentum.' },
  { step: '03', title: 'Discover Revenue Opportunities', detail: 'Quantify addressable segments, high-intent accounts, and expansion whitespace.' },
  { step: '04', title: 'Select Relevant Capabilities', detail: 'Prioritize only the commercial and AI capabilities that fit the organization’s stage.' },
  { step: '05', title: 'Design the Improvement Approach', detail: 'Architect workflows, playbooks, and governance rules tailored to existing teams.' },
  { step: '06', title: 'Implement Processes & Technology', detail: 'Integrate into CRM, marketing, and revenue systems without disrupting active execution.' },
  { step: '07', title: 'Measure Meaningful Outcomes', detail: 'Track formula-driven commercial KPIs across pipeline, win rate, margin, and retention.' }
];

export default function Industries() {
  const [activePreviewId, setActivePreviewId] = useState<string>('b2b');
  const activePreview = industryCards.find((c) => c.id === activePreviewId) || industryCards[0];

  useEffect(() => {
    document.title = 'Industries | Industry-Specific Revenue Transformation | ProfitMachines';
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* ── SECTION 1: HERO ── */}
      <section className="relative pt-20 pb-10 sm:pt-24 sm:pb-12 bg-[#020617] text-white overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(37,99,235,0.22),transparent)] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <Layers className="w-3.5 h-3.5" />
                <span>Industry Transformation Architecture</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight font-heading mb-4 leading-[1.12]">
                Industry-Specific Strategies for{' '}
                <span className="text-[#10B981]">Measurable Revenue Growth</span>
              </h1>
              <p className="text-base sm:text-lg text-slate-300 max-w-2xl mb-6 leading-relaxed">
                Every industry has different customer acquisition challenges, sales cycles, commercial models, and growth opportunities. ProfitMachines helps businesses identify those opportunities and build stronger revenue systems using strategy, analytics, automation, and AI.
              </p>

              <div className="flex flex-wrap gap-3 mb-6">
                <a
                  href="#explore-industries"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white font-bold text-sm transition-all shadow-lg shadow-blue-600/25"
                >
                  <span>Explore Industries</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white border border-slate-700 font-bold text-sm transition-all"
                >
                  <span>Book Consultation</span>
                </Link>
              </div>
            </div>

            {/* Interactive Industry Selector Preview */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-4 shadow-2xl">
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {industryCards.map((item) => {
                    const active = item.id === activePreview.id;
                    return (
                      <button
                        type="button"
                        key={item.id}
                        onClick={() => setActivePreviewId(item.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                          active
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                        }`}
                      >
                        {item.id === 'midmarket' ? 'Mid-Market' : item.id === 'saas' ? 'SaaS' : item.name.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>
                <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#020617] aspect-video mb-3">
                  <img
                    src={activePreview.visualSrc}
                    alt={activePreview.visualAlt}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{activePreview.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">{activePreview.description}</div>
                  </div>
                  <Link
                    to={activePreview.path}
                    className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-[#020617] text-xs font-bold transition-colors"
                  >
                    <span>Explore</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 2: INDUSTRY CHALLENGES ── */}
      <section id="challenges" className="py-8 sm:py-10 bg-slate-50 border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-2">
              <Activity className="w-3.5 h-3.5" />
              <span>Commercial Challenge Landscape</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading tracking-tight mb-2">
              Different Business Models Face Different Growth Constraints
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Revenue friction depends on deal complexity, buyer structure, sales cycle length, and retention economics. ProfitMachines isolates these constraints before recommending execution systems.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {challengeGroups.map((chg, idx) => {
              const Icon = chg.icon;
              return (
                <div key={idx} className="p-4 rounded-xl bg-white border border-[#E2E8F0] hover:border-blue-300 transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 text-[#2563EB] flex items-center justify-center mb-3">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-[#020617] mb-1.5">{chg.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{chg.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── SECTION 3: EXPLORE INDUSTRIES (6 CARDS WITH DISTINCT VISUALS) ── */}
      <section id="explore-industries" className="py-8 sm:py-10 bg-white border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-[#10B981] mb-2">
              <Compass className="w-3.5 h-3.5" />
              <span>Six Industry Experiences</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading tracking-tight mb-2">
              Explore Industries
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Select the commercial model that matches your organization to inspect tailored challenges, ten industry capabilities, and relevant measurements.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {industryCards.map((ind) => {
              const Icon = ind.icon;
              return (
                <div
                  key={ind.id}
                  className="rounded-2xl bg-white border border-[#E2E8F0] hover:border-[#2563EB] shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col"
                >
                  <div className="aspect-video bg-[#020617] border-b border-[#E2E8F0] overflow-hidden">
                    <img
                      src={ind.visualSrc}
                      alt={ind.visualAlt}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${ind.accentBadge}`}>
                          <Icon className="w-3 h-3" />
                          <span>10 Capabilities</span>
                        </span>
                      </div>
                      <h3 className="text-lg font-extrabold text-[#020617] font-heading mb-1.5">
                        {ind.name}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed mb-3">
                        {ind.description}
                      </p>
                      <div className="space-y-1">
                        {ind.challenges.map((c, cIdx) => (
                          <div key={cIdx} className="flex items-start gap-1.5 text-[11px] text-slate-700">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                            <span>{c}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <Link
                      to={ind.path}
                      className="inline-flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-[#2563EB] text-white text-xs font-bold transition-colors"
                    >
                      <span>Explore Industry</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── SECTION 4: HOW PROFITMACHINES SUPPORTS DIFFERENT BUSINESS MODELS ── */}
      <section className="py-8 sm:py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-2">
              Connected Commercial Architecture
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading tracking-tight mb-2">
              How ProfitMachines Supports Different Business Models
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Eight interconnected revenue capabilities adapt to your industry’s buyer journey, contract structure, and operational maturity.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {capabilityPillars.map((pillar, idx) => (
              <Link
                key={idx}
                to={pillar.link}
                className="group p-4 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#2563EB] transition-all flex flex-col justify-between gap-2"
              >
                <div>
                  <h3 className="text-sm font-bold text-[#020617] group-hover:text-[#2563EB] transition-colors mb-1">
                    {pillar.name}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{pillar.summary}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2563EB]">
                  <span>View Offering</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 5: INDUSTRY TRANSFORMATION APPROACH ── */}
      <section className="py-8 sm:py-10 bg-[#020617] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#10B981] mb-2">
              Structured Transformation Flow
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-heading tracking-tight mb-2">
              A Practical Path From Diagnosis to Measurable Execution
            </h2>
            <p className="text-sm sm:text-base text-slate-300">
              Engagements are scoped to the specific commercial priorities and operational readiness of each organization rather than forcing a one-size-fits-all sequence.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {transformationSteps.map((st) => (
              <div key={st.step} className="p-4 rounded-xl bg-[#0F172A] border border-slate-800">
                <div className="text-xs font-mono font-bold text-[#10B981] mb-1.5">STAGE {st.step}</div>
                <h3 className="text-sm font-bold text-white mb-1">{st.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{st.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 6: CONNECTED CAPABILITY ECOSYSTEM ── */}
      <section className="py-8 sm:py-10 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1.5">
                Platform Ecosystem
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading tracking-tight">
                Connected Across the ProfitMachines Platform
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {[
              { title: 'ProfitMachines Offerings', desc: 'Eight modular revenue transformation offerings and 80 commercial capabilities.', path: '/offerings', icon: Layers },
              { title: 'AI-Native Sales', desc: 'Autonomous prospecting, deal execution, and customer growth systems.', path: '/ai-native-sales', icon: Zap },
              { title: 'Growth & Acceleration Science', desc: 'Quantitative diagnostics, proprietary growth models, and executive telemetry.', path: '/growth-science', icon: Eye },
              { title: 'Global Business Acceleration', desc: 'Cross-border market access, partner ecosystems, and global revenue engines.', path: '/global-scaling', icon: Globe },
              { title: 'Resources Hub', desc: 'Industry playbooks, functional guides, and commercial architecture briefs.', path: '/resources-hub', icon: BookOpen },
              { title: 'Case Studies', desc: 'Documented commercial transformation engagements across enterprise sectors.', path: '/case-studies', icon: ShieldCheck }
            ].map((eco) => {
              const Icon = eco.icon;
              return (
                <Link
                  key={eco.path}
                  to={eco.path}
                  className="group p-4 rounded-xl bg-slate-50 hover:bg-white border border-[#E2E8F0] hover:border-[#2563EB] transition-all flex items-start gap-3"
                >
                  <div className="w-9 h-9 rounded-lg bg-white border border-[#E2E8F0] text-[#2563EB] group-hover:bg-[#2563EB] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#020617] group-hover:text-[#2563EB] transition-colors">
                      {eco.title}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 leading-snug">{eco.desc}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── SECTION 7: INDUSTRY VERTICALS DIRECTORY (ALTERNATING TWO-COLUMN) ── */}
      <section id="industry-verticals" className="py-10 sm:py-12 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-3xl">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1.5">
              Industry Verticals Directory · 01–06
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading tracking-tight">
              Commercial Challenges, Context &amp; Offering Impacts by Vertical
            </h2>
            <p className="text-sm text-slate-600 mt-1.5">
              Examine how ProfitMachines addresses specific business situations, operational pain points, and measurable commercial outcomes across all six approved industry verticals.
            </p>
          </div>

          <div className="space-y-6">
            {industryVerticalDetails.map((vert, idx) => {
              const isReversed = idx % 2 === 1;
              return (
                <article
                  key={vert.id}
                  className="rounded-2xl bg-white border border-[#E2E8F0] p-6 sm:p-8 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
                >
                  {/* Industry Content Column */}
                  <div
                    className={`lg:col-span-6 space-y-4 ${
                      isReversed ? 'lg:order-2' : 'lg:order-1'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="px-2.5 py-1 rounded-md bg-[#020617] text-white font-mono text-xs font-bold">
                        {vert.num}
                      </span>
                      <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#2563EB]">
                        {vert.name}
                      </span>
                    </div>

                    <h3 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading leading-snug">
                      {vert.headline}
                    </h3>

                    <p className="text-sm text-slate-600 leading-relaxed">{vert.description}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                      <div className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0]">
                        <div className="text-[11px] font-mono font-bold uppercase text-[#020617] mb-2">
                          Business Situations
                        </div>
                        <ul className="space-y-1.5 text-xs text-slate-600">
                          {vert.situations.map((sit) => (
                            <li key={sit} className="flex items-start gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0 mt-1.5" />
                              <span>{sit}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200">
                        <div className="text-[11px] font-mono font-bold uppercase text-emerald-800 mb-2">
                          Business Benefits
                        </div>
                        <ul className="space-y-1.5 text-xs text-emerald-950">
                          {vert.benefits.map((ben) => (
                            <li key={ben} className="flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                              <span>{ben}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="pt-2">
                      <Link
                        to={vert.path}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#020617] hover:bg-[#2563EB] text-white text-xs font-bold transition-colors"
                      >
                        <span>Explore {vert.name}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Industry Context & Impact Panel */}
                  <div
                    className={`lg:col-span-6 rounded-2xl bg-[#020617] text-white p-5 sm:p-6 border border-slate-800 space-y-4 ${
                      isReversed ? 'lg:order-1' : 'lg:order-2'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                      <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#10B981]">
                        Industry Context &amp; Impact
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        Vertical {vert.num} · {vert.name}
                      </span>
                    </div>

                    <div>
                      <div className="text-[11px] font-mono font-bold uppercase text-amber-400 mb-2">
                        Industry-Specific Pain Points
                      </div>
                      <ul className="space-y-1.5 text-xs text-slate-300">
                        {vert.painPoints.map((pp) => (
                          <li key={pp} className="flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 mt-1.5" />
                            <span>{pp}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-3 border-t border-slate-800 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-bold uppercase text-blue-400">
                          Offering Impacts &amp; Measurement Focus
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          Key Performance Indicators
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {vert.offeringImpacts.map((imp) => (
                          <div
                            key={imp.kpiName}
                            className="p-3.5 rounded-xl bg-[#0F172A] border border-slate-800 space-y-1"
                          >
                            <div className="text-[10px] font-mono font-bold uppercase text-[#10B981]">
                              {imp.offering}
                            </div>
                            <div className="text-xs font-extrabold text-white">{imp.kpiName}</div>
                            <p className="text-[11px] text-slate-300 leading-relaxed">
                              {imp.kpiMeasure}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── SECTION 8: CONVERSION ── */}
      <section className="py-8 sm:py-10 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading tracking-tight mb-3">
            Find the Right Growth Opportunities for Your Business
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto mb-6">
            Explore the capabilities relevant to your business model and discover how ProfitMachines can help strengthen your commercial growth strategy.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href="#explore-industries"
              className="px-5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#2563EB] text-[#020617] text-sm font-bold transition-colors"
            >
              Explore Industries
            </a>
            <Link
              to="/offerings"
              className="px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-bold transition-colors"
            >
              Explore Offerings
            </Link>
            <Link
              to="/book-consultation"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold transition-colors shadow-md shadow-blue-600/20"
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

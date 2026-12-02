import {
  AlertTriangle,
  BarChart3,
  Clock,
  Compass,
  Eye,
  HeartPulse,
  Layers,
  Lock,
  Search,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Users,
  Workflow,
  Zap
} from 'lucide-react';

export interface HeroSignal {
  id: string;
  label: string;
  status: 'High Opportunity' | 'Medium Opportunity' | 'Needs Attention' | 'Requires Analysis';
  statusTone: string;
  summary: string;
  barPct: number;
  linkedOffering: string;
  linkedPath: string;
}

export const HERO_SIGNALS: HeroSignal[] = [
  {
    id: 'whitespace',
    label: 'Market Whitespace',
    status: 'High Opportunity',
    statusTone: 'bg-emerald-500/15 text-[#10B981] border-emerald-500/30',
    summary:
      'Underserved high-margin segments where existing ICP fit is strong but outbound coverage is low.',
    barPct: 86,
    linkedOffering: 'Profit Pool Discovery',
    linkedPath: '/offerings/profit-pool-discovery'
  },
  {
    id: 'profitability',
    label: 'Customer Profitability',
    status: 'Requires Analysis',
    statusTone: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    summary:
      'Cost-to-serve and unguided discounting often mask margin variance across customer cohorts.',
    barPct: 64,
    linkedOffering: 'Growth Intelligence',
    linkedPath: '/offerings/growth-intelligence'
  },
  {
    id: 'cross-sell',
    label: 'Cross-Sell Potential',
    status: 'Medium Opportunity',
    statusTone: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    summary:
      'Installed accounts adopting core workflows are candidates for adjacent module expansion.',
    barPct: 72,
    linkedOffering: 'Customer Growth',
    linkedPath: '/offerings/customer-success'
  },
  {
    id: 'demand',
    label: 'Demand Efficiency',
    status: 'Needs Attention',
    statusTone: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    summary:
      'Broad top-of-funnel volume generates low-intent leads that slow qualification.',
    barPct: 48,
    linkedOffering: 'Demand Engineering',
    linkedPath: '/offerings/demand-engineering'
  }
];

export const ECOSYSTEM_STAGES = [
  {
    step: '01',
    stage: 'Discover',
    offering: 'Profit Pool Discovery',
    path: '/offerings/profit-pool-discovery',
    summary: 'Identify high-margin segments, profit concentration, and competitive whitespace.'
  },
  {
    step: '02',
    stage: 'Generate',
    offering: 'Demand Engineering',
    path: '/offerings/demand-engineering',
    summary: 'Convert ICP focus and buyer intent into qualified pipeline.'
  },
  {
    step: '03',
    stage: 'Convert',
    offering: 'Sales Acceleration',
    path: '/offerings/sales-acceleration',
    summary: 'Remove deal friction, engage buying committees, and improve stage progression.'
  },
  {
    step: '04',
    stage: 'Connect',
    offering: 'Revenue Operations',
    path: '/offerings/revenue-operations',
    summary: 'Align marketing, sales, and customer workflows in one operational system.'
  },
  {
    step: '05',
    stage: 'Expand',
    offering: 'Customer Growth',
    path: '/offerings/customer-success',
    summary: 'Protect renewals early and capture cross-sell and expansion value.'
  }
];

export interface GrowthChallenge {
  id: string;
  label: string;
  icon: typeof AlertTriangle;
  issue: string;
  whyMatters: string;
  offering: string;
  path: string;
}

export const GROWTH_CHALLENGES: GrowthChallenge[] = [
  {
    id: 'pipeline',
    label: 'Not enough qualified pipeline.',
    icon: Zap,
    issue:
      'Outbound and inbound channels generate activity, but too few accounts match ICP readiness.',
    whyMatters:
      'Sales teams spend selling hours disqualifying poor-fit leads instead of advancing winnable deals.',
    offering: 'Demand Engineering',
    path: '/offerings/demand-engineering'
  },
  {
    id: 'cac',
    label: 'High customer acquisition cost.',
    icon: TrendingDown,
    issue: 'Acquisition spend spreads evenly across low-yield segments and channels.',
    whyMatters: 'Payback stretches out and growth consumes disproportionate capital.',
    offering: 'Profit Pool Discovery',
    path: '/offerings/profit-pool-discovery'
  },
  {
    id: 'conversion',
    label: 'Low conversion rates.',
    icon: BarChart3,
    issue: 'Leads and opportunities drop out between discovery and proposal.',
    whyMatters: 'Stage-level leaks compound into missed quarterly revenue targets.',
    offering: 'Sales Acceleration',
    path: '/offerings/sales-acceleration'
  },
  {
    id: 'cycle',
    label: 'Deals taking too long to close.',
    icon: Clock,
    issue: 'Single-threaded deals stall when finance, security, or procurement enter late.',
    whyMatters: 'Extended cycles delay cash collection and raise competitive risk.',
    offering: 'Sales Acceleration',
    path: '/offerings/sales-acceleration'
  },
  {
    id: 'visibility',
    label: 'Poor revenue visibility.',
    icon: Eye,
    issue: 'Marketing, sales, and CS track conflicting definitions in separate tools.',
    whyMatters: 'Leadership cannot trust forecast commits or isolate slippage early.',
    offering: 'Revenue Operations',
    path: '/offerings/revenue-operations'
  },
  {
    id: 'churn',
    label: 'Customer churn.',
    icon: HeartPulse,
    issue: 'Adoption decay and sponsor turnover go unnoticed until renewal windows open.',
    whyMatters: 'Losing existing ARR forces acquisition teams to run faster just to stay flat.',
    offering: 'Customer Growth',
    path: '/offerings/customer-success'
  },
  {
    id: 'expansion',
    label: 'Missed expansion opportunities.',
    icon: Users,
    issue: 'Account teams lack clear triggers to spot cross-sell and upgrade readiness.',
    whyMatters: 'Existing relationships represent the highest-margin growth lever.',
    offering: 'Customer Growth',
    path: '/offerings/customer-success'
  },
  {
    id: 'disconnected',
    label: 'Disconnected commercial operations.',
    icon: Workflow,
    issue: 'Strategy, territory planning, RevOps workflows, and AI tools operate in silos.',
    whyMatters: 'Execution friction slows GTM changes and weakens accountability.',
    offering: 'GTM Transformation',
    path: '/offerings/gtm-transformation'
  }
];

export interface OfferingModule {
  num: string;
  id: string;
  title: string;
  path: string;
  icon: typeof Search;
  question: string;
  problemSummary: string;
  imageSrc: string;
  imageAlt: string;
  focusAreas: string[];
  capabilities: { label: string; path: string }[];
  layoutVariant: 'featured-dark' | 'editorial-light' | 'compact-split' | 'wide-banner';
}

export const EIGHT_OFFERINGS: OfferingModule[] = [
  {
    num: '01',
    id: 'profit-pool-discovery',
    title: 'Profit Pool Discovery',
    path: '/offerings/profit-pool-discovery',
    icon: Search,
    question: 'Where is the strongest potential for profitable growth?',
    problemSummary:
      'Many organizations pursue broad revenue volume without visibility into which segments actually generate durable margin.',
    imageSrc: '/images/offerings/profit-pool-discovery.jpg',
    imageAlt:
      'Executive market intelligence room displaying 3D profit pool and market opportunity mapping',
    focusAreas: ['Market attractiveness', 'Profit concentration', 'Competitive whitespace'],
    capabilities: [
      {
        label: 'Market Opportunity Mapping',
        path: '/offerings/profit-pool-discovery#market-opportunity-mapping'
      },
      {
        label: 'Profit Pool Analysis',
        path: '/offerings/profit-pool-discovery#profit-pool-mapping'
      },
      {
        label: 'Market Whitespace Identification',
        path: '/offerings/profit-pool-discovery#market-whitespace'
      }
    ],
    layoutVariant: 'featured-dark'
  },
  {
    num: '02',
    id: 'demand-engineering',
    title: 'Demand Engineering',
    path: '/offerings/demand-engineering',
    icon: Zap,
    question: "Why isn't demand becoming enough qualified pipeline?",
    problemSummary:
      'Top-of-funnel activity often outpaces ICP readiness, leaving sales teams with low-intent leads instead of qualified pipeline.',
    imageSrc: '/images/offerings/demand-engineering.jpg',
    imageAlt:
      'Enterprise demand engineering environment showing connected digital signals and account intelligence',
    focusAreas: ['ICP alignment', 'Buyer intent', 'Lead qualification'],
    capabilities: [
      {
        label: 'Target Account Identification',
        path: '/offerings/demand-engineering#icp-target-account-engineering'
      },
      {
        label: 'Account-Based Demand Generation',
        path: '/offerings/demand-engineering#account-based-marketing'
      },
      {
        label: 'Buyer Intent & Lead Scoring',
        path: '/offerings/demand-engineering#buyer-intent-lead-scoring'
      }
    ],
    layoutVariant: 'editorial-light'
  },
  {
    num: '03',
    id: 'sales-acceleration',
    title: 'Sales Acceleration',
    path: '/offerings/sales-acceleration',
    icon: TrendingUp,
    question: 'Where are deals losing momentum?',
    problemSummary:
      'Complex enterprise opportunities stall when buying-committee alignment, stage progression, and deal risks go unseen.',
    imageSrc: '/images/offerings/sales-acceleration.jpg',
    imageAlt:
      'Modern sales command center displaying pipeline progression and deal velocity telemetry',
    focusAreas: ['Pipeline stages', 'Deal slippage', 'Forecast visibility'],
    capabilities: [
      {
        label: 'Opportunity & Deal Progression',
        path: '/offerings/sales-acceleration#opportunity-deal-intelligence'
      },
      {
        label: 'Buying Committee Engagement',
        path: '/offerings/sales-acceleration#buying-committee-engagement'
      },
      {
        label: 'Sales Velocity Optimization',
        path: '/offerings/sales-acceleration#sales-velocity-optimization'
      }
    ],
    layoutVariant: 'compact-split'
  },
  {
    num: '04',
    id: 'revenue-operations',
    title: 'Revenue Operations',
    path: '/offerings/revenue-operations',
    icon: Workflow,
    question: 'Where is revenue execution breaking down?',
    problemSummary:
      'Disconnected CRM workflows and inconsistent handoffs between marketing, sales, and customer teams distort forecasting.',
    imageSrc: '/images/offerings/revenue-operations.jpg',
    imageAlt:
      'Enterprise operations workspace showing connected CRM systems and revenue workflows',
    focusAreas: ['Marketing & sales operations', 'CRM workflows', 'Operational handoffs'],
    capabilities: [
      {
        label: 'Revenue Process Architecture',
        path: '/offerings/revenue-operations#revenue-process-architecture'
      },
      {
        label: 'CRM & Data Workflow Alignment',
        path: '/offerings/revenue-operations#crm-data-workflow'
      },
      {
        label: 'Forecast Governance',
        path: '/offerings/revenue-operations#forecast-governance'
      }
    ],
    layoutVariant: 'compact-split'
  },
  {
    num: '05',
    id: 'customer-growth',
    title: 'Customer Growth',
    path: '/offerings/customer-success',
    icon: HeartPulse,
    question: 'Where can existing customer relationships create more value?',
    problemSummary:
      'Without structured health sensing and expansion triggers, retention risks surface late and cross-sell potential stays untapped.',
    imageSrc: '/images/offerings/customer-growth.jpg',
    imageAlt:
      'Customer lifecycle and relationship analytics environment tracking account health and expansion',
    focusAreas: ['Customer health', 'Retention & cohorts', 'Cross-sell & upsell'],
    capabilities: [
      {
        label: 'Customer Health & Risk Sensing',
        path: '/offerings/customer-success#customer-health-risk-sensing'
      },
      {
        label: 'Expansion & Cross-Sell Engine',
        path: '/offerings/customer-success#expansion-cross-sell'
      },
      {
        label: 'Renewal Governance',
        path: '/offerings/customer-success#renewal-governance'
      }
    ],
    layoutVariant: 'editorial-light'
  },
  {
    num: '06',
    id: 'gtm-transformation',
    title: 'GTM Transformation',
    path: '/offerings/gtm-transformation',
    icon: Compass,
    question: 'How should the business organise go-to-market execution?',
    problemSummary:
      'Scaling into new markets or segments breaks down when territory capacity, channel models, and commercial teams are misaligned.',
    imageSrc: '/images/offerings/gtm-transformation.jpg',
    imageAlt:
      'Global business strategy environment displaying international go-to-market coverage',
    focusAreas: ['Market entry', 'Territory planning', 'Partner ecosystems'],
    capabilities: [
      {
        label: 'GTM Operating Model Design',
        path: '/offerings/gtm-transformation#gtm-operating-model'
      },
      {
        label: 'Territory & Capacity Planning',
        path: '/offerings/gtm-transformation#territory-capacity-planning'
      },
      {
        label: 'Channel & Partner Strategy',
        path: '/offerings/gtm-transformation#channel-partner-strategy'
      }
    ],
    layoutVariant: 'compact-split'
  },
  {
    num: '07',
    id: 'growth-intelligence',
    title: 'Growth Intelligence',
    path: '/offerings/growth-intelligence',
    icon: Eye,
    question: 'Which business decisions can create the strongest growth impact?',
    problemSummary:
      'Executives need clarity on which revenue drivers, pricing levers, and unit economics tradeoffs move the business forward.',
    imageSrc: '/images/offerings/growth-intelligence.jpg',
    imageAlt:
      'Executive business analytics environment showing revenue driver and margin intelligence',
    focusAreas: ['Revenue drivers', 'Unit economics', 'Scenario planning'],
    capabilities: [
      {
        label: 'Revenue Driver Modeling',
        path: '/offerings/growth-intelligence#revenue-driver-modeling'
      },
      {
        label: 'Unit Economics & Margin Analysis',
        path: '/offerings/growth-intelligence#unit-economics-analysis'
      },
      {
        label: 'Executive Scenario Planning',
        path: '/offerings/growth-intelligence#executive-scenario-planning'
      }
    ],
    layoutVariant: 'compact-split'
  },
  {
    num: '08',
    id: 'ai-trust-governance',
    title: 'AI Trust & Governance',
    path: '/offerings/ai-trust-governance',
    icon: ShieldCheck,
    question: 'How can an organisation adopt AI responsibly and confidently?',
    problemSummary:
      'Commercial AI fails in enterprise environments when policy boundaries, access permissions, and human oversight are missing.',
    imageSrc: '/images/offerings/ai-trust-governance.jpg',
    imageAlt:
      'Enterprise technology governance infrastructure representing AI oversight, access control, and auditability',
    focusAreas: ['AI policy controls', 'Access permissions', 'Auditability'],
    capabilities: [
      {
        label: 'AI Risk & Policy Controls',
        path: '/offerings/ai-trust-governance#ai-risk-policy-controls'
      },
      {
        label: 'Human-in-the-Loop Approvals',
        path: '/offerings/ai-trust-governance#human-in-the-loop'
      },
      {
        label: 'Compliance & Audit Telemetry',
        path: '/offerings/ai-trust-governance#compliance-audit-telemetry'
      }
    ],
    layoutVariant: 'wide-banner'
  }
];

export const CORE_ARCH_FLOW = [
  {
    num: '01',
    title: 'Profit Pool Discovery',
    path: '/offerings/profit-pool-discovery',
    role: 'Market & Margin Focus'
  },
  {
    num: '02',
    title: 'Demand Engineering',
    path: '/offerings/demand-engineering',
    role: 'Qualified Pipeline'
  },
  {
    num: '03',
    title: 'Sales Acceleration',
    path: '/offerings/sales-acceleration',
    role: 'Deal Conversion'
  },
  {
    num: '04',
    title: 'Revenue Operations',
    path: '/offerings/revenue-operations',
    role: 'System Alignment'
  },
  {
    num: '05',
    title: 'Customer Growth',
    path: '/offerings/customer-success',
    role: 'Retention & Expansion'
  }
];

export const EXECUTION_STAGES = [
  {
    num: '01',
    title: 'Discover',
    short: 'Identify opportunities and constraints.',
    detail: 'Locate high-margin market whitespace and pinpoint where revenue momentum stalls.'
  },
  {
    num: '02',
    title: 'Diagnose',
    short: 'Understand performance and root causes.',
    detail: 'Separate surface symptoms from underlying ICP, pipeline, and handoff breakdowns.'
  },
  {
    num: '03',
    title: 'Design',
    short: 'Build growth and revenue architecture.',
    detail: 'Connect commercial targeting, CRM workflows, and AI governance boundaries.'
  },
  {
    num: '04',
    title: 'Activate',
    short: 'Execute strategies and workflows.',
    detail: 'Deploy coordinated demand, sales acceleration, and customer expansion plays.'
  },
  {
    num: '05',
    title: 'Measure',
    short: 'Evaluate performance and refine decisions.',
    detail: 'Review commercial indicators with leadership to guide ongoing resource allocation.'
  }
];

export interface ExecutiveKpiArea {
  code: string;
  name: string;
  value: string;
  label: string;
  description: string;
  cardBg: string;
  cardBorder: string;
  valueColor: string;
  badgeClasses: string;
  accentBar: string;
  barPct: number;
}

export const EXECUTIVE_KPI_AREAS: ExecutiveKpiArea[] = [
  {
    code: 'KPI 01',
    name: 'Pipeline Velocity',
    value: '72%',
    label: 'Illustrative performance indicator.',
    description: 'Measures how efficiently opportunities progress to revenue.',
    cardBg: 'bg-white',
    cardBorder: 'border-[#E2E8F0] border-t-2 border-t-[#2563EB]',
    valueColor: 'text-[#2563EB]',
    badgeClasses: 'bg-blue-50 text-[#2563EB] border-blue-200',
    accentBar: 'bg-[#2563EB]',
    barPct: 72
  },
  {
    code: 'KPI 02',
    name: 'Net Revenue Retention (NRR)',
    value: '112%',
    label: 'Illustrative performance indicator.',
    description: 'Shows revenue retained and expanded from existing customers.',
    cardBg: 'bg-white',
    cardBorder: 'border-[#E2E8F0] border-t-2 border-t-[#10B981]',
    valueColor: 'text-[#059669]',
    badgeClasses: 'bg-emerald-50 text-[#059669] border-emerald-200',
    accentBar: 'bg-[#10B981]',
    barPct: 84
  },
  {
    code: 'KPI 03',
    name: 'CAC Payback Period',
    value: '9.5 months',
    label: 'Illustrative performance indicator.',
    description: 'Shows the time taken to recover customer acquisition costs.',
    cardBg: 'bg-white',
    cardBorder: 'border-[#E2E8F0] border-t-2 border-t-[#0F172A]',
    valueColor: 'text-[#020617]',
    badgeClasses: 'bg-slate-100 text-[#0F172A] border-slate-200',
    accentBar: 'bg-[#0F172A]',
    barPct: 62
  },
  {
    code: 'KPI 04',
    name: 'Forecast Variance',
    value: '8%',
    label: 'Illustrative performance indicator.',
    description: 'Shows the difference between forecast and realised revenue.',
    cardBg: 'bg-white',
    cardBorder: 'border-[#E2E8F0] border-t-2 border-t-amber-500',
    valueColor: 'text-amber-600',
    badgeClasses: 'bg-amber-50 text-amber-700 border-amber-200',
    accentBar: 'bg-amber-500',
    barPct: 24
  }
];

export const BUSINESS_MODELS = [
  {
    title: 'B2B Businesses',
    path: '/industries/b2b',
    focus: 'Multi-stakeholder pipeline, account targeting, and commercial handoff discipline.'
  },
  {
    title: 'Enterprise',
    path: '/industries/enterprise',
    focus: 'Complex buying committees, territory architecture, and governed AI adoption.'
  },
  {
    title: 'SaaS & Recurring',
    path: '/industries/saas',
    focus: 'Net revenue retention, CAC payback discipline, and lifecycle expansion.'
  },
  {
    title: 'Mid-Market',
    path: '/industries/midmarket',
    focus: 'Scalable demand generation, repeatable sales velocity, and unified RevOps.'
  },
  {
    title: 'B2C & Consumer',
    path: '/industries/b2c',
    focus: 'Cohort profitability, margin concentration, and retention economics.'
  },
  {
    title: 'Startups',
    path: '/industries/startups',
    focus: 'ICP clarity, capital-efficient pipeline, and repeatable go-to-market foundations.'
  }
];

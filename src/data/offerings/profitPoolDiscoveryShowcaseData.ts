export interface SnapshotKpi {
  code: string;
  name: string;
  value: string;
  explanation: string;
  cardBorder: string;
  valueColor: string;
  accentBar: string;
  barPct: number;
}

export const HERO_SNAPSHOT_KPIS: SnapshotKpi[] = [
  {
    code: 'KPI 01',
    name: 'Addressable Accounts',
    value: '12,000',
    explanation: 'Illustrative account universe identified for market assessment.',
    cardBorder: 'border-[#E2E8F0] border-t-2 border-t-[#2563EB]',
    valueColor: 'text-[#2563EB]',
    accentBar: 'bg-[#2563EB]',
    barPct: 78
  },
  {
    code: 'KPI 02',
    name: 'ICP Fit Indicator',
    value: '68%',
    explanation: 'Illustrative proportion of accounts matching selected customer-fit criteria.',
    cardBorder: 'border-[#E2E8F0] border-t-2 border-t-[#2563EB]',
    valueColor: 'text-[#2563EB]',
    accentBar: 'bg-[#2563EB]',
    barPct: 68
  },
  {
    code: 'KPI 03',
    name: 'Priority Segments',
    value: '24',
    explanation: 'Illustrative number of market segments prioritised for further evaluation.',
    cardBorder: 'border-[#E2E8F0] border-t-2 border-t-[#0F172A]',
    valueColor: 'text-[#020617]',
    accentBar: 'bg-[#0F172A]',
    barPct: 60
  },
  {
    code: 'KPI 04',
    name: 'Opportunity Index',
    value: '3.2×',
    explanation: 'Illustrative opportunity prioritisation indicator.',
    cardBorder: 'border-[#E2E8F0] border-t-2 border-t-[#2563EB]',
    valueColor: 'text-[#2563EB]',
    accentBar: 'bg-[#2563EB]',
    barPct: 82
  }
];

export interface CapabilityShowcaseExtension {
  id: string;
  num: string;
  businessQuestion: string;
  imageSrc: string;
  imageAlt: string;
  kpis: { name: string; value: string; explanation: string }[];
}

export const CAPABILITY_EXTENSIONS: Record<string, CapabilityShowcaseExtension> = {
  'market-opportunity-mapping': {
    id: 'market-opportunity-mapping',
    num: '01',
    businessQuestion: 'Where are the most attractive markets and customer opportunities?',
    imageSrc: '/images/offerings/profit-pool-discovery.jpg',
    imageAlt: 'Regional market opportunity map and executive market intelligence boardroom',
    kpis: [
      {
        name: 'Addressable Account Density',
        value: '68%',
        explanation: 'Illustrative share of territory accounts meeting core accessibility criteria.'
      },
      {
        name: 'Priority Market Clusters',
        value: '14',
        explanation: 'Illustrative regional and vertical clusters ranked for commercial entry.'
      }
    ]
  },
  'market-whitespace': {
    id: 'market-whitespace',
    num: '02',
    businessQuestion: 'Which underserved segments and coverage gaps offer uncontested potential?',
    imageSrc: '/images/growth-science/revenue-potential-discovery.jpg',
    imageAlt: 'Competitor coverage heatmap identifying underserved market whitespace clusters',
    kpis: [
      {
        name: 'Underserved Segment Gap',
        value: 'High',
        explanation: 'Illustrative unmet demand intensity where incumbent coverage is sparse.'
      },
      {
        name: 'Whitespace Clusters',
        value: '9',
        explanation: 'Illustrative adjacent workflow cohorts with low competitive saturation.'
      }
    ]
  },
  'customer-segmentation': {
    id: 'customer-segmentation',
    num: '03',
    businessQuestion: 'Which buyer segments combine strong economic fit with fast procurement velocity?',
    imageSrc: '/images/offerings/demand-engineering.jpg',
    imageAlt: 'Customer segment comparison matrix and operational targeting dashboard',
    kpis: [
      {
        name: 'Priority Segment Tiers',
        value: '4 Tiers',
        explanation: 'Illustrative operational segmentation across enterprise and mid-market cohorts.'
      },
      {
        name: 'Segment Fit Alignment',
        value: '81%',
        explanation: 'Illustrative alignment between target messaging and buyer procurement dynamics.'
      }
    ]
  },
  'profit-pool-mapping': {
    id: 'profit-pool-mapping',
    num: '04',
    businessQuestion: 'Where do gross margin and true economic profit concentrate across your market?',
    imageSrc: '/images/growth-science/value-capture-engineering.jpg',
    imageAlt: 'Enterprise profit concentration and margin waterfall intelligence dashboard',
    kpis: [
      {
        name: 'Top-Tier Profit Concentration',
        value: '74%',
        explanation: 'Illustrative share of contribution margin concentrated in priority cohorts.'
      },
      {
        name: 'Cost-to-Serve Variance',
        value: '2.4×',
        explanation: 'Illustrative spread between low-friction and high-overhead customer segments.'
      }
    ]
  },
  'buyer-intent-intelligence': {
    id: 'buyer-intent-intelligence',
    num: '05',
    businessQuestion: 'Which target accounts are showing active buying readiness right now?',
    imageSrc: '/images/demand-pulse-dashboard.png',
    imageAlt: 'Buyer intent intelligence dashboard showing active account engagement signals',
    kpis: [
      {
        name: 'Active Intent Accounts',
        value: '185',
        explanation: 'Illustrative accounts exhibiting multi-source category evaluation signals.'
      },
      {
        name: 'Sales Acceptance Readiness',
        value: '76%',
        explanation: 'Illustrative proportion of intent-qualified alerts meeting outreach thresholds.'
      }
    ]
  },
  'demand-forecasting': {
    id: 'demand-forecasting',
    num: '06',
    businessQuestion: 'How will market demand and pipeline velocity evolve over upcoming quarters?',
    imageSrc: '/images/growth-science/revenue-intelligence.jpg',
    imageAlt: 'Demand trend visualization and probabilistic planning dashboard',
    kpis: [
      {
        name: 'Planning Confidence Band',
        value: 'P50 / P90',
        explanation: 'Illustrative scenario envelopes used to evaluate demand capacity.'
      },
      {
        name: 'Forecast Stability Indicator',
        value: '92%',
        explanation: 'Illustrative indicator of stage-transition consistency across planning cycles.'
      }
    ]
  },
  'icp-discovery': {
    id: 'icp-discovery',
    num: '07',
    businessQuestion: 'What exact firmographic and technographic traits define your best customers?',
    imageSrc: '/images/hero-data-intelligence.png',
    imageAlt: 'ICP account-fit dashboard and multi-signal qualification intelligence',
    kpis: [
      {
        name: 'Tier-1 ICP Match',
        value: '68%',
        explanation: 'Illustrative share of active pipeline matching validated ICP criteria.'
      },
      {
        name: 'Velocity Advantage',
        value: '3.2×',
        explanation: 'Illustrative cycle-speed difference between Tier-1 ICP and non-ICP cohorts.'
      }
    ]
  },
  'buying-committee-intelligence': {
    id: 'buying-committee-intelligence',
    num: '08',
    businessQuestion: 'Who holds approval authority, technical veto power, and budget influence?',
    imageSrc: '/images/offerings/gtm-transformation.jpg',
    imageAlt: 'Stakeholder relationship map and enterprise buying committee topology',
    kpis: [
      {
        name: 'Core Buying Roles Mapped',
        value: '5 Roles',
        explanation: 'Economic Buyer, Champion, Technical Evaluator, Security Gate, Procurement.'
      },
      {
        name: 'Multi-Threading Coverage',
        value: '4 / 5',
        explanation: 'Illustrative target stakeholder engagement depth before proposal stage.'
      }
    ]
  },
  'value-pool-roi-modeling': {
    id: 'value-pool-roi-modeling',
    num: '09',
    businessQuestion: 'How large is the commercial opportunity and what investment scenarios make sense?',
    imageSrc: '/images/outcomes-metrics.png',
    imageAlt: 'Executive opportunity scenario dashboard comparing investment and payback horizons',
    kpis: [
      {
        name: 'Scenario Tiers Modeled',
        value: '3 Cases',
        explanation: 'Conservative, Base, and Upside commercial opportunity scenarios.'
      },
      {
        name: 'Illustrative Payback Window',
        value: '9.5 mos',
        explanation: 'Illustrative horizon for evaluating capital recovery assumptions.'
      }
    ]
  },
  'competitive-intelligence-pmf': {
    id: 'competitive-intelligence-pmf',
    num: '10',
    businessQuestion: 'Where can you differentiate clearly against entrenched competitors?',
    imageSrc: '/images/growth-science/executive-command-center.jpg',
    imageAlt: 'Competitive positioning matrix and market fit comparison workspace',
    kpis: [
      {
        name: 'Differentiation Dimensions',
        value: '6 Axes',
        explanation: 'Architecture, TCO transparency, time-to-value, governance, support, fit.'
      },
      {
        name: 'Positioning Clarity',
        value: 'Strong',
        explanation: 'Illustrative assessment of defensible value separation from incumbents.'
      }
    ]
  }
};

export const DISCOVERY_PROCESS_STAGES = [
  {
    num: '01',
    title: 'Discover',
    summary: 'Map addressable markets, profit pools, and underserved whitespace.'
  },
  {
    num: '02',
    title: 'Assess',
    summary: 'Evaluate segment economics, cost-to-serve, and buyer readiness.'
  },
  {
    num: '03',
    title: 'Prioritise',
    summary: 'Rank target cohorts by margin concentration and commercial accessibility.'
  },
  {
    num: '04',
    title: 'Validate',
    summary: 'Align ICP criteria, buying committee roles, and scenario assumptions.'
  },
  {
    num: '05',
    title: 'Activate',
    summary: 'Route prioritized segments into Demand Engineering and Sales Acceleration.'
  }
];

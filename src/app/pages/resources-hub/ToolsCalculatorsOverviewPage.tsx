import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bot,
  Calculator,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileSpreadsheet,
  Gauge,
  Layers,
  Lock,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

const CUSTOMER_APP_URL =
  (import.meta as any).env?.VITE_CUSTOMER_APP_URL || 'https://profit-max-customer.vercel.app';
const TOOLS_APP_URL = `${CUSTOMER_APP_URL.replace(/\/+$/, '')}/tools`;

interface ToolProductCard {
  id: string;
  code: string;
  name: string;
  category: 'Business Calculators' | 'AI Sales & GTM Diagnostics' | 'Frameworks & Automation Hubs';
  explanation: string;
  problemAddressed: string;
  intendedUser: string;
  mainCapability: string;
  accessLabel: 'Tools Permission Required' | 'Public Resources Hub';
  ctaHref: string;
  isExternal: boolean;
}

const VERIFIED_TOOLS_CATALOG: ToolProductCard[] = [
  {
    id: 'tool-01',
    code: 'TOOL 01',
    name: 'Revenue Calculator',
    category: 'Business Calculators',
    explanation:
      'Models monthly and annualized recurring revenue capacity across active pipeline volume, win rates, and average contract value.',
    problemAddressed: 'Disconnected revenue targets that ignore pipeline throughput and deal economics.',
    intendedUser: 'CROs, Founders, VP of Sales, RevOps Leads',
    mainCapability: 'Interactive revenue projection with scenario sensitivity and document upload support.',
    accessLabel: 'Tools Permission Required',
    ctaHref: TOOLS_APP_URL,
    isExternal: true,
  },
  {
    id: 'tool-02',
    code: 'TOOL 02',
    name: 'Sales Velocity Calculator',
    category: 'Business Calculators',
    explanation:
      'Quantifies daily and quarterly revenue generation speed using qualified opportunities, ACV, conversion rate, and cycle duration.',
    problemAddressed: 'Slowing pipeline velocity and hidden deal stagnation across enterprise stages.',
    intendedUser: 'VP of Sales, Sales Directors, Revenue Operations',
    mainCapability: 'Instant bottleneck isolation across deal size, win rate, and cycle length.',
    accessLabel: 'Tools Permission Required',
    ctaHref: TOOLS_APP_URL,
    isExternal: true,
  },
  {
    id: 'tool-03',
    code: 'TOOL 03',
    name: 'CAC / LTV Calculator',
    category: 'Business Calculators',
    explanation:
      'Evaluates customer acquisition cost, lifetime value, LTV:CAC efficiency ratio, and payback period in months.',
    problemAddressed: 'Unsustainable acquisition spend and unmonitored unit-economics compression.',
    intendedUser: 'CFOs, Founders, Head of Marketing, Growth Leads',
    mainCapability: 'Unit economics health scoring with payback horizon modeling.',
    accessLabel: 'Tools Permission Required',
    ctaHref: TOOLS_APP_URL,
    isExternal: true,
  },
  {
    id: 'tool-04',
    code: 'TOOL 04',
    name: 'ROI Calculator',
    category: 'Business Calculators',
    explanation:
      'Projects net commercial return, payback window, and productivity lift from GTM and AI sales transformation investments.',
    problemAddressed: 'Inability to build CFO-ready business cases for commercial tooling and process change.',
    intendedUser: 'Managing Directors, CROs, Business Development Directors',
    mainCapability: 'Cost-benefit modeling across rep capacity, conversion lift, and implementation cost.',
    accessLabel: 'Tools Permission Required',
    ctaHref: TOOLS_APP_URL,
    isExternal: true,
  },
  {
    id: 'tool-05',
    code: 'TOOL 05',
    name: 'AI Readiness Assessment (6 Dimensions)',
    category: 'AI Sales & GTM Diagnostics',
    explanation:
      'Benchmarks commercial data hygiene, workflow automation, AI governance, and team readiness across 6 operational pillars.',
    problemAddressed: 'Deploying AI tools onto fragmented CRM data and undocumented sales workflows.',
    intendedUser: 'Chief Growth Officers, RevOps Leaders, IT/Sales Ops',
    mainCapability: '6-dimension maturity scoring with prioritized readiness gaps.',
    accessLabel: 'Tools Permission Required',
    ctaHref: TOOLS_APP_URL,
    isExternal: true,
  },
  {
    id: 'tool-06',
    code: 'TOOL 06',
    name: 'Automation Readiness Assessment (7 Dimensions)',
    category: 'AI Sales & GTM Diagnostics',
    explanation:
      'Audits lead routing, CRM synchronization, outreach orchestration, and handoff reliability across 7 revenue workflow dimensions.',
    problemAddressed: 'Manual rep busywork and broken marketing-to-sales handoffs.',
    intendedUser: 'RevOps Managers, Head of Marketing, Sales Operations',
    mainCapability: '7-dimension automation gap profile and sequence prioritization.',
    accessLabel: 'Tools Permission Required',
    ctaHref: TOOLS_APP_URL,
    isExternal: true,
  },
  {
    id: 'tool-07',
    code: 'TOOL 07',
    name: 'Lean Waste Assessment',
    category: 'AI Sales & GTM Diagnostics',
    explanation:
      'Identifies non-revenue-generating selling friction, duplicated CRM entry, and approval delays across the sales cycle.',
    problemAddressed: 'Low active selling time and administrative drag reducing quota attainment.',
    intendedUser: 'Sales Directors, VP of Sales, Commercial Ops',
    mainCapability: 'Operational waste quantification and capacity recovery estimates.',
    accessLabel: 'Tools Permission Required',
    ctaHref: TOOLS_APP_URL,
    isExternal: true,
  },
  {
    id: 'tool-08',
    code: 'TOOL 08',
    name: 'Sales Process Automation (8 Dimensions)',
    category: 'AI Sales & GTM Diagnostics',
    explanation:
      'Evaluates end-to-end pipeline automation coverage from prospect capture through forecasting and renewal workflows.',
    problemAddressed: 'Inconsistent execution across stages and manual forecast rollups.',
    intendedUser: 'CROs, Sales Enablement, Revenue Operations',
    mainCapability: '8-dimension stage-by-stage automation coverage scoring.',
    accessLabel: 'Tools Permission Required',
    ctaHref: TOOLS_APP_URL,
    isExternal: true,
  },
  {
    id: 'tool-09',
    code: 'TOOL 09',
    name: 'GTM Maturity Assessment (10 Dimensions)',
    category: 'AI Sales & GTM Diagnostics',
    explanation:
      'Comprehensive 10-dimension diagnostic spanning ICP clarity, demand generation, sales execution, pricing, and NRR retention.',
    problemAddressed: 'Growth plateaus caused by misaligned GTM functions and scaling bottlenecks.',
    intendedUser: 'CEOs, Founders, Chief Revenue Officers, Board Advisors',
    mainCapability: '10-pillar GTM maturity index with executive benchmark readout.',
    accessLabel: 'Tools Permission Required',
    ctaHref: TOOLS_APP_URL,
    isExternal: true,
  },
  {
    id: 'hub-agents',
    code: 'RESOURCE HUB',
    name: 'AI Agentic Automation & Sales Kits Overview',
    category: 'Frameworks & Automation Hubs',
    explanation:
      'Public reference architecture for autonomous sales agents, GTM templates, and operational playbooks.',
    problemAddressed: 'Lack of structured blueprints before configuring AI sales workflows.',
    intendedUser: 'GTM Architects, Sales Leaders, Marketing Ops',
    mainCapability: 'Reference playbooks and architecture guides in the Resources Hub.',
    accessLabel: 'Public Resources Hub',
    ctaHref: '/resources-hub/ai-agentic-automation',
    isExternal: false,
  },
  {
    id: 'hub-frameworks',
    code: 'RESOURCE HUB',
    name: 'GTM Frameworks, Templates & Sales Kits',
    category: 'Frameworks & Automation Hubs',
    explanation:
      'Downloadable-ready operational frameworks, revenue checklists, and structured sales execution templates.',
    problemAddressed: 'Ad-hoc sales playbooks and inconsistent qualification discipline.',
    intendedUser: 'Founders, Sales Directors, Enablement Leads',
    mainCapability: 'Structured GTM frameworks and stage-gate reference templates.',
    accessLabel: 'Public Resources Hub',
    ctaHref: '/resources-hub/frameworks-templates',
    isExternal: false,
  },
];

const CATEGORIES = [
  'All',
  'Business Calculators',
  'AI Sales & GTM Diagnostics',
  'Frameworks & Automation Hubs',
] as const;

export default function ToolsCalculatorsOverviewPage() {
  const [selectedCategory, setSelectedCategory] = useState<(typeof CATEGORIES)[number]>('All');

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'Tools & Calculators Platform | ProfitMachines';
  }, []);

  const visibleTools = VERIFIED_TOOLS_CATALOG.filter((tool) =>
    selectedCategory === 'All' ? true : tool.category === selectedCategory
  );

  return (
    <div className="min-h-screen bg-slate-50 text-[#020617]">
      {/* Hero Banner */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-semibold">
                <Calculator className="w-3.5 h-3.5" />
                ProfitMachines Tools Platform
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#020617] leading-tight">
                Interactive Revenue Calculators &amp; AI Sales Diagnostics
              </h1>
              <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
                Purpose-built commercial tools to model pipeline velocity, unit economics, ROI, AI readiness, and GTM maturity—backed by private document uploads and workspace history in the independent ProfitMachines Tools application.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={TOOLS_APP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  Explore All Tools
                  <ExternalLink className="w-4 h-4" />
                </a>
                <Link
                  to="/sign-in"
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors"
                >
                  Sign In for Access
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Compact Product Snapshot */}
            <div className="lg:col-span-5">
              <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 shadow-lg space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-blue-400 font-semibold">
                      Tools Application Overview
                    </div>
                    <div className="text-sm font-bold mt-0.5">profit-max-customer.vercel.app/tools</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold">
                    9 Live Suites
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-slate-800/70 p-3 border border-slate-700/70">
                    <div className="text-slate-400">Business Calculators</div>
                    <div className="text-lg font-bold mt-0.5">4 Suites</div>
                    <div className="text-[11px] text-emerald-400 mt-0.5">Revenue · Velocity · CAC/LTV · ROI</div>
                  </div>
                  <div className="rounded-lg bg-slate-800/70 p-3 border border-slate-700/70">
                    <div className="text-slate-400">Diagnostic Assessments</div>
                    <div className="text-lg font-bold mt-0.5">5 Suites</div>
                    <div className="text-[11px] text-blue-400 mt-0.5">AI · Automation · Waste · GTM</div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-blue-400" />
                    Central Identity &amp; Role-Gated Access
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Private Doc Uploads
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Catalog */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
          <div>
            <h2 className="text-base font-bold text-[#020617]">Verified Tools &amp; Diagnostic Inventory</h2>
            <p className="text-xs text-slate-500">
              Select a category to inspect capabilities, target users, and access requirements.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleTools.map((tool) => (
            <div
              key={tool.id}
              className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between hover:border-blue-300 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-bold text-[#2563EB] bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    {tool.code}
                  </span>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                      tool.accessLabel === 'Tools Permission Required'
                        ? 'bg-slate-100 text-slate-700 border-slate-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {tool.accessLabel}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-[#020617]">{tool.name}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{tool.explanation}</p>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <span className="font-semibold text-slate-800">Business Problem: </span>
                    <span className="text-slate-600">{tool.problemAddressed}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">Intended User: </span>
                    <span className="text-slate-600">{tool.intendedUser}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">Main Capability: </span>
                    <span className="text-slate-600">{tool.mainCapability}</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">{tool.category}</span>
                {tool.isExternal ? (
                  <a
                    href={tool.ctaHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    Explore Tool
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <Link
                    to={tool.ctaHref}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    Explore Tool
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[#020617]">
              Ready to run live calculations in the ProfitMachines Tools Application?
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Sign in with your verified business account and assigned Tools permission to launch all 9 calculators and diagnostics.
            </p>
          </div>
          <a
            href={TOOLS_APP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold shrink-0"
          >
            Explore All Tools
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>
    </div>
  );
}

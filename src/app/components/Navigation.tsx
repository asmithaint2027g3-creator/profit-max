import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
    Menu, X, ChevronRight, ChevronDown, Search, ArrowRight, ArrowUpRight, AlertCircle,
    Compass, Building2, Zap, Handshake, Rocket, BrainCircuit, TrendingUp, Globe,
    ShieldCheck, Layers, Cpu, DollarSign, Target, Sparkles, UserCheck, Sliders,
    Briefcase, ShoppingBag, Bot, Users, Activity, FileText, Lock, Coins,
    Network, Clock, BookOpen, HelpCircle, Landmark, HeartPulse, GraduationCap,
    Lightbulb, Shield, BarChart3, CheckCircle2, Phone, Radio, Factory, Server, Box, Scale,
    Flame, Store, Building, Cloud, HeartHandshake, Radar, LineChart, RefreshCw,
    Percent, GitMerge, Award, Workflow, Gauge, Calculator, LogIn, LogOut, User,
    AlertTriangle, Mail, MessageSquare, FolderGit2, Database, Eye
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

import {
    offeringsArchitecture,
    industriesArchitecture,
    OfferingCategoryDetail,
    OfferingCapabilityItem,
    IndustryCategoryDetail,
    IndustryCapabilityItem
} from '../../data/navigationArchitecture';
import { RESOURCES_HUB_CATEGORIES } from '../../data/resourcesHubData';
import { RESOURCES_MAIN_MENUS } from '../../data/resourcesNavigationData';

export { offeringsArchitecture, industriesArchitecture };
export type { OfferingCategoryDetail, OfferingCapabilityItem, IndustryCategoryDetail, IndustryCapabilityItem };


// ── Types for Navigation & Mega-Menu ──
interface NavCard {
    title: string;
    description: string;
    path: string;
    badge?: string;
    icon: any;
    tags?: string[];
}

interface NavColumn {
    header: string;
    badge?: string;
    icon?: any;
    cards: NavCard[];
}

interface NavCategory {
    id: string;
    title: string;
    desc: string;
    path: string;
    badge?: string;
    icon: any;
    columns: NavColumn[];
}

interface MainMenuItem {
    id: string;
    name: string;
    shortName?: string;
    path: string;
    icon: any;
    summary: string;
    badge: string;
    categories: NavCategory[];
}


// ── TEMPLATE A: FEATURED PLATFORM SPOTLIGHTS (STRIPE / VERCEL ENTERPRISE HYBRID) ──
interface SpotlightConfig {
    badge: string;
    tagline: string;
    title: string;
    description: string;
    kpi: string;
    kpiLabel: string;
    path: string;
    ctaText: string;
    icon: any;
    accentGlow: string;
}




const spotlightConfigs: Record<string, SpotlightConfig> = {
    'offerings': {
        badge: 'Enterprise Platform',
        tagline: 'Defensible Growth Architecture',
        title: 'Profit Pool Discovery',
        description: 'Quantify buyer willingness-to-pay and deploy 16 quantitative discovery engines across your complete revenue chain.',
        kpi: '+28.4%',
        kpiLabel: 'Contribution Margin',
        path: '/offerings/profit-pool-discovery',
        ctaText: 'Explore Discovery Capabilities',
        icon: Target,
        accentGlow: 'from-blue-600/30 to-indigo-600/30'
    },
    'industries': {
        badge: 'Sector Playbooks',
        tagline: 'Vertical Growth Science',
        title: 'Enterprise & SaaS Scale',
        description: 'Custom transformation frameworks engineered for Fortune 1000 enterprises, high-velocity SaaS, and deep-tech scale-ups.',
        kpi: '42+',
        kpiLabel: 'Enterprise Deployments',
        path: '/industries/enterprise',
        ctaText: 'View Enterprise Practice',
        icon: Building2,
        accentGlow: 'from-indigo-600/30 to-blue-700/30'
    },
    'ai-native-sales': {
        badge: 'Autonomous Revenue v2.4',
        tagline: 'Next-Gen Sales Autopilot',
        title: 'AI Sales Agents',
        description: 'Deploy 24/7 autonomous SDR & AE agents that identify dark-funnel buying signals, conduct multi-channel research, and book revenue.',
        kpi: '3.4x',
        kpiLabel: 'Pipeline Velocity',
        path: '/ai-sales-agents',
        ctaText: 'Deploy Sales Agents',
        icon: Bot,
        accentGlow: 'from-blue-600/30 to-cyan-500/30'
    },
    'growth-acceleration-science': {
        badge: 'Empirical Physics',
        tagline: 'Mathematical Pipeline Science',
        title: 'Revenue Physics & Telemetry',
        description: 'Locate structural pipeline friction points, forecast deal slip with 99.4% precision, and automate continuous remediation.',
        kpi: '99.4%',
        kpiLabel: 'Forecast Precision',
        path: '/growth-science/revenue-physics',
        ctaText: 'Inspect Revenue Physics',
        icon: Sparkles,
        accentGlow: 'from-violet-600/30 to-blue-600/30'
    },
    'global-business-accelerations': {
        badge: 'Cross-Border Scale',
        tagline: 'Sovereign International Corridors',
        title: 'Executive Expansion Office',
        description: 'Enter North American, EMEA, and APAC corridors with automated multi-language SDRs and sovereign RevOps compliance.',
        kpi: '14',
        kpiLabel: 'Global Corridors',
        path: '/global-acceleration/market-intelligence',
        ctaText: 'Launch Global Expansion',
        icon: Globe,
        accentGlow: 'from-blue-700/30 to-emerald-600/30'
    },
    'resources-hub': {
        badge: 'Enterprise Knowledge Platform',
        tagline: '6 Dedicated Main Pages · 33 Submenus',
        title: 'Executive Resources',
        description: 'Explore business intelligence, analytical models, practical frameworks, and interactive calculators engineered for scalable growth.',
        kpi: '33 Submenus',
        kpiLabel: '6 Main Pages',
        path: '/resources-hub',
        ctaText: 'Explore Resources',
        icon: BookOpen,
        accentGlow: 'from-blue-600/30 to-indigo-700/30'
    },
    'about-us': {
        badge: 'The Executive Advisory',
        tagline: 'Leadership & Research Lab',
        title: 'Revenue Engineering Cadre',
        description: 'Forward-deployed revenue architects and AI engineers partnering with founders, CEOs, and enterprise boards under strict confidentiality.',
        kpi: '100%',
        kpiLabel: 'Confidential & NDA Bound',
        path: '/book-consultation',
        ctaText: 'Schedule Scoping Call',
        icon: ShieldCheck,
        accentGlow: 'from-slate-700/30 to-blue-800/30'
    }
};


// ── UNIFIED EXECUTIVE PRESENTATION CONFIGS FOR ALL 7 MAIN MENUS ──
interface MenuPresentationConfig {
    sectionTag: string;
    capabilitiesLabel: string;
    outcomeBadge: string;
    recommendedFor: string[];
    businessImpacts: string[];
    ctaText: string;
}

const menuPresentationConfigs: Record<string, MenuPresentationConfig> = {
    'offerings': {
        sectionTag: 'REVENUE ARCHITECTURE',
        capabilitiesLabel: 'OFFERING CAPABILITIES',
        outcomeBadge: '+18% - 32% Margin Expansion',
        recommendedFor: ['Enterprise SaaS', 'BFSI', 'Healthcare'],
        businessImpacts: [
            'Increased Revenue Visibility',
            'Higher Forecast Accuracy',
            'Margin Protection'
        ],
        ctaText: 'Explore Architecture'
    },
    'industries': {
        sectionTag: 'INDUSTRY PLAYBOOKS',
        capabilitiesLabel: 'SECTOR SOLUTIONS',
        outcomeBadge: '42+ Enterprise Deployments',
        recommendedFor: ['Enterprise', 'Mid-Market', 'Startups'],
        businessImpacts: [
            'Accelerated Time-to-Value',
            'Sovereign Data Compliance',
            'Vertical Revenue Fit'
        ],
        ctaText: 'Explore Industry Solutions'
    },
    'ai-native-sales': {
        sectionTag: 'AUTONOMOUS REVENUE OS',
        capabilitiesLabel: 'AUTONOMOUS ENGINES',
        outcomeBadge: '3.4x Pipeline Velocity',
        recommendedFor: ['B2B Sales Teams', 'Global GTM', 'Inbound/Outbound'],
        businessImpacts: [
            '24/7 Signal Qualification',
            'Automated Meeting Booking',
            'Zero Rep Admin Overhead'
        ],
        ctaText: 'Deploy Sales Infrastructure'
    },
    'growth-acceleration-science': {
        sectionTag: 'EMPIRICAL REVENUE PHYSICS',
        capabilitiesLabel: 'SCIENTIFIC MODELS',
        outcomeBadge: '99.4% Forecast Precision',
        recommendedFor: ['Executive Leadership', 'Board of Directors', 'CROs'],
        businessImpacts: [
            'Friction Point Remediation',
            'Deterministic Forecasting',
            'Mathematical Pipeline Audits'
        ],
        ctaText: 'Inspect Growth Models'
    },
    'global-business-accelerations': {
        sectionTag: 'CROSS-BORDER EXPANSION',
        capabilitiesLabel: 'EXPANSION CORRIDORS',
        outcomeBadge: '14 Global Corridors',
        recommendedFor: ['Multinational Tech', 'Cross-Border Scale', 'EMEA / APAC'],
        businessImpacts: [
            'Multi-Language SDR Automation',
            'Sovereign Entity Alignment',
            'Unified Global RevOps'
        ],
        ctaText: 'Launch Global Corridors'
    },
    'resources-hub': {
        sectionTag: 'RESOURCES',
        capabilitiesLabel: 'CURATED INTELLIGENCE PLATFORMS',
        outcomeBadge: '6 Dedicated Main Pages',
        recommendedFor: ['Enterprise Executives', 'Revenue Leaders', 'Operational Teams'],
        businessImpacts: [
            '33 Detailed Submenu Capabilities',
            'Approved 25 Mathematical Models',
            'Interactive Diagnostics & Tools'
        ],
        ctaText: 'Explore Resources'
    },
    'about-us': {
        sectionTag: 'THE EXECUTIVE ADVISORY',
        capabilitiesLabel: 'FIRM & PRACTICE AREAS',
        outcomeBadge: 'Confidential & NDA Bound',
        recommendedFor: ['Enterprise CROs', 'Board Members', 'Strategic Partners'],
        businessImpacts: [
            'Forward Deployed Engineers',
            'Quantitative Research Lab',
            'Executive Operating Cadre'
        ],
        ctaText: 'Schedule Scoping Call'
    }
};

interface OfferingVisualShowcaseConfig {
    title: string;
    purpose: string;
    sentence: string;
    imageSrc: string;
    imageAlt: string;
    ctaText: string;
    icon: any;
}

const offeringsVisualShowcase: Record<string, OfferingVisualShowcaseConfig> = {
    'profit-pool-discovery': {
        title: 'Profit Pool Discovery',
        purpose: 'Discover profitable markets & segments',
        sentence: 'Identify high-margin market whitespace, segment buyers by profit potential, and uncover overlooked revenue opportunities.',
        imageSrc: '/images/offerings/profit-pool-discovery.jpg',
        imageAlt: 'Strategic market opportunity landscape and profit pool mapping visualization',
        ctaText: 'Explore Profit Pool Discovery',
        icon: Search
    },
    'demand-engineering': {
        title: 'Demand Engineering',
        purpose: 'Create demand & build qualified pipeline',
        sentence: 'Target high-fit accounts, capture active buyer intent, and orchestrate multi-channel demand into qualified sales pipeline.',
        imageSrc: '/images/offerings/demand-engineering.jpg',
        imageAlt: 'Demand generation and multi-channel pipeline orchestration workflow',
        ctaText: 'Explore Demand Engineering',
        icon: Zap
    },
    'sales-acceleration': {
        title: 'Sales Acceleration',
        purpose: 'Improve execution & deal progression',
        sentence: 'Equip sales teams with buyer committee clarity, deal risk visibility, and structured execution to advance opportunities.',
        imageSrc: '/images/offerings/sales-acceleration.jpg',
        imageAlt: 'Enterprise sales pipeline progression and buying committee alignment illustration',
        ctaText: 'Explore Sales Acceleration',
        icon: TrendingUp
    },
    'revenue-operations': {
        title: 'Revenue Operations',
        purpose: 'Connect teams, systems & revenue data',
        sentence: 'Unify CRM architecture, cross-functional workflows, and forecasting visibility into a connected revenue operating system.',
        imageSrc: '/images/offerings/revenue-operations.jpg',
        imageAlt: 'Connected enterprise revenue operations architecture diagram',
        ctaText: 'Explore Revenue Operations',
        icon: Gauge
    },
    'customer-success': {
        title: 'Customer Growth',
        purpose: 'Retain customers & grow account value',
        sentence: 'Accelerate onboarding, monitor customer health, prevent churn, and systematically expand recurring account value.',
        imageSrc: '/images/offerings/customer-growth.jpg',
        imageAlt: 'Customer lifecycle, retention, and multi-tier expansion visual',
        ctaText: 'Explore Customer Growth',
        icon: HeartPulse
    },
    'gtm-transformation': {
        title: 'GTM Transformation',
        purpose: 'Align go-to-market strategy & execution',
        sentence: 'Design clear value positioning, commercial packaging, and cross-functional go-to-market roadmaps for scalable growth.',
        imageSrc: '/images/offerings/gtm-transformation.jpg',
        imageAlt: 'Executive go-to-market strategy and transformation roadmap diagram',
        ctaText: 'Explore GTM Transformation',
        icon: Workflow
    },
    'growth-intelligence': {
        title: 'Growth Intelligence',
        purpose: 'Understand revenue drivers & unit economics',
        sentence: 'Connect customer economics, pricing power, and scenario modeling so leadership can prioritize the highest-return growth levers.',
        imageSrc: '/images/offerings/growth-intelligence.jpg',
        imageAlt: 'Revenue driver analysis and customer economics decision matrix',
        ctaText: 'Explore Growth Intelligence',
        icon: Eye
    },
    'ai-trust-governance': {
        title: 'AI Trust & Governance',
        purpose: 'Support secure, accountable enterprise AI',
        sentence: 'Establish enterprise risk controls, data privacy safeguards, human oversight, and auditable governance across AI workflows.',
        imageSrc: '/images/offerings/ai-trust-governance.jpg',
        imageAlt: 'Enterprise AI governance architecture and human oversight layers',
        ctaText: 'Explore AI Trust & Governance',
        icon: ShieldCheck
    }
};

const industriesVisualShowcase: Record<string, OfferingVisualShowcaseConfig> = {
    'b2b': {
        title: 'B2B Businesses',
        purpose: 'Complex buying committees & multi-stakeholder revenue systems',
        sentence: 'Map enterprise buying committees, compress long sales cycles, and orchestrate account-based growth across high-value B2B pipelines.',
        imageSrc: '/images/hero-profit-pool.png',
        imageAlt: 'Enterprise buying committee and account relationship visualization',
        ctaText: 'Explore B2B Businesses',
        icon: Target
    },
    'enterprise': {
        title: 'Enterprise Organizations',
        purpose: 'Multi-business-unit alignment & global commercial governance',
        sentence: 'Align multi-division sales teams, standardize global revenue operations, and govern complex enterprise procurement and pricing.',
        imageSrc: '/images/hero-end-to-end-transformation.png',
        imageAlt: 'Global enterprise commercial operating architecture',
        ctaText: 'Explore Enterprise Organizations',
        icon: Building2
    },
    'b2c': {
        title: 'B2C & Consumer-Facing Businesses',
        purpose: 'Omnichannel consumer conversion & lifetime value compounding',
        sentence: 'Connect omnichannel acquisition, dynamic pricing elasticity, and retention loops to grow repeat consumer revenue.',
        imageSrc: '/images/industry-retail.png',
        imageAlt: 'Consumer journey and omnichannel conversion visualization',
        ctaText: 'Explore B2C Businesses',
        icon: ShoppingBag
    },
    'midmarket': {
        title: 'Mid-Market & Scaling Businesses',
        purpose: 'Commercial scaling & operational maturity',
        sentence: 'Professionalize sales execution, modernize pricing, and build repeatable RevOps foundations for upmarket expansion.',
        imageSrc: '/images/hero-revenue-acceleration.png',
        imageAlt: 'Commercial scaling and operational maturity visualization',
        ctaText: 'Explore Mid-Market',
        icon: Zap
    },
    'startups': {
        title: 'Startups & Scaleups',
        purpose: 'Zero-to-one validation & repeatable pipeline growth',
        sentence: 'Validate ideal customer profiles, transition from founder-led to team-led sales, and build durable early cohort retention.',
        imageSrc: '/images/hero-data-intelligence.png',
        imageAlt: 'Startup growth and go-to-market validation journey',
        ctaText: 'Explore Startups & Scaleups',
        icon: Rocket
    },
    'saas': {
        title: 'SaaS & Recurring-Revenue Businesses',
        purpose: 'ARR compounding, NRR expansion & unit economics',
        sentence: 'Accelerate product-led and sales-led conversion, prevent churn early, and optimize Rule of 40 recurring-revenue performance.',
        imageSrc: '/images/industry-saas.png',
        imageAlt: 'Recurring revenue and customer lifecycle architecture',
        ctaText: 'Explore SaaS & Recurring Revenue',
        icon: Layers
    }
};

const aiSalesVisualShowcase: Record<string, OfferingVisualShowcaseConfig> = {
    'revenue-intelligence': {
        title: 'Revenue Intelligence',
        purpose: 'Understand buyers, accounts & market signals before outreach',
        sentence: 'Combine buyer intent, account context, buying committee roles, and displacement signals so sales teams focus on active opportunities.',
        imageSrc: '/images/hero-profit-pool.png',
        imageAlt: 'Buyer intelligence and enterprise account relationship visualization',
        ctaText: 'Explore Revenue Intelligence',
        icon: Radar
    },
    'autonomous-pipeline-generation': {
        title: 'Autonomous Pipeline Generation',
        purpose: 'Discover ICP accounts, enrich leads & build qualified pipeline',
        sentence: 'Automate account discovery, ICP verification, enrichment, and inbound routing so qualified opportunities reach sales faster.',
        imageSrc: '/images/demand-pulse-dashboard.png',
        imageAlt: 'Account discovery and lead qualification workflow visualization',
        ctaText: 'Explore Pipeline Generation',
        icon: Target
    },
    'autonomous-sales-engagement': {
        title: 'Autonomous Sales Engagement',
        purpose: 'Deliver relevant, multi-threaded buyer communication',
        sentence: 'Coordinate personalized messaging, objection responses, meeting briefs, and localized follow-ups across every buying stakeholder.',
        imageSrc: '/images/offerings/demand-engineering.jpg',
        imageAlt: 'Personalized sales engagement workspace visualization',
        ctaText: 'Explore Sales Engagement',
        icon: Mail
    },
    'intelligent-sales-agents': {
        title: 'Intelligent Sales Agents',
        purpose: 'Assist reps with research, call copilot, contracts & CRM sync',
        sentence: 'Deploy specialized AI assistants for prospecting, live call support, contract review, and CRM updates with clear human oversight.',
        imageSrc: '/images/hero-agentic-ai.png',
        imageAlt: 'AI sales agent collaboration and human-in-the-loop workflow',
        ctaText: 'Explore Intelligent Sales Agents',
        icon: Bot
    },
    'revenue-acceleration': {
        title: 'Revenue Acceleration',
        purpose: 'Prevent deal slippage, align buyers & compress sales cycles',
        sentence: 'Spot stalled opportunities early, score deal readiness, and keep multi-buyer evaluations moving toward predictable close dates.',
        imageSrc: '/images/hero-revenue-acceleration.png',
        imageAlt: 'Sales pipeline progression and deal momentum visualization',
        ctaText: 'Explore Revenue Acceleration',
        icon: TrendingUp
    },
    'pricing-intelligence': {
        title: 'Pricing Intelligence',
        purpose: 'Optimize tiers, govern discounts & protect deal margins',
        sentence: 'Align packaging with willingness to pay, govern discretionary discounting, and defend commercial margins during procurement.',
        imageSrc: '/images/offerings/growth-intelligence.jpg',
        imageAlt: 'Pricing tiers, value comparison, and margin analysis visualization',
        ctaText: 'Explore Pricing Intelligence',
        icon: DollarSign
    },
    'ecosystem-revenue-growth': {
        title: 'Ecosystem Revenue Growth',
        purpose: 'Grow co-selling, reseller yield & marketplace revenue',
        sentence: 'Match co-sell opportunities, prevent channel conflict, and streamline deal registration across resellers, GSIs, and marketplaces.',
        imageSrc: '/images/offerings/gtm-transformation.jpg',
        imageAlt: 'Connected commercial partner network and co-selling map',
        ctaText: 'Explore Ecosystem Growth',
        icon: Network
    },
    'customer-growth-intelligence': {
        title: 'Customer Growth Intelligence',
        purpose: 'Prevent churn, protect renewals & expand net retention',
        sentence: 'Track product consumption surges, executive champion shifts, and cross-sell propensity to compound Net Revenue Retention.',
        imageSrc: '/images/offerings/customer-growth.jpg',
        imageAlt: 'Customer lifecycle, expansion, and retention intelligence visual',
        ctaText: 'Explore Customer Growth',
        icon: HeartPulse
    },
    'autonomous-gtm-command-center': {
        title: 'Autonomous GTM Command Center',
        purpose: 'Unify revenue telemetry, capacity & executive forecasting',
        sentence: 'Connect marketing, sales, and customer success telemetry into board-ready forecasts, stack optimization, and AI orchestration.',
        imageSrc: '/images/home-hero-dashboard.png',
        imageAlt: 'Executive GTM revenue operations command interface',
        ctaText: 'Explore GTM Command Center',
        icon: Gauge
    }
};

const growthScienceVisualShowcase: Record<string, OfferingVisualShowcaseConfig> = {
    'revenue-physics': {
        title: 'Revenue Mechanics & Flow Laboratory',
        purpose: 'Model how pipeline volume, win rate, deal size, cycle duration, and capacity interact.',
        sentence: 'Deconstruct revenue generation into deterministic stages, friction zones, and capacity limits.',
        imageSrc: '/images/growth-science/revenue-physics.jpg',
        imageAlt: 'Revenue physics mechanics and pipeline flow laboratory visual',
        ctaText: 'Explore Revenue Physics',
        icon: Activity
    },
    'revenue-intelligence': {
        title: 'Commercial Performance Investigation',
        purpose: 'Investigate funnel telemetry, buyer cohorts, attribution, and win/loss evidence.',
        sentence: 'Connect data sources, observed patterns, and commercial insights into management decisions.',
        imageSrc: '/images/growth-science/revenue-intelligence.jpg',
        imageAlt: 'Commercial performance investigation and attribution workspace',
        ctaText: 'Explore Revenue Intelligence',
        icon: LineChart
    },
    'revenue-potential-discovery': {
        title: 'Market & Account Opportunity Studio',
        purpose: 'Identify untapped market segments, territory white space, and expansion headroom.',
        sentence: 'Map TAM/SAM/SOM boundaries, customer expansion matrices, and pricing headroom.',
        imageSrc: '/images/growth-science/revenue-potential-discovery.jpg',
        imageAlt: 'Market and account opportunity discovery studio visual',
        ctaText: 'Explore Potential Discovery',
        icon: Compass
    },
    'revenue-leakage-recovery': {
        title: 'Revenue Forensics & Recovery Audit',
        purpose: 'Audit where commercial value is lost across discounting, scope, billing, and churn.',
        sentence: 'Trace pocket-price waterfalls, contract SLAs, unbilled usage, and governed recovery workflows.',
        imageSrc: '/images/growth-science/revenue-leakage-recovery.jpg',
        imageAlt: 'Revenue forensics waterfall and leakage recovery audit',
        ctaText: 'Explore Leakage & Recovery',
        icon: ShieldCheck
    },
    'revenue-bundling-offer-engineering': {
        title: 'Commercial Offer & Packaging Studio',
        purpose: 'Structure products, value metrics, tiers, bundles, and contract terms for buyer clarity.',
        sentence: 'Design modular solution packaging, tier differentiation, and willingness-calibrated offers.',
        imageSrc: '/images/growth-science/revenue-bundling-offer.jpg',
        imageAlt: 'Commercial offer architecture and packaging design studio',
        ctaText: 'Explore Offer Engineering',
        icon: Layers
    },
    'value-capture-engineering': {
        title: 'Value-to-Revenue Architecture',
        purpose: 'Align customer business outcomes with monetization models, price floors, and CFO proof.',
        sentence: 'Connect delivered customer value to durable commercial agreements and margin protection.',
        imageSrc: '/images/growth-science/value-capture-engineering.jpg',
        imageAlt: 'Economic value capture and monetization architecture',
        ctaText: 'Explore Value Capture',
        icon: Scale
    },
    'product-innovation-revenue-expansion': {
        title: 'Product-to-Revenue Innovation Lab',
        purpose: 'Turn product features, usage, APIs, and data assets into scalable expansion lines.',
        sentence: 'Evaluate feature monetization sensitivity, usage expansion journeys, and commercial roadmaps.',
        imageSrc: '/images/growth-science/product-innovation.jpg',
        imageAlt: 'Product innovation and revenue expansion portfolio lab',
        ctaText: 'Explore Product Innovation',
        icon: Sparkles
    },
    'revenue-acceleration': {
        title: 'Deal Momentum & Execution Control',
        purpose: 'Remove commercial delays, track buying consensus, and keep active deals moving.',
        sentence: 'Monitor deal velocity timelines, slippage signals, rep capacity, and closing workflows.',
        imageSrc: '/images/growth-science/revenue-acceleration.jpg',
        imageAlt: 'Deal momentum control room and velocity timeline',
        ctaText: 'Explore Revenue Acceleration',
        icon: TrendingUp
    },
    'executive-revenue-command-center': {
        title: 'Executive Revenue Decision Environment',
        purpose: 'Unify business-unit performance, forecast scenarios, capacity, and capital efficiency.',
        sentence: 'Support C-suite and board decisions with structured scenario assumptions and intervention signals.',
        imageSrc: '/images/growth-science/executive-command-center.jpg',
        imageAlt: 'Executive revenue command center and scenario studio',
        ctaText: 'Explore Command Center',
        icon: Gauge
    }
};

const globalScalingVisualShowcase: Record<string, OfferingVisualShowcaseConfig> = {
    'global-market-access': {
        title: 'Cross-Border Market Entry & Access',
        purpose: 'Evaluate regulatory readiness, localization scope, and commercial entry sequencing across regions.',
        sentence: 'Structure compliant international market entry with localized GTM positioning and clear milestone gates.',
        imageSrc: '/images/hero-end-to-end-transformation.png',
        imageAlt: 'Cross-border market access and international expansion',
        ctaText: 'Explore Market Access',
        icon: Globe
    },
    'global-demand-networks': {
        title: 'Multi-Region Demand Orchestration',
        purpose: 'Build localized demand generation across regional buyer cohorts and cultural buying norms.',
        sentence: 'Coordinate regional ABM, localized messaging, and intent capture across target territories.',
        imageSrc: '/images/demand-pulse-dashboard.png',
        imageAlt: 'Global demand network orchestration visual',
        ctaText: 'Explore Demand Networks',
        icon: Radar
    },
    'export-growth-engine': {
        title: 'Export Commercial Growth Engine',
        purpose: 'Scale international distribution, cross-border B2B trade, and regional buyer acquisition.',
        sentence: 'Turn export readiness into repeatable cross-border pipeline and structured distributor execution.',
        imageSrc: '/images/offerings/sales-acceleration.jpg',
        imageAlt: 'Export growth engine and cross-border commercial distribution',
        ctaText: 'Explore Export Growth',
        icon: Rocket
    },
    'strategic-partner-ecosystems': {
        title: 'Global Partner & Alliance Ecosystems',
        purpose: 'Accelerate regional reach through resellers, systems integrators, and cloud alliances.',
        sentence: 'Coordinate partner onboarding, conflict-free deal registration, and shared co-sell attribution.',
        imageSrc: '/images/offerings/gtm-transformation.jpg',
        imageAlt: 'Global strategic partner and co-selling ecosystem',
        ctaText: 'Explore Partner Ecosystems',
        icon: Network
    },
    'global-supply-networks': {
        title: 'Commercial Supply & Fulfillment Alignment',
        purpose: 'Connect regional demand signals with delivery capacity, lead times, and partner fulfillment.',
        sentence: 'Eliminate cross-border delivery bottlenecks that erode margin and customer retention.',
        imageSrc: '/images/industry-manufacturing.png',
        imageAlt: 'Global commercial supply and fulfillment network alignment',
        ctaText: 'Explore Supply Networks',
        icon: Layers
    },
    'global-revenue-engines': {
        title: 'Localized Revenue & Pricing Engines',
        purpose: 'Standardize regional sales execution, multi-currency pricing, and localized deal governance.',
        sentence: 'Protect global gross margins across currencies, tax regimes, and regional discount bands.',
        imageSrc: '/images/offerings/revenue-operations.jpg',
        imageAlt: 'Global revenue engine and multi-currency pricing governance',
        ctaText: 'Explore Revenue Engines',
        icon: DollarSign
    },
    'global-capital-finance': {
        title: 'Cross-Border Capital & Unit Economics',
        purpose: 'Model regional CAC payback, FX exposure, and working-capital efficiency before scaling.',
        sentence: 'Ensure international expansion deploys capital into high-return territories with clear payback discipline.',
        imageSrc: '/images/offerings/profit-pool-discovery.jpg',
        imageAlt: 'Global capital efficiency and cross-border unit economics',
        ctaText: 'Explore Capital & Finance',
        icon: Scale
    },
    'ai-powered-expansion': {
        title: 'AI-Accelerated Global Scaling',
        purpose: 'Deploy multilingual intelligence, automated localization, and cross-border telemetry.',
        sentence: 'Scale regional commercial execution faster with governed AI workflows and local oversight.',
        imageSrc: '/images/hero-agentic-ai.png',
        imageAlt: 'AI-powered global commercial expansion architecture',
        ctaText: 'Explore AI Expansion',
        icon: Cpu
    }
};

const resourcesHubVisualShowcase: Record<string, OfferingVisualShowcaseConfig> = {
    'industry-functional-intelligence': {
        title: 'Industry & Functional Intelligence',
        purpose: 'Explore vertical playbooks and functional revenue guides tailored to B2B, Enterprise, and SaaS teams.',
        sentence: 'Access structured commercial intelligence across buying committees, pricing models, and GTM functions.',
        imageSrc: '/images/industry-saas.png',
        imageAlt: 'Industry and functional commercial intelligence library',
        ctaText: 'Explore Industry Guides',
        icon: Building2
    },
    'case-studies-success-stories': {
        title: 'Case Studies & Commercial Dossiers',
        purpose: 'Examine documented commercial transformation engagements and architectural implementation briefs.',
        sentence: 'Review practical business situations, analytical methods, and operational governance designs.',
        imageSrc: '/images/company-hero.png',
        imageAlt: 'Commercial transformation case studies and engagement dossiers',
        ctaText: 'Explore Case Studies',
        icon: BookOpen
    },
    'sales-gtm-revenue-growth': {
        title: 'Sales, GTM & Revenue Growth Playbooks',
        purpose: 'Operational guides for pipeline generation, deal execution, RevOps alignment, and NRR expansion.',
        sentence: 'Equip revenue leaders with practical execution frameworks across every stage of the funnel.',
        imageSrc: '/images/offerings/customer-growth.jpg',
        imageAlt: 'Sales and GTM revenue growth playbooks',
        ctaText: 'Explore GTM Playbooks',
        icon: TrendingUp
    },
    'analytics-decision-science': {
        title: 'Analytics & Decision Science Library',
        purpose: 'Dive into revenue equations, cohort telemetry, attribution caveats, and leakage audit methods.',
        sentence: 'Understand the analytical formulas and empirical models behind durable commercial growth.',
        imageSrc: '/images/hero-data-intelligence.png',
        imageAlt: 'Analytics and revenue decision science library',
        ctaText: 'Explore Decision Science',
        icon: BarChart3
    },
    'ai-automation-operational-excellence': {
        title: 'AI, Automation & Governance Frameworks',
        purpose: 'Learn how AI sales agents, approval gates, and human-in-the-loop controls operate safely.',
        sentence: 'Design governed AI workflows that accelerate execution while preserving commercial accountability.',
        imageSrc: '/images/offerings/ai-trust-governance.jpg',
        imageAlt: 'AI automation and operational governance frameworks',
        ctaText: 'Explore AI Frameworks',
        icon: ShieldCheck
    },
    'strategy-frameworks-business-tools': {
        title: 'Strategy Frameworks & Business Tools',
        purpose: 'Use interactive diagnostics, KPI libraries, and commercial planning tools for leadership decisions.',
        sentence: 'Evaluate pipeline coverage, pricing guardrails, and growth readiness with structured tools.',
        imageSrc: '/images/outcomes-metrics.png',
        imageAlt: 'Commercial strategy frameworks and interactive business tools',
        ctaText: 'Explore Strategy Tools',
        icon: Sliders
    }
};

export default function Navigation() {
    const location = useLocation();
    const { user, isAuthenticated, logout } = useAuth();
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const userMenuRef = useRef<HTMLDivElement>(null);
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [activeCategoryId, setActiveCategoryId] = useState<string>('');
    const [mobileOpen, setMobileOpen] = useState(false);
    const [mobileExpandedMenu, setMobileExpandedMenu] = useState<string | null>(null);
    const [mobileExpandedCategories, setMobileExpandedCategories] = useState<Record<string, boolean>>({});
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const navRef = useRef<HTMLDivElement>(null);
    const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Close user dropdown menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
                setUserMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // ── 7 MAIN MENUS DATA (EXACT SEVEN TOP-LEVEL MENU ITEMS AS SPECIFIED) ──
    const mainMenus: MainMenuItem[] = useMemo(() => [
                // 1. OFFERINGS (ALL 8 ARCHITECTURAL OFFERINGS, 10 CAPABILITIES EACH)
        {
            id: 'offerings',
            name: 'Offerings',
            shortName: 'Offerings',
            path: '/offerings',
            icon: Compass,
            badge: 'Revenue Architecture',
            summary: 'Comprehensive revenue operating system, quantitative discovery engines, and execution playbooks.',
            categories: offeringsArchitecture.map(cat => ({
                id: cat.id,
                title: cat.title,
                desc: cat.capabilities.map(c => c.title).join(' • '),
                path: cat.path,
                badge: 'Revenue Architecture',
                icon: cat.capabilities[0].icon,
                columns: [
                    {
                        header: `${cat.title} · Pillars 01-05`,
                        badge: 'Strategic',
                        icon: cat.capabilities[0].icon,
                        cards: cat.capabilities.slice(0, 5).map(c => ({
                            title: c.title,
                            description: c.outcome,
                            path: c.path,
                            badge: c.tag,
                            icon: c.icon,
                            tags: [cat.title]
                        }))
                    },
                    {
                        header: `${cat.title} · Engines 06-10`,
                        badge: 'Execution',
                        icon: cat.capabilities[5]?.icon || cat.capabilities[0].icon,
                        cards: cat.capabilities.slice(5, 10).map(c => ({
                            title: c.title,
                            description: c.outcome,
                            path: c.path,
                            badge: c.tag,
                            icon: c.icon,
                            tags: [cat.title]
                        }))
                    }
                ]
            }))
        },

        // 2. INDUSTRIES (ALL 6 BUSINESS-MODEL PRACTICE AREAS, 10 CAPABILITIES EACH)
        {
            id: 'industries',
            name: 'Industries',
            shortName: 'Industries',
            path: '/industries',
            icon: Building2,
            badge: 'Vertical Engineering',
            summary: 'Vertical-specific revenue engineering: bespoke revenue operating systems tailored to your market nuances and compliance requirements.',
            categories: industriesArchitecture.map(ind => ({
                id: ind.id,
                title: ind.title,
                desc: ind.desc,
                path: ind.path,
                badge: ind.badge,
                icon: ind.icon,
                columns: [
                    {
                        header: `${ind.title} · Pillars 01-05`,
                        badge: 'Strategic',
                        icon: ind.capabilities[0].icon,
                        cards: ind.capabilities.slice(0, 5).map(c => ({
                            title: c.title,
                            description: c.outcome,
                            path: c.path,
                            badge: c.tag,
                            icon: c.icon,
                            tags: [ind.title]
                        }))
                    },
                    {
                        header: `${ind.title} · Engines 06-10`,
                        badge: 'Execution',
                        icon: ind.capabilities[5]?.icon || ind.capabilities[0].icon,
                        cards: ind.capabilities.slice(5, 10).map(c => ({
                            title: c.title,
                            description: c.outcome,
                            path: c.path,
                            badge: c.tag,
                            icon: c.icon,
                            tags: [ind.title]
                        }))
                    }
                ]
            }))
        },

        // 3. AI NATIVE SALES
        {
            id: 'ai-native-sales',
            name: 'AI Sales',
            shortName: 'AI Sales',
            path: '/ai-native-sales',
            icon: BrainCircuit,
            badge: 'Autonomous Revenue OS',
            summary: 'Autonomous sales operations — replacing fragmented GTM tool stacks with a unified, self-learning revenue intelligence layer.',
            categories: [
                // 1. REVENUE INTELLIGENCE
                {
                    id: "revenue-intelligence",
                    title: "Revenue Intelligence",
                    desc: "Understand buyers, accounts, stakeholders and market signals before engaging them.",
                    path: "/ai-native-sales/revenue-intelligence",
                    badge: "8 Capabilities",
                    icon: Radar,
                    columns: [
                        {
                            header: "Buyer & Account Telemetry",
                            badge: "Signals",
                            icon: Radar,
                            cards: [
                                {
                                    title: "Buyer Intelligence",
                                    description: "Understand which buyers are active and what priorities drive their evaluation.",
                                    path: "/ai-native-sales/revenue-intelligence#buyer-intelligence",
                                    badge: "Intent Velocity",
                                    icon: Activity,
                                    tags: ["Dark Funnel","Buyer Signals"]
                                },
                                {
                                    title: "Account Intelligence",
                                    description: "Synthesize company context, tech stack, and commercial opportunity per account.",
                                    path: "/ai-native-sales/revenue-intelligence#account-intelligence",
                                    badge: "Account 360",
                                    icon: Layers,
                                    tags: ["SEC Filings","Tech Stack"]
                                },
                                {
                                    title: "Buying Committee Intelligence",
                                    description: "Map economic buyers, technical evaluators, champions, and decision roles.",
                                    path: "/ai-native-sales/revenue-intelligence#buying-committee-intelligence",
                                    badge: "Stakeholder Graph",
                                    icon: Users,
                                    tags: ["Consensus","Influence Map"]
                                },
                                {
                                    title: "Market Signal Intelligence",
                                    description: "Track expansion triggers, leadership changes, and industry shifts.",
                                    path: "/ai-native-sales/revenue-intelligence#market-signal-intelligence",
                                    badge: "Macro Telemetry",
                                    icon: ShieldCheck,
                                    tags: ["Triggers","Displacement"]
                                }
                            ]
                        },
                        {
                            header: "Intent & Predictive Analytics",
                            badge: "Predictive",
                            icon: LineChart,
                            cards: [
                                {
                                    title: "Competitor Displacement Radar",
                                    description: "Spot accounts evaluating alternatives or approaching incumbent renewals.",
                                    path: "/ai-native-sales/revenue-intelligence#competitor-displacement-radar",
                                    badge: "Surge Scoring",
                                    icon: Zap,
                                    tags: ["In-Market","Surges"]
                                },
                                {
                                    title: "Dark-Funnel Intent Capture",
                                    description: "Connect anonymous research activity to target accounts before formal RFPs.",
                                    path: "/ai-native-sales/revenue-intelligence#dark-funnel-intent-capture",
                                    badge: "Unified 360",
                                    icon: Target,
                                    tags: ["Relationship Graph","Unified Data"]
                                },
                                {
                                    title: "Executive Relationship Graph",
                                    description: "Map leadership connections and warm executive paths into target accounts.",
                                    path: "/ai-native-sales/revenue-intelligence#executive-relationship-graph",
                                    badge: "Battlecards AI",
                                    icon: AlertTriangle,
                                    tags: ["Displacement","Win Rate"]
                                },
                                {
                                    title: "Predictive Churn Telemetry",
                                    description: "Detect early drops in account engagement and renewal risk signals.",
                                    path: "/ai-native-sales/revenue-intelligence#predictive-churn-telemetry",
                                    badge: "Forecast ML",
                                    icon: TrendingUp,
                                    tags: ["Predictability","Pipeline Risk"]
                                }
                            ]
                        }
                    ]
                },

                // 2. AUTONOMOUS PIPELINE GENERATION
                {
                    id: "autonomous-pipeline-generation",
                    title: "Autonomous Pipeline Generation",
                    desc: "Identify ideal customers and continuously build qualified sales pipeline.",
                    path: "/ai-native-sales/autonomous-pipeline-generation",
                    badge: "8 Capabilities",
                    icon: Target,
                    columns: [
                        {
                            header: "Targeting & Discovery",
                            badge: "Outbound",
                            icon: Target,
                            cards: [
                                {
                                    title: "Autonomous Account Prospecting",
                                    description: "Discover and prioritize accounts matching your ideal customer profile.",
                                    path: "/ai-native-sales/autonomous-pipeline-generation#autonomous-account-prospecting",
                                    badge: "Neural ICP Match",
                                    icon: Target,
                                    tags: ["Ideal Customer","Clustering"]
                                },
                                {
                                    title: "Signal-Triggered Inbound Routing",
                                    description: "Route high-intent inbound leads to the right owner within minutes.",
                                    path: "/ai-native-sales/autonomous-pipeline-generation#signal-triggered-inbound-routing",
                                    badge: "Account Selection",
                                    icon: Layers,
                                    tags: ["Propensity","Target Accounts"]
                                },
                                {
                                    title: "Dynamic ICP Verification",
                                    description: "Verify firmographic, technographic, and commercial fit before outreach.",
                                    path: "/ai-native-sales/autonomous-pipeline-generation#dynamic-icp-verification",
                                    badge: "Executive Profiler",
                                    icon: Users,
                                    tags: ["Executive Briefs","Research"]
                                },
                                {
                                    title: "Multi-Channel Cold Outreach Orchestration",
                                    description: "Coordinate email, social, and call touchpoints across target accounts.",
                                    path: "/ai-native-sales/autonomous-pipeline-generation#multi-channel-cold-outreach-orchestration",
                                    badge: "Entity Enrichment",
                                    icon: Zap,
                                    tags: ["Direct Dials","Deliverability"]
                                }
                            ]
                        },
                        {
                            header: "Swarms & Qualification",
                            badge: "Swarm AI",
                            icon: Bot,
                            cards: [
                                {
                                    title: "Self-Optimizing Prospecting Sequences",
                                    description: "Adapt outreach branching based on prospect engagement and replies.",
                                    path: "/ai-native-sales/autonomous-pipeline-generation#self-optimizing-prospecting-sequences",
                                    badge: "Qualified Pipeline",
                                    icon: TrendingUp,
                                    tags: ["Predictable Pipeline","Meetings"]
                                },
                                {
                                    title: "High-Intent Lead Enrichment",
                                    description: "Turn incomplete prospect records into actionable sales context.",
                                    path: "/ai-native-sales/autonomous-pipeline-generation#high-intent-lead-enrichment",
                                    badge: "Agentic Swarms",
                                    icon: Bot,
                                    tags: ["Agent Swarms","Multi-Agent"]
                                },
                                {
                                    title: "Automated Meeting Booking Swarm",
                                    description: "Coordinate qualification and calendar scheduling for interested buyers.",
                                    path: "/ai-native-sales/autonomous-pipeline-generation#automated-meeting-booking-swarm",
                                    badge: "Objective BANT",
                                    icon: CheckCircle2,
                                    tags: ["MEDDPICC","Verification"]
                                },
                                {
                                    title: "Zero-Decay Lead Handoff",
                                    description: "Transfer full research and conversation context cleanly to sales owners.",
                                    path: "/ai-native-sales/autonomous-pipeline-generation#zero-decay-lead-handoff",
                                    badge: "Velocity Booster",
                                    icon: Activity,
                                    tags: ["Bottlenecks","Progression"]
                                }
                            ]
                        }
                    ]
                },

                // 3. AUTONOMOUS SALES ENGAGEMENT
                {
                    id: "autonomous-sales-engagement",
                    title: "Autonomous Sales Engagement",
                    desc: "Create relevant, personalized and coordinated buyer interactions.",
                    path: "/ai-native-sales/autonomous-sales-engagement",
                    badge: "8 Capabilities",
                    icon: Zap,
                    columns: [
                        {
                            header: "Personalization & Outreach",
                            badge: "Engagement",
                            icon: Zap,
                            cards: [
                                {
                                    title: "Hyper-Personalized Account Messaging",
                                    description: "Tailor outreach to each account’s business priorities and role context.",
                                    path: "/ai-native-sales/autonomous-sales-engagement#hyper-personalized-account-messaging",
                                    badge: "Contextual Synthesis",
                                    icon: Sparkles,
                                    tags: ["Persona Copy","Relevance"]
                                },
                                {
                                    title: "Multi-Threaded Stakeholder Outreach",
                                    description: "Engage economic, technical, and operational buyers in parallel.",
                                    path: "/ai-native-sales/autonomous-sales-engagement#multi-threaded-stakeholder-outreach",
                                    badge: "Governed Inboxing",
                                    icon: Mail,
                                    tags: ["Inbox Health","Smart Cadence"]
                                },
                                {
                                    title: "Dynamic Objection Handling Engine",
                                    description: "Equip teams with clear, evidence-based responses to buyer concerns.",
                                    path: "/ai-native-sales/autonomous-sales-engagement#dynamic-objection-handling-engine",
                                    badge: "Multi-Touch",
                                    icon: Network,
                                    tags: ["Omnichannel","Sequence"]
                                },
                                {
                                    title: "Buyer Cadence Adaptation",
                                    description: "Adjust outreach timing and channel mix to match buyer responsiveness.",
                                    path: "/ai-native-sales/autonomous-sales-engagement#buyer-cadence-adaptation",
                                    badge: "Live Transcription",
                                    icon: Radio,
                                    tags: ["Call Insights","Next Steps"]
                                }
                            ]
                        },
                        {
                            header: "Buyer Enablement & Consensus",
                            badge: "Consensus",
                            icon: Users,
                            cards: [
                                {
                                    title: "Context-Aware Meeting Prep Briefs",
                                    description: "Deliver concise account, stakeholder, and agenda briefs before calls.",
                                    path: "/ai-native-sales/autonomous-sales-engagement#context-aware-meeting-prep-briefs",
                                    badge: "Unified Touchpoints",
                                    icon: MessageSquare,
                                    tags: ["Cross-Channel","Continuity"]
                                },
                                {
                                    title: "Automated Follow-Up Generation",
                                    description: "Draft structured post-call recaps and next-step commitments quickly.",
                                    path: "/ai-native-sales/autonomous-sales-engagement#automated-follow-up-generation",
                                    badge: "Digital Sales Rooms",
                                    icon: FolderGit2,
                                    tags: ["DSRs","Champion Enablement"]
                                },
                                {
                                    title: "Cross-Corridor Language Localization",
                                    description: "Adapt commercial messaging accurately across regional business languages.",
                                    path: "/ai-native-sales/autonomous-sales-engagement#cross-corridor-language-localization",
                                    badge: "Consensus AI",
                                    icon: Users,
                                    tags: ["Stakeholder Alignment","De-Risk"]
                                },
                                {
                                    title: "Executive Ghostwriting Assistant",
                                    description: "Draft concise executive-to-executive outreach for senior deal sponsors.",
                                    path: "/ai-native-sales/autonomous-sales-engagement#executive-ghostwriting-assistant",
                                    badge: "Smart Cadences",
                                    icon: Clock,
                                    tags: ["Turnaround","Action Items"]
                                }
                            ]
                        }
                    ]
                },

                // 4. INTELLIGENT SALES AGENTS
                {
                    id: "intelligent-sales-agents",
                    title: "Intelligent Sales Agents",
                    desc: "Deploy specialized AI agents across the sales lifecycle.",
                    path: "/ai-native-sales/intelligent-sales-agents",
                    badge: "8 Capabilities",
                    icon: Bot,
                    columns: [
                        {
                            header: "Frontline Sales Agents",
                            badge: "Autonomous",
                            icon: Bot,
                            cards: [
                                {
                                    title: "Autonomous SDR Swarm",
                                    description: "Coordinate account research, qualification, and initial outreach with human oversight.",
                                    path: "/ai-native-sales/intelligent-sales-agents#autonomous-sdr-swarm",
                                    badge: "Inbound/Outbound",
                                    icon: Bot,
                                    tags: ["Speed to Lead","Qualification"]
                                },
                                {
                                    title: "In-Call Real-Time Meeting Copilot",
                                    description: "Surface relevant battlecards, pricing rules, and discovery prompts live.",
                                    path: "/ai-native-sales/intelligent-sales-agents#in-call-real-time-meeting-copilot",
                                    badge: "Strategic BDR",
                                    icon: Target,
                                    tags: ["Enterprise Accounts","Blueprints"]
                                },
                                {
                                    title: "Technical Solution Architect Agent",
                                    description: "Organize technical requirements, integration scope, and architecture notes.",
                                    path: "/ai-native-sales/intelligent-sales-agents#technical-solution-architect-agent",
                                    badge: "Deal Co-Pilot",
                                    icon: Sparkles,
                                    tags: ["Proposal Drafting","Co-Piloting"]
                                },
                                {
                                    title: "Deal Progression Orchestrator",
                                    description: "Track mutual action plan tasks and flag stalled stage transitions.",
                                    path: "/ai-native-sales/intelligent-sales-agents#deal-progression-orchestrator",
                                    badge: "Strategic Advisory",
                                    icon: TrendingUp,
                                    tags: ["Territory Planning","Scenario Sim"]
                                }
                            ]
                        },
                        {
                            header: "Operational & Learning Agents",
                            badge: "Intelligence",
                            icon: Cpu,
                            cards: [
                                {
                                    title: "Contract Review & Redline Agent",
                                    description: "Flag non-standard terms and route redlines for legal and human approval.",
                                    path: "/ai-native-sales/intelligent-sales-agents#contract-review-redline-agent",
                                    badge: "Deep Research",
                                    icon: Radar,
                                    tags: ["Early Triggers","Patents & 10-K"]
                                },
                                {
                                    title: "Competitive Objection Counter-Agent",
                                    description: "Prepare verified competitive comparisons during active evaluations.",
                                    path: "/ai-native-sales/intelligent-sales-agents#competitive-objection-counter-agent",
                                    badge: "RevOps Automation",
                                    icon: Database,
                                    tags: ["Data Hygiene","Routing"]
                                },
                                {
                                    title: "Post-Call CRM Auto-Log & Sync",
                                    description: "Capture call summaries, next steps, and stakeholder updates into CRM.",
                                    path: "/ai-native-sales/intelligent-sales-agents#post-call-crm-auto-log-sync",
                                    badge: "Risk Radar",
                                    icon: AlertTriangle,
                                    tags: ["Deal Health","Slippage Prevention"]
                                },
                                {
                                    title: "Executive Deal Coach",
                                    description: "Review deal health and suggest next-best actions for complex opportunities.",
                                    path: "/ai-native-sales/intelligent-sales-agents#executive-deal-coach",
                                    badge: "Continuous Learning",
                                    icon: BrainCircuit,
                                    tags: ["Playbook Codification","Ramp Acceleration"]
                                }
                            ]
                        }
                    ]
                },

                // 5. REVENUE ACCELERATION
                {
                    id: "revenue-acceleration",
                    title: "Revenue Acceleration",
                    desc: "Improve deal progression, sales execution and revenue velocity.",
                    path: "/ai-native-sales/revenue-acceleration",
                    badge: "8 Capabilities",
                    icon: TrendingUp,
                    columns: [
                        {
                            header: "Opportunity & Risk Guidance",
                            badge: "Velocity",
                            icon: TrendingUp,
                            cards: [
                                {
                                    title: "Sales Cycle Compression Algorithms",
                                    description: "Identify and remove bottlenecks that lengthen enterprise deal cycles.",
                                    path: "/ai-native-sales/revenue-acceleration#sales-cycle-compression-algorithms",
                                    badge: "Deal Anatomy",
                                    icon: Activity,
                                    tags: ["Health Scoring","Velocity Index"]
                                },
                                {
                                    title: "Deal Slippage Early-Warning Radar",
                                    description: "Spot stalled buyer activity and missing exit criteria before quarter-end.",
                                    path: "/ai-native-sales/revenue-acceleration#deal-slippage-early-warning-radar",
                                    badge: "Risk Telemetry",
                                    icon: AlertTriangle,
                                    tags: ["Deal War Rooms","Slippage Defense"]
                                },
                                {
                                    title: "Multi-Buyer Consensus Engine",
                                    description: "Align economic, technical, and procurement stakeholders around shared value.",
                                    path: "/ai-native-sales/revenue-acceleration#multi-buyer-consensus-engine",
                                    badge: "Friction Removal",
                                    icon: ShieldCheck,
                                    tags: ["Cycle Compression","Throughput"]
                                },
                                {
                                    title: "High-Velocity Pipeline Stage Transitions",
                                    description: "Enforce clear stage exit gates to keep qualified deals moving.",
                                    path: "/ai-native-sales/revenue-acceleration#high-velocity-pipeline-stage-transitions",
                                    badge: "Action Guidance",
                                    icon: Zap,
                                    tags: ["Prescriptive Next Steps","Impact"]
                                }
                            ]
                        },
                        {
                            header: "Performance & Operations",
                            badge: "Optimization",
                            icon: BarChart3,
                            cards: [
                                {
                                    title: "Dynamic Deal Scoring & Prioritization",
                                    description: "Rank open opportunities by close readiness and commercial fit.",
                                    path: "/ai-native-sales/revenue-acceleration#dynamic-deal-scoring-prioritization",
                                    badge: "Velocity Formula",
                                    icon: TrendingUp,
                                    tags: ["Revenue / Day","Win Rate Lift"]
                                },
                                {
                                    title: "Forecasting Accuracy Optimizer",
                                    description: "Improve commit reliability using stage velocity and stakeholder engagement.",
                                    path: "/ai-native-sales/revenue-acceleration#forecasting-accuracy-optimizer",
                                    badge: "Rep Coaching AI",
                                    icon: Users,
                                    tags: ["Skill Diagnostics","Quota Attainment"]
                                },
                                {
                                    title: "Win-Loss Analytical Telemetry",
                                    description: "Analyze why deals win or stall across segments, competitors, and pricing.",
                                    path: "/ai-native-sales/revenue-acceleration#win-loss-analytical-telemetry",
                                    badge: "RevOps Telemetry",
                                    icon: Cpu,
                                    tags: ["Data Alignment","Leakage Elimination"]
                                },
                                {
                                    title: "Automated Pipeline Hygiene Guard",
                                    description: "Keep close dates, next steps, and deal stages accurate in CRM.",
                                    path: "/ai-native-sales/revenue-acceleration#automated-pipeline-hygiene-guard",
                                    badge: "Predictive Commit",
                                    icon: LineChart,
                                    tags: ["<3% Variance","Predictability"]
                                }
                            ]
                        }
                    ]
                },

                // 6. PRICING INTELLIGENCE
                {
                    id: "pricing-intelligence",
                    title: "Pricing Intelligence",
                    desc: "Improve pricing decisions, deal value and commercial performance.",
                    path: "/ai-native-sales/pricing-intelligence",
                    badge: "8 Capabilities",
                    icon: DollarSign,
                    columns: [
                        {
                            header: "Strategy & Dynamic Models",
                            badge: "Economics",
                            icon: DollarSign,
                            cards: [
                                {
                                    title: "Dynamic Willingness-to-Pay Estimation",
                                    description: "Assess how different buyer segments value capabilities and outcomes.",
                                    path: "/ai-native-sales/pricing-intelligence#dynamic-willingness-to-pay-estimation",
                                    badge: "Packaging & Tiers",
                                    icon: Layers,
                                    tags: ["Value Metrics","Margin Protection"]
                                },
                                {
                                    title: "Value-Based Discount Governance",
                                    description: "Pair pricing concessions with reciprocal commercial commitments.",
                                    path: "/ai-native-sales/pricing-intelligence#value-based-discount-governance",
                                    badge: "Contextual Pricing",
                                    icon: Activity,
                                    tags: ["Target Bands","Win Rates"]
                                },
                                {
                                    title: "Multi-Tier Packaging Optimization",
                                    description: "Structure good-better-best tiers that encourage natural expansion.",
                                    path: "/ai-native-sales/pricing-intelligence#multi-tier-packaging-optimization",
                                    badge: "Elasticity Modeling",
                                    icon: TrendingUp,
                                    tags: ["Price Elasticity","ARR Expansion"]
                                },
                                {
                                    title: "Cross-Border FX & Price Harmonization",
                                    description: "Maintain consistent regional pricing corridors across currencies.",
                                    path: "/ai-native-sales/pricing-intelligence#cross-border-fx-price-harmonization",
                                    badge: "ROI Architecture",
                                    icon: BarChart3,
                                    tags: ["Financial Business Cases","CFO Models"]
                                }
                            ]
                        },
                        {
                            header: "Deal Desk & Margin Governance",
                            badge: "Governance",
                            icon: ShieldCheck,
                            cards: [
                                {
                                    title: "Contract Expansion Yield Modeling",
                                    description: "Model multi-year contract value and seat/usage expansion paths.",
                                    path: "/ai-native-sales/pricing-intelligence#contract-expansion-yield-modeling",
                                    badge: "Automated Approvals",
                                    icon: Zap,
                                    tags: ["Sub-4hr Approvals","Concessions"]
                                },
                                {
                                    title: "Automated Price Escalation Enforcer",
                                    description: "Track renewal uplift clauses and prevent silent margin erosion.",
                                    path: "/ai-native-sales/pricing-intelligence#automated-price-escalation-enforcer",
                                    badge: "Margin Protection",
                                    icon: ShieldCheck,
                                    tags: ["Give-Get Rules","Margin Discipline"]
                                },
                                {
                                    title: "Margin Defense Against Procurement",
                                    description: "Equip sales teams with ROI proof and concession guardrails during negotiations.",
                                    path: "/ai-native-sales/pricing-intelligence#margin-defense-against-procurement",
                                    badge: "CPQ Automation",
                                    icon: FileText,
                                    tags: ["Instant Order Forms","Zero Error"]
                                },
                                {
                                    title: "Competitive Pricing Telemetry",
                                    description: "Monitor competitor packaging shifts to position value effectively.",
                                    path: "/ai-native-sales/pricing-intelligence#competitive-pricing-telemetry",
                                    badge: "Leakage Audit",
                                    icon: AlertTriangle,
                                    tags: ["Unbilled Usage","Recovered ARR"]
                                }
                            ]
                        }
                    ]
                },

                // 7. ECOSYSTEM REVENUE GROWTH
                {
                    id: "ecosystem-revenue-growth",
                    title: "Ecosystem Revenue Growth",
                    desc: "Generate revenue through partners, channels and business ecosystems.",
                    path: "/ai-native-sales/ecosystem-revenue-growth",
                    badge: "8 Capabilities",
                    icon: Network,
                    columns: [
                        {
                            header: "Partner Mapping & Channels",
                            badge: "Alliances",
                            icon: Network,
                            cards: [
                                {
                                    title: "Partner Co-Selling Opportunity Matching",
                                    description: "Match open target accounts with complementary ecosystem partners.",
                                    path: "/ai-native-sales/ecosystem-revenue-growth#partner-co-selling-opportunity-matching",
                                    badge: "Alliance Mapping",
                                    icon: Network,
                                    tags: ["System Integrators","Capability"]
                                },
                                {
                                    title: "Channel Conflict Resolution Engine",
                                    description: "Maintain clear account ownership and rules between direct and partner teams.",
                                    path: "/ai-native-sales/ecosystem-revenue-growth#channel-conflict-resolution-engine",
                                    badge: "Partner Identification",
                                    icon: Radar,
                                    tags: ["Recruitment Queue","Overlap"]
                                },
                                {
                                    title: "Reseller Yield Maximizer",
                                    description: "Focus enablement and incentives on highest-performing reseller partners.",
                                    path: "/ai-native-sales/ecosystem-revenue-growth#reseller-yield-maximizer",
                                    badge: "Channel Telemetry",
                                    icon: LineChart,
                                    tags: ["Reseller Health","Deal Reg"]
                                },
                                {
                                    title: "Automated Deal Registration Pipeline",
                                    description: "Streamline partner deal submission, validation, and attribution.",
                                    path: "/ai-native-sales/ecosystem-revenue-growth#automated-deal-registration-pipeline",
                                    badge: "Onboarding Workflows",
                                    icon: ShieldCheck,
                                    tags: ["Sub-14d Onboarding","Certification"]
                                }
                            ]
                        },
                        {
                            header: "Co-Selling & Cloud Closing",
                            badge: "Co-Selling",
                            icon: Users,
                            cards: [
                                {
                                    title: "Global System Integrator Network Mapping",
                                    description: "Map GSI practice relationships across enterprise target accounts.",
                                    path: "/ai-native-sales/ecosystem-revenue-growth#global-system-integrator-network-mapping",
                                    badge: "Account Overlap AI",
                                    icon: Users,
                                    tags: ["Cross-Company Overlap","Field Co-Sell"]
                                },
                                {
                                    title: "Hyperscaler Marketplace Co-Sell OS",
                                    description: "Coordinate cloud marketplace private offers and co-sell workflows.",
                                    path: "/ai-native-sales/ecosystem-revenue-growth#hyperscaler-marketplace-co-sell-os",
                                    badge: "Partner-Sourced ARR",
                                    icon: TrendingUp,
                                    tags: ["Co-Marketing","Lower CAC"]
                                },
                                {
                                    title: "Distributor Margin Optimization",
                                    description: "Align distributor rebates and tier margins with net-new growth.",
                                    path: "/ai-native-sales/ecosystem-revenue-growth#distributor-margin-optimization",
                                    badge: "Ecosystem Scorecard",
                                    icon: BarChart3,
                                    tags: ["Contribution Index","Commission ROI"]
                                },
                                {
                                    title: "Partner Capability Scoring & Health",
                                    description: "Evaluate partner readiness, certification, and pipeline contribution.",
                                    path: "/ai-native-sales/ecosystem-revenue-growth#partner-capability-scoring-health",
                                    badge: "Holistic Ecosystem",
                                    icon: Sparkles,
                                    tags: ["AWS/Azure/GCP Commits","Fast Closing"]
                                }
                            ]
                        }
                    ]
                },

                // 8. CUSTOMER GROWTH INTELLIGENCE
                {
                    id: "customer-growth-intelligence",
                    title: "Customer Growth Intelligence",
                    desc: "Increase customer value through retention, expansion and relationship intelligence.",
                    path: "/ai-native-sales/customer-growth-intelligence",
                    badge: "8 Capabilities",
                    icon: Users,
                    columns: [
                        {
                            header: "Health & Retention Radar",
                            badge: "Retention",
                            icon: Users,
                            cards: [
                                {
                                    title: "Account Expansion Propensity Models",
                                    description: "Identify existing customers ready for additional seats or modules.",
                                    path: "/ai-native-sales/customer-growth-intelligence#account-expansion-propensity-models",
                                    badge: "Unified Truth",
                                    icon: Target,
                                    tags: ["Single Source of Truth","Telemetry"]
                                },
                                {
                                    title: "Automated Cross-Sell Recommender",
                                    description: "Surface relevant adjacent products based on current customer usage.",
                                    path: "/ai-native-sales/customer-growth-intelligence#automated-cross-sell-recommender",
                                    badge: "Predictive Health",
                                    icon: Activity,
                                    tags: ["Objective Health","Zero Blind Spots"]
                                },
                                {
                                    title: "Pre-Emptive Churn Risk Interception",
                                    description: "Flag declining adoption or sponsor changes well ahead of renewal.",
                                    path: "/ai-native-sales/customer-growth-intelligence#pre-emptive-churn-risk-interception",
                                    badge: "Renewal Safeguards",
                                    icon: ShieldCheck,
                                    tags: ["96%+ GRR","Early Execution"]
                                },
                                {
                                    title: "NRR Compounding Simulator",
                                    description: "Model how expansion, contraction, and churn shape net retention.",
                                    path: "/ai-native-sales/customer-growth-intelligence#nrr-compounding-simulator",
                                    badge: "Churn Radar",
                                    icon: AlertTriangle,
                                    tags: ["Early Warnings","Retention Swarms"]
                                }
                            ]
                        },
                        {
                            header: "Expansion & Account Scaling",
                            badge: "Expansion",
                            icon: TrendingUp,
                            cards: [
                                {
                                    title: "Executive Champion Tracking Radar",
                                    description: "Monitor stakeholder transitions and executive sponsorship continuity.",
                                    path: "/ai-native-sales/customer-growth-intelligence#executive-champion-tracking-radar",
                                    badge: "Product Affinity",
                                    icon: Layers,
                                    tags: ["Multi-Product","Synergy"]
                                },
                                {
                                    title: "Automated Renewal Protection Workflows",
                                    description: "Start structured renewal readiness and value reviews 120 days early.",
                                    path: "/ai-native-sales/customer-growth-intelligence#automated-renewal-protection-workflows",
                                    badge: "Capacity Expansion",
                                    icon: Zap,
                                    tags: ["Proactive Upgrades","Zero Lockouts"]
                                },
                                {
                                    title: "Product Consumption Surge Triggers",
                                    description: "Alert account teams when usage approaches tier or capacity limits.",
                                    path: "/ai-native-sales/customer-growth-intelligence#product-consumption-surge-triggers",
                                    badge: "Land & Expand",
                                    icon: Network,
                                    tags: ["Divisional Piggybacking","Account Multiplier"]
                                },
                                {
                                    title: "Advocacy & Referral Generator",
                                    description: "Identify satisfied customers for case references and peer referrals.",
                                    path: "/ai-native-sales/customer-growth-intelligence#advocacy-referral-generator",
                                    badge: "LTV Maximization",
                                    icon: BarChart3,
                                    tags: ["128%+ NRR","LTV:CAC 6.8x"]
                                }
                            ]
                        }
                    ]
                },

                // 9. AUTONOMOUS GTM COMMAND CENTER
                {
                    id: "autonomous-gtm-command-center",
                    title: "Autonomous GTM Command Center",
                    desc: "Coordinate the complete go-to-market system through unified intelligence and orchestration.",
                    path: "/ai-native-sales/autonomous-gtm-command-center",
                    badge: "8 Capabilities",
                    icon: Cpu,
                    columns: [
                        {
                            header: "Strategy, Planning & SLAs",
                            badge: "Strategic GTM",
                            icon: Cpu,
                            cards: [
                                {
                                    title: "Unified Revenue Telemetry HUD",
                                    description: "Bring pipeline, conversion, retention, and margin into one executive view.",
                                    path: "/ai-native-sales/autonomous-gtm-command-center#unified-revenue-telemetry-hud",
                                    badge: "Strategic Vision",
                                    icon: Radar,
                                    tags: ["Market Foresight","Capital Allocation"]
                                },
                                {
                                    title: "Continuous Commercial Friction Audit",
                                    description: "Pinpoint where handoffs, stages, or systems slow down revenue flow.",
                                    path: "/ai-native-sales/autonomous-gtm-command-center#continuous-commercial-friction-audit",
                                    badge: "Dynamic Modeling",
                                    icon: BarChart3,
                                    tags: ["Territory Balance","Sub-5d Planning"]
                                },
                                {
                                    title: "Quota Capacity & Ramp Modeling",
                                    description: "Align sales headcount, ramp timelines, and territory coverage with targets.",
                                    path: "/ai-native-sales/autonomous-gtm-command-center#quota-capacity-ramp-modeling",
                                    badge: "Unified Execution",
                                    icon: Network,
                                    tags: ["Cross-Team Handoffs","Time-to-Value"]
                                },
                                {
                                    title: "Board-Ready Forecast Generator",
                                    description: "Produce reconciled scenario forecasts backed by live pipeline data.",
                                    path: "/ai-native-sales/autonomous-gtm-command-center#board-ready-forecast-generator",
                                    badge: "SLA Enforcement",
                                    icon: ShieldCheck,
                                    tags: ["15-min Response","Zero Finger Pointing"]
                                }
                            ]
                        },
                        {
                            header: "Command Telemetry & Decisions",
                            badge: "Command AI",
                            icon: Sparkles,
                            cards: [
                                {
                                    title: "Commercial Stack Cost Optimizer",
                                    description: "Identify overlapping sales tools and consolidate underused software spend.",
                                    path: "/ai-native-sales/autonomous-gtm-command-center#commercial-stack-cost-optimizer",
                                    badge: "Real-Time Mission Control",
                                    icon: Activity,
                                    tags: ["Live Telemetry","Zero Lag"]
                                },
                                {
                                    title: "AI Agent Swarm Orchestrator",
                                    description: "Coordinate specialized AI workflows with clear permissions and human gates.",
                                    path: "/ai-native-sales/autonomous-gtm-command-center#ai-agent-swarm-orchestrator",
                                    badge: "Attribution & ROI",
                                    icon: LineChart,
                                    tags: ["Multi-Touch CAC","Programmatic ROI"]
                                },
                                {
                                    title: "Cross-Functional Goal Alignment Tracker",
                                    description: "Keep marketing, sales, and customer success aligned on shared targets.",
                                    path: "/ai-native-sales/autonomous-gtm-command-center#cross-functional-goal-alignment-tracker",
                                    badge: "Event-Driven GTM",
                                    icon: Cpu,
                                    tags: ["Zero Data Drag","Background Execution"]
                                },
                                {
                                    title: "Executive Strategic Decision Copilot",
                                    description: "Support leadership resource allocation decisions with driver-based models.",
                                    path: "/ai-native-sales/autonomous-gtm-command-center#executive-strategic-decision-copilot",
                                    badge: "Executive Copilot",
                                    icon: Sparkles,
                                    tags: ["Prescriptive AI","Valuation Expansion"]
                                }
                            ]
                        }
                    ]
                }
            ]
        },

        // 4. GROWTH & ACCELERATION SCIENCE
        {
            id: 'growth-acceleration-science',
            name: 'Growth Science',
            shortName: 'Growth Science',
            path: '/growth-science',
            icon: TrendingUp,
            badge: 'Scientific Revenue OS',
            summary: 'The empirical architecture of profitable scale: 9 connected capabilities across revenue physics, signal intelligence, latent discovery, forensic leakage recovery, offer engineering, and executive telemetry.',
            categories: [
          {
                    "id": "revenue-physics",
                    "title": "Revenue Physics",
                    "desc": "Understand the structural mechanics, constraints and dynamics that determine revenue performance and profitable business growth.",
                    "path": "/growth-science/revenue-physics",
                    "badge": "8 Capabilities",
                    icon: Activity,
                    "columns": [
                              {
                                        "header": "Mechanics & Dynamics",
                                        "badge": "Structural",
                                        icon: Activity,
                                        "cards": [
                                                  {
                                                            "title": "Pipeline Velocity Mechanics",
                                                            "description": "Deconstruct revenue into deterministic flow equations, driver mapping, and causal levers.",
                                                            "path": "/growth-science/revenue-physics#pipeline-velocity-mechanics",
                                                            "badge": "Driver Mapping",
                                                            icon: Activity,
                                                            "tags": [
                                                                      "Driver Mapping",
                                                                      "Parametric Equations"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Friction & Conversion Drag Quantification",
                                                            "description": "Model and accelerate the four parametric components of the revenue velocity equation.",
                                                            "path": "/growth-science/revenue-physics#friction-and-conversion-drag-quantification",
                                                            "badge": "Velocity Formula",
                                                            icon: TrendingUp,
                                                            "tags": [
                                                                      "Cash Compounding",
                                                                      "Cycle Compression"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Decay Curves & Lead Response Physics",
                                                            "description": "Isolate hidden pipeline friction, lead qualification decay, and stage latency points.",
                                                            "path": "/growth-science/revenue-physics#decay-curves-and-lead-response-physics",
                                                            "badge": "Friction Audit",
                                                            icon: AlertTriangle,
                                                            "tags": [
                                                                      "Stage Latency",
                                                                      "Drop-off Points"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Revenue Momentum & Inertia Modeling",
                                                            "description": "Identify binding operational bottlenecks capping company growth using the Theory of Constraints.",
                                                            "path": "/growth-science/revenue-physics#revenue-momentum-and-inertia-modeling",
                                                            "badge": "Bottleneck Theory",
                                                            icon: Target,
                                                            "tags": [
                                                                      "Throughput Caps",
                                                                      "Growth Ceiling"
                                                            ]
                                                  }
                                        ]
                              },
                              {
                                        "header": "Flow & Predictability",
                                        "badge": "Deterministic",
                                        icon: LineChart,
                                        "cards": [
                                                  {
                                                            "title": "Capacity-Constraint Yield Limits",
                                                            "description": "Synchronize marketing demand generation, sales execution, and customer success delivery.",
                                                            "path": "/growth-science/revenue-physics#capacity-constraint-yield-limits",
                                                            "badge": "Flow Efficiency",
                                                            icon: Workflow,
                                                            "tags": [
                                                                      "Inter-stage Sync",
                                                                      "Capacity Balance"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Sales Force Thermodynamic Output",
                                                            "description": "Locate defensible profit pools across customer segments and eliminate negative contribution margin.",
                                                            "path": "/growth-science/revenue-physics#sales-force-thermodynamic-output",
                                                            "badge": "Margin Stack",
                                                            icon: DollarSign,
                                                            "tags": [
                                                                      "Customer Deciles",
                                                                      "Contribution Margin"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Compound Expansion Velocity Physics",
                                                            "description": "Stochastic pipeline modeling and Bayesian probabilities delivering <5% quarterly forecast variance.",
                                                            "path": "/growth-science/revenue-physics#compound-expansion-velocity-physics",
                                                            "badge": "<4.5% Variance",
                                                            icon: LineChart,
                                                            "tags": [
                                                                      "Monte Carlo",
                                                                      "Objective Gating"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Critical Path Stage-Gating Laws",
                                                            "description": "Architect self-compounding commercial flywheels with unified data models and governance.",
                                                            "path": "/growth-science/revenue-physics#critical-path-stage-gating-laws",
                                                            "badge": "Operating OS",
                                                            icon: Cpu,
                                                            "tags": [
                                                                      "Revenue Flywheel",
                                                                      "Unified Architecture"
                                                            ]
                                                  }
                                        ]
                              }
                    ]
          },
          {
                    "id": "revenue-intelligence",
                    "title": "Revenue Intelligence",
                    "desc": "Transform business, customer, market and performance data into actionable revenue intelligence.",
                    "path": "/growth-science/revenue-intelligence",
                    "badge": "8 Capabilities",
                    icon: LineChart,
                    "columns": [
                              {
                                        "header": "Data & Market Sensing",
                                        "badge": "Signals",
                                        icon: Radar,
                                        "cards": [
                                                  {
                                                            "title": "Forensic Funnel Telemetry",
                                                            "description": "Consolidate and normalize multi-source transaction, CRM, and usage data into verified truth.",
                                                            "path": "/growth-science/revenue-intelligence#forensic-funnel-telemetry",
                                                            "badge": "Data Hygiene",
                                                            icon: Database,
                                                            "tags": [
                                                                      "Data Harmonization",
                                                                      "Identity Resolution"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Multi-Touch Signal Attribution",
                                                            "description": "Measure fully loaded CAC, LTV:CAC ratios, and cohort retention decay curves.",
                                                            "path": "/growth-science/revenue-intelligence#multi-touch-signal-attribution",
                                                            "badge": "LTV:CAC 4.5x",
                                                            icon: Scale,
                                                            "tags": [
                                                                      "Cohort Compounding",
                                                                      "Cost-to-Serve"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Predictive Pipeline Cohort Tracking",
                                                            "description": "Track macroeconomic shifts, regulatory compliance mandates, and segment growth rates.",
                                                            "path": "/growth-science/revenue-intelligence#predictive-pipeline-cohort-tracking",
                                                            "badge": "TAM Sensing",
                                                            icon: Globe,
                                                            "tags": [
                                                                      "Macro Trends",
                                                                      "Sector Growth"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Dark-Funnel Traffic De-Anonymization",
                                                            "description": "Capture first-party intent surges, dark-funnel buying signals, and content research activity.",
                                                            "path": "/growth-science/revenue-intelligence#dark-funnel-traffic-de-anonymization",
                                                            "badge": "Intent Velocity",
                                                            icon: Radar,
                                                            "tags": [
                                                                      "Dark Funnel",
                                                                      "Intent Scoring"
                                                            ]
                                                  }
                                        ]
                              },
                              {
                                        "header": "Performance & Insights",
                                        "badge": "Analytics",
                                        icon: BarChart3,
                                        "cards": [
                                                  {
                                                            "title": "Buyer Velocity Benchmarking",
                                                            "description": "Inspect deal progression health, stage stagnation hazards, and opportunity decay velocity.",
                                                            "path": "/growth-science/revenue-intelligence#buyer-velocity-benchmarking",
                                                            "badge": "Pipeline Health",
                                                            icon: Activity,
                                                            "tags": [
                                                                      "Deal Stagnation",
                                                                      "Hazard Rates"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Deal Slip Forensics & Telemetry",
                                                            "description": "Benchmark rep quota attainment, conversion efficiency, and territory pacing curves.",
                                                            "path": "/growth-science/revenue-intelligence#deal-slip-forensics-and-telemetry",
                                                            "badge": "Quota Pacing",
                                                            icon: TrendingUp,
                                                            "tags": [
                                                                      "Rep Attainment",
                                                                      "Conversion Benchmarks"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Win-Loss Decision Graph",
                                                            "description": "Monitor competitor pricing changes, displacement patterns, and win-loss drivers.",
                                                            "path": "/growth-science/revenue-intelligence#win-loss-decision-graph",
                                                            "badge": "Battlecards AI",
                                                            icon: AlertTriangle,
                                                            "tags": [
                                                                      "Displacement",
                                                                      "Pricing Vulnerability"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Executive Attribution HUD",
                                                            "description": "Deliver board-grade revenue briefings, forecast variance telemetry, and strategic early warnings.",
                                                            "path": "/growth-science/revenue-intelligence#executive-attribution-hud",
                                                            "badge": "Board Briefings",
                                                            icon: Sparkles,
                                                            "tags": [
                                                                      "C-Suite Briefs",
                                                                      "Predictive Alerting"
                                                            ]
                                                  }
                                        ]
                              }
                    ]
          },
          {
                    "id": "revenue-potential-discovery",
                    "title": "Revenue Potential Discovery",
                    "desc": "Discover and quantify latent revenue opportunities across markets, customers, offerings and channels.",
                    "path": "/growth-science/revenue-potential-discovery",
                    "badge": "8 Capabilities",
                    icon: Compass,
                    "columns": [
                              {
                                        "header": "Market Discovery",
                                        "badge": "Addressability",
                                        icon: Compass,
                                        "cards": [
                                                  {
                                                            "title": "TAM/SAM/SOM Algorithmic Slicing",
                                                            "description": "Bottom-up mathematical TAM reconstruction based on verified customer willingness-to-pay.",
                                                            "path": "/growth-science/revenue-potential-discovery#tam-sam-som-algorithmic-slicing",
                                                            "badge": "Bottom-Up TAM",
                                                            icon: Globe,
                                                            "tags": [
                                                                      "Verified Headroom",
                                                                      "Micro-Segments"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Latent Account Capacity Modeling",
                                                            "description": "Isolate SAM and SOM segments based on operational delivery and regulatory fit.",
                                                            "path": "/growth-science/revenue-potential-discovery#latent-account-capacity-modeling",
                                                            "badge": "Realistic SAM",
                                                            icon: Target,
                                                            "tags": [
                                                                      "Capacity Gating",
                                                                      "Realistic Headroom"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Uncaptured Pricing Headroom Finder",
                                                            "description": "Identify unserved buyer personas, adjacent verticals, and uncontested market niches.",
                                                            "path": "/growth-science/revenue-potential-discovery#uncaptured-pricing-headroom-finder",
                                                            "badge": "Profit Pools",
                                                            icon: Sparkles,
                                                            "tags": [
                                                                      "Uncontested Niches",
                                                                      "Niche Monopolies"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Territory White-Space Mapping",
                                                            "description": "Detect latent buyer search interest, unfulfilled RFP categories, and dark-funnel demand.",
                                                            "path": "/growth-science/revenue-potential-discovery#territory-white-space-mapping",
                                                            "badge": "Latent Demand",
                                                            icon: Radar,
                                                            "tags": [
                                                                      "Unmet Need",
                                                                      "Organic Influx"
                                                            ]
                                                  }
                                        ]
                              },
                              {
                                        "header": "Account & Opportunity Modeling",
                                        "badge": "Forecasting",
                                        icon: LineChart,
                                        "cards": [
                                                  {
                                                            "title": "Product Cross-Sell Frontier Analysis",
                                                            "description": "Calculate expansion headroom, multi-division sprawl, and latent ARR across installed accounts.",
                                                            "path": "/growth-science/revenue-potential-discovery#product-cross-sell-frontier-analysis",
                                                            "badge": "Expansion Map",
                                                            icon: Users,
                                                            "tags": [
                                                                      "Wallet Share",
                                                                      "Division Sprawl"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Market Adjacency Exploitation Score",
                                                            "description": "Rank emerging market wedges using RICE frameworks and risk-adjusted capital return models.",
                                                            "path": "/growth-science/revenue-potential-discovery#market-adjacency-exploitation-score",
                                                            "badge": "RICE Matrix",
                                                            icon: Scale,
                                                            "tags": [
                                                                      "Capital Prioritization",
                                                                      "Time-to-Value"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Customer Cohort Capacity Index",
                                                            "description": "Construct Monte Carlo simulations evaluating revenue capture potential under execution variants.",
                                                            "path": "/growth-science/revenue-potential-discovery#customer-cohort-capacity-index",
                                                            "badge": "Monte Carlo",
                                                            icon: Calculator,
                                                            "tags": [
                                                                      "Stochastic Modeling",
                                                                      "Sensitivity"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Executive Growth Potential Brief",
                                                            "description": "Multi-year forward ARR trajectory modeling combining TAM capture, cohort decay, and expansion.",
                                                            "path": "/growth-science/revenue-potential-discovery#executive-growth-potential-brief",
                                                            "badge": "3-Year Runway",
                                                            icon: TrendingUp,
                                                            "tags": [
                                                                      "Forward ARR",
                                                                      "Valuation Multiples"
                                                            ]
                                                  }
                                        ]
                              }
                    ]
          },
          {
                    "id": "revenue-leakage-recovery",
                    "title": "Revenue Leakage & Recovery",
                    "desc": "Identify where revenue slips away across sales, pricing, contracts, operations and customer lifecycle, and implement recovery mechanisms.",
                    "path": "/growth-science/revenue-leakage-recovery",
                    "badge": "8 Capabilities",
                    icon: Radar,
                    "columns": [
                              {
                                        "header": "Forensic Detection",
                                        "badge": "Diagnostics",
                                        icon: Radar,
                                        "cards": [
                                                  {
                                                            "title": "Forensic Margin Leak Detection",
                                                            "description": "Conduct automated full-lifecycle audits from lead capture to invoice reconciliation.",
                                                            "path": "/growth-science/revenue-leakage-recovery#forensic-margin-leak-detection",
                                                            "badge": "Full Lifecycle",
                                                            icon: Radar,
                                                            "tags": [
                                                                      "Audit Trails",
                                                                      "Cash Reconciliation"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Rampant Discounting Suppression Engine",
                                                            "description": "Uncover rogue sales discounting, unapproved rebate stacking, and pocket price erosion.",
                                                            "path": "/growth-science/revenue-leakage-recovery#rampant-discounting-suppression-engine",
                                                            "badge": "Pocket Margin",
                                                            icon: DollarSign,
                                                            "tags": [
                                                                      "Waterfall Audit",
                                                                      "Rogue Discounting"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Contract SLA Penalty Mitigation",
                                                            "description": "Predict silent account disengagement and license contraction 120 days before cancellation.",
                                                            "path": "/growth-science/revenue-leakage-recovery#contract-sla-penalty-mitigation",
                                                            "badge": "GRR 93%+",
                                                            icon: Users,
                                                            "tags": [
                                                                      "Leading Indicators",
                                                                      "Retention Defense"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Post-Close Scope Creep Monetization",
                                                            "description": "Audit deal stage stagnation, multi-quarter slippage, and phantom pipeline bloat.",
                                                            "path": "/growth-science/revenue-leakage-recovery#post-close-scope-creep-monetization",
                                                            "badge": "Funnel Audit",
                                                            icon: Activity,
                                                            "tags": [
                                                                      "Stale Deals",
                                                                      "Pipeline Velocity"
                                                            ]
                                                  }
                                        ]
                              },
                              {
                                        "header": "Margin & Prevention",
                                        "badge": "Rectification",
                                        icon: ShieldCheck,
                                        "cards": [
                                                  {
                                                            "title": "Unbilled Usage & Feature Capture",
                                                            "description": "Isolate legal redline friction, procurement stalls, and technical evaluation drop-offs.",
                                                            "path": "/growth-science/revenue-leakage-recovery#unbilled-usage-and-feature-capture",
                                                            "badge": "Late-Stage Win",
                                                            icon: AlertTriangle,
                                                            "tags": [
                                                                      "Legal Fast-Track",
                                                                      "POC Gating"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Payment Failure & Involuntary Churn Recovery",
                                                            "description": "Calculate activity-based cost-to-serve per account to eliminate margin-negative contracts.",
                                                            "path": "/growth-science/revenue-leakage-recovery#payment-failure-and-involuntary-churn-recovery",
                                                            "badge": "Cost-to-Serve",
                                                            icon: Scale,
                                                            "tags": [
                                                                      "Profit Deciles",
                                                                      "Bespoke Debt"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Partner Incentive Leakage Audit",
                                                            "description": "Deploy retroactive entitlement billing audits, modern contracts, and smart dunning.",
                                                            "path": "/growth-science/revenue-leakage-recovery#partner-incentive-leakage-audit",
                                                            "badge": "Cash Recovery",
                                                            icon: RefreshCw,
                                                            "tags": [
                                                                      "Usage Invoicing",
                                                                      "Smart Dunning"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Autonomous Revenue Remediation Suite",
                                                            "description": "Embed real-time CPQ discount guardrails and telemetry anomaly alerts to prevent future loss.",
                                                            "path": "/growth-science/revenue-leakage-recovery#autonomous-revenue-remediation-suite",
                                                            "badge": "Zero Leakage",
                                                            icon: ShieldCheck,
                                                            "tags": [
                                                                      "CPQ Guardrails",
                                                                      "Automated Meters"
                                                            ]
                                                  }
                                        ]
                              }
                    ]
          },
          {
                    "id": "revenue-bundling-offer-engineering",
                    "title": "Revenue Bundling & Offer Engineering",
                    "desc": "Design high-converting product and service bundles that expand deal size, improve margins and enhance competitive differentiation.",
                    "path": "/growth-science/revenue-bundling-offer-engineering",
                    "badge": "8 Capabilities",
                    icon: Layers,
                    "columns": [
                              {
                                        "header": "Bundling & Packaging",
                                        "badge": "Architecture",
                                        icon: Layers,
                                        "cards": [
                                                  {
                                                            "title": "Value-Metric Architectural Design",
                                                            "description": "Structure pure and mixed bundles that elevate average contract value by 40%+ without cannibalization.",
                                                            "path": "/growth-science/revenue-bundling-offer-engineering#value-metric-architectural-design",
                                                            "badge": "+41% ACV",
                                                            icon: Layers,
                                                            "tags": [
                                                                      "WTP Correlation",
                                                                      "Anti-Cannibalization"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Multi-Product Bundle Yield Optimizer",
                                                            "description": "Wrap rapid onboarding accelerators and premium SLAs around software to turn services into profit.",
                                                            "path": "/growth-science/revenue-bundling-offer-engineering#multi-product-bundle-yield-optimizer",
                                                            "badge": "Services 45% GM",
                                                            icon: Sparkles,
                                                            "tags": [
                                                                      "Onboarding Sprints",
                                                                      "Premium SLAs"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Loss-Leader Decoy Pricing Models",
                                                            "description": "Synthesize commercial risk reversal, structured payment terms, and 3-tier proposals.",
                                                            "path": "/growth-science/revenue-bundling-offer-engineering#loss-leader-decoy-pricing-models",
                                                            "badge": "Offer Win 52%",
                                                            icon: FileText,
                                                            "tags": [
                                                                      "Risk Reversal",
                                                                      "Anchor Pricing"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Platform vs Add-On Tier Engineering",
                                                            "description": "Translate technical platform features into quantified CFO business cases and Cost of Inaction models.",
                                                            "path": "/growth-science/revenue-bundling-offer-engineering#platform-vs-add-on-tier-engineering",
                                                            "badge": "CFO Business Case",
                                                            icon: Target,
                                                            "tags": [
                                                                      "EVE Quantification",
                                                                      "Cost of Inaction"
                                                            ]
                                                  }
                                        ]
                              },
                              {
                                        "header": "Expansion & Optimization",
                                        "badge": "Monetization",
                                        icon: DollarSign,
                                        "cards": [
                                                  {
                                                            "title": "Contract Term Leverage & Upfront Cash Deals",
                                                            "description": "Mine product affinity patterns and deploy co-termed bridge pricing to expand wallet share.",
                                                            "path": "/growth-science/revenue-bundling-offer-engineering#contract-term-leverage-and-upfront-cash-deals",
                                                            "badge": "Cross-Sell 44%",
                                                            icon: GitMerge,
                                                            "tags": [
                                                                      "Affinity Mining",
                                                                      "Bridge Pricing"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Modular Solution Packaging Matrix",
                                                            "description": "Align value metrics with customer business growth to achieve automated 30%+ annual contract expansion.",
                                                            "path": "/growth-science/revenue-bundling-offer-engineering#modular-solution-packaging-matrix",
                                                            "badge": "+34% Expansion",
                                                            icon: TrendingUp,
                                                            "tags": [
                                                                      "Value Metrics",
                                                                      "Consumption Tiers"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Buyer Willingness Calibration Framework",
                                                            "description": "Group capabilities into clean Good/Better/Best editions with distinct target buyer personas.",
                                                            "path": "/growth-science/revenue-bundling-offer-engineering#buyer-willingness-calibration-framework",
                                                            "badge": "Tier Alignment",
                                                            icon: Sliders,
                                                            "tags": [
                                                                      "Edition Design",
                                                                      "Feature Gating"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Executive Packaging Strategy Blueprint",
                                                            "description": "Deploy algorithmic discount guidance and automated deal desk workflows to protect margins.",
                                                            "path": "/growth-science/revenue-bundling-offer-engineering#executive-packaging-strategy-blueprint",
                                                            "badge": "Deal Desk <4h",
                                                            icon: ShieldCheck,
                                                            "tags": [
                                                                      "Dynamic Floors",
                                                                      "Margin Discipline"
                                                            ]
                                                  }
                                        ]
                              }
                    ]
          },
          {
                    "id": "value-capture-engineering",
                    "title": "Value Capture Engineering",
                    "desc": "Capture maximum economic value through scientific pricing, value realization, contract structure and monetization engineering.",
                    "path": "/growth-science/value-capture-engineering",
                    "badge": "8 Capabilities",
                    icon: DollarSign,
                    "columns": [
                              {
                                        "header": "Pricing & Quantification",
                                        "badge": "Economics",
                                        icon: DollarSign,
                                        "cards": [
                                                  {
                                                            "title": "Monetization Architecture Auditing",
                                                            "description": "Price based on quantified customer economic value rather than cost-plus or competitor benchmarks.",
                                                            "path": "/growth-science/value-capture-engineering#monetization-architecture-auditing",
                                                            "badge": "WTP Science",
                                                            icon: DollarSign,
                                                            "tags": [
                                                                      "Value Ceilings",
                                                                      "Elasticity Curves"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Outcome-Based Contract Mechanics",
                                                            "description": "Track customer production telemetry to prove verified 5x+ ROI in dollars before renewal.",
                                                            "path": "/growth-science/value-capture-engineering#outcome-based-contract-mechanics",
                                                            "badge": "6.4x ROI Proven",
                                                            icon: Calculator,
                                                            "tags": [
                                                                      "Telemetry Auditing",
                                                                      "CFO Models"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Enterprise Value-Share Formulation",
                                                            "description": "Monitor post-sale onboarding milestones and feature adoption depth to eliminate year-1 churn.",
                                                            "path": "/growth-science/value-capture-engineering#enterprise-value-share-formulation",
                                                            "badge": "Adoption Depth",
                                                            icon: CheckCircle2,
                                                            "tags": [
                                                                      "Milestone Sprints",
                                                                      "Feature Depth"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Procurement Counter-Negotiation Scripts",
                                                            "description": "Deconstruct unit economics and attribute cloud hosting costs per account to protect EBITDA.",
                                                            "path": "/growth-science/value-capture-engineering#procurement-counter-negotiation-scripts",
                                                            "badge": "77%+ Gross Margin",
                                                            icon: Scale,
                                                            "tags": [
                                                                      "COGS Allocation",
                                                                      "EBITDA Flow"
                                                            ]
                                                  }
                                        ]
                              },
                              {
                                        "header": "Contracts & Analytics",
                                        "badge": "Realization",
                                        icon: BarChart3,
                                        "cards": [
                                                  {
                                                            "title": "Price Floor Protection Guardrails",
                                                            "description": "Plug price waterfall leaks, govern deal exceptions, and compress Days Sales Outstanding (DSO).",
                                                            "path": "/growth-science/value-capture-engineering#price-floor-protection-guardrails",
                                                            "badge": "Pocket Price 84%",
                                                            icon: TrendingUp,
                                                            "tags": [
                                                                      "Waterfall Defense",
                                                                      "DSO <40d"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Expansion-Triggered Auto-Escalation",
                                                            "description": "Structure 3-year contract ramps with mandatory CPI indexation clauses to lock in expansion ARR.",
                                                            "path": "/growth-science/value-capture-engineering#expansion-triggered-auto-escalation",
                                                            "badge": "3-Year Ramps",
                                                            icon: FileText,
                                                            "tags": [
                                                                      "CPI Clauses",
                                                                      "Multi-Year TCV"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Switching Cost Defensibility Engineering",
                                                            "description": "Deploy hybrid subscription + usage consumption architectures to drive 128%+ Net Retention.",
                                                            "path": "/growth-science/value-capture-engineering#switching-cost-defensibility-engineering",
                                                            "badge": "Hybrid NRR 128%",
                                                            icon: Workflow,
                                                            "tags": [
                                                                      "Consumption Hybrid",
                                                                      "Platform Take-Rate"
                                                            ]
                                                  },
                                                  {
                                                            "title": "CFO Economic Proof Package",
                                                            "description": "Provide executive leadership with real-time deal desk BI dashboards and predictive margin forecasts.",
                                                            "path": "/growth-science/value-capture-engineering#cfo-economic-proof-package",
                                                            "badge": "Live Pricing BI",
                                                            icon: LineChart,
                                                            "tags": [
                                                                      "Forecast Precision",
                                                                      "Concession Auditing"
                                                            ]
                                                  }
                                        ]
                              }
                    ]
          },
          {
                    "id": "product-innovation-revenue-expansion",
                    "title": "Product Innovation & Revenue Expansion",
                    "desc": "Align product innovation with commercial opportunity, discovering untapped customer needs and building high-revenue products.",
                    "path": "/growth-science/product-innovation-revenue-expansion",
                    "badge": "8 Capabilities",
                    icon: Sparkles,
                    "columns": [
                              {
                                        "header": "Opportunity & PMF",
                                        "badge": "Discovery",
                                        icon: Sparkles,
                                        "cards": [
                                                  {
                                                            "title": "Commercial Feature Monetization Matrix",
                                                            "description": "Prioritize engineering sprints based on committed pipeline revenue rather than squeaky wheels.",
                                                            "path": "/growth-science/product-innovation-revenue-expansion#commercial-feature-monetization-matrix",
                                                            "badge": "Revenue Weighted",
                                                            icon: Sparkles,
                                                            "tags": [
                                                                      "Pipeline Unblocked",
                                                                      "Feature Value"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Feature-to-Revenue Sensitivity Simulation",
                                                            "description": "Uncover deep workflow friction using behavioral telemetry, rage click analysis, and pre-code LOIs.",
                                                            "path": "/growth-science/product-innovation-revenue-expansion#feature-to-revenue-sensitivity-simulation",
                                                            "badge": "Pre-Code LOIs",
                                                            icon: Compass,
                                                            "tags": [
                                                                      "JTBD Workflows",
                                                                      "Drop-Off Telemetry"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Usage-Based Consumption Expansion",
                                                            "description": "Segment quantitative PMF scores and cohort retention curves to isolate high-affinity customer tiers.",
                                                            "path": "/growth-science/product-innovation-revenue-expansion#usage-based-consumption-expansion",
                                                            "badge": "PMF Score 68%",
                                                            icon: CheckCircle2,
                                                            "tags": [
                                                                      "Cohort Asymptotes",
                                                                      "Negative PMF Filters"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Data Asset Commercialization Framework",
                                                            "description": "Manage R&D investments using 70/20/10 capital allocation and rigorous stage-gate governance.",
                                                            "path": "/growth-science/product-innovation-revenue-expansion#data-asset-commercialization-framework",
                                                            "badge": "70/20/10 R&D",
                                                            icon: Layers,
                                                            "tags": [
                                                                      "Stage-Gate Funding",
                                                                      "Risk-Adjusted NPV"
                                                            ]
                                                  }
                                        ]
                              },
                              {
                                        "header": "Streams & Scaling",
                                        "badge": "Expansion",
                                        icon: TrendingUp,
                                        "cards": [
                                                  {
                                                            "title": "API & Developer Platform Monetization",
                                                            "description": "Unlock high-margin adjacent revenue streams: embedded payments, benchmark data, and API ecosystems.",
                                                            "path": "/growth-science/product-innovation-revenue-expansion#api-and-developer-platform-monetization",
                                                            "badge": "Embedded Finance",
                                                            icon: DollarSign,
                                                            "tags": [
                                                                      "Payments 85bps",
                                                                      "Data Monetization"
                                                            ]
                                                  },
                                                  {
                                                            "title": "White-Label Revenue Multipliers",
                                                            "description": "Engineer frictionless onboarding, viral loops, and automated Product-Qualified Lead (PQL) handoffs.",
                                                            "path": "/growth-science/product-innovation-revenue-expansion#white-label-revenue-multipliers",
                                                            "badge": "PQL Win 48%",
                                                            icon: Zap,
                                                            "tags": [
                                                                      "Viral Loop K>0.5",
                                                                      "PQL Algorithmic Alert"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Product-Led Expansion Telemetry",
                                                            "description": "Conquer international geographies and specialized vertical sectors with localized compliance and SI channels.",
                                                            "path": "/growth-science/product-innovation-revenue-expansion#product-led-expansion-telemetry",
                                                            "badge": "Global Scale",
                                                            icon: Globe,
                                                            "tags": [
                                                                      "Territory Ramping",
                                                                      "Partner Co-Selling"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Next-Gen Commercial Product Roadmap",
                                                            "description": "Deploy dynamic contextual in-app paywalls and deprecate technical bloatware to maximize yield.",
                                                            "path": "/growth-science/product-innovation-revenue-expansion#next-gen-commercial-product-roadmap",
                                                            "badge": "Paywall Lift",
                                                            icon: TrendingUp,
                                                            "tags": [
                                                                      "Dynamic Paywalls",
                                                                      "Feature Sunsetting"
                                                            ]
                                                  }
                                        ]
                              }
                    ]
          },
          {
                    "id": "revenue-acceleration",
                    "title": "Revenue Acceleration",
                    "desc": "Accelerate sales cycle velocity, conversion rates and revenue execution across every go-to-market touchpoint.",
                    "path": "/growth-science/revenue-acceleration",
                    "badge": "8 Capabilities",
                    icon: Zap,
                    "columns": [
                              {
                                        "header": "Velocity & Conversion",
                                        "badge": "Speed",
                                        icon: Zap,
                                        "cards": [
                                                  {
                                                            "title": "Sales Cadence Friction Elimination",
                                                            "description": "Optimize parametric revenue velocity to dramatically accelerate cash conversion cycles.",
                                                            "path": "/growth-science/revenue-acceleration#sales-cadence-friction-elimination",
                                                            "badge": "Velocity OS",
                                                            icon: Zap,
                                                            "tags": [
                                                                      "Parametric Velocity",
                                                                      "Throughput Math"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Stage Progression Cycle Compression",
                                                            "description": "Compress enterprise deal duration by 50% using Mutual Action Plans and pre-approved legal terms.",
                                                            "path": "/growth-science/revenue-acceleration#stage-progression-cycle-compression",
                                                            "badge": "Cycle 68 Days",
                                                            icon: Clock,
                                                            "tags": [
                                                                      "Mutual Action Plans",
                                                                      "Legal Fast-Tracks"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Algorithmic Opportunity Ranking",
                                                            "description": "Enforce strict MEDDPICC objective gating and multi-threading to elevate enterprise win rates.",
                                                            "path": "/growth-science/revenue-acceleration#algorithmic-opportunity-ranking",
                                                            "badge": "Win Rate 37%+",
                                                            icon: TrendingUp,
                                                            "tags": [
                                                                      "MEDDPICC Gating",
                                                                      "Multi-Threading"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Quarter-End Slip Insurance Protocol",
                                                            "description": "Un-stick stalled opportunities using executive peer-to-peer interventions and time-bound incentives.",
                                                            "path": "/growth-science/revenue-acceleration#quarter-end-slip-insurance-protocol",
                                                            "badge": "Stalled Deal Triage",
                                                            icon: Activity,
                                                            "tags": [
                                                                      "E2E Interventions",
                                                                      "POC Charters"
                                                            ]
                                                  }
                                        ]
                              },
                              {
                                        "header": "Efficiency & Testing",
                                        "badge": "Scale",
                                        icon: Scale,
                                        "cards": [
                                                  {
                                                            "title": "Consensus Stalling Diagnostic",
                                                            "description": "Align marketing attribution with closed cash and compress inbound lead response latency under 5 minutes.",
                                                            "path": "/growth-science/revenue-acceleration#consensus-stalling-diagnostic",
                                                            "badge": "Instant Routing",
                                                            icon: Radar,
                                                            "tags": [
                                                                      "Closed-Loop ROAS",
                                                                      "Sub-5min SLA"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Rep Capacity & Output Scaling Engine",
                                                            "description": "Compress CAC payback under 12 months and automate administrative tasks to boost AE selling capacity.",
                                                            "path": "/growth-science/revenue-acceleration#rep-capacity-and-output-scaling-engine",
                                                            "badge": "Payback <12mo",
                                                            icon: DollarSign,
                                                            "tags": [
                                                                      "CAC Payback",
                                                                      "Magic Number 1.2x"
                                                            ]
                                                  },
                                                  {
                                                            "title": "High-Velocity Pipeline Telemetry",
                                                            "description": "Map account whitespace and forecast usage exhaustion to achieve 127%+ Net Revenue Retention.",
                                                            "path": "/growth-science/revenue-acceleration#high-velocity-pipeline-telemetry",
                                                            "badge": "NRR 127%+",
                                                            icon: Users,
                                                            "tags": [
                                                                      "Whitespace Mapping",
                                                                      "Division Bridges"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Autonomous Closing Orchestrator",
                                                            "description": "Run weekly statistical A/B tests across outbound messaging, sales pitch decks, and pricing tiers.",
                                                            "path": "/growth-science/revenue-acceleration#autonomous-closing-orchestrator",
                                                            "badge": "Weekly Sprints",
                                                            icon: Sliders,
                                                            "tags": [
                                                                      "ICE Framework",
                                                                      "Rapid A/B Testing"
                                                            ]
                                                  }
                                        ]
                              }
                    ]
          },
          {
                    "id": "executive-revenue-command-center",
                    "title": "Executive Revenue Command Center",
                    "desc": "Unified executive intelligence, real-time revenue performance visibility and strategic growth governance for enterprise leadership.",
                    "path": "/growth-science/executive-revenue-command-center",
                    "badge": "8 Capabilities",
                    icon: Cpu,
                    "columns": [
                              {
                                        "header": "Command & Planning",
                                        "badge": "Executive",
                                        icon: Cpu,
                                        "cards": [
                                                  {
                                                            "title": "Board-Level Revenue Cockpit",
                                                            "description": "Harmonize sales, finance, and marketing data into a single real-time verified source of truth.",
                                                            "path": "/growth-science/executive-revenue-command-center#board-level-revenue-cockpit",
                                                            "badge": "Real-Time BI",
                                                            icon: Cpu,
                                                            "tags": [
                                                                      "Single Truth",
                                                                      "Board Prep <2h"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Forecasting Scenario Simulation Engine",
                                                            "description": "Track real-time pacing curves, quota attainment, and cross-functional revenue scorecards.",
                                                            "path": "/growth-science/executive-revenue-command-center#forecasting-scenario-simulation-engine",
                                                            "badge": "Pacing Curves",
                                                            icon: Gauge,
                                                            "tags": [
                                                                      "Quota Pacing",
                                                                      "Remediation Sprints"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Commercial Burn & Capital Efficiency HUD",
                                                            "description": "Build bottoms-up sales capacity ramp models and balanced territories for predictable annual scaling.",
                                                            "path": "/growth-science/executive-revenue-command-center#commercial-burn-and-capital-efficiency-hud",
                                                            "badge": "Bottoms-Up Ramp",
                                                            icon: Target,
                                                            "tags": [
                                                                      "Capacity Models",
                                                                      "Territory Balance"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Multi-Unit RevOps Telemetry Core",
                                                            "description": "Run Monte Carlo stochastic simulations to deliver board-ready quarterly forecasts with <3% variance.",
                                                            "path": "/growth-science/executive-revenue-command-center#multi-unit-revops-telemetry-core",
                                                            "badge": "<3% Variance",
                                                            icon: LineChart,
                                                            "tags": [
                                                                      "P50/P90 Forecasts",
                                                                      "Zero Bias"
                                                            ]
                                                  }
                                        ]
                              },
                              {
                                        "header": "Profitability & Governance",
                                        "badge": "Governance",
                                        icon: ShieldCheck,
                                        "cards": [
                                                  {
                                                            "title": "Strategic Intervention Alert System",
                                                            "description": "Execute activity-based margin decomposition to identify negative-margin accounts and expand EBITDA.",
                                                            "path": "/growth-science/executive-revenue-command-center#strategic-intervention-alert-system",
                                                            "badge": "EBITDA +18%",
                                                            icon: Scale,
                                                            "tags": [
                                                                      "Profit Deciles",
                                                                      "Contribution Margin"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Headcount & Quota Capacity Matrix",
                                                            "description": "Stress-test corporate runway and capital allocation under aggressive, expected, and recessionary conditions.",
                                                            "path": "/growth-science/executive-revenue-command-center#headcount-and-quota-capacity-matrix",
                                                            "badge": "Stress-Testing",
                                                            icon: Sliders,
                                                            "tags": [
                                                                      "Runway Defense",
                                                                      "Capital Allocation"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Continuous Enterprise Valuation Monitor",
                                                            "description": "Apply expected monetary value decision trees, pre-mortem analysis, and game theory to high-stakes choices.",
                                                            "path": "/growth-science/executive-revenue-command-center#continuous-enterprise-valuation-monitor",
                                                            "badge": "Decision Trees",
                                                            icon: Sparkles,
                                                            "tags": [
                                                                      "Pre-Mortems",
                                                                      "Expected Value"
                                                            ]
                                                  },
                                                  {
                                                            "title": "Autonomous C-Suite Decision Support",
                                                            "description": "Automate global deal desk approval matrices and enforce ASC 606 revenue recognition auditability.",
                                                            "path": "/growth-science/executive-revenue-command-center#autonomous-c-suite-decision-support",
                                                            "badge": "Audit Clean",
                                                            icon: ShieldCheck,
                                                            "tags": [
                                                                      "Deal Desk Rules",
                                                                      "ASC 606 Compliance"
                                                            ]
                                                  }
                                        ]
                              }
                    ]
          }
]
        },
        {
            id: 'global-business-accelerations',
            name: 'Global Scaling',
            shortName: 'Global Scaling',
            path: '/global-acceleration',
            icon: Globe,
            badge: 'Cross-Border Scale',
            summary: 'Deterministic international revenue engineering: autonomous market validation, multi-language AI SDR agents, and global RevOps.',
            categories: [
                {
                    id: 'global-market-access',
                    title: 'Global Market Access',
                    desc: 'Validate country opportunity, TAM/SAM/SOM sizing, and regulatory burden before capital commitment',
                    path: '/global-acceleration/market-access',
                    badge: '',
                    icon: Globe,
                    columns: [
                        {
                            header: 'Market Discovery & Analysis',
                            badge: 'Validation',
                            icon: Globe,
                            cards: [
                                {
                                    title: 'Country Opportunity Analysis',
                                    description: 'Unit-economic validation ranking foreign markets by contribution margin over GDP headlines.',
                                    path: '/global-acceleration/market-access#country-opportunity-analysis',
                                    badge: 'Unit Economics',
                                    icon: Globe,
                                    tags: ['ROI Ranking', 'Contribution Margin']
                                },
                                {
                                    title: 'Market Opportunity Mapping',
                                    description: 'Systematic heat-mapping of market density, sector growth rates, and structural headroom.',
                                    path: '/global-acceleration/market-access#market-opportunity-mapping',
                                    badge: 'Market Density',
                                    icon: Target,
                                    tags: ['Territory Headroom', 'Density Score']
                                },
                                {
                                    title: 'TAM / SAM / SOM Assessment',
                                    description: 'Country-specific addressable market modeling with realistic penetration rates.',
                                    path: '/global-acceleration/market-access#tam-sam-som-assessment',
                                    badge: 'Territory Sizing',
                                    icon: Target,
                                    tags: ['Territory TAM', '<15% Variance']
                                },
                                {
                                    title: 'Competitive Intelligence',
                                    description: 'Reverse-engineering regional competitors, pricing power, distribution lock-ins, and counter-positioning.',
                                    path: '/global-acceleration/market-access#competitive-intelligence',
                                    badge: 'Incumbents',
                                    icon: ShieldCheck,
                                    tags: ['Rival Dissection', 'Win Rates']
                                }
                            ]
                        },
                        {
                            header: 'Trade & Governance',
                            badge: 'Governance',
                            icon: ShieldCheck,
                            cards: [
                                {
                                    title: 'Trade Corridor Intelligence',
                                    description: 'Analysis of bilateral trade agreements, tariffs, customs clearance dynamics, and cross-border commercial flows.',
                                    path: '/global-acceleration/market-access#trade-corridor-intelligence',
                                    badge: 'Corridors',
                                    icon: TrendingUp,
                                    tags: ['Tariff Modeling', 'Trade Flows']
                                },
                                {
                                    title: 'Regulatory Intelligence',
                                    description: 'Pre-launch data residency and sovereign compliance mapping with real-time monitoring.',
                                    path: '/global-acceleration/market-access#regulatory-intelligence',
                                    badge: 'Sovereignty',
                                    icon: Landmark,
                                    tags: ['GDPR / LGPD', 'Zero Fines']
                                },
                                {
                                    title: 'Market Entry Feasibility',
                                    description: 'Quantitative feasibility indexing assessing capital requirements, payback horizons, and local talent.',
                                    path: '/global-acceleration/market-access#market-entry-feasibility',
                                    badge: 'Feasibility',
                                    icon: Activity,
                                    tags: ['Capital Hurdle', 'Payback Horizon']
                                },
                                {
                                    title: 'Geo-Economic Risk Analysis',
                                    description: 'Scenario stress-testing against currency volatility, geopolitical exposure, and supply shocks.',
                                    path: '/global-acceleration/market-access#geo-economic-risk-analysis',
                                    badge: 'Risk Hedging',
                                    icon: Shield,
                                    tags: ['Currency Risk', 'Capital Control']
                                }
                            ]
                        }
                    ]
                },
                {
                    id: 'global-demand-networks',
                    title: 'Global Demand Networks',
                    desc: 'Algorithmic discovery of regional demand ecosystems, commercial corridors, and institutional buyers',
                    path: '/global-acceleration/demand-networks',
                    badge: '',
                    icon: Network,
                    columns: [
                        {
                            header: 'Demand & Buyer Sourcing',
                            badge: 'Direct Demand',
                            icon: Network,
                            cards: [
                                {
                                    title: 'Distributor Discovery',
                                    description: 'Algorithmic sourcing of top-quartile distributor organizations with verified regional sales reach.',
                                    path: '/global-acceleration/demand-networks#distributor-discovery',
                                    badge: 'Channel Fabric',
                                    icon: Building2,
                                    tags: ['Distributor Sourcing', 'Territory Reach']
                                },
                                {
                                    title: 'Retail Network Discovery',
                                    description: 'Precision identification of retail chains, boutique outlets, and department stores primed for placement.',
                                    path: '/global-acceleration/demand-networks#retail-network-discovery',
                                    badge: 'Retail Networks',
                                    icon: Store,
                                    tags: ['Retail Distribution', 'Shelf Placement']
                                },
                                {
                                    title: 'Importer & Buyer Discovery',
                                    description: 'Direct access to credentialed cross-border importers and corporate procurement buyers.',
                                    path: '/global-acceleration/demand-networks#importer-buyer-discovery',
                                    badge: 'Vetted Importers',
                                    icon: Network,
                                    tags: ['Direct Procurement', 'Customs Cleared']
                                },
                                {
                                    title: 'Dealer & Reseller Mapping',
                                    description: 'Exhaustive territory mapping of certified value-added resellers (VARs) and localized dealer networks.',
                                    path: '/global-acceleration/demand-networks#dealer-reseller-mapping',
                                    badge: 'Dealer Networks',
                                    icon: Users,
                                    tags: ['Certified VARs', 'Dealer Mesh']
                                }
                            ]
                        },
                        {
                            header: 'Accounts & Corridors',
                            badge: 'Ecosystems',
                            icon: Target,
                            cards: [
                                {
                                    title: 'Strategic Account Discovery',
                                    description: 'Target identification of multinational enterprise accounts with verified cross-border buying intent.',
                                    path: '/global-acceleration/demand-networks#strategic-account-discovery',
                                    badge: 'Intent Corridors',
                                    icon: Target,
                                    tags: ['Enterprise Accounts', 'Active Surge']
                                },
                                {
                                    title: 'Procurement Network Intelligence',
                                    description: 'Reverse-engineering RFP schedules, procurement cycles, and approved vendor requirements.',
                                    path: '/global-acceleration/demand-networks#procurement-network-intelligence',
                                    badge: 'Procurement Cycles',
                                    icon: Briefcase,
                                    tags: ['RFP Calendars', 'Approved Vendors']
                                },
                                {
                                    title: 'Industry Demand Ecosystem Mapping',
                                    description: 'Cross-industry relationship mapping identifying ecosystem clusters, tier-1 suppliers, and secondary buyers.',
                                    path: '/global-acceleration/demand-networks#industry-demand-ecosystem-mapping',
                                    badge: 'Ecosystem Clusters',
                                    icon: GitMerge,
                                    tags: ['Cluster Mapping', 'Tier-1 Buyers']
                                },
                                {
                                    title: 'Revenue Corridor Discovery',
                                    description: 'Longitudinal modeling of active commercial corridors with accelerating import velocity.',
                                    path: '/global-acceleration/demand-networks#revenue-corridor-discovery',
                                    badge: 'Corridor Velocity',
                                    icon: TrendingUp,
                                    tags: ['Trade Flows', 'Unmet Demand']
                                }
                            ]
                        }
                    ]
                },
                {
                    id: 'export-growth-engine',
                    title: 'Export Growth Engine',
                    desc: 'Institutional export acceleration architecture engineered to acquire foreign buyers and scale velocity',
                    path: '/global-acceleration/export-growth-engine',
                    badge: '',
                    icon: TrendingUp,
                    columns: [
                        {
                            header: 'Readiness & GTM Strategy',
                            badge: 'Foundation',
                            icon: Compass,
                            cards: [
                                {
                                    title: 'Export Readiness Assessment',
                                    description: 'Operational, compliance, and product diagnostic scoring enterprise export viability.',
                                    path: '/global-acceleration/export-growth-engine#export-readiness-assessment',
                                    badge: 'Readiness Score',
                                    icon: Compass,
                                    tags: ['Export Diagnostic', 'Readiness Score']
                                },
                                {
                                    title: 'Export GTM Strategy',
                                    description: 'End-to-end go-to-market architecture tailored to customs regimes and regional habits.',
                                    path: '/global-acceleration/export-growth-engine#export-gtm-strategy',
                                    badge: 'GTM Architecture',
                                    icon: Rocket,
                                    tags: ['Corridor Blueprint', 'Customs Regimes']
                                },
                                {
                                    title: 'International Buyer Acquisition',
                                    description: 'Multi-channel engagement securing direct commercial meetings with verified cross-border buyers.',
                                    path: '/global-acceleration/export-growth-engine#international-buyer-acquisition',
                                    badge: 'Buyer Conversion',
                                    icon: UserCheck,
                                    tags: ['Cross-Border Meetings', 'Decision Makers']
                                },
                                {
                                    title: 'Export Lead Generation',
                                    description: 'Continuous pipeline generation feeding commercial reps with pre-qualified international purchasing inquiries.',
                                    path: '/global-acceleration/export-growth-engine#export-lead-generation',
                                    badge: 'Lead Gen',
                                    icon: Zap,
                                    tags: ['Inbound Corridors', 'Pre-Qualified']
                                }
                            ]
                        },
                        {
                            header: 'Channels & Trade Programs',
                            badge: 'Execution',
                            icon: Briefcase,
                            cards: [
                                {
                                    title: 'International Channel Development',
                                    description: 'Structuring, contracting, and incentivizing foreign distribution channels for sustainable throughput.',
                                    path: '/global-acceleration/export-growth-engine#international-channel-development',
                                    badge: 'Channel Contracts',
                                    icon: Handshake,
                                    tags: ['Volume Quotas', 'Channel Incentive']
                                },
                                {
                                    title: 'Trade Promotion Programs',
                                    description: 'Strategic execution of bilateral trade missions, subsidies, and export incentives.',
                                    path: '/global-acceleration/export-growth-engine#trade-promotion-programs',
                                    badge: 'Trade Programs',
                                    icon: Award,
                                    tags: ['Export Incentives', 'Bilateral Missions']
                                },
                                {
                                    title: 'Trade Event Intelligence',
                                    description: 'Event intelligence mapping international congresses, reverse expos, and buyer delegations.',
                                    path: '/global-acceleration/export-growth-engine#trade-event-intelligence',
                                    badge: 'Event Telemetry',
                                    icon: Radar,
                                    tags: ['Congress Mapping', 'Executive Meetings']
                                },
                                {
                                    title: 'Export Revenue Programs',
                                    description: 'Structured commercial campaigns orchestrating pipeline conversion across cross-border accounts.',
                                    path: '/global-acceleration/export-growth-engine#export-revenue-programs',
                                    badge: 'Revenue Programs',
                                    icon: BarChart3,
                                    tags: ['Campaign Ops', 'Contract Execution']
                                }
                            ]
                        }
                    ]
                },
                {
                    id: 'strategic-partner-ecosystems',
                    title: 'Strategic Partner Ecosystems',
                    desc: 'Enterprise ecosystem architecture establishing co-sell alliances and master distribution networks',
                    path: '/global-acceleration/partner-ecosystems',
                    badge: '',
                    icon: Users,
                    columns: [
                        {
                            header: 'Distribution & Alliances',
                            badge: 'Indirect GTM',
                            icon: Users,
                            cards: [
                                {
                                    title: 'Channel Partner Networks',
                                    description: 'Systematic tiering and governance of multi-tier certified solution providers.',
                                    path: '/global-acceleration/partner-ecosystems#channel-partner-networks',
                                    badge: 'Network Tiering',
                                    icon: Users,
                                    tags: ['Partner Governance', 'Quota Structuring']
                                },
                                {
                                    title: 'Distributor Partnerships',
                                    description: 'Master commercial structuring aligning quotas, territory exclusivity, and margins.',
                                    path: '/global-acceleration/partner-ecosystems#distributor-partnerships',
                                    badge: 'Commercial Align',
                                    icon: Handshake,
                                    tags: ['Margin Schedules', 'Exclusivity Terms']
                                },
                                {
                                    title: 'Strategic Alliances',
                                    description: 'High-impact co-innovation and co-marketing partnerships with complementary leaders.',
                                    path: '/global-acceleration/partner-ecosystems#strategic-alliances',
                                    badge: 'Alliances',
                                    icon: Shield,
                                    tags: ['Co-Selling Fabric', 'Joint Headroom']
                                },
                                {
                                    title: 'Joint Venture Opportunities',
                                    description: 'Structured identification and commercial modeling for regional equity partnerships.',
                                    path: '/global-acceleration/partner-ecosystems#joint-venture-opportunities',
                                    badge: 'JV Structuring',
                                    icon: Scale,
                                    tags: ['Local Equity', 'Shared Governance']
                                }
                            ]
                        },
                        {
                            header: 'Integrations & Programs',
                            badge: 'Ecosystem',
                            icon: GitMerge,
                            cards: [
                                {
                                    title: 'Technology Partnerships',
                                    description: 'API and product integrations embedding your solution into dominant regional tech stacks.',
                                    path: '/global-acceleration/partner-ecosystems#technology-partnerships',
                                    badge: 'Tech Integrations',
                                    icon: Cpu,
                                    tags: ['API Ecosystem', 'Stack Embed']
                                },
                                {
                                    title: 'Industry Associations',
                                    description: 'Executive engagement and institutional sponsorship across high-influence regional industry bodies.',
                                    path: '/global-acceleration/partner-ecosystems#industry-associations',
                                    badge: 'Associations',
                                    icon: Landmark,
                                    tags: ['Industry Leadership', 'Policy Alignment']
                                },
                                {
                                    title: 'Government Trade Programs',
                                    description: 'Leveraging bilateral commerce ministries, export promotion councils, and state development grants.',
                                    path: '/global-acceleration/partner-ecosystems#government-trade-programs',
                                    badge: 'Government Grants',
                                    icon: Award,
                                    tags: ['Ministry Programs', 'Export Subsidies']
                                },
                                {
                                    title: 'Ecosystem Development',
                                    description: 'Fostering community, developer, and reseller networks that generate compounding inbound referral volume.',
                                    path: '/global-acceleration/partner-ecosystems#ecosystem-development',
                                    badge: 'Compounding Scale',
                                    icon: Network,
                                    tags: ['Inbound Referrals', 'Developer Mesh']
                                }
                            ]
                        }
                    ]
                },
                {
                    id: 'global-supply-networks',
                    title: 'Global Supply Networks',
                    desc: 'Intelligence and mapping frameworks to optimize cross-border supply chains, manufacturing, and fulfillment',
                    path: '/global-acceleration/supply-networks',
                    badge: '',
                    icon: Layers,
                    columns: [
                        {
                            header: 'Sourcing & Manufacturing',
                            badge: 'Procurement',
                            icon: Factory,
                            cards: [
                                {
                                    title: 'Supplier Discovery',
                                    description: 'Algorithmic sourcing and qualification of regional component manufacturers and OEMs.',
                                    path: '/global-acceleration/supply-networks#supplier-discovery',
                                    badge: 'Supplier Sourcing',
                                    icon: Factory,
                                    tags: ['OEM Qualification', 'Component Sourcing']
                                },
                                {
                                    title: 'Procurement Ecosystem Mapping',
                                    description: 'Complete visibility into secondary and tertiary sub-tier supplier dependencies and capacity limits.',
                                    path: '/global-acceleration/supply-networks#procurement-ecosystem-mapping',
                                    badge: 'Tier-2 Mapping',
                                    icon: Network,
                                    tags: ['Sub-Tier Visibility', 'Capacity Limits']
                                },
                                {
                                    title: 'Manufacturing Partner Discovery',
                                    description: 'Identifying ISO-certified contract manufacturers with audited capacity and quality.',
                                    path: '/global-acceleration/supply-networks#manufacturing-partner-discovery',
                                    badge: 'ISO Standards',
                                    icon: Building,
                                    tags: ['Contract Mfg', 'Audited Capacity']
                                },
                                {
                                    title: 'Logistics Network Design',
                                    description: 'Multi-modal freight optimization balancing maritime, air, and overland corridors.',
                                    path: '/global-acceleration/supply-networks#logistics-network-design',
                                    badge: 'Multi-Modal',
                                    icon: Box,
                                    tags: ['Transit Time', 'Freight Margin']
                                }
                            ]
                        },
                        {
                            header: 'Logistics & Resilience',
                            badge: 'Continuity',
                            icon: Box,
                            cards: [
                                {
                                    title: 'Vendor Intelligence',
                                    description: 'Financial health checks, ESG compliance audits, and commercial reliability scoring across suppliers.',
                                    path: '/global-acceleration/supply-networks#vendor-intelligence',
                                    badge: 'Vendor Health',
                                    icon: ShieldCheck,
                                    tags: ['Financial Audit', 'Reliability Index']
                                },
                                {
                                    title: 'Trade Route Optimization',
                                    description: 'Real-time tracking and routing around customs bottlenecks, maritime chokepoints, and tariff zones.',
                                    path: '/global-acceleration/supply-networks#trade-route-optimization',
                                    badge: 'Route Velocity',
                                    icon: Compass,
                                    tags: ['Chokepoint Bypass', 'Customs Transit']
                                },
                                {
                                    title: 'Supply Chain Risk Assessment',
                                    description: 'Vulnerability indexing for single-source dependencies and geopolitical disruption.',
                                    path: '/global-acceleration/supply-networks#supply-chain-risk-assessment',
                                    badge: 'Resilience Audit',
                                    icon: AlertCircle,
                                    tags: ['Disruption Hedging', 'Single-Source Risk']
                                },
                                {
                                    title: 'Cross-Border Operations',
                                    description: 'Streamlining customs declarations, bonded warehousing, and localized inventory fulfillment staging.',
                                    path: '/global-acceleration/supply-networks#cross-border-operations',
                                    badge: 'Bonded Warehousing',
                                    icon: Layers,
                                    tags: ['Customs Declarations', 'Local Staging']
                                }
                            ]
                        }
                    ]
                },
                {
                    id: 'global-revenue-engines',
                    title: 'Global Revenue Engines',
                    desc: 'Institutional revenue infrastructure orchestrating multi-region pipeline velocity and execution',
                    path: '/global-acceleration/revenue-engines',
                    badge: '',
                    icon: BarChart3,
                    columns: [
                        {
                            header: 'GTM Design & Territories',
                            badge: 'Infrastructure',
                            icon: Workflow,
                            cards: [
                                {
                                    title: 'Multi-Country GTM Design',
                                    description: 'Unified operating models defining regional quota ratios and compensation grids.',
                                    path: '/global-acceleration/revenue-engines#multi-country-gtm-design',
                                    badge: 'Operating Model',
                                    icon: Workflow,
                                    tags: ['Regional Quotas', 'Operating Model']
                                },
                                {
                                    title: 'Territory Planning',
                                    description: 'Dynamic account routing based on market capacity and localized language coverage.',
                                    path: '/global-acceleration/revenue-engines#territory-planning',
                                    badge: 'Dynamic Routing',
                                    icon: Compass,
                                    tags: ['Account Routing', 'Capacity Planning']
                                },
                                {
                                    title: 'Regional Revenue Hubs',
                                    description: 'Shared services blueprint for localized customer onboarding, technical pre-sales, and tier-1 support.',
                                    path: '/global-acceleration/revenue-engines#regional-revenue-hubs',
                                    badge: 'Shared Services',
                                    icon: Building2,
                                    tags: ['Regional Hubs', 'Pre-Sales Pods']
                                },
                                {
                                    title: 'Multi-Language SDR Operations',
                                    description: 'Native-fluency outbound prospecting frameworks operating across 12+ timezones.',
                                    path: '/global-acceleration/revenue-engines#multi-language-sdr-operations',
                                    badge: '24/7 Prospecting',
                                    icon: Bot,
                                    tags: ['15+ Dialects', 'Zero Response Lag']
                                }
                            ]
                        },
                        {
                            header: 'Operations & Intelligence',
                            badge: 'Velocity',
                            icon: Gauge,
                            cards: [
                                {
                                    title: 'International Pipeline Management',
                                    description: 'Unified deal inspection frameworks eliminating cross-border reporting latency and currency distortions.',
                                    path: '/global-acceleration/revenue-engines#international-pipeline-management',
                                    badge: 'Deal Inspection',
                                    icon: LineChart,
                                    tags: ['Multi-Currency CRM', 'Zero Latency']
                                },
                                {
                                    title: 'Revenue Intelligence',
                                    description: 'Algorithmic signal detection monitoring win/loss drivers and regional sales velocity.',
                                    path: '/global-acceleration/revenue-engines#revenue-intelligence',
                                    badge: 'Signal Detection',
                                    icon: Activity,
                                    tags: ['Win/Loss Drivers', 'Pipeline Velocity']
                                },
                                {
                                    title: 'Customer Success Operations',
                                    description: 'Proactive health monitoring and localized renewal playbooks preserving multi-currency Net Revenue Retention.',
                                    path: '/global-acceleration/revenue-engines#customer-success-operations',
                                    badge: 'Retention Engine',
                                    icon: UserCheck,
                                    tags: ['NRR Preservation', 'Localized Renewals']
                                },
                                {
                                    title: 'Revenue Performance Optimization',
                                    description: 'Continuous testing of messaging, pricing concessions, and contracting cycles across regional buyer cohorts.',
                                    path: '/global-acceleration/revenue-engines#revenue-performance-optimization',
                                    badge: 'Continuous Testing',
                                    icon: RefreshCw,
                                    tags: ['Discount Control', 'Contract Velocity']
                                }
                            ]
                        }
                    ]
                },
                {
                    id: 'global-capital-finance',
                    title: 'Global Capital & Finance',
                    desc: 'Financial ecosystem discovery, trade finance facilitation, and treasury advisory for expansion',
                    path: '/global-acceleration/capital-finance',
                    badge: '',
                    icon: DollarSign,
                    columns: [
                        {
                            header: 'Trade & Export Finance',
                            badge: 'Working Capital',
                            icon: DollarSign,
                            cards: [
                                {
                                    title: 'Trade Finance Solutions',
                                    description: 'Connecting letters of credit, invoice factoring, and export receivables facilities.',
                                    path: '/global-acceleration/capital-finance#trade-finance-solutions',
                                    badge: 'Credit Lines',
                                    icon: DollarSign,
                                    tags: ['LC Facility', 'Receivables Factoring']
                                },
                                {
                                    title: 'Export Financing',
                                    description: 'Navigating state export credit lines, buyer guarantees, and pre-shipment facilities.',
                                    path: '/global-acceleration/capital-finance#export-financing',
                                    badge: 'Credit Guarantees',
                                    icon: Coins,
                                    tags: ['ECA Backed', 'Pre-Shipment Lines']
                                },
                                {
                                    title: 'International Banking Networks',
                                    description: 'Mapping correspondent banking relationships for treasury and FX settlements.',
                                    path: '/global-acceleration/capital-finance#international-banking-networks',
                                    badge: 'Correspondent FX',
                                    icon: Landmark,
                                    tags: ['FX Settlement', 'Multi-Currency']
                                },
                                {
                                    title: 'Cross-Border Payments',
                                    description: 'Architecture for multi-currency merchant processing, localized payment gateways, and hedging transaction fees.',
                                    path: '/global-acceleration/capital-finance#cross-border-payments',
                                    badge: 'Multi-Currency Gateway',
                                    icon: DollarSign,
                                    tags: ['Payment Gateways', 'FX Hedging']
                                }
                            ]
                        },
                        {
                            header: 'Treasury & Institutions',
                            badge: 'Connectivity',
                            icon: Landmark,
                            cards: [
                                {
                                    title: 'Export Credit Agencies',
                                    description: 'Engaging institutional ECAs (EXIM, Euler Hermes) to mitigate buyer default risks.',
                                    path: '/global-acceleration/capital-finance#export-credit-agencies',
                                    badge: 'Default Risk',
                                    icon: ShieldCheck,
                                    tags: ['ECA Engagement', 'Sovereign Coverage']
                                },
                                {
                                    title: 'Development Finance Institutions',
                                    description: 'Exploring multilateral development finance (IFC, EBRD, ADB) for emerging market infrastructure and scale.',
                                    path: '/global-acceleration/capital-finance#development-finance-institutions',
                                    badge: 'DFI Facilities',
                                    icon: Building,
                                    tags: ['Multilateral Capital', 'Scale Facilities']
                                },
                                {
                                    title: 'Investor & Capital Access',
                                    description: 'Readiness advisory connecting cross-border ventures with international growth equity and debt syndicates.',
                                    path: '/global-acceleration/capital-finance#investor-capital-access',
                                    badge: 'Growth Syndicates',
                                    icon: TrendingUp,
                                    tags: ['Growth Equity', 'Debt Syndication']
                                },
                                {
                                    title: 'Global Treasury Advisory',
                                    description: 'Optimizing transfer pricing compliance, multi-jurisdiction tax efficiency, and dividend repatriation paths.',
                                    path: '/global-acceleration/capital-finance#global-treasury-advisory',
                                    badge: 'Treasury Advisory',
                                    icon: Scale,
                                    tags: ['Transfer Pricing', 'Repatriation Paths']
                                }
                            ]
                        }
                    ]
                },
                {
                    id: 'ai-powered-expansion',
                    title: 'AI-Powered Expansion',
                    desc: 'Autonomous AI agent architecture delivering 24/7 market telemetry, buyer prospecting, and command',
                    path: '/global-acceleration/ai-powered-expansion',
                    badge: '',
                    icon: Cpu,
                    columns: [
                        {
                            header: 'Autonomous Discovery',
                            badge: 'Swarms',
                            icon: BrainCircuit,
                            cards: [
                                {
                                    title: 'AI Market Intelligence',
                                    description: 'Continuous agentic scanning of foreign registry filings and trade journals.',
                                    path: '/global-acceleration/ai-powered-expansion#ai-market-intelligence',
                                    badge: '24/7 Radar',
                                    icon: Radar,
                                    tags: ['Registry Scans', 'Tender Monitoring']
                                },
                                {
                                    title: 'AI Buyer Discovery',
                                    description: 'Autonomous identification and enrichment of cross-border executive decision-makers.',
                                    path: '/global-acceleration/ai-powered-expansion#ai-buyer-discovery',
                                    badge: 'Autonomous Enrichment',
                                    icon: Target,
                                    tags: ['Intent Discovery', 'C-Suite Leads']
                                },
                                {
                                    title: 'AI Distributor Discovery',
                                    description: 'Automated profiling and scoring of regional distributor capacity, brand portfolios, and operational readiness.',
                                    path: '/global-acceleration/ai-powered-expansion#ai-distributor-discovery',
                                    badge: 'Distributor AI',
                                    icon: Building2,
                                    tags: ['Distributor Scoring', 'Capacity Profiling']
                                },
                                {
                                    title: 'AI Partner Matching',
                                    description: 'Algorithmic compatibility scoring matching enterprise products with regional VAR and integrator portfolios.',
                                    path: '/global-acceleration/ai-powered-expansion#ai-partner-matching',
                                    badge: 'Partner Match',
                                    icon: GitMerge,
                                    tags: ['VAR Matching', 'Compatibility Score']
                                }
                            ]
                        },
                        {
                            header: 'Agentic Operations',
                            badge: 'Autonomous Exec',
                            icon: Cpu,
                            cards: [
                                {
                                    title: 'AI Localization Engines',
                                    description: 'Context-aware adaptation of sales collateral, contracts, and filings into 15+ native business dialects.',
                                    path: '/global-acceleration/ai-powered-expansion#ai-localization-engines',
                                    badge: 'Localization Swarms',
                                    icon: Globe,
                                    tags: ['15+ Dialects', 'Legal Adaptation']
                                },
                                {
                                    title: 'AI Revenue Agents',
                                    description: '24/7 autonomous SDR and lead qualification agents conducting outbound correspondence.',
                                    path: '/global-acceleration/ai-powered-expansion#ai-revenue-agents',
                                    badge: 'Autonomous SDR',
                                    icon: Bot,
                                    tags: ['15+ Languages', 'Autonomous Pitch']
                                },
                                {
                                    title: 'Autonomous Expansion Workflows',
                                    description: 'Self-orchestrating task workflows connecting research, CRM enrichment, compliance checks, and outreach.',
                                    path: '/global-acceleration/ai-powered-expansion#autonomous-expansion-workflows',
                                    badge: 'Agent Workflows',
                                    icon: Workflow,
                                    tags: ['Orchestrated Tasks', 'CRM Integration']
                                },
                                {
                                    title: 'Global Intelligence Command Center',
                                    description: 'Unified executive telemetry dashboard aggregating pipeline and risk metrics.',
                                    path: '/global-acceleration/ai-powered-expansion#global-intelligence-command-center',
                                    badge: 'Cockpit View',
                                    icon: Gauge,
                                    tags: ['Cross-Border Telemetry', 'Risk Alerts']
                                }
                            ]
                        }
                    ]
                }
            ]
        },

        // 6. RESOURCES HUB (EXACT APPROVED 6-MENU, 33-SUBMENU ARCHITECTURE)
        {
            id: 'resources-hub',
            name: 'Resources Hub',
            shortName: 'Resources Hub',
            path: '/resources-hub',
            icon: BookOpen,
            badge: 'Knowledge Architecture',
            summary: 'Explore industry intelligence, functional playbooks, empirical models, AI frameworks, and interactive calculators.',
            categories: RESOURCES_MAIN_MENUS.map(menu => ({
                id: menu.id,
                title: menu.title,
                desc: menu.shortIntro,
                path: menu.route,
                badge: `${menu.submenus.length} Submenus`,
                icon: menu.icon,
                columns: [
                    {
                        header: `${menu.title} · Submenus (01-0${menu.submenus.length})`,
                        badge: 'Strategic',
                        icon: menu.icon,
                        cards: menu.submenus.map(sub => ({
                            title: sub.title,
                            description: sub.description,
                            path: `${menu.route}#${sub.anchor}`,
                            badge: sub.badge,
                            icon: sub.icon,
                            tags: [menu.title]
                        }))
                    }
                ]
            }))
        },
        // 7. ABOUT US
        {
            id: 'about-us',
            name: 'About Us',
            shortName: 'About Us',
            path: '/about',
            icon: Users,
            badge: 'The Platform',
            summary: 'ProfitMachines is an AI-Native Revenue Transformation Platform that helps businesses identify profitable growth opportunities, generate qualified demand, improve sales execution, optimize revenue operations, and strengthen customer growth through connected intelligence, AI, and automation.',
            categories: [
                {
                    id: 'about-profitmachines',
                    title: 'Mission & Platform',
                    desc: 'Mission, vision, core methodology, and operating principles.',
                    path: '/about',
                    badge: 'Core',
                    icon: Building2,
                    columns: [
                        {
                            header: 'Platform & Methodology',
                            badge: 'Enterprise Core',
                            icon: Building2,
                            cards: [
                                {
                                    title: 'About ProfitMachines',
                                    description: 'Mission, vision, and approach to connected revenue transformation.',
                                    path: '/about',
                                    badge: 'Platform',
                                    icon: Building2,
                                    tags: ['Mission', 'Vision']
                                },
                                {
                                    title: 'Value Engineering Roadmap',
                                    description: 'Operating at Frontier Scale: 5-stage milestone realization from T+2 to T+12.',
                                    path: '/about#roadmap',
                                    badge: 'Roadmap',
                                    icon: Layers,
                                    tags: ['Frontier Scale', 'Milestones']
                                },
                                {
                                    title: '6 Architecture Pillars',
                                    description: 'From Signal Inference to AI Trust & Enterprise Data Isolation.',
                                    path: '/about#capabilities',
                                    badge: 'Pillars',
                                    icon: Target,
                                    tags: ['6 Pillars', 'Architecture']
                                },
                                {
                                    title: 'Radical Engineering Precision',
                                    description: 'Empirical velocity, radical transparency, and measurable ARR compounding.',
                                    path: '/about#principles',
                                    badge: 'Principles',
                                    icon: ShieldCheck,
                                    tags: ['Values', 'Governance']
                                }
                            ]
                        }
                    ]
                },
                {
                    id: 'leadership-teams',
                    title: 'Leadership & Teams',
                    desc: 'Executive architects, functional practice leads, and revenue engineers.',
                    path: '/leadership',
                    badge: 'Cadre',
                    icon: Users,
                    columns: [
                        {
                            header: 'Leadership & Functional Teams',
                            badge: 'Advisory Leads',
                            icon: Users,
                            cards: [
                                {
                                    title: 'Executive Leadership',
                                    description: 'Founders, CROs, and forward-deployed commercial advisory partners.',
                                    path: '/leadership#role-of-leadership',
                                    badge: 'Leadership',
                                    icon: Users,
                                    tags: ['Executive', 'Advisory']
                                },
                                {
                                    title: 'Revenue Strategy & Sales',
                                    description: 'High-velocity pipeline acceleration and enterprise deal execution leads.',
                                    path: '/leadership#revenue-strategy',
                                    badge: 'Commercial',
                                    icon: BrainCircuit,
                                    tags: ['Pipeline', 'Enterprise']
                                },
                                {
                                    title: 'AI & Automation Engineering',
                                    description: 'Autonomous SDR agents, LLM telemetry, and predictive modeling cadre.',
                                    path: '/leadership#ai-engineering',
                                    badge: 'Engineering',
                                    icon: Sparkles,
                                    tags: ['AI Agents', 'Telemetry']
                                },
                                {
                                    title: 'Revenue Operations & Scale',
                                    description: 'Sovereign compliance, CRM data architecture, and retention specialists.',
                                    path: '/leadership#platform-engineering',
                                    badge: 'RevOps',
                                    icon: BarChart3,
                                    tags: ['Compliance', 'Retain']
                                }
                            ]
                        }
                    ]
                },
                {
                    id: 'careers-fellowships',
                    title: 'Careers & Fellowships',
                    desc: 'Join the team building autonomous commercial platforms and research fellowships.',
                    path: '/careers',
                    badge: 'Hiring & R&D',
                    icon: Award,
                    columns: [
                        {
                            header: 'Talent & Fellowships',
                            badge: 'Join Us',
                            icon: Award,
                            cards: [
                                {
                                    title: 'Careers & Open Roles',
                                    description: 'Forward-deployed engineering, sales architecture, and GTM consulting positions.',
                                    path: '/careers',
                                    badge: 'Open Roles',
                                    icon: Award,
                                    tags: ['Hiring', 'Positions']
                                },
                                {
                                    title: 'AI Revenue Fellowships',
                                    description: '6-month intensive research and applied commercial AI tracks for innovators.',
                                    path: '/careers#fellowships',
                                    badge: 'Research',
                                    icon: Sparkles,
                                    tags: ['Fellowships', 'R&D']
                                },
                                {
                                    title: 'Engineering Culture',
                                    description: 'Radical ownership, zero bureaucracy, and merit-first execution standards.',
                                    path: '/careers#culture',
                                    badge: 'Culture',
                                    icon: ShieldCheck,
                                    tags: ['Ownership', 'Merit']
                                },
                                {
                                    title: 'Direct Application Intake',
                                    description: 'Confidential application portal and portfolio evaluation pipeline.',
                                    path: '/careers#apply',
                                    badge: 'Apply',
                                    icon: ArrowUpRight,
                                    tags: ['Portal', 'Fast Review']
                                }
                            ]
                        }
                    ]
                },
                {
                    id: 'global-presence-hubs',
                    title: 'Global Presence',
                    desc: 'Operating hubs across Tampa, Singapore, Bengaluru, and Mumbai.',
                    path: '/global-presence',
                    badge: '4 Hubs',
                    icon: Globe,
                    columns: [
                        {
                            header: 'Operating Hubs & Trade Corridors',
                            badge: 'Global Coverage',
                            icon: Globe,
                            cards: [
                                {
                                    title: 'Americas Hub (Tampa, FL)',
                                    description: 'North American headquarters, executive briefing center, and GTM advisory.',
                                    path: '/global-presence#tampa',
                                    badge: 'Americas',
                                    icon: Globe,
                                    tags: ['Tampa HQ', 'US East']
                                },
                                {
                                    title: 'Asia-Pacific Hub (Singapore)',
                                    description: 'Cross-border expansion office and sovereign APAC compliance center.',
                                    path: '/global-presence#singapore',
                                    badge: 'APAC',
                                    icon: Globe,
                                    tags: ['Singapore', 'Cross-Border']
                                },
                                {
                                    title: 'India Centers (Bengaluru & Mumbai)',
                                    description: 'Deep-tech AI research laboratories and 24/7 revenue telemetry operations.',
                                    path: '/global-presence#india',
                                    badge: 'India Labs',
                                    icon: Building2,
                                    tags: ['Bengaluru', 'Mumbai']
                                },
                                {
                                    title: 'Sovereign Delivery Model',
                                    description: 'Zero data transfer across borders with local compliance and strict NDAs.',
                                    path: '/global-presence#sovereignty',
                                    badge: 'Compliance',
                                    icon: ShieldCheck,
                                    tags: ['Sovereign', '20+ Reg.']
                                }
                            ]
                        }
                    ]
                },
                {
                    id: 'blog-insights',
                    title: 'Blog & Insights',
                    desc: 'Revenue growth knowledge, empirical research, and operational playbooks.',
                    path: '/blog',
                    badge: 'Editorial',
                    icon: BookOpen,
                    columns: [
                        {
                            header: 'Knowledge & Playbooks',
                            badge: 'Editorial Archive',
                            icon: BookOpen,
                            cards: [
                                {
                                    title: 'Executive Playbooks',
                                    description: 'Actionable frameworks for pipeline acceleration and dark-funnel interception.',
                                    path: '/blog#sales-accel',
                                    badge: 'Playbooks',
                                    icon: BookOpen,
                                    tags: ['GTM Guides', 'Tactics']
                                },
                                {
                                    title: 'Revenue Physics & Telemetry',
                                    description: 'Mathematical research on lead response decay curves and forecast science.',
                                    path: '/blog#lead-response-decay-curve',
                                    badge: 'Empirical Data',
                                    icon: BarChart3,
                                    tags: ['Decay Curve', 'Physics']
                                },
                                {
                                    title: 'AI Sales Agents in Action',
                                    description: 'Autonomous SDR orchestration, committee mapping, and pipeline compounding.',
                                    path: '/blog#ai-sales',
                                    badge: 'AI Systems',
                                    icon: BrainCircuit,
                                    tags: ['Agents', 'Automation']
                                },
                                {
                                    title: 'Case Study Dispatches',
                                    description: 'Real-world deployment outcomes, ARR lift breakdowns, and post-mortems.',
                                    path: '/blog#library',
                                    badge: 'Audited Proof',
                                    icon: Award,
                                    tags: ['Audited ROI', 'Dispatches']
                                }
                            ]
                        }
                    ]
                },
                {
                    id: 'contact-inquiries',
                    title: 'Contact & Inquiries',
                    desc: 'Start a confidential scoping conversation with our revenue architects.',
                    path: '/contact',
                    badge: 'Strict NDA',
                    icon: Phone,
                    columns: [
                        {
                            header: 'Consultation & Scoping Channels',
                            badge: 'Confidential Access',
                            icon: Phone,
                            cards: [
                                {
                                    title: 'Schedule Executive Briefing',
                                    description: 'Direct 30-minute strategic consultation with our revenue transformation architects.',
                                    path: '/contact#schedule',
                                    badge: '30-Min Call',
                                    icon: Phone,
                                    tags: ['Scoping Call', 'Diagnostic']
                                },
                                {
                                    title: 'Confidential NDA Intake',
                                    description: 'Secure, legally binding mutual NDA intake for boards and diligence teams.',
                                    path: '/contact#nda',
                                    badge: 'Mutual NDA',
                                    icon: ShieldCheck,
                                    tags: ['Zero-Leakage', 'Confidential']
                                },
                                {
                                    title: 'Direct Office Directory',
                                    description: 'Direct contact coordinates for Tampa, Singapore, Bengaluru, and Mumbai.',
                                    path: '/contact#locations',
                                    badge: 'Directory',
                                    icon: Globe,
                                    tags: ['Direct Lines', 'Offices']
                                },
                                {
                                    title: 'Alliance & Partner Network',
                                    description: 'Enterprise integration partners, PE/VC portfolio acceleration inquiries.',
                                    path: '/contact#partners',
                                    badge: 'Partnership',
                                    icon: Users,
                                    tags: ['PE / VC', 'Alliances']
                                }
                            ]
                        }
                    ]
                }
            ]
        }
    ], []);

    // Active menu item object
    const currentMenu = useMemo(() => {
        return mainMenus.find(m => m.id === activeMenuId) || null;
    }, [mainMenus, activeMenuId]);

    // Active category object within current menu
    const currentCategory = useMemo(() => {
        if (!currentMenu || currentMenu.categories.length === 0) return null;
        return currentMenu.categories.find(c => c.id === activeCategoryId) || currentMenu.categories[0];
    }, [currentMenu, activeCategoryId]);

    // Handle mouse enter for desktop navigation item
    const handleMenuMouseEnter = (menuId: string) => {
        if (closeTimeoutRef.current) {
            clearTimeout(closeTimeoutRef.current);
            closeTimeoutRef.current = null;
        }
        const menu = mainMenus.find(m => m.id === menuId);
        if (!menu || !menu.categories || menu.categories.length === 0) {
            setActiveMenuId(null);
            return;
        }
        setActiveMenuId(menuId);
        if (menu.categories[0]) setActiveCategoryId(menu.categories[0].id);
    };

    // Handle mouse leave with intentional 250ms hover-bridge to prevent accidental closing
    const handleMenuMouseLeave = () => {
        if (closeTimeoutRef.current) {
            clearTimeout(closeTimeoutRef.current);
        }
        closeTimeoutRef.current = setTimeout(() => {
            setActiveMenuId(null);
        }, 250);
    };

    // Close on route change or hash change, ensuring body scroll is cleanly restored
    useEffect(() => {
        setActiveMenuId(null);
        setMobileOpen(false);
        setSearchOpen(false);
        document.body.style.overflow = '';
    }, [location.pathname, location.hash]);

    // Prevent background scrolling when mobile menu drawer is open
    useEffect(() => {
        if (mobileOpen) {
            const originalOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
            return () => {
                document.body.style.overflow = originalOverflow;
            };
        }
    }, [mobileOpen]);

    // Keyboard handlers (Escape key closes drawer, mega-menu, search)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setActiveMenuId(null);
                setSearchOpen(false);
                setMobileOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    // Outside click handler to immediately close mega-menu when clicking elsewhere
    useEffect(() => {
        const handleOutsideClick = (e: MouseEvent) => {
            if (navRef.current && !navRef.current.contains(e.target as Node)) {
                setActiveMenuId(null);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, []);

    // Toggle top-level menu in mobile accordion
    const toggleMobileMenu = (menuId: string) => {
        setMobileExpandedMenu(prev => {
            const next = prev === menuId ? null : menuId;
            if (next) {
                const targetMenu = mainMenus.find(m => m.id === next);
                if (targetMenu && targetMenu.categories && targetMenu.categories.length > 0 && targetMenu.categories[0]) {
                    setMobileExpandedCategories(catPrev => ({
                        ...catPrev,
                        [targetMenu.categories[0].id]: true
                    }));
                }
            }
            return next;
        });
    };

    // Toggle category inside menu in mobile accordion
    const toggleMobileCategory = (catId: string, e?: React.MouseEvent) => {
        if (e) {
            e.stopPropagation();
        }
        setMobileExpandedCategories(prev => ({
            ...prev,
            [catId]: !prev[catId]
        }));
    };

    // Check if route matches main menu
    const isMenuActive = (menu: MainMenuItem) => {
        if (location.pathname === menu.path) return true;
        if (menu.id === 'offerings' && location.pathname.startsWith('/offerings')) return true;
        if (menu.id === 'industries' && location.pathname.startsWith('/industries')) return true;
        if (menu.path !== '/' && location.pathname.startsWith(menu.path)) return true;
        if (menu.id === 'ai-native-sales' && (location.pathname.startsWith('/ai-') || location.pathname.startsWith('/solutions'))) return true;
        if (menu.id === 'growth-acceleration-science' && (location.pathname.startsWith('/growth-') || location.pathname === '/revenue-acceleration')) return true;
        if (menu.id === 'global-business-accelerations' && (location.pathname === '/demand-pulse' || location.pathname.startsWith('/global-'))) return true;
        if (menu.id === 'case-studies' && (location.pathname === '/outcomes' || location.pathname === '/use-cases' || location.pathname === '/case-studies')) return true;
        if (menu.id === 'about-us' && (
            location.pathname === '/company' || 
            location.pathname === '/about' || 
            location.pathname === '/about-us' ||
            location.pathname === '/leadership' ||
            location.pathname === '/careers' ||
            location.pathname === '/career' ||
            location.pathname === '/global-presence' ||
            location.pathname === '/offices' ||
            location.pathname === '/blog' ||
            location.pathname === '/resources' ||
            location.pathname === '/contact'
        )) return true;
        return false;
    };

    // Flatten all items for search
    const allSearchItems = useMemo(() => {
        const results: { title: string; desc: string; path: string; menu: string; category: string }[] = [];
        mainMenus.forEach(m => {
            m.categories.forEach(c => {
                c.columns.forEach(col => {
                    col.cards.forEach(card => {
                        results.push({
                            title: card.title,
                            desc: card.description,
                            path: card.path,
                            menu: m.name,
                            category: c.title
                        });
                    });
                });
            });
        });
        return results;
    }, [mainMenus]);

    const filteredSearchResults = useMemo(() => {
        if (!searchQuery.trim()) return [];
        const q = searchQuery.toLowerCase().trim();
        return allSearchItems.filter(item => 
            item.title.toLowerCase().includes(q) ||
            item.desc.toLowerCase().includes(q) ||
            item.menu.toLowerCase().includes(q) ||
            item.category.toLowerCase().includes(q)
        ).slice(0, 10);
    }, [allSearchItems, searchQuery]);

    // Current spotlight item for the active mega-menu
    const activeSpotlight = (currentMenu && spotlightConfigs[currentMenu.id]) || spotlightConfigs['offerings'];

    // Smooth navigation helper for sub-menu and sub-sub menu clicks with hashes
    const handleSubMenuCardClick = (path: string) => {
        if (closeTimeoutRef.current) {
            clearTimeout(closeTimeoutRef.current);
            closeTimeoutRef.current = null;
        }
        setActiveMenuId(null);
        setMobileOpen(false);
        document.body.style.overflow = '';

        if (path.includes('#')) {
            const [targetPath, rawHash] = path.split('#');
            const hash = decodeURIComponent(rawHash);

            // Notify document listeners to prepare or expand target panels
            window.dispatchEvent(new CustomEvent('pm:hash-navigate', { detail: { path, hash } }));

            const performScroll = () => {
                const el = document.getElementById(hash) || 
                           document.getElementById(hash.toLowerCase()) ||
                           document.querySelector('[name="' + hash + '"]') ||
                           document.querySelector('[data-section-id="' + hash + '"]') ||
                           document.querySelector('[data-section-id="' + hash.toLowerCase() + '"]');
                if (el) {
                    const navOffset = 95;
                    const elementPosition = el.getBoundingClientRect().top + window.pageYOffset;
                    const offsetPosition = Math.max(0, elementPosition - navOffset);
                    window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
                    return true;
                }
                return false;
            };

            // Immediate scroll if already on the destination page
            if (location.pathname === targetPath || (!targetPath && location.pathname)) {
                if (!performScroll()) {
                    setTimeout(performScroll, 80);
                    setTimeout(performScroll, 250);
                }
            }
        }
    };

    return (
        <div ref={navRef} className="fixed top-0 left-0 right-0 z-50 select-none bg-white border-b border-slate-200 shadow-xs">
            {/* ── TOP HORIZONTAL HEADER BAR (CLEAN WHITE HIGH-CONTRAST ENTERPRISE HEADER) ── */}
            <header className="h-16 lg:h-[72px] bg-white px-3 sm:px-4 lg:px-4 xl:px-6 2xl:px-8 flex items-center justify-between transition-all relative z-50 max-w-[1920px] mx-auto w-full">
                {/* Left: Brand Logo */}
                <div className="flex items-center gap-2 xl:gap-3 shrink-0">
                    <Link to="/" className="flex items-center gap-2 group shrink-0">
                        <div className="w-8 h-8 xl:w-9 xl:h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-extrabold text-xs xl:text-sm shadow-md shadow-blue-600/30 group-hover:scale-105 transition-transform shrink-0">
                            PM
                        </div>
                        <div className="text-sm sm:text-base xl:text-lg 2xl:text-xl font-extrabold tracking-tight text-[#020617] font-heading whitespace-nowrap">
                            <span>Profit</span><span className="text-[#2563EB]">Machines</span>
                        </div>
                    </Link>

                    <div className="hidden min-[1680px]:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-[10px] font-bold shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] animate-pulse" />
                        <span>Enterprise v2.4</span>
                    </div>
                </div>

                {/* Center: 7 Main Menus Horizontally (>= xl) */}
                <nav className="hidden xl:flex items-center gap-0.5 xl:gap-1 2xl:gap-1.5 h-full whitespace-nowrap shrink-0">
                    {mainMenus.map((menu) => {
                        const isCurrentActive = isMenuActive(menu);
                        const isDropdownOpen = activeMenuId === menu.id;
                        const hasSubNav = menu.categories && menu.categories.length > 0;

                        return (
                            <div
                                key={menu.id}
                                className="relative h-full flex items-center shrink-0"
                                onMouseEnter={hasSubNav ? () => handleMenuMouseEnter(menu.id) : undefined}
                            >
                                <div
                                    className={`flex items-center rounded-xl text-xs xl:text-[12.5px] 2xl:text-sm font-semibold tracking-tight transition-all duration-150 whitespace-nowrap shrink-0 ${
                                        isDropdownOpen
                                            ? 'bg-[#2563EB] text-white shadow-sm font-bold'
                                            : isCurrentActive
                                                ? 'text-[#2563EB] font-bold bg-blue-50'
                                                : 'text-[#020617] hover:text-[#2563EB] hover:bg-slate-100'
                                    }`}
                                >
                                    <Link
                                        to={menu.path}
                                        onClick={() => setActiveMenuId(null)}
                                        className={`px-2 xl:px-2.5 py-1.5 xl:py-2 flex items-center cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                                            !hasSubNav ? 'px-2.5 xl:px-3' : ''
                                        }`}
                                    >
                                        <span className="whitespace-nowrap shrink-0 select-none">{menu.shortName || menu.name}</span>
                                    </Link>
                                    {hasSubNav && (
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                if (activeMenuId === menu.id) {
                                                    setActiveMenuId(null);
                                                } else {
                                                    handleMenuMouseEnter(menu.id);
                                                }
                                            }}
                                            aria-label={`Toggle ${menu.name} dropdown`}
                                            className={`pr-1.5 py-1.5 xl:py-2 pl-0 cursor-pointer transition-colors shrink-0 ${
                                                isDropdownOpen ? 'text-white' : 'text-slate-600 hover:text-[#2563EB]'
                                            }`}
                                        >
                                            <ChevronDown
                                                className={`w-3 h-3 transition-transform duration-200 shrink-0 ${
                                                    isDropdownOpen ? 'rotate-180 text-white' : ''
                                                }`}
                                            />
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}

                    {/* Protected Sales Calculators Menu (Visible when Authenticated) */}
                    {isAuthenticated && (
                        <div className="relative h-full flex items-center shrink-0">
                            <Link
                                to="/sales-calculators"
                                onClick={() => setActiveMenuId(null)}
                                className={`flex items-center gap-1.5 px-2 xl:px-2.5 py-1.5 xl:py-2 rounded-xl text-xs xl:text-[12.5px] 2xl:text-sm font-semibold tracking-tight transition-all duration-150 whitespace-nowrap shrink-0 ${
                                    location.pathname.startsWith('/sales-calculators')
                                        ? 'bg-blue-600 text-white shadow-sm font-bold'
                                        : 'text-[#020617] hover:text-[#2563EB] hover:bg-blue-50'
                                }`}
                            >
                                <Calculator className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                                <span className="hidden 2xl:inline">Sales Calculators</span>
                                <span className="2xl:hidden">Calculators</span>
                                <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300/60">
                                    PRO
                                </span>
                            </Link>
                        </div>
                    )}
                </nav>

                {/* Right: Actions */}
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-1 sm:ml-2">
                    {/* Search Trigger Button with Shortcut Pill */}
                    <button
                        type="button"
                        onClick={() => setSearchOpen(true)}
                        className="h-9 sm:h-10 px-2 sm:px-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-[#020617] border border-slate-300 hover:border-slate-400 transition-all flex items-center gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
                        aria-label="Search directory"
                    >
                        <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-700 shrink-0" />
                        <span className="hidden md:inline font-semibold text-[#020617]">Search</span>
                        <kbd className="hidden 2xl:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-slate-700 bg-white border border-slate-300 rounded">
                            ⌘K
                        </kbd>
                    </button>

                    {/* Book Strategic Consultation Button */}
                    <Link
                        to="/book-consultation"
                        className={`${isAuthenticated ? 'hidden 2xl:inline-flex' : 'hidden sm:inline-flex'} items-center gap-1.5 bg-[#2563EB] hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-xs xl:text-sm px-3 xl:px-4 py-2 sm:py-2.5 rounded-xl transition-all shadow-md shadow-blue-600/25 hover:-translate-y-px whitespace-nowrap shrink-0 min-h-[38px] sm:min-h-[40px]`}
                    >
                        <span className="whitespace-nowrap">Get Revenue Audit</span>
                        <ArrowUpRight className="w-4 h-4 shrink-0" />
                    </Link>

                    {/* Sign In / User Profile & Sign Out Button */}
                    {!isAuthenticated ? (
                        <Link
                            to="/sign-in"
                            className="inline-flex items-center gap-1.5 bg-white hover:bg-blue-50 text-[#020617] hover:text-[#2563EB] border border-slate-300 hover:border-[#2563EB] font-bold text-xs xl:text-sm px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl transition-all hover:-translate-y-px whitespace-nowrap shrink-0 min-h-[38px] sm:min-h-[40px]"
                        >
                            <LogIn className="w-4 h-4 shrink-0 text-[#2563EB]" />
                            <span>Sign In</span>
                        </Link>
                    ) : (
                        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                            {/* User Account Pill with Dropdown */}
                            <div className="relative shrink-0" ref={userMenuRef}>
                                <button
                                    type="button"
                                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                                    className="flex items-center gap-1.5 sm:gap-2 h-9 sm:h-10 px-2 sm:px-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-300 text-[#020617] text-xs font-semibold transition-all cursor-pointer"
                                    aria-label="User account menu"
                                >
                                    <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center text-[11px] font-bold shadow-xs">
                                        {(user?.fullName || user?.userId || 'U').slice(0, 1).toUpperCase()}
                                    </div>
                                    <span className="hidden sm:inline max-w-[90px] xl:max-w-[110px] truncate text-[#020617] font-bold">
                                        {user?.userId || user?.fullName}
                                    </span>
                                    <ChevronDown className={`w-3.5 h-3.5 text-slate-600 transition-transform ${userMenuOpen ? 'rotate-180 text-[#2563EB]' : ''}`} />
                                </button>

                                {/* Dropdown Menu */}
                                {userMenuOpen && (
                                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-2 z-50 animate-in fade-in slide-in-from-top-1">
                                        <div className="px-3.5 py-2.5 border-b border-slate-100">
                                            <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Signed in as</div>
                                            <div className="font-bold text-sm text-slate-900 truncate">{user?.fullName}</div>
                                            <div className="text-xs text-slate-500 truncate">@{user?.userId} {user?.company ? `• ${user?.company}` : ''}</div>
                                        </div>

                                        <div className="py-1">
                                            <Link
                                                to="/sales-calculators"
                                                onClick={() => setUserMenuOpen(false)}
                                                className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-blue-600 hover:bg-blue-50/70 transition-colors"
                                            >
                                                <Calculator className="w-4 h-4 text-blue-600" />
                                                <span>Sales Calculators Suite</span>
                                                <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700">PRO</span>
                                            </Link>
                                        </div>

                                        <div className="pt-1 border-t border-slate-100">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setUserMenuOpen(false);
                                                    logout();
                                                }}
                                                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left"
                                            >
                                                <LogOut className="w-4 h-4 text-rose-500" />
                                                <span>Sign Out</span>
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Direct User-Friendly Sign Out Button */}
                            <button
                                type="button"
                                onClick={() => {
                                    setUserMenuOpen(false);
                                    logout();
                                }}
                                className="inline-flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-700 hover:text-rose-800 border border-rose-200 hover:border-rose-300 font-bold text-xs xl:text-sm px-2.5 sm:px-3 py-2 sm:py-2.5 rounded-xl transition-all shadow-2xs hover:shadow-xs cursor-pointer whitespace-nowrap min-h-[38px] sm:min-h-[40px]"
                                title="Sign out of your account"
                            >
                                <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-600 shrink-0" />
                                <span>Sign Out</span>
                            </button>
                        </div>
                    )}

                    {/* Mobile Hamburger Button (< xl) */}
                    <button
                        type="button"
                        onClick={() => setMobileOpen(!mobileOpen)}
                        className="xl:hidden w-11 h-11 flex items-center justify-center rounded-xl text-[#020617] hover:bg-slate-100 transition-colors ml-0.5 sm:ml-1 shrink-0 cursor-pointer"
                        aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
                        aria-expanded={mobileOpen}
                        aria-controls="mobile-navigation-drawer"
                    >
                        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                    </button>
                </div>
            </header>

            {/* ── FLOATING MEGA-MENU DROPDOWN PANEL (UNIFIED COMPACT PROFITMACHINES DESIGN FOR ALL MENUS) ── */}
            {currentMenu && currentMenu.categories && currentMenu.categories.length > 0 && currentCategory && (() => {
                const activeConfig = menuPresentationConfigs[currentMenu.id] || menuPresentationConfigs['offerings'];
                const categoryConfig = (offeringsArchitecture.find(c => c.id === currentCategory.id) || industriesArchitecture.find(c => c.id === currentCategory.id)) as any;
                const displayOutcomeBadge = categoryConfig?.keyRevenueOutcome || activeConfig?.outcomeBadge || '';
                const displayRecommendedFor = categoryConfig?.recommendedIndustries || categoryConfig?.recommendedAudience || activeConfig?.recommendedFor || [];
                const displayBusinessImpacts = categoryConfig?.businessImpacts || activeConfig?.businessImpacts || [];
                const allLinks = currentCategory?.columns ? currentCategory.columns.flatMap((col: any) => col.cards || []) : [];
                const isOfferingsMenu = currentMenu.id === 'offerings';
                const isIndustriesMenu = currentMenu.id === 'industries';
                const isAiSalesMenu = currentMenu.id === 'ai-native-sales';
                const isGrowthScienceMenu = currentMenu.id === 'growth-acceleration-science' || currentMenu.id === 'growth-science';
                const isGlobalScalingMenu = currentMenu.id === 'global-business-accelerations';
                const isResourcesHubMenu = currentMenu.id === 'resources-hub';
                const isThreeZoneMenu = isOfferingsMenu || isIndustriesMenu || isAiSalesMenu || isGrowthScienceMenu || isGlobalScalingMenu || isResourcesHubMenu;
                const currentVisual = isIndustriesMenu
                    ? (industriesVisualShowcase[currentCategory.id] || industriesVisualShowcase['b2b'])
                    : isAiSalesMenu
                    ? (aiSalesVisualShowcase[currentCategory.id] || aiSalesVisualShowcase['revenue-intelligence'])
                    : isGrowthScienceMenu
                    ? (growthScienceVisualShowcase[currentCategory.id] || growthScienceVisualShowcase['revenue-physics'])
                    : isGlobalScalingMenu
                    ? (globalScalingVisualShowcase[currentCategory.id] || globalScalingVisualShowcase['global-market-access'])
                    : isResourcesHubMenu
                    ? (resourcesHubVisualShowcase[currentCategory.id] || resourcesHubVisualShowcase['industry-functional-intelligence'])
                    : (offeringsVisualShowcase[currentCategory.id] || offeringsVisualShowcase['profit-pool-discovery']);

                return (
                    <div
                        className="hidden xl:block fixed left-0 right-0 top-16 lg:top-[72px] z-40 transition-all duration-200 animate-in fade-in slide-in-from-top-2"
                        onMouseEnter={() => {
                            if (closeTimeoutRef.current) {
                                clearTimeout(closeTimeoutRef.current);
                                closeTimeoutRef.current = null;
                            }
                        }}
                        onMouseLeave={handleMenuMouseLeave}
                    >
                        {/* Backdrop click dismisser */}
                        <div
                            className="fixed inset-0 bg-slate-900/20 backdrop-blur-2xs -z-10"
                            onClick={() => setActiveMenuId(null)}
                        />

                        {/* Unified Compact Mega-Menu Container (ProfitMachines Slate/Blue Palette - ZERO EXCESS WHITESPACE) */}
                        <div className={`${isThreeZoneMenu ? 'max-w-[1360px]' : 'max-w-[1220px]'} mx-auto px-4 sm:px-6 lg:px-8 pt-1`}>
                            <div className="bg-white rounded-2xl shadow-xl border border-slate-200/90 ring-1 ring-slate-900/5 overflow-hidden flex flex-col">
                                <div className="flex flex-col lg:flex-row items-stretch">
                                    {/* ── ZONE 1: LEFT CATEGORY NAVIGATION ── */}
                                    <aside className={`w-full ${isThreeZoneMenu ? 'lg:w-[280px] xl:w-[305px]' : 'lg:w-[260px] xl:w-[275px]'} bg-slate-50/95 text-slate-900 ${currentMenu.id === 'resources-hub' ? 'p-2.5 sm:p-3' : 'p-3 sm:p-3.5'} flex flex-col justify-between shrink-0 border-r border-slate-200/80`}>
                                            <div className={`${currentMenu.categories.length > 7 ? 'space-y-1.5' : 'space-y-2'}`}>
                                                {/* Section Label */}
                                                <div>
                                                    <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-blue-600 block">
                                                        {activeConfig.sectionTag}
                                                    </span>
                                                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900 font-heading tracking-tight mt-0.5">
                                                        {currentMenu.name}
                                                    </h2>
                                                    {currentMenu.id !== 'resources-hub' && !isThreeZoneMenu && currentMenu.summary && (
                                                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug line-clamp-2">
                                                            {currentMenu.summary}
                                                        </p>
                                                    )}
                                                </div>

                                                {/* Category List (Mouse & Keyboard Accessible, Logo Icon Instead of Numbers) */}
                                                <nav aria-label={`${currentMenu.name} categories`} className={`pt-0.5 ${currentMenu.categories.length > 7 ? "space-y-0.5" : "space-y-1"}`}>
                                                    {currentMenu.categories.map((cat, catIdx) => {
                                                        const isCatActive = currentCategory?.id === cat.id;
                                                        const catVisual = isThreeZoneMenu
                                                            ? (isIndustriesMenu ? industriesVisualShowcase[cat.id] : isAiSalesMenu ? aiSalesVisualShowcase[cat.id] : isGrowthScienceMenu ? growthScienceVisualShowcase[cat.id] : isGlobalScalingMenu ? globalScalingVisualShowcase[cat.id] : isResourcesHubMenu ? resourcesHubVisualShowcase[cat.id] : offeringsVisualShowcase[cat.id])
                                                            : null;
                                                        const CatIcon = catVisual?.icon || Layers;

                                                        return (
                                                            <button
                                                                type="button"
                                                                key={cat.id}
                                                                onMouseEnter={() => setActiveCategoryId(cat.id)}
                                                                onFocus={() => setActiveCategoryId(cat.id)}
                                                                onClick={() => setActiveCategoryId(cat.id)}
                                                                onKeyDown={(e) => {
                                                                    if (e.key === 'ArrowDown') {
                                                                        e.preventDefault();
                                                                        const next = currentMenu.categories[(catIdx + 1) % currentMenu.categories.length];
                                                                        if (next) setActiveCategoryId(next.id);
                                                                    } else if (e.key === 'ArrowUp') {
                                                                        e.preventDefault();
                                                                        const prev = currentMenu.categories[(catIdx - 1 + currentMenu.categories.length) % currentMenu.categories.length];
                                                                        if (prev) setActiveCategoryId(prev.id);
                                                                    }
                                                                }}
                                                                className={`w-full text-left group px-2.5 rounded-lg transition-all duration-150 flex items-center justify-between cursor-pointer border ${isThreeZoneMenu ? 'py-1.5' : currentMenu.categories.length > 7 ? "py-1" : "py-1.5"} ${
                                                                    isCatActive
                                                                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-600/25'
                                                                        : 'text-slate-700 hover:text-blue-600 hover:bg-slate-100/90 border-transparent'
                                                                }`}
                                                            >
                                                                <div className="flex items-center gap-2 min-w-0 pr-1.5">
                                                                    {isThreeZoneMenu && (
                                                                        <span className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                                                                            isCatActive
                                                                                ? 'bg-blue-500 text-white'
                                                                                : 'bg-white border border-slate-200/80 text-blue-600 group-hover:border-blue-300'
                                                                        }`}>
                                                                            <CatIcon className="w-3.5 h-3.5" />
                                                                        </span>
                                                                    )}
                                                                    <span className="block text-xs font-bold tracking-tight leading-snug truncate">
                                                                        {cat.title}
                                                                    </span>
                                                                </div>
                                                                <ChevronRight
                                                                    className={`w-3.5 h-3.5 transition-transform duration-150 shrink-0 ${
                                                                        isCatActive ? 'text-white translate-x-0.5' : 'text-slate-400 group-hover:text-blue-600'
                                                                    }`}
                                                                />
                                                            </button>
                                                        );
                                                    })}
                                                </nav>
                                            </div>

                                            {/* Bottom Link - Anchored neatly at the baseline */}
                                            <div className={`pt-2 border-t border-slate-200/70 ${currentMenu.id === 'resources-hub' ? 'mt-2' : 'mt-3'}`}>
                                                <Link
                                                    to={currentMenu.path}
                                                    onClick={() => setActiveMenuId(null)}
                                                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors group cursor-pointer"
                                                >
                                                    <span>View All {currentMenu.name}</span>
                                                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                                                </Link>
                                            </div>
                                        </aside>

                                        {/* ── ZONE 2: MIDDLE CONTENT PANEL (CAPABILITIES GRID) ── */}
                                        <main className={`flex-1 min-w-0 bg-white p-3.5 sm:p-4 flex flex-col gap-3 ${isThreeZoneMenu ? 'border-r border-slate-200/80' : 'justify-between'}`}>
                                            {/* Top Section: Header + Cards Grid */}
                                            <div className="space-y-2.5">
                                                {/* Top Header Area */}
                                                <div className="pb-2 border-b border-slate-100 shrink-0 flex items-center justify-between">
                                                    <div>
                                                        <span className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
                                                            {isThreeZoneMenu ? `CAPABILITIES (${allLinks.length})` : activeConfig.capabilitiesLabel}
                                                        </span>
                                                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900 font-heading tracking-tight">
                                                            {currentCategory.title}
                                                        </h3>
                                                    </div>
                                                </div>

                                                {/* Main Content Grid: Clean, readable 2-column arrangement */}
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 content-start">
                                                    {allLinks.map((card, idx) => {
                                                        const CardIcon = card.icon || Target;

                                                        return (
                                                            <Link
                                                                key={idx}
                                                                to={card.path}
                                                                onClick={() => handleSubMenuCardClick(card.path)}
                                                                className={`group rounded-xl bg-slate-50/70 hover:bg-white border border-slate-200/80 hover:border-blue-500 hover:shadow-xs transition-all duration-150 flex items-center gap-2.5 cursor-pointer ${isThreeZoneMenu ? (allLinks.length <= 8 ? 'px-3 py-2.5' : 'px-3 py-2') : 'p-2.5 sm:py-2.5 sm:px-3'}`}
                                                            >
                                                                <div className="w-7 h-7 rounded-lg bg-white border border-slate-200/80 text-blue-600 group-hover:bg-blue-600 group-hover:border-blue-600 group-hover:text-white flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                                                                    <CardIcon className="w-3.5 h-3.5" />
                                                                </div>
                                                                <div className="min-w-0 flex-1 flex flex-col justify-center">
                                                                    <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug break-words">
                                                                        {card.title}
                                                                    </span>
                                                                    {!isThreeZoneMenu && (card.badge || (card.tags && card.tags[0])) && (
                                                                        <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-slate-400 group-hover:text-blue-600 transition-colors mt-0.5 break-words">
                                                                            {card.badge || card.tags[0]}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                {isThreeZoneMenu && (
                                                                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                                                                )}
                                                            </Link>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            {/* Bottom Commercial Purpose Strip for 3-Zone Menus (Zero Dead Whitespace) */}
                                            {isThreeZoneMenu && currentVisual && (
                                                <div className="mt-auto p-2.5 px-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2 text-[11px] text-slate-600">
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                        <span className="truncate">
                                                            <strong className="text-slate-800">Commercial Focus:</strong> {currentVisual.purpose}
                                                        </span>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Bottom Summary Section for Other Menus */}
                                            {!isThreeZoneMenu && (
                                                <div className="mt-auto pt-2.5">
                                                    <div className="p-2.5 px-3 rounded-xl bg-blue-50/40 border border-blue-100/80 flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs shrink-0">
                                                        <div className="space-y-0.5 text-[11px] text-slate-600">
                                                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                                                <span className="font-bold text-slate-800">Recommended For:</span>
                                                                {displayRecommendedFor.map((item, iIdx) => (
                                                                    <span key={iIdx} className="inline-flex items-center gap-1 font-medium text-slate-700">
                                                                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                                                        <span>{item}</span>
                                                                        {iIdx < displayRecommendedFor.length - 1 && <span className="text-slate-300">•</span>}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                                                <span className="font-bold text-slate-800">Business Impact:</span>
                                                                {displayBusinessImpacts.map((imp, mIdx) => (
                                                                    <span key={mIdx} className="inline-flex items-center gap-1 font-medium text-slate-700">
                                                                        <CheckCircle2 className="w-3 h-3 text-blue-600" />
                                                                        <span>{imp}</span>
                                                                        {mIdx < displayBusinessImpacts.length - 1 && <span className="text-slate-300">•</span>}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        </div>

                                                        <Link
                                                            to={currentCategory.path || currentMenu.path}
                                                            onClick={() => setActiveMenuId(null)}
                                                            className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                                                        >
                                                            <span>
                                                                {currentCategory.id === 'industry-resource-hubs'
                                                                    ? 'Explore Industry Hubs'
                                                                    : currentCategory.id === 'functional-resource-hubs'
                                                                    ? 'Explore Functional Hubs'
                                                                    : activeConfig.ctaText}
                                                            </span>
                                                            <ArrowRight className="w-3 h-3" />
                                                        </Link>
                                                    </div>
                                                </div>
                                            )}
                                        </main>

                                        {/* ── ZONE 3: CATEGORY-SPECIFIC VISUAL SHOWCASE (NO KPI CARDS, ZERO WHITESPACE) ── */}
                                        {isThreeZoneMenu && currentVisual && (
                                            <aside className="w-full lg:w-[330px] xl:w-[360px] shrink-0 bg-slate-50/95 p-3.5 flex flex-col gap-3">
                                                {/* Prominent Category Visual filling space cleanly */}
                                                <div className="w-full flex-1 min-h-[195px] rounded-xl overflow-hidden border border-slate-200/90 shadow-sm bg-slate-900">
                                                    <img
                                                        src={currentVisual.imageSrc}
                                                        alt={currentVisual.imageAlt}
                                                        className="w-full h-full object-cover"
                                                    />
                                                </div>

                                                {/* Short Category Title, Supporting Sentence & CTA tightly grouped */}
                                                <div className="space-y-2 shrink-0">
                                                    <div>
                                                        <h4 className="text-sm font-extrabold text-slate-900 font-heading tracking-tight">
                                                            {currentVisual.title}
                                                        </h4>
                                                        <p className="text-[11px] text-slate-600 leading-snug mt-0.5">
                                                            {currentVisual.sentence}
                                                        </p>
                                                    </div>

                                                    <Link
                                                        to={currentCategory.path || currentMenu.path}
                                                        onClick={() => setActiveMenuId(null)}
                                                        className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                                                    >
                                                        <span>{currentVisual.ctaText}</span>
                                                        <ArrowRight className="w-3.5 h-3.5" />
                                                    </Link>
                                                </div>
                                            </aside>
                                        )}
                                    </div>

                                    {/* Bottom Executive Consultation Banner (Consistent across all mega menus) */}
                                    <div className="px-4 py-2 bg-slate-50 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
                                        <span className="font-semibold text-slate-700 text-xs">
                                            Want to understand how we would approach your business challenge?
                                        </span>
                                        <Link
                                            to="/book-consultation"
                                            onClick={() => setActiveMenuId(null)}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-xs transition-colors shadow-xs shrink-0 cursor-pointer"
                                        >
                                            <span>Schedule an Introductory Call</span>
                                            <ArrowRight className="w-3.5 h-3.5" />
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
            })()}

            {/* ── SEARCH MODAL ── */}
            {searchOpen && (
                <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-start justify-center pt-20 px-4">
                    <div
                        className="fixed inset-0"
                        onClick={() => setSearchOpen(false)}
                    />
                    <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 z-10 animate-in fade-in zoom-in-95 duration-150">
                        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                            <Search className="w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                autoFocus
                                placeholder="Search capabilities, models, industries..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                            />
                            <button
                                onClick={() => setSearchOpen(false)}
                                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Search Results */}
                        <div className="pt-2 max-h-[360px] overflow-y-auto space-y-1">
                            {searchQuery.trim() === '' ? (
                                <div className="p-4 text-center text-xs text-slate-400">
                                    Type to search across all enterprise practices and capabilities.
                                </div>
                            ) : filteredSearchResults.length === 0 ? (
                                <div className="p-4 text-center text-xs text-slate-400">
                                    No results found matching "{searchQuery}".
                                </div>
                            ) : (
                                filteredSearchResults.map((res, idx) => (
                                    <Link
                                        key={idx}
                                        to={res.path}
                                        onClick={() => setSearchOpen(false)}
                                        className="p-2.5 rounded-xl hover:bg-slate-50 transition-colors flex items-start gap-2.5 text-xs text-slate-700 group block"
                                    >
                                        <ArrowRight className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5 group-hover:translate-x-0.5 transition-transform" />
                                        <div className="min-w-0">
                                            <div className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                                                {res.title}
                                            </div>
                                            <div className="text-[11px] text-slate-500 line-clamp-1">{res.desc}</div>
                                            <div className="text-[11px] text-slate-400 mt-0.5">
                                                {res.menu} › {res.category}
                                            </div>
                                        </div>
                                    </Link>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ── MOBILE SLIDE-OVER DRAWER (< xl) ── */}
            {mobileOpen && (
                <div
                    id="mobile-navigation-drawer"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Site Navigation"
                    className="xl:hidden fixed inset-0 z-50 flex justify-end"
                >
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity duration-300 animate-in fade-in"
                        onClick={() => setMobileOpen(false)}
                        aria-hidden="true"
                    />

                    {/* Drawer Panel */}
                    <div className="relative w-full sm:max-w-md md:max-w-lg h-full bg-white shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-300 overflow-hidden">
                        {/* Drawer Header */}
                        <div className="h-16 px-4 sm:px-5 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
                            <Link to="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 group" aria-label="ProfitMachines Home">
                                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-md shadow-blue-600/30 group-hover:scale-105 transition-transform">
                                    PM
                                </div>
                                <span className="font-extrabold text-lg text-slate-900 font-heading">
                                    Profit<span className="text-blue-600">Machines</span>
                                </span>
                            </Link>
                            <button
                                type="button"
                                onClick={() => setMobileOpen(false)}
                                className="w-11 h-11 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
                                aria-label="Close navigation menu"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Top Drawer Quick Action Bar */}
                        <div className="p-3 sm:p-4 border-b border-slate-100 bg-slate-50/60 shrink-0 space-y-2">
                            {/* Sign In / User Status Card for Mobile */}
                            {!isAuthenticated ? (
                                <Link
                                    to="/sign-in"
                                    onClick={() => setMobileOpen(false)}
                                    className="w-full min-h-[44px] flex items-center justify-center gap-2 bg-white hover:bg-blue-50 border border-slate-300 hover:border-blue-500 text-slate-800 hover:text-blue-600 font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl shadow-xs transition-all"
                                >
                                    <LogIn className="w-4 h-4 text-blue-600" />
                                    <span>Sign In to Account</span>
                                </Link>
                            ) : (
                                <div className="p-2.5 rounded-xl bg-white border border-slate-200/90 shadow-2xs space-y-2">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                                                {(user?.fullName || user?.userId || 'U').slice(0, 1).toUpperCase()}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="text-xs font-bold text-slate-900 truncate">{user?.fullName}</div>
                                                <div className="text-[10px] text-slate-500 truncate">@{user?.userId} {user?.companyName ? `• ${user?.companyName}` : ''}</div>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                logout();
                                                setMobileOpen(false);
                                            }}
                                            className="px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                        >
                                            Sign Out
                                        </button>
                                    </div>
                                    <Link
                                        to="/sales-calculators"
                                        onClick={() => setMobileOpen(false)}
                                        className="w-full min-h-[38px] flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2 px-3 rounded-lg shadow-2xs transition-colors"
                                    >
                                        <Calculator className="w-3.5 h-3.5" />
                                        <span>Open Sales Calculators</span>
                                    </Link>
                                </div>
                            )}

                            {/* Search Trigger */}
                            <button
                                type="button"
                                onClick={() => {
                                    setMobileOpen(false);
                                    setSearchOpen(true);
                                }}
                                className="w-full min-h-[44px] flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-100/80 border border-slate-200/80 text-left text-xs text-slate-500 transition-colors shadow-2xs cursor-pointer"
                                aria-label="Search directory"
                            >
                                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                                <span className="truncate">Search capabilities, offerings, nodes...</span>
                            </button>

                            {/* Prominent CTA in Drawer */}
                            <Link
                                to="/book-consultation"
                                onClick={() => setMobileOpen(false)}
                                className="w-full min-h-[44px] flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl shadow-sm transition-all"
                            >
                                <span>Book Strategic Consultation</span>
                                <ArrowUpRight className="w-4 h-4 shrink-0" />
                            </Link>
                        </div>

                        {/* Drawer Accordion List */}
                        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5 overscroll-contain">
                            {/* Authenticated Sales Calculators Mobile Link */}
                            {isAuthenticated && (
                                <Link
                                    to="/sales-calculators"
                                    onClick={() => setMobileOpen(false)}
                                    className={`rounded-xl border min-h-[44px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 cursor-pointer select-none transition-all duration-150 ${
                                        location.pathname.startsWith('/sales-calculators')
                                            ? 'border-blue-500 bg-blue-50 text-blue-700 font-bold'
                                            : 'border-blue-200 bg-blue-50/40 text-blue-900 hover:bg-blue-50'
                                    }`}
                                >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <Calculator className="w-4 h-4 text-blue-600 shrink-0" />
                                        <span className="text-xs sm:text-sm font-bold block font-heading">
                                            Sales Calculators
                                        </span>
                                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-300/60">
                                            PRO
                                        </span>
                                    </div>
                                    <ArrowRight className="w-4 h-4 text-blue-500 shrink-0" />
                                </Link>
                            )}

                            {mainMenus.map((menu) => {
                                const hasSubNav = menu.categories && menu.categories.length > 0;
                                const isExpanded = mobileExpandedMenu === menu.id;
                                const isCurrentActive = isMenuActive(menu);
                                const MenuIcon = menu.icon || Target;

                                if (!hasSubNav) {
                                    return (
                                        <Link
                                            key={menu.id}
                                            to={menu.path}
                                            onClick={() => setMobileOpen(false)}
                                            className={`rounded-xl border min-h-[44px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 cursor-pointer select-none transition-all duration-150 ${
                                                isCurrentActive
                                                    ? 'border-blue-200 bg-blue-50/40 text-blue-600 font-bold'
                                                    : 'border-slate-200/80 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <MenuIcon className="w-4 h-4 text-blue-600 shrink-0" />
                                                <span className="text-xs sm:text-sm font-bold block font-heading">
                                                    {menu.name}
                                                </span>
                                            </div>
                                            <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                                        </Link>
                                    );
                                }

                                return (
                                    <div
                                        key={menu.id}
                                        className={`rounded-xl border transition-all duration-150 overflow-hidden ${
                                            isExpanded
                                                ? 'border-blue-200 bg-blue-50/10 shadow-2xs'
                                                : 'border-slate-200/80 bg-white hover:border-slate-300'
                                        }`}
                                    >
                                        {/* Top-Level Menu Bar (Accordion Trigger) */}
                                        <div
                                            onClick={() => toggleMobileMenu(menu.id)}
                                            className={`w-full min-h-[44px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 cursor-pointer select-none transition-colors ${
                                                isExpanded
                                                    ? 'bg-blue-50/60 text-blue-700'
                                                    : isCurrentActive
                                                        ? 'bg-blue-50/30 text-blue-600 font-bold'
                                                        : 'text-slate-800 hover:bg-slate-50'
                                            }`}
                                            role="button"
                                            aria-expanded={isExpanded}
                                            aria-controls={`mobile-submenu-${menu.id}`}
                                            tabIndex={0}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    e.preventDefault();
                                                    toggleMobileMenu(menu.id);
                                                }
                                            }}
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <MenuIcon className={`w-4 h-4 shrink-0 ${isExpanded || isCurrentActive ? 'text-blue-600' : 'text-slate-500'}`} />
                                                <span className="text-xs sm:text-sm font-bold block font-heading">
                                                    {menu.name}
                                                </span>
                                            </div>

                                            <ChevronDown
                                                className={`w-4 h-4 transition-transform duration-200 shrink-0 ${
                                                    isExpanded ? 'rotate-180 text-blue-600' : 'text-slate-400'
                                                }`}
                                            />
                                        </div>

                                        {/* Submenu Accordion Panel */}
                                        {isExpanded && (
                                            <div
                                                id={`mobile-submenu-${menu.id}`}
                                                className="p-2.5 bg-white border-t border-blue-100/70 space-y-2"
                                            >
                                                {/* Menu Overview Link */}
                                                <div className="pb-2 border-b border-slate-100 px-1">
                                                            <Link
                                                                to={menu.path}
                                                                onClick={() => setMobileOpen(false)}
                                                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors"
                                                            >
                                                                <span>All {menu.name} Overview</span>
                                                                <ArrowRight className="w-3.5 h-3.5" />
                                                            </Link>
                                                        </div>

                                                        {/* Categories List */}
                                                        <div className="space-y-1.5">
                                                            {menu.categories.map((cat) => {
                                                                const isCatExpanded = !!mobileExpandedCategories[cat.id];
                                                                const allCatLinks = cat.columns.flatMap(col => col.cards);

                                                                return (
                                                                    <div
                                                                        key={cat.id}
                                                                        className={`rounded-lg border transition-colors overflow-hidden ${
                                                                            isCatExpanded
                                                                                ? 'border-blue-200/80 bg-slate-50/30'
                                                                                : 'border-slate-100 bg-white hover:border-slate-200'
                                                                        }`}
                                                                    >
                                                                        {/* Category Header Bar */}
                                                                        <div
                                                                            onClick={(e) => toggleMobileCategory(cat.id, e)}
                                                                            className={`w-full min-h-[40px] px-3 py-2 flex items-center justify-between gap-2 cursor-pointer select-none transition-colors ${
                                                                                isCatExpanded
                                                                                    ? 'bg-blue-50/50 text-blue-700 font-semibold'
                                                                                    : 'text-slate-700 hover:bg-slate-50'
                                                                            }`}
                                                                            role="button"
                                                                            aria-expanded={isCatExpanded}
                                                                            aria-controls={`mobile-subcat-${cat.id}`}
                                                                            tabIndex={0}
                                                                            onKeyDown={(e) => {
                                                                                if (e.key === 'Enter' || e.key === ' ') {
                                                                                    e.preventDefault();
                                                                                    toggleMobileCategory(cat.id);
                                                                                }
                                                                            }}
                                                                        >
                                                                            <span className="text-xs font-semibold leading-tight font-heading">
                                                                                {cat.title}
                                                                            </span>

                                                                            <div className="flex items-center gap-1 shrink-0">
                                                                                <Link
                                                                                    to={cat.path}
                                                                                    onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        setMobileOpen(false);
                                                                                    }}
                                                                                    title={`Open ${cat.title}`}
                                                                                    className="w-6 h-6 rounded text-slate-400 hover:text-blue-600 flex items-center justify-center transition-colors"
                                                                                    aria-label={`Open ${cat.title} page`}
                                                                                >
                                                                                    <ArrowUpRight className="w-3.5 h-3.5" />
                                                                                </Link>
                                                                                <ChevronDown
                                                                                    className={`w-3.5 h-3.5 transition-transform duration-200 shrink-0 ${
                                                                                        isCatExpanded ? 'rotate-180 text-blue-600' : 'text-slate-400'
                                                                                    }`}
                                                                                />
                                                                            </div>
                                                                        </div>

                                                                        {/* Category Expanded Links */}
                                                                        {isCatExpanded && (
                                                                            <div
                                                                                id={`mobile-subcat-${cat.id}`}
                                                                                className="p-2.5 bg-white border-t border-slate-100 space-y-2"
                                                                            >
                                                                                {menu.id === 'offerings' && offeringsVisualShowcase[cat.id] && (
                                                                                    <div className="rounded-xl overflow-hidden border border-slate-200/80 bg-slate-50">
                                                                                        <div className="w-full aspect-[16/9] overflow-hidden">
                                                                                            <img
                                                                                                src={offeringsVisualShowcase[cat.id].imageSrc}
                                                                                                alt={offeringsVisualShowcase[cat.id].imageAlt}
                                                                                                className="w-full h-full object-cover"
                                                                                            />
                                                                                        </div>
                                                                                        <p className="p-2 text-[11px] text-slate-600 leading-snug">
                                                                                            {offeringsVisualShowcase[cat.id].sentence}
                                                                                        </p>
                                                                                    </div>
                                                                                )}

                                                                                <Link
                                                                                    to={cat.path}
                                                                                    onClick={() => setMobileOpen(false)}
                                                                                    className="block px-2.5 py-1 text-xs font-bold text-blue-600 hover:text-blue-700"
                                                                                >
                                                                                    Explore {cat.title} →
                                                                                </Link>

                                                                                <div className="space-y-1.5 pt-0.5">
                                                                                    {allCatLinks.map((card, cIdx) => (
                                                                                        <Link
                                                                                            key={cIdx}
                                                                                            to={card.path}
                                                                                            onClick={() => handleSubMenuCardClick(card.path)}
                                                                                            className="group flex items-center justify-between p-2.5 rounded-lg bg-slate-50/80 hover:bg-white border border-slate-200/70 hover:border-blue-300 text-xs font-bold text-slate-800 hover:text-blue-600 transition-all shadow-2xs"
                                                                                        >
                                                                                            <span className="leading-snug">{card.title}</span>
                                                                                            <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 shrink-0 ml-2 transition-transform" />
                                                                                        </Link>
                                                                                    ))}
                                                                                </div>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                            })}
                        </div>

                        {/* Drawer Bottom CTA */}
                        <div className="p-3 sm:p-4 border-t border-slate-200 bg-slate-50/90 shrink-0 space-y-2">
                            <Link
                                to="/book-consultation"
                                onClick={() => setMobileOpen(false)}
                                className="w-full min-h-[44px] flex items-center justify-center gap-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm shadow-sm transition-colors"
                            >
                                <span>Get Revenue Audit</span>
                                <ArrowUpRight className="w-4 h-4" />
                            </Link>
                            <div className="text-center text-[11px] text-slate-400">
                                ProfitMachines Enterprise Diagnostic OS
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export interface SidebarSubmenuItem {
  id: string; // e.g. 'crm/lead-intelligence'
  label: string;
}

export interface SidebarSection {
  id: string;
  label: string;
  defaultExpanded?: boolean;
  directTab?: string; // if clicking section navigates directly without submenus
  items: SidebarSubmenuItem[];
}

export const REVENUE_INTELLIGENCE_SECTIONS: SidebarSection[] = [
  {
    id: 'overview',
    label: 'Executive Overview',
    directTab: 'overview',
    items: [],
  },
  {
    id: 'crm',
    label: 'CRM Intelligence',
    defaultExpanded: false,
    items: [
      { id: 'crm/lead-intelligence', label: 'Lead Intelligence' },
      { id: 'crm/lead-sources', label: 'Lead Sources' },
      { id: 'crm/lead-conversion', label: 'Lead Conversion' },
      { id: 'crm/pipeline-management', label: 'Pipeline Management' },
      { id: 'crm/deal-opportunity-analysis', label: 'Deal & Opportunity Analysis' },
      { id: 'crm/sales-velocity', label: 'Sales Velocity' },
      { id: 'crm/win-loss-analysis', label: 'Win/Loss Analysis' },
      { id: 'crm/sales-forecasting', label: 'Sales Forecasting' },
    ],
  },
  {
    id: 'marketing',
    label: 'Marketing Intelligence',
    defaultExpanded: false,
    items: [
      { id: 'marketing/traffic-overview', label: 'Traffic Overview' },
      { id: 'marketing/website-analytics', label: 'Website Analytics' },
      { id: 'marketing/visitor-behaviour', label: 'Visitor Behaviour' },
      { id: 'marketing/acquisition-channels', label: 'Acquisition Channels' },
      { id: 'marketing/landing-page-performance', label: 'Landing Page Performance' },
      { id: 'marketing/visitor-to-lead-conversion', label: 'Visitor-to-Lead Conversion' },
    ],
  },
  {
    id: 'ads',
    label: 'Ads & Social Intelligence',
    defaultExpanded: false,
    items: [
      { id: 'ads/campaign-overview', label: 'Campaign Overview' },
      { id: 'ads/paid-advertising', label: 'Paid Advertising' },
      { id: 'ads/social-media-performance', label: 'Social Media Performance' },
      { id: 'ads/campaign-spend-roi', label: 'Campaign Spend & ROI' },
      { id: 'ads/roas-cac', label: 'ROAS & CAC' },
      { id: 'ads/campaign-attribution', label: 'Campaign Attribution' },
    ],
  },
  {
    id: 'customer-intel',
    label: 'Customer Intelligence',
    defaultExpanded: false,
    items: [
      { id: 'customer-intel/customer-overview', label: 'Customer Overview' },
      { id: 'customer-intel/customer-acquisition', label: 'Customer Acquisition' },
      { id: 'customer-intel/retention-churn', label: 'Retention & Churn' },
      { id: 'customer-intel/customer-lifetime-value', label: 'Customer Lifetime Value' },
      { id: 'customer-intel/customer-segmentation', label: 'Customer Segmentation' },
    ],
  },
  {
    id: 'revenue-profit',
    label: 'Revenue & Profitability',
    defaultExpanded: false,
    items: [
      { id: 'revenue-profit/revenue-performance', label: 'Revenue Performance' },
      { id: 'revenue-profit/revenue-forecasting', label: 'Revenue Forecasting' },
      { id: 'revenue-profit/gross-profit-margin', label: 'Gross Profit & Margin' },
      { id: 'revenue-profit/expenses', label: 'Expenses' },
      { id: 'revenue-profit/revenue-targets', label: 'Revenue Targets' },
      { id: 'revenue-profit/profitability-analysis', label: 'Profitability Analysis' },
    ],
  },
  {
    id: 'ai-insights',
    label: 'AI Revenue Insights',
    defaultExpanded: false,
    items: [
      { id: 'ai-insights/revenue-opportunities', label: 'Revenue Opportunities' },
      { id: 'ai-insights/pipeline-risks', label: 'Pipeline Risks' },
      { id: 'ai-insights/conversion-bottlenecks', label: 'Conversion Bottlenecks' },
      { id: 'ai-insights/forecast-explanations', label: 'Forecast Explanations' },
      { id: 'ai-insights/recommended-actions', label: 'Recommended Actions' },
    ],
  },
  {
    id: 'integrations',
    label: 'Integration Centre',
    defaultExpanded: false,
    items: [
      { id: 'integrations/crm', label: 'CRM — Sales data' },
      { id: 'integrations/marketing', label: 'Marketing — Traffic data' },
      { id: 'integrations/ads-social', label: 'Ads & Social — Campaign data' },
      { id: 'integrations/google-sheets', label: 'Business Data Sources — Google Sheets' },
      { id: 'integrations/sync-quality', label: 'Sync & Data Quality' },
    ],
  },
  {
    id: 'workspace-tools',
    label: 'Tools & Diagnostics',
    defaultExpanded: false,
    items: [
      { id: 'revenue-intelligence', label: 'Revenue Lifecycle' },
      { id: 'tools', label: 'Tools & Calculators' },
      { id: 'tools/aaarrr-growth-funnel', label: 'AAARRR Growth Funnel' },
      { id: 'analytics', label: 'Analytics & Models' },
      { id: 'advisor', label: 'AI Business Advisor' },
      { id: 'documents', label: 'Document Intelligence' },
    ],
  },
  {
    id: 'admin-ops',
    label: 'Reports & Administration',
    defaultExpanded: false,
    items: [
      { id: 'reports', label: 'Reports & Insights' },
      { id: 'access', label: 'Access Management' },
      { id: 'settings', label: 'Profile & Settings' },
    ],
  },
];

export const ALL_VALID_ROUTE_IDS = new Set<string>([
  'overview',
  'integrations',
  ...REVENUE_INTELLIGENCE_SECTIONS.flatMap((s) => [
    ...(s.directTab ? [s.directTab] : []),
    ...s.items.map((i) => i.id),
  ]),
]);

export function findSectionForRoute(routeId: string): string | null {
  for (const s of REVENUE_INTELLIGENCE_SECTIONS) {
    if (s.directTab === routeId) return s.id;
    if (s.items.some((i) => i.id === routeId)) return s.id;
  }
  if (routeId.startsWith('integrations/')) return 'integrations';
  if (routeId.startsWith('tools/')) return 'workspace-tools';
  return null;
}

export function findRouteLabel(routeId: string): string {
  for (const s of REVENUE_INTELLIGENCE_SECTIONS) {
    if (s.directTab === routeId) return s.label;
    const found = s.items.find((i) => i.id === routeId);
    if (found) return `${s.label} · ${found.label}`;
  }
  return 'Executive Overview';
}

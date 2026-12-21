export interface SidebarSubmenuItem {
  id: string;
  label: string;
}

export interface SidebarSection {
  id: string;
  label: string;
  defaultExpanded?: boolean;
  directTab?: string;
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
      { id: 'crm/lead-analytics', label: 'Lead Analytics' },
      { id: 'crm/pipeline-deal-intelligence', label: 'Pipeline & Deal Intelligence' },
      { id: 'crm/sales-performance', label: 'Sales Performance' },
      { id: 'crm/forecast-win-loss', label: 'Forecast & Win/Loss' },
      { id: 'crm/lead-to-revenue-attribution', label: 'Lead-to-Revenue Attribution' },
    ],
  },
  {
    id: 'marketing',
    label: 'Marketing Intelligence',
    defaultExpanded: false,
    items: [
      { id: 'marketing/traffic-acquisition', label: 'Traffic & Acquisition' },
      { id: 'marketing/visitor-behaviour-landing', label: 'Visitor Behaviour & Landing Pages' },
      { id: 'marketing/visitor-conversion', label: 'Visitor Conversion' },
    ],
  },
  {
    id: 'ads',
    label: 'Ads & Social Intelligence',
    defaultExpanded: false,
    items: [
      { id: 'ads/campaign-performance', label: 'Campaign Performance' },
      { id: 'ads/paid-social-analytics', label: 'Paid & Social Analytics' },
      { id: 'ads/attribution-return', label: 'Attribution & Return' },
    ],
  },
  {
    id: 'customer-intel',
    label: 'Customer Intelligence',
    defaultExpanded: false,
    items: [
      { id: 'customer-intel/overview-segmentation', label: 'Customer Overview & Segmentation' },
      { id: 'customer-intel/retention-churn', label: 'Retention & Churn' },
      { id: 'customer-intel/customer-lifetime-value', label: 'Customer Lifetime Value' },
    ],
  },
  {
    id: 'revenue-profit',
    label: 'Revenue & Profitability',
    defaultExpanded: false,
    items: [
      { id: 'revenue-profit/revenue-performance', label: 'Revenue Performance' },
      { id: 'revenue-profit/profitability-expenses', label: 'Profitability & Expenses' },
      { id: 'revenue-profit/targets-forecasting', label: 'Targets & Forecasting' },
    ],
  },
  {
    id: 'ai-insights',
    label: 'AI Revenue Insights',
    defaultExpanded: false,
    items: [
      { id: 'ai-insights/growth-opportunities', label: 'Growth Opportunities' },
      { id: 'ai-insights/risks-bottlenecks', label: 'Risks & Bottlenecks' },
      { id: 'ai-insights/ai-recommendations', label: 'AI Recommendations' },
    ],
  },
  {
    id: 'integrations',
    label: 'Integration Centre',
    defaultExpanded: false,
    items: [
      { id: 'integrations/crm', label: 'CRM — Sales Data' },
      { id: 'integrations/marketing', label: 'Marketing — Traffic Data' },
      { id: 'integrations/ads-social', label: 'Ads & Social — Campaign Data' },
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
    id: 'workflow',
    label: 'Workflow & Work Management',
    defaultExpanded: false,
    items: [
      { id: 'workflow/dashboard', label: 'My Workflow Dashboard' },
      { id: 'workflow/assigned', label: 'My Assigned Workflows' },
      { id: 'workflow/create', label: 'Create Work Request' },
      { id: 'workflow/worklist', label: 'My Worklist' },
      { id: 'workflow/board', label: 'Workflow Board' },
      { id: 'workflow/notifications', label: 'Notifications' },
      { id: 'workflow/history', label: 'Work History' },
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

export const LEGACY_ROUTE_ALIASES: Record<string, string> = {
  // CRM legacy -> consolidated
  'crm/lead-intelligence': 'crm/lead-analytics',
  'crm/lead-sources': 'crm/lead-analytics',
  'crm/lead-conversion': 'crm/lead-analytics',
  'crm/pipeline-management': 'crm/pipeline-deal-intelligence',
  'crm/deal-opportunity-analysis': 'crm/pipeline-deal-intelligence',
  'crm/sales-velocity': 'crm/sales-performance',
  'crm/win-loss-analysis': 'crm/forecast-win-loss',
  'crm/sales-forecasting': 'crm/forecast-win-loss',
  // Marketing legacy -> consolidated
  'marketing/traffic-overview': 'marketing/traffic-acquisition',
  'marketing/website-analytics': 'marketing/traffic-acquisition',
  'marketing/acquisition-channels': 'marketing/traffic-acquisition',
  'marketing/visitor-behaviour': 'marketing/visitor-behaviour-landing',
  'marketing/landing-page-performance': 'marketing/visitor-behaviour-landing',
  'marketing/visitor-to-lead-conversion': 'marketing/visitor-conversion',
  // Ads legacy -> consolidated
  'ads/campaign-overview': 'ads/campaign-performance',
  'ads/campaign-spend-roi': 'ads/campaign-performance',
  'ads/paid-advertising': 'ads/paid-social-analytics',
  'ads/social-media-performance': 'ads/paid-social-analytics',
  'ads/roas-cac': 'ads/attribution-return',
  'ads/campaign-attribution': 'ads/attribution-return',
  // Customer legacy -> consolidated
  'customer-intel/customer-overview': 'customer-intel/overview-segmentation',
  'customer-intel/customer-acquisition': 'customer-intel/overview-segmentation',
  'customer-intel/customer-segmentation': 'customer-intel/overview-segmentation',
  // Revenue legacy -> consolidated
  'revenue-profit/gross-profit-margin': 'revenue-profit/profitability-expenses',
  'revenue-profit/expenses': 'revenue-profit/profitability-expenses',
  'revenue-profit/profitability-analysis': 'revenue-profit/profitability-expenses',
  'revenue-profit/revenue-forecasting': 'revenue-profit/targets-forecasting',
  'revenue-profit/revenue-targets': 'revenue-profit/targets-forecasting',
  // AI Insights legacy -> consolidated
  'ai-insights/revenue-opportunities': 'ai-insights/growth-opportunities',
  'ai-insights/pipeline-risks': 'ai-insights/risks-bottlenecks',
  'ai-insights/conversion-bottlenecks': 'ai-insights/risks-bottlenecks',
  'ai-insights/forecast-explanations': 'ai-insights/ai-recommendations',
  'ai-insights/recommended-actions': 'ai-insights/ai-recommendations',
};

export function resolveCanonicalRoute(routeId: string): string {
  return LEGACY_ROUTE_ALIASES[routeId] || routeId;
}

export const ALL_VALID_ROUTE_IDS = new Set<string>([
  'overview',
  'integrations',
  ...REVENUE_INTELLIGENCE_SECTIONS.flatMap((s) => [
    ...(s.directTab ? [s.directTab] : []),
    ...s.items.map((i) => i.id),
  ]),
  ...Object.keys(LEGACY_ROUTE_ALIASES),
]);

export function findSectionForRoute(routeId: string): string | null {
  const canonical = resolveCanonicalRoute(routeId);
  for (const s of REVENUE_INTELLIGENCE_SECTIONS) {
    if (s.directTab === canonical) return s.id;
    if (s.items.some((i) => i.id === canonical)) return s.id;
  }
  if (canonical.startsWith('integrations/')) return 'integrations';
  if (canonical.startsWith('tools/')) return 'workspace-tools';
  return null;
}

export function findRouteLabel(routeId: string): string {
  const canonical = resolveCanonicalRoute(routeId);
  for (const s of REVENUE_INTELLIGENCE_SECTIONS) {
    if (s.directTab === canonical) return s.label;
    const found = s.items.find((i) => i.id === canonical);
    if (found) return `${s.label} · ${found.label}`;
  }
  return 'Executive Overview';
}

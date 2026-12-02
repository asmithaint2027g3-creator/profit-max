import { profitPoolDiscoveryKpis } from './profitPoolDiscoveryKpis';
import { demandEngineeringKpis } from './demandEngineeringKpis';
import { salesAccelerationKpis } from './salesAccelerationKpis';
import { revenueOperationsKpis } from './revenueOperationsKpis';
import { customerGrowthKpis } from './customerGrowthKpis';
import { gtmTransformationKpis } from './gtmTransformationKpis';
import { growthIntelligenceKpis } from './growthIntelligenceKpis';
import { aiTrustGovernanceKpis } from './aiTrustGovernanceKpis';
import { industryKpisPart1 } from './industryKpisPart1';
import { industryKpisPart2 } from './industryKpisPart2';
import { SubmenuKpiMap } from './types';

export type { SubmenuKpiItem, SubmenuKpiMap } from './types';

export const submenuKpisById: SubmenuKpiMap = {
  ...profitPoolDiscoveryKpis,
  ...demandEngineeringKpis,
  ...salesAccelerationKpis,
  ...revenueOperationsKpis,
  ...customerGrowthKpis,
  ...gtmTransformationKpis,
  ...growthIntelligenceKpis,
  ...aiTrustGovernanceKpis,
  ...industryKpisPart1,
  ...industryKpisPart2
};

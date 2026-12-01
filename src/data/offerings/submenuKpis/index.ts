import { profitPoolDiscoveryKpis } from './profitPoolDiscoveryKpis';
import { demandEngineeringKpis } from './demandEngineeringKpis';
import { salesAccelerationKpis } from './salesAccelerationKpis';
import { revenueOperationsKpis } from './revenueOperationsKpis';
import { customerGrowthKpis } from './customerGrowthKpis';
import { gtmTransformationKpis } from './gtmTransformationKpis';
import { growthIntelligenceKpis } from './growthIntelligenceKpis';
import { aiTrustGovernanceKpis } from './aiTrustGovernanceKpis';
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
  ...aiTrustGovernanceKpis
};

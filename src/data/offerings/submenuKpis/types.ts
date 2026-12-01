export interface SubmenuKpiItem {
  name: string;
  submenuId: string;
  illustrativeValue: string;
  unit: string;
  formula: string;
  calculationInputs: string;
}

export type SubmenuKpiMap = Record<string, SubmenuKpiItem[]>;

import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';

export interface ExportableModelResult {
  modelNumber: string;
  modelName: string;
  category: string;
  calculationVersion: string;
  executedAt: string;
  primaryResult: { label: string; value: string; unit?: string; helper?: string };
  supportingKpis: Array<{ label: string; value: string }>;
  interpretation: string;
  improvementOpportunities: string[];
  assumptionsAndLimitations: string[];
  normalizedInputs: Record<string, unknown>;
}

export interface ScenarioSnapshot {
  name: string;
  createdAt: string;
  result: ExportableModelResult;
}

export function exportModelReportPdf(
  result: ExportableModelResult,
  scenarios: ScenarioSnapshot[] = []
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 42;
  let y = 46;

  const addLine = (text: string, size = 10, bold = false, color: [number, number, number] = [15, 23, 42]) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, 510);
    for (const line of lines) {
      if (y > 780) {
        doc.addPage();
        y = 46;
      }
      doc.text(line, margin, y);
      y += size + 5;
    }
  };

  // Header
  addLine('PROFITMACHINES // ANALYTICAL INTELLIGENCE REPORT', 9, true, [37, 99, 235]);
  y += 2;
  addLine(`${result.modelName}`, 18, true, [2, 6, 23]);
  addLine(
    `Category: ${result.category}  |  Generated: ${new Date(result.executedAt).toLocaleString()}  |  Version: ${result.calculationVersion}`,
    9,
    false,
    [100, 116, 139]
  );
  y += 10;

  // Primary & Supporting Results
  addLine('CALCULATED RESULTS SUMMARY', 11, true, [37, 99, 235]);
  addLine(`${result.primaryResult.label}: ${result.primaryResult.value}`, 13, true, [2, 6, 23]);
  for (const kpi of result.supportingKpis) {
    addLine(`• ${kpi.label}: ${kpi.value}`, 10, false);
  }
  y += 8;

  // Business Interpretation
  addLine('BUSINESS INTERPRETATION', 11, true, [37, 99, 235]);
  addLine(result.interpretation, 10, false);
  y += 6;

  if (result.improvementOpportunities.length > 0) {
    addLine('IMPROVEMENT OPPORTUNITIES', 11, true, [16, 185, 129]);
    for (const opp of result.improvementOpportunities) {
      addLine(`• ${opp}`, 10, false);
    }
    y += 6;
  }

  // User-Entered Business Inputs
  addLine('USER-ENTERED BUSINESS INPUTS', 11, true, [37, 99, 235]);
  for (const [k, v] of Object.entries(result.normalizedInputs || {})) {
    const valStr = typeof v === 'object' ? JSON.stringify(v) : String(v);
    addLine(`${k}: ${valStr}`, 9, false, [51, 65, 85]);
  }
  y += 8;

  // Scenario Comparisons
  if (scenarios.length > 0) {
    addLine('SCENARIO COMPARISONS', 11, true, [37, 99, 235]);
    for (const sc of scenarios) {
      addLine(
        `• ${sc.name} (${new Date(sc.createdAt).toLocaleTimeString()}): ${sc.result.primaryResult.label} = ${sc.result.primaryResult.value}`,
        9.5,
        false
      );
    }
    y += 8;
  }

  // Assumptions & Limitations
  addLine('ASSUMPTIONS & LIMITATIONS', 11, true, [100, 116, 139]);
  for (const lim of result.assumptionsAndLimitations) {
    addLine(`• ${lim}`, 9, false, [100, 116, 139]);
  }

  doc.save(`ProfitMachines-Model-${result.modelNumber}-${result.modelName.replace(/[^a-zA-Z0-9]+/g, '-')}.pdf`);
}

export function exportModelReportExcel(
  result: ExportableModelResult,
  scenarios: ScenarioSnapshot[] = []
): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Summary & KPIs
  const summaryRows = [
    ['ProfitMachines Analytical Report'],
    ['Model', result.modelName],
    ['Category', result.category],
    ['Generated At', new Date(result.executedAt).toLocaleString()],
    ['Calculation Version', result.calculationVersion],
    [],
    ['KPI', 'Value'],
    [result.primaryResult.label, result.primaryResult.value],
    ...result.supportingKpis.map((k) => [k.label, k.value]),
    [],
    ['Business Interpretation', result.interpretation],
    ...result.assumptionsAndLimitations.map((a, idx) => [`Limitation ${idx + 1}`, a]),
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary & KPIs');

  // Sheet 2: User Inputs (Values only, zero formulas)
  const inputRows: Array<Array<string | number>> = [['Input Parameter', 'Value']];
  for (const [k, v] of Object.entries(result.normalizedInputs || {})) {
    inputRows.push([k, typeof v === 'object' ? JSON.stringify(v) : String(v)]);
  }
  const wsInputs = XLSX.utils.aoa_to_sheet(inputRows);
  XLSX.utils.book_append_sheet(wb, wsInputs, 'Business Inputs');

  // Sheet 3: Scenario Comparisons (if any)
  if (scenarios.length > 0) {
    const scRows: Array<Array<string>> = [['Scenario Name', 'Timestamp', 'Primary Metric', 'Primary Value']];
    for (const sc of scenarios) {
      scRows.push([
        sc.name,
        new Date(sc.createdAt).toLocaleString(),
        sc.result.primaryResult.label,
        sc.result.primaryResult.value,
      ]);
    }
    const wsScenarios = XLSX.utils.aoa_to_sheet(scRows);
    XLSX.utils.book_append_sheet(wb, wsScenarios, 'Scenarios');
  }

  XLSX.writeFile(
    wb,
    `ProfitMachines-Model-${result.modelNumber}-${result.modelName.replace(/[^a-zA-Z0-9]+/g, '-')}.xlsx`
  );
}

import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';
import { PersistenceNotice } from '../components/ui/EnterpriseUI';

const REPORT_TEMPLATES = [
  'Executive Business Performance',
  'Revenue Intelligence',
  'Sales Performance',
  'Marketing Performance',
  'Customer Acquisition and Retention',
  'Financial Performance',
  'Business Tools Results',
  'Analytics Model Results',
  'AI and Automation Readiness',
  'GTM Maturity',
  'Data Quality and Integration Health',
];

export function ReportsView({ workspace, onSaved }: { workspace: any; onSaved?: () => void }) {
  const [template, setTemplate] = useState(REPORT_TEMPLATES[0]);
  const [title, setTitle] = useState('Executive Business Performance Report');
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    error?: string;
    persistedToSupabase?: boolean;
    persistenceError?: string;
    localDemoOnly?: boolean;
  } | null>(null);
  const [localDemoReports, setLocalDemoReports] = useState<any[]>([]);

  const metrics = workspace?.manualInput?.metrics || {};
  const executions = workspace?.recentExecutions || [];
  const reportingPeriod = workspace?.manualInput?.reportingPeriod || 'Current Period';

  async function handleSaveReport() {
    if (workspace?.isDemoMode) {
      setLocalDemoReports((prev) => [
        {
          id: `demo-local-${Date.now()}`,
          title: `${template}: ${title} (DEMO DATA — ILLUSTRATIVE ONLY)`,
          reporting_period: reportingPeriod,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      setSaveFeedback({ persistedToSupabase: false, localDemoOnly: true });
      return;
    }
    setSaving(true);
    setSaveFeedback(null);
    try {
      const res = await customerFetch('/api/customer?route=reports', {
        method: 'POST',
        body: JSON.stringify({
          title: `${template}: ${title}`,
          reportingPeriod,
          summaryPayload: {
            template,
            metrics,
            dataQuality: workspace?.dataQuality || null,
            executionCount: executions.length,
            generatedAt: new Date().toISOString(),
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSaveFeedback({ error: json.error || 'Failed to save report.' });
      } else {
        setSaveFeedback({
          persistedToSupabase: json.persistedToSupabase,
          persistenceError: json.persistenceError,
        });
        onSaved?.();
      }
    } catch (err: any) {
      setSaveFeedback({ error: err?.message || 'Report save request failed.' });
    } finally {
      setSaving(false);
    }
  }

  function exportPdf() {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    doc.setFontSize(16);
    doc.text(title, 40, 50);
    doc.setFontSize(10);
    if (workspace?.isDemoMode) {
      doc.text('DEMO DATA — ILLUSTRATIVE ONLY (Synthetic Vihana Dataset)', 40, 62);
    }
    doc.text(`Reporting Period: ${reportingPeriod} | Generated: ${new Date().toISOString()}`, 40, 76);

    let y = 100;
    doc.setFontSize(12);
    doc.text('Validated Business Metrics (Actual Data)', 40, y);
    y += 18;
    doc.setFontSize(10);
    const entries = Object.entries(metrics);
    if (entries.length === 0) {
      doc.text('No validated business metrics recorded yet.', 40, y);
      y += 16;
    } else {
      for (const [k, v] of entries) {
        doc.text(`- ${k}: ${v}`, 45, y);
        y += 15;
      }
    }
    y += 10;
    doc.setFontSize(12);
    doc.text(`Recent Calculation Executions (${executions.length})`, 40, y);
    y += 18;
    doc.setFontSize(9);
    for (const ex of executions.slice(0, 12)) {
      doc.text(`- ${ex.calculator_name}`, 45, y);
      y += 14;
    }
    doc.save('profitmachines-management-report.pdf');
  }

  function exportExcel() {
    const wb = XLSX.utils.book_new();
    const metricRows = Object.entries(metrics).map(([k, v]) => ({ Metric: k, Value: v, Period: reportingPeriod }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(metricRows.length ? metricRows : [{ Note: 'No metrics yet' }]), 'Validated Metrics');
    const execRows = executions.map((e: any) => ({
      Name: e.calculator_name,
      ExecutedAt: e.created_at,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(execRows.length ? execRows : [{ Note: 'No runs yet' }]), 'Executions');
    XLSX.writeFile(wb, 'profitmachines-management-report.xlsx');
  }

  function exportCsv() {
    const rows = [
      ['Metric', 'Value', 'Reporting Period'],
      ...Object.entries(metrics).map(([k, v]) => [k, String(v), reportingPeriod]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'profitmachines-management-report.csv';
    a.click();
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        {workspace?.isDemoMode && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
            <span>
              <strong>DEMO DATA — ILLUSTRATIVE ONLY:</strong> Reports below use Vihana synthetic demo metrics. Saving a
              snapshot keeps it in local browser state only (production Supabase is not modified).
            </span>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-[#0F172A]">Reports & Insights</h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Generate traceable executive reports preserving data sources, assumptions, and missing-data disclosures.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={exportPdf}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <Download className="h-3.5 w-3.5" /> Export PDF
            </button>
            <button
              onClick={exportExcel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#10B981]" /> Export Excel
            </button>
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <Download className="h-3.5 w-3.5 text-[#2563EB]" /> Export CSV
            </button>
            <button
              onClick={handleSaveReport}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <FileText className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Report Snapshot'}
            </button>
          </div>
        </div>
        {saveFeedback?.error && (
          <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {saveFeedback.error}
          </div>
        )}
        {saveFeedback?.localDemoOnly && (
          <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Snapshot saved locally in Demo Mode (DEMO DATA — ILLUSTRATIVE ONLY). Production Supabase was not modified.
          </div>
        )}
        {saveFeedback && !saveFeedback.error && !saveFeedback.localDemoOnly && (
          <PersistenceNotice
            persistedToSupabase={saveFeedback.persistedToSupabase}
            persistenceError={saveFeedback.persistenceError}
            successText="Report snapshot persisted to Supabase."
          />
        )}

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#64748B]">Report Template</span>
            <select
              value={template}
              onChange={(e) => {
                setTemplate(e.target.value);
                setTitle(`${e.target.value} Report`);
              }}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A]"
            >
              {REPORT_TEMPLATES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#64748B]">Report Title</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full max-w-md rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-sm text-[#0F172A]"
            />
          </label>
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <h2 className="text-base font-semibold text-[#0F172A]">Saved Report History</h2>
        {[...localDemoReports, ...(workspace?.reports || [])].length === 0 ? (
          <p className="mt-2 text-sm text-[#64748B]">No saved report snapshots yet.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {[...localDemoReports, ...(workspace?.reports || [])].map((r: any) => (
              <li key={r.id} className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-4 py-2.5">
                <span className="font-medium text-[#0F172A]">{r.title}</span>
                <span className="text-xs text-[#64748B]">{r.reporting_period} • {new Date(r.created_at).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

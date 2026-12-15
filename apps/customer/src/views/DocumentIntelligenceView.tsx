import React, { useState } from 'react';
import { AlertCircle, FileUp } from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';
import { PersistenceNotice } from '../components/ui/EnterpriseUI';

export function DocumentIntelligenceView({
  onConfirmed,
  workspace,
}: {
  onConfirmed?: () => void;
  workspace?: any;
}) {
  const [extracting, setExtracting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [extraction, setExtraction] = useState<any>(null);
  const [editableValues, setEditableValues] = useState<Record<string, number>>({});
  const [persistStatus, setPersistStatus] = useState<{ persistedToSupabase?: boolean; persistenceError?: string; text: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setExtracting(true);
    setError(null);
    setPersistStatus(null);

    try {
      const arrayBuf = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuf);
      let binary = '';
      for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
      const contentBase64 = btoa(binary);

      const res = await customerFetch('/api/customer?route=document-extract', {
        method: 'POST',
        body: JSON.stringify({ filename: file.name, contentBase64 }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Document extraction failed.');
      } else {
        setExtraction(json.extraction);
        const initVals: Record<string, number> = {};
        for (const m of json.extraction.extracted_metrics || []) {
          initVals[m.metricKey] = m.value;
        }
        setEditableValues(initVals);
        setPersistStatus({
          persistedToSupabase: json.persistedToSupabase,
          persistenceError: json.persistenceError,
          text: 'Document extraction recorded in Supabase.',
        });
      }
    } catch (err: any) {
      setError(err?.message || 'Error reading file.');
    } finally {
      setExtracting(false);
    }
  }

  async function handleConfirmExtraction() {
    if (!extraction) return;
    setConfirming(true);
    setError(null);
    try {
      const res = await customerFetch('/api/customer?route=document-confirm', {
        method: 'POST',
        body: JSON.stringify({
          extractionId: extraction.id,
          confirmedMetrics: editableValues,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to confirm extracted metrics.');
      } else {
        setPersistStatus({
          persistedToSupabase: json.persistedToSupabase,
          persistenceError: json.persistenceError,
          text: 'Confirmed metrics persisted to your validated Business Data Layer.',
        });
        setExtraction((prev: any) => ({ ...prev, extraction_status: 'CONFIRMED' }));
        onConfirmed?.();
      }
    } catch (err: any) {
      setError(err?.message || 'Confirmation request failed.');
    } finally {
      setConfirming(false);
    }
  }

  const demoDocs: any[] = workspace?.isDemoMode && Array.isArray(workspace?.documentExtractions)
    ? workspace.documentExtractions
    : [];

  return (
    <div className="space-y-6">
      {workspace?.isDemoMode && demoDocs.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/50 p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-amber-950">
                Sample Extracted Documents (DEMO DATA — ILLUSTRATIVE ONLY)
              </h2>
              <p className="text-xs text-amber-900/80">
                Synthetic extractions for Vihana demo verification. Preview any document without modifying Supabase.
              </p>
            </div>
            <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
              DEMO DATA — ILLUSTRATIVE ONLY
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {demoDocs.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-white p-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[#0F172A]">{doc.filename}</div>
                  <div className="text-[#64748B]">
                    Status: {doc.extraction_status} · Classification: {doc.data_classification}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const entries = Object.entries(doc.extracted_metrics || {});
                    const mapped = entries.map(([metricKey, val]) => ({
                      metricKey,
                      label: metricKey,
                      value: Number(val || 0),
                      sourceReference: `${doc.filename} (DEMO)`,
                      confidence: 0.95,
                    }));
                    setExtraction({
                      id: doc.id,
                      filename: doc.filename,
                      extraction_status: doc.extraction_status,
                      extracted_metrics: mapped,
                      warnings: ['DEMO DATA — ILLUSTRATIVE ONLY: Synthetic extraction preview.'],
                    });
                    const initVals: Record<string, number> = {};
                    for (const m of mapped) initVals[m.metricKey] = m.value;
                    setEditableValues(initVals);
                  }}
                  className="shrink-0 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100"
                >
                  Preview
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <h1 className="text-xl font-semibold text-[#0F172A]">Document Intelligence</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Upload CSV, XLSX, PDF, DOCX, or PPTX files. Extracted values show exact file/sheet references and must be
          explicitly confirmed before entering calculations.
        </p>

        <label className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-8 hover:border-[#2563EB]">
          <FileUp className="h-8 w-8 text-[#2563EB]" />
          <span className="mt-2 text-sm font-medium text-[#0F172A]">
            {extracting ? 'Extracting & validating metrics...' : 'Select a business document (.csv, .xlsx, .pdf, .docx, .pptx)'}
          </span>
          <input
            type="file"
            accept=".csv,.xlsx,.xls,.pdf,.docx,.pptx,.txt"
            onChange={handleFileSelect}
            className="hidden"
          />
        </label>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" /> {error}
          </div>
        )}
        {persistStatus && (
          <PersistenceNotice
            persistedToSupabase={persistStatus.persistedToSupabase}
            persistenceError={persistStatus.persistenceError}
            successText={persistStatus.text}
          />
        )}
      </div>

      {extraction && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Extracted Metrics — {extraction.filename}
              </h2>
              <p className="text-xs text-[#64748B]">Status: {extraction.extraction_status}</p>
            </div>
            {extraction.extracted_metrics?.length > 0 && extraction.extraction_status !== 'CONFIRMED' && (
              <button
                onClick={handleConfirmExtraction}
                disabled={confirming}
                className="rounded-lg bg-[#10B981] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                {confirming ? 'Confirming...' : 'Confirm & Sync to Workspace'}
              </button>
            )}
          </div>

          {extraction.warnings?.length > 0 && (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              {extraction.warnings.join(' ')}
            </div>
          )}

          {extraction.extracted_metrics?.length > 0 ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                    <th className="py-2 pr-4">Metric</th>
                    <th className="py-2 pr-4">Value (Editable)</th>
                    <th className="py-2 pr-4">Source Reference</th>
                    <th className="py-2">Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {extraction.extracted_metrics.map((m: any) => (
                    <tr key={m.metricKey} className="border-b border-[#E2E8F0] last:border-0">
                      <td className="py-2 pr-4 font-medium text-[#0F172A]">{m.label}</td>
                      <td className="py-2 pr-4">
                        <input
                          type="number"
                          value={editableValues[m.metricKey] ?? m.value}
                          onChange={(e) =>
                            setEditableValues((prev) => ({
                              ...prev,
                              [m.metricKey]: Number(e.target.value),
                            }))
                          }
                          className="w-36 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-sm"
                        />
                      </td>
                      <td className="py-2 pr-4 text-xs text-[#64748B]">{m.sourceRef}</td>
                      <td className="py-2 text-xs font-semibold text-[#2563EB]">{m.confidence}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4 text-sm text-[#64748B]">
              No matching financial metrics found in this file.
            </p>
          )}

          {extraction.missing_metrics?.length > 0 && (
            <p className="mt-4 text-xs text-[#64748B]">
              <strong>Missing / Not Found:</strong> {extraction.missing_metrics.join(', ')}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

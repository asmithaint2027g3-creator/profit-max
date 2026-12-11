import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  History,
  Loader2,
  Plus,
  RefreshCw,
  Settings2,
  Table2,
  Trash2,
  Unlink,
} from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';

export type BusinessCategory =
  | 'CRM_DATA'
  | 'WEBSITE_TRAFFIC_DATA'
  | 'MARKETING_DATA'
  | 'SALES_DATA'
  | 'CUSTOMER_DATA'
  | 'OTHER_BUSINESS_DATA';

export const BUSINESS_CATEGORIES: Array<{ value: BusinessCategory; label: string }> = [
  { value: 'CRM_DATA', label: 'CRM Data' },
  { value: 'WEBSITE_TRAFFIC_DATA', label: 'Website Traffic Data' },
  { value: 'MARKETING_DATA', label: 'Marketing Data' },
  { value: 'SALES_DATA', label: 'Sales Data' },
  { value: 'CUSTOMER_DATA', label: 'Customer Data' },
  { value: 'OTHER_BUSINESS_DATA', label: 'Other Business Data' },
];

export const SYNC_SCHEDULES = [
  { value: 'MANUAL', label: 'Manual' },
  { value: 'HOURLY', label: 'Hourly' },
  { value: 'DAILY', label: 'Daily' },
  { value: 'WEEKLY', label: 'Weekly' },
] as const;

interface Props {
  googleProvider: any;
  onConnect: (action: 'connect' | 'reconnect') => void;
  onDisconnectAccount: () => void;
  onUpdated?: () => Promise<void> | void;
}

export function GoogleSheetsMultiWorkspace({
  googleProvider,
  onConnect,
  onDisconnectAccount,
  onUpdated,
}: Props) {
  const status = googleProvider?.connectionStatus || 'DISCONNECTED';
  const isConnected = status === 'CONNECTED';
  const needsReconnect = status === 'RECONNECT_REQUIRED' || status === 'ERROR';

  const [connections, setConnections] = useState<any[]>([]);
  const [syncHistory, setSyncHistory] = useState<any[]>([]);
  const [loadingConns, setLoadingConns] = useState(false);
  const [showBuilder, setShowBuilder] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [autoConnecting, setAutoConnecting] = useState(false);
  const [autoReport, setAutoReport] = useState<any>(null);

  // Builder state
  const [editingConnId, setEditingConnId] = useState<string | null>(null);
  const [spreadsheets, setSpreadsheets] = useState<Array<{ id: string; name: string; modifiedTime?: string }>>([]);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [loadingSheets, setLoadingSheets] = useState(false);
  const [manualSheetId, setManualSheetId] = useState('');
  const [selectedSpreadsheet, setSelectedSpreadsheet] = useState<{
    spreadsheetId: string;
    title: string;
    sheets: Array<{ sheetId?: number; title: string; rowCount: number; columnCount: number }>;
  } | null>(null);
  const [selectedTab, setSelectedTab] = useState('');
  const [connectionName, setConnectionName] = useState('');
  const [businessCategory, setBusinessCategory] = useState<BusinessCategory>('WEBSITE_TRAFFIC_DATA');
  const [syncSchedule, setSyncSchedule] = useState<'MANUAL' | 'HOURLY' | 'DAILY' | 'WEEKLY'>('MANUAL');
  const [sourcePrecedence, setSourcePrecedence] = useState<number>(100);
  const [customRange, setCustomRange] = useState('A1:Z500');
  const [sheetPeriod, setSheetPeriod] = useState('Current Period');
  const [sheetCurrency, setSheetCurrency] = useState('USD');

  const [previewData, setPreviewData] = useState<{ range: string; headers: string[]; rows: any[][] } | null>(null);
  const [suggestedMappings, setSuggestedMappings] = useState<any[]>([]);
  const [destinationFields, setDestinationFields] = useState<any[]>([]);
  const [columnMappings, setColumnMappings] = useState<Record<string, string>>({});
  const [validationResult, setValidationResult] = useState<any>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [validating, setValidating] = useState(false);
  const [savingAndImporting, setSavingAndImporting] = useState(false);

  async function loadConnections() {
    setLoadingConns(true);
    try {
      const [cRes, hRes] = await Promise.all([
        customerFetch('/api/customer?route=google-sheets-connections'),
        customerFetch('/api/customer?route=google-sheets-sync-history'),
      ]);
      if (cRes.ok) {
        const cJson = await cRes.json();
        setConnections(Array.isArray(cJson.connections) ? cJson.connections : []);
      }
      if (hRes.ok) {
        const hJson = await hRes.json();
        setSyncHistory(Array.isArray(hJson.syncJobs) ? hJson.syncJobs : []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingConns(false);
    }
  }

  useEffect(() => {
    if (isConnected) {
      loadConnections();
    }
  }, [isConnected]);

  async function loadDriveSpreadsheets(pageToken?: string) {
    setError(null);
    setLoadingSheets(true);
    try {
      const qs = new URLSearchParams({ route: 'google-sheets-spreadsheets', pageSize: '15' });
      if (pageToken) qs.set('pageToken', pageToken);
      const res = await customerFetch(`/api/customer?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to load spreadsheets from Google Drive.');
        return;
      }
      setSpreadsheets((prev) => (pageToken ? [...prev, ...(json.spreadsheets || [])] : json.spreadsheets || []));
      setNextPageToken(json.nextPageToken || null);
    } catch (e: any) {
      setError(e?.message || 'Failed to load spreadsheets.');
    } finally {
      setLoadingSheets(false);
    }
  }

  async function inspectSpreadsheet(idOrUrl: string, preferredTab?: string) {
    if (!idOrUrl.trim()) return;
    setError(null);
    setLoadingPreview(true);
    setPreviewData(null);
    setValidationResult(null);
    try {
      const qs = new URLSearchParams({
        route: 'google-sheets-metadata',
        spreadsheetId: idOrUrl.trim(),
      });
      const res = await customerFetch(`/api/customer?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to inspect spreadsheet metadata.');
        return;
      }
      const tabs = json.sheets || [];
      setSelectedSpreadsheet({ spreadsheetId: json.spreadsheetId, title: json.title, sheets: tabs });
      const chosenTab = preferredTab && tabs.some((t: any) => t.title === preferredTab) ? preferredTab : tabs[0]?.title || '';
      setSelectedTab(chosenTab);
      if (!connectionName) {
        setConnectionName(`${json.title}${chosenTab ? ` (${chosenTab})` : ''}`);
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to inspect spreadsheet.');
    } finally {
      setLoadingPreview(false);
    }
  }

  async function handlePreviewAndSuggest(catOverride?: BusinessCategory, existingMap?: Record<string, string>) {
    if (!selectedSpreadsheet) return;
    setError(null);
    setValidationResult(null);
    setLoadingPreview(true);
    try {
      const qs = new URLSearchParams({
        route: 'google-sheets-preview',
        spreadsheetId: selectedSpreadsheet.spreadsheetId,
        range: 'A1:Z25',
        category: catOverride || businessCategory,
      });
      if (selectedTab) qs.set('sheetTitle', selectedTab);
      const res = await customerFetch(`/api/customer?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to preview spreadsheet range.');
        return;
      }
      setPreviewData({ range: json.range, headers: json.headers || [], rows: json.rows || [] });
      const sug = Array.isArray(json.suggestedMappings) ? json.suggestedMappings : [];
      setSuggestedMappings(sug);
      setDestinationFields(Array.isArray(json.destinationFields) ? json.destinationFields : []);
      const nextMap: Record<string, string> = {};
      for (const s of sug) {
        nextMap[s.sourceColumn] = existingMap?.[s.sourceColumn] ?? s.destinationKey ?? '__UNMAPPED__';
      }
      setColumnMappings(nextMap);
    } catch (e: any) {
      setError(e?.message || 'Preview failed.');
    } finally {
      setLoadingPreview(false);
    }
  }

  async function handleValidateMapping() {
    if (!selectedSpreadsheet) return;
    setError(null);
    setValidating(true);
    try {
      const res = await customerFetch('/api/customer?route=google-sheets-preview-import', {
        method: 'POST',
        body: JSON.stringify({
          spreadsheetId: selectedSpreadsheet.spreadsheetId,
          sheetTitle: selectedTab,
          range: customRange || 'A1:Z100',
          category: businessCategory,
          columnMappings,
          reportingPeriod: sheetPeriod,
          currency: sheetCurrency,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Validation failed.');
        return;
      }
      setValidationResult(json.validation);
    } catch (e: any) {
      setError(e?.message || 'Validation failed.');
    } finally {
      setValidating(false);
    }
  }

  async function handleSaveAndImport() {
    if (!selectedSpreadsheet) return;
    setError(null);
    setNotice(null);
    setSavingAndImporting(true);
    try {
      const saveRes = await customerFetch('/api/customer?route=google-sheets-connections', {
        method: 'POST',
        body: JSON.stringify({
          id: editingConnId || undefined,
          connectionName: connectionName.trim() || `${selectedSpreadsheet.title} (${selectedTab})`,
          spreadsheetId: selectedSpreadsheet.spreadsheetId,
          spreadsheetName: selectedSpreadsheet.title,
          sheetTitle: selectedTab || 'Sheet1',
          sheetRange: customRange || 'A1:Z500',
          businessCategory,
          columnMappings,
          syncSchedule,
          sourcePrecedence,
        }),
      });
      const saveJson = await saveRes.json();
      if (!saveRes.ok || !saveJson.connection) {
        setError(saveJson.error || 'Failed to save spreadsheet connection.');
        return;
      }

      const syncRes = await customerFetch('/api/customer?route=google-sheets-connection-sync', {
        method: 'POST',
        body: JSON.stringify({
          connectionId: saveJson.connection.id,
          reportingPeriod: sheetPeriod,
          currency: sheetCurrency,
        }),
      });
      const syncJson = await syncRes.json();
      if (!syncRes.ok) {
        setError(syncJson.error || 'Connection saved, but initial sync failed.');
        await loadConnections();
        return;
      }

      setNotice(
        `Connected & synced "${saveJson.connection.connectionName}": ${syncJson.recordsImported} valid record(s) (${syncJson.incremental?.insertedCount ?? 0} inserted, ${syncJson.incremental?.updatedCount ?? 0} updated).` +
          (syncJson.truncated && syncJson.truncationWarning ? ` Warning: ${syncJson.truncationWarning}` : '')
      );
      setShowBuilder(false);
      setEditingConnId(null);
      await Promise.all([loadConnections(), onUpdated?.()]);
    } catch (e: any) {
      setError(e?.message || 'Failed to save and import spreadsheet.');
    } finally {
      setSavingAndImporting(false);
    }
  }

  async function handleAutoConnectSpreadsheet(spreadsheetIdOrUrl: string) {
    if (!spreadsheetIdOrUrl.trim()) return;
    setError(null);
    setNotice(null);
    setAutoReport(null);
    setAutoConnecting(true);
    try {
      const res = await customerFetch('/api/customer?route=google-sheets-auto-connect', {
        method: 'POST',
        body: JSON.stringify({
          spreadsheetId: spreadsheetIdOrUrl.trim(),
          reportingPeriod: sheetPeriod,
          currency: sheetCurrency,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Automatic spreadsheet discovery failed.');
        return;
      }
      setAutoReport(json);
      setNotice(
        `Auto-connected "${json.discovery?.spreadsheetName}": ${json.discovery?.tabsDiscovered} tab(s) discovered, ${json.totals?.recordsImported ?? 0} record(s) imported.`
      );
      setShowBuilder(false);
      await Promise.all([loadConnections(), onUpdated?.()]);
    } catch (e: any) {
      setError(e?.message || 'Automatic spreadsheet discovery failed.');
    } finally {
      setAutoConnecting(false);
    }
  }

  async function handleSyncNow(connectionId: string) {
    setError(null);
    setNotice(null);
    setSyncingId(connectionId);
    try {
      const res = await customerFetch('/api/customer?route=google-sheets-connection-sync', {
        method: 'POST',
        body: JSON.stringify({ connectionId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Synchronisation failed.');
      } else {
        setNotice(
          `Sync complete: ${json.recordsImported} valid row(s) (${json.incremental?.insertedCount ?? 0} new, ${json.incremental?.updatedCount ?? 0} updated, ${json.incremental?.deletedCount ?? 0} removed).` +
            (json.truncated && json.truncationWarning ? ` Warning: ${json.truncationWarning}` : '')
        );
      }
      await Promise.all([loadConnections(), onUpdated?.()]);
    } catch (e: any) {
      setError(e?.message || 'Synchronisation failed.');
    } finally {
      setSyncingId(null);
    }
  }

  async function handleDisconnectSheet(connectionId: string, name: string) {
    setError(null);
    setNotice(null);
    try {
      const res = await customerFetch(`/api/customer?route=google-sheets-connections&connectionId=${encodeURIComponent(connectionId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setNotice(`Disconnected "${name}".`);
        await loadConnections();
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to disconnect spreadsheet.');
    }
  }

  function openNewBuilder() {
    setEditingConnId(null);
    setSelectedSpreadsheet(null);
    setSelectedTab('');
    setConnectionName('');
    setPreviewData(null);
    setValidationResult(null);
    setShowBuilder(true);
    if (isConnected && spreadsheets.length === 0) {
      loadDriveSpreadsheets();
    }
  }

  async function openEditMapping(conn: any) {
    setEditingConnId(conn.id);
    setConnectionName(conn.connectionName);
    setBusinessCategory(conn.businessCategory);
    setSyncSchedule(conn.syncSchedule || 'MANUAL');
    setSourcePrecedence(conn.sourcePrecedence ?? 100);
    setCustomRange(conn.sheetRange || 'A1:Z500');
    setShowBuilder(true);
    await inspectSpreadsheet(conn.spreadsheetId, conn.sheetTitle);
    setColumnMappings(conn.columnMappings || {});
  }

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-5">
      {/* Header: Google Account Status & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-[#0F172A]">Google Sheets — Multi-Spreadsheet Hub</h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  isConnected
                    ? 'bg-emerald-50 text-[#10B981]'
                    : needsReconnect
                      ? 'bg-rose-50 text-[#DC2626]'
                      : 'bg-slate-100 text-[#64748B]'
                }`}
              >
                {status}
              </span>
              {isConnected && (
                <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                  {connections.length} Connected Spreadsheet{connections.length === 1 ? '' : 's'}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Connect multiple purpose-specific Google Spreadsheets (CRM, Traffic, Marketing, Sales, Customer) under one Google account.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isConnected ? (
            <button
              type="button"
              onClick={() => onConnect(needsReconnect ? 'reconnect' : 'connect')}
              className="rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              {needsReconnect ? 'Reconnect Google Account' : 'Connect Google Account'}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={openNewBuilder}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" /> Add Spreadsheet
              </button>
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                <History className="h-3.5 w-3.5" /> View Sync History ({syncHistory.length})
              </button>
              <button
                type="button"
                onClick={() => onConnect('reconnect')}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Reconnect
              </button>
              <button
                type="button"
                onClick={onDisconnectAccount}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-[#DC2626] hover:bg-rose-100"
              >
                <Unlink className="h-3.5 w-3.5" /> Disconnect
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-[#DC2626]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-[#10B981]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> <span>{notice}</span>
        </div>
      )}

      {autoReport?.discovery && (
        <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 text-xs space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-[#020617]">
              Automatic Discovery Report · {autoReport.discovery.spreadsheetName}
            </span>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#2563EB]">
              {autoReport.discovery.tabsDiscovered} TABS DISCOVERED · {autoReport.totals?.recordsImported ?? 0} IMPORTED
            </span>
          </div>
          <div className="text-[#334155]">
            <strong>Detected Categories:</strong>{' '}
            {(autoReport.discovery.detectedCategories || []).join(', ') || 'None'}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {(autoReport.discovery.tabs || []).map((t: any) => (
              <div key={t.sheetTitle} className="rounded-lg border border-[#E2E8F0] bg-white p-2.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-[#0F172A] truncate">{t.sheetTitle}</span>
                  <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[9px] font-semibold text-[#2563EB]">
                    {t.category}
                  </span>
                </div>
                <div className="mt-1 text-[10px] text-[#64748B]">
                  Recognized: {(t.recognizedFields || []).join(', ') || 'None'}
                </div>
                {t.ambiguousColumns?.length > 0 && (
                  <div className="mt-0.5 text-[10px] text-amber-700">
                    Ambiguous (skipped): {t.ambiguousColumns.map((a: any) => a.column).join(', ')}
                  </div>
                )}
              </div>
            ))}
          </div>
          {autoReport.warnings?.length > 0 && (
            <div className="text-[11px] text-amber-800">
              <strong>Warnings:</strong> {autoReport.warnings.join(' | ')}
            </div>
          )}
        </div>
      )}

      {/* Connected Spreadsheets List */}
      {isConnected && (
        <div className="space-y-3">
          {loadingConns ? (
            <div className="flex items-center gap-2 text-xs text-[#64748B]">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading connected spreadsheets...
            </div>
          ) : connections.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-5 text-center">
              <p className="text-xs font-medium text-[#0F172A]">No spreadsheets connected yet.</p>
              <p className="mt-1 text-[11px] text-[#64748B]">
                Click <strong>Add Spreadsheet</strong> to connect CRM, Website Traffic, Marketing, Sales, or Customer sheets.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
              <table className="min-w-full divide-y divide-[#E2E8F0] text-xs">
                <thead className="bg-[#F8FAFC]">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Connection / Spreadsheet</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Worksheet</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Category</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Sync &amp; Schedule</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Records / Validation</th>
                    <th className="px-3 py-2 text-right font-semibold text-[#0F172A]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] bg-white">
                  {connections.map((c) => (
                    <tr key={c.id}>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-[#0F172A]">{c.connectionName}</div>
                        <div className="text-[11px] text-[#64748B]">{c.spreadsheetName}</div>
                        {c.lastError && <div className="mt-0.5 text-[11px] text-[#DC2626]">{c.lastError}</div>}
                      </td>
                      <td className="px-3 py-2.5 text-[#0F172A]">{c.sheetTitle}</td>
                      <td className="px-3 py-2.5">
                        <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#2563EB]">
                          {BUSINESS_CATEGORIES.find((b) => b.value === c.businessCategory)?.label || c.businessCategory}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-medium text-[#0F172A]">
                          {c.lastSyncStatus || 'PENDING'} · {c.syncSchedule}
                        </div>
                        <div className="text-[10px] text-[#64748B]">
                          {c.lastSyncedAt ? new Date(c.lastSyncedAt).toLocaleString() : 'Never synced'}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-[#0F172A]">{c.importedRecordCount} rows</div>
                        <span
                          className={`text-[10px] font-semibold ${
                            c.validationStatus === 'VALID'
                              ? 'text-[#10B981]'
                              : c.validationStatus === 'INVALID'
                                ? 'text-[#DC2626]'
                                : 'text-[#64748B]'
                          }`}
                        >
                          {c.validationStatus}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSyncNow(c.id)}
                            disabled={syncingId === c.id}
                            className="inline-flex items-center gap-1 rounded bg-[#2563EB] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                          >
                            {syncingId === c.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                            Sync Now
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditMapping(c)}
                            className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                          >
                            <Settings2 className="h-3 w-3" /> Configure Mapping
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDisconnectSheet(c.id, c.connectionName)}
                            className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-medium text-[#DC2626] hover:bg-rose-100"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Add / Configure Spreadsheet Connection Builder */}
      {isConnected && showBuilder && (
        <div className="rounded-xl border border-[#BFDBFE] bg-[#F8FAFC] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0F172A]">
              {editingConnId ? 'Configure Spreadsheet Mapping' : 'Add Google Spreadsheet Connection'}
            </h3>
            <button
              type="button"
              onClick={() => setShowBuilder(false)}
              className="text-xs font-semibold text-[#64748B] hover:text-[#0F172A]"
            >
              Close
            </button>
          </div>

          {/* Step 1: Select Spreadsheet (1-Click Automatic Discovery & Sync) */}
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={manualSheetId}
              onChange={(e) => setManualSheetId(e.target.value)}
              placeholder="Paste Google Spreadsheet URL or ID..."
              className="flex-1 min-w-[240px] rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs text-[#0F172A]"
            />
            <button
              type="button"
              onClick={() => handleAutoConnectSpreadsheet(manualSheetId)}
              disabled={!manualSheetId.trim() || autoConnecting}
              className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {autoConnecting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              Auto-Analyze &amp; Connect
            </button>
            <button
              type="button"
              onClick={() => inspectSpreadsheet(manualSheetId)}
              disabled={!manualSheetId.trim() || loadingPreview}
              className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
            >
              Manual Inspect
            </button>
            <button
              type="button"
              onClick={() => loadDriveSpreadsheets()}
              disabled={loadingSheets}
              className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white"
            >
              {loadingSheets ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Browse Drive
            </button>
          </div>

          {spreadsheets.length > 0 && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {spreadsheets.map((s) => (
                <div
                  key={s.id}
                  className={`rounded-lg border p-2.5 text-left text-xs space-y-2 ${
                    selectedSpreadsheet?.spreadsheetId === s.id
                      ? 'border-[#2563EB] bg-[#EFF6FF]'
                      : 'border-[#E2E8F0] bg-white'
                  }`}
                >
                  <div>
                    <div className="font-semibold text-[#0F172A] truncate">{s.name}</div>
                    <div className="text-[10px] text-[#64748B]">
                      {s.modifiedTime ? `Modified ${new Date(s.modifiedTime).toLocaleDateString()}` : s.id}
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAutoConnectSpreadsheet(s.id)}
                      disabled={autoConnecting}
                      className="rounded bg-[#10B981] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {autoConnecting ? 'Analyzing...' : 'Auto-Analyze & Connect'}
                    </button>
                    <button
                      type="button"
                      onClick={() => inspectSpreadsheet(s.id)}
                      className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px] font-medium text-[#64748B] hover:text-[#0F172A]"
                    >
                      Manual
                    </button>
                  </div>
                </div>
              ))}
              {nextPageToken && (
                <button
                  type="button"
                  onClick={() => loadDriveSpreadsheets(nextPageToken)}
                  className="text-left text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Load more spreadsheets →
                </button>
              )}
            </div>
          )}

          {/* Step 2: Worksheet, Name, Category & Schedule */}
          {selectedSpreadsheet && (
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#E2E8F0] bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#64748B]">Connection Name</label>
                <input
                  type="text"
                  value={connectionName}
                  onChange={(e) => setConnectionName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs text-[#0F172A]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#64748B]">Worksheet / Tab</label>
                <select
                  value={selectedTab}
                  onChange={(e) => setSelectedTab(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs text-[#0F172A]"
                >
                  {selectedSpreadsheet.sheets.map((t) => (
                    <option key={t.title} value={t.title}>
                      {t.title} ({t.rowCount}×{t.columnCount})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#64748B]">Business Data Category</label>
                <select
                  value={businessCategory}
                  onChange={(e) => setBusinessCategory(e.target.value as BusinessCategory)}
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs text-[#0F172A]"
                >
                  {BUSINESS_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#64748B]">Sync Schedule</label>
                <select
                  value={syncSchedule}
                  onChange={(e) => setSyncSchedule(e.target.value as any)}
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs text-[#0F172A]"
                >
                  {SYNC_SCHEDULES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#64748B]">Reporting Period / Currency</label>
                <div className="mt-1 flex gap-1.5">
                  <input
                    type="text"
                    value={sheetPeriod}
                    onChange={(e) => setSheetPeriod(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E8F0] px-2 py-1.5 text-xs"
                  />
                  <select
                    value={sheetCurrency}
                    onChange={(e) => setSheetCurrency(e.target.value)}
                    className="rounded-lg border border-[#E2E8F0] px-2 py-1.5 text-xs"
                  >
                    <option value="USD">USD</option>
                    <option value="INR">INR</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                  </select>
                </div>
              </div>
              <div className="flex items-end gap-2">
                <button
                  type="button"
                  onClick={() => handlePreviewAndSuggest(businessCategory, editingConnId ? columnMappings : undefined)}
                  disabled={loadingPreview}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
                >
                  <Table2 className="h-3.5 w-3.5" /> Preview Data &amp; Map Columns
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Column Mapping & Validation Preview */}
          {previewData && (
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F172A]">
                  Column Mapping ({previewData.headers.length} headers detected)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleValidateMapping}
                    disabled={validating}
                    className="rounded-lg border border-[#2563EB] px-3 py-1.5 text-xs font-semibold text-[#2563EB] hover:bg-[#EFF6FF]"
                  >
                    {validating ? 'Validating...' : 'Validate & Preview Import'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveAndImport}
                    disabled={savingAndImporting}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {savingAndImporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                    Import Data &amp; Save Connection
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#E2E8F0] text-xs">
                  <thead className="bg-[#F8FAFC]">
                    <tr>
                      <th className="px-2.5 py-1.5 text-left font-semibold text-[#0F172A]">Google Sheet Column</th>
                      <th className="px-2.5 py-1.5 text-left font-semibold text-[#0F172A]">Sample Value</th>
                      <th className="px-2.5 py-1.5 text-left font-semibold text-[#0F172A]">ProfitMachines Field</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {suggestedMappings.map((m) => (
                      <tr key={m.sourceColumn}>
                        <td className="px-2.5 py-1.5 font-medium text-[#0F172A]">{m.sourceColumn}</td>
                        <td className="px-2.5 py-1.5 text-[#64748B] truncate max-w-[180px]">{m.sampleValues[0] || '—'}</td>
                        <td className="px-2.5 py-1.5">
                          <select
                            value={columnMappings[m.sourceColumn] ?? '__UNMAPPED__'}
                            onChange={(e) => setColumnMappings((prev) => ({ ...prev, [m.sourceColumn]: e.target.value }))}
                            className="rounded border border-[#E2E8F0] bg-white px-2 py-1 text-xs text-[#0F172A]"
                          >
                            <option value="__UNMAPPED__">— Unmapped (Skip) —</option>
                            {destinationFields.map((df: any) => (
                              <option key={df.key} value={df.key}>
                                [{df.group}] {df.label}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {validationResult && (
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs space-y-1.5">
                  <div className="font-semibold text-[#0F172A]">
                    Validation Summary: {validationResult.recordsValid} valid, {validationResult.recordsSkipped} skipped,{' '}
                    {validationResult.recordsFailed} failed, {validationResult.duplicateCount} duplicates prevented
                  </div>
                  {validationResult.rowIssues?.length > 0 && (
                    <ul className="list-disc pl-5 text-[11px] text-[#DC2626]">
                      {validationResult.rowIssues.slice(0, 5).map((iss: any, idx: number) => (
                        <li key={idx}>
                          Row {iss.rowNumber} ({iss.field}): {iss.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Sync History Panel */}
      {isConnected && showHistory && (
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2">
          <div className="text-xs font-bold text-[#0F172A]">Recent Google Sheets Sync History</div>
          {syncHistory.length === 0 ? (
            <div className="text-xs text-[#64748B]">No sync runs recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#E2E8F0] text-xs bg-white rounded">
                <thead className="bg-[#F1F5F9]">
                  <tr>
                    <th className="px-2.5 py-1.5 text-left">Spreadsheet / Tab</th>
                    <th className="px-2.5 py-1.5 text-left">Status</th>
                    <th className="px-2.5 py-1.5 text-left">Imported / Skipped / Failed</th>
                    <th className="px-2.5 py-1.5 text-left">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {syncHistory.slice(0, 10).map((job: any) => (
                    <tr key={job.id}>
                      <td className="px-2.5 py-1.5 font-medium">{job.spreadsheetName || job.spreadsheetId} ({job.sheetTitle})</td>
                      <td className="px-2.5 py-1.5">{job.status}</td>
                      <td className="px-2.5 py-1.5">{job.recordsImported} / {job.recordsSkipped} / {job.recordsFailed}</td>
                      <td className="px-2.5 py-1.5 text-[#64748B]">{job.startedAt ? new Date(job.startedAt).toLocaleString() : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Link2,
  Loader2,
  RefreshCw,
  Table2,
  Unlink,
} from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';

interface SheetTab {
  sheetId?: number;
  title: string;
  rowCount: number;
  columnCount: number;
}

interface SpreadsheetItem {
  id: string;
  name: string;
  modifiedTime?: string;
}

export function IntegrationsView({
  integrations,
  onUpdated,
}: {
  integrations: any[];
  onUpdated?: () => Promise<void> | void;
}) {
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyProvider, setBusyProvider] = useState<string | null>(null);

  // Google Sheets Explorer state (only active when server confirms CONNECTED)
  const [spreadsheets, setSpreadsheets] = useState<SpreadsheetItem[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [loadingSheets, setLoadingSheets] = useState(false);
  const [manualSheetId, setManualSheetId] = useState('');
  const [selectedSpreadsheet, setSelectedSpreadsheet] = useState<{
    spreadsheetId: string;
    title: string;
    sheets: SheetTab[];
  } | null>(null);
  const [selectedTab, setSelectedTab] = useState('');
  const [customRange, setCustomRange] = useState('A1:Z25');
  const [previewData, setPreviewData] = useState<{
    range: string;
    headers: string[];
    rows: any[][];
  } | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const oauthStatus = sp.get('oauth');
    const provider = sp.get('provider');
    const reason = sp.get('reason');
    if (oauthStatus && provider === 'google_sheets') {
      if (oauthStatus === 'connected') {
        setNotice('Google Sheets connected securely. Server-side OAuth tokens are active.');
        onUpdated?.();
      } else {
        setError(`Google Sheets authorization did not complete (${reason || 'unknown_error'}).`);
      }
      window.history.replaceState({}, '', '/integrations');
    }
  }, []);

  async function handleConnect(providerKey: string, action: 'connect' | 'reconnect' = 'connect') {
    setError(null);
    setNotice(null);
    setBusyProvider(providerKey);
    try {
      const res = await customerFetch('/api/customer?route=integrations', {
        method: 'POST',
        body: JSON.stringify({ action, providerKey }),
      });
      const json = await res.json();
      if (!res.ok) {
        const missing = (json.missingEnvVars || []).join(', ');
        setError(
          missing
            ? `${json.error} Missing server environment variables: ${missing}`
            : json.error || 'Integration request failed.'
        );
        setBusyProvider(null);
      } else if (json.authorizeUrl) {
        window.location.href = json.authorizeUrl;
      } else {
        setBusyProvider(null);
      }
    } catch (e: any) {
      setError(e?.message || 'Integration request failed.');
      setBusyProvider(null);
    }
  }

  async function handleDisconnect(providerKey: string) {
    setError(null);
    setNotice(null);
    setBusyProvider(providerKey);
    try {
      const res = await customerFetch('/api/customer?route=integrations', {
        method: 'POST',
        body: JSON.stringify({ action: 'disconnect', providerKey }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to disconnect integration.');
      } else {
        setSpreadsheets([]);
        setSelectedSpreadsheet(null);
        setPreviewData(null);
        setNotice('Google Sheets disconnected and server-side OAuth tokens cleared.');
        await onUpdated?.();
      }
    } catch (e: any) {
      setError(e?.message || 'Disconnect failed.');
    } finally {
      setBusyProvider(null);
    }
  }

  async function loadSpreadsheets(pageToken?: string) {
    setError(null);
    setLoadingSheets(true);
    try {
      const qs = new URLSearchParams({ route: 'google-sheets-spreadsheets', pageSize: '15' });
      if (pageToken) qs.set('pageToken', pageToken);
      const res = await customerFetch(`/api/customer?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to list Google Spreadsheets.');
        if (json.code === 'OAUTH_RECONNECT_REQUIRED') await onUpdated?.();
        return;
      }
      setSpreadsheets((prev) => (pageToken ? [...prev, ...(json.spreadsheets || [])] : json.spreadsheets || []));
      setNextPageToken(json.nextPageToken || null);
    } catch (e: any) {
      setError(e?.message || 'Failed to list spreadsheets.');
    } finally {
      setLoadingSheets(false);
    }
  }

  async function loadSpreadsheetMetadata(spreadsheetIdInput: string) {
    const id = spreadsheetIdInput.trim();
    if (!id) return;
    setError(null);
    setPreviewData(null);
    setLoadingPreview(true);
    try {
      const qs = new URLSearchParams({ route: 'google-sheets-metadata', spreadsheetId: id });
      const res = await customerFetch(`/api/customer?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to load spreadsheet metadata.');
        if (json.code === 'OAUTH_RECONNECT_REQUIRED') await onUpdated?.();
        return;
      }
      const tabs: SheetTab[] = json.sheets || [];
      setSelectedSpreadsheet({
        spreadsheetId: json.spreadsheetId,
        title: json.title,
        sheets: tabs,
      });
      setSelectedTab(tabs[0]?.title || '');
    } catch (e: any) {
      setError(e?.message || 'Failed to fetch spreadsheet metadata.');
    } finally {
      setLoadingPreview(false);
    }
  }

  async function loadPreview() {
    if (!selectedSpreadsheet) return;
    setError(null);
    setLoadingPreview(true);
    try {
      const qs = new URLSearchParams({
        route: 'google-sheets-preview',
        spreadsheetId: selectedSpreadsheet.spreadsheetId,
        range: customRange || 'A1:Z25',
      });
      if (selectedTab) qs.set('sheetTitle', selectedTab);
      const res = await customerFetch(`/api/customer?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to preview sheet range.');
        return;
      }
      setPreviewData({
        range: json.range,
        headers: json.headers || [],
        rows: json.rows || [],
      });
    } catch (e: any) {
      setError(e?.message || 'Failed to preview sheet range.');
    } finally {
      setLoadingPreview(false);
    }
  }

  async function handleReadOnlyImport() {
    if (!selectedSpreadsheet) return;
    setError(null);
    setNotice(null);
    setImporting(true);
    try {
      const res = await customerFetch('/api/customer?route=google-sheets-import', {
        method: 'POST',
        body: JSON.stringify({
          spreadsheetId: selectedSpreadsheet.spreadsheetId,
          sheetTitle: selectedTab,
          range: customRange || 'A1:Z100',
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Import failed.');
        return;
      }
      const importedKeys = Object.keys(json.importedMetrics || {});
      setNotice(
        `Read-only import complete: ${importedKeys.length} validated metric(s) imported (${importedKeys.join(', ')}).`
      );
      await onUpdated?.();
    } catch (e: any) {
      setError(e?.message || 'Import failed.');
    } finally {
      setImporting(false);
    }
  }

  const googleProv = integrations.find((i) => i.key === 'google_sheets');
  const isGoogleConnected = googleProv?.connectionStatus === 'CONNECTED';

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <h1 className="text-xl font-semibold text-[#172033]">Integrations</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Connect authorized business systems via provider-specific OAuth 2.0. Tokens remain encrypted server-side and
          tenant-isolated. Statuses reflect real server-verified credentials.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-[#059669]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {integrations.map((prov) => {
          const isConnecting = busyProvider === prov.key;
          const status = prov.connectionStatus || 'DISCONNECTED';
          const needsReconnect = status === 'RECONNECT_REQUIRED' || status === 'ERROR';
          const isConnected = status === 'CONNECTED';

          const badgeClass = isConnected
            ? 'bg-emerald-50 text-[#059669]'
            : needsReconnect
              ? 'bg-rose-50 text-[#DC2626]'
              : 'bg-slate-100 text-[#64748B]';

          return (
            <div
              key={prov.key}
              className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-[#172033]">{prov.name}</h2>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}>
                    {isConnecting ? 'CONNECTING' : status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#64748B]">{prov.description}</p>
                <div className="mt-3 text-xs text-[#172033]">
                  <strong>Modules:</strong> {(prov.supportedModules || []).join(', ')}
                </div>
                <div className="mt-2 text-xs text-[#64748B]">
                  <strong>Default Field Mapping:</strong>{' '}
                  {Object.entries(prov.defaultFieldMappings || {})
                    .map(([k, v]) => `${k} → ${v}`)
                    .join(' | ')}
                </div>
                {!prov.credentialsConfigured && prov.missingEnvVars?.length > 0 && (
                  <div className="mt-2 rounded bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
                    Awaiting OAuth credentials: {prov.missingEnvVars.join(', ')}
                  </div>
                )}
                {prov.lastError && (
                  <div className="mt-2 rounded bg-rose-50 px-2.5 py-1.5 text-[11px] text-[#DC2626]">
                    Connection Error: {prov.lastError}
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3 text-xs text-[#64748B]">
                <span>
                  Last Sync: {prov.lastSuccessfulSyncAt ? new Date(prov.lastSuccessfulSyncAt).toLocaleString() : 'Never synced'}
                </span>
                <div className="flex items-center gap-2">
                  {isConnected && (
                    <>
                      <button
                        type="button"
                        disabled={isConnecting}
                        onClick={() => handleConnect(prov.key, 'reconnect')}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 font-semibold text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-50"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Reconnect
                      </button>
                      <button
                        type="button"
                        disabled={isConnecting}
                        onClick={() => handleDisconnect(prov.key)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 font-semibold text-[#DC2626] hover:bg-rose-100 disabled:opacity-50"
                      >
                        <Unlink className="h-3.5 w-3.5" /> Disconnect
                      </button>
                    </>
                  )}
                  {!isConnected && (
                    <button
                      type="button"
                      disabled={isConnecting}
                      onClick={() => handleConnect(prov.key, needsReconnect ? 'reconnect' : 'connect')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {isConnecting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5" />
                      )}
                      {isConnecting ? 'Connecting...' : needsReconnect ? 'Reconnect' : 'Connect'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {isGoogleConnected && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-[#059669]" />
              <div>
                <h2 className="text-base font-semibold text-[#172033]">Google Sheets Explorer (Read-Only)</h2>
                <p className="text-xs text-[#64748B]">
                  Select a spreadsheet, inspect tabs, preview header &amp; row ranges, and confirm read-only import.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => loadSpreadsheets()}
              disabled={loadingSheets}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loadingSheets ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Load Spreadsheets
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={manualSheetId}
              onChange={(e) => setManualSheetId(e.target.value)}
              placeholder="Or paste Google Spreadsheet URL / ID..."
              className="flex-1 min-w-[240px] rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs text-[#172033]"
            />
            <button
              type="button"
              onClick={() => loadSpreadsheetMetadata(manualSheetId)}
              disabled={!manualSheetId.trim() || loadingPreview}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#172033] hover:bg-slate-100 disabled:opacity-50"
            >
              Inspect ID / URL
            </button>
          </div>

          {spreadsheets.length > 0 && (
            <div className="space-y-2">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {spreadsheets.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => loadSpreadsheetMetadata(s.id)}
                    className={`rounded-lg border p-3 text-left text-xs transition ${
                      selectedSpreadsheet?.spreadsheetId === s.id
                        ? 'border-[#2563EB] bg-[#EFF6FF]'
                        : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="font-semibold text-[#172033] truncate">{s.name}</div>
                    <div className="mt-0.5 text-[11px] text-[#64748B]">
                      {s.modifiedTime ? `Updated ${new Date(s.modifiedTime).toLocaleDateString()}` : s.id}
                    </div>
                  </button>
                ))}
              </div>
              {nextPageToken && (
                <button
                  type="button"
                  onClick={() => loadSpreadsheets(nextPageToken)}
                  disabled={loadingSheets}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Load more spreadsheets →
                </button>
              )}
            </div>
          )}

          {selectedSpreadsheet && (
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold text-[#172033]">{selectedSpreadsheet.title}</div>
                <div className="text-xs text-[#64748B]">{selectedSpreadsheet.sheets.length} tab(s)</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedTab}
                  onChange={(e) => setSelectedTab(e.target.value)}
                  className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs text-[#172033]"
                >
                  {selectedSpreadsheet.sheets.map((tab) => (
                    <option key={tab.title} value={tab.title}>
                      {tab.title} ({tab.rowCount}×{tab.columnCount})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={customRange}
                  onChange={(e) => setCustomRange(e.target.value)}
                  placeholder="Range e.g. A1:Z25"
                  className="w-36 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs text-[#172033]"
                />
                <button
                  type="button"
                  onClick={loadPreview}
                  disabled={loadingPreview}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#172033] hover:bg-slate-100"
                >
                  <Table2 className="h-3.5 w-3.5" /> Preview Range
                </button>
                <button
                  type="button"
                  onClick={handleReadOnlyImport}
                  disabled={importing}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {importing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                  Confirm Read-Only Import
                </button>
              </div>

              {previewData && (
                <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] bg-white">
                  <table className="min-w-full divide-y divide-[#E2E8F0] text-xs">
                    <thead className="bg-[#F8FAFC]">
                      <tr>
                        {previewData.headers.map((h, i) => (
                          <th key={i} className="px-3 py-2 text-left font-semibold text-[#172033]">
                            {h || `Col ${i + 1}`}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {previewData.rows.slice(0, 10).map((r, rIdx) => (
                        <tr key={rIdx}>
                          {previewData.headers.map((_, cIdx) => (
                            <td key={cIdx} className="px-3 py-1.5 text-[#64748B]">
                              {String(r[cIdx] ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

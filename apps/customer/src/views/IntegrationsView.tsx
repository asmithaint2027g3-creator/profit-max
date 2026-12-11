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
import { GoogleSheetsMultiWorkspace } from '../components/GoogleSheetsMultiWorkspace';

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
  const [suggestedMappings, setSuggestedMappings] = useState<
    Array<{ sourceColumn: string; destinationKey: string; confidence: string; sampleValues: string[] }>
  >([]);
  const [destinationFields, setDestinationFields] = useState<
    Array<{ key: string; label: string; group: string }>
  >([]);
  const [columnMappings, setColumnMappings] = useState<Record<string, string>>({});
  const [sheetReportingPeriod, setSheetReportingPeriod] = useState('Current Period');
  const [sheetCurrency, setSheetCurrency] = useState('USD');
  const [importValidation, setImportValidation] = useState<any>(null);
  const [validatingImport, setValidatingImport] = useState(false);
  const [syncHistory, setSyncHistory] = useState<any[]>([]);
  const [retryingJobId, setRetryingJobId] = useState<string | null>(null);

  // Zoho CRM Explorer state (only active when server confirms CONNECTED)
  const [zohoModules, setZohoModules] = useState<Array<{ apiName: string; pluralLabel: string }>>([]);
  const [zohoModule, setZohoModule] = useState('Deals');
  const [zohoFields, setZohoFields] = useState<Array<{ apiName: string; fieldLabel: string; dataType: string }>>([]);
  const [zohoRecords, setZohoRecords] = useState<any[]>([]);
  const [zohoPage, setZohoPage] = useState(1);
  const [zohoMoreRecords, setZohoMoreRecords] = useState(false);
  const [loadingZoho, setLoadingZoho] = useState(false);
  const [importingZoho, setImportingZoho] = useState(false);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const oauthStatus = sp.get('oauth');
    const provider = sp.get('provider');
    const reason = sp.get('reason');
    if (oauthStatus && (provider === 'google_sheets' || provider === 'zoho_crm')) {
      const label = provider === 'zoho_crm' ? 'Zoho CRM' : 'Google Sheets';
      if (oauthStatus === 'connected') {
        setNotice(`${label} connected securely. Server-side OAuth tokens are active.`);
        onUpdated?.();
      } else {
        setError(`${label} authorization did not complete (${reason || 'unknown_error'}).`);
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
        if (providerKey === 'google_sheets') {
          setSpreadsheets([]);
          setSelectedSpreadsheet(null);
          setPreviewData(null);
          setNotice('Google Sheets disconnected and server-side OAuth tokens cleared.');
        } else if (providerKey === 'zoho_crm') {
          setZohoModules([]);
          setZohoFields([]);
          setZohoRecords([]);
          setNotice('Zoho CRM disconnected and server-side OAuth tokens cleared.');
        }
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

  async function loadSyncHistory() {
    try {
      const res = await customerFetch('/api/customer?route=google-sheets-sync-history');
      if (res.ok) {
        const json = await res.json();
        setSyncHistory(Array.isArray(json.syncJobs) ? json.syncJobs : []);
      }
    } catch {
      // Ignore sync history fetch failures
    }
  }

  useEffect(() => {
    const google = integrations.find((i) => i.key === 'google_sheets');
    if (google?.connectionStatus === 'CONNECTED') {
      loadSyncHistory();
    }
  }, [integrations]);

  async function loadPreview() {
    if (!selectedSpreadsheet) return;
    setError(null);
    setImportValidation(null);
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
      const suggestions = Array.isArray(json.suggestedMappings) ? json.suggestedMappings : [];
      setSuggestedMappings(suggestions);
      setDestinationFields(Array.isArray(json.destinationFields) ? json.destinationFields : []);
      const initMap: Record<string, string> = {};
      for (const s of suggestions) {
        initMap[s.sourceColumn] = s.destinationKey || '__UNMAPPED__';
      }
      setColumnMappings(initMap);
    } catch (e: any) {
      setError(e?.message || 'Failed to preview sheet range.');
    } finally {
      setLoadingPreview(false);
    }
  }

  async function handleValidateImportPreview() {
    if (!selectedSpreadsheet) return;
    setError(null);
    setValidatingImport(true);
    try {
      const res = await customerFetch('/api/customer?route=google-sheets-preview-import', {
        method: 'POST',
        body: JSON.stringify({
          spreadsheetId: selectedSpreadsheet.spreadsheetId,
          sheetTitle: selectedTab,
          range: customRange || 'A1:Z100',
          columnMappings,
          reportingPeriod: sheetReportingPeriod,
          currency: sheetCurrency,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Validation preview failed.');
        return;
      }
      setImportValidation(json.validation);
    } catch (e: any) {
      setError(e?.message || 'Validation preview failed.');
    } finally {
      setValidatingImport(false);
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
          spreadsheetName: selectedSpreadsheet.title,
          sheetTitle: selectedTab,
          range: customRange || 'A1:Z100',
          columnMappings,
          reportingPeriod: sheetReportingPeriod,
          currency: sheetCurrency,
          confirmed: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Import failed.');
        await loadSyncHistory();
        return;
      }
      const importedKeys = Object.keys(json.importedMetrics || {});
      setNotice(
        `Read-only import confirmed: ${json.recordsImported ?? json.rowCount} record(s) imported, ${json.recordsSkipped ?? 0} skipped, ${json.recordsFailed ?? 0} failed (${importedKeys.join(', ')}).`
      );
      setImportValidation(null);
      await Promise.all([onUpdated?.(), loadSyncHistory()]);
    } catch (e: any) {
      setError(e?.message || 'Import failed.');
    } finally {
      setImporting(false);
    }
  }

  async function handleRetrySyncJob(jobId: string) {
    setError(null);
    setNotice(null);
    setRetryingJobId(jobId);
    try {
      const res = await customerFetch('/api/customer?route=google-sheets-sync-retry', {
        method: 'POST',
        body: JSON.stringify({ jobId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Sync retry failed.');
      } else {
        setNotice(`Retry succeeded: ${json.syncJob?.recordsImported ?? 0} record(s) imported.`);
        await onUpdated?.();
      }
      await loadSyncHistory();
    } catch (e: any) {
      setError(e?.message || 'Retry failed.');
    } finally {
      setRetryingJobId(null);
    }
  }

  const googleProv = integrations.find((i) => i.key === 'google_sheets');
  const isGoogleConnected = googleProv?.connectionStatus === 'CONNECTED';
  const zohoProv = integrations.find((i) => i.key === 'zoho_crm');
  const isZohoConnected = zohoProv?.connectionStatus === 'CONNECTED';

  async function discoverZohoCrmModules() {
    setError(null);
    setLoadingZoho(true);
    try {
      const res = await customerFetch('/api/customer?route=zoho-crm-modules');
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to discover Zoho CRM modules.');
        if (json.code === 'OAUTH_RECONNECT_REQUIRED') await onUpdated?.();
        return;
      }
      const mods = json.modules || [];
      setZohoModules(mods);
      if (mods.length > 0 && !mods.some((m: any) => m.apiName === zohoModule)) {
        setZohoModule(mods[0].apiName);
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to discover Zoho CRM modules.');
    } finally {
      setLoadingZoho(false);
    }
  }

  async function discoverZohoCrmFields() {
    setError(null);
    setLoadingZoho(true);
    try {
      const qs = new URLSearchParams({ route: 'zoho-crm-fields', module: zohoModule });
      const res = await customerFetch(`/api/customer?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to inspect Zoho CRM fields.');
        if (json.code === 'OAUTH_RECONNECT_REQUIRED') await onUpdated?.();
        return;
      }
      setZohoFields(json.fields || []);
    } catch (e: any) {
      setError(e?.message || 'Failed to inspect Zoho CRM fields.');
    } finally {
      setLoadingZoho(false);
    }
  }

  async function loadZohoCrmRecords(page = 1) {
    setError(null);
    setLoadingZoho(true);
    try {
      const qs = new URLSearchParams({
        route: 'zoho-crm-records',
        module: zohoModule,
        page: String(page),
        perPage: '15',
      });
      const res = await customerFetch(`/api/customer?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to fetch Zoho CRM records.');
        if (json.code === 'OAUTH_RECONNECT_REQUIRED') await onUpdated?.();
        return;
      }
      setZohoRecords(json.records || []);
      setZohoPage(json.page || page);
      setZohoMoreRecords(Boolean(json.moreRecords));
    } catch (e: any) {
      setError(e?.message || 'Failed to fetch Zoho CRM records.');
    } finally {
      setLoadingZoho(false);
    }
  }

  async function handleZohoImport() {
    setError(null);
    setNotice(null);
    setImportingZoho(true);
    try {
      const res = await customerFetch('/api/customer?route=zoho-crm-import', {
        method: 'POST',
        body: JSON.stringify({ moduleApiName: zohoModule, page: zohoPage, perPage: 100 }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Zoho CRM import failed.');
        if (json.code === 'OAUTH_RECONNECT_REQUIRED') await onUpdated?.();
        return;
      }
      const metricKeys = Object.keys(json.importedMetrics || {});
      setNotice(
        `Zoho CRM read-only import complete: ${json.importedCount} ${json.moduleApiName} record(s) validated` +
          (json.duplicateCount ? ` (${json.duplicateCount} duplicates skipped)` : '') +
          (metricKeys.length ? ` • Metrics updated: ${metricKeys.join(', ')}` : '.')
      );
      await onUpdated?.();
    } catch (e: any) {
      setError(e?.message || 'Zoho CRM import failed.');
    } finally {
      setImportingZoho(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <h1 className="text-xl font-semibold text-[#0F172A]">Integrations</h1>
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
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-[#10B981]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> <span>{notice}</span>
        </div>
      )}

      <GoogleSheetsMultiWorkspace
        googleProvider={googleProv}
        onConnect={(action) => handleConnect('google_sheets', action)}
        onDisconnectAccount={() => handleDisconnect('google_sheets')}
        onUpdated={onUpdated}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {integrations.map((prov) => {
          const isConnecting = busyProvider === prov.key;
          const status = prov.connectionStatus || 'DISCONNECTED';
          const needsReconnect = status === 'RECONNECT_REQUIRED' || status === 'ERROR';
          const isConnected = status === 'CONNECTED';

          const badgeClass = isConnected
            ? 'bg-emerald-50 text-[#10B981]'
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
                  <h2 className="text-base font-semibold text-[#0F172A]">{prov.name}</h2>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}>
                    {isConnecting ? 'CONNECTING' : status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#64748B]">{prov.description}</p>
                <div className="mt-3 text-xs text-[#0F172A]">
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
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-50"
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
              <FileSpreadsheet className="h-5 w-5 text-[#10B981]" />
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Google Sheets Explorer (Read-Only)</h2>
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
              className="flex-1 min-w-[240px] rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs text-[#0F172A]"
            />
            <button
              type="button"
              onClick={() => loadSpreadsheetMetadata(manualSheetId)}
              disabled={!manualSheetId.trim() || loadingPreview}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-100 disabled:opacity-50"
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
                    <div className="font-semibold text-[#0F172A] truncate">{s.name}</div>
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
                <div className="text-sm font-semibold text-[#0F172A]">{selectedSpreadsheet.title}</div>
                <div className="text-xs text-[#64748B]">{selectedSpreadsheet.sheets.length} tab(s)</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedTab}
                  onChange={(e) => setSelectedTab(e.target.value)}
                  className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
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
                  className="w-36 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
                />
                <button
                  type="button"
                  onClick={loadPreview}
                  disabled={loadingPreview}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
                >
                  <Table2 className="h-3.5 w-3.5" /> Preview &amp; Map Columns
                </button>
                <input
                  type="text"
                  value={sheetReportingPeriod}
                  onChange={(e) => setSheetReportingPeriod(e.target.value)}
                  placeholder="Reporting Period"
                  className="w-32 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
                />
                <select
                  value={sheetCurrency}
                  onChange={(e) => setSheetCurrency(e.target.value)}
                  className="rounded-lg border border-[#E2E8F0] bg-white px-2 py-1.5 text-xs text-[#0F172A]"
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="INR">INR</option>
                </select>
                {previewData && (
                  <button
                    type="button"
                    onClick={handleValidateImportPreview}
                    disabled={validatingImport}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {validatingImport ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                    Validate &amp; Preview Import
                  </button>
                )}
                {importValidation?.readyToConfirm && (
                  <button
                    type="button"
                    onClick={handleReadOnlyImport}
                    disabled={importing}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {importing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                    Confirm Read-Only Import
                  </button>
                )}
              </div>

              {previewData && suggestedMappings.length > 0 && (
                <div className="rounded-lg border border-[#E2E8F0] bg-white p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#0F172A]">
                      Interactive Column Mapping ({previewData.headers.length} columns)
                    </span>
                    <span className="text-[11px] text-[#64748B]">
                      Unmapped columns are preserved for review and never forced into metrics.
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-[#E2E8F0] text-xs">
                      <thead className="bg-[#F8FAFC]">
                        <tr>
                          <th className="px-2.5 py-1.5 text-left font-semibold text-[#0F172A]">Source Column</th>
                          <th className="px-2.5 py-1.5 text-left font-semibold text-[#0F172A]">Sample</th>
                          <th className="px-2.5 py-1.5 text-left font-semibold text-[#0F172A]">Confidence</th>
                          <th className="px-2.5 py-1.5 text-left font-semibold text-[#0F172A]">Destination Field</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {suggestedMappings.map((m) => (
                          <tr key={m.sourceColumn}>
                            <td className="px-2.5 py-1.5 font-medium text-[#0F172A]">{m.sourceColumn}</td>
                            <td className="px-2.5 py-1.5 text-[#64748B] truncate max-w-[160px]">
                              {m.sampleValues[0] || '—'}
                            </td>
                            <td className="px-2.5 py-1.5">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  m.confidence === 'HIGH'
                                    ? 'bg-emerald-50 text-[#10B981]'
                                    : m.confidence === 'MEDIUM'
                                      ? 'bg-blue-50 text-[#2563EB]'
                                      : 'bg-slate-100 text-[#64748B]'
                                }`}
                              >
                                {m.confidence}
                              </span>
                            </td>
                            <td className="px-2.5 py-1.5">
                              <select
                                value={columnMappings[m.sourceColumn] ?? '__UNMAPPED__'}
                                onChange={(e) => {
                                  setColumnMappings((prev) => ({
                                    ...prev,
                                    [m.sourceColumn]: e.target.value,
                                  }));
                                  setImportValidation(null);
                                }}
                                className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-xs text-[#0F172A]"
                              >
                                <option value="__UNMAPPED__">Leave Unmapped (Preserve for Review)</option>
                                {destinationFields.map((df) => (
                                  <option key={df.key} value={df.key}>
                                    {df.label}
                                  </option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {importValidation && (
                <div className="rounded-lg border border-[#E2E8F0] bg-white p-3 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center gap-3 font-semibold text-[#0F172A]">
                    <span>Processed: {importValidation.recordsProcessed}</span>
                    <span className="text-[#10B981]">Valid: {importValidation.recordsValid}</span>
                    <span className="text-[#64748B]">Skipped: {importValidation.recordsSkipped}</span>
                    <span className="text-[#64748B]">Duplicates: {importValidation.duplicateCount}</span>
                    <span className="text-[#DC2626]">Failed: {importValidation.recordsFailed}</span>
                  </div>
                  {importValidation.unmappedColumns?.length > 0 && (
                    <div className="text-[11px] text-[#64748B]">
                      <strong>Preserved Unmapped Columns:</strong> {importValidation.unmappedColumns.join(', ')}
                    </div>
                  )}
                  {importValidation.rowIssues?.length > 0 && (
                    <div className="rounded bg-amber-50 p-2 text-[11px] text-amber-900 space-y-0.5">
                      {importValidation.rowIssues.slice(0, 5).map((iss: any, idx: number) => (
                        <div key={idx}>
                          Row {iss.rowNumber} ({iss.field}): {iss.message}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {previewData && (
                <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] bg-white">
                  <table className="min-w-full divide-y divide-[#E2E8F0] text-xs">
                    <thead className="bg-[#F8FAFC]">
                      <tr>
                        {previewData.headers.map((h, i) => (
                          <th key={i} className="px-3 py-2 text-left font-semibold text-[#0F172A]">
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

          {syncHistory.length > 0 && (
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2">
              <div className="text-xs font-semibold text-[#0F172A]">Google Sheets Synchronisation History</div>
              <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] bg-white">
                <table className="min-w-full divide-y divide-[#E2E8F0] text-xs">
                  <thead className="bg-[#F8FAFC]">
                    <tr>
                      <th className="px-2.5 py-2 text-left font-semibold text-[#0F172A]">Spreadsheet / Worksheet</th>
                      <th className="px-2.5 py-2 text-left font-semibold text-[#0F172A]">Last Import</th>
                      <th className="px-2.5 py-2 text-left font-semibold text-[#0F172A]">Status</th>
                      <th className="px-2.5 py-2 text-left font-semibold text-[#0F172A]">Processed / Imported / Skipped / Failed</th>
                      <th className="px-2.5 py-2 text-left font-semibold text-[#0F172A]">Error</th>
                      <th className="px-2.5 py-2 text-left font-semibold text-[#0F172A]">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {syncHistory.map((job) => (
                      <tr key={job.id}>
                        <td className="px-2.5 py-1.5 text-[#0F172A]">
                          <div className="font-medium">{job.spreadsheetName}</div>
                          <div className="text-[11px] text-[#64748B]">{job.sheetTitle} ({job.range})</div>
                        </td>
                        <td className="px-2.5 py-1.5 text-[#64748B]">
                          {new Date(job.completedAt || job.startedAt).toLocaleString()}
                        </td>
                        <td className="px-2.5 py-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              job.status === 'SUCCESS'
                                ? 'bg-emerald-50 text-[#10B981]'
                                : job.status === 'PARTIAL'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-rose-50 text-[#DC2626]'
                            }`}
                          >
                            {job.status}
                          </span>
                        </td>
                        <td className="px-2.5 py-1.5 text-[#0F172A]">
                          {job.recordsProcessed} / {job.recordsImported} / {job.recordsSkipped} / {job.recordsFailed}
                        </td>
                        <td className="px-2.5 py-1.5 text-[#DC2626] max-w-[180px] truncate">
                          {job.errorMessage || '—'}
                        </td>
                        <td className="px-2.5 py-1.5">
                          {job.canRetry ? (
                            <button
                              type="button"
                              disabled={retryingJobId === job.id}
                              onClick={() => handleRetrySyncJob(job.id)}
                              className="font-semibold text-[#2563EB] hover:underline disabled:opacity-50"
                            >
                              {retryingJobId === job.id ? 'Retrying...' : 'Retry'}
                            </button>
                          ) : (
                            <span className="text-[#64748B]">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {isZohoConnected && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Link2 className="h-5 w-5 text-[#2563EB]" />
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Zoho CRM Explorer (Read-Only)</h2>
                <p className="text-xs text-[#64748B]">
                  Discover modules &amp; fields, preview standardized CRM records, and confirm read-only import.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={discoverZohoCrmModules}
              disabled={loadingZoho}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loadingZoho ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Discover Modules
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={zohoModule}
              onChange={(e) => {
                setZohoModule(e.target.value);
                setZohoFields([]);
                setZohoRecords([]);
              }}
              className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
            >
              {(zohoModules.length > 0
                ? zohoModules
                : [
                    { apiName: 'Deals', pluralLabel: 'Deals' },
                    { apiName: 'Leads', pluralLabel: 'Leads' },
                    { apiName: 'Contacts', pluralLabel: 'Contacts' },
                    { apiName: 'Accounts', pluralLabel: 'Accounts' },
                    { apiName: 'Tasks', pluralLabel: 'Tasks / Activities' },
                  ]
              ).map((m) => (
                <option key={m.apiName} value={m.apiName}>
                  {m.pluralLabel} ({m.apiName})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={discoverZohoCrmFields}
              disabled={loadingZoho}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-100 disabled:opacity-50"
            >
              Inspect Fields
            </button>
            <button
              type="button"
              onClick={() => loadZohoCrmRecords(1)}
              disabled={loadingZoho}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-100 disabled:opacity-50"
            >
              <Table2 className="h-3.5 w-3.5" /> Preview Records
            </button>
            <button
              type="button"
              onClick={handleZohoImport}
              disabled={importingZoho}
              className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {importingZoho ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              Confirm Read-Only Import
            </button>
          </div>

          {zohoFields.length > 0 && (
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
              <div className="mb-2 text-xs font-semibold text-[#0F172A]">
                Discovered Fields for {zohoModule} ({zohoFields.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {zohoFields.slice(0, 24).map((f) => (
                  <span
                    key={f.apiName}
                    className="rounded border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] text-[#64748B]"
                  >
                    <strong className="text-[#0F172A]">{f.apiName}</strong> ({f.dataType})
                  </span>
                ))}
              </div>
            </div>
          )}

          {zohoRecords.length > 0 && (
            <div className="space-y-2">
              <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] bg-white">
                <table className="min-w-full divide-y divide-[#E2E8F0] text-xs">
                  <thead className="bg-[#F8FAFC]">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Record ID</th>
                      <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Stage</th>
                      <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Deal Value</th>
                      <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Currency</th>
                      <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Status</th>
                      <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Lead Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {zohoRecords.map((r) => (
                      <tr key={r.provider_record_id}>
                        <td className="px-3 py-1.5 font-mono text-[#0F172A]">{r.provider_record_id}</td>
                        <td className="px-3 py-1.5 text-[#64748B]">{r.opportunity_stage ?? '—'}</td>
                        <td className="px-3 py-1.5 text-[#0F172A]">
                          {r.deal_value !== null ? r.deal_value.toLocaleString() : '—'}
                        </td>
                        <td className="px-3 py-1.5 text-[#64748B]">{r.currency ?? '—'}</td>
                        <td className="px-3 py-1.5 text-[#64748B]">{r.closed_status ?? '—'}</td>
                        <td className="px-3 py-1.5 text-[#64748B]">{r.lead_source ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Page {zohoPage}</span>
                <div className="flex gap-2">
                  {zohoPage > 1 && (
                    <button
                      type="button"
                      onClick={() => loadZohoCrmRecords(zohoPage - 1)}
                      className="font-semibold text-[#2563EB] hover:underline"
                    >
                      ← Previous
                    </button>
                  )}
                  {zohoMoreRecords && (
                    <button
                      type="button"
                      onClick={() => loadZohoCrmRecords(zohoPage + 1)}
                      className="font-semibold text-[#2563EB] hover:underline"
                    >
                      Next Page →
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {syncHistory.length > 0 && (
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2">
              <div className="text-xs font-semibold text-[#0F172A]">Google Sheets Synchronisation History</div>
              <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] bg-white">
                <table className="min-w-full divide-y divide-[#E2E8F0] text-xs">
                  <thead className="bg-[#F8FAFC]">
                    <tr>
                      <th className="px-2.5 py-2 text-left font-semibold text-[#0F172A]">Spreadsheet / Worksheet</th>
                      <th className="px-2.5 py-2 text-left font-semibold text-[#0F172A]">Last Import</th>
                      <th className="px-2.5 py-2 text-left font-semibold text-[#0F172A]">Status</th>
                      <th className="px-2.5 py-2 text-left font-semibold text-[#0F172A]">Processed / Imported / Skipped / Failed</th>
                      <th className="px-2.5 py-2 text-left font-semibold text-[#0F172A]">Error</th>
                      <th className="px-2.5 py-2 text-left font-semibold text-[#0F172A]">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {syncHistory.map((job) => (
                      <tr key={job.id}>
                        <td className="px-2.5 py-1.5 text-[#0F172A]">
                          <div className="font-medium">{job.spreadsheetName}</div>
                          <div className="text-[11px] text-[#64748B]">{job.sheetTitle} ({job.range})</div>
                        </td>
                        <td className="px-2.5 py-1.5 text-[#64748B]">
                          {new Date(job.completedAt || job.startedAt).toLocaleString()}
                        </td>
                        <td className="px-2.5 py-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              job.status === 'SUCCESS'
                                ? 'bg-emerald-50 text-[#10B981]'
                                : job.status === 'PARTIAL'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-rose-50 text-[#DC2626]'
                            }`}
                          >
                            {job.status}
                          </span>
                        </td>
                        <td className="px-2.5 py-1.5 text-[#0F172A]">
                          {job.recordsProcessed} / {job.recordsImported} / {job.recordsSkipped} / {job.recordsFailed}
                        </td>
                        <td className="px-2.5 py-1.5 text-[#DC2626] max-w-[180px] truncate">
                          {job.errorMessage || '—'}
                        </td>
                        <td className="px-2.5 py-1.5">
                          {job.canRetry ? (
                            <button
                              type="button"
                              disabled={retryingJobId === job.id}
                              onClick={() => handleRetrySyncJob(job.id)}
                              className="font-semibold text-[#2563EB] hover:underline disabled:opacity-50"
                            >
                              {retryingJobId === job.id ? 'Retrying...' : 'Retry'}
                            </button>
                          ) : (
                            <span className="text-[#64748B]">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

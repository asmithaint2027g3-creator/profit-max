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

const INTEGRATION_SUBMENUS = [
  { id: 'integrations/crm', key: 'crm', label: '1. CRM — Sales data' },
  { id: 'integrations/marketing', key: 'marketing', label: '2. Marketing — Traffic data' },
  { id: 'integrations/ads-social', key: 'ads-social', label: '3. Ads & Social — Campaign data' },
  { id: 'integrations/google-sheets', key: 'google-sheets', label: '4. Business Data Sources — Google Sheets' },
  { id: 'integrations/sync-quality', key: 'sync-quality', label: '5. Sync & Data Quality' },
] as const;

const PLANNED_MARKETING_CONNECTORS = [
  {
    key: 'matomo',
    name: 'Matomo Analytics',
    status: 'AWAITING OAUTH / API IMPLEMENTATION',
    description: 'Privacy-first web analytics, organic/referral acquisition, and goal tracking.',
    modules: ['Visitors', 'Acquisition Channels', 'Goals', 'Campaigns'],
  },
];

const PLANNED_ADS_CONNECTORS = [
  {
    key: 'google_ads',
    name: 'Google Ads',
    status: 'AWAITING OAUTH / API IMPLEMENTATION',
    description: 'Search, Display, and Performance Max ad spend, impressions, clicks, CPC, and conversions.',
    modules: ['Campaigns', 'Ad Groups', 'Keywords', 'Spend & ROAS'],
  },
  {
    key: 'linkedin_ads',
    name: 'LinkedIn Ads',
    status: 'AWAITING OAUTH / API IMPLEMENTATION',
    description: 'B2B sponsored content, account-based targeting, lead gen forms, and pipeline influence.',
    modules: ['Campaign Groups', 'Lead Gen Forms', 'Account Engagement'],
  },
  {
    key: 'tiktok_ads',
    name: 'TikTok Ads',
    status: 'AWAITING OAUTH / API IMPLEMENTATION',
    description: 'Short-form paid social impressions, clicks, video engagement, and conversion cost.',
    modules: ['Campaigns', 'Ad Spend', 'Conversions'],
  },
];

function normalizeIntegrationSection(raw?: string): 'all' | 'crm' | 'marketing' | 'ads-social' | 'google-sheets' | 'sync-quality' {
  if (!raw) return 'all';
  const cleaned = raw.replace(/^integrations\/?/, '');
  if (cleaned === 'crm' || cleaned === 'marketing' || cleaned === 'ads-social' || cleaned === 'google-sheets' || cleaned === 'sync-quality') {
    return cleaned;
  }
  return 'all';
}

export function IntegrationsView({
  integrations,
  onUpdated,
  activeSection,
  onNavigate,
  isDemoMode,
  demoSyncHistory,
}: {
  integrations: any[];
  onUpdated?: () => Promise<void> | void;
  activeSection?: string;
  onNavigate?: (tab: string) => void;
  isDemoMode?: boolean;
  demoSyncHistory?: any[];
}) {
  const section = normalizeIntegrationSection(activeSection);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyProvider, setBusyProvider] = useState<string | null>(null);
  const [hubspotSyncing, setHubspotSyncing] = useState(false);
  const [hubspotSummaryOverride, setHubspotSummaryOverride] = useState<any | null>(null);
  const [ga4Properties, setGa4Properties] = useState<Array<{ accountId: string; accountName: string; propertyId: string; displayName: string }>>([]);
  const [ga4LoadingProps, setGa4LoadingProps] = useState(false);
  const [ga4SelectedPropId, setGa4SelectedPropId] = useState('');
  const [ga4Syncing, setGa4Syncing] = useState(false);
  const [ga4SyncOverride, setGa4SyncOverride] = useState<any | null>(null);
  const [metaAdAccounts, setMetaAdAccounts] = useState<any[]>([]);
  const [metaAdsLoadingAccounts, setMetaAdsLoadingAccounts] = useState(false);
  const [metaAdsSyncing, setMetaAdsSyncing] = useState(false);
  const [metaAdsSyncOverride, setMetaAdsSyncOverride] = useState<any | null>(null);

  async function handleLoadMetaAdAccounts() {
    setError(null);
    setMetaAdsLoadingAccounts(true);
    try {
      const res = await customerFetch('/api/customer?route=meta-ads-accounts');
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to discover Meta Ad Accounts.');
        return;
      }
      setMetaAdAccounts(Array.isArray(json.accounts) ? json.accounts : []);
    } catch (e: any) {
      setError(e?.message || 'Unable to load Meta Ad Accounts.');
    } finally {
      setMetaAdsLoadingAccounts(false);
    }
  }

  async function handleSelectMetaAdAccount(acc: any) {
    setError(null);
    setNotice(null);
    try {
      const res = await customerFetch('/api/customer?route=meta-ads-select-account', {
        method: 'POST',
        body: JSON.stringify({
          adAccountId: acc.id,
          adAccountName: acc.name,
          currency: acc.currency,
          timezoneName: acc.timezoneName,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to select Meta Ad Account.');
        return;
      }
      setNotice(`Selected Meta Ad Account: ${acc.name} (${acc.id}).`);
      if (onUpdated) await onUpdated();
    } catch (e: any) {
      setError(e?.message || 'Failed to select Meta Ad Account.');
    }
  }

  async function handleMetaAdsSync(datePreset = 'last_30d') {
    setError(null);
    setNotice(null);
    setMetaAdsSyncing(true);
    try {
      const res = await customerFetch('/api/customer?route=meta-ads-sync', {
        method: 'POST',
        body: JSON.stringify({ datePreset }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setError(json.error || 'Meta Ads sync failed.');
        return;
      }
      setMetaAdsSyncOverride(json.summary || null);
      setNotice(`Meta Ads synced (${json.summary?.recordsRetrieved || 0} campaign-day records).`);
      if (onUpdated) await onUpdated();
    } catch (e: any) {
      setError(e?.message || 'Meta Ads sync failed.');
    } finally {
      setMetaAdsSyncing(false);
    }
  }
  const [clarityProjectId, setClarityProjectId] = useState('');
  const [clarityApiToken, setClarityApiToken] = useState('');
  const [clarityDays, setClarityDays] = useState<1 | 2 | 3>(3);
  const [clarityBusy, setClarityBusy] = useState(false);
  const [claritySyncOverride, setClaritySyncOverride] = useState<any | null>(null);
  const [clarityJobs, setClarityJobs] = useState<any[]>([]);
  const [clarityHistoryOpen, setClarityHistoryOpen] = useState(false);

  async function loadClarityHistory() {
    try {
      const res = await customerFetch('/api/customer?route=clarity-sync-history');
      if (res.ok) {
        const json = await res.json();
        setClarityJobs(Array.isArray(json.jobs) ? json.jobs : []);
      }
    } catch {
      // Non-blocking
    }
  }

  async function handleClarityConnect(e: React.FormEvent) {
    e.preventDefault();
    if (!clarityProjectId.trim() || !clarityApiToken.trim()) {
      setError('Enter both your Microsoft Clarity Project ID and Data Export API token.');
      return;
    }
    setError(null);
    setNotice(null);
    setClarityBusy(true);
    try {
      const res = await customerFetch('/api/customer?route=clarity-connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: clarityProjectId.trim(),
          apiToken: clarityApiToken.trim(),
          numOfDays: clarityDays,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to connect Microsoft Clarity.');
        return;
      }
      setClarityApiToken('');
      if (json.syncSummary) setClaritySyncOverride(json.syncSummary);
      setNotice(
        `Connected Microsoft Clarity (${json.projectId}) and synced ${json.syncSummary?.recordsRetrieved ?? 0} behavioral records.`
      );
      await loadClarityHistory();
      await onUpdated?.();
    } catch {
      setError('Network error while connecting Microsoft Clarity.');
    } finally {
      setClarityBusy(false);
    }
  }

  async function handleClaritySync() {
    setError(null);
    setNotice(null);
    setClarityBusy(true);
    try {
      const res = await customerFetch('/api/customer?route=clarity-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ numOfDays: clarityDays }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setError(json.error || 'Microsoft Clarity sync failed.');
        if (json.summary) setClaritySyncOverride(json.summary);
        return;
      }
      setClaritySyncOverride(json.summary);
      setNotice(`Microsoft Clarity ${clarityDays}d sync finished (${json.summary?.recordsRetrieved ?? 0} records).`);
      await loadClarityHistory();
      await onUpdated?.();
    } catch {
      setError('Network error while synchronizing Microsoft Clarity.');
    } finally {
      setClarityBusy(false);
    }
  }

  async function loadGa4Properties() {
    setError(null);
    setGa4LoadingProps(true);
    try {
      const res = await customerFetch('/api/customer?route=ga4-properties');
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || 'Unable to load Google Analytics properties.');
        return;
      }
      const list = Array.isArray(json.properties) ? json.properties : [];
      setGa4Properties(list);
      if (list.length > 0 && !ga4SelectedPropId) {
        setGa4SelectedPropId(list[0].propertyId);
      }
      if (list.length === 0) {
        setNotice('No Google Analytics 4 properties found on the authorized Google account.');
      }
    } catch {
      setError('Network error while loading GA4 properties.');
    } finally {
      setGa4LoadingProps(false);
    }
  }

  async function handleSelectGa4Property() {
    if (!ga4SelectedPropId) return;
    setError(null);
    setNotice(null);
    setGa4Syncing(true);
    try {
      const res = await customerFetch('/api/customer?route=ga4-select-property', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ propertyId: ga4SelectedPropId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to verify and connect GA4 property.');
        return;
      }
      if (json.syncSummary) setGa4SyncOverride(json.syncSummary);
      setNotice(`Connected GA4 property ${json.propertyName} (${json.propertyId}) and synced ${json.syncSummary?.recordsRetrieved ?? 0} records.`);
      await onUpdated?.();
    } catch {
      setError('Network error while connecting GA4 property.');
    } finally {
      setGa4Syncing(false);
    }
  }

  async function handleGa4Sync(mode: 'INCREMENTAL' | 'INITIAL') {
    setError(null);
    setNotice(null);
    setGa4Syncing(true);
    try {
      const res = await customerFetch('/api/customer?route=ga4-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setError(json.error || 'GA4 synchronization failed.');
        if (json.summary) setGa4SyncOverride(json.summary);
        return;
      }
      setGa4SyncOverride(json.summary);
      setNotice(`GA4 ${mode.toLowerCase()} sync finished (${json.summary?.recordsRetrieved ?? 0} records).`);
      await onUpdated?.();
    } catch {
      setError('Network error while synchronizing GA4.');
    } finally {
      setGa4Syncing(false);
    }
  }

  async function handleHubSpotSync(mode: 'INCREMENTAL' | 'INITIAL') {
    setError(null);
    setNotice(null);
    setHubspotSyncing(true);
    try {
      const res = await customerFetch('/api/customer?route=hubspot-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setError(json.error || 'HubSpot synchronization failed.');
        if (json.summary) setHubspotSummaryOverride(json.summary);
        return;
      }
      setHubspotSummaryOverride(json.summary);
      setNotice(`HubSpot ${mode.toLowerCase()} sync finished (${json.summary?.status || 'SUCCESS'}).`);
      await onUpdated?.();
    } catch {
      setError('Network error while synchronizing HubSpot CRM.');
    } finally {
      setHubspotSyncing(false);
    }
  }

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

  const crmIntegrations = integrations.filter(
    (p) =>
      p.key !== 'google_sheets' &&
      p.key !== 'google_analytics_4' &&
      p.key !== 'microsoft_clarity' &&
      p.key !== 'meta_ads'
  );
  const visibleIntegrations =
    section === 'crm'
      ? crmIntegrations
      : section === 'marketing'
        ? integrations.filter((p) => p.key === 'google_analytics_4' || p.key === 'microsoft_clarity' || p.key === 'meta_ads')
        : section === 'ads-social'
          ? integrations.filter((p) => p.key === 'meta_ads')
          : section === 'google-sheets'
            ? integrations.filter((p) => p.key === 'google_sheets')
            : section === 'all'
              ? integrations
              : [];

  return (
    <div className="space-y-6">
      <div className="pm-card">
        <div className="pm-hero-banner rounded-b-none px-6 py-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-block rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-[#A5B4FC]">
                ProfitMachines Connectivity Hub
              </span>
              <h1 className="mt-1 text-xl font-bold text-white">Integration Centre</h1>
              <p className="mt-1 text-xs text-slate-200/90">
                Connect authorized business systems via provider-specific OAuth 2.0 or Automatic Google Sheets Intelligence.
                Tokens remain encrypted server-side and tenant-isolated. Statuses reflect real server-verified credentials.
              </p>
            </div>
            {section !== 'all' && onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('integrations')}
                className="rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
              >
                View All Connectors
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 bg-white px-5 py-3.5">
          {INTEGRATION_SUBMENUS.map((sub) => {
            const isActive = section === sub.key;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => onNavigate?.(sub.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'border-[#4F46E5] bg-[#4F46E5] text-white shadow-sm'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#4F46E5] hover:bg-[#EEF2FF]'
                }`}
              >
                {sub.label}
              </button>
            );
          })}
        </div>
      </div>

      {isDemoMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <div>
            <span className="font-bold">DEMO DATA SOURCE ACTIVE</span> — Real OAuth statuses below remain unchanged.
            Dashboards are currently reading synthetic Vihana demo datasets without modifying live connectors.
          </div>
          <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900">
            DEMO DATA — ILLUSTRATIVE ONLY
          </span>
        </div>
      )}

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

      {(section === 'all' || section === 'google-sheets') && (
        <GoogleSheetsMultiWorkspace
          googleProvider={googleProv}
          onConnect={(action) => handleConnect('google_sheets', action)}
          onDisconnectAccount={() => handleDisconnect('google_sheets')}
          onUpdated={onUpdated}
        />
      )}

      {visibleIntegrations.length > 0 && (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {visibleIntegrations.map((prov) => {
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
                {prov.key === 'google_analytics_4' && !isConnected && (
                  <div className="mt-2 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-[11px] text-[#475569]">
                    <strong>Requested Read-Only Permission:</strong>{' '}
                    <code>https://www.googleapis.com/auth/analytics.readonly</code> (no edit or admin access).
                  </div>
                )}
                {prov.key === 'google_analytics_4' && isConnected && (
                  <div className="mt-3 space-y-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[11px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-[#0F172A]">
                          {prov.ga4State?.selectedPropertyName
                            ? `Property: ${prov.ga4State.selectedPropertyName} (${prov.ga4State.selectedPropertyId})`
                            : 'Select a GA4 Property to analyze'}
                        </div>
                        {prov.ga4State?.timeZone && (
                          <div className="text-[10.5px] text-[#64748B]">
                            Timezone: {prov.ga4State.timeZone} · Currency: {prov.ga4State.currencyCode || 'USD'}
                          </div>
                        )}
                        {Array.isArray(prov.ga4State?.webStreams) && prov.ga4State.webStreams.length > 0 && (
                          <div className="text-[10.5px] text-[#64748B]">
                            Stream: {prov.ga4State.webStreams[0].displayName} ({prov.ga4State.webStreams[0].measurementId || '—'})
                            {prov.ga4State.webStreams[0].defaultUri ? ` · ${prov.ga4State.webStreams[0].defaultUri}` : ''}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={ga4LoadingProps}
                        onClick={loadGa4Properties}
                        className="rounded border border-[#E2E8F0] bg-white px-2.5 py-1 font-semibold text-[#0F172A] hover:bg-slate-100 disabled:opacity-50"
                      >
                        {ga4LoadingProps
                          ? 'Loading...'
                          : prov.ga4State?.selectedPropertyId
                            ? 'Change Property'
                            : 'Load Properties'}
                      </button>
                    </div>

                    {ga4Properties.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={ga4SelectedPropId}
                          onChange={(e) => setGa4SelectedPropId(e.target.value)}
                          aria-label="Select GA4 property"
                          className="flex-1 rounded border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] text-[#0F172A]"
                        >
                          {ga4Properties.map((p) => (
                            <option key={p.propertyId} value={p.propertyId}>
                              {p.accountName} — {p.displayName} ({p.propertyId})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={ga4Syncing || !ga4SelectedPropId}
                          onClick={handleSelectGa4Property}
                          className="rounded bg-[#4F46E5] px-3 py-1 font-semibold text-white hover:bg-[#4338CA] disabled:opacity-50"
                        >
                          {ga4Syncing ? 'Verifying...' : 'Verify & Sync Property'}
                        </button>
                      </div>
                    )}

                    {prov.ga4State?.selectedPropertyId && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2">
                        <div className="text-[10.5px] text-[#64748B]">
                          Records synced: <strong className="text-[#0F172A]">{prov.importedRecordCount ?? 0}</strong>
                          {(ga4SyncOverride || prov.ga4State?.syncSummary)?.dateRangeStart && (
                            <span>
                              {' '}
                              · Window: {(ga4SyncOverride || prov.ga4State?.syncSummary).dateRangeStart} →{' '}
                              {(ga4SyncOverride || prov.ga4State?.syncSummary).dateRangeEnd}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={ga4Syncing}
                            onClick={() => handleGa4Sync('INCREMENTAL')}
                            className="inline-flex items-center gap-1 rounded bg-[#4F46E5] px-2.5 py-1 font-semibold text-white hover:bg-[#4338CA] disabled:opacity-50"
                          >
                            <RefreshCw className={`h-3 w-3 ${ga4Syncing ? 'animate-spin' : ''}`} />
                            {ga4Syncing ? 'Syncing...' : 'Sync Now'}
                          </button>
                          <button
                            type="button"
                            disabled={ga4Syncing}
                            onClick={() => handleGa4Sync('INITIAL')}
                            className="rounded border border-[#E2E8F0] bg-white px-2 py-1 font-semibold text-[#0F172A] hover:bg-slate-100 disabled:opacity-50"
                          >
                            Full 90d Resync
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                {prov.key === 'meta_ads' && isConnected && (
                  <div className="mt-3 space-y-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F172A]">
                        Ad Account: {prov.metaAdsState?.selectedAdAccountName || prov.metaAdsState?.selectedAdAccountId || 'Not selected'}
                      </span>
                      <button
                        type="button"
                        disabled={metaAdsLoadingAccounts}
                        onClick={handleLoadMetaAdAccounts}
                        className="rounded border border-[#E2E8F0] bg-white px-2 py-0.5 font-semibold text-[#4F46E5] hover:bg-slate-50"
                      >
                        {metaAdsLoadingAccounts ? 'Loading...' : 'Discover Ad Accounts'}
                      </button>
                    </div>
                    {metaAdAccounts.length > 0 && (
                      <div className="space-y-1">
                        {metaAdAccounts.map((acc: any) => (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() => handleSelectMetaAdAccount(acc)}
                            className="flex w-full items-center justify-between rounded border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-left hover:border-[#4F46E5]"
                          >
                            <span className="font-medium text-[#0F172A]">{acc.name}</span>
                            <span className="text-[10px] text-[#64748B]">
                              {acc.id} · {acc.currency || '—'} · {acc.timezoneName || '—'}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    {prov.metaAdsState?.selectedAdAccountId && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="text-[10px] text-[#64748B]">
                          Currency: <strong>{prov.metaAdsState?.currency || '—'}</strong> · Timezone:{' '}
                          <strong>{prov.metaAdsState?.timezoneName || '—'}</strong>
                          {(metaAdsSyncOverride || prov.metaAdsState?.syncSummary) && (
                            <span>
                              {' '}· Last Sync:{' '}
                              <strong>
                                {(metaAdsSyncOverride || prov.metaAdsState?.syncSummary).recordsRetrieved} rows
                              </strong>
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={metaAdsSyncing}
                          onClick={() => handleMetaAdsSync('last_30d')}
                          className="inline-flex items-center gap-1 rounded bg-[#4F46E5] px-2.5 py-1 font-semibold text-white hover:bg-[#4338CA] disabled:opacity-50"
                        >
                          <RefreshCw className={`h-3 w-3 ${metaAdsSyncing ? 'animate-spin' : ''}`} />
                          {metaAdsSyncing ? 'Syncing...' : 'Sync Meta Ads'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
                {prov.key === 'microsoft_clarity' && !isConnected && (
                  <form onSubmit={handleClarityConnect} className="mt-3 space-y-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[11px]">
                    <div className="font-semibold text-[#0F172A]">Connect Clarity Data Export API (Read-Only)</div>
                    <p className="text-[#64748B]">
                      Generate a Data Export token in Clarity (Settings → Data Export). Tokens are encrypted at rest and never exposed to the browser.
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={clarityProjectId}
                        onChange={(e) => setClarityProjectId(e.target.value)}
                        placeholder="Clarity Project ID (e.g. abc123xyz)"
                        className="rounded border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[11px] text-[#0F172A]"
                      />
                      <input
                        type="password"
                        value={clarityApiToken}
                        onChange={(e) => setClarityApiToken(e.target.value)}
                        placeholder="Data Export Bearer Token"
                        autoComplete="off"
                        className="rounded border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[11px] text-[#0F172A]"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-1.5 text-[#475569]">
                        <span>Window:</span>
                        <select
                          value={clarityDays}
                          onChange={(e) => setClarityDays(Number(e.target.value) as 1 | 2 | 3)}
                          className="rounded border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] text-[#0F172A]"
                        >
                          <option value={1}>Last 24h (1 day)</option>
                          <option value={2}>Last 48h (2 days)</option>
                          <option value={3}>Last 72h (3 days)</option>
                        </select>
                      </label>
                      <button
                        type="submit"
                        disabled={clarityBusy}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                      >
                        {clarityBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Link2 className="h-3.5 w-3.5" />}
                        {clarityBusy ? 'Verifying & Syncing...' : 'Verify & Connect Clarity'}
                      </button>
                    </div>
                  </form>
                )}
                {prov.key === 'microsoft_clarity' && isConnected && (
                  <div className="mt-3 space-y-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[11px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-[#0F172A]">
                          Project ID: {prov.clarityState?.projectId || 'Configured'}
                        </div>
                        <div className="text-[10.5px] text-[#64748B]">
                          Records synced: <strong className="text-[#0F172A]">{prov.importedRecordCount ?? 0}</strong> ·
                          API Quota Today:{' '}
                          <strong className="text-[#0F172A]">
                            {(claritySyncOverride || prov.clarityState)?.apiRequestsUsedToday ?? 0} /{' '}
                            {prov.clarityState?.dailyRequestLimit ?? 10}
                          </strong>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <select
                          value={clarityDays}
                          onChange={(e) => setClarityDays(Number(e.target.value) as 1 | 2 | 3)}
                          aria-label="Clarity sync period"
                          className="rounded border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] text-[#0F172A]"
                        >
                          <option value={1}>24h (1d)</option>
                          <option value={2}>48h (2d)</option>
                          <option value={3}>72h (3d)</option>
                        </select>
                        <button
                          type="button"
                          disabled={clarityBusy}
                          onClick={handleClaritySync}
                          className="inline-flex items-center gap-1 rounded bg-[#2563EB] px-2.5 py-1 font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                        >
                          <RefreshCw className={`h-3 w-3 ${clarityBusy ? 'animate-spin' : ''}`} />
                          {clarityBusy ? 'Syncing...' : 'Sync Now'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = !clarityHistoryOpen;
                            setClarityHistoryOpen(next);
                            if (next) void loadClarityHistory();
                          }}
                          className="rounded border border-[#E2E8F0] bg-white px-2 py-1 font-semibold text-[#0F172A] hover:bg-slate-100"
                        >
                          {clarityHistoryOpen ? 'Hide History' : 'Sync History'}
                        </button>
                      </div>
                    </div>
                    {clarityHistoryOpen && (
                      <div className="overflow-x-auto rounded border border-[#E2E8F0] bg-white">
                        {clarityJobs.length === 0 ? (
                          <div className="p-2.5 text-[10.5px] text-[#64748B]">No Clarity sync jobs recorded yet.</div>
                        ) : (
                          <table className="min-w-full divide-y divide-[#E2E8F0] text-[10.5px]">
                            <thead className="bg-[#F8FAFC]">
                              <tr>
                                <th className="px-2 py-1 text-left font-semibold text-[#0F172A]">Status</th>
                                <th className="px-2 py-1 text-right font-semibold text-[#0F172A]">Records</th>
                                <th className="px-2 py-1 text-left font-semibold text-[#0F172A]">Started</th>
                                <th className="px-2 py-1 text-left font-semibold text-[#0F172A]">Note</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2F6]">
                              {clarityJobs.map((j, idx) => (
                                <tr key={j.id || idx}>
                                  <td className="px-2 py-1 font-semibold text-[#0F172A]">{j.status}</td>
                                  <td className="px-2 py-1 text-right">{j.recordsImported}</td>
                                  <td className="px-2 py-1 text-[#64748B]">{j.startedAt ? new Date(j.startedAt).toLocaleString() : '—'}</td>
                                  <td className="px-2 py-1 text-[#64748B]">{j.errorMessage || '—'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    )}
                  </div>
                )}
                {prov.key === 'hubspot' && !isConnected && (
                  <div className="mt-2 rounded bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-2 text-[11px] text-[#475569]">
                    <strong>Requested Read-Only Permissions:</strong> Contacts, Companies, Deals, Owners, and CRM Schemas
                    (no write permissions requested).
                  </div>
                )}
                {prov.key === 'hubspot' && isConnected && (
                  <div className="mt-3 space-y-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[11px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F172A]">
                        Portal: {prov.accountReference || 'HubSpot CRM'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={hubspotSyncing}
                          onClick={() => handleHubSpotSync('INCREMENTAL')}
                          className="inline-flex items-center gap-1 rounded bg-[#4F46E5] px-2.5 py-1 font-semibold text-white hover:bg-[#4338CA] disabled:opacity-50"
                        >
                          <RefreshCw className={`h-3 w-3 ${hubspotSyncing ? 'animate-spin' : ''}`} />
                          {hubspotSyncing ? 'Syncing...' : 'Sync Now'}
                        </button>
                        <button
                          type="button"
                          disabled={hubspotSyncing}
                          onClick={() => handleHubSpotSync('INITIAL')}
                          className="rounded border border-[#E2E8F0] bg-white px-2 py-1 font-semibold text-[#0F172A] hover:bg-slate-100 disabled:opacity-50"
                        >
                          Full Resync
                        </button>
                      </div>
                    </div>
                    {(() => {
                      const hsSum = hubspotSummaryOverride || prov.hubspotSyncSummary;
                      if (!hsSum?.objects) return null;
                      const rows = Object.values(hsSum.objects) as any[];
                      return (
                        <div className="space-y-1.5">
                          <div className="overflow-x-auto rounded border border-[#E2E8F0] bg-white">
                            <table className="min-w-full divide-y divide-[#E2E8F0] text-[10.5px]">
                              <thead className="bg-[#F8FAFC]">
                                <tr>
                                  <th className="px-2 py-1 text-left font-semibold text-[#0F172A]">Object</th>
                                  <th className="px-2 py-1 text-right font-semibold text-[#0F172A]">Discovered</th>
                                  <th className="px-2 py-1 text-right font-semibold text-[#0F172A]">Imported</th>
                                  <th className="px-2 py-1 text-right font-semibold text-[#0F172A]">Updated</th>
                                  <th className="px-2 py-1 text-right font-semibold text-[#0F172A]">Skipped</th>
                                  <th className="px-2 py-1 text-right font-semibold text-[#0F172A]">Failed</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#EEF2F6]">
                                {rows.map((r) => (
                                  <tr key={r.objectType}>
                                    <td className="px-2 py-1 font-medium capitalize text-[#0F172A]">{r.objectType}</td>
                                    <td className="px-2 py-1 text-right">{r.discovered}</td>
                                    <td className="px-2 py-1 text-right text-[#10B981]">{r.imported}</td>
                                    <td className="px-2 py-1 text-right text-[#4F46E5]">{r.updated}</td>
                                    <td className="px-2 py-1 text-right text-[#64748B]">{r.skipped}</td>
                                    <td className="px-2 py-1 text-right text-[#DC2626]">{r.failed}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          {Array.isArray(hsSum.warnings) && hsSum.warnings.length > 0 && (
                            <div className="rounded bg-amber-50 px-2 py-1 text-[10.5px] text-amber-800">
                              Sync warnings: {hsSum.warnings.join(' · ')}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}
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
                      {prov.key !== 'microsoft_clarity' && (
                        <button
                          type="button"
                          disabled={isConnecting}
                          onClick={() => handleConnect(prov.key, 'reconnect')}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-50"
                        >
                          <RefreshCw className="h-3.5 w-3.5" /> Reconnect
                        </button>
                      )}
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
                  {!isConnected && prov.key !== 'microsoft_clarity' && (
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
      )}

      {(section === 'all' || section === 'marketing') && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Marketing — Traffic Data Connectors</h2>
              <p className="text-xs text-[#64748B]">
                Direct OAuth/API connectors are awaiting implementation. Website traffic, source attribution, and landing page
                metrics can be synced automatically today via Google Sheets.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {PLANNED_MARKETING_CONNECTORS.map((item) => (
              <div key={item.key} className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#0F172A]">{item.name}</h3>
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                      {item.status}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#64748B]">{item.description}</p>
                  <div className="mt-3 text-xs text-[#0F172A]">
                    <strong>Target Modules:</strong> {item.modules.join(', ')}
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs">
                  <span className="text-[#64748B]">Not yet connected</span>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('integrations/google-sheets')}
                      className="font-semibold text-[#2563EB] hover:underline"
                    >
                      Use Google Sheets →
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {(section === 'all' || section === 'ads-social') && (
        <div className="space-y-3">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">Ads &amp; Social — Campaign Data Connectors</h2>
            <p className="text-xs text-[#64748B]">
              Direct ad-platform OAuth/API integrations are awaiting implementation. Campaign spend, CTR, CPC, ROAS, and
              conversions can be synced automatically today via Google Sheets.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {PLANNED_ADS_CONNECTORS.map((item) => (
              <div key={item.key} className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#0F172A]">{item.name}</h3>
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                      {item.status}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#64748B]">{item.description}</p>
                  <div className="mt-3 text-xs text-[#0F172A]">
                    <strong>Target Modules:</strong> {item.modules.join(', ')}
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs">
                  <span className="text-[#64748B]">Not yet connected</span>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('integrations/google-sheets')}
                      className="font-semibold text-[#2563EB] hover:underline"
                    >
                      Use Google Sheets →
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'sync-quality' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Sync &amp; Data Quality Monitor</h2>
              <p className="text-xs text-[#64748B]">
                Live server-verified status for every configured connector and recent Google Sheets synchronisation jobs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                void onUpdated?.();
                void loadSyncHistory();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh Status
            </button>
          </div>
          <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="min-w-full divide-y divide-[#E2E8F0] text-xs">
              <thead className="bg-[#F8FAFC]">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Connector</th>
                  <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Status</th>
                  <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Credentials</th>
                  <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Last Sync</th>
                  <th className="px-3 py-2 text-left font-semibold text-[#0F172A]">Last Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] bg-white">
                {integrations.map((prov) => (
                  <tr key={prov.key}>
                    <td className="px-3 py-2 font-medium text-[#0F172A]">{prov.name}</td>
                    <td className="px-3 py-2 font-semibold text-[#0F172A]">{prov.connectionStatus || 'DISCONNECTED'}</td>
                    <td className="px-3 py-2 text-[#64748B]">
                      {prov.credentialsConfigured ? 'Configured' : 'Awaiting Credentials'}
                    </td>
                    <td className="px-3 py-2 text-[#64748B]">
                      {prov.lastSuccessfulSyncAt ? new Date(prov.lastSuccessfulSyncAt).toLocaleString() : 'Never'}
                    </td>
                    <td className="px-3 py-2 text-[#DC2626]">{prov.lastError || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {syncHistory.length === 0 && (
            <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
              No Google Sheets synchronisation jobs recorded yet. Connect Google Sheets to view per-tab sync diagnostics here.
            </div>
          )}

          {isDemoMode && Array.isArray(demoSyncHistory) && demoSyncHistory.length > 0 && (
            <div className="mt-4 space-y-2 rounded-lg border border-amber-200 bg-amber-50/40 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wide text-amber-900">
                  Demo Sync History (DEMO DATA — ILLUSTRATIVE ONLY)
                </h3>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                  Simulated Local Dataset
                </span>
              </div>
              <div className="overflow-x-auto rounded-lg border border-amber-200 bg-white">
                <table className="min-w-full divide-y divide-amber-100 text-xs">
                  <thead className="bg-amber-50">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold text-amber-950">Demo Source</th>
                      <th className="px-3 py-2 text-left font-semibold text-amber-950">Modules</th>
                      <th className="px-3 py-2 text-left font-semibold text-amber-950">Status</th>
                      <th className="px-3 py-2 text-right font-semibold text-amber-950">Records</th>
                      <th className="px-3 py-2 text-left font-semibold text-amber-950">Generated At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-100 bg-white">
                    {demoSyncHistory.map((item) => (
                      <tr key={item.id}>
                        <td className="px-3 py-2 font-medium text-[#0F172A]">{item.source}</td>
                        <td className="px-3 py-2 text-[#475569]">{item.module}</td>
                        <td className="px-3 py-2 font-semibold text-amber-700">{item.status}</td>
                        <td className="px-3 py-2 text-right font-mono text-[#0F172A]">
                          {Number(item.recordsImported || 0).toLocaleString()}
                        </td>
                        <td className="px-3 py-2 text-[#64748B]">
                          {item.syncedAt ? new Date(item.syncedAt).toLocaleString() : '—'}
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

      {(section === 'all' || section === 'google-sheets') && isGoogleConnected && (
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

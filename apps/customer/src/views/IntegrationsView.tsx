import React, { useState } from 'react';
import { AlertCircle, Link2 } from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';

export function IntegrationsView({ integrations }: { integrations: any[] }) {
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleConnect(providerKey: string) {
    setError(null);
    setNotice(null);
    try {
      const res = await customerFetch('/api/customer?route=integrations', {
        method: 'POST',
        body: JSON.stringify({ action: 'connect', providerKey }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(
          `${json.error} Missing server environment variables: ${(json.missingEnvVars || []).join(', ')}`
        );
      } else if (json.authorizeUrl) {
        window.location.href = json.authorizeUrl;
      }
    } catch (e: any) {
      setError(e?.message || 'Integration request failed.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <h1 className="text-xl font-semibold text-[#0F172A]">Integrations</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Connect authorized business systems via provider-specific OAuth 2.0. Connections remain server-side,
          encrypted, and tenant-isolated. Statuses reflect real server credential and validation state.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-[#059669]">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {integrations.map((prov) => (
          <div key={prov.key} className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[#0F172A]">{prov.name}</h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    prov.connectionStatus === 'CONNECTED'
                      ? 'bg-emerald-50 text-[#059669]'
                      : 'bg-slate-100 text-[#64748B]'
                  }`}
                >
                  {prov.connectionStatus}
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
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs text-[#64748B]">
              <span>Last Sync: {prov.lastSuccessfulSyncAt || 'Never synced'}</span>
              <button
                onClick={() => handleConnect(prov.key)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 font-semibold text-white hover:bg-blue-700"
              >
                <Link2 className="h-3.5 w-3.5" /> Connect
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

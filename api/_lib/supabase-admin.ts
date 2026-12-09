export interface SupabaseQueryResult<T = any> {
  ok: boolean;
  configured: boolean;
  status: number;
  data?: T;
  count?: number | null;
  error?: string;
}

export function getSupabaseAdminConfig(): { url: string; serviceKey: string } | null {
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseAdminConfig() !== null;
}

function buildHeaders(serviceKey: string, extra: Record<string, string> = {}): Record<string, string> {
  return {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

export async function sbSelect<T = any[]>(
  table: string,
  query = '',
  options: { countExact?: boolean } = {}
): Promise<SupabaseQueryResult<T>> {
  const cfg = getSupabaseAdminConfig();
  if (!cfg) {
    return { ok: false, configured: false, status: 503, error: 'Data source not connected.' };
  }

  const headers = buildHeaders(
    cfg.serviceKey,
    options.countExact ? { Prefer: 'count=exact' } : {}
  );

  const url = `${cfg.url}/rest/v1/${table}${query ? (query.startsWith('?') ? query : `?${query}`) : ''}`;
  try {
    const res = await fetch(url, { method: 'GET', headers });
    const contentRange = res.headers.get('content-range');
    let count: number | null = null;
    if (contentRange && contentRange.includes('/')) {
      const total = parseInt(contentRange.split('/')[1], 10);
      if (!isNaN(total)) count = total;
    }

    const text = await res.text();
    const parsed = text ? JSON.parse(text) : null;

    if (!res.ok) {
      return {
        ok: false,
        configured: true,
        status: res.status,
        error: parsed?.message || parsed?.error || `Supabase HTTP ${res.status}`,
      };
    }

    return { ok: true, configured: true, status: res.status, data: parsed as T, count };
  } catch (err: any) {
    return {
      ok: false,
      configured: true,
      status: 500,
      error: err.message || 'Supabase request failed',
    };
  }
}

export async function sbInsert<T = any>(
  table: string,
  payload: Record<string, any> | Record<string, any>[]
): Promise<SupabaseQueryResult<T>> {
  const cfg = getSupabaseAdminConfig();
  if (!cfg) {
    return { ok: false, configured: false, status: 503, error: 'Data source not connected.' };
  }

  try {
    const res = await fetch(`${cfg.url}/rest/v1/${table}`, {
      method: 'POST',
      headers: buildHeaders(cfg.serviceKey, { Prefer: 'return=representation' }),
      body: JSON.stringify(payload),
    });
    const text = await res.text();
    const parsed = text ? JSON.parse(text) : null;
    if (!res.ok) {
      return {
        ok: false,
        configured: true,
        status: res.status,
        error: parsed?.message || parsed?.error || `Supabase HTTP ${res.status}`,
      };
    }
    return { ok: true, configured: true, status: res.status, data: parsed as T };
  } catch (err: any) {
    return { ok: false, configured: true, status: 500, error: err.message || 'Insert failed' };
  }
}

export async function sbUpdate<T = any>(
  table: string,
  filterQuery: string,
  patch: Record<string, any>
): Promise<SupabaseQueryResult<T>> {
  const cfg = getSupabaseAdminConfig();
  if (!cfg) {
    return { ok: false, configured: false, status: 503, error: 'Data source not connected.' };
  }

  try {
    const q = filterQuery.startsWith('?') ? filterQuery : `?${filterQuery}`;
    const res = await fetch(`${cfg.url}/rest/v1/${table}${q}`, {
      method: 'PATCH',
      headers: buildHeaders(cfg.serviceKey, { Prefer: 'return=representation' }),
      body: JSON.stringify(patch),
    });
    const text = await res.text();
    const parsed = text ? JSON.parse(text) : null;
    if (!res.ok) {
      return {
        ok: false,
        configured: true,
        status: res.status,
        error: parsed?.message || parsed?.error || `Supabase HTTP ${res.status}`,
      };
    }
    return { ok: true, configured: true, status: res.status, data: parsed as T };
  } catch (err: any) {
    return { ok: false, configured: true, status: 500, error: err.message || 'Update failed' };
  }
}

export async function sbUpsert<T = any>(
  table: string,
  payload: Record<string, any> | Record<string, any>[],
  onConflict: string
): Promise<SupabaseQueryResult<T>> {
  const cfg = getSupabaseAdminConfig();
  if (!cfg) {
    return { ok: false, configured: false, status: 503, error: 'Data source not connected.' };
  }

  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`,
      {
        method: 'POST',
        headers: buildHeaders(cfg.serviceKey, {
          Prefer: 'resolution=merge-duplicates,return=representation',
        }),
        body: JSON.stringify(payload),
      }
    );
    const text = await res.text();
    const parsed = text ? JSON.parse(text) : null;
    if (!res.ok) {
      return {
        ok: false,
        configured: true,
        status: res.status,
        error: parsed?.message || parsed?.error || `Supabase HTTP ${res.status}`,
      };
    }
    return { ok: true, configured: true, status: res.status, data: parsed as T };
  } catch (err: any) {
    return { ok: false, configured: true, status: 500, error: err.message || 'Upsert failed' };
  }
}

export async function writeAdminAuditLog(params: {
  eventName: string;
  actorUserId: string;
  targetType?: string;
  targetId?: string;
  result: 'SUCCESS' | 'FAILURE';
  metadata?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}): Promise<void> {
  if (!isSupabaseConfigured()) return;

  // Never log secrets, passwords, or tokens
  const safeMeta = { ...(params.metadata || {}) };
  delete safeMeta.password;
  delete safeMeta.password_hash;
  delete safeMeta.token;
  delete safeMeta.secret;

  await sbInsert('audit_logs', {
    event_name: params.eventName,
    event_category: 'ADMIN_RBAC',
    ip_address: params.ipAddress && params.ipAddress !== 'unknown' ? params.ipAddress : null,
    user_agent: params.userAgent || null,
    metadata: {
      actor_user_id: params.actorUserId,
      target_type: params.targetType || null,
      target_id: params.targetId || null,
      result: params.result,
      ...safeMeta,
    },
  }).catch(() => {});
}

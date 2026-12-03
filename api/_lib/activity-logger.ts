import crypto from 'node:crypto';
import { isSupabaseConfigured, sbInsert, sbSelect, sbUpdate } from './supabase-admin.js';
import { getRedisClient } from './redis.js';

export type LogTabName =
  | 'User_Registrations'
  | 'User_Activity_Logs'
  | 'User_Login_Logs'
  | 'Admin_Activity_Logs'
  | 'Admin_Login_Logs'
  | 'Role_Permission_Logs'
  | 'Security_Logs'
  | 'Application_Logs'
  | 'Integration_Logs'
  | 'System_Error_Logs';

export type ActorType = 'USER' | 'ADMIN' | 'SYSTEM';
export type LogOutcome = 'SUCCESS' | 'FAILURE' | 'DENIED' | 'ERROR';

export interface CentralizedActivityEvent {
  eventId?: string;
  tabName: LogTabName;
  eventType: string;
  actorId: string;
  actorType: ActorType;
  targetEntity?: string;
  targetRecordId?: string;
  applicationId?: string;
  timestamp?: string;
  outcome: LogOutcome;
  metadata?: Record<string, unknown>;
  correlationId?: string;
  row: Array<string | number | boolean | null | undefined>;
}

const SENSITIVE_KEY_PATTERN =
  /password|pass|hash|salt|secret|token|jwt|cookie|authorization|service_role|servicekey|redis_url|pin|otp|verificationcode|private_key/i;

const REDIS_RETRY_QUEUE_KEY = 'pm:sheets:retry_queue';
const MAX_RETRY_ATTEMPTS = 5;

export function generateEventId(prefix = 'EVT'): string {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
}

export function generateCorrelationId(): string {
  return `cor_${crypto.randomBytes(8).toString('hex')}`;
}

export function sanitizeLogValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[TRUNCATED]';
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') {
    return value.length > 500 ? `${value.slice(0, 500)}...` : value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitizeLogValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = sanitizeLogValue(v, depth + 1);
      }
    }
    return out;
  }
  return String(value);
}

export function sanitizeLogRow(row: Array<string | number | boolean | null | undefined>): string[] {
  return row.map((cell) => {
    if (cell === null || cell === undefined) return '';
    const str = String(cell);
    return str.length > 500 ? `${str.slice(0, 500)}...` : str;
  });
}

async function sendToGoogleAppsScript(payload: {
  eventId: string;
  tabName: LogTabName;
  row: string[];
}): Promise<{ ok: boolean; duplicate?: boolean; error?: string }> {
  const scriptUrl = (process.env.GOOGLE_SCRIPT_URL || '').trim();
  if (!scriptUrl) {
    return { ok: false, error: 'GOOGLE_SCRIPT_URL is not configured' };
  }

  try {
    const res = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'log_event',
        eventId: payload.eventId,
        tabName: payload.tabName,
        row: payload.row,
      }),
    });
    const text = await res.text();
    let parsed: any = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      return { ok: false, error: `Non-JSON Apps Script response: ${text.slice(0, 120)}` };
    }
    if (!res.ok || !parsed || parsed.status === 'error') {
      return { ok: false, error: parsed?.message || `HTTP ${res.status}` };
    }
    return { ok: true, duplicate: Boolean(parsed.duplicate) };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network failure calling Apps Script' };
  }
}

async function enqueueFailedSheetsDelivery(
  eventId: string,
  tabName: LogTabName,
  row: string[],
  correlationId: string,
  errorMessage: string
): Promise<void> {
  if (isSupabaseConfigured()) {
    await sbInsert('sheets_delivery_queue', {
      event_id: eventId,
      tab_name: tabName,
      payload: { eventId, tabName, row },
      status: 'pending',
      attempts: 1,
      last_error: errorMessage.slice(0, 400),
      correlation_id: correlationId,
      next_retry_at: new Date(Date.now() + 30_000).toISOString(),
    }).catch(() => {});
  }

  if (process.env.REDIS_URL) {
    try {
      const client = await getRedisClient();
      await client.lPush(
        REDIS_RETRY_QUEUE_KEY,
        JSON.stringify({ eventId, tabName, row, correlationId, attempts: 1 })
      );
      await client.lTrim(REDIS_RETRY_QUEUE_KEY, 0, 499);
    } catch {
      // Best-effort secondary queue
    }
  }
}

/**
 * Centralized backend activity logger:
 * 1. Sanitizes metadata and row fields (never logs secrets/passwords/tokens)
 * 2. Persists immutable audit record in Supabase audit_logs
 * 3. Delivers structured row to Google Sheets logbook tab, enqueueing retries on failure
 */
export async function recordActivityEvent(event: CentralizedActivityEvent): Promise<{
  eventId: string;
  correlationId: string;
  sheetsDelivered: boolean;
}> {
  const eventId = event.eventId || generateEventId();
  const correlationId = event.correlationId || generateCorrelationId();
  const timestamp = event.timestamp || new Date().toISOString();
  const sanitizedMeta = (sanitizeLogValue(event.metadata || {}) as Record<string, unknown>) || {};
  const sanitizedRow = sanitizeLogRow(event.row);

  if (isSupabaseConfigured()) {
    await sbInsert('audit_logs', {
      event_name: event.eventType,
      event_category: event.tabName.toLowerCase(),
      metadata: {
        eventId,
        actorId: event.actorId,
        actorType: event.actorType,
        targetEntity: event.targetEntity || null,
        targetRecordId: event.targetRecordId || null,
        applicationId: event.applicationId || null,
        outcome: event.outcome,
        correlationId,
        timestamp,
        ...sanitizedMeta,
      },
    }).catch(() => {});
  }

  const delivery = await sendToGoogleAppsScript({
    eventId,
    tabName: event.tabName,
    row: sanitizedRow,
  });

  if (!delivery.ok) {
    await enqueueFailedSheetsDelivery(
      eventId,
      event.tabName,
      sanitizedRow,
      correlationId,
      delivery.error || 'Unknown Sheets delivery error'
    );
  }

  return {
    eventId,
    correlationId,
    sheetsDelivered: delivery.ok,
  };
}

/**
 * Retries pending Google Sheets log events stored in Supabase sheets_delivery_queue.
 */
export async function flushPendingSheetsEvents(limit = 10): Promise<{
  processed: number;
  delivered: number;
  failed: number;
}> {
  if (!isSupabaseConfigured()) {
    return { processed: 0, delivered: 0, failed: 0 };
  }

  const nowIso = new Date().toISOString();
  const pendingRes = await sbSelect<any[]>(
    'sheets_delivery_queue',
    `?status=eq.pending&next_retry_at=lte.${encodeURIComponent(nowIso)}&order=created_at.asc&limit=${limit}`
  );

  if (!pendingRes.ok || !Array.isArray(pendingRes.data)) {
    return { processed: 0, delivered: 0, failed: 0 };
  }

  let delivered = 0;
  let failed = 0;

  for (const item of pendingRes.data) {
    const payload = item.payload || {};
    const res = await sendToGoogleAppsScript({
      eventId: item.event_id,
      tabName: item.tab_name,
      row: Array.isArray(payload.row) ? payload.row : [],
    });

    const nextAttempts = Number(item.attempts || 0) + 1;
    if (res.ok) {
      delivered++;
      await sbUpdate('sheets_delivery_queue', `?id=eq.${encodeURIComponent(item.id)}`, {
        status: 'delivered',
        attempts: nextAttempts,
        delivered_at: new Date().toISOString(),
        last_error: null,
      });
    } else {
      failed++;
      const exhausted = nextAttempts >= MAX_RETRY_ATTEMPTS;
      const backoffMs = Math.min(300_000, 30_000 * Math.pow(2, nextAttempts));
      await sbUpdate('sheets_delivery_queue', `?id=eq.${encodeURIComponent(item.id)}`, {
        status: exhausted ? 'failed' : 'pending',
        attempts: nextAttempts,
        last_error: (res.error || 'Retry failed').slice(0, 400),
        next_retry_at: new Date(Date.now() + backoffMs).toISOString(),
      });
    }
  }

  return {
    processed: pendingRes.data.length,
    delivered,
    failed,
  };
}

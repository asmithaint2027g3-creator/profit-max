// ProfitMachines Edge Functions - Safe Audit Logging & Sanitization
// Workspace: D:\profit-vector--main\supabase\functions\_shared\audit.ts

import { SupabaseClient } from '@supabase/supabase-js';

const SENSITIVE_KEY_PATTERNS = [
  /pass(word)?/i,
  /secret/i,
  /token/i,
  /auth/i,
  /bearer/i,
  /key$/i,
  /otp/i,
  /pin/i,
  /cvv/i,
  /session_?token/i,
  /jwt/i,
  /cookie/i,
];

export function sanitizeMetadata(val: unknown, depth = 0): unknown {
  if (depth > 6) return '[TRUNCATED_DEPTH]';
  if (val === null || val === undefined) return val;

  if (typeof val === 'string') {
    // Redact if looks like a JWT or long bearer string
    if (/^[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}$/.test(val)) {
      return '[REDACTED_JWT]';
    }
    return val.slice(0, 2000);
  }

  if (typeof val === 'number' || typeof val === 'boolean') {
    return val;
  }

  if (Array.isArray(val)) {
    return val.map((item) => sanitizeMetadata(item, depth + 1));
  }

  if (typeof val === 'object') {
    const cleanObj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      const isSensitive = SENSITIVE_KEY_PATTERNS.some((pat) => pat.test(k));
      if (isSensitive) {
        cleanObj[k] = '[REDACTED]';
      } else {
        cleanObj[k] = sanitizeMetadata(v, depth + 1);
      }
    }
    return cleanObj;
  }

  return String(val);
}

export function extractClientIp(req: Request): string | null {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0].trim();
    if (first) return first;
  }
  const cfIp = req.headers.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim();

  const realIp = req.headers.get('x-real-ip');
  if (realIp) return realIp.trim();

  return null;
}

export function extractUserAgent(req: Request): string | null {
  return req.headers.get('user-agent')?.slice(0, 500) || null;
}

export interface AuditLogEntry {
  lead_id?: string | null;
  event_name: string;
  event_category: string;
  ip_address?: string | null;
  geo_country?: string | null;
  geo_city?: string | null;
  user_agent?: string | null;
  metadata?: Record<string, unknown>;
}

export async function writeAuditLog(
  client: SupabaseClient,
  entry: AuditLogEntry
): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    const cleanMeta = sanitizeMetadata(entry.metadata || {});

    const { data, error } = await client
      .from('audit_logs')
      .insert({
        lead_id: entry.lead_id || null,
        event_name: entry.event_name.slice(0, 100),
        event_category: entry.event_category.slice(0, 50),
        ip_address: entry.ip_address || null,
        geo_country: entry.geo_country ? entry.geo_country.slice(0, 100) : null,
        geo_city: entry.geo_city ? entry.geo_city.slice(0, 100) : null,
        user_agent: entry.user_agent ? entry.user_agent.slice(0, 1000) : null,
        metadata: cleanMeta,
      })
      .select('id')
      .single();

    if (error) {
      console.error('Audit log write error:', error.message);
      return { success: false, error: error.message };
    }

    return { success: true, id: data?.id };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Audit log exception:', message);
    return { success: false, error: message };
  }
}

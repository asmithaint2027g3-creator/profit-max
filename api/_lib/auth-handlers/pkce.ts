import crypto from 'node:crypto';
import { getRedisClient } from '../redis.js';
import { isSupabaseConfigured, sbInsert, sbSelect, sbUpdate } from '../supabase-admin.js';
import type { AppClientId } from '../app-urls.js';

export const AUTH_CODE_TTL_SECONDS = 60;

export interface AuthCodeRecord {
  code: string;
  userId: string;
  email: string;
  fullName: string;
  role: string;
  sessionId: string;
  clientId: AppClientId;
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: 'S256';
  expiresAt: string;
}

export function isValidCodeVerifier(verifier: string): boolean {
  return typeof verifier === 'string' && /^[A-Za-z0-9\-._~]{43,128}$/.test(verifier);
}

export function isValidCodeChallenge(challenge: string): boolean {
  return typeof challenge === 'string' && /^[A-Za-z0-9\-_]{43,128}$/.test(challenge);
}

export function computeS256Challenge(codeVerifier: string): string {
  return crypto.createHash('sha256').update(codeVerifier, 'ascii').digest('base64url');
}

export function verifyPkceChallenge(codeVerifier: string, codeChallenge: string): boolean {
  if (!isValidCodeVerifier(codeVerifier) || !isValidCodeChallenge(codeChallenge)) {
    return false;
  }
  const computed = computeS256Challenge(codeVerifier);
  const a = Buffer.from(computed, 'utf8');
  const b = Buffer.from(codeChallenge, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function generateAuthorizationCode(): string {
  return `pm_ac_${crypto.randomBytes(24).toString('base64url')}`;
}

export async function storeAuthCode(record: AuthCodeRecord): Promise<void> {
  const key = `auth_code:${record.code}`;
  try {
    const client = await getRedisClient();
    await client.setEx(key, AUTH_CODE_TTL_SECONDS, JSON.stringify(record));
    return;
  } catch {
    // Fall back to Supabase oauth_auth_codes if Redis is temporarily unavailable
  }

  if (isSupabaseConfigured()) {
    await sbInsert('oauth_auth_codes', {
      code: record.code,
      user_id: record.userId,
      session_id: record.sessionId,
      client_id: record.clientId,
      redirect_uri: record.redirectUri,
      code_challenge: record.codeChallenge,
      code_challenge_method: 'S256',
      used: false,
      expires_at: record.expiresAt,
    });
  }
}

export async function consumeAuthCode(code: string): Promise<AuthCodeRecord | null> {
  if (!code || !code.startsWith('pm_ac_')) return null;
  const key = `auth_code:${code}`;

  try {
    const client = await getRedisClient();
    const raw = await client.get(key);
    if (raw) {
      await client.del(key);
      const parsed = JSON.parse(raw) as AuthCodeRecord;
      if (new Date(parsed.expiresAt).getTime() <= Date.now()) return null;
      return parsed;
    }
  } catch {
    // Fall back to Supabase
  }

  if (isSupabaseConfigured()) {
    const res = await sbSelect<any[]>(
      'oauth_auth_codes',
      `?code=eq.${encodeURIComponent(code)}&used=eq.false&limit=1`
    );
    const row = Array.isArray(res.data) && res.data[0] ? res.data[0] : null;
    if (!row) return null;
    await sbUpdate('oauth_auth_codes', `?code=eq.${encodeURIComponent(code)}`, { used: true });
    if (new Date(row.expires_at).getTime() <= Date.now()) return null;

    const userRes = await sbSelect<any[]>(
      'platform_users',
      `?user_id=eq.${encodeURIComponent(row.user_id)}&limit=1`
    );
    const userRow = Array.isArray(userRes.data) && userRes.data[0] ? userRes.data[0] : null;

    return {
      code: row.code,
      userId: row.user_id,
      email: userRow?.email || '',
      fullName: userRow?.full_name || row.user_id,
      role: userRow?.role || 'USER',
      sessionId: row.session_id,
      clientId: row.client_id,
      redirectUri: row.redirect_uri,
      codeChallenge: row.code_challenge,
      codeChallengeMethod: 'S256',
      expiresAt: row.expires_at,
    };
  }

  return null;
}

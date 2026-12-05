import type { VercelRequest, VercelResponse } from '@vercel/node';
import { v4 as uuidv4 } from 'uuid';
import { generateSessionId } from '../session-id.js';
import { createRedisSession } from '../redis.js';
import { logSessionToGoogleSheets } from '../google-sheets-sessions.js';
import { signAccessToken } from '../jwt.js';
import { setAuthCookies } from '../cookies.js';
import { checkRateLimit } from '../rate-limiter.js';
import { verifyPasswordSecure } from '../password.js';
import {
  isSupabaseConfigured,
  sbSelect,
  sbUpdate,
  writeAdminAuditLog,
} from '../supabase-admin.js';
import { isAdminSheetsConfigured, verifyAdminFromSheets } from '../google-sheets-admin.js';
import { getRedirectPathForRole, normalizeRole, PlatformRole } from '../rbac.js';
import { getUserEntitlements, resolvePostLoginDestination } from '../app-entitlements.js';
import { DEFAULT_APP_URLS } from '../app-urls.js';
import { recordActivityEvent } from '../activity-logger.js';

const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days session lifetime in Redis

async function verifyCredentialsWithSupabase(identifier: string, password: string): Promise<{
  found: boolean;
  valid: boolean;
  inactive?: boolean;
  user?: any;
}> {
  if (!isSupabaseConfigured()) return { found: false, valid: false };

  const clean = identifier.trim();
  const isEmail = clean.includes('@');
  const filter = isEmail
    ? `?email=ilike.${encodeURIComponent(clean)}&limit=1`
    : `?user_id=ilike.${encodeURIComponent(clean)}&limit=1`;

  const res = await sbSelect<any[]>('platform_users', filter);
  if (!res.ok || !res.data || res.data.length === 0) {
    return { found: false, valid: false };
  }

  const row = res.data[0];
  if (row.account_status !== 'Active') {
    return { found: true, valid: false, inactive: true };
  }

  const passwordMatches = await verifyPasswordSecure(password, row.password_hash);
  if (!passwordMatches) {
    return { found: true, valid: false };
  }

  sbUpdate('platform_users', `?id=eq.${encodeURIComponent(row.id)}`, {
    last_login_at: new Date().toISOString(),
  }).catch(() => {});

  return {
    found: true,
    valid: true,
    user: {
      userId: row.user_id,
      email: row.email,
      fullName: row.full_name,
      company: row.company || '',
      country: row.country || '',
      industry: row.industry || '',
      role: normalizeRole(row.role),
      accountStatus: row.account_status || 'Active',
    },
  };
}

async function verifyCredentialsWithLegacyVault(identifier: string, password: string): Promise<any> {
  const scriptUrl =
    process.env.GOOGLE_SCRIPT_URL ||
    'https://script.google.com/macros/s/AKfycbz46112XdbuaowQcouaSzy83NtRtbZPbuULU2mlGM1De7tupz3ESzVxqTYU7WVXIU8P/exec';

  const response = await fetch(scriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'verify_login',
      identifier: identifier.trim(),
      password,
    }),
  });

  return response.json();
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-Token');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { identifier, password } = req.body || {};

  if (!identifier || typeof identifier !== 'string' || !password || typeof password !== 'string') {
    return res.status(400).json({
      error: 'Username or Business Email and Password are required.',
      code: 'INVALID_PAYLOAD',
    });
  }

  const cleanIdentifier = identifier.trim();
  const clientIp =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    req.socket.remoteAddress ||
    'unknown';
  const userAgent = req.headers['user-agent'];

  const rateCheck = await checkRateLimit(`login:${clientIp}:${cleanIdentifier}`, 5, 60);
  if (!rateCheck.allowed) {
    return res.status(429).json({
      error: `Too many login attempts. Please wait ${rateCheck.resetSeconds} seconds before trying again.`,
      code: 'RATE_LIMIT_EXCEEDED',
    });
  }

  let authenticatedUser: any = null;
  let authProvider: 'sheets_admin' | 'supabase' | 'legacy_sheets' = 'legacy_sheets';

  // 1. Temporary Google Sheets Admin_Users verification (when configured)
  if (isAdminSheetsConfigured()) {
    try {
      const sheetAdminCheck = await verifyAdminFromSheets(cleanIdentifier, password);
      if (sheetAdminCheck.found) {
        if (sheetAdminCheck.inactive) {
          return res.status(403).json({
            error: 'Administrator account is disabled or inactive.',
            code: 'ACCOUNT_INACTIVE',
          });
        }
        if (!sheetAdminCheck.valid || !sheetAdminCheck.admin) {
          return res.status(401).json({
            error: 'Invalid administrator credentials.',
            code: 'INVALID_CREDENTIALS',
          });
        }
        authenticatedUser = {
          userId: sheetAdminCheck.admin.username,
          email: sheetAdminCheck.admin.username,
          fullName: sheetAdminCheck.admin.username,
          company: 'ProfitMachines Administration',
          role: sheetAdminCheck.admin.role,
          accountStatus: 'Active',
        };
        authProvider = 'sheets_admin';
      }
    } catch (sheetErr: any) {
      console.warn(
        '[Login] Admin_Users Sheets lookup unavailable:',
        sheetErr?.message || 'Google Sheets unavailable'
      );
    }
  }

  // 2. Supabase platform_users verification (if configured)
  if (!authenticatedUser) {
    const sbCheck = await verifyCredentialsWithSupabase(cleanIdentifier, password);
    if (sbCheck.found) {
      if (sbCheck.inactive) {
        await writeAdminAuditLog({
          eventName: 'LOGIN_REJECTED_INACTIVE',
          actorUserId: cleanIdentifier,
          result: 'FAILURE',
          ipAddress: clientIp,
          userAgent,
        });
        return res.status(403).json({
          error: 'Account is suspended or pending activation.',
          code: 'ACCOUNT_INACTIVE',
        });
      }
      if (!sbCheck.valid || !sbCheck.user) {
        await writeAdminAuditLog({
          eventName: 'LOGIN_FAILED_BAD_PASSWORD',
          actorUserId: cleanIdentifier,
          result: 'FAILURE',
          ipAddress: clientIp,
          userAgent,
        });
        return res.status(401).json({
          error: 'Invalid credentials. Please verify your User ID/Email and Password.',
          code: 'INVALID_CREDENTIALS',
        });
      }
      authenticatedUser = sbCheck.user;
      authProvider = 'supabase';
    }
  }

  // 3. Legacy Google Sheets User_Credentials fallback for existing customer accounts
  if (!authenticatedUser) {
    try {
      const legacyRes = await verifyCredentialsWithLegacyVault(cleanIdentifier, password);
      if (legacyRes && legacyRes.status === 'success' && legacyRes.user) {
        authenticatedUser = {
          ...legacyRes.user,
          role: 'USER' as PlatformRole,
        };
        authProvider = 'legacy_sheets';
      }
    } catch (vaultErr: any) {
      console.error('[Login] Legacy vault verification failure:', vaultErr.message || vaultErr);
    }
  }

  if (!authenticatedUser) {
    await writeAdminAuditLog({
      eventName: 'LOGIN_FAILED_UNKNOWN_OR_INVALID',
      actorUserId: cleanIdentifier,
      result: 'FAILURE',
      ipAddress: clientIp,
      userAgent,
    });
    return res.status(401).json({
      error: 'Invalid credentials. Please verify your Username/Email and Password.',
      code: 'INVALID_CREDENTIALS',
    });
  }

  if (!process.env.REDIS_URL) {
    return res.status(503).json({
      error: 'Redis session configuration missing (REDIS_URL). Cannot create secure session.',
      code: 'REDIS_CONFIG_MISSING',
    });
  }

  const role: PlatformRole = normalizeRole(authenticatedUser.role);
  const redirectTo = getRedirectPathForRole(role);
  const now = new Date();
  const loginTime = now.toISOString();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000).toISOString();

  const sessionId = generateSessionId();
  const jwtId = uuidv4();

  try {
    await createRedisSession(
      {
        session_id: sessionId,
        user_id: authenticatedUser.userId,
        jwt_jti: jwtId,
        status: 'ACTIVE',
        created_at: loginTime,
        expires_at: expiresAt,
        last_active: loginTime,
        user_email: authenticatedUser.email,
        role,
        ip_address: clientIp,
        user_agent: userAgent,
      },
      SESSION_TTL_SECONDS
    );
  } catch (redisErr: any) {
    console.error('[Login] Redis session creation failed:', redisErr.message || redisErr);
    return res.status(503).json({
      error: 'Session storage service temporarily unavailable. Please try again.',
      code: 'REDIS_SESSION_FAILURE',
    });
  }

  // Non-blocking Google Sheets session telemetry (never aborts valid Admin/Supabase login)
  try {
    await logSessionToGoogleSheets({
      sessionId,
      userId: authenticatedUser.userId,
      jwtId,
      loginTime,
      expiresAt,
      lastActive: loginTime,
      status: 'ACTIVE',
    });
  } catch (sheetsErr: any) {
    console.warn(
      '[Login] Non-blocking Google Sheets session telemetry failed:',
      sheetsErr?.message || 'Sheets telemetry unavailable'
    );
    await writeAdminAuditLog({
      eventName: 'SHEETS_SESSION_TELEMETRY_FAILED',
      actorUserId: authenticatedUser.userId,
      targetType: 'session',
      targetId: sessionId,
      result: 'FAILURE',
      metadata: { authProvider },
      ipAddress: clientIp,
      userAgent,
    });
  }

  let accessToken: string;
  try {
    accessToken = await signAccessToken({
      userId: authenticatedUser.userId,
      sessionId,
      jti: jwtId,
      email: authenticatedUser.email,
      role,
    });
  } catch (jwtErr: any) {
    console.error('[Login] JWT signing failed:', jwtErr.message || jwtErr);
    return res.status(500).json({
      error: 'Token issuance failed.',
      code: 'JWT_SIGN_FAILURE',
    });
  }

  setAuthCookies(res, accessToken, SESSION_TTL_SECONDS);

  await writeAdminAuditLog({
    eventName: role === 'USER' ? 'USER_LOGIN_SUCCESS' : 'ADMIN_LOGIN_SUCCESS',
    actorUserId: authenticatedUser.userId,
    targetType: 'session',
    targetId: sessionId,
    result: 'SUCCESS',
    metadata: { role, authProvider },
    ipAddress: clientIp,
    userAgent,
  });

  await recordActivityEvent({
    tabName: role === 'USER' ? 'User_Login_Logs' : 'Admin_Login_Logs',
    eventType: role === 'USER' ? 'user_login_success' : 'admin_login_success',
    actorId: authenticatedUser.userId,
    actorType: role === 'USER' ? 'USER' : 'ADMIN',
    targetEntity: 'session',
    targetRecordId: sessionId,
    outcome: 'SUCCESS',
    metadata: { role, authProvider },
    row: role === 'USER'
      ? [
          `LGN-${Date.now()}`,
          authenticatedUser.userId,
          loginTime,
          '',
          'SUCCESS',
          sessionId,
          (userAgent || '').slice(0, 120),
          jwtId,
        ]
      : [
          `ADM-LGN-${Date.now()}`,
          authenticatedUser.userId,
          loginTime,
          '',
          'SUCCESS',
          sessionId,
          jwtId,
        ],
  }).catch(() => {});

  const entitlements = await getUserEntitlements(authenticatedUser.userId, role);
  const postLoginDestination = resolvePostLoginDestination(role, entitlements, DEFAULT_APP_URLS);

  return res.status(200).json({
    success: true,
    redirectTo: postLoginDestination.url,
    postLoginDestination,
    entitlements,
    appUrls: DEFAULT_APP_URLS,
    user: {
      userId: authenticatedUser.userId,
      email: authenticatedUser.email,
      fullName: authenticatedUser.fullName,
      company: authenticatedUser.company,
      country: authenticatedUser.country,
      industry: authenticatedUser.industry,
      role,
      accountStatus: authenticatedUser.accountStatus || 'Active',
    },
  });
}

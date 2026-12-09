import type { VercelRequest, VercelResponse } from '@vercel/node';
import { v4 as uuidv4 } from 'uuid';
import { applyCorsHeaders, AppClientId, isAllowedRedirectUri } from '../app-urls.js';
import { getUserEntitlements, hasEntitlement } from '../app-entitlements.js';
import { signAccessToken } from '../jwt.js';
import { setAuthCookies } from '../cookies.js';
import { normalizeRole } from '../rbac.js';
import { getRedisSession } from '../redis.js';
import { consumeAuthCode, verifyPkceChallenge } from './pkce.js';
import { recordActivityEvent } from '../activity-logger.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCorsHeaders(req, res, 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { code, codeVerifier, redirectUri, clientId } = req.body || {};

  if (!code || !codeVerifier || !redirectUri || !clientId) {
    return res.status(400).json({
      error: 'code, codeVerifier, redirectUri, and clientId are required.',
      code: 'INVALID_TOKEN_REQUEST',
    });
  }

  const record = await consumeAuthCode(String(code));
  if (!record) {
    return res.status(400).json({
      error: 'Authorization code is invalid, expired, or already used.',
      code: 'INVALID_AUTH_CODE',
    });
  }

  if (
    record.clientId !== String(clientId) ||
    record.redirectUri !== String(redirectUri) ||
    !isAllowedRedirectUri(String(redirectUri), record.clientId as AppClientId)
  ) {
    return res.status(400).json({
      error: 'Authorization code binding mismatch.',
      code: 'AUTH_CODE_MISMATCH',
    });
  }

  if (!verifyPkceChallenge(String(codeVerifier), record.codeChallenge)) {
    return res.status(400).json({
      error: 'PKCE code_verifier verification failed.',
      code: 'INVALID_PKCE_VERIFIER',
    });
  }

  // Ensure the underlying central Redis session is still active and reuse its authoritative jwt_jti
  let authoritativeJti = uuidv4();
  try {
    const redisSession = await getRedisSession(record.sessionId);
    if (!redisSession || redisSession.status !== 'ACTIVE') {
      return res.status(401).json({
        error: 'Central session has expired or been revoked.',
        code: 'SESSION_REVOKED',
      });
    }
    if (redisSession.jwt_jti) {
      authoritativeJti = redisSession.jwt_jti;
    }
  } catch {
    // Allow fallback if Redis is unavailable during test/degraded mode
  }

  const role = normalizeRole(record.role);
  const entitlements = await getUserEntitlements(record.userId, role);

  if (record.clientId !== 'digital_presence' && !hasEntitlement(entitlements, record.clientId)) {
    return res.status(403).json({
      error: `Access denied: ${record.clientId} permission is required.`,
      code: 'APP_ENTITLEMENT_REQUIRED',
    });
  }

  const jwtToken = await signAccessToken({
    userId: record.userId,
    sessionId: record.sessionId,
    jti: authoritativeJti,
    email: record.email,
    role,
  });

  setAuthCookies(res, jwtToken, 7 * 24 * 60 * 60);

  await recordActivityEvent({
    tabName: role === 'USER' ? 'User_Login_Logs' : 'Admin_Login_Logs',
    eventType: 'auth_sso_token_exchange',
    actorId: record.userId,
    actorType: role === 'USER' ? 'USER' : 'ADMIN',
    targetEntity: 'session',
    targetRecordId: record.sessionId,
    outcome: 'SUCCESS',
    metadata: { clientId: record.clientId, email: record.email },
    row: [
      `SSO-${Date.now()}`,
      record.userId,
      new Date().toISOString(),
      '',
      'SUCCESS',
      record.sessionId,
      record.clientId,
      '',
    ],
  }).catch(() => { });

  return res.status(200).json({
    authenticated: true,
    sessionId: record.sessionId,
    role,
    entitlements,
    user: {
      userId: record.userId,
      fullName: record.fullName,
      email: record.email,
      role,
    },
  });
}

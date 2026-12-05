import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest } from '../auth-middleware.js';
import { applyCorsHeaders, AppClientId, isAllowedRedirectUri } from '../app-urls.js';
import { getUserEntitlements, hasEntitlement } from '../app-entitlements.js';
import { normalizeRole } from '../rbac.js';
import {
  AUTH_CODE_TTL_SECONDS,
  generateAuthorizationCode,
  isValidCodeChallenge,
  storeAuthCode,
} from './pkce.js';
import { recordActivityEvent } from '../activity-logger.js';

const VALID_CLIENTS = new Set<AppClientId>(['digital_presence', 'admin', 'tools', 'analytics']);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCorsHeaders(req, res, 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const auth = await authenticateRequest(req);
  if ('error' in auth) {
    return res.status(auth.status).json({ error: auth.error, code: auth.code });
  }

  const { clientId, redirectUri, codeChallenge, codeChallengeMethod, state } = req.body || {};
  const client = String(clientId || '') as AppClientId;

  if (!VALID_CLIENTS.has(client)) {
    return res.status(400).json({ error: 'Invalid client_id.', code: 'INVALID_CLIENT' });
  }

  if (!redirectUri || typeof redirectUri !== 'string' || !isAllowedRedirectUri(redirectUri, client)) {
    return res.status(400).json({ error: 'Invalid or disallowed redirect_uri.', code: 'INVALID_REDIRECT_URI' });
  }

  if (codeChallengeMethod !== 'S256' || !isValidCodeChallenge(String(codeChallenge || ''))) {
    return res.status(400).json({
      error: 'Valid PKCE code_challenge with S256 method is required.',
      code: 'INVALID_PKCE_CHALLENGE',
    });
  }

  const role = normalizeRole(auth.context.role);
  const entitlements = await getUserEntitlements(auth.context.userId, role);

  if (client !== 'digital_presence' && !hasEntitlement(entitlements, client)) {
    await recordActivityEvent({
      tabName: 'Security_Logs',
      eventType: 'auth_sso_denied',
      actorId: auth.context.userId,
      actorType: role === 'USER' ? 'USER' : 'ADMIN',
      targetEntity: 'application_permissions',
      targetRecordId: client,
      outcome: 'DENIED',
      metadata: { clientId: client, email: auth.context.email || '' },
      row: [
        `SEC-${Date.now()}`,
        auth.context.userId,
        'auth_sso_denied',
        client,
        new Date().toISOString(),
        'DENIED',
      ],
    }).catch(() => {});
    return res.status(403).json({
      error: `Access denied: your account does not have ${client} application permission.`,
      code: 'APP_ENTITLEMENT_REQUIRED',
      requiredApp: client,
    });
  }

  const code = generateAuthorizationCode();
  const expiresAt = new Date(Date.now() + AUTH_CODE_TTL_SECONDS * 1000).toISOString();

  await storeAuthCode({
    code,
    userId: auth.context.userId,
    email: auth.context.email || auth.context.session?.user_email || '',
    fullName: auth.context.userId,
    role,
    sessionId: auth.context.sessionId,
    clientId: client,
    redirectUri,
    codeChallenge: String(codeChallenge),
    codeChallengeMethod: 'S256',
    expiresAt,
  });

  const target = new URL(redirectUri);
  target.searchParams.set('code', code);
  if (state && typeof state === 'string') {
    target.searchParams.set('state', state);
  }

  return res.status(200).json({
    authorized: true,
    redirectUrl: target.toString(),
    expiresIn: AUTH_CODE_TTL_SECONDS,
  });
}

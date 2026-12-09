import assert from 'node:assert/strict';
import {
  DEFAULT_APP_URLS,
  getAllowedAppOrigins,
  isAllowedRedirectUri,
} from '../api/_lib/app-urls.js';
import {
  deriveDefaultEntitlementsForRole,
  hasEntitlement,
  resolveEntitlementsFromRows,
  resolvePostLoginDestination,
} from '../api/_lib/app-entitlements.js';
import { validateCsrf, AUTH_COOKIE_NAME, CSRF_COOKIE_NAME } from '../api/_lib/cookies.js';
import {
  computeS256Challenge,
  consumeAuthCode,
  generateAuthorizationCode,
  isValidCodeChallenge,
  isValidCodeVerifier,
  storeAuthCode,
  verifyPkceChallenge,
} from '../api/_lib/auth-handlers/pkce.js';
import authorizeHandler from '../api/_lib/auth-handlers/authorize.js';
import tokenHandler from '../api/_lib/auth-handlers/token.js';
import modelsHandler from '../api/models.js';
import adminHandler from '../api/admin.js';
import calculatorHandler from '../api/calculator.js';

function createMockRes() {
  let statusCode = 200;
  let body: any = null;
  const headers: Record<string, any> = {};
  const res: any = {
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(payload: any) {
      body = payload;
      return res;
    },
    setHeader(k: string, v: any) {
      headers[k] = v;
      return res;
    },
    end() {
      return res;
    },
  };
  return { res, getStatus: () => statusCode, getBody: () => body };
}

async function runTests() {
  // 1. Actual Vercel deployment URLs & allowlist (3 retained apps)
  assert.equal(DEFAULT_APP_URLS.digital_presence, 'https://profit-max-delta.vercel.app');
  assert.equal(DEFAULT_APP_URLS.customer, 'https://profit-max-customer.vercel.app');
  assert.equal(DEFAULT_APP_URLS.admin, 'https://profit-max-admin.vercel.app');

  const origins = getAllowedAppOrigins();
  assert.ok(origins.has('https://profit-max-admin.vercel.app'));
  assert.ok(origins.has('https://profit-max-customer.vercel.app'));
  assert.equal(origins.has('https://profit-max-tools.vercel.app'), false);
  assert.equal(origins.has('https://profit-max-analytics.vercel.app'), false);

  assert.equal(
    isAllowedRedirectUri('https://profit-max-admin.vercel.app/auth/callback', 'admin'),
    true
  );
  assert.equal(
    isAllowedRedirectUri('https://profit-max-customer.vercel.app/auth/callback', 'admin'),
    false,
    'Customer redirect URI must not be accepted for admin client_id'
  );
  assert.equal(
    isAllowedRedirectUri('https://evil.example.com/auth/callback', 'customer'),
    false,
    'Disallowed external origin must be rejected'
  );

  // 2. PKCE S256 generation and verification
  const verifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk_valid_verifier_12345';
  assert.equal(isValidCodeVerifier(verifier), true);
  const challenge = computeS256Challenge(verifier);
  assert.equal(isValidCodeChallenge(challenge), true);
  assert.equal(verifyPkceChallenge(verifier, challenge), true);
  assert.equal(verifyPkceChallenge(`${verifier}tampered`, challenge), false);
  assert.equal(verifyPkceChallenge('short', challenge), false);

  const code = generateAuthorizationCode();
  assert.ok(code.startsWith('pm_ac_'));

  // 3. Role & Entitlement Matrix
  const superAdminEnt = deriveDefaultEntitlementsForRole('SUPER_ADMIN');
  assert.deepEqual(superAdminEnt, { adminAccess: true, toolsAccess: false, analyticsAccess: false });

  const userEnt = deriveDefaultEntitlementsForRole('USER');
  assert.deepEqual(
    userEnt,
    { adminAccess: false, toolsAccess: false, analyticsAccess: false },
    'USER must default to least-privilege (no automatic access until assigned)'
  );

  assert.equal(hasEntitlement({ adminAccess: false, toolsAccess: true, analyticsAccess: false }, 'admin'), false);
  assert.equal(hasEntitlement({ adminAccess: false, toolsAccess: false, analyticsAccess: true }, 'analytics'), true);
  assert.equal(hasEntitlement({ adminAccess: false, toolsAccess: true, analyticsAccess: true }, 'tools'), true);

  // 4. Unauthenticated requests rejected on authorize, token, and models
  const unauthAuthz = createMockRes();
  await authorizeHandler(
    { method: 'POST', headers: {}, body: {} } as any,
    unauthAuthz.res
  );
  assert.equal(unauthAuthz.getStatus(), 401);

  const badToken = createMockRes();
  await tokenHandler(
    { method: 'POST', headers: {}, body: { code: 'pm_ac_fake' } } as any,
    badToken.res
  );
  assert.equal(badToken.getStatus(), 400);

  const unauthModels = createMockRes();
  await modelsHandler(
    { method: 'POST', headers: {}, body: { modelNumber: '01', inputs: {} } } as any,
    unauthModels.res
  );
  assert.equal(unauthModels.getStatus(), 401);

  for (const route of ['overview', 'users', 'governance', 'linkedin-growth', 'analytics']) {
    const unauthAdmin = createMockRes();
    await adminHandler(
      { method: 'GET', query: { route }, headers: {}, url: `/api/admin/${route}` } as any,
      unauthAdmin.res
    );
    assert.equal(unauthAdmin.getStatus(), 401, `Direct /api/admin/${route} must reject unauthenticated requests`);
  }

  const unauthCalc = createMockRes();
  await calculatorHandler(
    { method: 'POST', headers: {}, body: { calculator_name: 'TOOL 01:Revenue Calculator' } } as any,
    unauthCalc.res
  );
  assert.equal(unauthCalc.getStatus(), 401, 'Direct /api/calculator must reject unauthenticated requests');

  assert.equal(
    isAllowedRedirectUri('https://profit-max-customer.vercel.app/auth/callback', 'customer'),
    true
  );
  assert.equal(
    isAllowedRedirectUri('https://profit-max-tools.vercel.app/auth/callback', 'customer'),
    false,
    'Retired tools origin must not be accepted'
  );
  assert.equal(
    isAllowedRedirectUri('https://profit-max-analytics.vercel.app/auth/callback', 'customer'),
    false,
    'Retired analytics origin must not be accepted'
  );

  const adminEnt = deriveDefaultEntitlementsForRole('ADMIN');
  assert.equal(adminEnt.analyticsAccess, false, 'ADMIN must not bypass explicit analyticsAccess check');
  assert.equal(adminEnt.toolsAccess, false, 'ADMIN must not bypass explicit toolsAccess check');

  const unauthModelsGet = createMockRes();
  await modelsHandler(
    { method: 'GET', headers: {} } as any,
    unauthModelsGet.res
  );
  assert.equal(unauthModelsGet.getStatus(), 401, 'Direct GET /api/models must reject unauthenticated requests');

  // 5. Post-login destination resolver across user & admin scenarios
  const toolsOnlyDest = resolvePostLoginDestination('USER', {
    adminAccess: false,
    toolsAccess: true,
    analyticsAccess: false,
  });
  assert.equal(toolsOnlyDest.targetType, 'external_app');
  assert.equal(toolsOnlyDest.url, 'https://profit-max-customer.vercel.app');

  const analyticsOnlyDest = resolvePostLoginDestination('USER', {
    adminAccess: false,
    toolsAccess: false,
    analyticsAccess: true,
  });
  assert.equal(analyticsOnlyDest.targetType, 'external_app');
  assert.equal(analyticsOnlyDest.url, 'https://profit-max-customer.vercel.app');

  const dualUserDest = resolvePostLoginDestination('USER', {
    adminAccess: false,
    toolsAccess: true,
    analyticsAccess: true,
  });
  assert.equal(dualUserDest.targetType, 'external_app');
  assert.equal(dualUserDest.url, 'https://profit-max-customer.vercel.app');

  const dualAnalystDest = resolvePostLoginDestination('ANALYST', {
    adminAccess: false,
    toolsAccess: true,
    analyticsAccess: true,
  });
  assert.equal(dualAnalystDest.targetType, 'external_app');
  assert.equal(dualAnalystDest.url, 'https://profit-max-customer.vercel.app');

  const adminDest = resolvePostLoginDestination('ADMIN', {
    adminAccess: true,
    toolsAccess: false,
    analyticsAccess: false,
  });
  assert.equal(adminDest.targetType, 'external_app');
  assert.equal(adminDest.url, 'https://profit-max-admin.vercel.app');

  const noPermDest = resolvePostLoginDestination('USER', {
    adminAccess: false,
    toolsAccess: false,
    analyticsAccess: false,
  });
  assert.equal(noPermDest.targetType, 'access_denied');

  // 6. Least-privilege role defaults & explicit revocation precedence
  for (const r of ['ADMIN', 'OPERATIONS_MANAGER', 'SALES_MANAGER', 'CONTENT_MANAGER', 'ANALYST'] as const) {
    const def = deriveDefaultEntitlementsForRole(r);
    assert.deepEqual(def, { adminAccess: false, toolsAccess: false, analyticsAccess: false }, `${r} must not receive automatic access`);
  }

  // Explicit USER row in DB determines access (least privilege)
  const ungrantedUser = resolveEntitlementsFromRows({
    role: 'USER',
    permRow: null,
    userRow: { admin_access: false, tools_access: false, analytics_access: false, account_status: 'Active' },
  });
  assert.deepEqual(ungrantedUser, { adminAccess: false, toolsAccess: false, analyticsAccess: false });

  const grantedToolsUser = resolveEntitlementsFromRows({
    role: 'USER',
    permRow: { admin_access: false, tools_access: true, analytics_access: false },
    userRow: { admin_access: false, tools_access: false, analytics_access: false, account_status: 'Active' },
  });
  assert.deepEqual(grantedToolsUser, { adminAccess: false, toolsAccess: true, analyticsAccess: false });

  // Revocation on platform_users when application_permissions is unavailable
  const revokedAdmin = resolveEntitlementsFromRows({
    role: 'ADMIN',
    permRow: null,
    userRow: { admin_access: false, tools_access: false, analytics_access: false, account_status: 'Active' },
  });
  assert.equal(revokedAdmin.adminAccess, false, 'Revoked ADMIN must not regain adminAccess via role fallback');

  // Explicit grant on platform_users
  const grantedAdmin = resolveEntitlementsFromRows({
    role: 'ADMIN',
    permRow: null,
    userRow: { admin_access: true, tools_access: false, analytics_access: false, account_status: 'Active' },
  });
  assert.equal(grantedAdmin.adminAccess, true);

  // Suspended account revokes all access even for SUPER_ADMIN
  const suspendedSuper = resolveEntitlementsFromRows({
    role: 'SUPER_ADMIN',
    permRow: { admin_access: true, tools_access: true, analytics_access: true },
    userRow: { admin_access: true, tools_access: true, analytics_access: true, account_status: 'Suspended' },
  });
  assert.deepEqual(suspendedSuper, { adminAccess: false, toolsAccess: false, analyticsAccess: false });

  // 7. App intent routing hints strictly bounded by backend entitlements
  const dualRequestedTools = resolvePostLoginDestination(
    'USER',
    { adminAccess: false, toolsAccess: true, analyticsAccess: true },
    undefined,
    'tools'
  );
  assert.equal(dualRequestedTools.url, 'https://profit-max-customer.vercel.app/tools');

  const dualRequestedAnalytics = resolvePostLoginDestination(
    'USER',
    { adminAccess: false, toolsAccess: true, analyticsAccess: true },
    undefined,
    'analytics'
  );
  assert.equal(dualRequestedAnalytics.url, 'https://profit-max-customer.vercel.app/analytics');

  const unauthorizedRequestedAnalytics = resolvePostLoginDestination(
    'USER',
    { adminAccess: false, toolsAccess: true, analyticsAccess: false },
    undefined,
    'analytics'
  );
  assert.equal(unauthorizedRequestedAnalytics.targetType, 'access_denied');

  // 8. CSRF validation: missing, invalid, and valid tokens
  assert.equal(
    validateCsrf({
      method: 'POST',
      headers: { cookie: `${AUTH_COOKIE_NAME}=jwt_val; ${CSRF_COOKIE_NAME}=csrf_secret` },
    } as any),
    false,
    'Test 8: Missing X-CSRF-Token header must be rejected'
  );
  assert.equal(
    validateCsrf({
      method: 'POST',
      headers: { cookie: `${AUTH_COOKIE_NAME}=jwt_val` },
    } as any),
    false,
    'Test 8b: Auth cookie without CSRF cookie must be rejected on mutating requests'
  );
  assert.equal(
    validateCsrf({
      method: 'POST',
      headers: {
        cookie: `${AUTH_COOKIE_NAME}=jwt_val; ${CSRF_COOKIE_NAME}=csrf_secret`,
        'x-csrf-token': 'wrong_token_1',
      },
    } as any),
    false,
    'Test 9: Invalid X-CSRF-Token must be rejected'
  );
  assert.equal(
    validateCsrf({
      method: 'POST',
      headers: {
        cookie: `${AUTH_COOKIE_NAME}=jwt_val; ${CSRF_COOKIE_NAME}=csrf_secret`,
        'x-csrf-token': 'csrf_secret',
      },
    } as any),
    true,
    'Test 10: Valid matching X-CSRF-Token permits request'
  );

  // 9. Authorization code single-use & expiry checks (when Redis/Supabase unavailable, verify expired rejection)
  const expiredCode = generateAuthorizationCode();
  await storeAuthCode({
    code: expiredCode,
    userId: 'test_user',
    email: 'test@example.com',
    fullName: 'Test User',
    role: 'USER',
    sessionId: 'sess_PM_test',
    clientId: 'customer',
    redirectUri: 'https://profit-max-customer.vercel.app/auth/callback',
    codeChallenge: challenge,
    codeChallengeMethod: 'S256',
    expiresAt: new Date(Date.now() - 5000).toISOString(),
  });
  const expiredConsumed = await consumeAuthCode(expiredCode);
  assert.equal(expiredConsumed, null, 'Test 12: Expired authorization code must be rejected');

  console.log('=== ALL CENTRAL AUTH & PKCE TESTS PASSED ===');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});

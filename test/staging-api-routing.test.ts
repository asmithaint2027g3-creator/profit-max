import assert from 'node:assert/strict';
import {
  resolveApiProxyTarget as resolveAdminTarget,
  createApiProxyHandler as createAdminHandler,
} from '../apps/admin/api/[...path].js';
import {
  resolveApiProxyTarget as resolveCustomerTarget,
  createApiProxyHandler as createCustomerHandler,
} from '../apps/customer/api/[...path].js';

function createMockRes() {
  const headers: Record<string, any> = {};
  let statusCode = 200;
  let body: any = null;
  const res = {
    setHeader(name: string, val: any) {
      headers[name.toLowerCase()] = val;
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(obj: any) {
      body = obj;
      return res;
    },
    send(payload: any) {
      body = payload;
      return res;
    },
    _get() {
      return { statusCode, headers, body };
    },
  };
  return res;
}

async function runTests() {
  const apps = [
    { name: 'Admin', resolve: resolveAdminTarget, createHandler: createAdminHandler },
    { name: 'Customer', resolve: resolveCustomerTarget, createHandler: createCustomerHandler },
  ];

  for (const app of apps) {
    // 1. Preview routes to Preview backend
    const previewRes = app.resolve({
      VERCEL_ENV: 'preview',
      PREVIEW_API_ORIGIN: 'https://profit-max-delta-git-staging.vercel.app/',
    });
    assert.equal(previewRes.ok, true, `${app.name}: Preview resolution should succeed`);
    assert.equal(previewRes.targetOrigin, 'https://profit-max-delta-git-staging.vercel.app');
    assert.equal(previewRes.mode, 'preview');

    // 2. Production routes to Production backend
    const prodRes = app.resolve({ VERCEL_ENV: 'production' });
    assert.equal(prodRes.ok, true, `${app.name}: Production resolution should succeed`);
    assert.equal(prodRes.targetOrigin, 'https://profit-max-delta.vercel.app');
    assert.equal(prodRes.mode, 'production');

    // 3. Missing Preview backend configuration fails closed (HTTP 500, never calls fetch)
    let fetchCalled = false;
    const missingHandler = app.createHandler({
      env: { VERCEL_ENV: 'preview' },
      fetchImpl: async () => {
        fetchCalled = true;
        throw new Error('fetch should not be called');
      },
    });
    const rMissing = createMockRes();
    await missingHandler({ url: '/api/customer?route=business-workflows', method: 'GET', headers: {} }, rMissing);
    assert.equal(fetchCalled, false, `${app.name}: Missing Preview origin must not invoke fetch`);
    assert.equal(rMissing._get().statusCode, 500);
    assert.equal(rMissing._get().body?.code, 'PREVIEW_BACKEND_NOT_CONFIGURED');

    // 4. Preview pointing to Production backend is blocked (HTTP 500, never calls fetch)
    const prodBlockedHandler = app.createHandler({
      env: {
        VERCEL_ENV: 'preview',
        PREVIEW_API_ORIGIN: 'https://profit-max-delta.vercel.app',
      },
      fetchImpl: async () => {
        fetchCalled = true;
        throw new Error('fetch should not reach production');
      },
    });
    const rBlocked = createMockRes();
    await prodBlockedHandler({ url: '/api/admin/workflow', method: 'POST', headers: {} }, rBlocked);
    assert.equal(fetchCalled, false, `${app.name}: Preview request must never reach production`);
    assert.equal(rBlocked._get().statusCode, 500);
    assert.equal(rBlocked._get().body?.code, 'PREVIEW_ROUTING_TO_PRODUCTION_BLOCKED');

    // 5. Preview forwarding preserves path, query, CSRF, Set-Cookie headers,
    // strips client bypass headers, and attaches server-side bypass secret ONLY in Preview
    let capturedUrl = '';
    let capturedHeaders: Record<string, string> = {};
    const okHandler = app.createHandler({
      env: {
        VERCEL_ENV: 'preview',
        PREVIEW_API_ORIGIN: 'https://profit-max-delta-git-staging.vercel.app',
        PREVIEW_VERCEL_AUTOMATION_BYPASS_SECRET: 'server-bypass-secret-123',
      },
      fetchImpl: async (url: any, init: any) => {
        capturedUrl = String(url);
        capturedHeaders = init.headers;
        const headers = new Headers({ 'content-type': 'application/json' });
        headers.append('set-cookie', 'pm_auth_token=jwt123; Path=/; HttpOnly; SameSite=Lax');
        headers.append('set-cookie', 'pm_csrf_token=csrf123; Path=/; SameSite=Lax');
        return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
      },
    });
    const rOk = createMockRes();
    await okHandler(
      {
        url: '/api/admin/workflow?section=templates',
        method: 'POST',
        headers: {
          cookie: 'pm_auth_token=jwt123; pm_csrf_token=csrf123',
          'x-csrf-token': 'csrf123',
          'content-type': 'application/json',
          'x-vercel-protection-bypass': 'attacker-spoofed-bypass',
        },
        body: { action: 'ping' },
      },
      rOk
    );
    assert.equal(capturedUrl, 'https://profit-max-delta-git-staging.vercel.app/api/admin/workflow?section=templates');
    assert.equal(capturedHeaders['x-csrf-token'], 'csrf123');
    assert.equal(capturedHeaders['x-vercel-protection-bypass'], 'server-bypass-secret-123');
    assert.equal(rOk._get().statusCode, 200);
    assert.equal(rOk._get().headers['set-cookie']?.length, 2);

    // 6. Production mode must NEVER attach the Preview bypass secret
    let prodHeaders: Record<string, string> = {};
    const prodBypassHandler = app.createHandler({
      env: {
        VERCEL_ENV: 'production',
        PREVIEW_VERCEL_AUTOMATION_BYPASS_SECRET: 'server-bypass-secret-123',
      },
      fetchImpl: async (_url: any, init: any) => {
        prodHeaders = init.headers;
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      },
    });
    await prodBypassHandler(
      {
        url: '/api/admin/workflow',
        method: 'GET',
        headers: { 'x-vercel-protection-bypass': 'client-bypass' },
      },
      createMockRes()
    );
    assert.equal(prodHeaders['x-vercel-protection-bypass'], undefined);
  }

  console.log('=== ALL STAGING API ROUTING TESTS PASSED ===');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});

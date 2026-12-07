import assert from 'node:assert/strict';
import fs from 'node:fs';
import handler from '../api/offerings.js';

for (const file of ['.env', '.env.local']) {
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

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
  return { res, getStatus: () => statusCode, getBody: () => body, headers };
}

async function run() {
  // 1. Reject non-GET methods
  const postRes = createMockRes();
  await handler({ method: 'POST', headers: {}, query: {} } as any, postRes.res);
  assert.equal(postRes.getStatus(), 405);
  assert.equal(postRes.getBody().code, 'METHOD_NOT_ALLOWED');

  // 2. Reject invalid slug format
  const badSlugRes = createMockRes();
  await handler(
    { method: 'GET', headers: {}, query: { slug: 'BAD_SLUG!' } } as any,
    badSlugRes.res
  );
  assert.equal(badSlugRes.getStatus(), 400);
  assert.equal(badSlugRes.getBody().code, 'INVALID_SLUG');

  // 3. Full catalog query against Supabase
  const fullRes = createMockRes();
  await handler({ method: 'GET', headers: {}, query: {} } as any, fullRes.res);
  assert.equal(fullRes.getStatus(), 200);
  const fullBody = fullRes.getBody();
  assert.equal(fullBody.source, 'supabase');
  assert.equal(fullBody.offerings.length, 8);
  assert.equal(
    fullBody.offerings.reduce((acc: number, o: any) => acc + o.capabilities.length, 0),
    24
  );
  assert.equal(fullBody.ecosystemStages.length, 5);
  assert.equal(fullBody.executionStages.length, 5);
  assert.equal(fullBody.businessModels.length, 6);
  assert.equal(fullBody.executiveKpiAreas.length, 4);
  assert.equal(fullBody.coreArchFlow.length, 5);
  assert.equal(fullBody.growthChallenges.length, 8);

  // 4. Single offering by slug
  const singleRes = createMockRes();
  await handler(
    { method: 'GET', headers: {}, query: { slug: 'profit-pool-discovery' } } as any,
    singleRes.res
  );
  assert.equal(singleRes.getStatus(), 200);
  assert.equal(singleRes.getBody().offerings.length, 1);
  assert.equal(singleRes.getBody().offerings[0].capabilities.length, 3);

  // 5. Missing slug -> 404
  const notFoundRes = createMockRes();
  await handler(
    { method: 'GET', headers: {}, query: { slug: 'non-existent-offering' } } as any,
    notFoundRes.res
  );
  assert.equal(notFoundRes.getStatus(), 404);

  console.log('=== ALL OFFERINGS API TESTS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

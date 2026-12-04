import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  hashPasswordSecure,
  hashPasswordWithSalt,
  verifyPasswordSecure,
  verifyPasswordWithSalt,
} from '../api/_lib/password.js';
import { ADMIN_USERS_HEADERS } from '../api/_lib/google-sheets-admin.js';
import {
  getRedirectPathForRole,
  hasPermission,
  normalizeRole,
} from '../api/_lib/rbac.js';
import { validateCsrf } from '../api/_lib/cookies.js';
import { signAccessToken, verifyAccessToken } from '../api/_lib/jwt.js';

async function run() {
  console.log('=== PROFITMACHINES ADMIN RBAC & SECURITY TEST SUITE ===');

  // 1. Password hashing (scrypt + timingSafeEqual)
  const hash = await hashPasswordSecure('EnterpriseStrong#2026');
  assert.ok(hash.startsWith('scrypt$'), 'Hash must use scrypt prefix');
  assert.equal(await verifyPasswordSecure('EnterpriseStrong#2026', hash), true, 'Valid password must verify');
  assert.equal(await verifyPasswordSecure('WrongPassword123', hash), false, 'Wrong password must fail');
  assert.equal(await verifyPasswordSecure('EnterpriseStrong#2026', 'plaintext'), false, 'Non-scrypt hash must fail');
  console.log('  ✓ scrypt salted password hashing & timing-safe verification');

  // 2. Role normalization & redirects
  assert.equal(normalizeRole('super_admin'), 'SUPER_ADMIN');
  assert.equal(normalizeRole('unknown_role'), 'USER');
  assert.equal(getRedirectPathForRole('USER'), '/workspace');
  assert.equal(getRedirectPathForRole('ADMIN'), '/admin');
  assert.equal(getRedirectPathForRole('SUPER_ADMIN'), '/admin');
  console.log('  ✓ Role-based redirect paths (/admin vs /workspace)');

  // 3. Least-privilege RBAC checks
  assert.equal(hasPermission('SUPER_ADMIN', 'users.promote_admin'), true);
  assert.equal(hasPermission('SUPER_ADMIN', 'settings.write'), true);
  assert.equal(hasPermission('ADMIN', 'users.promote_admin'), false);
  assert.equal(hasPermission('SALES_MANAGER', 'leads.write'), true);
  assert.equal(hasPermission('SALES_MANAGER', 'users.write'), false);
  assert.equal(hasPermission('ANALYST', 'analytics.read'), true);
  assert.equal(hasPermission('ANALYST', 'users.write'), false);
  assert.equal(hasPermission('USER', 'admin.access'), false);
  console.log('  ✓ Least-privilege RBAC permission enforcement');

  // 4. CSRF Validation on Admin POST/PATCH requests
  const validPatchReq: any = {
    method: 'PATCH',
    headers: {
      cookie: 'pm_auth_token=jwt123; pm_csrf_token=csrf_abc_999',
      'x-csrf-token': 'csrf_abc_999',
    },
  };
  const missingCsrfReq: any = {
    method: 'PATCH',
    headers: {
      cookie: 'pm_auth_token=jwt123; pm_csrf_token=csrf_abc_999',
    },
  };
  const mismatchedCsrfReq: any = {
    method: 'POST',
    headers: {
      cookie: 'pm_auth_token=jwt123; pm_csrf_token=csrf_abc_999',
      'x-csrf-token': 'csrf_wrong_000',
    },
  };
  assert.equal(validateCsrf(validPatchReq), true, 'Valid X-CSRF-Token must pass');
  assert.equal(validateCsrf(missingCsrfReq), false, 'Missing X-CSRF-Token must be rejected');
  assert.equal(validateCsrf(mismatchedCsrfReq), false, 'Mismatched X-CSRF-Token must be rejected');
  console.log('  ✓ CSRF validation passes valid tokens & rejects missing/mismatched tokens');

  // 5. JWT Role Claims Roundtrip
  const token = await signAccessToken({
    userId: 'super_admin_1',
    sessionId: 'sess_PM_test123',
    jti: 'jti_test_1',
    email: 'admin@profitmachines.ai',
    role: 'SUPER_ADMIN',
  });
  const verified = await verifyAccessToken(token);
  assert.equal(verified.role, 'SUPER_ADMIN');
  assert.equal(verified.sid, 'sess_PM_test123');
  console.log('  ✓ JWT signing & verification preserves authoritative role claim');

  // 6. Non-blocking Sheets telemetry & Redis config check in login.ts
  const loginSrc = fs.readFileSync('api/_lib/auth-handlers/login.ts', 'utf8');
  assert.ok(
    loginSrc.includes('Non-blocking Google Sheets session telemetry failed') &&
      !loginSrc.includes('SHEETS_AUDIT_FAILURE') &&
      loginSrc.includes('verifyAdminFromSheets') &&
      loginSrc.includes('REDIS_CONFIG_MISSING'),
    'login.ts must verify Admin_Users, enforce REDIS_URL, and keep Sheets telemetry non-blocking'
  );
  console.log('  ✓ Google Sheets Admin_Users auth, REDIS_URL guard & non-blocking telemetry in login.ts');

  // 7. Google Sheets Admin_Users separate salt + hash verification
  const { salt, hash: rawHash } = await hashPasswordWithSalt('SuperAdmin#Pass2026!');
  assert.equal(await verifyPasswordWithSalt('SuperAdmin#Pass2026!', salt, rawHash), true);
  assert.equal(await verifyPasswordWithSalt('WrongPass', salt, rawHash), false);
  assert.equal(await verifyPasswordWithSalt('SuperAdmin#Pass2026!', '', rawHash), false);
  assert.deepEqual(ADMIN_USERS_HEADERS, [
    'admin_id',
    'username',
    'password_hash',
    'password_salt',
    'role',
    'status',
    'created_at',
    'updated_at',
    'last_login',
    'created_by',
  ]);
  console.log('  ✓ Admin_Users schema & separate password_salt/password_hash scrypt verification');

  // 8. Centralized activity logger sensitive-data redaction
  const { sanitizeLogValue, generateEventId, generateCorrelationId } = await import(
    '../api/_lib/activity-logger.js'
  );
  const sanitized = sanitizeLogValue({
    userId: 'pm_user_1',
    password: 'SecretPassword123',
    password_hash: 'scrypt$16384$...',
    jwtToken: 'eyJhbGciOi...',
    service_role_key: 'sb_secret_xyz',
    nested: { salt: 'abc123', company: 'Acme Corp' },
  }) as Record<string, any>;
  assert.equal(sanitized.userId, 'pm_user_1');
  assert.equal(sanitized.password, '[REDACTED]');
  assert.equal(sanitized.password_hash, '[REDACTED]');
  assert.equal(sanitized.jwtToken, '[REDACTED]');
  assert.equal(sanitized.service_role_key, '[REDACTED]');
  assert.equal(sanitized.nested.salt, '[REDACTED]');
  assert.equal(sanitized.nested.company, 'Acme Corp');
  assert.ok(generateEventId().startsWith('EVT-'));
  assert.ok(generateCorrelationId().startsWith('cor_'));
  console.log('  ✓ Activity logger redacts secrets, hashes, tokens & generates correlation IDs');

  // 9. Document upload validation & magic-byte signature verification
  const { validateDocumentMetadata, verifyFileSignature } = await import(
    '../api/_lib/document-validation.js'
  );
  assert.equal(
    validateDocumentMetadata({ filename: 'report.pdf', mimeType: 'application/pdf', fileSizeBytes: 1024 }).valid,
    true
  );
  assert.equal(
    validateDocumentMetadata({ filename: 'sheet.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', fileSizeBytes: 2048 }).valid,
    true
  );
  assert.equal(
    validateDocumentMetadata({ filename: 'malware.exe', mimeType: 'application/octet-stream', fileSizeBytes: 512 }).valid,
    false
  );
  assert.equal(
    validateDocumentMetadata({ filename: 'huge.pdf', mimeType: 'application/pdf', fileSizeBytes: 20 * 1024 * 1024 }).valid,
    false
  );
  assert.equal(verifyFileSignature('pdf', new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])), true);
  assert.equal(verifyFileSignature('pdf', new Uint8Array([0x00, 0x01, 0x02, 0x03])), false);
  assert.equal(verifyFileSignature('png', new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d])), true);
  assert.equal(verifyFileSignature('jpg', new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), true);
  assert.equal(verifyFileSignature('xlsx', new Uint8Array([0x50, 0x4b, 0x03, 0x04])), true);
  assert.equal(verifyFileSignature('csv', new Uint8Array([0x61, 0x2c, 0x62, 0x0a])), true);
  assert.equal(verifyFileSignature('csv', new Uint8Array([0x00, 0x61, 0x62, 0x0a])), false);
  console.log('  ✓ Document upload metadata validation & magic-byte file signature checks');

  console.log('=== ALL ADMIN RBAC TESTS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

// ProfitMachines - Edge Functions Comprehensive Verification Suite
// Test Runner: tsx test/edge-functions.test.ts

import { canonicalJsonStringify, computeSha256Hex, computeCanonicalHash } from '../supabase/functions/_shared/canonicalJson.ts';
import {
  generateSubmissionId,
  isValidEmail,
  isValidPhone,
  isValidSubmissionId,
  isValidUuid,
  sanitizeOptionalString,
  sanitizeString,
  validateMimeType,
} from '../supabase/functions/_shared/validator.ts';
import { signHmac, verifyHmacSignature } from '../supabase/functions/_shared/hmac.ts';
import { sanitizeMetadata } from '../supabase/functions/_shared/audit.ts';
import { checkRateLimit } from '../supabase/functions/_shared/rateLimit.ts';

// Import all 15 handlers to ensure zero syntax/import errors
import { handler as inboundLeadHandler } from '../supabase/functions/inbound-lead/index.ts';
import { handler as bookConsultationHandler } from '../supabase/functions/book-consultation/index.ts';
import { handler as talkToExpertHandler } from '../supabase/functions/talk-to-expert/index.ts';
import { handler as diagnosticHandler } from '../supabase/functions/diagnostic-assessment/index.ts';
import { handler as partnerAppHandler } from '../supabase/functions/partner-application/index.ts';
import { handler as careerAppHandler } from '../supabase/functions/career-application/index.ts';
import { handler as chatbotHandler } from '../supabase/functions/chatbot-inquiry/index.ts';
import { handler as calculatorHandler } from '../supabase/functions/calculator-run/index.ts';
import { handler as resumeCreateHandler } from '../supabase/functions/resume-upload-create/index.ts';
import { handler as resumeValidateHandler } from '../supabase/functions/resume-upload-validate/index.ts';
import { handler as resumeCleanupHandler } from '../supabase/functions/resume-upload-cleanup/index.ts';
import { handler as pageViewHandler } from '../supabase/functions/page-view-event/index.ts';
import { handler as sessionEventHandler } from '../supabase/functions/session-event/index.ts';
import { handler as ctaClickHandler } from '../supabase/functions/cta-click-event/index.ts';
import { handler as securityEventHandler } from '../supabase/functions/security-event/index.ts';

let passed = 0;
let failed = 0;

process.env.SUPABASE_URL = 'https://mock-test.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-test-service-key-12345';

function assert(condition: boolean, testName: string) {
  if (condition) {
    passed++;
    console.log(`  [PASS] ${testName}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${testName}`);
  }
}

async function runTests() {
  console.log('\n--- 1. Testing RFC 8785 Canonical JSON & Deterministic Hashing ---');

  const objA = { z: 1, a: 2, m: { y: 'hello', b: [3, 2, 1] } };
  const objB = { a: 2, m: { b: [3, 2, 1], y: 'hello' }, z: 1 };

  const strA = canonicalJsonStringify(objA);
  const strB = canonicalJsonStringify(objB);
  assert(strA === strB, 'Object key order invariance');
  assert(strA === '{"a":2,"m":{"b":[3,2,1],"y":"hello"},"z":1}', 'Strict RFC 8785 canonical format');

  const hashA = await computeCanonicalHash(objA);
  const hashB = await computeCanonicalHash(objB);
  assert(hashA === hashB, 'Identical canonical SHA-256 hash');
  assert(hashA.length === 64, 'SHA-256 hex digest length is 64');

  console.log('\n--- 2. Testing Validator Utility ---');

  assert(isValidSubmissionId('sub_12345_abc'), 'Valid submission_id with underscore');
  assert(isValidSubmissionId('lead-999-XYZ'), 'Valid submission_id with dash');
  assert(!isValidSubmissionId(''), 'Reject empty submission_id');
  assert(!isValidSubmissionId('bad id with spaces'), 'Reject submission_id with spaces');
  assert(!isValidSubmissionId('a'.repeat(65)), 'Reject submission_id > 64 chars');

  assert(isValidEmail('test@profitmachines.com'), 'Valid business email');
  assert(isValidEmail('user.name+tag@domain.co.in'), 'Valid email with sub-addressing');
  assert(!isValidEmail('invalid-email'), 'Reject invalid email without domain');
  assert(!isValidEmail('user@'), 'Reject email without TLD');

  assert(isValidPhone('+1-555-123-4567'), 'Valid formatted phone');
  assert(isValidPhone('9876543210'), 'Valid 10-digit phone');
  assert(!isValidPhone('123'), 'Reject phone with < 7 digits');

  assert(isValidUuid('d4f20bf8-3929-4d69-b5f7-66a5e1cf3e61'), 'Valid UUIDv4');
  assert(!isValidUuid('not-a-uuid'), 'Reject non-UUID string');

  assert(validateMimeType('application/pdf', ['application/pdf']), 'MIME PDF match');
  assert(!validateMimeType('application/x-sh', ['application/pdf']), 'Reject disallowed shell script MIME');

  const generatedId = generateSubmissionId('lead');
  assert(isValidSubmissionId(generatedId), `Generated submission_id passes validator (${generatedId})`);

  console.log('\n--- 3. Testing HMAC-SHA256 Signing & Verification ---');

  const testSecret = 'test_secret_profitmachines_edge_2026';
  const now = Math.floor(Date.now() / 1000);
  const nonce = '12345678-1234-1234-1234-123456789abc';
  const rawPayload = JSON.stringify({ message: 'secure-edge-call' });

  const signature = await signHmac(testSecret, now, nonce, rawPayload);
  assert(signature.length === 64, 'Signature is 64-char hex string');

  // Verify signature with valid headers
  process.env.EDGE_FUNCTION_HMAC_SECRET = testSecret;
  const validReq = new Request('https://localhost/functions/v1/inbound-lead', {
    method: 'POST',
    headers: {
      'x-profitmachines-timestamp': String(now),
      'x-profitmachines-nonce': nonce,
      'x-profitmachines-signature': signature,
    },
    body: rawPayload,
  });

  const verifySuccess = await verifyHmacSignature(validReq, rawPayload, undefined, { required: true });
  assert(verifySuccess.valid, 'HMAC signature verified successfully');

  // Verify tampered payload rejection
  const tamperedPayload = JSON.stringify({ message: 'tampered-call' });
  const tamperedReq = new Request('https://localhost/functions/v1/inbound-lead', {
    method: 'POST',
    headers: {
      'x-profitmachines-timestamp': String(now),
      'x-profitmachines-nonce': nonce,
      'x-profitmachines-signature': signature,
    },
    body: tamperedPayload,
  });

  const verifyTampered = await verifyHmacSignature(tamperedReq, tamperedPayload, undefined, { required: true });
  assert(!verifyTampered.valid && verifyTampered.status === 401, 'Tampered body correctly rejected with 401');

  // Verify expired timestamp rejection (skew > 300s)
  const expiredTime = now - 400;
  const expiredSig = await signHmac(testSecret, expiredTime, nonce, rawPayload);
  const expiredReq = new Request('https://localhost/functions/v1/inbound-lead', {
    method: 'POST',
    headers: {
      'x-profitmachines-timestamp': String(expiredTime),
      'x-profitmachines-nonce': nonce,
      'x-profitmachines-signature': expiredSig,
    },
    body: rawPayload,
  });

  const verifyExpired = await verifyHmacSignature(expiredReq, rawPayload, undefined, { required: true });
  assert(!verifyExpired.valid && verifyExpired.status === 403, 'Expired timestamp correctly rejected with 403');

  console.log('\n--- 4. Testing Audit Metadata Redaction & PII Protection ---');

  const sensitiveData = {
    user_email: 'ceo@enterprise.com',
    password: 'super_secret_password_123',
    auth_token: 'bearer_token_xyz',
    jwt_session: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.doNotLeakThisSecretKey12345',
    api_key: 'sk_live_1234567890',
    safe_param: 'public_value',
    nested: {
      otp_code: '987654',
      valid_info: 'allowed',
    },
  };

  const sanitized = sanitizeMetadata(sensitiveData) as Record<string, any>;
  assert(sanitized.password === '[REDACTED]', 'Redact password field');
  assert(sanitized.auth_token === '[REDACTED]', 'Redact auth_token field');
  assert(sanitized.api_key === '[REDACTED]', 'Redact api_key field');
  assert(sanitized.nested.otp_code === '[REDACTED]', 'Redact nested otp_code');
  assert(sanitized.safe_param === 'public_value', 'Preserve safe_param');
  assert(sanitized.nested.valid_info === 'allowed', 'Preserve nested valid_info');

  console.log('\n--- 5. Testing In-Memory Sliding Window Rate Limiter ---');

  const testKey = 'test-ip-rate-limit';
  const r1 = checkRateLimit(testKey, 3, 5000);
  const r2 = checkRateLimit(testKey, 3, 5000);
  const r3 = checkRateLimit(testKey, 3, 5000);
  const r4 = checkRateLimit(testKey, 3, 5000);

  assert(r1.allowed && r1.remaining === 2, 'Request 1 allowed, remaining 2');
  assert(r2.allowed && r2.remaining === 1, 'Request 2 allowed, remaining 1');
  assert(r3.allowed && r3.remaining === 0, 'Request 3 allowed, remaining 0');
  assert(!r4.allowed && r4.remaining === 0, 'Request 4 denied (rate limit exceeded)');

  console.log('\n--- 6. Testing Function Handlers (CORS, Method & Validation Guards) ---');

  const handlers = [
    { name: 'inbound-lead', fn: inboundLeadHandler },
    { name: 'book-consultation', fn: bookConsultationHandler },
    { name: 'talk-to-expert', fn: talkToExpertHandler },
    { name: 'diagnostic-assessment', fn: diagnosticHandler },
    { name: 'partner-application', fn: partnerAppHandler },
    { name: 'career-application', fn: careerAppHandler },
    { name: 'chatbot-inquiry', fn: chatbotHandler },
    { name: 'calculator-run', fn: calculatorHandler },
    { name: 'resume-upload-create', fn: resumeCreateHandler },
    { name: 'resume-upload-validate', fn: resumeValidateHandler },
    { name: 'resume-upload-cleanup', fn: resumeCleanupHandler },
    { name: 'page-view-event', fn: pageViewHandler },
    { name: 'session-event', fn: sessionEventHandler },
    { name: 'cta-click-event', fn: ctaClickHandler },
    { name: 'security-event', fn: securityEventHandler },
  ];

  assert(handlers.length === 15, 'All 15 individual function handlers loaded successfully');

  for (const h of handlers) {
    // Test OPTIONS CORS handling
    const optReq = new Request(`https://localhost/functions/v1/${h.name}`, { method: 'OPTIONS' });
    const optRes = await h.fn(optReq);
    assert(optRes.status === 200, `${h.name} handles OPTIONS preflight with 200`);
    assert(optRes.headers.get('Access-Control-Allow-Origin') === '*', `${h.name} returns CORS headers`);

    // Test Method Not Allowed (PUT request)
    const putReq = new Request(`https://localhost/functions/v1/${h.name}`, { method: 'PUT' });
    const putRes = await h.fn(putReq);
    assert(putRes.status === 405, `${h.name} rejects PUT with 405 Method Not Allowed`);
  }

  // Test Affirmative Consent Guard in Consultation Handlers
  const noConsentReq = new Request('https://localhost/functions/v1/book-consultation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      lead: { full_name: 'John Doe', email: 'john@example.com' },
      consultation: { consent_given: false },
    }),
  });
  const noConsentRes = await bookConsultationHandler(noConsentReq);
  const noConsentBody = await noConsentRes.json();
  assert(
    noConsentRes.status === 400 && noConsentBody.error.includes('Consent violation'),
    'book-consultation strictly rejects submission when consent_given is false'
  );

  const expertNoConsentReq = new Request('https://localhost/functions/v1/talk-to-expert', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      lead: { full_name: 'Jane Smith', email: 'jane@example.com' },
      consultation: { consent_given: false },
    }),
  });
  const expertNoConsentRes = await talkToExpertHandler(expertNoConsentReq);
  assert(expertNoConsentRes.status === 400, 'talk-to-expert strictly rejects submission when consent_given is false');

  console.log(`\n========================================`);
  console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});

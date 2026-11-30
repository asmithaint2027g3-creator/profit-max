// ProfitMachines Edge Functions - HMAC-SHA256 Signature & Nonce Verification
// Workspace: D:\profit-vector--main\supabase\functions\_shared\hmac.ts

import { SupabaseClient } from '@supabase/supabase-js';

const SKEW_TOLERANCE_SECONDS = 300; // +/- 5 minutes
const NONCE_REGEX = /^[A-Za-z0-9_-]{8,64}$/;

export interface HmacVerificationResult {
  valid: boolean;
  status: number;
  error?: string;
  nonce?: string;
  timestamp?: number;
}

function getEnv(key: string): string | undefined {
  if (typeof Deno !== 'undefined' && typeof Deno.env !== 'undefined') {
    return Deno.env.get(key);
  }
  if (typeof process !== 'undefined' && process.env) {
    return process.env[key];
  }
  return undefined;
}

export async function verifyHmacSignature(
  req: Request,
  rawBody: string,
  client?: SupabaseClient,
  options: { required?: boolean } = {}
): Promise<HmacVerificationResult> {
  const secret = getEnv('EDGE_FUNCTION_HMAC_SECRET') || getEnv('PROFIT_HMAC_SECRET');
  const hmacRequired = options.required ?? (getEnv('ENFORCE_HMAC') === 'true');

  const timestampHeader = req.headers.get('x-profitmachines-timestamp');
  const nonceHeader = req.headers.get('x-profitmachines-nonce');
  const signatureHeader = req.headers.get('x-profitmachines-signature');

  // If HMAC is not present in request headers:
  if (!signatureHeader || !timestampHeader || !nonceHeader) {
    if (hmacRequired) {
      return {
        valid: false,
        status: 401,
        error: 'Missing required HMAC security headers (X-ProfitMachines-Timestamp, X-ProfitMachines-Nonce, X-ProfitMachines-Signature)',
      };
    }
    // Permitted if HMAC is optional for this route
    return { valid: true, status: 200 };
  }

  if (!secret) {
    // If client supplied signature but server has no secret configured
    if (hmacRequired) {
      return {
        valid: false,
        status: 500,
        error: 'Server HMAC secret configuration missing',
      };
    }
    return { valid: true, status: 200 };
  }

  // 1. Verify timestamp format and clock skew
  const parsedTimestamp = Number(timestampHeader);
  if (!Number.isFinite(parsedTimestamp) || parsedTimestamp <= 0) {
    return {
      valid: false,
      status: 400,
      error: 'Invalid X-ProfitMachines-Timestamp header format',
    };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - parsedTimestamp) > SKEW_TOLERANCE_SECONDS) {
    return {
      valid: false,
      status: 403,
      error: 'Request timestamp out of acceptable drift window (+/- 300s)',
    };
  }

  // 2. Validate nonce format
  const cleanNonce = nonceHeader.trim();
  if (!NONCE_REGEX.test(cleanNonce)) {
    return {
      valid: false,
      status: 400,
      error: 'Invalid X-ProfitMachines-Nonce format (must be 8-64 alphanumeric/dash/underscore chars)',
    };
  }

  // 3. Atomically check and record nonce in public.request_nonces to prevent replay
  if (client) {
    const expiresAt = new Date((parsedTimestamp + SKEW_TOLERANCE_SECONDS) * 1000).toISOString();
    const { error: nonceError } = await client.from('request_nonces').insert({
      nonce: cleanNonce,
      expires_at: expiresAt,
    });

    if (nonceError) {
      // Postgres error 23505 = unique_violation
      if (nonceError.code === '23505' || nonceError.message?.includes('duplicate key')) {
        return {
          valid: false,
          status: 409,
          error: 'Replay detected: Nonce has already been consumed',
        };
      }
      return {
        valid: false,
        status: 500,
        error: `Nonce tracking error: ${nonceError.message}`,
      };
    }
  }

  // 4. Compute expected HMAC-SHA256 signature
  const enc = new TextEncoder();
  const messageData = enc.encode(`${parsedTimestamp}.${cleanNonce}.${rawBody}`);
  const keyData = enc.encode(secret);

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );

  // Convert hex signature header to Uint8Array
  const cleanSig = signatureHeader.trim().toLowerCase();
  if (cleanSig.length !== 64 || !/^[0-9a-f]{64}$/.test(cleanSig)) {
    return {
      valid: false,
      status: 401,
      error: 'Malformed HMAC signature format (must be 64-char hex string)',
    };
  }

  const sigBytes = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    sigBytes[i] = parseInt(cleanSig.substr(i * 2, 2), 16);
  }

  const isValid = await crypto.subtle.verify('HMAC', cryptoKey, sigBytes, messageData);

  if (!isValid) {
    return {
      valid: false,
      status: 401,
      error: 'HMAC signature verification failed',
    };
  }

  return {
    valid: true,
    status: 200,
    nonce: cleanNonce,
    timestamp: parsedTimestamp,
  };
}

export async function signHmac(
  secret: string,
  timestamp: number,
  nonce: string,
  rawBody: string
): Promise<string> {
  const enc = new TextEncoder();
  const messageData = enc.encode(`${timestamp}.${nonce}.${rawBody}`);
  const keyData = enc.encode(secret);

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', cryptoKey, messageData);
  const hashArr = Array.from(new Uint8Array(signature));
  return hashArr.map((b) => b.toString(16).padStart(2, '0')).join('');
}

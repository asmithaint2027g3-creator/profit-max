import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { hashPasswordSecure } from '../_lib/password.js';
import {
  isSupabaseConfigured,
  sbInsert,
  sbSelect,
  sbUpdate,
  writeAdminAuditLog,
} from '../_lib/supabase-admin.js';
import { checkRateLimit } from '../_lib/rate-limiter.js';

function timingSafeMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * One-time Server-Side Super Admin Bootstrap Endpoint.
 * Strictly reads INITIAL_SUPER_ADMIN_USERNAME, INITIAL_SUPER_ADMIN_EMAIL,
 * INITIAL_SUPER_ADMIN_PASSWORD, and ADMIN_BOOTSTRAP_SECRET from server env vars.
 * Permanently disabled once bootstrap_state.completed = true or a SUPER_ADMIN exists.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const clientIp =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    req.socket.remoteAddress ||
    'unknown';

  const rateCheck = await checkRateLimit(`bootstrap:${clientIp}`, 5, 300);
  if (!rateCheck.allowed) {
    return res.status(429).json({
      error: 'Too many bootstrap attempts. Please try again later.',
      code: 'RATE_LIMIT_EXCEEDED',
    });
  }

  if (!isSupabaseConfigured()) {
    return res.status(503).json({
      error: 'Supabase database is not configured (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing).',
      code: 'DATABASE_NOT_CONFIGURED',
    });
  }

  const expectedSecret = (process.env.ADMIN_BOOTSTRAP_SECRET || '').trim();
  if (!expectedSecret || expectedSecret.length < 16) {
    return res.status(503).json({
      error: 'ADMIN_BOOTSTRAP_SECRET is not configured on the server.',
      code: 'BOOTSTRAP_SECRET_MISSING',
    });
  }

  const headerSecret =
    (req.headers['x-bootstrap-secret'] as string) ||
    (req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : '');

  if (!headerSecret || !timingSafeMatch(headerSecret.trim(), expectedSecret)) {
    await writeAdminAuditLog({
      eventName: 'SUPER_ADMIN_BOOTSTRAP_UNAUTHORIZED',
      actorUserId: 'anonymous',
      result: 'FAILURE',
      ipAddress: clientIp,
      userAgent: req.headers['user-agent'],
    });
    return res.status(403).json({
      error: 'Forbidden: invalid bootstrap secret.',
      code: 'INVALID_BOOTSTRAP_SECRET',
    });
  }

  // 1. Check one-time lock in bootstrap_state
  const lockCheck = await sbSelect<Array<{ completed: boolean }>>(
    'bootstrap_state',
    '?id=eq.1&select=completed'
  );
  if (!lockCheck.ok) {
    return res.status(500).json({
      error: lockCheck.error || 'Unable to verify bootstrap lock state.',
      code: 'BOOTSTRAP_STATE_ERROR',
    });
  }

  if (lockCheck.data && lockCheck.data[0]?.completed) {
    return res.status(409).json({
      error: 'Bootstrap already completed and permanently disabled.',
      code: 'BOOTSTRAP_ALREADY_COMPLETED',
    });
  }

  // 2. Ensure no SUPER_ADMIN already exists
  const existingAdmins = await sbSelect<Array<{ id: string }>>(
    'platform_users',
    '?role=eq.SUPER_ADMIN&select=id&limit=1'
  );
  if (existingAdmins.ok && existingAdmins.data && existingAdmins.data.length > 0) {
    await sbUpdate('bootstrap_state', '?id=eq.1', {
      completed: true,
      completed_at: new Date().toISOString(),
    });
    return res.status(409).json({
      error: 'A SUPER_ADMIN account already exists. Bootstrap is disabled.',
      code: 'SUPER_ADMIN_EXISTS',
    });
  }

  // 3. Read configured credentials strictly from environment variables
  const username = (process.env.INITIAL_SUPER_ADMIN_USERNAME || '').trim();
  const email = (process.env.INITIAL_SUPER_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.INITIAL_SUPER_ADMIN_PASSWORD || '';
  const fullName = (process.env.INITIAL_SUPER_ADMIN_NAME || 'ProfitMachines Super Admin').trim();

  if (!username || !email || !password || password.length < 12) {
    return res.status(400).json({
      error:
        'Missing or weak INITIAL_SUPER_ADMIN_USERNAME, INITIAL_SUPER_ADMIN_EMAIL, or INITIAL_SUPER_ADMIN_PASSWORD (min 12 chars).',
      code: 'BOOTSTRAP_ENV_INCOMPLETE',
    });
  }

  const passwordHash = await hashPasswordSecure(password);
  const now = new Date().toISOString();

  const insertRes = await sbInsert<any[]>('platform_users', {
    user_id: username,
    email,
    full_name: fullName,
    role: 'SUPER_ADMIN',
    account_status: 'Active',
    email_verified: true,
    password_hash: passwordHash,
    auth_provider: 'supabase',
  });

  if (!insertRes.ok) {
    return res.status(500).json({
      error: insertRes.error || 'Failed to provision Super Admin account.',
      code: 'PROVISION_FAILED',
    });
  }

  await sbUpdate('bootstrap_state', '?id=eq.1', {
    completed: true,
    bootstrapped_user_id: username,
    completed_at: now,
  });

  await writeAdminAuditLog({
    eventName: 'SUPER_ADMIN_BOOTSTRAP_COMPLETED',
    actorUserId: username,
    targetType: 'platform_users',
    targetId: username,
    result: 'SUCCESS',
    metadata: { email, role: 'SUPER_ADMIN' },
    ipAddress: clientIp,
    userAgent: req.headers['user-agent'],
  });

  return res.status(201).json({
    success: true,
    message: 'Initial SUPER_ADMIN provisioned and bootstrap permanently locked.',
    user: {
      userId: username,
      email,
      role: 'SUPER_ADMIN',
      accountStatus: 'Active',
    },
  });
}

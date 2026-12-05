import type { VercelRequest, VercelResponse } from '@vercel/node';
import { v4 as uuidv4 } from 'uuid';
import { hashPasswordSecure } from '../password.js';
import { checkRateLimit } from '../rate-limiter.js';
import { isSupabaseConfigured, sbInsert, sbSelect } from '../supabase-admin.js';
import { generateCorrelationId, recordActivityEvent } from '../activity-logger.js';
import { generateSessionId } from '../session-id.js';
import { createRedisSession } from '../redis.js';
import { signAccessToken } from '../jwt.js';
import { setAuthCookies } from '../cookies.js';
import { logSessionToGoogleSheets } from '../google-sheets-sessions.js';

const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

const PERSONAL_EMAIL_DOMAINS = new Set([
  'yahoo.com', 'hotmail.com', 'outlook.com', 'live.com', 'msn.com', 'aol.com',
  'icloud.com', 'mail.com', 'zoho.com', 'proton.me', 'protonmail.com',
  'yandex.com', 'gmx.com', 'tempmail.com', 'guerrillamail.com', '10minutemail.com',
  'mailinator.com', 'trashmail.com', 'throwawaymail.com', 'getairmail.com',
]);

async function callAppsScript(payload: Record<string, unknown>): Promise<any> {
  const scriptUrl = (process.env.GOOGLE_SCRIPT_URL || '').trim();
  if (!scriptUrl) {
    throw new Error('GOOGLE_SCRIPT_URL is not configured');
  }
  const res = await fetch(scriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Invalid Apps Script response: ${text.slice(0, 120)}`);
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-Token');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const clientIp =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    'unknown';
  const rl = await checkRateLimit(`register:${clientIp}`, 15, 60);
  if (!rl.allowed) {
    return res.status(429).json({
      error: 'Too many registration requests. Please wait before trying again.',
      code: 'RATE_LIMITED',
    });
  }

  const body = req.body || {};
  const step = String(body.step || 'initiate').trim().toLowerCase();
  const correlationId = generateCorrelationId();

  if (step === 'initiate') {
    const email = String(body.email || '').trim().toLowerCase();
    const userId = String(body.userId || '').trim();
    const fullName = String(body.fullName || '').trim();
    const company = String(body.company || '').trim();
    const mobile = String(body.mobile || '').trim();

    if (!email || !userId || !fullName) {
      return res.status(400).json({ error: 'Full name, email, and userId are required.' });
    }

    const domain = email.split('@')[1] || '';
    if (!domain || PERSONAL_EMAIL_DOMAINS.has(domain)) {
      return res.status(400).json({
        error: `Corporate policy requires a verified business email. (@${domain || 'invalid'}) is not permitted.`,
      });
    }

    // Check Supabase for duplicates first when configured
    if (isSupabaseConfigured()) {
      const dupCheck = await sbSelect<any[]>(
        'platform_users',
        `?or=(email.ilike.${encodeURIComponent(email)},user_id.ilike.${encodeURIComponent(userId)})&select=id,email,user_id&limit=1`
      );
      if (dupCheck.ok && Array.isArray(dupCheck.data) && dupCheck.data.length > 0) {
        return res.status(409).json({
          error: 'An account with this Business Email or User ID already exists.',
          code: 'DUPLICATE_USER',
        });
      }
    }

    const scriptRes = await callAppsScript({
      action: 'initiate_registration',
      fullName,
      email,
      mobile,
      userId,
      company,
      website: String(body.website || '').trim(),
      country: String(body.country || '').trim(),
      state: String(body.state || '').trim(),
      city: String(body.city || '').trim(),
      industry: String(body.industry || '').trim(),
      subIndustry: String(body.subIndustry || '').trim(),
      headcount: String(body.headcount || '').trim(),
      operations: Array.isArray(body.operations) ? body.operations : [],
      consent: Boolean(body.consent),
      honeypot: String(body.honeypot || ''),
      time_elapsed_ms: Number(body.timeElapsedMs || 5000),
      userAgent: req.headers['user-agent'] || '',
    });

    if (scriptRes?.status === 'error') {
      return res.status(400).json({ error: scriptRes.message || 'Registration rejected.' });
    }

    await recordActivityEvent({
      tabName: 'User_Registrations',
      eventType: 'registration_started',
      actorId: userId,
      actorType: 'USER',
      targetEntity: 'platform_users',
      targetRecordId: userId,
      outcome: 'SUCCESS',
      correlationId,
      metadata: { email, company, source: 'web_registration' },
      row: [
        '', // populated by Event_ID or auto-generated below
        userId,
        fullName,
        email,
        company,
        new Date().toISOString(),
        'PENDING_VERIFICATION',
        'Pending',
        'VERIFICATION_SENT',
        'web_registration',
      ].map((v, idx) => (idx === 0 ? `REG-${Date.now()}` : v)),
    }).catch(() => {});

    return res.status(200).json({
      status: 'pending_verification',
      verificationToken: scriptRes.verificationToken || `PM-VERIFY-${Date.now()}`,
      email,
      expiresAt: scriptRes.expiresAt,
      message: scriptRes.message || `A 6-digit verification code has been dispatched to ${email}.`,
    });
  }

  if (step === 'verify') {
    const verificationToken = String(body.verificationToken || '').trim();
    const code = String(body.code || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const reg = body.registrationData || {};
    const password = String(reg.password || body.password || '');
    const userId = String(reg.userId || body.userId || '').trim();
    const fullName = String(reg.fullName || body.fullName || '').trim();
    const company = String(reg.company || body.company || '').trim();

    if (!verificationToken || !code || !email || !password || !userId || !fullName) {
      return res.status(400).json({ error: 'Verification token, code, email, userId, fullName, and password are required.' });
    }

    const scriptRes = await callAppsScript({
      action: 'verify_email_code',
      verificationToken,
      code,
      email,
      password,
    });

    if (scriptRes?.status === 'error') {
      return res.status(400).json({ error: scriptRes.message || 'Invalid or expired verification code.' });
    }

    const passwordHash = await hashPasswordSecure(password);
    const nowIso = new Date().toISOString();
    let supabaseSynced = false;

    if (isSupabaseConfigured()) {
      const existing = await sbSelect<any[]>(
        'platform_users',
        `?or=(email.ilike.${encodeURIComponent(email)},user_id.ilike.${encodeURIComponent(userId)})&select=id&limit=1`
      );
      if (existing.ok && Array.isArray(existing.data) && existing.data.length === 0) {
        const ins = await sbInsert('platform_users', {
          user_id: userId,
          email,
          full_name: fullName,
          mobile: reg.mobile ? String(reg.mobile).trim() : null,
          company: company || null,
          country: reg.country ? String(reg.country).trim() : null,
          industry: reg.industry ? String(reg.industry).trim() : null,
          headcount: reg.headcount ? String(reg.headcount).trim() : null,
          role: 'USER',
          account_status: 'Active',
          email_verified: true,
          admin_access: false,
          tools_access: false,
          analytics_access: false,
          password_hash: passwordHash,
          auth_provider: 'supabase',
          created_at: nowIso,
          updated_at: nowIso,
        });
        supabaseSynced = ins.ok;
        if (ins.ok) {
          await sbInsert('application_permissions', {
            user_id: userId,
            admin_access: false,
            tools_access: false,
            analytics_access: false,
            granted_by: 'public_registration',
          });
        }
      } else if (existing.ok && Array.isArray(existing.data) && existing.data.length > 0) {
        supabaseSynced = true;
      }
    }

    await recordActivityEvent({
      tabName: 'User_Registrations',
      eventType: 'registration_completed',
      actorId: userId,
      actorType: 'USER',
      targetEntity: 'platform_users',
      targetRecordId: userId,
      outcome: 'SUCCESS',
      correlationId,
      metadata: { email, company, supabaseSynced, source: 'email_verified' },
      row: [
        `REG-${Date.now()}`,
        userId,
        fullName,
        email,
        company,
        nowIso,
        'VERIFIED',
        'Active',
        supabaseSynced ? 'SAVED_SUPABASE_AND_SHEETS' : 'SAVED_SHEETS',
        'web_registration',
      ],
    }).catch(() => {});

    let sessionCreated = false;
    if (process.env.REDIS_URL) {
      try {
        const sessionId = generateSessionId();
        const jwtId = uuidv4();
        const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();
        const userAgent = String(req.headers['user-agent'] || '');

        await createRedisSession(
          {
            session_id: sessionId,
            user_id: userId,
            jwt_jti: jwtId,
            status: 'ACTIVE',
            created_at: nowIso,
            expires_at: expiresAt,
            last_active: nowIso,
            user_email: email,
            role: 'USER',
            ip_address: clientIp,
            user_agent: userAgent,
          },
          SESSION_TTL_SECONDS
        );

        const accessToken = await signAccessToken({
          userId,
          sessionId,
          jti: jwtId,
          email,
          role: 'USER',
        });
        setAuthCookies(res, accessToken, SESSION_TTL_SECONDS);
        sessionCreated = true;

        logSessionToGoogleSheets({
          sessionId,
          userId,
          jwtId,
          loginTime: nowIso,
          expiresAt,
          lastActive: nowIso,
          status: 'ACTIVE',
        }).catch(() => {});
      } catch (sessErr: any) {
        console.warn('[Register] Non-fatal Redis session creation skipped:', sessErr?.message || sessErr);
      }
    }

    return res.status(200).json({
      success: true,
      supabaseSynced,
      sessionCreated,
      profile: {
        registrationId: scriptRes.registrationId || `PM-REG-${Date.now()}`,
        userId,
        email,
        fullName,
        company,
        role: 'USER',
        accountStatus: 'Active',
        registrationDate: nowIso,
      },
    });
  }

  return res.status(400).json({ error: `Unsupported registration step: ${step}` });
}

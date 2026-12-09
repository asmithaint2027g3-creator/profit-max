import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAppEntitlement } from './_lib/app-entitlements.js';
import { applyCorsHeaders } from './_lib/app-urls.js';
import { validateCsrf } from './_lib/cookies.js';
import { checkRateLimit } from './_lib/rate-limiter.js';
import { isSupabaseConfigured, sbInsert, sbSelect, writeAdminAuditLog } from './_lib/supabase-admin.js';
import { evaluateAnalyticalModel } from './_lib/model-engine/evaluators.js';
import { DISABLED_SPEC_REVIEW_MODELS } from './_lib/model-engine/types.js';
import customerHandler from './_lib/customer-handlers/handler.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.query?.__customer === '1' || (req.url || '').startsWith('/api/customer')) {
    return customerHandler(req, res);
  }
  applyCorsHeaders(req, res, 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const guard = await requireAppEntitlement(req, res, 'analytics');
  if (!guard) return;

  if (req.method === 'GET') {
    if (!isSupabaseConfigured()) {
      return res.status(200).json({ configured: false, runs: [] });
    }
    const runsRes = await sbSelect<any[]>(
      'calculator_runs',
      `?visitor_id=eq.${encodeURIComponent(guard.auth.userId)}&calculator_name=like.model-*&order=created_at.desc&limit=25`
    );
    return res.status(200).json({
      configured: true,
      runs: Array.isArray(runsRes.data) ? runsRes.data : [],
    });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  if (!validateCsrf(req)) {
    return res.status(403).json({ error: 'Invalid or missing CSRF token.', code: 'CSRF_INVALID' });
  }

  const rl = await checkRateLimit(`model_calc:${guard.auth.userId}`, 60, 60);
  if (!rl.allowed) {
    return res.status(429).json({
      error: 'Calculation rate limit exceeded. Please wait before running more calculations.',
      code: 'RATE_LIMITED',
    });
  }

  const { modelNumber, inputs, inputSource } = req.body || {};
  const code = String(modelNumber || '').padStart(2, '0');

  if (!code || !/^\d{2}$/.test(code)) {
    return res.status(400).json({ error: 'Valid two-digit modelNumber (01-25) is required.' });
  }

  if (DISABLED_SPEC_REVIEW_MODELS.has(code)) {
    return res.status(422).json({
      error: 'Specification Review Required — Calculation Disabled',
      code: 'SPECIFICATION_REVIEW_REQUIRED',
      modelNumber: code,
    });
  }

  try {
    const result = evaluateAnalyticalModel(code, (inputs || {}) as Record<string, unknown>);

    if (isSupabaseConfigured()) {
      sbInsert('calculator_runs', {
        visitor_id: guard.auth.userId,
        calculator_name: `model-${code}:${result.modelName}`,
        input_parameters: result.normalizedInputs,
        calculated_results: {
          primaryResult: result.primaryResult,
          supportingKpis: result.supportingKpis,
          calculationVersion: result.calculationVersion,
          inputSource: inputSource || 'manual',
        },
      }).catch(() => {});

      writeAdminAuditLog({
        eventName: 'ANALYTICAL_MODEL_EXECUTED',
        actorUserId: guard.auth.userId,
        targetType: 'analytical_model',
        targetId: `model-${code}`,
        result: 'SUCCESS',
        metadata: {
          modelName: result.modelName,
          calculationVersion: result.calculationVersion,
          inputSource: inputSource || 'manual',
        },
      }).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      result,
    });
  } catch (err: any) {
    return res.status(400).json({
      error: err?.message || 'Invalid model inputs.',
      code: 'MODEL_VALIDATION_ERROR',
    });
  }
}

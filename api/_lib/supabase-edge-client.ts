// ProfitMachines Vercel Serverless Integration - Supabase Edge Client & HMAC Signer
// Workspace: D:\profit-vector--main\api\_lib\supabase-edge-client.ts

import crypto from 'node:crypto';

export interface EdgeInvokeResult<T = any> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
  replayed?: boolean;
}

export function getSupabaseEdgeConfig() {
  const baseUrl = (process.env.SUPABASE_URL || '').trim();
  const apiKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const hmacSecret = (process.env.EDGE_FUNCTION_HMAC_SECRET || '').trim();
  const workerSecret = (process.env.WORKER_SECRET || '').trim();

  if (!baseUrl) {
    throw new Error('Supabase configuration error: SUPABASE_URL is not set or empty in environment.');
  }

  if (!apiKey) {
    throw new Error('Supabase configuration error: SUPABASE_SERVICE_ROLE_KEY is not set or empty in environment.');
  }

  return { baseUrl, apiKey, hmacSecret, workerSecret };
}

export async function invokeEdgeFunction<T = any>(
  operation: string,
  payload: Record<string, any>,
  options: { workerAuth?: boolean } = {}
): Promise<EdgeInvokeResult<T>> {
  try {
    const { baseUrl, apiKey, hmacSecret, workerSecret } = getSupabaseEdgeConfig();
    const endpointUrl = `${baseUrl}/functions/v1/${operation}`;
    const rawBody = JSON.stringify(payload);

    const timestamp = Math.floor(Date.now() / 1000);
    const nonce = crypto.randomUUID();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      apikey: apiKey,
      Authorization: `Bearer ${apiKey}`,
      'X-ProfitMachines-Timestamp': String(timestamp),
      'X-ProfitMachines-Nonce': nonce,
    };

    if (hmacSecret) {
      const signature = crypto
        .createHmac('sha256', hmacSecret)
        .update(`${timestamp}.${nonce}.${rawBody}`)
        .digest('hex');
      headers['X-ProfitMachines-Signature'] = signature;
    }

    if (options.workerAuth && workerSecret) {
      headers['X-Worker-Authorization'] = workerSecret;
    }

    const response = await fetch(endpointUrl, {
      method: 'POST',
      headers,
      body: rawBody,
    });

    const text = await response.text();
    let data: any = {};
    try {
      data = JSON.parse(text);
    } catch {
      data = { rawText: text };
    }

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        error: data.error || `Edge function returned HTTP ${response.status}`,
        data,
      };
    }

    return {
      ok: true,
      status: response.status,
      data,
      replayed: Boolean(data.replayed),
    };
  } catch (err: any) {
    console.error(`[EdgeClient] Invocation error for ${operation}:`, err.message);
    return {
      ok: false,
      status: 500,
      error: `Network error calling edge function: ${err.message}`,
    };
  }
}

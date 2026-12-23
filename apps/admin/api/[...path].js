const PRODUCTION_API_ORIGIN = 'https://profit-max-delta.vercel.app';
const STRIPPED_REQUEST_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'host',
  'content-length',
  // Never allow client-controlled Vercel bypass headers to pass through
  'x-vercel-protection-bypass',
  'x-vercel-set-bypass-cookie',
]);

/**
 * Resolves the upstream Digital Presence API origin for the current runtime environment.
 * Preview deployments require PREVIEW_API_ORIGIN and never fall back to production.
 */
export function resolveApiProxyTarget(env = process.env) {
  const vercelEnv = String(env.VERCEL_ENV || '').trim().toLowerCase();

  if (vercelEnv === 'preview') {
    const raw = String(env.PREVIEW_API_ORIGIN || env.VITE_PREVIEW_API_ORIGIN || '').trim();
    if (!raw) {
      return {
        ok: false,
        status: 500,
        code: 'PREVIEW_BACKEND_NOT_CONFIGURED',
        error: 'Preview API backend is not configured. Set PREVIEW_API_ORIGIN to the Digital Presence Preview URL.',
      };
    }
    let parsed;
    try {
      parsed = new URL(raw);
    } catch {
      return {
        ok: false,
        status: 500,
        code: 'INVALID_PREVIEW_BACKEND_URL',
        error: 'PREVIEW_API_ORIGIN is not a valid URL.',
      };
    }
    if (parsed.origin === PRODUCTION_API_ORIGIN || parsed.hostname === 'profit-max-delta.vercel.app') {
      return {
        ok: false,
        status: 500,
        code: 'PREVIEW_ROUTING_TO_PRODUCTION_BLOCKED',
        error: 'Preview deployment cannot route API requests to the production backend.',
      };
    }
    return { ok: true, targetOrigin: parsed.origin, mode: 'preview' };
  }

  if (vercelEnv === 'production') {
    const raw = String(env.PRODUCTION_API_ORIGIN || env.API_PROXY_TARGET || PRODUCTION_API_ORIGIN).trim();
    const parsed = new URL(raw);
    return { ok: true, targetOrigin: parsed.origin, mode: 'production' };
  }

  const rawDev = String(
    env.PREVIEW_API_ORIGIN || env.VITE_API_ORIGIN || env.API_PROXY_TARGET || 'http://localhost:3000'
  ).trim();
  const parsedDev = new URL(rawDev);
  return { ok: true, targetOrigin: parsedDev.origin, mode: 'development' };
}

async function readRawBody(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body);
  if (req.body && typeof req.body === 'object') return Buffer.from(JSON.stringify(req.body));
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return chunks.length > 0 ? Buffer.concat(chunks) : undefined;
}

export function createApiProxyHandler({ env = process.env, fetchImpl = fetch } = {}) {
  return async function handler(req, res) {
    const resolved = resolveApiProxyTarget(env);
    if (!resolved.ok) {
      return res.status(resolved.status).json({ error: resolved.error, code: resolved.code });
    }

    const reqUrl = String(req.url || '/api');
    const upstreamUrl = `${resolved.targetOrigin}${reqUrl.startsWith('/') ? reqUrl : `/${reqUrl}`}`;

    const forwardHeaders = {};
    for (const [key, value] of Object.entries(req.headers || {})) {
      const lower = key.toLowerCase();
      if (STRIPPED_REQUEST_HEADERS.has(lower) || value === undefined) continue;
      forwardHeaders[lower] = Array.isArray(value) ? value.join(', ') : String(value);
    }

    // Attach server-side Protection Bypass secret ONLY for Preview requests to the intended staging origin
    const bypassSecret = String(
      env.PREVIEW_VERCEL_AUTOMATION_BYPASS_SECRET || env.VERCEL_AUTOMATION_BYPASS_SECRET || ''
    ).trim();
    if (
      resolved.mode === 'preview' &&
      bypassSecret &&
      new URL(upstreamUrl).origin === resolved.targetOrigin
    ) {
      forwardHeaders['x-vercel-protection-bypass'] = bypassSecret;
    }

    const method = String(req.method || 'GET').toUpperCase();
    const body = method === 'GET' || method === 'HEAD' ? undefined : await readRawBody(req);

    try {
      const upstreamRes = await fetchImpl(upstreamUrl, {
        method,
        headers: forwardHeaders,
        body,
        redirect: 'manual',
      });

      const setCookies =
        typeof upstreamRes.headers.getSetCookie === 'function' ? upstreamRes.headers.getSetCookie() : [];
      if (setCookies.length > 0) {
        res.setHeader('Set-Cookie', setCookies);
      }

      for (const headerName of ['content-type', 'content-disposition', 'cache-control', 'location']) {
        const val = upstreamRes.headers.get(headerName);
        if (val) res.setHeader(headerName, val);
      }

      const payload = Buffer.from(await upstreamRes.arrayBuffer());
      return res.status(upstreamRes.status).send(payload);
    } catch (err) {
      return res.status(502).json({
        error: 'Failed to reach upstream API backend.',
        code: 'UPSTREAM_PROXY_ERROR',
        detail: err instanceof Error ? err.message : 'Unknown proxy error',
      });
    }
  };
}

export default createApiProxyHandler();

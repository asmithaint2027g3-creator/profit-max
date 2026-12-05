import type { VercelRequest, VercelResponse } from '@vercel/node';

export type AppClientId = 'digital_presence' | 'admin' | 'tools' | 'analytics';

export const DEFAULT_APP_URLS: Record<AppClientId, string> = {
  digital_presence: (
    process.env.DIGITAL_PRESENCE_URL || 'https://profit-max-delta.vercel.app'
  ).replace(/\/+$/, ''),
  admin: (
    process.env.ADMIN_APP_URL || 'https://profit-max-delta-admin.vercel.app'
  ).replace(/\/+$/, ''),
  tools: (
    process.env.TOOLS_APP_URL || 'https://profit-max-delta-tools.vercel.app'
  ).replace(/\/+$/, ''),
  analytics: (
    process.env.ANALYTICS_APP_URL || 'https://profit-max-delta-analytics.vercel.app'
  ).replace(/\/+$/, ''),
};

export function getAllowedAppOrigins(): Set<string> {
  const envOrigins = (process.env.ALLOWED_APP_ORIGINS || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  return new Set([
    ...Object.values(DEFAULT_APP_URLS),
    ...envOrigins,
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
    'http://localhost:5176',
    'http://127.0.0.1:5173',
  ]);
}

export function isAllowedRedirectUri(redirectUri: string, clientId?: AppClientId): boolean {
  try {
    const parsed = new URL(redirectUri);
    const origin = parsed.origin.replace(/\/+$/, '');
    const allowed = getAllowedAppOrigins();
    if (!allowed.has(origin)) return false;

    if (clientId && DEFAULT_APP_URLS[clientId]) {
      const expectedHost = new URL(DEFAULT_APP_URLS[clientId]).origin;
      // Allow exact configured app origin or localhost during dev
      if (origin !== expectedHost && !origin.startsWith('http://localhost:') && !origin.startsWith('http://127.0.0.1:')) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

export function applyCorsHeaders(req: VercelRequest, res: VercelResponse, methods = 'GET, POST, OPTIONS') {
  const origin = (req.headers.origin || '').replace(/\/+$/, '');
  const allowed = getAllowedAppOrigins();
  if (origin && allowed.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-Token, Authorization');
}

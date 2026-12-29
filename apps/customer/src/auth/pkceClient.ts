export interface CustomerSessionUser {
  userId: string;
  email: string;
  fullName?: string;
  company?: string;
  jobTitle?: string;
  country?: string;
  industry?: string;
  role: string;
  accountStatus: string;
}

export interface CustomerEntitlements {
  adminAccess: boolean;
  toolsAccess: boolean;
  analyticsAccess: boolean;
}

export interface SessionState {
  authenticated: boolean;
  user: CustomerSessionUser | null;
  role: string;
  entitlements: CustomerEntitlements;
  appUrls: Record<string, string>;
}

export const CENTRAL_AUTH_ORIGIN =
  (import.meta as any).env?.VITE_AUTH_ORIGIN || 'https://profit-max-delta.vercel.app';

const PKCE_VERIFIER_KEY = 'pm_customer_pkce_verifier';
const PKCE_STATE_KEY = 'pm_customer_pkce_state';

function toBase64Url(bytes: Uint8Array): string {
  let str = '';
  for (let i = 0; i < bytes.length; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function startPkceLogin(): Promise<void> {
  const randomBytes = new Uint8Array(48);
  crypto.getRandomValues(randomBytes);
  const codeVerifier = toBase64Url(randomBytes);

  const stateBytes = new Uint8Array(16);
  crypto.getRandomValues(stateBytes);
  const state = toBase64Url(stateBytes);

  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codeVerifier));
  const codeChallenge = toBase64Url(new Uint8Array(digest));

  sessionStorage.setItem(PKCE_VERIFIER_KEY, codeVerifier);
  sessionStorage.setItem(PKCE_STATE_KEY, state);

  const redirectUri = `${window.location.origin}/auth/callback`;
  const url = new URL(`${CENTRAL_AUTH_ORIGIN}/sign-in`);
  url.searchParams.set('client_id', 'customer');
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('code_challenge', codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('state', state);

  window.location.href = url.toString();
}

const callbackInFlight = new Map<string, Promise<{ ok: boolean; error?: string }>>();

export async function completePkceCallback(code: string, state: string | null): Promise<{
  ok: boolean;
  error?: string;
}> {
  const cacheKey = `${code}::${state || ''}`;
  const existing = callbackInFlight.get(cacheKey);
  if (existing) {
    return existing;
  }

  const promise = (async () => {
    const expectedState = sessionStorage.getItem(PKCE_STATE_KEY);
    const codeVerifier = sessionStorage.getItem(PKCE_VERIFIER_KEY);

    if (!codeVerifier || !expectedState || state !== expectedState) {
      sessionStorage.removeItem(PKCE_STATE_KEY);
      sessionStorage.removeItem(PKCE_VERIFIER_KEY);
      return { ok: false, error: 'Invalid PKCE state or verifier. Please sign in again.' };
    }

    const res = await fetch('/api/auth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        code,
        codeVerifier,
        redirectUri: `${window.location.origin}/auth/callback`,
        clientId: 'customer',
      }),
    });
    sessionStorage.removeItem(PKCE_STATE_KEY);
    sessionStorage.removeItem(PKCE_VERIFIER_KEY);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: json.error || 'Authorization code exchange failed.' };
    }
    return { ok: true };
  })();

  callbackInFlight.set(cacheKey, promise);
  return promise;
}

export function readCsrfToken(): string {
  const m = document.cookie.match(/(?:^|;\s*)pm_csrf_token=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : '';
}

export async function customerFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers || {});
  if (init.method && init.method !== 'GET' && init.method !== 'HEAD') {
    headers.set('X-CSRF-Token', readCsrfToken());
    if (!headers.has('Content-Type') && typeof init.body === 'string') {
      headers.set('Content-Type', 'application/json');
    }
  }
  return fetch(input, { ...init, headers, credentials: 'include' });
}

export async function fetchSessionState(): Promise<SessionState> {
  const res = await fetch('/api/auth/session', { credentials: 'include' });
  if (!res.ok) {
    return {
      authenticated: false,
      user: null,
      role: 'VIEWER',
      entitlements: { adminAccess: false, toolsAccess: false, analyticsAccess: false },
      appUrls: {},
    };
  }
  const json = await res.json();
  return {
    authenticated: Boolean(json.authenticated),
    user: json.user || null,
    role: json.role || 'VIEWER',
    entitlements: json.entitlements || { adminAccess: false, toolsAccess: false, analyticsAccess: false },
    appUrls: json.appUrls || {},
  };
}

export async function logoutCustomer(): Promise<void> {
  await customerFetch('/api/auth/logout', { method: 'POST' });
  window.location.href = `${CENTRAL_AUTH_ORIGIN}/sign-in?logged_out=1`;
}

export interface AdminSessionUser {
  userId: string;
  email: string;
  role: string;
  accountStatus: string;
}

export interface AdminEntitlements {
  adminAccess: boolean;
  toolsAccess: boolean;
  analyticsAccess: boolean;
}

export interface SessionState {
  authenticated: boolean;
  user: AdminSessionUser | null;
  role: string;
  permissions: string[];
  entitlements: AdminEntitlements;
}

export const CENTRAL_AUTH_ORIGIN =
  (import.meta as any).env?.VITE_AUTH_ORIGIN || 'https://profit-max-delta.vercel.app';

const PKCE_VERIFIER_KEY = 'pm_admin_pkce_verifier';
const PKCE_STATE_KEY = 'pm_admin_pkce_state';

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
  url.searchParams.set('client_id', 'admin');
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('code_challenge', codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('state', state);

  window.location.href = url.toString();
}

export async function completePkceCallback(code: string, state: string | null): Promise<{
  ok: boolean;
  error?: string;
}> {
  const expectedState = sessionStorage.getItem(PKCE_STATE_KEY);
  const codeVerifier = sessionStorage.getItem(PKCE_VERIFIER_KEY);
  sessionStorage.removeItem(PKCE_STATE_KEY);
  sessionStorage.removeItem(PKCE_VERIFIER_KEY);

  if (!codeVerifier || (expectedState && state !== expectedState)) {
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
      clientId: 'admin',
    }),
  });
  const json = await res.json();
  if (!res.ok) {
    return { ok: false, error: json.error || 'Authorization code exchange failed.' };
  }
  return { ok: true };
}

export async function fetchSession(): Promise<SessionState> {
  const res = await fetch('/api/auth/session', { credentials: 'include' });
  if (!res.ok) {
    return {
      authenticated: false,
      user: null,
      role: 'USER',
      permissions: [],
      entitlements: { adminAccess: false, toolsAccess: false, analyticsAccess: false },
    };
  }
  const data = await res.json();
  return {
    authenticated: Boolean(data?.authenticated),
    user: data?.user || null,
    role: String(data?.user?.role || 'USER').toUpperCase(),
    permissions: Array.isArray(data?.permissions) ? data.permissions : [],
    entitlements: data?.entitlements || {
      adminAccess: false,
      toolsAccess: false,
      analyticsAccess: false,
    },
  };
}

export function getCsrfTokenFromCookie(): string | null {
  const match = document.cookie
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith('pm_csrf_token='));
  return match ? decodeURIComponent(match.slice('pm_csrf_token='.length)) : null;
}

export async function adminFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method || 'GET').toUpperCase();
  const headers = new Headers(init.headers || {});
  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    headers.set('Content-Type', 'application/json');
    const csrf = getCsrfTokenFromCookie();
    if (csrf) headers.set('X-CSRF-Token', csrf);
  }
  return fetch(url, { ...init, headers, credentials: 'include' });
}

export async function logoutAdmin(): Promise<void> {
  await adminFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
  window.location.href = CENTRAL_AUTH_ORIGIN;
}

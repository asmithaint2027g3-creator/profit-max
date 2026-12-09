import React, { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useSearchParams } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import {
  CENTRAL_AUTH_ORIGIN,
  completePkceCallback,
  fetchSession,
  logoutAdmin,
  SessionState,
  startPkceLogin,
} from './auth/pkceClient';
import { SuperAdminDashboard } from './components/SuperAdminDashboard';
import { AdminDashboardView } from './components/AdminDashboardView';

function AuthCallback() {
  const [params] = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const code = params.get('code');
    const state = params.get('state');
    if (!code) {
      setError('Missing authorization code.');
      return;
    }
    completePkceCallback(code, state).then((res) => {
      if (res.ok) {
        window.location.replace('/');
      } else {
        sessionStorage.setItem('pm_admin_sso_error', res.error || 'Authentication failed.');
        setError(res.error || 'Authentication failed.');
      }
    });
  }, [params]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 max-w-md w-full text-center space-y-3">
        <h1 className="text-base font-bold">Completing Secure Sign-In...</h1>
        {error ? (
          <>
            <p className="text-xs text-rose-700">{error}</p>
            <button
              type="button"
              onClick={() => startPkceLogin()}
              className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold"
            >
              Return to Central Sign In
            </button>
          </>
        ) : (
          <p className="text-xs text-slate-500">Exchanging PKCE authorization code for an HttpOnly session.</p>
        )}
      </div>
    </div>
  );
}

function AdminRouterRoot() {
  const [session, setSession] = useState<SessionState | null>(null);

  useEffect(() => {
    fetchSession().then((s) => {
      const priorError = sessionStorage.getItem('pm_admin_sso_error');
      if (priorError) {
        sessionStorage.removeItem('pm_admin_sso_error');
      }
      if (!s.authenticated && !priorError) {
        startPkceLogin();
        return;
      }
      setSession(s);
    });
  }, []);

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center text-xs text-slate-500">
        Verifying administrator session...
      </div>
    );
  }

  if (!session.authenticated || !session.user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 max-w-md w-full text-center space-y-4">
          <div className="w-12 h-12 rounded-xl border border-slate-200 bg-white p-1 flex items-center justify-center mx-auto overflow-hidden">
            <img
              src="/brand-icon.png"
              alt="ProfitMachines Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-lg font-bold">ProfitMachines Admin Console</h1>
          <p className="text-xs text-slate-600">
            Sign in with your authorized administrator account via ProfitMachines Central Identity.
          </p>
          <button
            type="button"
            onClick={() => startPkceLogin()}
            className="w-full py-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold"
          >
            Sign In with Central Identity (PKCE)
          </button>
        </div>
      </div>
    );
  }

  if (!session.entitlements.adminAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-white rounded-xl border border-rose-200 p-6 max-w-md w-full text-center space-y-3">
          <ShieldAlert className="w-8 h-8 text-rose-600 mx-auto" />
          <h1 className="text-base font-bold text-rose-900">Administrator Access Denied</h1>
          <p className="text-xs text-slate-600">
            Your account ({session.user.email || session.user.userId}) does not have{' '}
            <code>admin_access</code> permission.
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <a
              href={CENTRAL_AUTH_ORIGIN}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
            >
              Return to Digital Presence
            </a>
            <button
              type="button"
              onClick={logoutAdmin}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (session.role === 'SUPER_ADMIN') {
    return <SuperAdminDashboard user={session.user} />;
  }

  return <AdminDashboardView user={session.user} role={session.role} />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="*" element={<AdminRouterRoot />} />
      </Routes>
    </BrowserRouter>
  );
}

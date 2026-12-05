import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calculator,
  BookOpen,
  Compass,
  ArrowRight,
  UserCheck,
  Building2,
  ShieldCheck,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ResourceDocumentUpload from '../components/documents/ResourceDocumentUpload';

export default function Workspace() {
  const { user, role, entitlements, appUrls } = useAuth();
  const deniedApp = new URLSearchParams(window.location.search).get('denied');

  useEffect(() => {
    document.title = 'Enterprise Workspace | ProfitMachines';
    window.scrollTo(0, 0);
  }, []);

  const authorizedApps = [
    entitlements.adminAccess && {
      name: 'ProfitMachines Admin Console',
      description: 'Super Admin & Administrative governance console.',
      url: `${appUrls.admin || 'https://profit-max-admin.vercel.app'}?sso=1`,
      badge: 'Admin Access',
    },
    entitlements.toolsAccess && {
      name: 'ProfitMachines Tools',
      description: '9 verified Business Calculators and AI Sales Diagnostics.',
      url: `${appUrls.tools || 'https://profit-max-tools.vercel.app'}?sso=1`,
      badge: 'Tools Access',
    },
    entitlements.analyticsAccess && {
      name: 'ProfitMachines Intelligence',
      description: '25 Advanced Revenue & Growth Analytical Models.',
      url: `${appUrls.analytics || 'https://profit-max-analytics.vercel.app'}?sso=1`,
      badge: 'Analytics Access',
    },
  ].filter(Boolean) as Array<{ name: string; description: string; url: string; badge: string }>;

  return (
    <div className="min-h-screen bg-slate-50 text-[#020617] pt-24 pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-semibold uppercase tracking-wider mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Authorized Account Launcher · {role}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#020617]">
              Welcome, {user?.fullName || user?.userId || 'Enterprise Member'}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {user?.email} {user?.company ? `· ${user.company}` : ''}
            </p>
          </div>
        </div>

        {/* Access Denied Notice for Requested Unpermitted Application */}
        {deniedApp && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">
            <strong>Access Denied:</strong> Your account does not currently have assigned{' '}
            <code>{deniedApp === 'tools' ? 'tools_access' : 'analytics_access'}</code> permission. Only your authorized applications are shown below.
          </div>
        )}

        {/* Authorized Applications Launcher */}
        {authorizedApps.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {authorizedApps.map((app) => (
              <a
                key={app.name}
                href={app.url}
                className="bg-white rounded-2xl border border-slate-200 hover:border-[#2563EB] p-6 transition-colors flex flex-col justify-between gap-4"
              >
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold mb-3">
                    {app.badge}
                  </span>
                  <h2 className="text-lg font-bold text-[#020617] mb-1.5">{app.name}</h2>
                  <p className="text-sm text-slate-600">{app.description}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB]">
                  Launch Application <ArrowRight className="w-4 h-4" />
                </span>
              </a>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-amber-200 bg-amber-50/60 p-6 space-y-2">
            <h2 className="text-base font-bold text-[#020617]">Application Access Pending Authorization</h2>
            <p className="text-sm text-slate-700">
              Your account is verified and signed in, but you do not currently have assigned permissions for ProfitMachines Tools, Intelligence, or Admin Console. Please contact your ProfitMachines administrator to request application access.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Link
            to="/sales-calculators"
            className="bg-white rounded-2xl border border-slate-200 hover:border-[#2563EB] p-6 transition-colors flex flex-col justify-between gap-4"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4">
                <Calculator className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-[#020617] mb-1.5">Sales &amp; RevOps Calculators</h2>
              <p className="text-sm text-slate-600">
                Access quantitative margin, CAC payback, and pipeline velocity modeling tools.
              </p>
            </div>
            <span className="text-xs font-semibold text-[#2563EB] inline-flex items-center gap-1">
              Launch Suite <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>

          <Link
            to="/resources-hub/analytics-decision-science#advanced-analytical-models"
            className="bg-white rounded-2xl border border-slate-200 hover:border-[#2563EB] p-6 transition-colors flex flex-col justify-between gap-4"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4">
                <BarChart3 className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-[#020617] mb-1.5">Marketing Debt &amp; 25 Models</h2>
              <p className="text-sm text-slate-600">
                Access the Marketing Debt → Revenue Gap dashboard and all 25 quantitative models.
              </p>
            </div>
            <span className="text-xs font-semibold text-[#2563EB] inline-flex items-center gap-1">
              Open Models <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>

          <Link
            to="/resources-hub/tools-calculators-hub"
            className="bg-white rounded-2xl border border-slate-200 hover:border-[#2563EB] p-6 transition-colors flex flex-col justify-between gap-4"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4">
                <BookOpen className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-[#020617] mb-1.5">9 Business Tools &amp; Calculators</h2>
              <p className="text-sm text-slate-600">
                Run Revenue, Velocity, CAC/LTV, ROI, and readiness diagnostics with document uploads.
              </p>
            </div>
            <span className="text-xs font-semibold text-[#2563EB] inline-flex items-center gap-1">
              Open Tools Hub <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#020617]">My Business Documents</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Private documents uploaded across your Business Tools, Analytical Models, and Dashboards.
            </p>
          </div>
          <ResourceDocumentUpload
            resourceType="dashboard"
            resourceId="marketing-debt-revenue-gap"
            resourceName="Workspace Documents"
            showAllUserDocuments={true}
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center gap-6 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#2563EB]" />
            <span>
              <strong className="text-[#020617]">Account Status:</strong> {user?.accountStatus || 'Active'}
            </span>
          </div>
          {user?.company && (
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#2563EB]" />
              <span>
                <strong className="text-[#020617]">Organization:</strong> {user.company}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

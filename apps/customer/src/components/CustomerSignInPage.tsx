import React, { useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  BarChart3,
  Calculator,
  LayoutDashboard,
  Lock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';

interface CustomerSignInPageProps {
  authError: string | null;
  onSignIn: () => Promise<void>;
  onRetry?: () => void;
}

const FEATURE_HIGHLIGHTS = [
  {
    icon: LayoutDashboard,
    title: 'Executive Overview',
    description: 'Validated business KPIs with full data provenance and period-over-period clarity.',
  },
  {
    icon: Activity,
    title: 'Revenue Intelligence',
    description: 'Five Velocity Metrics and Marketing Debt to Revenue Gap scenario modeling.',
  },
  {
    icon: Calculator,
    title: 'Tools & Diagnostics',
    description: 'All nine interactive revenue, velocity, CAC/LTV, ROI, and maturity diagnostics.',
  },
  {
    icon: BarChart3,
    title: 'Analytics & Decision Science',
    description: 'Enterprise Growth Science models executed on the Common Calculation Engine.',
  },
];

export function CustomerSignInPage({ authError, onSignIn, onRetry }: CustomerSignInPageProps) {
  const [redirecting, setRedirecting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  async function handleContinue() {
    setRedirecting(true);
    setLocalError(null);
    try {
      await onSignIn();
    } catch (err: any) {
      setLocalError(err?.message || 'Unable to initiate ProfitMachines Central Auth.');
      setRedirecting(false);
    }
  }

  const displayError = localError || authError;

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Brand Header */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between border-b border-[#E2E8F0] bg-white px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-1 shadow-xs">
            <img
              src="/brand-icon.png"
              alt="ProfitMachines Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-[#020617]">ProfitMachines</span>
            <span className="ml-2 hidden rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB] sm:inline-block">
              Customer Intelligence
            </span>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F1F5F9] px-3 py-1 text-xs font-medium text-[#0F172A]">
          <Lock className="h-3.5 w-3.5 text-[#2563EB]" />
          <span>PKCE S256 Protected</span>
        </div>
      </header>

      {/* Main Split Enterprise Layout */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-6 py-10">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left Column: Workspace Introduction & 4 Feature Highlights */}
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Enterprise Revenue Intelligence Workspace</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
                Turn Commercial Telemetry Into{' '}
                <span className="text-[#2563EB]">
                  Engineered Growth
                </span>
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-[#64748B] sm:text-base">
                Access your unified ProfitMachines customer workspace for validated executive KPIs, velocity tracking,
                diagnostic calculators, and quantitative decision science.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3.5 pt-2 sm:grid-cols-2">
              {FEATURE_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs transition hover:border-[#2563EB]"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <h2 className="text-sm font-semibold text-[#0F172A]">{item.title}</h2>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#64748B]">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Polished Sign-In Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-7 shadow-sm sm:p-8">
              <div className="mb-6">
                <div className="inline-flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-1 shadow-xs">
                  <img
                    src="/brand-icon.png"
                    alt="ProfitMachines Logo"
                    className="h-full w-full object-contain"
                  />
                </div>
                <h2 className="mt-4 text-2xl font-bold tracking-tight text-[#0F172A]">
                  Welcome to ProfitMachines
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                  Sign in with your authorized customer account to enter your tenant-isolated workspace and calculation
                  engine.
                </p>
              </div>

              {displayError && (
                <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <div className="flex-1">
                      <p className="font-semibold text-rose-900">Authentication Error</p>
                      <p className="mt-0.5 text-rose-700">{displayError}</p>
                      {onRetry && (
                        <button
                          type="button"
                          onClick={onRetry}
                          className="mt-2 inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline"
                        >
                          <RefreshCw className="h-3 w-3" /> Retry session check
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleContinue}
                disabled={redirecting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-3.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {redirecting ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Redirecting to Central Auth...</span>
                  </>
                ) : (
                  <>
                    <span>Continue with Secure Sign In</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <div className="mt-5 flex items-center justify-center gap-2 border-t border-[#E2E8F0] pt-4 text-center text-xs text-[#64748B]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981]" />
                <span>Secure authentication through ProfitMachines Central Auth.</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Subtle Footer */}
      <footer className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-5 text-xs text-slate-500">
        <span>© {new Date().getFullYear()} ProfitMachines. All rights reserved.</span>
        <span>Enterprise Tenant Isolation · HttpOnly &amp; CSRF Protected</span>
      </footer>
    </div>
  );
}

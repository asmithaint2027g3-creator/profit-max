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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Workspace() {
  const { user, role } = useAuth();

  useEffect(() => {
    document.title = 'Enterprise Workspace | ProfitMachines';
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-[#020617] pt-24 pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-semibold uppercase tracking-wider mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Authenticated Workspace · {role}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#020617]">
              Welcome, {user?.fullName || user?.userId || 'Enterprise Member'}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {user?.email} {user?.company ? `· ${user.company}` : ''}
            </p>
          </div>
          <Link
            to="/sales-calculators"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold shrink-0"
          >
            <span>Open Sales Calculators</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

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
            to="/resources-hub"
            className="bg-white rounded-2xl border border-slate-200 hover:border-[#2563EB] p-6 transition-colors flex flex-col justify-between gap-4"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4">
                <BookOpen className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-[#020617] mb-1.5">Resources &amp; Playbooks</h2>
              <p className="text-sm text-slate-600">
                Explore executive frameworks, industry playbooks, and commercial intelligence briefs.
              </p>
            </div>
            <span className="text-xs font-semibold text-[#2563EB] inline-flex items-center gap-1">
              Browse Hub <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>

          <Link
            to="/book-consultation"
            className="bg-white rounded-2xl border border-slate-200 hover:border-[#2563EB] p-6 transition-colors flex flex-col justify-between gap-4"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4">
                <Compass className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-[#020617] mb-1.5">Advisory &amp; Audits</h2>
              <p className="text-sm text-slate-600">
                Schedule a commercial diagnostic or executive architecture review with ProfitMachines.
              </p>
            </div>
            <span className="text-xs font-semibold text-[#2563EB] inline-flex items-center gap-1">
              Book Consultation <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>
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

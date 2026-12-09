import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  Layers,
  Lock,
  Search,
} from 'lucide-react';
import { MATHEMATICAL_MODELS } from '../../../data/advancedAnalyticalToolsData';
import { ANALYTICAL_MODEL_SCHEMAS, ModelUiSchema } from '../../../lib/modelSchemas';

const CUSTOMER_APP_URL =
  (import.meta as any).env?.VITE_CUSTOMER_APP_URL ||
  'https://profit-max-customer.vercel.app';
const ANALYTICS_APP_URL = `${CUSTOMER_APP_URL.replace(/\/+$/, '')}/analytics`;

const CATEGORY_TABS = [
  'All 25 Models',
  'Revenue Intelligence',
  'Pipeline Mathematics',
  'Predictive Revenue',
  'Marketing Mathematics',
  'AI Sales Mathematics',
] as const;

export default function AdvancedAnalyticsOverviewPage() {
  const [selectedCategory, setSelectedCategory] = useState<(typeof CATEGORY_TABS)[number]>('All 25 Models');
  const [statusFilter, setStatusFilter] = useState<'all' | 'enabled' | 'spec_review'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'Advanced Analytics Models (25 Models) | ProfitMachines';
  }, []);

  const modelMetaByNumber = new Map(MATHEMATICAL_MODELS.map((m) => [m.number, m]));

  const combinedModels = ANALYTICAL_MODEL_SCHEMAS.map((schema: ModelUiSchema) => {
    const meta = modelMetaByNumber.get(schema.modelNumber);
    return {
      ...schema,
      businessProblem: meta?.businessProblem || 'Addresses commercial revenue and pipeline visibility gaps.',
      expectedOutput: meta?.whatItMeasures || schema.businessSummary,
      inputLabels: schema.fields.map((f) => f.label),
    };
  });

  const enabledCount = combinedModels.filter((m) => m.enabled).length;
  const specReviewCount = combinedModels.filter((m) => !m.enabled).length;

  const filteredModels = combinedModels.filter((m) => {
    if (selectedCategory !== 'All 25 Models' && m.category !== selectedCategory) return false;
    if (statusFilter === 'enabled' && !m.enabled) return false;
    if (statusFilter === 'spec_review' && m.enabled) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        m.name.toLowerCase().includes(q) ||
        m.modelNumber.includes(q) ||
        m.businessSummary.toLowerCase().includes(q) ||
        m.businessProblem.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-[#020617]">
      {/* Hero */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-semibold">
                <Activity className="w-3.5 h-3.5" />
                ProfitMachines Intelligence Platform
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#020617] leading-tight">
                Advanced Analytics Models for Revenue &amp; Growth Intelligence
              </h1>
              <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
                Explore the complete 25-model commercial decision-science suite—covering revenue velocity, pipeline conversion, Monte Carlo forecasting, customer economics, and marketing attribution. Actual model execution, scenario comparison, and PDF/Excel reporting run in the independent Analytics application.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={ANALYTICS_APP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  Explore All 25 Analytics Models
                  <ExternalLink className="w-4 h-4" />
                </a>
                <Link
                  to="/sign-in"
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors"
                >
                  Sign In for Access
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Compact Platform Inventory Card */}
            <div className="lg:col-span-5">
              <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 shadow-lg space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-blue-400 font-semibold">
                      Analytics Application Overview
                    </div>
                    <div className="text-sm font-bold mt-0.5">profit-max-customer.vercel.app/analytics</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/30 text-[11px] font-semibold">
                    25 Models Total
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-slate-800/70 p-3 border border-slate-700/70">
                    <div className="text-slate-400">Active Server Calculators</div>
                    <div className="text-xl font-bold text-emerald-400 mt-0.5">{enabledCount} Models</div>
                    <div className="text-[11px] text-slate-300 mt-0.5">Dynamic KPIs, Charts &amp; Exports</div>
                  </div>
                  <div className="rounded-lg bg-slate-800/70 p-3 border border-slate-700/70">
                    <div className="text-slate-400">Specification Review</div>
                    <div className="text-xl font-bold text-amber-300 mt-0.5">{specReviewCount} Models</div>
                    <div className="text-[11px] text-slate-300 mt-0.5">Models 12, 19–22, 24, 25 Disabled</div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-blue-400" />
                    Analytics Permission Enforced
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                    <BarChart3 className="w-3.5 h-3.5" />
                    PDF &amp; Excel Reports
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filters & 25-Model Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search models by name, number, or business problem..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: `All (${combinedModels.length})` },
                { id: 'enabled', label: `Enabled (${enabledCount})` },
                { id: 'spec_review', label: `Specification Review (${specReviewCount})` },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id as any)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                    statusFilter === st.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
            {CATEGORY_TABS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredModels.map((model) => (
            <div
              key={model.modelNumber}
              className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between hover:border-blue-300 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-bold text-[#2563EB] bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    MODEL {model.modelNumber}
                  </span>
                  {model.enabled ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3" />
                      Analytics Permission Required
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                      <AlertCircle className="w-3 h-3" />
                      Specification Review Required
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-base font-bold text-[#020617]">{model.name}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{model.businessSummary}</p>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <span className="font-semibold text-slate-800">Business Problem: </span>
                    <span className="text-slate-600">{model.businessProblem}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">Expected Output: </span>
                    <span className="text-slate-600">{model.expectedOutput}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">Input Requirements: </span>
                    <span className="text-slate-600">
                      {model.inputLabels.length > 0
                        ? model.inputLabels.slice(0, 4).join(', ') +
                          (model.inputLabels.length > 4 ? ` (+${model.inputLabels.length - 4} more)` : '')
                        : 'Pending specification review'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                  <Layers className="w-3 h-3" />
                  {model.category}
                </span>
                <a
                  href={ANALYTICS_APP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Explore Model
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[#020617]">
              Execute dynamic models &amp; export executive reports in ProfitMachines Intelligence
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              18 verified server-side models are live for authorized Analytics accounts; 7 models remain visibly flagged for specification review.
            </p>
          </div>
          <a
            href={ANALYTICS_APP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold shrink-0"
          >
            Explore All 25 Analytics Models
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>
    </div>
  );
}

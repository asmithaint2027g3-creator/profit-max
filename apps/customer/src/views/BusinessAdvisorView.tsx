import React, { useState } from 'react';
import { Bot, Send } from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';

const SAMPLE_QUESTIONS = [
  'Why has our revenue growth slowed?',
  'Which part of our sales pipeline is losing opportunities?',
  'What is our customer acquisition cost?',
  'Which business metrics are missing?',
];

export function BusinessAdvisorView({ workspace }: { workspace?: any }) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  async function askAdvisor(qText = question) {
    const trimmed = qText.trim();
    if (!trimmed) return;
    if (workspace?.isDemoMode) {
      const m = workspace?.manualInput?.metrics || {};
      const rev = Number(m.totalRevenue || 0);
      const gm = Number(m.grossMargin || 0);
      const cac = Number(m.cac || 0);
      const ltv = Number(m.ltv || 0);
      const winRate = Number(m.winRate || 0);
      const dq = workspace?.dataQuality?.completenessPct ?? workspace?.dataQuality?.coreKpiCompleteness ?? 100;
      const answer = `[DEMO DATA — ILLUSTRATIVE ONLY] Based on Vihana's ${workspace?.manualInput?.reportingPeriod || 'December 2026'} synthetic dataset: Revenue is ₹${rev.toLocaleString()} (${gm}% gross margin), Win Rate is ${winRate}%, CAC is ₹${cac.toLocaleString()}, LTV is ₹${ltv.toLocaleString()}, and Core KPI completeness is ${dq}%.`;
      setHistory((prev) => [
        {
          question: trimmed,
          answer,
          missingInputs: [],
          confidenceNote: 'Computed from Vihana client-isolated synthetic demo dataset.',
        },
        ...prev,
      ]);
      if (!qText) setQuestion('');
      return;
    }
    setLoading(true);
    try {
      const res = await customerFetch('/api/customer?route=advisor', {
        method: 'POST',
        body: JSON.stringify({ question: trimmed }),
      });
      const json = await res.json();
      if (res.ok && json.advisor) {
        setHistory((prev) => [json.advisor, ...prev]);
        setQuestion('');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-[#2563EB]" />
            <h1 className="text-xl font-semibold text-[#0F172A]">AI Business Advisor</h1>
          </div>
          {workspace?.isDemoMode && (
            <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
              DEMO DATA — ILLUSTRATIVE ONLY
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-[#64748B]">
          Grounded executive assistant: executes calculations strictly through the Common Engine, reports missing
          inputs honestly, and never invents numbers.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {SAMPLE_QUESTIONS.map((sq) => (
            <button
              key={sq}
              onClick={() => askAdvisor(sq)}
              className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-medium text-[#0F172A] hover:border-[#2563EB]"
            >
              {sq}
            </button>
          ))}
        </div>

        <div className="mt-4 flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && askAdvisor()}
            placeholder="Ask about revenue growth, CAC, pipeline velocity, or missing metrics..."
            className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A]"
          />
          <button
            onClick={() => askAdvisor()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Send className="h-4 w-4" /> {loading ? 'Analyzing...' : 'Ask'}
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {history.map((item, idx) => (
          <div key={idx} className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div className="text-xs font-semibold text-[#2563EB]">Q: {item.question}</div>
            <p className="mt-2 text-sm font-medium text-[#0F172A]">{item.answer}</p>
            {item.missingInputs?.length > 0 && (
              <div className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                <strong>Missing Inputs:</strong> {item.missingInputs.join(', ')}
              </div>
            )}
            {item.recommendedNextSteps?.length > 0 && (
              <div className="mt-2 text-xs text-[#64748B]">
                <strong>Recommended Next Steps:</strong> {item.recommendedNextSteps.join(' ')}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

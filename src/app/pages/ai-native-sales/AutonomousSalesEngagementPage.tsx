import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  Mail,
  Globe2,
  MessageSquareText,
  ShieldCheck
} from 'lucide-react';
import { page03AutonomousSalesEngagement } from './data/page03AutonomousSalesEngagement';
import {
  AiSalesCapabilityShowcase,
  useAiSalesHashNavigation
} from './AiSalesCapabilityShowcase';

const LOCALIZED_PREVIEWS: Record<
  'EN' | 'DE' | 'ES' | 'JP',
  {
    langLabel: string;
    subject: string;
    opening: string;
    cta: string;
    culturalNote: string;
  }
> = {
  EN: {
    langLabel: 'English (US/UK)',
    subject: 'Reducing Q3 enterprise deal slippage across EMEA teams',
    opening:
      'Noticed your RevOps team is expanding enterprise coverage in London while consolidating CRM telemetry. Teams at this stage typically lose 18–24% of late-stage pipeline to silent procurement stalls.',
    cta: 'Open to a 15-minute benchmark walkthrough on Thursday?',
    culturalNote: 'Direct value-first executive tone with quantified benchmark hook.'
  },
  DE: {
    langLabel: 'Deutsch (DACH)',
    subject: 'Strukturierte Pipeline-Transparenz für Ihr Enterprise-Team',
    opening:
      'Angesichts Ihres Ausbaus der DACH-Vertriebsorganisation rückt eine verlässliche Forecast-Governance in den Fokus. Gerne teilen wir dokumentierte Erkenntnisse zur Reduzierung von Abschlussverzögerungen.',
    cta: 'Hätten Sie am Donnerstag 15 Minuten für einen fachlichen Austausch?',
    culturalNote: 'Formal Sie-register, structured proof-led framing for DACH buyers.'
  },
  ES: {
    langLabel: 'Español (LATAM / ES)',
    subject: 'Aceleración comercial y visibilidad de cuentas clave',
    opening:
      'Vimos el crecimiento de su equipo comercial regional. Al escalar cuentas enterprise, alinear señales de compra con seguimiento ejecutivo evita pérdidas evitables en cierre.',
    cta: '¿Le parecería útil revisar un caso práctico de 15 minutos esta semana?',
    culturalNote: 'Warm, relationship-oriented executive framing with clear regional context.'
  },
  JP: {
    langLabel: '日本語 (Japan)',
    subject: 'エンタープライズ営業における商談精度と予測管理のご提案',
    opening:
      '貴社のエンタープライズ部門の拡大に伴い、部門間の商談情報連携と意思決定プロセスの可視化が重要になっているかと存じます。実務に即した運用モデルをご共有できれば幸いです。',
    cta: '来週15分ほど、概要をご説明するお時間をいただけますでしょうか。',
    culturalNote: 'Respectful keigo register emphasizing consensus alignment and reliability.'
  }
};

const OBJECTION_TREE = [
  {
    id: 'budget',
    objection: '"Budget is frozen until next quarter"',
    buyerSignal: 'Timing / Cash-flow constraint, not lack of need',
    aiResponse:
      'Acknowledge freeze and pivot to a zero-capex diagnostic quantifying hidden pipeline leakage so the business case is ready before next-quarter budget lock.',
    humanRule: 'Route to AE if CFO or VP Finance is CC’d on thread.'
  },
  {
    id: 'competitor',
    objection: '"We already use a point engagement tool"',
    buyerSignal: 'Tool overlap concern',
    aiResponse:
      'Clarify that ProfitMachines orchestrates intelligence, pricing governance, and multi-thread timing above existing sequencers rather than replacing email delivery.',
    humanRule: 'Escalate to Solutions Architect for stack audit offer.'
  },
  {
    id: 'priority',
    objection: '"Not a priority right now"',
    buyerSignal: 'Missing urgency trigger',
    aiResponse:
      'Pause cadence for 21 days and re-engage only when a verified hiring, leadership, or expansion trigger changes the account context.',
    humanRule: 'Automatic cool-down guardrail prevents spam fatigue.'
  },
  {
    id: 'security',
    objection: '"Need security & data compliance review first"',
    buyerSignal: 'Late-stage / Technical evaluation signal',
    aiResponse:
      'Deliver SOC-aligned architecture brief, PII handling summary, and human-in-the-loop approval documentation immediately.',
    humanRule: 'Immediate alert to Account Executive & Security Lead.'
  }
];

export default function AutonomousSalesEngagementPage() {
  const data = page03AutonomousSalesEngagement;
  const { activeCapId, setActiveCapId } = useAiSalesHashNavigation(data);
  const selected = data.subSubmenus.find((s) => s.id === activeCapId) || data.subSubmenus[0];

  const [previewLang, setPreviewLang] = useState<'EN' | 'DE' | 'ES' | 'JP'>('EN');
  const [activeObjId, setActiveObjId] = useState<string>(OBJECTION_TREE[0].id);
  const activePreview = LOCALIZED_PREVIEWS[previewLang];
  const activeObjection =
    OBJECTION_TREE.find((o) => o.id === activeObjId) || OBJECTION_TREE[0];

  return (
    <div className="bg-white text-[#0F172A] font-sans">
      {/* 1. HERO: 50/50 Interactive Buyer Conversation Studio */}
      <section className="bg-[#0F172A] text-white pt-20 pb-10 sm:pt-24 sm:pb-12 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-5">
            <Link to="/ai-native-sales" className="hover:text-white">
              AI-Native Sales
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#10B981] font-semibold">{data.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Studio Copy */}
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[#10B981] font-mono text-xs font-bold uppercase tracking-widest mb-4">
                <Mail className="w-3.5 h-3.5" />
                <span>Intelligent Buyer Conversation Studio</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight font-heading mb-4 leading-[1.12]">
                {data.heroHeadline}
              </h1>
              <p className="text-base text-slate-300 mb-6 leading-relaxed">
                {data.heroSupporting}
              </p>
              <div className="flex flex-wrap gap-3 mb-6">
                <a
                  href="#engagement-studio"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-[#020617] text-sm font-bold"
                >
                  <span>Open Conversation Rail</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#020617] hover:bg-slate-900 text-white border border-slate-700 text-sm font-bold"
                >
                  <span>Book Consultation</span>
                </Link>
              </div>
              <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#020617]">
                <img
                  src="/images/offerings/demand-engineering.jpg"
                  alt="Personalized sales engagement and buyer conversation studio"
                  className="w-full h-36 object-cover opacity-90"
                />
              </div>
            </div>

            {/* Right Interactive Live Message & Localization Previewer */}
            <div className="lg:col-span-7 rounded-2xl bg-[#020617] border border-slate-800 p-5 shadow-2xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#10B981]">
                  <Globe2 className="w-4 h-4" />
                  <span>Live Context &amp; Localization Preview</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {(['EN', 'DE', 'ES', 'JP'] as const).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setPreviewLang(lang)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer ${
                        previewLang === lang
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-[#0F172A] text-slate-400 hover:text-white border border-slate-800'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#0F172A] border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>Region Profile: {activePreview.langLabel}</span>
                  <span className="text-[#10B981]">Signal-Triggered Draft</span>
                </div>
                <div className="text-xs font-bold text-blue-300 border-b border-slate-800 pb-2">
                  Subject: {activePreview.subject}
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">{activePreview.opening}</p>
                <p className="text-xs font-semibold text-[#10B981]">{activePreview.cta}</p>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-200">
                <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Tone &amp; Guardrail Note:</strong>{' '}
                  {activePreview.culturalNote}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE OBJECTION DECISION TREE */}
      <section className="py-8 sm:py-10 bg-slate-50 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
            <div>
              <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1 flex items-center gap-1.5">
                <MessageSquareText className="w-3.5 h-3.5" />
                <span>Interactive Objection Decision Tree</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#020617] font-heading">
                How AI Handles Buyer Friction &amp; Knows When to Escalate
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 space-y-2">
              {OBJECTION_TREE.map((item) => {
                const isSelected = item.id === activeObjection.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveObjId(item.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#020617] text-white border-[#020617] shadow-sm'
                        : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                    }`}
                  >
                    <div className="text-xs font-bold">{item.objection}</div>
                    <div
                      className={`text-[11px] mt-1 ${
                        isSelected ? 'text-[#10B981]' : 'text-slate-500'
                      }`}
                    >
                      Signal: {item.buyerSignal}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="lg:col-span-7 p-6 rounded-2xl bg-white border border-[#E2E8F0] space-y-4">
              <div>
                <div className="text-[11px] font-mono font-bold uppercase text-[#2563EB] mb-1">
                  Recommended Contextual Reply
                </div>
                <div className="text-base font-extrabold text-[#020617] mb-2">
                  {activeObjection.objection}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {activeObjection.aiResponse}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-[#E2E8F0]">
                  <div className="text-[10px] font-mono font-bold uppercase text-slate-500">
                    Buyer Signal
                  </div>
                  <div className="font-semibold text-[#020617] mt-0.5">{activeObjection.buyerSignal}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-[#E2E8F0]">
                  <div className="text-[10px] font-mono font-bold uppercase text-slate-500">
                    CRM Context Check
                  </div>
                  <div className="font-semibold text-[#020617] mt-0.5">Stage &amp; Thread Verified</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-[#E2E8F0]">
                  <div className="text-[10px] font-mono font-bold uppercase text-slate-500">
                    Cadence Guardrail
                  </div>
                  <div className="font-semibold text-[#020617] mt-0.5">Anti-Spam Cooldown Active</div>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950">
                <span className="font-mono font-bold uppercase text-emerald-700 mr-2">
                  Human Escalation Rule:
                </span>
                {activeObjection.humanRule}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. CONVERSATION RAIL (8 CAPABILITY ACCORDION) */}
      <section id="engagement-studio" className="py-10 sm:py-12 bg-white border-b border-[#E2E8F0] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-6">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              Conversation Rail · 8 Engagement Capabilities
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#020617] font-heading">
              Relevant, Timely Communication Across Every Buyer Touchpoint
            </h2>
          </div>

          <div className="space-y-3">
            {data.subSubmenus.map((cap, idx) => {
              const isOpen = cap.id === selected.id;
              return (
                <div
                  key={cap.id}
                  id={cap.id}
                  className={`rounded-2xl border transition-all scroll-mt-28 ${
                    isOpen ? 'border-[#2563EB] bg-white shadow-sm' : 'border-[#E2E8F0] bg-slate-50/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveCapId(cap.id)}
                    aria-expanded={isOpen}
                    className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase text-emerald-700">
                        0{idx + 1} · {cap.badge}
                      </span>
                      <h3 className="text-base font-extrabold text-[#020617] font-heading">
                        {cap.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">{cap.description}</p>
                    </div>
                    <span className="text-xs font-mono font-bold text-[#2563EB] shrink-0">
                      {isOpen ? 'Active' : 'Inspect'}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-5 pt-2 border-t border-[#E2E8F0]">
                      <AiSalesCapabilityShowcase
                        cap={cap}
                        pattern="conversation-studio"
                        allCaps={data.subSubmenus}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. CONSULTATION CTA */}
      <section className="py-10 bg-slate-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-extrabold text-[#020617] font-heading">
              Replace generic templates with buyer-aware engagement.
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Review our multi-channel cadence governance and multilingual personalization architecture.
            </p>
          </div>
          <Link
            to="/book-consultation"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold shrink-0"
          >
            <span>Book Engagement Review</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

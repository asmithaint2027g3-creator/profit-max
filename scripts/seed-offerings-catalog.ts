import fs from 'node:fs';
import {
  BUSINESS_MODELS,
  CORE_ARCH_FLOW,
  ECOSYSTEM_STAGES,
  EIGHT_OFFERINGS,
  EXECUTION_STAGES,
  EXECUTIVE_KPI_AREAS,
  GROWTH_CHALLENGES,
} from '../src/data/offerings/offeringsMainData';

function loadEnv() {
  for (const file of ['.env', '.env.local']) {
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && !process.env[m[1]]) {
        process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
      }
    }
  }
}

loadEnv();

const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SERVICE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

async function upsert<T = any>(
  table: string,
  rows: Record<string, any>[],
  onConflict: string
): Promise<T[]> {
  if (rows.length === 0) return [];
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`,
    {
      method: 'POST',
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify(rows),
    }
  );
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Upsert ${table} failed (${res.status}): ${text}`);
  }
  return text ? (JSON.parse(text) as T[]) : [];
}

const ICON_NAME_MAP: Record<string, string> = {
  'profit-pool-discovery': 'Search',
  'demand-engineering': 'Zap',
  'sales-acceleration': 'TrendingUp',
  'revenue-operations': 'Workflow',
  'customer-growth': 'HeartPulse',
  'gtm-transformation': 'Compass',
  'growth-intelligence': 'Eye',
  'ai-trust-governance': 'ShieldCheck',
};

export async function seedOfferingsCatalog() {
  // 1. Seed 8 Offerings
  const offeringRows = EIGHT_OFFERINGS.map((off) => ({
    offering_code: `OFF-${off.num}`,
    offering_name: off.title,
    offering_description: off.problemSummary,
    value_proposition: off.question,
    slug: off.id,
    display_order: Number(off.num),
    offering_status: 'PUBLISHED',
    positioning_json: {
      question: off.question,
      problemSummary: off.problemSummary,
      focusAreas: off.focusAreas,
    },
    delivery_model_json: {
      layoutVariant: off.layoutVariant,
      path: off.path,
    },
    offering_metadata_json: {
      num: off.num,
      id: off.id,
      path: off.path,
      iconName: ICON_NAME_MAP[off.id] || 'Layers',
      imageSrc: off.imageSrc,
      imageAlt: off.imageAlt,
      focusAreas: off.focusAreas,
      layoutVariant: off.layoutVariant,
    },
    is_active: true,
  }));

  const insertedOfferings = await upsert<any>('offering', offeringRows, 'offering_code');
  const offeringIdBySlug = new Map<string, number>();
  for (const row of insertedOfferings) {
    offeringIdBySlug.set(row.slug, row.offering_id);
  }

  // 2. Seed Capabilities (24 items across 8 offerings)
  const capabilityRows: Record<string, any>[] = [];
  const capMeta: { offeringSlug: string; code: string; isPrimary: boolean }[] = [];

  for (const off of EIGHT_OFFERINGS) {
    off.capabilities.forEach((cap, idx) => {
      const code = `CAP-${off.num}-${String(idx + 1).padStart(2, '0')}`;
      capabilityRows.push({
        capability_code: code,
        capability_name: cap.label,
        capability_description: `${off.title}: ${cap.label}`,
        capability_status: 'ACTIVE',
        capability_metadata_json: {
          label: cap.label,
          path: cap.path,
          offeringSlug: off.id,
        },
        is_active: true,
      });
      capMeta.push({ offeringSlug: off.id, code, isPrimary: idx === 0 });
    });
  }

  const insertedCaps = await upsert<any>('capability', capabilityRows, 'capability_code');
  const capIdByCode = new Map<string, number>();
  for (const row of insertedCaps) {
    capIdByCode.set(row.capability_code, row.capability_id);
  }

  // 3. Seed offering_capability bridges
  const offCapRows = capMeta
    .map((m) => ({
      offering_id: offeringIdBySlug.get(m.offeringSlug),
      capability_id: capIdByCode.get(m.code),
      is_primary: m.isPrimary,
      is_active: true,
    }))
    .filter((r) => r.offering_id && r.capability_id);

  await upsert('offering_capability', offCapRows, 'offering_id,capability_id');

  // 4. Seed Programs (5 ecosystem stages)
  const programRows = ECOSYSTEM_STAGES.map((st) => ({
    program_code: `PRG-${st.step}`,
    program_name: `${st.stage}: ${st.offering}`,
    program_description: st.summary,
    program_type: st.stage,
    program_status: 'ACTIVE',
    program_metadata_json: {
      step: st.step,
      stage: st.stage,
      offering: st.offering,
      path: st.path,
    },
    is_active: true,
  }));
  const insertedPrograms = await upsert<any>('program', programRows, 'program_code');

  // Link primary capability of first 5 offerings to corresponding program
  const capProgRows = insertedPrograms
    .map((prg, idx) => {
      const capCode = `CAP-0${idx + 1}-01`;
      const capability_id = capIdByCode.get(capCode);
      return capability_id ? { capability_id, program_id: prg.program_id, is_active: true } : null;
    })
    .filter(Boolean) as Record<string, any>[];
  await upsert('capability_program', capProgRows, 'capability_id,program_id');

  // 5. Seed Services (5 execution stages)
  const serviceRows = EXECUTION_STAGES.map((st) => ({
    service_code: `SVC-${st.num}`,
    service_name: st.title,
    service_description: st.detail,
    service_type: st.short,
    service_status: 'ACTIVE',
    service_metadata_json: {
      num: st.num,
      short: st.short,
      detail: st.detail,
    },
    is_active: true,
  }));
  const insertedServices = await upsert<any>('service', serviceRows, 'service_code');

  const progSvcRows = insertedPrograms.map((prg, idx) => ({
    program_id: prg.program_id,
    service_id: insertedServices[idx].service_id,
    is_active: true,
  }));
  await upsert('program_service', progSvcRows, 'program_id,service_id');

  // 6. Seed Industries (6 business models)
  const industryRows = BUSINESS_MODELS.map((bm, idx) => ({
    industry_code: `IND-${String(idx + 1).padStart(2, '0')}`,
    industry_name: bm.title,
    industry_description: bm.focus,
    industry_metadata_json: {
      path: bm.path,
    },
    is_active: true,
  }));
  const insertedIndustries = await upsert<any>('industry', industryRows, 'industry_code');

  const offIndRows: Record<string, any>[] = [];
  for (const off of insertedOfferings) {
    for (const ind of insertedIndustries) {
      offIndRows.push({
        offering_id: off.offering_id,
        industry_id: ind.industry_id,
        is_active: true,
      });
    }
  }
  await upsert('offering_industry', offIndRows, 'offering_id,industry_id');

  // 7. Seed Outcomes (5 core arch flow outcomes)
  const outcomeRows = CORE_ARCH_FLOW.map((flow) => ({
    outcome_code: `OUT-${flow.num}`,
    outcome_name: flow.role,
    outcome_description: `${flow.title} — ${flow.role}`,
    outcome_type: 'Revenue Architecture',
    outcome_status: 'ACTIVE',
    outcome_metadata_json: {
      num: flow.num,
      title: flow.title,
      path: flow.path,
    },
    is_active: true,
  }));
  const insertedOutcomes = await upsert<any>('outcome', outcomeRows, 'outcome_code');

  // 8. Seed KPIs (4 executive KPI areas)
  const kpiRows = EXECUTIVE_KPI_AREAS.map((k, idx) => ({
    kpi_code: `KPI-${String(idx + 1).padStart(2, '0')}`,
    kpi_name: k.name,
    kpi_description: k.description,
    unit_of_measure: k.value.includes('%') ? 'percent' : 'months',
    performance_direction: k.name.includes('Variance') || k.name.includes('Payback') ? 'LOWER' : 'HIGHER',
    kpi_metadata_json: {
      code: k.code,
      value: k.value,
      label: k.label,
      cardBg: k.cardBg,
      cardBorder: k.cardBorder,
      valueColor: k.valueColor,
      badgeClasses: k.badgeClasses,
      accentBar: k.accentBar,
      barPct: k.barPct,
    },
    is_active: true,
  }));
  const insertedKpis = await upsert<any>('kpi', kpiRows, 'kpi_code');

  const outcomeKpiRows = insertedKpis.map((k, idx) => ({
    outcome_id: insertedOutcomes[idx % insertedOutcomes.length].outcome_id,
    kpi_id: k.kpi_id,
    is_active: true,
  }));
  await upsert('outcome_kpi', outcomeKpiRows, 'outcome_id,kpi_id');

  // 9. Seed Use Cases (6 growth challenges)
  const useCaseRows = GROWTH_CHALLENGES.map((ch, idx) => ({
    use_case_code: `UC-${String(idx + 1).padStart(2, '0')}`,
    use_case_name: ch.label,
    business_problem: ch.issue,
    proposed_solution: ch.whyMatters,
    expected_outcome: ch.linkedOffering,
    use_case_status: 'ACTIVE',
    use_case_metadata_json: {
      id: ch.id,
      linkedOffering: ch.linkedOffering,
      linkedPath: ch.linkedPath,
    },
    is_active: true,
  }));
  const insertedUseCases = await upsert<any>('use_case', useCaseRows, 'use_case_code');

  const svcUcRows = insertedUseCases.map((uc, idx) => ({
    service_id: insertedServices[idx % insertedServices.length].service_id,
    use_case_id: uc.use_case_id,
    is_active: true,
  }));
  await upsert('service_use_case', svcUcRows, 'service_id,use_case_id');

  const summary = {
    offering: insertedOfferings.length,
    capability: insertedCaps.length,
    offering_capability: offCapRows.length,
    program: insertedPrograms.length,
    capability_program: capProgRows.length,
    service: insertedServices.length,
    program_service: progSvcRows.length,
    industry: insertedIndustries.length,
    offering_industry: offIndRows.length,
    outcome: insertedOutcomes.length,
    kpi: insertedKpis.length,
    outcome_kpi: outcomeKpiRows.length,
    use_case: insertedUseCases.length,
    service_use_case: svcUcRows.length,
  };

  console.log('Seeded Offerings Catalog:', JSON.stringify(summary, null, 2));
  return summary;
}

seedOfferingsCatalog().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

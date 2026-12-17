export interface CohortRetentionCell {
  cohortMonth: string; // YYYY-MM
  monthOffset: number; // 0, 1, 2, ...
  cohortSize: number;
  retainedCount: number;
  churnedCount: number;
  retentionPct: number;
  matchIds: string[];
}

export interface CohortRetentionResult {
  hasTrueCohortData: boolean;
  cohortsCount: number;
  totalTrackedCustomers: number;
  month1RetentionPct: number | null;
  month3RetentionPct: number | null;
  cells: CohortRetentionCell[];
  missingReason: string | null;
}

function monthDiff(fromYm: string, toYm: string): number {
  const [fy, fm] = fromYm.split('-').map(Number);
  const [ty, tm] = toYm.split('-').map(Number);
  if (!Number.isFinite(fy) || !Number.isFinite(fm) || !Number.isFinite(ty) || !Number.isFinite(tm)) return -1;
  return (ty - fy) * 12 + (tm - fm);
}

function parseYm(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const m = raw.trim().match(/^(\d{4})-(\d{2})/);
  return m ? `${m[1]}-${m[2]}` : null;
}

export function computeSignupCohortRetention(
  entities: any[],
  now = new Date(),
  maxOffsets = 6
): CohortRetentionResult {
  const customerRows = (entities || []).filter(
    (e) =>
      e?.payload?.is_deleted !== true &&
      (e?.entityType === 'customers' || e?.entityType === 'accounts' || e?.entityType === 'retention_renewals')
  );

  const valid = customerRows
    .map((e) => {
      const p = e.payload || {};
      const signupYm = parseYm(p.signup_date || p.subscription_start_date);
      if (!signupYm) return null;
      const churnYm = parseYm(p.churn_date || p.subscription_end_date);
      return {
        id: String(e.providerRecordId || e.id || ''),
        signupYm,
        churnYm,
      };
    })
    .filter((x): x is { id: string; signupYm: string; churnYm: string | null } => Boolean(x));

  if (valid.length === 0) {
    return {
      hasTrueCohortData: false,
      cohortsCount: 0,
      totalTrackedCustomers: 0,
      month1RetentionPct: null,
      month3RetentionPct: null,
      cells: [],
      missingReason:
        'True signup-month cohort retention requires customer records with signup_date (or subscription_start_date) and optional churn_date.',
    };
  }

  const nowYm = now.toISOString().slice(0, 7);
  const byCohort = new Map<string, typeof valid>();
  for (const row of valid) {
    const list = byCohort.get(row.signupYm) || [];
    list.push(row);
    byCohort.set(row.signupYm, list);
  }

  const sortedCohorts = Array.from(byCohort.keys()).sort();
  const cells: CohortRetentionCell[] = [];
  const m1Rates: number[] = [];
  const m3Rates: number[] = [];

  for (const cohortMonth of sortedCohorts) {
    const members = byCohort.get(cohortMonth)!;
    const cohortSize = members.length;
    const maxPossible = Math.min(maxOffsets, Math.max(0, monthDiff(cohortMonth, nowYm)));

    for (let offset = 0; offset <= maxPossible; offset++) {
      const retainedMembers = members.filter((m) => {
        if (!m.churnYm) return true;
        const churnOffset = monthDiff(cohortMonth, m.churnYm);
        return churnOffset > offset;
      });
      const retainedCount = retainedMembers.length;
      const churnedCount = cohortSize - retainedCount;
      const retentionPct = Number(((retainedCount / cohortSize) * 100).toFixed(1));
      cells.push({
        cohortMonth,
        monthOffset: offset,
        cohortSize,
        retainedCount,
        churnedCount,
        retentionPct,
        matchIds: retainedMembers.map((m) => m.id).filter(Boolean),
      });
      if (offset === 1) m1Rates.push(retentionPct);
      if (offset === 3) m3Rates.push(retentionPct);
    }
  }

  return {
    hasTrueCohortData: true,
    cohortsCount: sortedCohorts.length,
    totalTrackedCustomers: valid.length,
    month1RetentionPct:
      m1Rates.length > 0 ? Number((m1Rates.reduce((a, b) => a + b, 0) / m1Rates.length).toFixed(1)) : null,
    month3RetentionPct:
      m3Rates.length > 0 ? Number((m3Rates.reduce((a, b) => a + b, 0) / m3Rates.length).toFixed(1)) : null,
    cells,
    missingReason: null,
  };
}

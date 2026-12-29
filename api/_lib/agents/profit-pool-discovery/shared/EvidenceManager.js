export const FACT_TYPES = Object.freeze({
  VERIFIED_FACT: 'VERIFIED_FACT',
  AI_INTERPRETATION: 'AI_INTERPRETATION',
  EXPLICIT_ASSUMPTION: 'EXPLICIT_ASSUMPTION',
  CALCULATED_VALUE: 'CALCULATED_VALUE',
  UNAVAILABLE: 'UNAVAILABLE',
});

/**
 * Tracks evidence, provenance, assumptions, and missing data for an agent or activity execution.
 */
export function createEvidenceManager() {
  const evidence = [];
  const assumptions = [];
  const missingData = [];

  return {
    addEvidence({
      source,
      sourceUrl = null,
      retrievedAt = new Date().toISOString(),
      excerpt = null,
      factType = FACT_TYPES.VERIFIED_FACT,
      confidence = null,
      activityId = null,
    }) {
      if (!source || typeof source !== 'string') {
        throw new Error('Evidence entry requires a source.');
      }
      if (!Object.values(FACT_TYPES).includes(factType)) {
        throw new Error(`Invalid factType: ${factType}`);
      }
      const item = {
        source,
        sourceUrl,
        retrievedAt,
        excerpt,
        factType,
        confidence,
        activityId,
      };
      evidence.push(item);
      return item;
    },

    addAssumption({ statement, basis = null, activityId = null }) {
      if (!statement || typeof statement !== 'string') {
        throw new Error('Assumption requires a statement.');
      }
      const item = { statement, basis, factType: FACT_TYPES.EXPLICIT_ASSUMPTION, activityId };
      assumptions.push(item);
      return item;
    },

    addMissingData({ field, reason, activityId = null }) {
      const item = { field, reason, factType: FACT_TYPES.UNAVAILABLE, activityId };
      missingData.push(item);
      return item;
    },

    getSummary() {
      return {
        evidence: [...evidence],
        assumptions: [...assumptions],
        missingData: [...missingData],
      };
    },
  };
}

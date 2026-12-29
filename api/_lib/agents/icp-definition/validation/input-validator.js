/**
 * Validates Agent 03 input: requires authenticated tenantId, validated CompanyProfile (Agent 01),
 * and validated MarketOpportunityReport (Agent 02).
 */
export function validateIcpDefinitionInput(input) {
  if (!input?.tenantId || typeof input.tenantId !== 'string' || !input.tenantId.trim()) {
    return {
      ok: false,
      errorCode: 'UNAUTHORIZED_TENANT',
      errorMessage: 'Authenticated tenant context is required.',
    };
  }

  const cp = input.companyProfile;
  if (!cp || typeof cp !== 'object' || Array.isArray(cp) || cp.agent_id !== 'company_profile_extraction') {
    return {
      ok: false,
      errorCode: 'INVALID_INPUT',
      errorMessage: 'A valid CompanyProfile object from Agent 01 is required.',
    };
  }

  const mor = input.marketOpportunityReport;
  if (
    !mor ||
    typeof mor !== 'object' ||
    Array.isArray(mor) ||
    mor.agent_id !== 'market_opportunity_analysis' ||
    !Array.isArray(mor.identified_opportunities) ||
    mor.identified_opportunities.length === 0
  ) {
    return {
      ok: false,
      errorCode: 'INVALID_INPUT',
      errorMessage: 'A valid MarketOpportunityReport with identified_opportunities from Agent 02 is required.',
    };
  }

  return {
    ok: true,
    tenantId: input.tenantId.trim(),
    companyProfile: cp,
    marketOpportunityReport: mor,
  };
}

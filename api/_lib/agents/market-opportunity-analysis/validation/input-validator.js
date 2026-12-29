/**
 * Validates Agent 02 input: must receive a valid CompanyProfile from Agent 01
 * and an authenticated tenantId.
 */
export function validateMarketOpportunityInput(input) {
  if (!input?.tenantId || typeof input.tenantId !== 'string' || !input.tenantId.trim()) {
    return {
      ok: false,
      errorCode: 'UNAUTHORIZED_TENANT',
      errorMessage: 'Authenticated tenant context is required.',
    };
  }

  const cp = input.companyProfile;
  if (!cp || typeof cp !== 'object' || Array.isArray(cp)) {
    return {
      ok: false,
      errorCode: 'INVALID_INPUT',
      errorMessage: 'A valid CompanyProfile object from Agent 01 is required.',
    };
  }

  if (cp.agent_id !== 'company_profile_extraction') {
    return {
      ok: false,
      errorCode: 'INVALID_INPUT',
      errorMessage: 'companyProfile.agent_id must be "company_profile_extraction".',
    };
  }

  const hasAnyCompanyContext = Boolean(
    cp.company_name ||
      cp.industry ||
      cp.business_description ||
      (Array.isArray(cp.products_and_services) && cp.products_and_services.length > 0)
  );
  if (!hasAnyCompanyContext) {
    return {
      ok: false,
      errorCode: 'INVALID_INPUT',
      errorMessage: 'CompanyProfile lacks minimum company context (name, industry, description, or products).',
    };
  }

  const marketEvidence = Array.isArray(input.marketEvidence)
    ? input.marketEvidence.filter(
        (ev) => ev && typeof ev === 'object' && typeof ev.page_url === 'string' && typeof ev.excerpt === 'string'
      )
    : [];

  return {
    ok: true,
    tenantId: input.tenantId.trim(),
    companyProfile: cp,
    marketEvidence,
    hasExternalMarketEvidence: marketEvidence.length > 0,
  };
}

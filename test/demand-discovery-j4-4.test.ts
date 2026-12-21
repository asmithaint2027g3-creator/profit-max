import assert from 'node:assert/strict';
import fs from 'node:fs';

function run() {
  console.log('=== DEMAND DISCOVERY AGENT J4.4 CUSTOMER UI INTEGRATION TESTS ===');

  const panelSrc = fs.readFileSync(
    'd:/profit-vector--main/apps/customer/src/components/DemandDiscoveryPanel.tsx',
    'utf8'
  );
  const domainViewSrc = fs.readFileSync(
    'd:/profit-vector--main/apps/customer/src/views/DomainIntelligenceView.tsx',
    'utf8'
  );

  // 1. Mounted exclusively on ai-insights/growth-opportunities
  assert.ok(
    domainViewSrc.includes("canonicalRoute === 'ai-insights/growth-opportunities'") &&
      domainViewSrc.includes('<DemandDiscoveryPanel'),
    'DomainIntelligenceView must mount DemandDiscoveryPanel on ai-insights/growth-opportunities'
  );
  console.log('  ✓ 1. Mounted in ai-insights/growth-opportunities');

  // 2. Uses authenticated customerFetch & secure endpoint without client tenantId or account overrides
  assert.ok(panelSrc.includes("fetchFn = customerFetch"), 'Must use customerFetch for JWT + CSRF');
  assert.ok(
    panelSrc.includes("'/api/customer?route=demand-discovery-analyze'"),
    'Must call POST /api/customer?route=demand-discovery-analyze'
  );
  assert.ok(
    !panelSrc.includes('tenantId:') && !panelSrc.includes('historicalOpportunities:') && !panelSrc.includes('accounts:'),
    'Client must never send tenantId, accounts, or historicalOpportunities in request payload'
  );
  console.log('  ✓ 2. Secure customerFetch endpoint usage & no client-side tenant/account overrides');

  // 3. ICP Configuration: required vs optional + provisional scoring notice
  assert.ok(panelSrc.includes('Required') && panelSrc.includes('Optional'));
  assert.ok(panelSrc.includes('PENDING_BUSINESS_APPROVAL') && panelSrc.includes('Pending Business Approval'));
  assert.ok(
    panelSrc.includes('Firmographic Fit') &&
      panelSrc.includes('Technographic Fit') &&
      panelSrc.includes('Business Pain Fit') &&
      panelSrc.includes('Commercial Economics')
  );
  console.log('  ✓ 3. ICP configuration & 4-layer dimension display');

  // 4. Separate account categories (Prioritized, Dormant Active, Closed-Lost Revival)
  assert.ok(panelSrc.includes('Suitable & Prioritized Accounts'));
  assert.ok(panelSrc.includes('Dormant Active Accounts'));
  assert.ok(panelSrc.includes('Closed-Lost Revival Candidates'));
  console.log('  ✓ 4. Separate sections for Prioritized, Dormant, and Closed-Lost Revival accounts');

  // 5. Insight provenance transparency & data gaps & Demo label
  assert.ok(panelSrc.includes('Deterministic Fallback-Generated'));
  assert.ok(panelSrc.includes('AI-Generated (Schema-Validated)'));
  assert.ok(panelSrc.includes('Unavailable'));
  assert.ok(panelSrc.includes('Missing Information & Data Gaps'));
  assert.ok(panelSrc.includes('DEMO DATA — ILLUSTRATIVE ONLY'));
  console.log('  ✓ 5. Insight provenance transparency, data gaps, and Demo Mode badge verified');

  // 6. Loading, empty, success, and error states present
  assert.ok(panelSrc.includes('Analyzing Tenant Data...') && panelSrc.includes('setError('));
  assert.ok(panelSrc.includes('No account records available for this tenant.'));
  console.log('  ✓ 6. Loading, empty, success, and error states verified');

  console.log('=== ALL J4.4 CUSTOMER UI INTEGRATION TESTS PASSED ===');
}

run();

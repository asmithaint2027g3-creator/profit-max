# Final Pre-Deployment Audit — Profit Pool Discovery

**Repository:** `D:\profit-vector--main`  
**Audit Date:** 2026-12-29  
**Final Result:** **READY FOR VERCEL DEPLOYMENT**

---

## 1. Blocker Resolution Summary

### Root Cause
`api/_lib/agents/demand-discovery/` and `agents/demand-discovery/` were intentionally deleted earlier per explicit user instruction to retain only `A1`, `A2`, and `A7` before building the 8-agent Profit Pool Discovery system. However, `api/models.ts` -> `api/_lib/customer-handlers/handler.ts` -> `api/_lib/customer-handlers/demandDiscoveryHandler.ts` still statically imported `../agents/demand-discovery/DemandDiscoveryAgent.js`, creating a Vercel bundling/runtime blocker for the shared Customer API.

### Resolution Applied
1. **Decoupled Broken Import (`api/_lib/customer-handlers/demandDiscoveryHandler.ts`):**
   - Removed the static import of `../agents/demand-discovery/DemandDiscoveryAgent.js`.
   - Added a local `handleSafeAgentError` helper and preserved `deps.agentFactory` for test injection.
   - When invoked without an injected `agentFactory`, `demand-discovery-analyze` now returns a controlled **HTTP 503** (`code: 'DEMAND_DISCOVERY_RETIRED'`) without affecting any other Customer API routes (`profit-pool-workflow-run`, `profit-pool-workflow-list`, `profit-pool-workflow-status`, `company-profile-extract`, etc.).
2. **Fixed Profit Pool Report Tab C Mapping (`apps/customer/src/components/ProfitPoolWorkflowPanel.tsx`):**
   - Updated Tab C (`C. Opportunities`) to read `marketReport.identified_opportunities` (with fallback to `marketReport.opportunities`), `opp.title || opp.opportunity_name`, `opp.composite_score ?? opp.weighted_score ?? opp.score`, and `opp.description || opp.problem_statement || opp.rationale`.

---

## 2. Verification & Exit Codes (Post-Edit)

| Check | Command | Exit Code |
|---|---|---|
| Shared Customer & Admin API Imports | `npx --no-install tsx -e "import './api/models.ts'; import './api/admin.ts'; console.log('API_IMPORTS_OK')"` | `0` (`API_IMPORTS_OK`) |
| Vercel Root Functions Count | `Get-ChildItem api/ -File` | `11` (`<= 12` limit) |
| Phase 1 Foundation | `npx --no-install tsx test/profit-pool-discovery-phase1.test.ts` | `0` |
| Phase 2 Agents & Activities | `npx --no-install tsx test/profit-pool-discovery-phase2.test.ts` | `0` |
| Phase 3 DAG Orchestration | `npx --no-install tsx test/profit-pool-discovery-dag.test.ts` | `0` |
| Phase 3 Workflow E2E | `npx --no-install tsx test/profit-pool-workflow-e2e.test.ts` | `0` |
| Phase 4 App Integration | `npx --no-install tsx test/profit-pool-discovery-phase4.test.ts` | `0` |
| Phase 5 Full 49-Activity E2E | `npx --no-install tsx test/profit-pool-discovery-phase5-e2e.test.ts` | `0` |
| Agent 01 (A1) Regression | `npx --no-install tsx test/company-profile-extraction-agent.test.ts` | `0` (17 tests) |
| Agent 02 (A2) Regression | `npx --no-install tsx test/market-opportunity-analysis-agent.test.ts` | `0` |
| Agent 03 (A7) Regression | `npx --no-install tsx test/icp-definition-agent.test.ts` | `0` |
| Customer TypeScript Check | `npx --no-install tsc --noEmit -p apps/customer/tsconfig.json` | `0` |
| Admin TypeScript Check | `npx --no-install tsc --noEmit -p apps/admin/tsconfig.json` | `0` |
| Customer Production Build | `npm --prefix apps/customer run build` | `0` (2305 modules) |
| Admin Production Build | `npm --prefix apps/admin run build` | `0` (1622 modules) |

---

## 3. Deployment Prerequisites & Remaining Notes
- **Environment Variables in Vercel (`profit-max`):** Ensure `LLM_PROVIDER=vaaya`, `VAAYA_API_KEY`, `VAAYA_MODEL=vaaya/free`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and optional `SEARCH_PROVIDER` (`google_cse` / `brave`) + keys are configured on the target Vercel environment.
- **No New Database Migrations Needed:** Uses existing `standard_business_entities`.
- **Legacy Demand Discovery Status:** Intentionally retired (`503 DEMAND_DISCOVERY_RETIRED` on `demand-discovery-analyze`), while `DemandDiscoveryPanel.tsx` remains untouched in the UI.
- **No Vercel deployment or production database writes occurred during this audit.**

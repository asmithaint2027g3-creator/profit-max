# ProfitMachines Unified Customer Application — Deployment Readiness Checklist

## 1. Architecture & Isolation
- [x] Digital Presence (`https://profit-max-delta.vercel.app`, root `src/`) preserved untouched.
- [x] Admin Application (`https://profit-max-admin.vercel.app`, `apps/admin/`) preserved untouched.
- [x] Unified Customer Application isolated in `apps/customer/` with its own `package.json`, `vite.config.ts`, `vercel.json`.
- [ ] Deploy `apps/customer/` to Vercel and obtain production `CUSTOMER_APPLICATION_URL`.

## 2. Database & Security
- [x] Additive SQL migration drafted (`supabase/migrations/20261209000000_customer_intelligence_platform.sql`) with RLS enabled.
- [ ] Apply migration to production Supabase (`brgobgetcpnybaujxpwg`) after owner review.
- [x] PKCE S256, HttpOnly cookies, CSRF validation, and rate limiting verified (`test/auth-session.test.ts`).
- [ ] Add `TOKEN_ENCRYPTION_KEY` (32-byte AES-GCM key) for server-side OAuth token encryption.

## 3. Environment Variables Required Before Production Go-Live
- [ ] `CUSTOMER_APPLICATION_URL` (backend `api/_lib/app-urls.ts`)
- [ ] `VITE_AUTH_ORIGIN` (in `apps/customer/` Vercel project, pointing to `https://profit-max-delta.vercel.app`)
- [ ] `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET`, `ZOHO_REDIRECT_URI` (if enabling Zoho CRM)
- [ ] `PIPEDRIVE_CLIENT_ID`, `PIPEDRIVE_CLIENT_SECRET`, `PIPEDRIVE_REDIRECT_URI` (if enabling Pipedrive)
- [ ] `SALESFORCE_CLIENT_ID`, `SALESFORCE_CLIENT_SECRET`, `SALESFORCE_REDIRECT_URI` (if enabling Salesforce)
- [ ] `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REDIRECT_URI` (if enabling Google Sheets)

## 4. Calculation, Data & Verification Gates
- [x] All 9 Tools verified via `test/calculation-engine.test.ts`.
- [x] All 18 Enabled Analytical Models + 7 Disabled Spec-Review guards verified via `test/model-engine.test.ts`.
- [x] Marketing Debt → Revenue Gap engine verified via `test/calculation-engine.test.ts`.
- [x] CSV extraction, prompt-injection sanitization, and grounded AI Advisor verified via `test/customer-handlers.test.ts`.
- [x] `apps/customer/` TypeScript (`tsc --noEmit`) and production Vite build (`npm run build`) passed.
- [ ] Run end-to-end Playwright smoke test after `CUSTOMER_APPLICATION_URL` deployment.

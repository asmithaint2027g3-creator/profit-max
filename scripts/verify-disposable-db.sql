-- ProfitMachines M7.3 Read-Only Database Verification Script
-- Target: Disposable Project izxqnoovzqgcqupkcxhn

-- 1. Count records created in M4 business tables
SELECT 
    'leads' AS table_name, count(*) AS count FROM public.leads
UNION ALL
SELECT 'companies', count(*) FROM public.companies
UNION ALL
SELECT 'consultations', count(*) FROM public.consultations
UNION ALL
SELECT 'diagnostics', count(*) FROM public.diagnostics
UNION ALL
SELECT 'partner_applications', count(*) FROM public.partner_applications
UNION ALL
SELECT 'career_applications', count(*) FROM public.career_applications
UNION ALL
SELECT 'calculator_runs', count(*) FROM public.calculator_runs
UNION ALL
SELECT 'audit_logs', count(*) FROM public.audit_logs;

-- 2. Inspect Idempotency Keys Status Breakdown
SELECT 
    target_table,
    status,
    count(*) AS count
FROM public.idempotency_keys
GROUP BY target_table, status
ORDER BY target_table, status;

-- 3. Check Nonce Tracking & Expiry
SELECT 
    count(*) AS total_nonces,
    count(*) FILTER (WHERE expires_at > now()) AS active_nonces,
    count(*) FILTER (WHERE expires_at <= now()) AS expired_nonces
FROM public.request_nonces;

-- 4. Check Resume Upload Ticket Statuses
SELECT 
    status,
    count(*) AS count
FROM public.resume_upload_tickets
GROUP BY status
ORDER BY status;

-- 5. Audit Log Categories & Event Distribution
SELECT 
    event_category,
    event_name,
    count(*) AS count
FROM public.audit_logs
GROUP BY event_category, event_name
ORDER BY event_category, event_name;

-- 6. Zero Credential Leakage Verification in Audit Logs
SELECT 
    count(*) AS leaked_credentials_count
FROM public.audit_logs
WHERE metadata::text ~* '(password|secret|api_key|token|jwt_cookie|otp)'
  AND metadata::text !~* '\[REDACTED';

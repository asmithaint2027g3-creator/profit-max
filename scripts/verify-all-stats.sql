-- Comprehensive Disposable DB Health & Record Inspection
SELECT json_build_object(
    'table_counts', (
        SELECT json_object_agg(t.tbl, t.cnt)
        FROM (
            SELECT 'leads' AS tbl, count(*) AS cnt FROM public.leads
            UNION ALL SELECT 'companies', count(*) FROM public.companies
            UNION ALL SELECT 'consultations', count(*) FROM public.consultations
            UNION ALL SELECT 'diagnostics', count(*) FROM public.diagnostics
            UNION ALL SELECT 'partner_applications', count(*) FROM public.partner_applications
            UNION ALL SELECT 'career_applications', count(*) FROM public.career_applications
            UNION ALL SELECT 'calculator_runs', count(*) FROM public.calculator_runs
            UNION ALL SELECT 'audit_logs', count(*) FROM public.audit_logs
            UNION ALL SELECT 'idempotency_keys', count(*) FROM public.idempotency_keys
            UNION ALL SELECT 'request_nonces', count(*) FROM public.request_nonces
            UNION ALL SELECT 'resume_upload_tickets', count(*) FROM public.resume_upload_tickets
        ) t
    ),
    'idempotency_breakdown', (
        SELECT json_agg(r) FROM (
            SELECT target_table, status, count(*) AS count
            FROM public.idempotency_keys
            GROUP BY target_table, status
        ) r
    ),
    'resume_tickets_breakdown', (
        SELECT json_agg(r) FROM (
            SELECT status, count(*) AS count
            FROM public.resume_upload_tickets
            GROUP BY status
        ) r
    ),
    'audit_categories', (
        SELECT json_agg(r) FROM (
            SELECT event_category, event_name, count(*) AS count
            FROM public.audit_logs
            GROUP BY event_category, event_name
        ) r
    ),
    'credential_leakage_check', (
        SELECT count(*)
        FROM public.audit_logs
        WHERE metadata::text ~* '(password|secret|api_key|token|jwt_cookie|otp)'
          AND metadata::text !~* '\[REDACTED'
    )
) AS verification_report;

-- ============================================================================
-- PROFITMACHINES DATABASE INITIALIZATION MIGRATION M5
-- Target Engine: PostgreSQL 17.x (Supabase Cloud)
-- Project Reference: brgobgetcpnybaujxpwg (ProfitMachines_Backend)
-- Mode: Production-Hardened, Intake Infrastructure & Idempotency
-- Tracking File: supabase/migrations/20261129000001_intake_infrastructure.sql
-- Depends On: 20261129000000_init_profitmachines_core_v4.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. INFRASTRUCTURE TABLES
-- ----------------------------------------------------------------------------

-- Table 1: idempotency_keys
-- Multi-phase lease management for leads, applications, and calculator telemetry
CREATE TABLE IF NOT EXISTS public.idempotency_keys (
    key VARCHAR(128) PRIMARY KEY,                         -- 'sub:<submission_id>:<target_action>'
    target_table VARCHAR(64) NOT NULL,                    -- 'leads', 'partner_applications', 'career_applications', 'calculator_runs'
    record_id UUID NULL,                                  -- NULL until commit; populated with primary entity UUID
    status VARCHAR(32) NOT NULL DEFAULT 'processing',     -- 'processing', 'completed', 'failed'
    claim_token VARCHAR(64) NOT NULL,                     -- Cryptographic UUID generated server-side per attempt
    response_payload JSONB NULL,                          -- Sanitized output cached for instant replay
    locked_until TIMESTAMPTZ NOT NULL,                    -- Absolute lease expiry
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_idempotency_status CHECK (status IN ('processing', 'completed', 'failed')),
    CONSTRAINT chk_idempotency_target_table CHECK (target_table IN ('leads', 'partner_applications', 'career_applications', 'calculator_runs'))
);

CREATE INDEX IF NOT EXISTS idx_idempotency_keys_recovery 
    ON public.idempotency_keys (status, locked_until) 
    WHERE status = 'processing';

CREATE INDEX IF NOT EXISTS idx_idempotency_keys_calc_cleanup
    ON public.idempotency_keys (target_table, created_at)
    WHERE target_table = 'calculator_runs';

-- Table 2: request_nonces
-- Durable distributed replay protection for HMAC-authenticated requests
CREATE TABLE IF NOT EXISTS public.request_nonces (
    nonce VARCHAR(64) PRIMARY KEY,                        -- Strict UUIDv4 string
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL                       -- to_timestamp(request_timestamp) + 300 seconds
);

CREATE INDEX IF NOT EXISTS idx_request_nonces_expiry 
    ON public.request_nonces (expires_at);

-- Table 3: resume_upload_tickets
-- Single-use upload authorization binding storage paths to verified candidate submissions
CREATE TABLE IF NOT EXISTS public.resume_upload_tickets (
    ticket_id VARCHAR(64) PRIMARY KEY,                    -- UUIDv4 ticket identifier
    submission_id VARCHAR(64) NOT NULL,                   -- Bound candidate submission ID
    storage_path VARCHAR(500) NOT NULL UNIQUE,            -- Exact server-generated path in 'resumes' bucket
    expected_mime VARCHAR(100) NOT NULL,                  -- Validated MIME type
    file_size_bytes INT NOT NULL,                         -- Declared file size (<= 10485760 bytes)
    status VARCHAR(32) NOT NULL DEFAULT 'created',        -- 'created', 'validating', 'validated', 'processing', 'consumed', 'cleaning', 'purged'
    lease_stage VARCHAR(32) NULL,                         -- 'validation', 'processing', 'cleanup'
    worker_id VARCHAR(64) NULL,                           -- Active lease holder worker ID
    locked_until TIMESTAMPTZ NULL,                        -- Lease expiry timestamp for worker lease
    cleanup_attempts INT NOT NULL DEFAULT 0,              -- Retry counter for Storage deletion
    consumed_at TIMESTAMPTZ NULL,                         -- Timestamp when attached to career_applications
    expires_at TIMESTAMPTZ NOT NULL,                      -- Ticket lifetime (300 seconds from creation)
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_ticket_status CHECK (status IN ('created', 'validating', 'validated', 'processing', 'consumed', 'cleaning', 'purged')),
    CONSTRAINT chk_ticket_lease_stage CHECK (lease_stage IS NULL OR lease_stage IN ('validation', 'processing', 'cleanup')),
    CONSTRAINT chk_ticket_file_size CHECK (file_size_bytes > 0 AND file_size_bytes <= 10485760)
);

CREATE INDEX IF NOT EXISTS idx_resume_tickets_cleanup 
    ON public.resume_upload_tickets (status, expires_at) 
    WHERE status IN ('created', 'validating', 'validated', 'cleaning');

CREATE INDEX IF NOT EXISTS idx_resume_tickets_submission 
    ON public.resume_upload_tickets (submission_id, status);

CREATE INDEX IF NOT EXISTS idx_resume_tickets_path 
    ON public.resume_upload_tickets (storage_path);

-- ----------------------------------------------------------------------------
-- 2. ROW LEVEL SECURITY & DEFENSIVE ACCESS POLICIES
-- ----------------------------------------------------------------------------

ALTER TABLE public.idempotency_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.request_nonces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resume_upload_tickets ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.idempotency_keys FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.request_nonces FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.resume_upload_tickets FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.idempotency_keys TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.request_nonces TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.resume_upload_tickets TO service_role;

-- ----------------------------------------------------------------------------
-- 3. STORED PROCEDURES & BUSINESS TRANSACTION RPCS
-- ----------------------------------------------------------------------------

-- Helper Procedure: resolve_intake_company
-- Deduplicates companies by domain index or flags ambiguous domainless entries
CREATE OR REPLACE FUNCTION public.resolve_intake_company(p_company JSONB)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_raw_name VARCHAR(255);
    v_normalized_name VARCHAR(255);
    v_domain VARCHAR(255);
    v_company_id UUID;
BEGIN
    IF p_company IS NULL OR p_company = '{}'::jsonb THEN
        RETURN NULL;
    END IF;

    v_raw_name := trim(p_company->>'name');
    IF v_raw_name IS NULL OR v_raw_name = '' THEN
        RETURN NULL;
    END IF;

    v_normalized_name := regexp_replace(lower(v_raw_name), '[^a-z0-9]', '', 'g');
    v_domain := lower(trim(p_company->>'domain'));
    IF v_domain = '' THEN
        v_domain := NULL;
    END IF;

    -- Branch 1: Domain-Matched Resolution
    IF v_domain IS NOT NULL THEN
        SELECT id INTO v_company_id 
        FROM public.companies 
        WHERE lower(trim(domain)) = v_domain;

        IF v_company_id IS NOT NULL THEN
            UPDATE public.companies
            SET annual_revenue = COALESCE(annual_revenue, p_company->>'annual_revenue'),
                headcount = COALESCE(headcount, p_company->>'headcount'),
                updated_at = now()
            WHERE id = v_company_id;
            RETURN v_company_id;
        END IF;

        INSERT INTO public.companies (
            name, normalized_name, domain, website, industry, sub_industry,
            annual_revenue, headcount, country, state, city, is_ambiguous
        )
        VALUES (
            v_raw_name, v_normalized_name, v_domain,
            p_company->>'website', p_company->>'industry', p_company->>'sub_industry',
            p_company->>'annual_revenue', p_company->>'headcount',
            p_company->>'country', p_company->>'state', p_company->>'city',
            false
        )
        ON CONFLICT (lower(trim(domain))) WHERE domain IS NOT NULL AND trim(domain) != ''
        DO UPDATE SET updated_at = now()
        RETURNING id INTO v_company_id;

        RETURN v_company_id;
    END IF;

    -- Branch 2: Domainless Entry (Anti-merge guard: flag as is_ambiguous = true)
    INSERT INTO public.companies (
        name, normalized_name, domain, website, industry, sub_industry,
        annual_revenue, headcount, country, state, city, is_ambiguous
    )
    VALUES (
        v_raw_name, v_normalized_name, NULL,
        p_company->>'website', p_company->>'industry', p_company->>'sub_industry',
        p_company->>'annual_revenue', p_company->>'headcount',
        p_company->>'country', p_company->>'state', p_company->>'city',
        true
    )
    RETURNING id INTO v_company_id;

    RETURN v_company_id;
END;
$$;

-- Procedure 1: claim_intake_submission (Transaction Phase 1)
-- Acquires or reclaims an idempotency lease and commits independently
CREATE OR REPLACE FUNCTION public.claim_intake_submission(
    p_submission_id VARCHAR(64),
    p_target_table VARCHAR(64),
    p_claim_token VARCHAR(64),
    p_lock_seconds INT DEFAULT 60
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_clean_submission_id VARCHAR(64);
    v_clean_target_table VARCHAR(64);
    v_clean_claim_token VARCHAR(64);
    v_clamped_lock_seconds INT;
    v_key VARCHAR(128);
    v_row public.idempotency_keys%ROWTYPE;
BEGIN
    v_clean_submission_id := trim(p_submission_id);
    v_clean_target_table := lower(trim(p_target_table));
    v_clean_claim_token := trim(p_claim_token);

    -- Strict submission_id format validation: ^[A-Za-z0-9_-]{1,64}$
    IF v_clean_submission_id IS NULL OR v_clean_submission_id = '' OR v_clean_submission_id !~ '^[A-Za-z0-9_-]{1,64}$' THEN
        RETURN jsonb_build_object('success', false, 'status', 'INVALID_PARAMETER', 'error', 'submission_id must be 1-64 characters matching ^[A-Za-z0-9_-]{1,64}$');
    END IF;

    -- Strict target_table partition validation
    IF v_clean_target_table IS NULL OR v_clean_target_table = '' OR v_clean_target_table NOT IN ('leads', 'partner_applications', 'career_applications') THEN
        RETURN jsonb_build_object('success', false, 'status', 'INVALID_PARAMETER', 'error', 'Invalid target_table partition. Allowed: leads, partner_applications, career_applications');
    END IF;

    IF v_clean_claim_token IS NULL OR v_clean_claim_token = '' THEN
        RETURN jsonb_build_object('success', false, 'status', 'INVALID_PARAMETER', 'error', 'claim_token is required');
    END IF;

    -- Enforce strict lease bounds: minimum 10 seconds, maximum 300 seconds
    v_clamped_lock_seconds := LEAST(GREATEST(COALESCE(p_lock_seconds, 60), 10), 300);
    v_key := 'sub:' || v_clean_submission_id || ':' || v_clean_target_table;

    -- Serialize concurrent claim attempts for the same submission_id across transaction boundaries
    -- Prevents cross-target race conditions from acquiring simultaneous claims under different targets
    PERFORM pg_advisory_xact_lock(hashtext('sub:' || v_clean_submission_id));

    -- Check for incompatible target_table collision across same submission_id
    -- Exact prefix matching with LEFT and LENGTH prevents SQL LIKE wildcard interpretation of underscores
    PERFORM 1 FROM public.idempotency_keys 
    WHERE left(key, length('sub:' || v_clean_submission_id || ':')) = ('sub:' || v_clean_submission_id || ':')
      AND target_table != v_clean_target_table;

    IF FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'claim_granted', false,
            'status', 'INCOMPATIBLE_SUBMISSION',
            'error', 'submission_id already registered under a different target entity.'
        );
    END IF;

    INSERT INTO public.idempotency_keys (
        key, target_table, status, claim_token, locked_until, created_at, updated_at
    )
    VALUES (
        v_key, v_clean_target_table, 'processing', v_clean_claim_token,
        now() + (v_clamped_lock_seconds || ' seconds')::INTERVAL, now(), now()
    )
    ON CONFLICT (key) DO UPDATE
    SET claim_token = CASE
            WHEN public.idempotency_keys.status = 'failed'
                 OR (public.idempotency_keys.status = 'processing' AND public.idempotency_keys.locked_until <= now())
            THEN EXCLUDED.claim_token
            ELSE public.idempotency_keys.claim_token
        END,
        locked_until = CASE
            WHEN public.idempotency_keys.status = 'failed'
                 OR (public.idempotency_keys.status = 'processing' AND public.idempotency_keys.locked_until <= now())
            THEN now() + (v_clamped_lock_seconds || ' seconds')::INTERVAL
            ELSE public.idempotency_keys.locked_until
        END,
        status = CASE
            WHEN public.idempotency_keys.status = 'failed'
                 OR (public.idempotency_keys.status = 'processing' AND public.idempotency_keys.locked_until <= now())
            THEN 'processing'
            ELSE public.idempotency_keys.status
        END,
        record_id = CASE
            WHEN public.idempotency_keys.status = 'failed'
                 OR (public.idempotency_keys.status = 'processing' AND public.idempotency_keys.locked_until <= now())
            THEN NULL
            ELSE public.idempotency_keys.record_id
        END,
        response_payload = CASE
            WHEN public.idempotency_keys.status = 'failed'
                 OR (public.idempotency_keys.status = 'processing' AND public.idempotency_keys.locked_until <= now())
            THEN NULL
            ELSE public.idempotency_keys.response_payload
        END,
        updated_at = now()
    RETURNING * INTO v_row;

    IF v_row.status = 'completed' THEN
        RETURN jsonb_build_object(
            'success', true,
            'claim_granted', false,
            'status', 'ALREADY_COMPLETED',
            'record_id', v_row.record_id,
            'data', v_row.response_payload
        );
    ELSIF v_row.status = 'processing' AND v_row.claim_token != v_clean_claim_token THEN
        RETURN jsonb_build_object(
            'success', false,
            'claim_granted', false,
            'status', 'IN_FLIGHT_CONFLICT',
            'message', 'A concurrent worker is processing this submission.'
        );
    ELSE
        RETURN jsonb_build_object(
            'success', true,
            'claim_granted', true,
            'status', 'CLAIM_ACQUIRED',
            'key', v_row.key,
            'claim_token', v_row.claim_token,
            'locked_until', v_row.locked_until
        );
    END IF;
END;
$$;

-- Procedure 2: process_intake_submission (Transaction Phase 2)
-- Executes business relational inserts inside a sub-transaction savepoint under row-level lock
CREATE OR REPLACE FUNCTION public.process_intake_submission(
    p_submission_id VARCHAR(64),
    p_claim_token VARCHAR(64),
    p_payload JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_clean_submission_id VARCHAR(64);
    v_clean_claim_token VARCHAR(64);
    v_submission_type VARCHAR(50);
    v_target_table VARCHAR(64);
    v_key VARCHAR(128);
    v_idemp_row public.idempotency_keys%ROWTYPE;
    v_ticket_row public.resume_upload_tickets%ROWTYPE;
    v_company_id UUID;
    v_lead_id UUID := NULL;
    v_child_id UUID := NULL;
    v_audit_id UUID;
    v_result_payload JSONB;
BEGIN
    v_clean_submission_id := trim(p_submission_id);
    v_clean_claim_token := trim(p_claim_token);
    v_submission_type := lower(trim(p_payload->>'submission_type'));

    -- Strict submission_id format validation: ^[A-Za-z0-9_-]{1,64}$
    IF v_clean_submission_id IS NULL OR v_clean_submission_id = '' OR v_clean_submission_id !~ '^[A-Za-z0-9_-]{1,64}$' THEN
        RETURN jsonb_build_object('success', false, 'status', 'INVALID_PARAMETER', 'error', 'submission_id must be 1-64 characters matching ^[A-Za-z0-9_-]{1,64}$');
    END IF;

    IF v_clean_claim_token IS NULL OR v_clean_claim_token = '' THEN
        RETURN jsonb_build_object('success', false, 'status', 'INVALID_PARAMETER', 'error', 'claim_token is required');
    END IF;

    -- 1. Validate submission_type adheres to architecture
    IF v_submission_type NOT IN ('inbound_lead', 'consultation', 'diagnostic', 'expert_consulting', 'partner_application', 'career_application') THEN
        RETURN jsonb_build_object('success', false, 'status', 'UNSUPPORTED_SUBMISSION_TYPE', 'error', 'Unsupported submission type.');
    END IF;

    IF v_submission_type = 'partner_application' THEN
        v_target_table := 'partner_applications';
    ELSIF v_submission_type = 'career_application' THEN
        v_target_table := 'career_applications';
    ELSE
        v_target_table := 'leads';
    END IF;

    v_key := 'sub:' || v_clean_submission_id || ':' || v_target_table;

    -- 2. Lock Row in idempotency_keys & Verify Lease Ownership
    SELECT * INTO v_idemp_row
    FROM public.idempotency_keys
    WHERE key = v_key
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'status', 'NO_CLAIM', 'error', 'No active claim found.');
    END IF;

    -- Verify target_table matches expected entity partition
    IF v_idemp_row.target_table != v_target_table THEN
        RETURN jsonb_build_object('success', false, 'status', 'INCOMPATIBLE_SUBMISSION', 'error', 'Target table mismatch for submission.');
    END IF;

    IF v_idemp_row.status = 'completed' THEN
        RETURN jsonb_build_object('success', true, 'status', 'ALREADY_COMPLETED', 'record_id', v_idemp_row.record_id, 'data', v_idemp_row.response_payload);
    END IF;

    -- Require status = 'processing'; reject failed records requiring a fresh claim
    IF v_idemp_row.status != 'processing' THEN
        RETURN jsonb_build_object('success', false, 'status', 'CLAIM_FAILED', 'error', 'Idempotency record is in ' || v_idemp_row.status || ' state. A fresh claim must be acquired.');
    END IF;

    IF v_idemp_row.claim_token != v_clean_claim_token THEN
        RETURN jsonb_build_object('success', false, 'status', 'CLAIM_REVOKED', 'error', 'Claim token mismatch.');
    END IF;

    IF v_idemp_row.locked_until <= now() THEN
        RETURN jsonb_build_object('success', false, 'status', 'LEASE_EXPIRED', 'error', 'Claim lease expired.');
    END IF;

    -- 3. Business Execution Sub-Transaction (Savepoint Block)
    BEGIN
        v_company_id := public.resolve_intake_company(p_payload->'company');

        IF v_submission_type IN ('inbound_lead', 'consultation', 'diagnostic', 'expert_consulting') THEN
            IF p_payload->'lead'->>'email' IS NULL OR trim(p_payload->'lead'->>'email') = '' THEN
                RAISE EXCEPTION 'VALIDATION_ERROR: email is required.';
            END IF;
            IF p_payload->'lead'->>'full_name' IS NULL OR trim(p_payload->'lead'->>'full_name') = '' THEN
                RAISE EXCEPTION 'VALIDATION_ERROR: full_name is required.';
            END IF;

            INSERT INTO public.leads (
                company_id, submission_id, full_name, first_name, last_name,
                email, phone, designation, submission_type, status,
                visitor_id, session_id, ip_address, user_agent, source,
                utm_source, utm_medium, utm_campaign, utm_term, utm_content,
                message
            )
            VALUES (
                v_company_id, v_clean_submission_id,
                trim(p_payload->'lead'->>'full_name'),
                p_payload->'lead'->>'first_name',
                p_payload->'lead'->>'last_name',
                lower(trim(p_payload->'lead'->>'email')),
                p_payload->'lead'->>'phone',
                p_payload->'lead'->>'designation',
                v_submission_type,
                'new',
                p_payload->'lead'->>'visitor_id',
                p_payload->'lead'->>'session_id',
                (p_payload->'lead'->>'ip_address')::INET,
                p_payload->'lead'->>'user_agent',
                p_payload->'lead'->>'source',
                p_payload->'lead'->>'utm_source',
                p_payload->'lead'->>'utm_medium',
                p_payload->'lead'->>'utm_campaign',
                p_payload->'lead'->>'utm_term',
                p_payload->'lead'->>'utm_content',
                p_payload->'lead'->>'message'
            )
            RETURNING id INTO v_lead_id;

            IF v_submission_type IN ('consultation', 'expert_consulting') THEN
                IF COALESCE((p_payload->'consultation'->>'consent_given')::BOOLEAN, false) IS NOT TRUE THEN
                    RAISE EXCEPTION 'CONSENT_VIOLATION: Consultations require explicit affirmative consent.';
                END IF;

                INSERT INTO public.consultations (
                    lead_id, interest_area, target_timeline, preferred_date,
                    preferred_time_slot, primary_challenge, scope_notes, consent_given
                )
                VALUES (
                    v_lead_id,
                    p_payload->'consultation'->>'interest_area',
                    p_payload->'consultation'->>'target_timeline',
                    (p_payload->'consultation'->>'preferred_date')::DATE,
                    p_payload->'consultation'->>'preferred_time_slot',
                    p_payload->'consultation'->>'primary_challenge',
                    p_payload->'consultation'->>'scope_notes',
                    true
                )
                RETURNING id INTO v_child_id;

            ELSIF v_submission_type = 'diagnostic' THEN
                INSERT INTO public.diagnostics (
                    lead_id, score, estimated_leakage, primary_leakage_area, assessment_answers
                )
                VALUES (
                    v_lead_id,
                    (p_payload->'diagnostic'->>'score')::NUMERIC,
                    (p_payload->'diagnostic'->>'estimated_leakage')::NUMERIC,
                    p_payload->'diagnostic'->>'primary_leakage_area',
                    COALESCE(p_payload->'diagnostic'->'assessment_answers', '{}'::jsonb)
                )
                RETURNING id INTO v_child_id;
            END IF;

        ELSIF v_submission_type = 'partner_application' THEN
            IF p_payload->'partner'->>'email' IS NULL OR trim(p_payload->'partner'->>'email') = '' THEN
                RAISE EXCEPTION 'VALIDATION_ERROR: email is required.';
            END IF;
            IF p_payload->'partner'->>'full_name' IS NULL OR trim(p_payload->'partner'->>'full_name') = '' THEN
                RAISE EXCEPTION 'VALIDATION_ERROR: full_name is required.';
            END IF;

            INSERT INTO public.partner_applications (
                company_id, submission_id, full_name, email, phone,
                partner_type, primary_region, value_proposition, status
            )
            VALUES (
                v_company_id, v_clean_submission_id,
                trim(p_payload->'partner'->>'full_name'),
                lower(trim(p_payload->'partner'->>'email')),
                p_payload->'partner'->>'phone',
                p_payload->'partner'->>'partner_type',
                p_payload->'partner'->>'primary_region',
                p_payload->'partner'->>'value_proposition',
                'new'
            )
            RETURNING id INTO v_child_id;

        ELSIF v_submission_type = 'career_application' THEN
            IF p_payload->'career'->>'role_applied' IS NULL OR trim(p_payload->'career'->>'role_applied') = '' THEN
                RAISE EXCEPTION 'VALIDATION_ERROR: role_applied is required.';
            END IF;
            IF p_payload->'career'->>'email' IS NULL OR trim(p_payload->'career'->>'email') = '' THEN
                RAISE EXCEPTION 'VALIDATION_ERROR: email is required.';
            END IF;
            IF p_payload->'career'->>'full_name' IS NULL OR trim(p_payload->'career'->>'full_name') = '' THEN
                RAISE EXCEPTION 'VALIDATION_ERROR: full_name is required.';
            END IF;

            -- Validate and Atomically Consume Resume Upload Ticket under Row Lock
            IF p_payload->'career'->>'ticket_id' IS NOT NULL AND trim(p_payload->'career'->>'ticket_id') != '' THEN
                SELECT * INTO v_ticket_row
                FROM public.resume_upload_tickets
                WHERE ticket_id = trim(p_payload->'career'->>'ticket_id')
                FOR UPDATE;

                IF NOT FOUND THEN
                    RAISE EXCEPTION 'TICKET_VIOLATION: Upload ticket not found.';
                END IF;

                IF v_ticket_row.status != 'validated' THEN
                    RAISE EXCEPTION 'TICKET_VIOLATION: Ticket status must be validated.';
                END IF;

                IF v_ticket_row.expires_at <= now() THEN
                    RAISE EXCEPTION 'TICKET_VIOLATION: Upload ticket has expired.';
                END IF;

                IF v_ticket_row.submission_id != v_clean_submission_id THEN
                    RAISE EXCEPTION 'TICKET_VIOLATION: Ticket bound to different submission_id.';
                END IF;

                UPDATE public.resume_upload_tickets
                SET status = 'consumed',
                    lease_stage = 'processing',
                    consumed_at = now(),
                    updated_at = now()
                WHERE ticket_id = v_ticket_row.ticket_id;
            END IF;

            INSERT INTO public.career_applications (
                submission_id, full_name, email, phone, role_applied,
                experience_level, portfolio_url, resume_storage_path, cover_note, status
            )
            VALUES (
                v_clean_submission_id,
                trim(p_payload->'career'->>'full_name'),
                lower(trim(p_payload->'career'->>'email')),
                p_payload->'career'->>'phone',
                trim(p_payload->'career'->>'role_applied'),
                p_payload->'career'->>'experience_level',
                p_payload->'career'->>'portfolio_url',
                v_ticket_row.storage_path, -- Server-generated path strictly derived from ticket
                p_payload->'career'->>'cover_note',
                'new'
            )
            RETURNING id INTO v_child_id;
        END IF;

        -- Invariant: Business write MUST have succeeded and produced an ID
        IF COALESCE(v_lead_id, v_child_id) IS NULL THEN
            RAISE EXCEPTION 'INTERNAL_INVARIANT_FAILURE: No primary entity was created.';
        END IF;

        -- Immutable Audit Logging (lead_id is NULL for partner/career)
        INSERT INTO public.audit_logs (
            lead_id, event_name, event_category, ip_address,
            geo_country, geo_city, user_agent, metadata
        )
        VALUES (
            v_lead_id,
            v_submission_type || '_submitted',
            CASE 
                WHEN v_submission_type = 'partner_application' THEN 'PARTNERSHIP'
                WHEN v_submission_type = 'career_application' THEN 'CAREER'
                WHEN v_submission_type IN ('consultation', 'expert_consulting') THEN 'CONSULTATION'
                ELSE 'LEAD'
            END,
            (COALESCE(p_payload->'lead'->>'ip_address', p_payload->'partner'->>'ip_address', p_payload->'career'->>'ip_address'))::INET,
            COALESCE(p_payload->'lead'->>'geo_country', p_payload->>'geo_country'),
            COALESCE(p_payload->'lead'->>'geo_city', p_payload->>'geo_city'),
            COALESCE(p_payload->'lead'->>'user_agent', p_payload->>'user_agent'),
            jsonb_strip_nulls(jsonb_build_object(
                'submission_id', v_clean_submission_id,
                'submission_type', v_submission_type,
                'company_id', v_company_id,
                'lead_id', v_lead_id,
                'child_id', v_child_id
            ))
        )
        RETURNING id INTO v_audit_id;

        -- Finalize Idempotency Key
        v_result_payload := jsonb_build_object(
            'company_id', v_company_id,
            'lead_id', v_lead_id,
            'child_id', v_child_id,
            'audit_id', v_audit_id
        );

        UPDATE public.idempotency_keys
        SET status = 'completed',
            record_id = COALESCE(v_lead_id, v_child_id),
            response_payload = v_result_payload,
            updated_at = now()
        WHERE key = v_key;

        RETURN jsonb_build_object('success', true, 'status', 'COMMITTED', 'data', v_result_payload);

    EXCEPTION WHEN OTHERS THEN
        -- Rollback to savepoint: business tables remain pristine
        UPDATE public.idempotency_keys
        SET status = 'failed',
            response_payload = jsonb_build_object('error', 'PROCESSING_FAILED', 'code', SQLSTATE),
            updated_at = now()
        WHERE key = v_key;

        RETURN jsonb_build_object('success', false, 'status', 'EXECUTION_FAILED', 'error', 'Database execution failed.');
    END;
END;
$$;

-- Procedure 3: claim_calculator_run (Calculator Phase 1)
-- Acquires or reclaims a leased claim on a canonical calculator fingerprint
CREATE OR REPLACE FUNCTION public.claim_calculator_run(
    p_fingerprint VARCHAR(64),
    p_claim_token VARCHAR(64),
    p_lock_seconds INT DEFAULT 30
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_clean_fingerprint VARCHAR(64);
    v_clean_claim_token VARCHAR(64);
    v_clamped_lock_seconds INT;
    v_key VARCHAR(128);
    v_row public.idempotency_keys%ROWTYPE;
BEGIN
    v_clean_fingerprint := trim(p_fingerprint);
    v_clean_claim_token := trim(p_claim_token);

    IF v_clean_fingerprint IS NULL OR v_clean_fingerprint = '' THEN
        RETURN jsonb_build_object('success', false, 'status', 'INVALID_PARAMETER', 'error', 'fingerprint_required');
    END IF;

    IF v_clean_claim_token IS NULL OR v_clean_claim_token = '' THEN
        RETURN jsonb_build_object('success', false, 'status', 'INVALID_PARAMETER', 'error', 'claim_token_required');
    END IF;

    -- Clamp lock window: minimum 10s, maximum 60s
    v_clamped_lock_seconds := LEAST(GREATEST(COALESCE(p_lock_seconds, 30), 10), 60);
    v_key := 'calc:' || v_clean_fingerprint;

    INSERT INTO public.idempotency_keys (
        key, target_table, status, claim_token, locked_until, created_at, updated_at
    )
    VALUES (
        v_key, 'calculator_runs', 'processing', v_clean_claim_token,
        now() + (v_clamped_lock_seconds || ' seconds')::INTERVAL, now(), now()
    )
    ON CONFLICT (key) DO UPDATE
    SET claim_token = CASE
            WHEN public.idempotency_keys.status = 'failed'
                 OR (public.idempotency_keys.status = 'processing' AND public.idempotency_keys.locked_until <= now())
            THEN EXCLUDED.claim_token
            ELSE public.idempotency_keys.claim_token
        END,
        locked_until = CASE
            WHEN public.idempotency_keys.status = 'failed'
                 OR (public.idempotency_keys.status = 'processing' AND public.idempotency_keys.locked_until <= now())
            THEN now() + (v_clamped_lock_seconds || ' seconds')::INTERVAL
            ELSE public.idempotency_keys.locked_until
        END,
        status = CASE
            WHEN public.idempotency_keys.status = 'failed'
                 OR (public.idempotency_keys.status = 'processing' AND public.idempotency_keys.locked_until <= now())
            THEN 'processing'
            ELSE public.idempotency_keys.status
        END,
        record_id = CASE
            WHEN public.idempotency_keys.status = 'failed'
                 OR (public.idempotency_keys.status = 'processing' AND public.idempotency_keys.locked_until <= now())
            THEN NULL
            ELSE public.idempotency_keys.record_id
        END,
        response_payload = CASE
            WHEN public.idempotency_keys.status = 'failed'
                 OR (public.idempotency_keys.status = 'processing' AND public.idempotency_keys.locked_until <= now())
            THEN NULL
            ELSE public.idempotency_keys.response_payload
        END,
        updated_at = now()
    RETURNING * INTO v_row;

    IF v_row.status = 'completed' THEN
        RETURN jsonb_build_object(
            'success', true,
            'claim_granted', false,
            'status', 'ALREADY_COMPLETED',
            'run_id', v_row.record_id,
            'data', v_row.response_payload
        );
    ELSIF v_row.status = 'processing' AND v_row.claim_token != v_clean_claim_token THEN
        RETURN jsonb_build_object(
            'success', false,
            'claim_granted', false,
            'status', 'IN_FLIGHT_CONFLICT',
            'message', 'A concurrent worker is processing this calculation.'
        );
    ELSE
        RETURN jsonb_build_object(
            'success', true,
            'claim_granted', true,
            'status', 'CLAIM_ACQUIRED',
            'key', v_row.key,
            'claim_token', v_row.claim_token,
            'locked_until', v_row.locked_until
        );
    END IF;
END;
$$;

-- Procedure 4: process_calculator_run (Calculator Phase 2)
-- Inserts the calculator record and marks idempotency completed inside sub-transaction savepoint
CREATE OR REPLACE FUNCTION public.process_calculator_run(
    p_fingerprint VARCHAR(64),
    p_claim_token VARCHAR(64),
    p_visitor_id VARCHAR(64),
    p_lead_id UUID,
    p_calculator_name VARCHAR(100),
    p_input_params JSONB,
    p_calculated_results JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_clean_fingerprint VARCHAR(64);
    v_clean_claim_token VARCHAR(64);
    v_key VARCHAR(128);
    v_idemp_row public.idempotency_keys%ROWTYPE;
    v_run_id UUID;
    v_result JSONB;
BEGIN
    v_clean_fingerprint := trim(p_fingerprint);
    v_clean_claim_token := trim(p_claim_token);

    -- Reject unverified identities: Must have stable visitor_id or valid lead_id
    IF (p_visitor_id IS NULL OR trim(p_visitor_id) = '' OR lower(trim(p_visitor_id)) = 'anonymous') AND p_lead_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'status', 'INVALID_IDENTITY', 'error', 'Stable identity required.');
    END IF;

    IF p_calculator_name IS NULL OR trim(p_calculator_name) = '' THEN
        RETURN jsonb_build_object('success', false, 'status', 'INVALID_PARAMETER', 'error', 'calculator_name is required.');
    END IF;

    v_key := 'calc:' || v_clean_fingerprint;

    -- 1. Lock Row & Verify Claim Token
    SELECT * INTO v_idemp_row
    FROM public.idempotency_keys
    WHERE key = v_key
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'status', 'NO_CLAIM', 'error', 'claim_not_found');
    END IF;

    -- Verify target_table is strictly calculator_runs
    IF v_idemp_row.target_table != 'calculator_runs' THEN
        RETURN jsonb_build_object('success', false, 'status', 'INCOMPATIBLE_SUBMISSION', 'error', 'Target table mismatch.');
    END IF;

    IF v_idemp_row.status = 'completed' THEN
        RETURN jsonb_build_object('success', true, 'status', 'ALREADY_COMPLETED', 'run_id', v_idemp_row.record_id);
    END IF;

    -- Require status = 'processing'; reject failed records requiring a fresh claim
    IF v_idemp_row.status != 'processing' THEN
        RETURN jsonb_build_object('success', false, 'status', 'CLAIM_FAILED', 'error', 'Calculator run claim is in ' || v_idemp_row.status || ' state. A fresh claim must be acquired.');
    END IF;

    IF v_idemp_row.claim_token != v_clean_claim_token THEN
        RETURN jsonb_build_object('success', false, 'status', 'CLAIM_REVOKED', 'error', 'claim_token_mismatch');
    END IF;

    IF v_idemp_row.locked_until <= now() THEN
        RETURN jsonb_build_object('success', false, 'status', 'LEASE_EXPIRED', 'error', 'claim_lease_expired');
    END IF;

    -- 2. Business Execution Sub-Transaction
    BEGIN
        INSERT INTO public.calculator_runs (
            lead_id, visitor_id, calculator_name, input_parameters, calculated_results
        )
        VALUES (
            p_lead_id, trim(p_visitor_id), trim(p_calculator_name), p_input_params, p_calculated_results
        )
        RETURNING id INTO v_run_id;

        v_result := jsonb_build_object('run_id', v_run_id);

        UPDATE public.idempotency_keys
        SET status = 'completed',
            record_id = v_run_id,
            response_payload = v_result,
            updated_at = now()
        WHERE key = v_key;

        RETURN jsonb_build_object('success', true, 'status', 'COMMITTED', 'run_id', v_run_id);

    EXCEPTION WHEN OTHERS THEN
        UPDATE public.idempotency_keys
        SET status = 'failed',
            response_payload = jsonb_build_object('error', 'CALCULATION_INSERT_FAILED', 'code', SQLSTATE),
            updated_at = now()
        WHERE key = v_key;

        RETURN jsonb_build_object('success', false, 'status', 'EXECUTION_FAILED', 'error', 'insert_failed');
    END;
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. RESUME UPLOAD LIFECYCLE & CLEANUP RPCS
-- ----------------------------------------------------------------------------

-- Procedure 5: claim_resume_validation
-- Claims an upload ticket for file byte/archive structure validation
-- Eligible ONLY for unexpired 'created' tickets or expired validation leases.
-- Never overwrites 'validated', 'processing', 'consumed', 'cleaning', or 'purged' states.
CREATE OR REPLACE FUNCTION public.claim_resume_validation(
    p_ticket_id VARCHAR(64),
    p_worker_id VARCHAR(64),
    p_lock_seconds INT DEFAULT 60
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_clean_ticket_id VARCHAR(64);
    v_clean_worker_id VARCHAR(64);
    v_ticket_row public.resume_upload_tickets%ROWTYPE;
    v_clamped_lock_seconds INT;
BEGIN
    v_clean_ticket_id := trim(p_ticket_id);
    v_clean_worker_id := trim(p_worker_id);

    IF v_clean_ticket_id IS NULL OR v_clean_ticket_id = '' THEN
        RETURN jsonb_build_object('success', false, 'status', 'INVALID_PARAMETER', 'error', 'ticket_id is required.');
    END IF;

    IF v_clean_worker_id IS NULL OR v_clean_worker_id = '' THEN
        RETURN jsonb_build_object('success', false, 'status', 'INVALID_PARAMETER', 'error', 'worker_id is required.');
    END IF;

    v_clamped_lock_seconds := LEAST(GREATEST(COALESCE(p_lock_seconds, 60), 10), 120);

    SELECT * INTO v_ticket_row
    FROM public.resume_upload_tickets
    WHERE ticket_id = v_clean_ticket_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'status', 'NOT_FOUND', 'error', 'Ticket does not exist.');
    END IF;

    -- Reject expired tickets during validation (ticket lifetime window)
    IF v_ticket_row.expires_at <= now() THEN
        RETURN jsonb_build_object('success', false, 'status', 'TICKET_EXPIRED', 'error', 'Resume upload ticket has expired.');
    END IF;

    -- Invariant: Never overwrite 'validated', 'processing', 'consumed', 'cleaning', or 'purged' states
    IF v_ticket_row.status IN ('validated', 'processing', 'consumed', 'cleaning', 'purged') THEN
        RETURN jsonb_build_object('success', false, 'status', 'INELIGIBLE_STATUS', 'error', 'Ticket is not in an eligible state for validation.');
    END IF;

    -- If currently 'validating', reject if lease is active (even for identical worker_id); permit reclamation only if expired or absent
    IF v_ticket_row.status = 'validating' THEN
        IF v_ticket_row.locked_until IS NOT NULL AND v_ticket_row.locked_until > now() THEN
            RETURN jsonb_build_object('success', false, 'status', 'IN_FLIGHT_CONFLICT', 'message', 'Ticket validation is actively in progress.');
        END IF;
    ELSIF v_ticket_row.status != 'created' THEN
        -- Defensive guard: Must be 'created' or 'validating'
        RETURN jsonb_build_object('success', false, 'status', 'INELIGIBLE_STATUS', 'error', 'Ticket status must be created or validating.');
    END IF;

    -- Claim ticket for validation
    UPDATE public.resume_upload_tickets
    SET status = 'validating',
        lease_stage = 'validation',
        worker_id = v_clean_worker_id,
        locked_until = now() + (v_clamped_lock_seconds || ' seconds')::INTERVAL,
        updated_at = now()
    WHERE ticket_id = v_ticket_row.ticket_id;

    RETURN jsonb_build_object(
        'success', true,
        'status', 'VALIDATION_CLAIMED',
        'ticket_id', v_ticket_row.ticket_id,
        'submission_id', v_ticket_row.submission_id,
        'storage_path', v_ticket_row.storage_path,
        'expected_mime', v_ticket_row.expected_mime,
        'file_size_bytes', v_ticket_row.file_size_bytes
    );
END;
$$;

-- Procedure 6: mark_resume_validated
-- Transitions ticket to validated upon successful byte & archive inspection
-- Requires matching worker, active 'validation' lease, unexpired worker lease, and unexpired ticket lifetime
CREATE OR REPLACE FUNCTION public.mark_resume_validated(
    p_ticket_id VARCHAR(64),
    p_worker_id VARCHAR(64)
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_clean_ticket_id VARCHAR(64);
    v_clean_worker_id VARCHAR(64);
    v_ticket_row public.resume_upload_tickets%ROWTYPE;
BEGIN
    v_clean_ticket_id := trim(p_ticket_id);
    v_clean_worker_id := trim(p_worker_id);

    IF v_clean_ticket_id IS NULL OR v_clean_ticket_id = '' OR v_clean_worker_id IS NULL OR v_clean_worker_id = '' THEN
        RETURN FALSE;
    END IF;

    SELECT * INTO v_ticket_row
    FROM public.resume_upload_tickets
    WHERE ticket_id = v_clean_ticket_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;

    -- Strict verification:
    -- 1. Status must be 'validating'
    -- 2. Lease stage must be 'validation'
    -- 3. Worker must match p_worker_id
    -- 4. Worker lease locked_until must NOT be expired
    -- 5. Overall ticket expires_at must NOT be expired
    IF v_ticket_row.status != 'validating'
       OR v_ticket_row.lease_stage != 'validation'
       OR v_ticket_row.worker_id != v_clean_worker_id
       OR v_ticket_row.locked_until <= now()
       OR v_ticket_row.expires_at <= now() THEN
        RETURN FALSE;
    END IF;

    UPDATE public.resume_upload_tickets
    SET status = 'validated',
        lease_stage = NULL,
        worker_id = NULL,
        locked_until = NULL,
        updated_at = now()
    WHERE ticket_id = v_ticket_row.ticket_id;

    RETURN TRUE;
END;
$$;

-- Procedure 7: claim_resume_cleanup_tickets
-- Claims abandoned, failed, or expired upload tickets for Storage deletion using FOR UPDATE SKIP LOCKED
-- Safely cleans expired/abandoned 'validated' tickets without racing with active application processing
CREATE OR REPLACE FUNCTION public.claim_resume_cleanup_tickets(
    p_worker_id VARCHAR(64),
    p_batch_size INT DEFAULT 10,
    p_lock_seconds INT DEFAULT 60
)
RETURNS TABLE (ticket_id VARCHAR(64), storage_path VARCHAR(500))
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_clean_worker_id VARCHAR(64);
    v_clamped_batch_size INT;
    v_clamped_lock_seconds INT;
BEGIN
    v_clean_worker_id := trim(p_worker_id);
    IF v_clean_worker_id IS NULL OR v_clean_worker_id = '' THEN
        RAISE EXCEPTION 'INVALID_PARAMETER: worker_id is required.';
    END IF;

    v_clamped_batch_size := LEAST(GREATEST(COALESCE(p_batch_size, 10), 1), 50);
    v_clamped_lock_seconds := LEAST(GREATEST(COALESCE(p_lock_seconds, 60), 10), 300);

    RETURN QUERY
    WITH eligible_tickets AS (
        SELECT t.ticket_id AS elig_id
        FROM public.resume_upload_tickets t
        WHERE (
            -- Condition 1: Abandoned created tickets whose initial lifetime window has expired
            ((t.status = 'created') AND (t.expires_at < now()))
            OR
            -- Condition 2: Abandoned validating tickets whose lifetime window has expired AND validation lease is absent or expired
            ((t.status = 'validating') AND (t.expires_at < now()) AND (t.locked_until IS NULL OR t.locked_until <= now()))
            OR
            -- Condition 3: Abandoned validated tickets whose lifetime window has expired without being consumed
            ((t.status = 'validated') AND (t.expires_at < now()))
            OR
            -- Condition 4: Stale cleaning leases where the prior cleanup worker crashed or timed out
            ((t.status = 'cleaning') AND (t.locked_until IS NOT NULL) AND (t.locked_until <= now()))
        )
        -- Explicit Operator Precedence & State Protection:
        -- Never touch processing (actively being consumed in career RPC),
        -- consumed (successfully attached to career application), or already purged tickets
        AND (t.status NOT IN ('processing', 'consumed', 'purged'))
        ORDER BY t.created_at ASC
        LIMIT v_clamped_batch_size
        FOR UPDATE SKIP LOCKED
    )
    UPDATE public.resume_upload_tickets target
    SET status = 'cleaning',
        lease_stage = 'cleanup',
        worker_id = v_clean_worker_id,
        locked_until = now() + (v_clamped_lock_seconds || ' seconds')::INTERVAL,
        cleanup_attempts = target.cleanup_attempts + 1,
        updated_at = now()
    FROM eligible_tickets e
    WHERE target.ticket_id = e.elig_id
    RETURNING target.ticket_id, target.storage_path;
END;
$$;

-- Procedure 8: finalize_resume_cleanup
-- Transitions ticket to purged after verified Storage API object deletion
-- Requires matching ticket_id, status = 'cleaning', lease_stage = 'cleanup',
-- matching worker_id, and unexpired cleanup lease (locked_until IS NOT NULL AND locked_until > now())
CREATE OR REPLACE FUNCTION public.finalize_resume_cleanup(
    p_ticket_id VARCHAR(64),
    p_worker_id VARCHAR(64)
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_clean_ticket_id VARCHAR(64);
    v_clean_worker_id VARCHAR(64);
BEGIN
    v_clean_ticket_id := trim(p_ticket_id);
    v_clean_worker_id := trim(p_worker_id);

    IF v_clean_ticket_id IS NULL OR v_clean_ticket_id = '' OR v_clean_worker_id IS NULL OR v_clean_worker_id = '' THEN
        RETURN FALSE;
    END IF;

    UPDATE public.resume_upload_tickets
    SET status = 'purged',
        lease_stage = NULL,
        worker_id = NULL,
        locked_until = NULL,
        updated_at = now()
    WHERE ticket_id = v_clean_ticket_id
      AND status = 'cleaning'
      AND lease_stage = 'cleanup'
      AND worker_id = v_clean_worker_id
      AND locked_until IS NOT NULL
      AND locked_until > now();

    RETURN FOUND;
END;
$$;

-- ----------------------------------------------------------------------------
-- 6. FUNCTION OWNERSHIP & ACCESS PRIVILEGES
-- ----------------------------------------------------------------------------

-- Exact signature ownership
ALTER FUNCTION public.resolve_intake_company(JSONB) OWNER TO postgres;
ALTER FUNCTION public.claim_intake_submission(VARCHAR, VARCHAR, VARCHAR, INT) OWNER TO postgres;
ALTER FUNCTION public.process_intake_submission(VARCHAR, VARCHAR, JSONB) OWNER TO postgres;
ALTER FUNCTION public.claim_calculator_run(VARCHAR, VARCHAR, INT) OWNER TO postgres;
ALTER FUNCTION public.process_calculator_run(VARCHAR, VARCHAR, VARCHAR, UUID, VARCHAR, JSONB, JSONB) OWNER TO postgres;
ALTER FUNCTION public.claim_resume_validation(VARCHAR, VARCHAR, INT) OWNER TO postgres;
ALTER FUNCTION public.mark_resume_validated(VARCHAR, VARCHAR) OWNER TO postgres;
ALTER FUNCTION public.claim_resume_cleanup_tickets(VARCHAR, INT, INT) OWNER TO postgres;
ALTER FUNCTION public.finalize_resume_cleanup(VARCHAR, VARCHAR) OWNER TO postgres;

-- Exact signature revocations from public access tiers
REVOKE ALL ON FUNCTION public.resolve_intake_company(JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_intake_submission(VARCHAR, VARCHAR, VARCHAR, INT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.process_intake_submission(VARCHAR, VARCHAR, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_calculator_run(VARCHAR, VARCHAR, INT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.process_calculator_run(VARCHAR, VARCHAR, VARCHAR, UUID, VARCHAR, JSONB, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_resume_validation(VARCHAR, VARCHAR, INT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.mark_resume_validated(VARCHAR, VARCHAR) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_resume_cleanup_tickets(VARCHAR, INT, INT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finalize_resume_cleanup(VARCHAR, VARCHAR) FROM PUBLIC, anon, authenticated;

-- Exact signature execute grants to service_role exclusively
GRANT EXECUTE ON FUNCTION public.resolve_intake_company(JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.claim_intake_submission(VARCHAR, VARCHAR, VARCHAR, INT) TO service_role;
GRANT EXECUTE ON FUNCTION public.process_intake_submission(VARCHAR, VARCHAR, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.claim_calculator_run(VARCHAR, VARCHAR, INT) TO service_role;
GRANT EXECUTE ON FUNCTION public.process_calculator_run(VARCHAR, VARCHAR, VARCHAR, UUID, VARCHAR, JSONB, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.claim_resume_validation(VARCHAR, VARCHAR, INT) TO service_role;
GRANT EXECUTE ON FUNCTION public.mark_resume_validated(VARCHAR, VARCHAR) TO service_role;
GRANT EXECUTE ON FUNCTION public.claim_resume_cleanup_tickets(VARCHAR, INT, INT) TO service_role;
GRANT EXECUTE ON FUNCTION public.finalize_resume_cleanup(VARCHAR, VARCHAR) TO service_role;

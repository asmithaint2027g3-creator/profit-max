-- ============================================================================
-- PROFITMACHINES DATABASE INITIALIZATION MIGRATION V4
-- Target Engine: PostgreSQL 17.x (Supabase Cloud)
-- Project Reference: brgobgetcpnybaujxpwg (ProfitMachines_Backend)
-- Mode: Production-Hardened, Defensive-Security, Migration V4
-- Deployment Standard: Supabase CLI Versioned Migration
-- Tracking File: supabase/migrations/20261129000000_init_profitmachines_core_v4.sql
-- ============================================================================

-- NOTE ON IDEMPOTENCY & VERSIONED MIGRATIONS:
-- This migration script is designed to be executed as a versioned migration
-- tracked by the Supabase CLI migration engine (in supabase_migrations.schema_migrations).
-- It is not intended to repair pre-existing drifted schemas in place.
-- In production, the Supabase CLI guarantees that this script is applied exactly once.

-- ----------------------------------------------------------------------------
-- 0. EXTENSIONS & PREREQUISITES
-- ----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. UTILITY FUNCTIONS & TRIGGER PROCEDURES
-- ----------------------------------------------------------------------------

-- Automatic updated_at timestamp advancing function
-- Uses now() directly for proper timezone-aware TIMESTAMPTZ evaluation
CREATE OR REPLACE FUNCTION public.set_updated_at_timestamp()
RETURNS TRIGGER 
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

-- Mathematically exact IPv4 (/24) and IPv6 (/48) IP truncation helper
-- Uses inet(network(set_masklen(ip, prefix))) to strictly zero all host bits
CREATE OR REPLACE FUNCTION public.anonymize_ip_address(ip INET)
RETURNS INET 
LANGUAGE plpgsql 
IMMUTABLE
AS $$
BEGIN
    IF ip IS NULL THEN
        RETURN NULL;
    ELSIF family(ip) = 4 THEN
        -- Zero host octet for IPv4 (e.g., 198.51.100.123 -> 198.51.100.0/24)
        RETURN inet(network(set_masklen(ip, 24)));
    ELSIF family(ip) = 6 THEN
        -- Zero interface/subnet IDs for IPv6 (e.g., 2001:db8:85a3:8d3:1319:: -> 2001:db8:85a3::/48)
        RETURN inet(network(set_masklen(ip, 48)));
    ELSE
        RETURN NULL;
    END IF;
END;
$$;

-- Hardened append-only enforcement function for public.audit_logs
-- Rejects all DELETE, TRUNCATE, and standard UPDATE operations.
-- Permits UPDATE strictly if executed within the privileged maintenance procedure context,
-- with an active transaction-local token, and ONLY if ip_address is being masked.
-- NOTE: In PostgreSQL, superusers (e.g., supabase_admin) or users altering table triggers
-- can bypass trigger protections; this trigger provides application-level and role-level defense.
CREATE OR REPLACE FUNCTION public.prevent_audit_log_tampering()
RETURNS TRIGGER 
LANGUAGE plpgsql
AS $$
DECLARE
    is_maintenance_token_valid BOOLEAN;
BEGIN
    -- Absolute prohibition: DELETE operations are never permitted under any circumstances
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'audit_logs entries are immutable and append-only. DELETE operations are strictly prohibited.';
    END IF;

    -- Evaluate whether privileged maintenance mode is active in the current transaction
    is_maintenance_token_valid := COALESCE(
        current_setting('profitmachines.maintenance_active', true) = 'valid_token_active', 
        false
    );

    IF TG_OP = 'UPDATE' THEN
        -- Security Gate 1: Caller must be the database owner (running under maintenance procedure context)
        IF CURRENT_USER NOT IN ('postgres', 'supabase_admin') THEN
            RAISE EXCEPTION 'Unauthorized role % attempted to modify audit_logs.', CURRENT_USER;
        END IF;

        -- Security Gate 2: The transaction-local token must be verified
        IF NOT is_maintenance_token_valid THEN
            RAISE EXCEPTION 'audit_logs entries are immutable. UPDATE operations require authorized maintenance context.';
        END IF;

        -- Security Gate 3: All non-IP columns must be strictly identical (bitwise immutable)
        IF NEW.id = OLD.id
           AND NEW.lead_id IS NOT DISTINCT FROM OLD.lead_id
           AND NEW.event_name = OLD.event_name
           AND NEW.event_category = OLD.event_category
           AND NEW.geo_country IS NOT DISTINCT FROM OLD.geo_country
           AND NEW.geo_city IS NOT DISTINCT FROM OLD.geo_city
           AND NEW.user_agent IS NOT DISTINCT FROM OLD.user_agent
           AND NEW.metadata = OLD.metadata
           AND NEW.created_at = OLD.created_at THEN
           
            -- Security Gate 4: ip_address can ONLY change to its exact truncated derivative
            IF NEW.ip_address = public.anonymize_ip_address(OLD.ip_address) THEN
                RETURN NEW;
            ELSE
                RAISE EXCEPTION 'Audit maintenance violation: ip_address can only be modified to its valid truncated CIDR.';
            END IF;
        ELSE
            RAISE EXCEPTION 'Audit maintenance violation: Tampering detected. All fields except ip_address are strictly immutable.';
        END IF;
    END IF;

    RAISE EXCEPTION 'audit_logs entries are immutable and append-only. % operations are denied.', TG_OP;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. CORE SCHEMAS & TABLES
-- ----------------------------------------------------------------------------

-- Table 1: companies (Enterprise firmographic entities & deduplication hub)
CREATE TABLE IF NOT EXISTS public.companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    domain VARCHAR(255) NULL,
    name VARCHAR(255) NOT NULL,
    normalized_name VARCHAR(255) NOT NULL,
    website VARCHAR(500) NULL,
    industry VARCHAR(120) NULL,
    sub_industry VARCHAR(120) NULL,
    annual_revenue VARCHAR(64) NULL,
    headcount VARCHAR(64) NULL,
    country VARCHAR(100) NULL,
    state VARCHAR(100) NULL,
    city VARCHAR(100) NULL,
    is_ambiguous BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table 2: leads (Central business contact ledger & attribution origin)
CREATE TABLE IF NOT EXISTS public.leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NULL REFERENCES public.companies(id) ON DELETE SET NULL,
    submission_id VARCHAR(64) NOT NULL UNIQUE,
    full_name VARCHAR(255) NOT NULL,
    first_name VARCHAR(120) NULL,
    last_name VARCHAR(120) NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NULL,
    designation VARCHAR(150) NULL,
    submission_type VARCHAR(50) NOT NULL DEFAULT 'inbound_lead',
    status VARCHAR(32) NOT NULL DEFAULT 'new',
    visitor_id VARCHAR(64) NULL,
    session_id VARCHAR(64) NULL,
    ip_address INET NULL,
    user_agent TEXT NULL,
    source VARCHAR(150) NULL,
    utm_source VARCHAR(100) NULL,
    utm_medium VARCHAR(100) NULL,
    utm_campaign VARCHAR(150) NULL,
    utm_term VARCHAR(150) NULL,
    utm_content VARCHAR(150) NULL,
    message TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_leads_submission_type CHECK (
        submission_type IN ('inbound_lead', 'consultation', 'diagnostic', 'expert_consulting')
    )
);

-- Table 3: consultations (Executive booking sessions & scheduled inquiries)
CREATE TABLE IF NOT EXISTS public.consultations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
    interest_area VARCHAR(150) NULL,
    target_timeline VARCHAR(64) NULL,
    preferred_date DATE NULL,
    preferred_time_slot VARCHAR(100) NULL,
    primary_challenge VARCHAR(255) NULL,
    scope_notes TEXT NULL,
    consent_given BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table 4: diagnostics (Profit pool leakage assessments & scorecards)
CREATE TABLE IF NOT EXISTS public.diagnostics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
    score NUMERIC(5,2) NULL,
    estimated_leakage NUMERIC(15,2) NULL,
    primary_leakage_area VARCHAR(150) NULL,
    assessment_answers JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table 5: partner_applications (Ecosystem agency & alliance network intakes)
CREATE TABLE IF NOT EXISTS public.partner_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NULL REFERENCES public.companies(id) ON DELETE SET NULL,
    submission_id VARCHAR(64) NOT NULL UNIQUE,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NULL,
    partner_type VARCHAR(100) NULL,
    primary_region VARCHAR(100) NULL,
    value_proposition TEXT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'new',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table 6: career_applications (Recruiting intake with private storage links)
CREATE TABLE IF NOT EXISTS public.career_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id VARCHAR(64) NOT NULL UNIQUE,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NULL,
    role_applied VARCHAR(150) NOT NULL,
    experience_level VARCHAR(64) NULL,
    portfolio_url VARCHAR(500) NULL,
    resume_storage_path VARCHAR(500) NULL,
    cover_note TEXT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'new',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table 7: calculator_runs (Sales & marketing debt computation events)
CREATE TABLE IF NOT EXISTS public.calculator_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lead_id UUID NULL REFERENCES public.leads(id) ON DELETE SET NULL,
    visitor_id VARCHAR(64) NULL,
    calculator_name VARCHAR(100) NOT NULL,
    input_parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
    calculated_results JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table 8: audit_logs (Immutable security audit stream & intake telemetrics)
-- NOTE: Intentionally loosely coupled (no foreign key constraint to leads)
-- to avoid cascade conflicts with the append-only trigger.
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lead_id UUID NULL,
    event_name VARCHAR(100) NOT NULL,
    event_category VARCHAR(50) NOT NULL,
    ip_address INET NULL,
    geo_country VARCHAR(100) NULL,
    geo_city VARCHAR(100) NULL,
    user_agent TEXT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. AUTOMATED TRIGGERS
-- ----------------------------------------------------------------------------

-- Trigger for companies.updated_at
DROP TRIGGER IF EXISTS trg_companies_updated_at ON public.companies;
CREATE TRIGGER trg_companies_updated_at
BEFORE UPDATE ON public.companies
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at_timestamp();

-- Trigger for leads.updated_at
DROP TRIGGER IF EXISTS trg_leads_updated_at ON public.leads;
CREATE TRIGGER trg_leads_updated_at
BEFORE UPDATE ON public.leads
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at_timestamp();

-- Trigger for append-only audit_logs
DROP TRIGGER IF EXISTS trg_audit_logs_prevent_tampering ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_prevent_tampering
BEFORE UPDATE OR DELETE ON public.audit_logs
FOR EACH ROW
EXECUTE FUNCTION public.prevent_audit_log_tampering();

-- ----------------------------------------------------------------------------
-- 4. PERFORMANCE & RELATIONAL INDEXES
-- ----------------------------------------------------------------------------

-- companies: Case-insensitive uniqueness excluding NULL and empty strings
CREATE UNIQUE INDEX IF NOT EXISTS idx_companies_domain_unique 
    ON public.companies (lower(trim(domain))) 
    WHERE domain IS NOT NULL AND trim(domain) != '';
CREATE INDEX IF NOT EXISTS idx_companies_normalized_name 
    ON public.companies (normalized_name);
CREATE INDEX IF NOT EXISTS idx_companies_created_at 
    ON public.companies (created_at DESC);

-- leads indexes
CREATE INDEX IF NOT EXISTS idx_leads_company_id 
    ON public.leads (company_id);
CREATE INDEX IF NOT EXISTS idx_leads_email 
    ON public.leads (email);
CREATE INDEX IF NOT EXISTS idx_leads_visitor_id 
    ON public.leads (visitor_id);
CREATE INDEX IF NOT EXISTS idx_leads_session_id 
    ON public.leads (session_id);
CREATE INDEX IF NOT EXISTS idx_leads_status 
    ON public.leads (status);
CREATE INDEX IF NOT EXISTS idx_leads_submission_type 
    ON public.leads (submission_type);
CREATE INDEX IF NOT EXISTS idx_leads_created_at 
    ON public.leads (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_utm_campaign 
    ON public.leads (utm_campaign) WHERE utm_campaign IS NOT NULL;

-- consultations indexes
CREATE INDEX IF NOT EXISTS idx_consultations_lead_id 
    ON public.consultations (lead_id);
CREATE INDEX IF NOT EXISTS idx_consultations_preferred_date 
    ON public.consultations (preferred_date);

-- diagnostics indexes & GIN index
CREATE INDEX IF NOT EXISTS idx_diagnostics_lead_id 
    ON public.diagnostics (lead_id);
CREATE INDEX IF NOT EXISTS idx_diagnostics_estimated_leakage 
    ON public.diagnostics (estimated_leakage DESC);
CREATE INDEX IF NOT EXISTS idx_diagnostics_assessment_answers_gin 
    ON public.diagnostics USING gin (assessment_answers);

-- partner_applications indexes
CREATE INDEX IF NOT EXISTS idx_partner_applications_company_id 
    ON public.partner_applications (company_id);
CREATE INDEX IF NOT EXISTS idx_partner_applications_email 
    ON public.partner_applications (email);
CREATE INDEX IF NOT EXISTS idx_partner_applications_status 
    ON public.partner_applications (status);

-- career_applications indexes
CREATE INDEX IF NOT EXISTS idx_career_applications_email 
    ON public.career_applications (email);
CREATE INDEX IF NOT EXISTS idx_career_applications_role_applied 
    ON public.career_applications (role_applied);
CREATE INDEX IF NOT EXISTS idx_career_applications_status 
    ON public.career_applications (status);

-- calculator_runs indexes & GIN indexes
CREATE INDEX IF NOT EXISTS idx_calculator_runs_lead_id 
    ON public.calculator_runs (lead_id);
CREATE INDEX IF NOT EXISTS idx_calculator_runs_calculator_name 
    ON public.calculator_runs (calculator_name);
CREATE INDEX IF NOT EXISTS idx_calculator_runs_input_parameters_gin 
    ON public.calculator_runs USING gin (input_parameters);
CREATE INDEX IF NOT EXISTS idx_calculator_runs_calculated_results_gin 
    ON public.calculator_runs USING gin (calculated_results);

-- audit_logs indexes & GIN index (lead_id indexed for loose join capability)
CREATE INDEX IF NOT EXISTS idx_audit_logs_lead_id 
    ON public.audit_logs (lead_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_event_name 
    ON public.audit_logs (event_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_event_category 
    ON public.audit_logs (event_category);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at 
    ON public.audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_metadata_gin 
    ON public.audit_logs USING gin (metadata);

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS) & GRANULAR ACCESS CONTROL
-- ----------------------------------------------------------------------------

-- Enable RLS across all 8 tables
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diagnostics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calculator_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 5A. Explicit Default-Deny: Revoke all direct privileges from public web roles
REVOKE ALL ON TABLE public.companies FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.leads FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.consultations FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.diagnostics FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.partner_applications FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.career_applications FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.calculator_runs FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.audit_logs FROM PUBLIC, anon, authenticated;

-- 5B. Business Tables Grants for service_role (Ingestion & Processing Backend)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.companies TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.leads TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.consultations TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.diagnostics TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.partner_applications TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.career_applications TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.calculator_runs TO service_role;

-- 5C. Granular Hardening on audit_logs: Grant ONLY SELECT and INSERT to service_role
REVOKE ALL ON TABLE public.audit_logs FROM service_role;
GRANT SELECT, INSERT ON TABLE public.audit_logs TO service_role;

-- Explicit defense-in-depth: Deny destructive verbs on audit_logs across all roles
REVOKE UPDATE, DELETE, TRUNCATE ON TABLE public.audit_logs FROM PUBLIC, anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 6. PRIVATE SUPABASE STORAGE CONFIGURATION ('resumes')
-- ----------------------------------------------------------------------------

-- Provision the private bucket in storage.buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'resumes',
    'resumes',
    false, -- Strictly private bucket
    10485760, -- 10 MB maximum upload size
    ARRAY[
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
)
ON CONFLICT (id) DO UPDATE SET
    public = false,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY[
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

-- NOTE: storage.objects has RLS enabled by default in Supabase.
-- With public = false and no policies granted to anon or authenticated on 'resumes',
-- direct public and web access is denied by default.
-- Server-side backend operations utilize service_role, which possesses rolbypassrls.

-- ----------------------------------------------------------------------------
-- 7. PRIVILEGED RETENTION & IP TRUNCATION PROCEDURE
-- ----------------------------------------------------------------------------

-- Controlled procedure for 90-day connection IP truncation.
-- NOTE: Not automatically scheduled. Must be triggered via authenticated maintenance runner.
-- Hardened with SECURITY DEFINER, explicit search_path, and EXECUTE restrictions.
CREATE OR REPLACE PROCEDURE public.maintenance_anonymize_retention()
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    cutoff_timestamp TIMESTAMPTZ := now() - INTERVAL '90 days';
    leads_count INT := 0;
    audit_count INT := 0;
BEGIN
    -- 1. Truncate leads.ip_address older than 90 days
    WITH updated_leads AS (
        UPDATE public.leads
        SET ip_address = public.anonymize_ip_address(ip_address)
        WHERE created_at < cutoff_timestamp
          AND ip_address IS NOT NULL
          AND (
              (family(ip_address) = 4 AND masklen(ip_address) > 24) OR
              (family(ip_address) = 6 AND masklen(ip_address) > 48)
          )
        RETURNING id
    )
    SELECT count(*) INTO leads_count FROM updated_leads;

    -- 2. Truncate audit_logs.ip_address older than 90 days
    -- Set the internal transaction-local token verified by prevent_audit_log_tampering()
    PERFORM set_config('profitmachines.maintenance_active', 'valid_token_active', true);

    WITH updated_audit AS (
        UPDATE public.audit_logs
        SET ip_address = public.anonymize_ip_address(ip_address)
        WHERE created_at < cutoff_timestamp
          AND ip_address IS NOT NULL
          AND (
              (family(ip_address) = 4 AND masklen(ip_address) > 24) OR
              (family(ip_address) = 6 AND masklen(ip_address) > 48)
          )
        RETURNING id
    )
    SELECT count(*) INTO audit_count FROM updated_audit;

    -- Reset the transaction-local token
    PERFORM set_config('profitmachines.maintenance_active', 'inactive', true);

    RAISE NOTICE 'Maintenance completed: Truncated % leads and % audit logs created prior to %', 
        leads_count, audit_count, cutoff_timestamp;
EXCEPTION
    WHEN OTHERS THEN
        -- Transaction rollback ensures SET LOCAL settings are wiped automatically
        RAISE EXCEPTION 'Retention maintenance failed and was rolled back cleanly: %', SQLERRM;
END;
$$;

-- Explicitly ensure postgres ownership of the SECURITY DEFINER procedure
ALTER PROCEDURE public.maintenance_anonymize_retention() OWNER TO postgres;

-- Revoke execution from public roles and grant strictly to service_role
REVOKE ALL ON PROCEDURE public.maintenance_anonymize_retention() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON PROCEDURE public.maintenance_anonymize_retention() TO service_role;

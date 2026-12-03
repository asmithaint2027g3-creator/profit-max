-- ============================================================================
-- PROFITMACHINES USER APPLICATION ACCESS & DURABLE SHEETS LOGGING QUEUE
-- Target Engine: PostgreSQL 17.x (Supabase Cloud)
-- Non-Destructive Additive Migration (Preserves all existing tables & triggers)
-- ============================================================================

-- 1. user_application_access: Authoritative per-user application assignments
CREATE TABLE IF NOT EXISTS public.user_application_access (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.platform_users(id) ON DELETE CASCADE,
    application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
    access_level VARCHAR(32) NOT NULL DEFAULT 'standard',
    status VARCHAR(24) NOT NULL DEFAULT 'Active',
    granted_by VARCHAR(100) NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_user_application_access UNIQUE (user_id, application_id),
    CONSTRAINT chk_uaa_access_level CHECK (access_level IN ('standard', 'manager', 'admin')),
    CONSTRAINT chk_uaa_status CHECK (status IN ('Active', 'Revoked'))
);

CREATE INDEX IF NOT EXISTS idx_uaa_user_id ON public.user_application_access (user_id);
CREATE INDEX IF NOT EXISTS idx_uaa_application_id ON public.user_application_access (application_id);

-- 2. sheets_delivery_queue: Durable retry & idempotency queue for Google Sheets logging
CREATE TABLE IF NOT EXISTS public.sheets_delivery_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id VARCHAR(100) NOT NULL UNIQUE,
    tab_name VARCHAR(80) NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    status VARCHAR(24) NOT NULL DEFAULT 'pending',
    attempts INTEGER NOT NULL DEFAULT 0,
    last_error TEXT NULL,
    correlation_id VARCHAR(100) NULL,
    next_retry_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    delivered_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_sdq_status CHECK (status IN ('pending', 'delivered', 'failed'))
);

CREATE INDEX IF NOT EXISTS idx_sdq_status_retry ON public.sheets_delivery_queue (status, next_retry_at);
CREATE INDEX IF NOT EXISTS idx_sdq_tab_name ON public.sheets_delivery_queue (tab_name);

-- 3. Performance indexes on existing audit_logs for Admin Dashboard filters
CREATE INDEX IF NOT EXISTS idx_audit_logs_category_created
    ON public.audit_logs (event_category, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_name_created
    ON public.audit_logs (event_name, created_at DESC);

-- 4. Triggers for updated_at
DROP TRIGGER IF EXISTS trg_user_application_access_updated_at ON public.user_application_access;
CREATE TRIGGER trg_user_application_access_updated_at
BEFORE UPDATE ON public.user_application_access
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_sheets_delivery_queue_updated_at ON public.sheets_delivery_queue;
CREATE TRIGGER trg_sheets_delivery_queue_updated_at
BEFORE UPDATE ON public.sheets_delivery_queue
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();

-- 5. Row Level Security: Strictly service_role only
ALTER TABLE public.user_application_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sheets_delivery_queue ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.user_application_access FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.sheets_delivery_queue FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_application_access TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sheets_delivery_queue TO service_role;

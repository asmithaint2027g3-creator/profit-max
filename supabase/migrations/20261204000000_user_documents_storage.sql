-- ============================================================================
-- PROFITMACHINES PRIVATE USER DOCUMENTS METADATA & STORAGE MIGRATION
-- Target Engine: PostgreSQL 17.x (Supabase Cloud)
-- Additive Migration: Document Upload & Secure Storage Only
-- ============================================================================

-- 1. Private Storage Bucket ('user-documents')
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'user-documents',
    'user-documents',
    false,
    10485760, -- 10 MB per file
    ARRAY[
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/csv',
        'application/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/png',
        'image/jpeg'
    ]
)
ON CONFLICT (id) DO NOTHING;

-- 2. user_documents: Per-user private document registry (future-ready for extraction)
CREATE TABLE IF NOT EXISTS public.user_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.platform_users(id) ON DELETE CASCADE,
    resource_type VARCHAR(32) NOT NULL,
    resource_id VARCHAR(120) NOT NULL,
    resource_name VARCHAR(255) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    storage_bucket VARCHAR(64) NOT NULL DEFAULT 'user-documents',
    storage_path VARCHAR(500) NOT NULL UNIQUE,
    mime_type VARCHAR(150) NOT NULL,
    file_extension VARCHAR(16) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    upload_status VARCHAR(32) NOT NULL DEFAULT 'pending',
    processing_status VARCHAR(32) NOT NULL DEFAULT 'pending_future_phase',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_user_documents_resource_type CHECK (
        resource_type IN ('tool', 'model', 'dashboard')
    ),
    CONSTRAINT chk_user_documents_upload_status CHECK (
        upload_status IN ('pending', 'uploaded', 'failed', 'deleted')
    ),
    CONSTRAINT chk_user_documents_processing_status CHECK (
        processing_status IN ('pending_future_phase', 'queued', 'completed', 'failed')
    )
);

CREATE INDEX IF NOT EXISTS idx_user_documents_user_id
    ON public.user_documents (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_documents_resource
    ON public.user_documents (user_id, resource_type, resource_id);

-- 3. Trigger for updated_at
DROP TRIGGER IF EXISTS trg_user_documents_updated_at ON public.user_documents;
CREATE TRIGGER trg_user_documents_updated_at
BEFORE UPDATE ON public.user_documents
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();

-- 4. Row Level Security: Strictly service_role (backend enforces user_id ownership)
ALTER TABLE public.user_documents ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.user_documents FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_documents TO service_role;

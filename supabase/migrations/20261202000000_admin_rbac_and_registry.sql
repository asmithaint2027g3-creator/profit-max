-- ============================================================================
-- PROFITMACHINES ADDITIVE ADMIN RBAC, APP REGISTRY & GOVERNANCE MIGRATION
-- Target Engine: PostgreSQL 17.x (Supabase Cloud)
-- Non-Destructive Additive Migration (Preserves all existing v4/m5 tables)
-- ============================================================================

-- 1. platform_users: Authoritative enterprise user, admin, and role store
CREATE TABLE IF NOT EXISTS public.platform_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(255) NOT NULL,
    mobile VARCHAR(50) NULL,
    company VARCHAR(255) NULL,
    job_title VARCHAR(150) NULL,
    country VARCHAR(100) NULL,
    industry VARCHAR(120) NULL,
    headcount VARCHAR(64) NULL,
    role VARCHAR(40) NOT NULL DEFAULT 'USER',
    account_status VARCHAR(32) NOT NULL DEFAULT 'Active',
    email_verified BOOLEAN NOT NULL DEFAULT true,
    password_hash TEXT NOT NULL,
    auth_provider VARCHAR(32) NOT NULL DEFAULT 'supabase',
    last_login_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_platform_users_role CHECK (
        role IN (
            'SUPER_ADMIN',
            'ADMIN',
            'OPERATIONS_MANAGER',
            'SALES_MANAGER',
            'CONTENT_MANAGER',
            'ANALYST',
            'USER'
        )
    ),
    CONSTRAINT chk_platform_users_status CHECK (
        account_status IN ('Active', 'Pending', 'Suspended')
    )
);

CREATE INDEX IF NOT EXISTS idx_platform_users_role ON public.platform_users (role);
CREATE INDEX IF NOT EXISTS idx_platform_users_status ON public.platform_users (account_status);

-- 2. bootstrap_state: Enforces one-time Super Admin provisioning
CREATE TABLE IF NOT EXISTS public.bootstrap_state (
    id SMALLINT PRIMARY KEY DEFAULT 1,
    completed BOOLEAN NOT NULL DEFAULT false,
    bootstrapped_user_id VARCHAR(100) NULL,
    completed_at TIMESTAMPTZ NULL,
    CONSTRAINT chk_bootstrap_singleton CHECK (id = 1)
);

INSERT INTO public.bootstrap_state (id, completed)
VALUES (1, false)
ON CONFLICT (id) DO NOTHING;

-- 3. applications: Central registry for ProfitMachines web applications
CREATE TABLE IF NOT EXISTS public.applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    category VARCHAR(100) NOT NULL DEFAULT 'Enterprise Platform',
    app_url VARCHAR(500) NOT NULL,
    icon VARCHAR(64) NOT NULL DEFAULT 'Layers',
    status VARCHAR(32) NOT NULL DEFAULT 'Active',
    deployment_status VARCHAR(32) NOT NULL DEFAULT 'Unverified',
    access_type VARCHAR(32) NOT NULL DEFAULT 'Role-Restricted',
    publication_status VARCHAR(32) NOT NULL DEFAULT 'Published',
    allowed_roles TEXT[] NOT NULL DEFAULT ARRAY['SUPER_ADMIN', 'ADMIN', 'USER'],
    created_by VARCHAR(100) NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_applications_status CHECK (status IN ('Active', 'Disabled', 'Maintenance')),
    CONSTRAINT chk_applications_deployment CHECK (deployment_status IN ('Verified', 'Staging', 'Unverified')),
    CONSTRAINT chk_applications_access CHECK (access_type IN ('Public', 'Authenticated', 'Role-Restricted')),
    CONSTRAINT chk_applications_publication CHECK (publication_status IN ('Published', 'Draft', 'Archived'))
);

-- 4. role_permissions: Configurable RBAC matrix
CREATE TABLE IF NOT EXISTS public.role_permissions (
    role VARCHAR(40) NOT NULL,
    permission VARCHAR(80) NOT NULL,
    updated_by VARCHAR(100) NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (role, permission)
);

-- 5. platform_content: Safe editable announcements & page metadata registry
CREATE TABLE IF NOT EXISTS public.platform_content (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_key VARCHAR(120) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    content_type VARCHAR(40) NOT NULL DEFAULT 'Announcement',
    body TEXT NOT NULL DEFAULT '',
    meta_title VARCHAR(255) NULL,
    meta_description TEXT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'Draft',
    updated_by VARCHAR(100) NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_platform_content_status CHECK (status IN ('Published', 'Draft', 'Archived'))
);

-- 6. platform_settings: Non-secret operational platform preferences
CREATE TABLE IF NOT EXISTS public.platform_settings (
    setting_key VARCHAR(100) PRIMARY KEY,
    setting_value JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_by VARCHAR(100) NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Triggers for updated_at
DROP TRIGGER IF EXISTS trg_platform_users_updated_at ON public.platform_users;
CREATE TRIGGER trg_platform_users_updated_at
BEFORE UPDATE ON public.platform_users
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_applications_updated_at ON public.applications;
CREATE TRIGGER trg_applications_updated_at
BEFORE UPDATE ON public.applications
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_platform_content_updated_at ON public.platform_content;
CREATE TRIGGER trg_platform_content_updated_at
BEFORE UPDATE ON public.platform_content
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();

-- 8. Row Level Security: Strictly service_role only
ALTER TABLE public.platform_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bootstrap_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.platform_users FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.bootstrap_state FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.applications FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.role_permissions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.platform_content FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.platform_settings FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.platform_users TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.bootstrap_state TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.applications TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.role_permissions TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.platform_content TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.platform_settings TO service_role;

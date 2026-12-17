-- Centralised Workflow Management & Official Jira Integration
-- Prepared for ProfitMachines Customer & Admin Applications.
-- Do not auto-execute against production without explicit approval.

CREATE TABLE IF NOT EXISTS public.workflow_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  is_default BOOLEAN NOT NULL DEFAULT false,
  stages_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  transitions_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.work_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_code TEXT NOT NULL UNIQUE,
  tenant_id TEXT NOT NULL,
  created_by_user_id TEXT NOT NULL,
  workflow_key TEXT NOT NULL DEFAULT 'standard_v1',
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  priority TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
  status TEXT NOT NULL DEFAULT 'SUBMITTED' CHECK (
    status IN (
      'SUBMITTED',
      'UNDER_ADMIN_REVIEW',
      'MORE_INFO_REQUIRED',
      'APPROVED',
      'REJECTED',
      'ASSIGNED',
      'IN_PROGRESS',
      'ON_HOLD',
      'BLOCKED',
      'UNDER_REVIEW',
      'COMPLETED'
    )
  ),
  due_date DATE,
  assigned_to_user_id TEXT,
  assigned_to_name TEXT,
  rejection_reason TEXT,
  clarification_note TEXT,
  jira_issue_id TEXT,
  jira_issue_key TEXT,
  jira_project_key TEXT,
  jira_last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_work_requests_tenant_status
  ON public.work_requests (tenant_id, status, updated_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_work_requests_jira_issue_key_unique
  ON public.work_requests (jira_issue_key)
  WHERE jira_issue_key IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.work_request_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  work_request_id UUID NOT NULL REFERENCES public.work_requests(id) ON DELETE CASCADE,
  tenant_id TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT NOT NULL,
  actor_user_id TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  reason TEXT,
  source TEXT NOT NULL DEFAULT 'ADMIN' CHECK (source IN ('CUSTOMER', 'ADMIN', 'JIRA_WEBHOOK', 'SYSTEM')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_work_request_history_req
  ON public.work_request_status_history (work_request_id, created_at ASC);

CREATE TABLE IF NOT EXISTS public.work_request_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  work_request_id UUID NOT NULL REFERENCES public.work_requests(id) ON DELETE CASCADE,
  tenant_id TEXT NOT NULL,
  author_user_id TEXT NOT NULL,
  author_role TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'CUSTOMER_VISIBLE' CHECK (visibility IN ('CUSTOMER_VISIBLE', 'INTERNAL_ONLY')),
  body TEXT NOT NULL,
  jira_comment_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_work_request_comments_req
  ON public.work_request_comments (work_request_id, created_at ASC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_work_request_comments_jira_unique
  ON public.work_request_comments (work_request_id, jira_comment_id)
  WHERE jira_comment_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.work_request_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  work_request_id UUID NOT NULL REFERENCES public.work_requests(id) ON DELETE CASCADE,
  tenant_id TEXT NOT NULL,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  content_base64 TEXT,
  uploaded_by_user_id TEXT NOT NULL,
  jira_attachment_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_work_request_attachments_req
  ON public.work_request_attachments (work_request_id, created_at ASC);

CREATE TABLE IF NOT EXISTS public.jira_admin_connections (
  id TEXT PRIMARY KEY DEFAULT 'official_jira',
  connected_by_user_id TEXT NOT NULL,
  connection_status TEXT NOT NULL DEFAULT 'DISCONNECTED' CHECK (
    connection_status IN ('DISCONNECTED', 'CONNECTED', 'RECONNECT_REQUIRED', 'ERROR')
  ),
  encrypted_tokens TEXT,
  cloud_id TEXT,
  site_name TEXT,
  site_url TEXT,
  selected_project_key TEXT,
  selected_project_name TEXT,
  selected_issue_type_id TEXT,
  selected_issue_type_name TEXT,
  status_mappings JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_sync_at TIMESTAMPTZ,
  last_error TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.jira_sync_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  work_request_id UUID REFERENCES public.work_requests(id) ON DELETE SET NULL,
  jira_issue_key TEXT,
  event_type TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('SUCCESS', 'FAILED', 'SKIPPED')),
  payload_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  error_message TEXT,
  attempts INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_jira_sync_events_created
  ON public.jira_sync_events (created_at DESC);

CREATE TABLE IF NOT EXISTS public.workflow_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_scope TEXT NOT NULL CHECK (recipient_scope IN ('CUSTOMER', 'ADMIN')),
  tenant_id TEXT NOT NULL,
  work_request_id UUID REFERENCES public.work_requests(id) ON DELETE CASCADE,
  event_key TEXT NOT NULL,
  dedupe_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workflow_notifications_recipient
  ON public.workflow_notifications (recipient_scope, tenant_id, is_read, created_at DESC);

-- Enable Row Level Security on all new tables
ALTER TABLE public.workflow_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_request_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_request_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_request_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jira_admin_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jira_sync_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_notifications ENABLE ROW LEVEL SECURITY;

-- Service-role privileges (backend enforces tenant isolation & RBAC)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workflow_definitions TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.work_requests TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.work_request_status_history TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.work_request_comments TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.work_request_attachments TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.jira_admin_connections TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.jira_sync_events TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workflow_notifications TO service_role;

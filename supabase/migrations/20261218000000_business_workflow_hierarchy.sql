-- Phase 1: Business Workflow Management Hierarchy (Additive Extension)
-- Extends 20261217000000_workflow_management_and_jira.sql without modifying existing tables.
-- Do not auto-execute against production without explicit approval.

-- 1. Reusable Admin-authored Workflow Templates (Business Objective -> Workflow)
CREATE TABLE IF NOT EXISTS public.workflow_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  business_objective TEXT NOT NULL,
  description TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  target_kpis_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by_admin_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Ordered Stages within a Workflow Template
CREATE TABLE IF NOT EXISTS public.workflow_template_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id UUID NOT NULL REFERENCES public.workflow_templates(id) ON DELETE CASCADE,
  stage_order INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  entry_criteria TEXT,
  exit_criteria TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (template_id, stage_order)
);

CREATE INDEX IF NOT EXISTS idx_wf_template_stages_order
  ON public.workflow_template_stages (template_id, stage_order);

-- 3. Worklists within a Stage (supports multiple classifications per worklist)
CREATE TABLE IF NOT EXISTS public.workflow_template_worklists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id UUID NOT NULL REFERENCES public.workflow_templates(id) ON DELETE CASCADE,
  stage_id UUID NOT NULL REFERENCES public.workflow_template_stages(id) ON DELETE CASCADE,
  worklist_order INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  classifications TEXT[] NOT NULL DEFAULT ARRAY['ROLE_BASED']::text[] CHECK (
    classifications <@ ARRAY[
      'GROUP_BASED',
      'ROLE_BASED',
      'DEPENDENCY_BASED',
      'APPROVAL_BASED',
      'EXCEPTION_BASED',
      'TIME_BASED',
      'PRIORITY_BASED',
      'SLA_BASED',
      'EVENT_TRIGGERED',
      'RECURRING'
    ]::text[]
    AND cardinality(classifications) >= 1
  ),
  assigned_group TEXT,
  assigned_role TEXT,
  priority TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
  sla_hours INTEGER CHECK (sla_hours IS NULL OR sla_hours > 0),
  recurrence_cron TEXT,
  event_trigger_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (stage_id, worklist_order)
);

CREATE INDEX IF NOT EXISTS idx_wf_template_worklists_order
  ON public.workflow_template_worklists (stage_id, worklist_order);

CREATE INDEX IF NOT EXISTS idx_wf_template_worklists_class_gin
  ON public.workflow_template_worklists USING GIN (classifications);

-- 4. Individual Actionable Tasks within a Worklist Template
CREATE TABLE IF NOT EXISTS public.workflow_template_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id UUID NOT NULL REFERENCES public.workflow_templates(id) ON DELETE CASCADE,
  stage_id UUID NOT NULL REFERENCES public.workflow_template_stages(id) ON DELETE CASCADE,
  worklist_id UUID NOT NULL REFERENCES public.workflow_template_worklists(id) ON DELETE CASCADE,
  task_key TEXT NOT NULL,
  task_order INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  assignee_type TEXT NOT NULL CHECK (assignee_type IN ('INTERNAL_TEAM', 'CUSTOMER')),
  assignee_role TEXT,
  priority TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
  sla_hours INTEGER CHECK (sla_hours IS NULL OR sla_hours > 0),
  depends_on_task_keys TEXT[] NOT NULL DEFAULT '{}'::text[],
  approval_rule TEXT NOT NULL DEFAULT 'NONE' CHECK (
    approval_rule IN ('NONE', 'ADMIN_APPROVAL', 'CUSTOMER_SIGNOFF')
  ),
  sync_to_jira BOOLEAN NOT NULL DEFAULT false,
  linked_module_route TEXT,
  linked_metric_ids TEXT[] NOT NULL DEFAULT '{}'::text[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (template_id, task_key),
  UNIQUE (worklist_id, task_order)
);

CREATE INDEX IF NOT EXISTS idx_wf_template_tasks_order
  ON public.workflow_template_tasks (worklist_id, task_order);

-- 5. Tenant-Assigned Customer Workflow Instances (Admin-assigned only)
CREATE TABLE IF NOT EXISTS public.workflow_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_code TEXT NOT NULL UNIQUE,
  tenant_id TEXT NOT NULL,
  template_id UUID NOT NULL REFERENCES public.workflow_templates(id) ON DELETE RESTRICT,
  business_objective TEXT NOT NULL,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (
    status IN ('ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED')
  ),
  assigned_by_admin_id TEXT NOT NULL,
  due_date DATE,
  jira_project_key TEXT NOT NULL DEFAULT 'PROF',
  jira_epic_key TEXT,
  kpi_targets_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wf_instances_tenant_status
  ON public.workflow_instances (tenant_id, status, updated_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_wf_instances_jira_epic_unique
  ON public.workflow_instances (jira_epic_key)
  WHERE jira_epic_key IS NOT NULL;

-- 6. Worklist Instances per Tenant Workflow Instance
CREATE TABLE IF NOT EXISTS public.workflow_instance_worklists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id UUID NOT NULL REFERENCES public.workflow_instances(id) ON DELETE CASCADE,
  tenant_id TEXT NOT NULL,
  template_worklist_id UUID REFERENCES public.workflow_template_worklists(id) ON DELETE SET NULL,
  stage_name TEXT NOT NULL,
  stage_order INTEGER NOT NULL,
  worklist_order INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  classifications TEXT[] NOT NULL DEFAULT ARRAY['ROLE_BASED']::text[] CHECK (
    classifications <@ ARRAY[
      'GROUP_BASED',
      'ROLE_BASED',
      'DEPENDENCY_BASED',
      'APPROVAL_BASED',
      'EXCEPTION_BASED',
      'TIME_BASED',
      'PRIORITY_BASED',
      'SLA_BASED',
      'EVENT_TRIGGERED',
      'RECURRING'
    ]::text[]
    AND cardinality(classifications) >= 1
  ),
  assigned_group TEXT,
  assigned_role TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (
    status IN ('LOCKED', 'PENDING', 'IN_PROGRESS', 'UNDER_REVIEW', 'COMPLETED', 'BLOCKED')
  ),
  sla_hours INTEGER CHECK (sla_hours IS NULL OR sla_hours > 0),
  due_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wf_instance_worklists_inst
  ON public.workflow_instance_worklists (instance_id, stage_order, worklist_order);

CREATE INDEX IF NOT EXISTS idx_wf_instance_worklists_tenant
  ON public.workflow_instance_worklists (tenant_id, status);

-- 7. Individual Task Instances (Customer & Internal Team + Jira PROF mapping)
CREATE TABLE IF NOT EXISTS public.workflow_instance_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id UUID NOT NULL REFERENCES public.workflow_instances(id) ON DELETE CASCADE,
  worklist_id UUID NOT NULL REFERENCES public.workflow_instance_worklists(id) ON DELETE CASCADE,
  tenant_id TEXT NOT NULL,
  template_task_id UUID REFERENCES public.workflow_template_tasks(id) ON DELETE SET NULL,
  task_key TEXT NOT NULL,
  task_order INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  assignee_type TEXT NOT NULL CHECK (assignee_type IN ('INTERNAL_TEAM', 'CUSTOMER')),
  assigned_to_user_id TEXT,
  assigned_to_name TEXT,
  priority TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (
    status IN (
      'LOCKED',
      'PENDING',
      'IN_PROGRESS',
      'SUBMITTED_FOR_REVIEW',
      'PENDING_ADMIN_VERIFICATION',
      'APPROVED',
      'REJECTED',
      'BLOCKED',
      'COMPLETED'
    )
  ),
  depends_on_task_ids UUID[] NOT NULL DEFAULT '{}'::uuid[],
  approval_rule TEXT NOT NULL DEFAULT 'NONE' CHECK (
    approval_rule IN ('NONE', 'ADMIN_APPROVAL', 'CUSTOMER_SIGNOFF')
  ),
  approved_by_user_id TEXT,
  approved_at TIMESTAMPTZ,
  due_at TIMESTAMPTZ,
  sla_breached BOOLEAN NOT NULL DEFAULT false,
  linked_module_route TEXT,
  linked_metric_ids TEXT[] NOT NULL DEFAULT '{}'::text[],
  submission_payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  sync_to_jira BOOLEAN NOT NULL DEFAULT false,
  jira_sync_status TEXT NOT NULL DEFAULT 'NOT_SYNCED' CHECK (
    jira_sync_status IN ('NOT_SYNCED', 'SYNCING', 'SYNCED', 'FAILED')
  ),
  jira_issue_id TEXT,
  jira_issue_key TEXT,
  jira_project_key TEXT,
  jira_status TEXT,
  jira_last_synced_at TIMESTAMPTZ,
  verified_by_admin_id TEXT,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  UNIQUE (instance_id, task_key)
);

CREATE INDEX IF NOT EXISTS idx_wf_instance_tasks_inst
  ON public.workflow_instance_tasks (instance_id, worklist_id, task_order);

CREATE INDEX IF NOT EXISTS idx_wf_instance_tasks_tenant_status
  ON public.workflow_instance_tasks (tenant_id, status, due_at);

CREATE UNIQUE INDEX IF NOT EXISTS idx_wf_instance_tasks_jira_unique
  ON public.workflow_instance_tasks (jira_issue_key)
  WHERE jira_issue_key IS NOT NULL;

-- 8. Workflow KPI Outcome Snapshots
CREATE TABLE IF NOT EXISTS public.workflow_kpi_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id UUID NOT NULL REFERENCES public.workflow_instances(id) ON DELETE CASCADE,
  tenant_id TEXT NOT NULL,
  metric_id TEXT NOT NULL,
  baseline_value NUMERIC,
  target_value NUMERIC,
  current_value NUMERIC,
  unit TEXT NOT NULL DEFAULT 'count',
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wf_kpi_snapshots_inst
  ON public.workflow_kpi_snapshots (instance_id, metric_id, captured_at DESC);

-- Enable Row Level Security on all new workflow hierarchy tables
-- (Default-deny for anon/authenticated; backend service_role enforces tenant isolation & Admin-only template creation)
ALTER TABLE public.workflow_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_template_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_template_worklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_template_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_instance_worklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_instance_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_kpi_snapshots ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workflow_templates TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workflow_template_stages TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workflow_template_worklists TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workflow_template_tasks TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workflow_instances TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workflow_instance_worklists TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workflow_instance_tasks TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workflow_kpi_snapshots TO service_role;

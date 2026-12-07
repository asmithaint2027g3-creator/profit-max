-- Additive migration for granular 9-tool & 25-model permissions and permission audit history
-- Non-destructive: preserves all existing rows and columns.

ALTER TABLE IF EXISTS public.application_permissions
  ADD COLUMN IF NOT EXISTS tool_permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS model_permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS permission_history JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE IF EXISTS public.leads
  ADD COLUMN IF NOT EXISTS assigned_to VARCHAR(120) NULL,
  ADD COLUMN IF NOT EXISTS follow_up_notes TEXT NULL;

ALTER TABLE IF EXISTS public.partner_applications
  ADD COLUMN IF NOT EXISTS assigned_to VARCHAR(120) NULL,
  ADD COLUMN IF NOT EXISTS follow_up_notes TEXT NULL;

ALTER TABLE IF EXISTS public.career_applications
  ADD COLUMN IF NOT EXISTS assigned_to VARCHAR(120) NULL,
  ADD COLUMN IF NOT EXISTS follow_up_notes TEXT NULL;

-- Phase 2A/2B Proposed Migration: Extended Google Sheets Sync History & Mapping Metadata
-- DO NOT EXECUTE WITHOUT EXPLICIT APPROVAL.

ALTER TABLE public.integration_sync_jobs
  ADD COLUMN IF NOT EXISTS spreadsheet_id text,
  ADD COLUMN IF NOT EXISTS spreadsheet_name varchar(255),
  ADD COLUMN IF NOT EXISTS sheet_title varchar(255),
  ADD COLUMN IF NOT EXISTS sheet_range varchar(120),
  ADD COLUMN IF NOT EXISTS records_processed integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS records_skipped integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS records_failed integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS unmapped_columns jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS retry_metadata jsonb;

CREATE INDEX IF NOT EXISTS idx_sync_jobs_user_provider_started
  ON public.integration_sync_jobs (user_id, provider_key, started_at DESC);

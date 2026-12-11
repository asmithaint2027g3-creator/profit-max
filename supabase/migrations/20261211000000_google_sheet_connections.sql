-- Multi-Spreadsheet Google Sheets Connections
-- Additive, reversible migration. DO NOT EXECUTE WITHOUT EXPLICIT APPROVAL.

CREATE TABLE IF NOT EXISTS public.google_sheet_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  provider_key varchar(40) NOT NULL DEFAULT 'google_sheets',
  connection_name varchar(160) NOT NULL,
  spreadsheet_id text NOT NULL,
  spreadsheet_name varchar(255) NOT NULL,
  sheet_id integer,
  sheet_title varchar(255) NOT NULL,
  sheet_range varchar(120) NOT NULL DEFAULT 'A1:Z500',
  business_category varchar(40) NOT NULL CHECK (
    business_category IN (
      'CRM_DATA',
      'WEBSITE_TRAFFIC_DATA',
      'MARKETING_DATA',
      'SALES_DATA',
      'CUSTOMER_DATA',
      'OTHER_BUSINESS_DATA'
    )
  ),
  column_mappings jsonb NOT NULL DEFAULT '{}'::jsonb,
  sync_schedule varchar(24) NOT NULL DEFAULT 'MANUAL' CHECK (
    sync_schedule IN ('MANUAL', 'HOURLY', 'DAILY', 'WEEKLY')
  ),
  source_precedence integer NOT NULL DEFAULT 100,
  connection_status varchar(32) NOT NULL DEFAULT 'CONNECTED' CHECK (
    connection_status IN ('CONNECTED', 'DISCONNECTED', 'RECONNECT_REQUIRED', 'ERROR')
  ),
  last_synced_at timestamptz,
  last_sync_status varchar(24),
  last_error text,
  imported_record_count integer NOT NULL DEFAULT 0,
  validation_status varchar(24) NOT NULL DEFAULT 'PENDING' CHECK (
    validation_status IN ('PENDING', 'VALID', 'PARTIAL', 'INVALID')
  ),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, spreadsheet_id, sheet_title)
);

CREATE INDEX IF NOT EXISTS idx_gs_connections_user_active
  ON public.google_sheet_connections (user_id, is_active, updated_at DESC);

ALTER TABLE public.google_sheet_connections ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'google_sheet_connections'
      AND policyname = 'tenant_isolation_google_sheet_connections'
  ) THEN
    CREATE POLICY tenant_isolation_google_sheet_connections
      ON public.google_sheet_connections
      USING (auth.uid()::text = user_id)
      WITH CHECK (auth.uid()::text = user_id);
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.google_sheet_connections
  TO service_role;

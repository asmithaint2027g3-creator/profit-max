-- Phase 3 Proposed Migration: Standardised Business Data Model (12 Canonical Entities)
-- DO NOT EXECUTE WITHOUT EXPLICIT APPROVAL.

CREATE TABLE IF NOT EXISTS public.standard_business_entities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  entity_type varchar(40) NOT NULL CHECK (
    entity_type IN (
      'companies',
      'customers',
      'leads',
      'contacts',
      'accounts',
      'opportunities',
      'revenue',
      'marketing_campaigns',
      'activities',
      'finance',
      'website_analytics',
      'retention_renewals'
    )
  ),
  provider_key varchar(40) NOT NULL CHECK (
    provider_key IN (
      'manual',
      'document_upload',
      'google_sheets',
      'zoho_crm',
      'salesforce',
      'pipedrive'
    )
  ),
  provider_record_id varchar(200) NOT NULL,
  source_timestamp timestamptz NOT NULL DEFAULT now(),
  currency varchar(10),
  reporting_period varchar(60),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, entity_type, provider_key, provider_record_id)
);

CREATE INDEX IF NOT EXISTS idx_std_entities_user_type_period
  ON public.standard_business_entities (user_id, entity_type, reporting_period);

CREATE INDEX IF NOT EXISTS idx_std_entities_user_provider
  ON public.standard_business_entities (user_id, provider_key);

ALTER TABLE public.standard_business_entities ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'standard_business_entities'
      AND policyname = 'tenant_isolation_standard_business_entities'
  ) THEN
    CREATE POLICY tenant_isolation_standard_business_entities
      ON public.standard_business_entities
      USING (auth.uid()::text = user_id)
      WITH CHECK (auth.uid()::text = user_id);
  END IF;
END $$;

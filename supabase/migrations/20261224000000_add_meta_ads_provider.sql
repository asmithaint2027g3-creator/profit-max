-- Phase 1: Additive migration to allow 'meta_ads' in tenant_integrations and standard_business_entities
-- Preserves all existing provider values. Do not execute against production without explicit approval.

ALTER TABLE public.tenant_integrations
  DROP CONSTRAINT IF EXISTS tenant_integrations_provider_key_check;

ALTER TABLE public.tenant_integrations
  ADD CONSTRAINT tenant_integrations_provider_key_check
  CHECK (
    provider_key IN (
      'zoho_crm',
      'pipedrive',
      'salesforce',
      'hubspot',
      'google_sheets',
      'google_analytics_4',
      'microsoft_clarity',
      'meta_ads'
    )
  );

ALTER TABLE public.standard_business_entities
  DROP CONSTRAINT IF EXISTS standard_business_entities_provider_key_check;

ALTER TABLE public.standard_business_entities
  ADD CONSTRAINT standard_business_entities_provider_key_check
  CHECK (
    provider_key IN (
      'manual',
      'document_upload',
      'google_sheets',
      'google_analytics_4',
      'microsoft_clarity',
      'zoho_crm',
      'salesforce',
      'pipedrive',
      'hubspot',
      'meta_ads'
    )
  );

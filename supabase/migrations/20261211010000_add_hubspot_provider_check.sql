-- Additive migration to allow 'hubspot' in standard_business_entities.provider_key
-- DO NOT EXECUTE WITHOUT EXPLICIT APPROVAL.

ALTER TABLE public.standard_business_entities
  DROP CONSTRAINT IF EXISTS standard_business_entities_provider_key_check;

ALTER TABLE public.standard_business_entities
  ADD CONSTRAINT standard_business_entities_provider_key_check
  CHECK (
    provider_key IN (
      'manual',
      'document_upload',
      'google_sheets',
      'zoho_crm',
      'salesforce',
      'pipedrive',
      'hubspot'
    )
  );

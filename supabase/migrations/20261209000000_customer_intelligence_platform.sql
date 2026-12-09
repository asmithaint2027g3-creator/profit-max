-- ProfitMachines Unified Customer Intelligence Platform
-- Additive Migration (preserves all existing public.* tables)

CREATE TABLE IF NOT EXISTS public.manual_input_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  reporting_period varchar(40) NOT NULL,
  currency varchar(10) NOT NULL DEFAULT 'USD',
  status varchar(20) NOT NULL DEFAULT 'CONFIRMED' CHECK (status IN ('DRAFT', 'CONFIRMED')),
  version integer NOT NULL DEFAULT 1,
  metrics_jsonb jsonb NOT NULL DEFAULT '{}'::jsonb,
  data_classification varchar(30) NOT NULL DEFAULT 'ACTUAL_DATA',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_manual_inputs_user_period
  ON public.manual_input_records (user_id, reporting_period, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.document_extractions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  document_id uuid REFERENCES public.user_documents(id) ON DELETE CASCADE,
  filename varchar(255) NOT NULL,
  file_format varchar(20) NOT NULL,
  extraction_status varchar(30) NOT NULL DEFAULT 'PENDING_CONFIRMATION'
    CHECK (extraction_status IN ('PENDING_CONFIRMATION', 'CONFIRMED', 'REJECTED', 'FAILED')),
  extracted_metrics jsonb NOT NULL DEFAULT '[]'::jsonb,
  missing_metrics jsonb NOT NULL DEFAULT '[]'::jsonb,
  confirmed_metrics jsonb,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_doc_extractions_user
  ON public.document_extractions (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.calculation_executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  execution_id uuid NOT NULL UNIQUE,
  user_id text NOT NULL,
  engine_kind varchar(30) NOT NULL,
  tool_or_model_id varchar(60) NOT NULL,
  model_version varchar(40) NOT NULL,
  input_source varchar(40) NOT NULL,
  input_source_refs jsonb NOT NULL DEFAULT '[]'::jsonb,
  data_classification varchar(30) NOT NULL,
  input_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  calculation_result jsonb,
  execution_status varchar(30) NOT NULL,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_calc_exec_user_created
  ON public.calculation_executions (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.tenant_integrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  provider_key varchar(40) NOT NULL CHECK (provider_key IN ('zoho_crm', 'pipedrive', 'salesforce', 'google_sheets')),
  connection_status varchar(40) NOT NULL DEFAULT 'DISCONNECTED',
  account_reference varchar(200),
  selected_modules jsonb NOT NULL DEFAULT '[]'::jsonb,
  field_mappings jsonb NOT NULL DEFAULT '{}'::jsonb,
  encrypted_tokens text,
  last_sync_attempt_at timestamptz,
  last_successful_sync_at timestamptz,
  imported_record_count integer NOT NULL DEFAULT 0,
  last_error text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, provider_key)
);

CREATE TABLE IF NOT EXISTS public.integration_sync_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  provider_key varchar(40) NOT NULL,
  status varchar(30) NOT NULL,
  records_imported integer NOT NULL DEFAULT 0,
  error_message text,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.customer_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  title varchar(255) NOT NULL,
  reporting_period varchar(40) NOT NULL,
  report_payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable Row Level Security on all new tenant tables
ALTER TABLE public.manual_input_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_extractions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calculation_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_sync_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_reports ENABLE ROW LEVEL SECURITY;

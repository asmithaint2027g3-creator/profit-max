-- ============================================================================
-- PROFITMACHINES OFFERINGS CATALOG MIGRATION (POSTGRESQL / SUPABASE)
-- Converted from SQL Server 3NF + JSONB Extensions into pure PostgreSQL 17.x
-- Tables: 14 Master Tables + 11 Relationship Bridge Tables
-- Note: Review and apply in Supabase SQL Editor or via `supabase db push`.
-- ============================================================================

BEGIN;

-- ============================================================================
-- SECTION 1: CORE MASTER TABLES
-- ============================================================================

-- 1. OFFERING
CREATE TABLE IF NOT EXISTS public.offering (
    offering_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    offering_code VARCHAR(40) NOT NULL UNIQUE,
    offering_name VARCHAR(200) NOT NULL,
    offering_description TEXT NULL,
    value_proposition VARCHAR(1000) NULL,
    slug VARCHAR(200) NOT NULL UNIQUE,
    display_order INT NOT NULL DEFAULT 0,
    offering_status VARCHAR(30) NOT NULL DEFAULT 'DRAFT'
        CHECK (offering_status IN ('DRAFT', 'PUBLISHED', 'INACTIVE', 'ARCHIVED')),

    -- JSONB Extensions
    positioning_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(positioning_json) = 'object'),
    delivery_model_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(delivery_model_json) = 'object'),
    qualification_criteria_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(qualification_criteria_json) = 'object'),
    pricing_guidance_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(pricing_guidance_json) = 'object'),
    offering_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(offering_metadata_json) = 'object'),

    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true
);

-- 2. CAPABILITY
CREATE TABLE IF NOT EXISTS public.capability (
    capability_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    capability_code VARCHAR(40) NOT NULL UNIQUE,
    capability_name VARCHAR(200) NOT NULL,
    capability_description TEXT NULL,
    parent_capability_id BIGINT NULL REFERENCES public.capability(capability_id),
    capability_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE'
        CHECK (capability_status IN ('ACTIVE', 'INACTIVE', 'ARCHIVED')),

    -- JSONB Extensions
    capability_components_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(capability_components_json) = 'array'),
    maturity_levels_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(maturity_levels_json) = 'array'),
    technology_stack_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(technology_stack_json) = 'array'),
    capability_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(capability_metadata_json) = 'object'),

    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true
);

-- 3. PROGRAM
CREATE TABLE IF NOT EXISTS public.program (
    program_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    program_code VARCHAR(40) NOT NULL UNIQUE,
    program_name VARCHAR(200) NOT NULL,
    program_description TEXT NULL,
    program_type VARCHAR(100) NULL,
    program_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',

    -- JSONB Extensions
    program_phases_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(program_phases_json) = 'array'),
    program_activities_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(program_activities_json) = 'array'),
    governance_model_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(governance_model_json) = 'object'),
    success_criteria_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(success_criteria_json) = 'array'),
    program_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(program_metadata_json) = 'object'),

    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true
);

-- 4. SERVICE
CREATE TABLE IF NOT EXISTS public.service (
    service_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    service_code VARCHAR(40) NOT NULL UNIQUE,
    service_name VARCHAR(200) NOT NULL,
    service_description TEXT NULL,
    service_type VARCHAR(100) NULL,
    service_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',

    -- JSONB Extensions
    service_scope_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(service_scope_json) = 'object'),
    process_steps_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(process_steps_json) = 'array'),
    required_inputs_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(required_inputs_json) = 'array'),
    service_outputs_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(service_outputs_json) = 'array'),
    tools_and_technology_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(tools_and_technology_json) = 'array'),
    service_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(service_metadata_json) = 'object'),

    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true
);

-- 5. DELIVERABLE
CREATE TABLE IF NOT EXISTS public.deliverable (
    deliverable_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    deliverable_code VARCHAR(40) NOT NULL UNIQUE,
    deliverable_name VARCHAR(200) NOT NULL,
    deliverable_description TEXT NULL,
    deliverable_type VARCHAR(100) NULL,
    output_format VARCHAR(50) NULL,
    deliverable_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',

    -- JSONB Extensions
    deliverable_structure_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(deliverable_structure_json) = 'object'),
    deliverable_components_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(deliverable_components_json) = 'array'),
    acceptance_criteria_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(acceptance_criteria_json) = 'array'),
    output_formats_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(output_formats_json) = 'array'),
    deliverable_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(deliverable_metadata_json) = 'object'),

    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true
);

-- 6. OUTCOME
CREATE TABLE IF NOT EXISTS public.outcome (
    outcome_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    outcome_code VARCHAR(40) NOT NULL UNIQUE,
    outcome_name VARCHAR(200) NOT NULL,
    outcome_description TEXT NULL,
    outcome_type VARCHAR(100) NULL,
    measurement_method VARCHAR(1000) NULL,
    outcome_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',

    -- JSONB Extensions
    leading_indicators_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(leading_indicators_json) = 'array'),
    lagging_indicators_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(lagging_indicators_json) = 'array'),
    measurement_config_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(measurement_config_json) = 'object'),
    outcome_dependencies_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(outcome_dependencies_json) = 'array'),
    outcome_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(outcome_metadata_json) = 'object'),

    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true
);

-- 7. INDUSTRY
CREATE TABLE IF NOT EXISTS public.industry (
    industry_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    industry_code VARCHAR(40) NOT NULL UNIQUE,
    industry_name VARCHAR(200) NOT NULL,
    parent_industry_id BIGINT NULL REFERENCES public.industry(industry_id),
    industry_description TEXT NULL,

    -- JSONB Extensions
    industry_subsegments_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(industry_subsegments_json) = 'array'),
    industry_trends_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(industry_trends_json) = 'array'),
    regulatory_context_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(regulatory_context_json) = 'object'),
    industry_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(industry_metadata_json) = 'object'),

    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true
);

-- 8. PERSONA
CREATE TABLE IF NOT EXISTS public.persona (
    persona_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    persona_code VARCHAR(40) NOT NULL UNIQUE,
    persona_name VARCHAR(200) NOT NULL,
    job_title VARCHAR(200) NULL,
    seniority_level VARCHAR(100) NULL,
    responsibilities TEXT NULL,
    pain_points TEXT NULL,

    -- JSONB Extensions
    responsibilities_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(responsibilities_json) = 'array'),
    pain_points_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(pain_points_json) = 'array'),
    business_goals_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(business_goals_json) = 'array'),
    buying_signals_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(buying_signals_json) = 'array'),
    decision_criteria_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(decision_criteria_json) = 'array'),
    persona_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(persona_metadata_json) = 'object'),

    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true
);

-- 9. USE CASE
CREATE TABLE IF NOT EXISTS public.use_case (
    use_case_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    use_case_code VARCHAR(40) NOT NULL UNIQUE,
    use_case_name VARCHAR(200) NOT NULL,
    business_problem TEXT NOT NULL,
    proposed_solution TEXT NULL,
    expected_outcome TEXT NULL,
    use_case_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',

    -- JSONB Extensions
    business_context_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(business_context_json) = 'object'),
    solution_workflow_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(solution_workflow_json) = 'array'),
    use_case_inputs_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(use_case_inputs_json) = 'array'),
    expected_outputs_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(expected_outputs_json) = 'array'),
    implementation_requirements_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(implementation_requirements_json) = 'array'),
    use_case_risks_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(use_case_risks_json) = 'array'),
    use_case_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(use_case_metadata_json) = 'object'),

    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true
);

-- 10. KPI
CREATE TABLE IF NOT EXISTS public.kpi (
    kpi_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    kpi_code VARCHAR(40) NOT NULL UNIQUE,
    kpi_name VARCHAR(200) NOT NULL,
    kpi_description TEXT NULL,
    unit_of_measure VARCHAR(50) NOT NULL,
    calculation_definition VARCHAR(1000) NULL,
    performance_direction VARCHAR(20) NULL
        CHECK (performance_direction IS NULL OR performance_direction IN ('HIGHER', 'LOWER', 'TARGET')),
    kpi_owner VARCHAR(200) NULL,

    -- JSONB Extensions
    calculation_config_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(calculation_config_json) = 'object'),
    measurement_dimensions_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(measurement_dimensions_json) = 'array'),
    performance_thresholds_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(performance_thresholds_json) = 'object'),
    data_requirements_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(data_requirements_json) = 'array'),
    aggregation_rules_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(aggregation_rules_json) = 'object'),
    kpi_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(kpi_metadata_json) = 'object'),

    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true
);

-- 11. BENCHMARK
CREATE TABLE IF NOT EXISTS public.benchmark (
    benchmark_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    benchmark_code VARCHAR(40) NOT NULL UNIQUE,
    benchmark_name VARCHAR(200) NOT NULL,
    kpi_id BIGINT NOT NULL REFERENCES public.kpi(kpi_id),
    industry_id BIGINT NULL REFERENCES public.industry(industry_id),
    benchmark_value DECIMAL(19,4) NOT NULL,
    benchmark_unit VARCHAR(50) NOT NULL,
    source_name VARCHAR(250) NOT NULL,
    methodology TEXT NULL,
    period_start DATE NULL,
    period_end DATE NULL,
    verification_status VARCHAR(30) NOT NULL DEFAULT 'UNVERIFIED',

    -- JSONB Extensions
    cohort_definition_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(cohort_definition_json) = 'object'),
    sample_details_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(sample_details_json) = 'object'),
    source_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(source_metadata_json) = 'object'),
    adjustment_factors_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(adjustment_factors_json) = 'array'),
    confidence_details_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(confidence_details_json) = 'object'),
    benchmark_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(benchmark_metadata_json) = 'object'),

    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT ck_benchmark_period CHECK (period_end IS NULL OR period_start IS NULL OR period_end >= period_start)
);

-- 12. CONTENT ASSET
CREATE TABLE IF NOT EXISTS public.content_asset (
    content_asset_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    asset_code VARCHAR(40) NOT NULL UNIQUE,
    asset_name VARCHAR(250) NOT NULL,
    asset_type VARCHAR(100) NOT NULL,
    asset_description TEXT NULL,
    storage_path VARCHAR(1000) NULL,
    mime_type VARCHAR(150) NULL,
    version_number INT NOT NULL DEFAULT 1 CHECK (version_number > 0),
    publication_status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',

    -- JSONB Extensions
    asset_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(asset_metadata_json) = 'object'),
    seo_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(seo_metadata_json) = 'object'),
    localization_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(localization_json) = 'object'),
    distribution_channels_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(distribution_channels_json) = 'array'),
    access_policy_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(access_policy_json) = 'object'),
    asset_version_details_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(asset_version_details_json) = 'object'),

    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true
);

-- 13. CASE STUDY
CREATE TABLE IF NOT EXISTS public.case_study (
    case_study_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_study_code VARCHAR(40) NOT NULL UNIQUE,
    case_study_title VARCHAR(250) NOT NULL,
    offering_id BIGINT NOT NULL REFERENCES public.offering(offering_id),
    industry_id BIGINT NULL REFERENCES public.industry(industry_id),
    customer_challenge TEXT NOT NULL,
    solution_delivered TEXT NOT NULL,
    business_results TEXT NULL,
    evidence_status VARCHAR(30) NOT NULL DEFAULT 'UNVERIFIED',
    publication_status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    published_date TIMESTAMPTZ NULL,

    -- JSONB Extensions
    customer_profile_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(customer_profile_json) = 'object'),
    baseline_metrics_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(baseline_metrics_json) = 'array'),
    achieved_metrics_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(achieved_metrics_json) = 'array'),
    results_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(results_json) = 'object'),
    evidence_details_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(evidence_details_json) = 'array'),
    implementation_timeline_json JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(implementation_timeline_json) = 'array'),
    case_study_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(case_study_metadata_json) = 'object'),

    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true
);

-- 14. TESTIMONIAL
CREATE TABLE IF NOT EXISTS public.testimonial (
    testimonial_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    testimonial_code VARCHAR(40) NOT NULL UNIQUE,
    case_study_id BIGINT NULL REFERENCES public.case_study(case_study_id),
    testimonial_text TEXT NOT NULL,
    customer_name VARCHAR(200) NULL,
    customer_designation VARCHAR(200) NULL,
    customer_organization VARCHAR(200) NULL,
    consent_status VARCHAR(30) NOT NULL DEFAULT 'PENDING'
        CHECK (consent_status IN ('PENDING', 'APPROVED', 'REJECTED', 'REVOKED')),
    publication_status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',

    -- JSONB Extensions
    attribution_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(attribution_json) = 'object'),
    consent_evidence_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(consent_evidence_json) = 'object'),
    publication_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(publication_metadata_json) = 'object'),
    testimonial_localization_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(testimonial_localization_json) = 'object'),
    testimonial_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(testimonial_metadata_json) = 'object'),

    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true
);

-- ============================================================================
-- SECTION 2: MANY-TO-MANY RELATIONSHIP TABLES
-- ============================================================================

-- 15. OFFERING CAPABILITY
CREATE TABLE IF NOT EXISTS public.offering_capability (
    offering_capability_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    offering_id BIGINT NOT NULL REFERENCES public.offering(offering_id) ON DELETE CASCADE,
    capability_id BIGINT NOT NULL REFERENCES public.capability(capability_id) ON DELETE CASCADE,
    is_primary BOOLEAN NOT NULL DEFAULT false,
    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT uq_offering_capability UNIQUE (offering_id, capability_id)
);

-- 16. CAPABILITY PROGRAM
CREATE TABLE IF NOT EXISTS public.capability_program (
    capability_program_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    capability_id BIGINT NOT NULL REFERENCES public.capability(capability_id) ON DELETE CASCADE,
    program_id BIGINT NOT NULL REFERENCES public.program(program_id) ON DELETE CASCADE,
    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT uq_capability_program UNIQUE (capability_id, program_id)
);

-- 17. PROGRAM SERVICE
CREATE TABLE IF NOT EXISTS public.program_service (
    program_service_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    program_id BIGINT NOT NULL REFERENCES public.program(program_id) ON DELETE CASCADE,
    service_id BIGINT NOT NULL REFERENCES public.service(service_id) ON DELETE CASCADE,
    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT uq_program_service UNIQUE (program_id, service_id)
);

-- 18. SERVICE DELIVERABLE
CREATE TABLE IF NOT EXISTS public.service_deliverable (
    service_deliverable_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    service_id BIGINT NOT NULL REFERENCES public.service(service_id) ON DELETE CASCADE,
    deliverable_id BIGINT NOT NULL REFERENCES public.deliverable(deliverable_id) ON DELETE CASCADE,
    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT uq_service_deliverable UNIQUE (service_id, deliverable_id)
);

-- 19. OFFERING INDUSTRY
CREATE TABLE IF NOT EXISTS public.offering_industry (
    offering_industry_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    offering_id BIGINT NOT NULL REFERENCES public.offering(offering_id) ON DELETE CASCADE,
    industry_id BIGINT NOT NULL REFERENCES public.industry(industry_id) ON DELETE CASCADE,
    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT uq_offering_industry UNIQUE (offering_id, industry_id)
);

-- 20. OFFERING PERSONA
CREATE TABLE IF NOT EXISTS public.offering_persona (
    offering_persona_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    offering_id BIGINT NOT NULL REFERENCES public.offering(offering_id) ON DELETE CASCADE,
    persona_id BIGINT NOT NULL REFERENCES public.persona(persona_id) ON DELETE CASCADE,
    is_primary BOOLEAN NOT NULL DEFAULT false,
    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT uq_offering_persona UNIQUE (offering_id, persona_id)
);

-- 21. SERVICE USE CASE
CREATE TABLE IF NOT EXISTS public.service_use_case (
    service_use_case_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    service_id BIGINT NOT NULL REFERENCES public.service(service_id) ON DELETE CASCADE,
    use_case_id BIGINT NOT NULL REFERENCES public.use_case(use_case_id) ON DELETE CASCADE,
    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT uq_service_use_case UNIQUE (service_id, use_case_id)
);

-- 22. DELIVERABLE OUTCOME
CREATE TABLE IF NOT EXISTS public.deliverable_outcome (
    deliverable_outcome_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    deliverable_id BIGINT NOT NULL REFERENCES public.deliverable(deliverable_id) ON DELETE CASCADE,
    outcome_id BIGINT NOT NULL REFERENCES public.outcome(outcome_id) ON DELETE CASCADE,
    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT uq_deliverable_outcome UNIQUE (deliverable_id, outcome_id)
);

-- 23. OUTCOME KPI
CREATE TABLE IF NOT EXISTS public.outcome_kpi (
    outcome_kpi_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    outcome_id BIGINT NOT NULL REFERENCES public.outcome(outcome_id) ON DELETE CASCADE,
    kpi_id BIGINT NOT NULL REFERENCES public.kpi(kpi_id) ON DELETE CASCADE,
    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT uq_outcome_kpi UNIQUE (outcome_id, kpi_id)
);

-- 24. OFFERING CONTENT ASSET
CREATE TABLE IF NOT EXISTS public.offering_content_asset (
    offering_content_asset_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    offering_id BIGINT NOT NULL REFERENCES public.offering(offering_id) ON DELETE CASCADE,
    content_asset_id BIGINT NOT NULL REFERENCES public.content_asset(content_asset_id) ON DELETE CASCADE,
    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT uq_offering_content_asset UNIQUE (offering_id, content_asset_id)
);

-- 25. CASE STUDY OUTCOME
CREATE TABLE IF NOT EXISTS public.case_study_outcome (
    case_study_outcome_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_study_id BIGINT NOT NULL REFERENCES public.case_study(case_study_id) ON DELETE CASCADE,
    outcome_id BIGINT NOT NULL REFERENCES public.outcome(outcome_id) ON DELETE CASCADE,
    created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by BIGINT NULL,
    modified_date TIMESTAMPTZ NULL,
    modified_by BIGINT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT uq_case_study_outcome UNIQUE (case_study_id, outcome_id)
);

-- ============================================================================
-- SECTION 3: PERFORMANCE INDEXES (B-TREE + GIN)
-- ============================================================================

CREATE INDEX IF NOT EXISTS ix_offering_status ON public.offering (offering_status, is_active);
CREATE INDEX IF NOT EXISTS ix_offering_name ON public.offering (offering_name);
CREATE INDEX IF NOT EXISTS ix_capability_name ON public.capability (capability_name);
CREATE INDEX IF NOT EXISTS ix_capability_parent ON public.capability (parent_capability_id);
CREATE INDEX IF NOT EXISTS ix_program_status ON public.program (program_status, is_active);
CREATE INDEX IF NOT EXISTS ix_service_name ON public.service (service_name);
CREATE INDEX IF NOT EXISTS ix_service_type ON public.service (service_type, is_active);
CREATE INDEX IF NOT EXISTS ix_deliverable_name ON public.deliverable (deliverable_name);
CREATE INDEX IF NOT EXISTS ix_outcome_type ON public.outcome (outcome_type);
CREATE INDEX IF NOT EXISTS ix_industry_name ON public.industry (industry_name);
CREATE INDEX IF NOT EXISTS ix_industry_parent ON public.industry (parent_industry_id);
CREATE INDEX IF NOT EXISTS ix_persona_name ON public.persona (persona_name);
CREATE INDEX IF NOT EXISTS ix_use_case_name ON public.use_case (use_case_name);
CREATE INDEX IF NOT EXISTS ix_kpi_name ON public.kpi (kpi_name);
CREATE INDEX IF NOT EXISTS ix_benchmark_kpi ON public.benchmark (kpi_id);
CREATE INDEX IF NOT EXISTS ix_benchmark_industry ON public.benchmark (industry_id);
CREATE INDEX IF NOT EXISTS ix_content_asset_type ON public.content_asset (asset_type, is_active);
CREATE INDEX IF NOT EXISTS ix_content_asset_pub ON public.content_asset (publication_status);
CREATE INDEX IF NOT EXISTS ix_case_study_offering ON public.case_study (offering_id);
CREATE INDEX IF NOT EXISTS ix_case_study_industry ON public.case_study (industry_id);
CREATE INDEX IF NOT EXISTS ix_case_study_pub ON public.case_study (publication_status, is_active);
CREATE INDEX IF NOT EXISTS ix_testimonial_case_study ON public.testimonial (case_study_id);
CREATE INDEX IF NOT EXISTS ix_testimonial_pub ON public.testimonial (publication_status, consent_status);

-- Reverse lookup indexes on bridge tables
CREATE INDEX IF NOT EXISTS ix_offering_capability_cap ON public.offering_capability (capability_id);
CREATE INDEX IF NOT EXISTS ix_capability_program_prog ON public.capability_program (program_id);
CREATE INDEX IF NOT EXISTS ix_program_service_svc ON public.program_service (service_id);
CREATE INDEX IF NOT EXISTS ix_service_deliverable_deliv ON public.service_deliverable (deliverable_id);
CREATE INDEX IF NOT EXISTS ix_offering_industry_ind ON public.offering_industry (industry_id);
CREATE INDEX IF NOT EXISTS ix_offering_persona_per ON public.offering_persona (persona_id);
CREATE INDEX IF NOT EXISTS ix_service_use_case_uc ON public.service_use_case (use_case_id);
CREATE INDEX IF NOT EXISTS ix_deliverable_outcome_out ON public.deliverable_outcome (outcome_id);
CREATE INDEX IF NOT EXISTS ix_outcome_kpi_kpi ON public.outcome_kpi (kpi_id);
CREATE INDEX IF NOT EXISTS ix_offering_content_asset_ca ON public.offering_content_asset (content_asset_id);
CREATE INDEX IF NOT EXISTS ix_case_study_outcome_out ON public.case_study_outcome (outcome_id);

-- GIN indexes for JSONB search
CREATE INDEX IF NOT EXISTS ix_offering_positioning_gin ON public.offering USING GIN (positioning_json);
CREATE INDEX IF NOT EXISTS ix_capability_components_gin ON public.capability USING GIN (capability_components_json);
CREATE INDEX IF NOT EXISTS ix_program_phases_gin ON public.program USING GIN (program_phases_json);
CREATE INDEX IF NOT EXISTS ix_service_process_steps_gin ON public.service USING GIN (process_steps_json);
CREATE INDEX IF NOT EXISTS ix_persona_pain_points_gin ON public.persona USING GIN (pain_points_json);
CREATE INDEX IF NOT EXISTS ix_use_case_workflow_gin ON public.use_case USING GIN (solution_workflow_json);
CREATE INDEX IF NOT EXISTS ix_kpi_calculation_config_gin ON public.kpi USING GIN (calculation_config_json);
CREATE INDEX IF NOT EXISTS ix_benchmark_cohort_gin ON public.benchmark USING GIN (cohort_definition_json);
CREATE INDEX IF NOT EXISTS ix_asset_metadata_gin ON public.content_asset USING GIN (asset_metadata_json);
CREATE INDEX IF NOT EXISTS ix_case_study_results_gin ON public.case_study USING GIN (results_json);

-- ============================================================================
-- SECTION 4: ROW LEVEL SECURITY (RLS) & GRANTS
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

DO $$
DECLARE
    tbl TEXT;
    all_tables TEXT[] := ARRAY[
        'offering', 'capability', 'program', 'service', 'deliverable',
        'outcome', 'industry', 'persona', 'use_case', 'kpi',
        'benchmark', 'content_asset', 'case_study', 'testimonial',
        'offering_capability', 'capability_program', 'program_service',
        'service_deliverable', 'offering_industry', 'offering_persona',
        'service_use_case', 'deliverable_outcome', 'outcome_kpi',
        'offering_content_asset', 'case_study_outcome'
    ];
BEGIN
    FOREACH tbl IN ARRAY all_tables LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
        EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated;', tbl);
        EXECUTE format('GRANT SELECT ON TABLE public.%I TO anon, authenticated;', tbl);
        EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO service_role;', tbl);

        EXECUTE format('DROP POLICY IF EXISTS "service_role_all_%I" ON public.%I;', tbl, tbl);
        EXECUTE format(
            'CREATE POLICY "service_role_all_%I" ON public.%I FOR ALL TO service_role USING (true) WITH CHECK (true);',
            tbl, tbl
        );

        EXECUTE format('DROP POLICY IF EXISTS "public_read_active_%I" ON public.%I;', tbl, tbl);
        EXECUTE format(
            'CREATE POLICY "public_read_active_%I" ON public.%I FOR SELECT TO anon, authenticated USING (is_active = true);',
            tbl, tbl
        );
    END LOOP;
END $$;

-- Tighter public read policies on draft/consent-gated tables
DROP POLICY IF EXISTS "public_read_active_offering" ON public.offering;
CREATE POLICY "public_read_active_offering" ON public.offering
    FOR SELECT TO anon, authenticated
    USING (is_active = true AND offering_status = 'PUBLISHED');

DROP POLICY IF EXISTS "public_read_active_content_asset" ON public.content_asset;
CREATE POLICY "public_read_active_content_asset" ON public.content_asset
    FOR SELECT TO anon, authenticated
    USING (is_active = true AND publication_status = 'PUBLISHED');

DROP POLICY IF EXISTS "public_read_active_case_study" ON public.case_study;
CREATE POLICY "public_read_active_case_study" ON public.case_study
    FOR SELECT TO anon, authenticated
    USING (is_active = true AND publication_status = 'PUBLISHED');

DROP POLICY IF EXISTS "public_read_active_testimonial" ON public.testimonial;
CREATE POLICY "public_read_active_testimonial" ON public.testimonial
    FOR SELECT TO anon, authenticated
    USING (is_active = true AND publication_status = 'PUBLISHED' AND consent_status = 'APPROVED');

COMMIT;

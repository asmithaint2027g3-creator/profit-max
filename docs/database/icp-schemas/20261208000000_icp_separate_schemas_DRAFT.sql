// ============================================================================
// DRAFT MIGRATION (UNAPPLIED — DO NOT EXECUTE WITHOUT EXPLICIT APPROVAL)
// Option 2: 6 Completely Separate PostgreSQL Schemas for ProfitMachines ICPs
// Schemas: icp_saas, icp_b2b_enterprise, icp_manufacturing,
//          icp_financial_services, icp_consulting_it, icp_b2c_startups
// ============================================================================

BEGIN;

DO $$
DECLARE
    s TEXT;
    icp_schemas TEXT[] := ARRAY[
        'icp_saas',
        'icp_b2b_enterprise',
        'icp_manufacturing',
        'icp_financial_services',
        'icp_consulting_it',
        'icp_b2c_startups'
    ];
    tbl TEXT;
    schema_tables TEXT[] := ARRAY[
        'icp_profile',
        'offering_mapping',
        'pain_points',
        'goals',
        'pain_goal_mapping',
        'user_stories',
        'goal_story_mapping',
        'acceptance_criteria',
        'kpis',
        'story_kpi_mapping',
        'business_outcomes',
        'kpi_outcome_mapping'
    ];
BEGIN
    FOREACH s IN ARRAY icp_schemas LOOP
        EXECUTE format('CREATE SCHEMA IF NOT EXISTS %I;', s);

        -- Lock down schema from public/anon/authenticated by default
        EXECUTE format('REVOKE ALL ON SCHEMA %I FROM PUBLIC, anon, authenticated;', s);
        EXECUTE format('GRANT USAGE ON SCHEMA %I TO service_role;', s);

        -- 1. icp_profile
        EXECUTE format($sql$
            CREATE TABLE IF NOT EXISTS %I.icp_profile (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                icp_code VARCHAR(40) NOT NULL UNIQUE,
                industry VARCHAR(120) NOT NULL,
                sub_industry VARCHAR(120) NULL,
                company_size VARCHAR(80) NOT NULL,
                annual_revenue_range VARCHAR(80) NULL,
                geography VARCHAR(120) NULL,
                job_role VARCHAR(150) NOT NULL,
                persona VARCHAR(150) NOT NULL,
                decision_maker VARCHAR(150) NOT NULL,
                buying_influence VARCHAR(80) NOT NULL,
                technology_maturity VARCHAR(80) NULL,
                executive_perspective TEXT NOT NULL,
                primary_focus_summary VARCHAR(500) NOT NULL,
                top_pain_summary TEXT NOT NULL,
                top_goal_summary TEXT NOT NULL,
                primary_kpi_summary VARCHAR(500) NOT NULL,
                recommended_offerings VARCHAR(500) NOT NULL,
                business_context TEXT NOT NULL,
                description TEXT NULL,
                is_active BOOLEAN NOT NULL DEFAULT true,
                deleted_at TIMESTAMPTZ NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
            );
        $sql$, s);

        -- 2. offering_mapping (references public.offering.offering_code)
        EXECUTE format($sql$
            CREATE TABLE IF NOT EXISTS %I.offering_mapping (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                icp_id UUID NOT NULL REFERENCES %I.icp_profile(id) ON DELETE CASCADE,
                offering_code VARCHAR(40) NOT NULL REFERENCES public.offering(offering_code),
                relevance_level VARCHAR(30) NOT NULL DEFAULT 'PRIMARY'
                    CHECK (relevance_level IN ('PRIMARY', 'SECONDARY', 'OPTIONAL')),
                primary_use_case TEXT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                CONSTRAINT uq_%s_offering_mapping UNIQUE (icp_id, offering_code)
            );
        $sql$, s, s, s);

        -- 3. pain_points
        EXECUTE format($sql$
            CREATE TABLE IF NOT EXISTS %I.pain_points (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                pain_code VARCHAR(40) NOT NULL UNIQUE,
                icp_id UUID NOT NULL REFERENCES %I.icp_profile(id) ON DELETE CASCADE,
                related_offering_code VARCHAR(40) NULL REFERENCES public.offering(offering_code),
                title VARCHAR(200) NOT NULL,
                description TEXT NOT NULL,
                business_impact TEXT NOT NULL,
                operational_impact TEXT NULL,
                financial_impact TEXT NULL,
                severity VARCHAR(20) NOT NULL DEFAULT 'HIGH'
                    CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
                frequency VARCHAR(40) NOT NULL DEFAULT 'CONTINUOUS',
                current_challenges TEXT NULL,
                deleted_at TIMESTAMPTZ NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
            );
        $sql$, s, s);

        -- 4. goals
        EXECUTE format($sql$
            CREATE TABLE IF NOT EXISTS %I.goals (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                goal_code VARCHAR(40) NOT NULL UNIQUE,
                icp_id UUID NOT NULL REFERENCES %I.icp_profile(id) ON DELETE CASCADE,
                related_offering_code VARCHAR(40) NULL REFERENCES public.offering(offering_code),
                goal_category VARCHAR(30) NOT NULL
                    CHECK (goal_category IN ('Business', 'Operational', 'Financial', 'Productivity', 'Compliance')),
                goal_name VARCHAR(200) NOT NULL,
                goal_description TEXT NOT NULL,
                expected_improvement TEXT NULL,
                measurement_method TEXT NOT NULL,
                target_timeframe VARCHAR(60) NULL,
                priority VARCHAR(20) NOT NULL DEFAULT 'HIGH'
                    CHECK (priority IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
                deleted_at TIMESTAMPTZ NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
            );
        $sql$, s, s);

        -- 5. pain_goal_mapping
        EXECUTE format($sql$
            CREATE TABLE IF NOT EXISTS %I.pain_goal_mapping (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                pain_point_id UUID NOT NULL REFERENCES %I.pain_points(id) ON DELETE CASCADE,
                goal_id UUID NOT NULL REFERENCES %I.goals(id) ON DELETE CASCADE,
                CONSTRAINT uq_%s_pain_goal UNIQUE (pain_point_id, goal_id)
            );
        $sql$, s, s, s, s);

        -- 6. user_stories
        EXECUTE format($sql$
            CREATE TABLE IF NOT EXISTS %I.user_stories (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                story_code VARCHAR(40) NOT NULL UNIQUE,
                icp_id UUID NOT NULL REFERENCES %I.icp_profile(id) ON DELETE CASCADE,
                related_offering_code VARCHAR(40) NULL REFERENCES public.offering(offering_code),
                story_title VARCHAR(200) NOT NULL,
                story_description TEXT NOT NULL,
                persona VARCHAR(150) NOT NULL,
                action_text TEXT NOT NULL,
                business_benefit TEXT NOT NULL,
                moscow_priority VARCHAR(30) NOT NULL DEFAULT 'MUST_HAVE'
                    CHECK (moscow_priority IN ('MUST_HAVE', 'SHOULD_HAVE', 'COULD_HAVE', 'FUTURE_ENHANCEMENT')),
                status VARCHAR(30) NOT NULL DEFAULT 'APPROVED'
                    CHECK (status IN ('DRAFT', 'APPROVED', 'IN_PROGRESS', 'IMPLEMENTED', 'ARCHIVED')),
                deleted_at TIMESTAMPTZ NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
            );
        $sql$, s, s);

        -- 7. goal_story_mapping
        EXECUTE format($sql$
            CREATE TABLE IF NOT EXISTS %I.goal_story_mapping (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                goal_id UUID NOT NULL REFERENCES %I.goals(id) ON DELETE CASCADE,
                user_story_id UUID NOT NULL REFERENCES %I.user_stories(id) ON DELETE CASCADE,
                CONSTRAINT uq_%s_goal_story UNIQUE (goal_id, user_story_id)
            );
        $sql$, s, s, s, s);

        -- 8. acceptance_criteria
        EXECUTE format($sql$
            CREATE TABLE IF NOT EXISTS %I.acceptance_criteria (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ac_code VARCHAR(40) NOT NULL UNIQUE,
                user_story_id UUID NOT NULL REFERENCES %I.user_stories(id) ON DELETE CASCADE,
                inputs TEXT NOT NULL,
                process_steps TEXT NOT NULL,
                expected_output TEXT NOT NULL,
                success_criteria TEXT NOT NULL,
                kpi_impact TEXT NOT NULL,
                validation_method TEXT NOT NULL,
                completion_conditions TEXT NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
            );
        $sql$, s, s);

        -- 9. kpis
        EXECUTE format($sql$
            CREATE TABLE IF NOT EXISTS %I.kpis (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                kpi_code VARCHAR(40) NOT NULL UNIQUE,
                kpi_name VARCHAR(200) NOT NULL,
                kpi_description TEXT NULL,
                kpi_category VARCHAR(40) NOT NULL,
                calculation_definition TEXT NOT NULL,
                unit_of_measurement VARCHAR(40) NOT NULL,
                baseline_value NUMERIC(19,4) NULL,
                target_value NUMERIC(19,4) NULL,
                data_classification VARCHAR(20) NOT NULL DEFAULT 'TEMPLATE'
                    CHECK (data_classification IN ('VERIFIED', 'ILLUSTRATIVE', 'TEMPLATE')),
                measurement_frequency VARCHAR(40) NOT NULL DEFAULT 'MONTHLY',
                data_source VARCHAR(120) NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now()
            );
        $sql$, s);

        -- 10. story_kpi_mapping
        EXECUTE format($sql$
            CREATE TABLE IF NOT EXISTS %I.story_kpi_mapping (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_story_id UUID NOT NULL REFERENCES %I.user_stories(id) ON DELETE CASCADE,
                kpi_id UUID NOT NULL REFERENCES %I.kpis(id) ON DELETE CASCADE,
                CONSTRAINT uq_%s_story_kpi UNIQUE (user_story_id, kpi_id)
            );
        $sql$, s, s, s, s);

        -- 11. business_outcomes
        EXECUTE format($sql$
            CREATE TABLE IF NOT EXISTS %I.business_outcomes (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                outcome_code VARCHAR(40) NOT NULL UNIQUE,
                outcome_name VARCHAR(200) NOT NULL,
                outcome_description TEXT NOT NULL,
                expected_business_value TEXT NOT NULL,
                financial_impact TEXT NULL,
                operational_impact TEXT NULL,
                productivity_impact TEXT NULL,
                measurement_period VARCHAR(60) NULL,
                outcome_validation_method TEXT NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now()
            );
        $sql$, s);

        -- 12. kpi_outcome_mapping
        EXECUTE format($sql$
            CREATE TABLE IF NOT EXISTS %I.kpi_outcome_mapping (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                kpi_id UUID NOT NULL REFERENCES %I.kpis(id) ON DELETE CASCADE,
                outcome_id UUID NOT NULL REFERENCES %I.business_outcomes(id) ON DELETE CASCADE,
                CONSTRAINT uq_%s_kpi_outcome UNIQUE (kpi_id, outcome_id)
            );
        $sql$, s, s, s, s);

        -- Indexes & RLS on all 12 tables
        EXECUTE format('CREATE INDEX IF NOT EXISTS ix_%s_pain_icp ON %I.pain_points (icp_id);', s, s);
        EXECUTE format('CREATE INDEX IF NOT EXISTS ix_%s_goals_icp ON %I.goals (icp_id, goal_category);', s, s);
        EXECUTE format('CREATE INDEX IF NOT EXISTS ix_%s_stories_icp ON %I.user_stories (icp_id, moscow_priority);', s, s);
        EXECUTE format('CREATE INDEX IF NOT EXISTS ix_%s_ac_story ON %I.acceptance_criteria (user_story_id);', s, s);

        -- Human-readable end-to-end summary view per ICP schema
        EXECUTE format($sql$
            CREATE OR REPLACE VIEW %I.v_icp_clarity_summary AS
            SELECT
                p.icp_code,
                p.industry,
                p.persona,
                p.decision_maker,
                p.executive_perspective,
                pp.pain_code,
                pp.title AS pain_point,
                pp.severity AS pain_severity,
                g.goal_code,
                g.goal_category,
                g.goal_name,
                us.story_code,
                us.story_title,
                us.moscow_priority,
                k.kpi_code,
                k.kpi_name,
                k.data_classification,
                bo.outcome_code,
                bo.outcome_name,
                om.offering_code,
                om.relevance_level
            FROM %I.icp_profile p
            LEFT JOIN %I.offering_mapping om ON om.icp_id = p.id
            LEFT JOIN %I.pain_points pp ON pp.icp_id = p.id AND pp.deleted_at IS NULL
            LEFT JOIN %I.pain_goal_mapping pgm ON pgm.pain_point_id = pp.id
            LEFT JOIN %I.goals g ON g.id = pgm.goal_id AND g.deleted_at IS NULL
            LEFT JOIN %I.goal_story_mapping gsm ON gsm.goal_id = g.id
            LEFT JOIN %I.user_stories us ON us.id = gsm.user_story_id AND us.deleted_at IS NULL
            LEFT JOIN %I.story_kpi_mapping skm ON skm.user_story_id = us.id
            LEFT JOIN %I.kpis k ON k.id = skm.kpi_id
            LEFT JOIN %I.kpi_outcome_mapping kom ON kom.kpi_id = k.id
            LEFT JOIN %I.business_outcomes bo ON bo.id = kom.outcome_id
            WHERE p.deleted_at IS NULL;
        $sql$, s, s, s, s, s, s, s, s, s, s, s, s);

        FOREACH tbl IN ARRAY schema_tables LOOP
            EXECUTE format('ALTER TABLE %I.%I ENABLE ROW LEVEL SECURITY;', s, tbl);
            EXECUTE format('REVOKE ALL ON TABLE %I.%I FROM PUBLIC, anon, authenticated;', s, tbl);
            EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE %I.%I TO service_role;', s, tbl);
            EXECUTE format('DROP POLICY IF EXISTS "service_role_all_%s_%s" ON %I.%I;', s, tbl, s, tbl);
            EXECUTE format(
                'CREATE POLICY "service_role_all_%s_%s" ON %I.%I FOR ALL TO service_role USING (true) WITH CHECK (true);',
                s, tbl, s, tbl
            );
        END LOOP;
    END LOOP;
END $$;

COMMIT;

-- ============================================================================
-- ROLLBACK SCRIPT (ONLY IF NEEDED TO REVERT PROPOSED ICP SCHEMAS)
-- ============================================================================
-- DROP SCHEMA IF EXISTS icp_saas CASCADE;
-- DROP SCHEMA IF EXISTS icp_b2b_enterprise CASCADE;
-- DROP SCHEMA IF EXISTS icp_manufacturing CASCADE;
-- DROP SCHEMA IF EXISTS icp_financial_services CASCADE;
-- DROP SCHEMA IF EXISTS icp_consulting_it CASCADE;
-- DROP SCHEMA IF EXISTS icp_b2c_startups CASCADE;

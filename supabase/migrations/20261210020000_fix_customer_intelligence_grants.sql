-- ============================================================================
-- ProfitMachines — Minimal service_role Grants on public.manual_input_records
-- RLS remains enabled on public.manual_input_records; no other tables modified.
-- DO NOT EXECUTE WITHOUT EXPLICIT APPROVAL.
-- ============================================================================

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.manual_input_records
TO service_role;

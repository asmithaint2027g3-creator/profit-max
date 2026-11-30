// ProfitMachines Edge Functions - Idempotent RPC Execution Helper
// Workspace: D:\profit-vector--main\supabase\functions\_shared\idempotency.ts

import { SupabaseClient } from '@supabase/supabase-js';

export interface IntakeResult {
  success: boolean;
  status: string;
  replayed?: boolean;
  record_id?: string;
  data?: Record<string, unknown>;
  error?: string;
}

export async function executeIntakeSubmission(
  client: SupabaseClient,
  submissionId: string,
  targetTable: 'leads' | 'partner_applications' | 'career_applications',
  payload: Record<string, unknown>,
  lockSeconds = 60
): Promise<IntakeResult> {
  const claimToken = crypto.randomUUID();

  // Phase 1: Acquire or inspect claim
  const { data: claimData, error: claimError } = await client.rpc('claim_intake_submission', {
    p_submission_id: submissionId,
    p_target_table: targetTable,
    p_claim_token: claimToken,
    p_lock_seconds: lockSeconds,
  });

  if (claimError) {
    return {
      success: false,
      status: 'RPC_CLAIM_ERROR',
      error: claimError.message,
    };
  }

  // Already completed submission (Idempotent replay)
  if (claimData?.status === 'ALREADY_COMPLETED') {
    return {
      success: true,
      status: 'ALREADY_COMPLETED',
      replayed: true,
      record_id: claimData.record_id,
      data: claimData.data,
    };
  }

  // In-flight concurrency conflict
  if (claimData?.status === 'IN_FLIGHT_CONFLICT') {
    return {
      success: false,
      status: 'IN_FLIGHT_CONFLICT',
      error: claimData.message || 'Concurrent processing in progress.',
    };
  }

  if (!claimData?.claim_granted) {
    return {
      success: false,
      status: claimData?.status || 'CLAIM_REJECTED',
      error: claimData?.error || 'Claim lease could not be acquired.',
    };
  }

  // Phase 2: Execute transactional insert
  const { data: processData, error: processError } = await client.rpc(
    'process_intake_submission',
    {
      p_submission_id: submissionId,
      p_claim_token: claimToken,
      p_payload: payload,
    }
  );

  if (processError) {
    return {
      success: false,
      status: 'RPC_PROCESS_ERROR',
      error: processError.message,
    };
  }

  if (!processData?.success) {
    return {
      success: false,
      status: processData?.status || 'PROCESS_FAILED',
      error: processData?.error || 'Failed to process submission payload.',
    };
  }

  return {
    success: true,
    status: processData.status || 'COMMITTED',
    replayed: processData.status === 'ALREADY_COMPLETED',
    record_id: processData.record_id || processData.data?.lead_id || processData.data?.child_id,
    data: processData.data,
  };
}

export interface CalculatorResult {
  success: boolean;
  status: string;
  run_id?: string;
  fingerprint?: string;
  replayed?: boolean;
  error?: string;
}

export async function executeCalculatorRun(
  client: SupabaseClient,
  fingerprint: string,
  visitorId: string | null,
  leadId: string | null,
  calculatorName: string,
  inputParams: Record<string, unknown>,
  calculatedResults: Record<string, unknown>,
  lockSeconds = 30
): Promise<CalculatorResult> {
  const claimToken = crypto.randomUUID();

  // Phase 1: Claim calculator run
  const { data: claimData, error: claimError } = await client.rpc('claim_calculator_run', {
    p_fingerprint: fingerprint,
    p_claim_token: claimToken,
    p_lock_seconds: lockSeconds,
  });

  if (claimError) {
    return {
      success: false,
      status: 'RPC_CLAIM_ERROR',
      error: claimError.message,
    };
  }

  if (claimData?.status === 'ALREADY_COMPLETED') {
    return {
      success: true,
      status: 'ALREADY_COMPLETED',
      replayed: true,
      run_id: claimData.run_id,
      fingerprint,
    };
  }

  if (claimData?.status === 'IN_FLIGHT_CONFLICT') {
    return {
      success: false,
      status: 'IN_FLIGHT_CONFLICT',
      error: 'Calculation in flight.',
      fingerprint,
    };
  }

  if (!claimData?.claim_granted) {
    return {
      success: false,
      status: claimData?.status || 'CLAIM_REJECTED',
      error: claimData?.error || 'Could not acquire calculator claim.',
      fingerprint,
    };
  }

  // Phase 2: Process calculator run
  const { data: processData, error: processError } = await client.rpc('process_calculator_run', {
    p_fingerprint: fingerprint,
    p_claim_token: claimToken,
    p_visitor_id: visitorId,
    p_lead_id: leadId,
    p_calculator_name: calculatorName,
    p_input_params: inputParams,
    p_calculated_results: calculatedResults,
  });

  if (processError) {
    return {
      success: false,
      status: 'RPC_PROCESS_ERROR',
      error: processError.message,
      fingerprint,
    };
  }

  if (!processData?.success) {
    return {
      success: false,
      status: processData?.status || 'EXECUTION_FAILED',
      error: processData?.error || 'Failed to insert calculator run.',
      fingerprint,
    };
  }

  return {
    success: true,
    status: processData.status || 'COMMITTED',
    replayed: processData.status === 'ALREADY_COMPLETED',
    run_id: processData.run_id,
    fingerprint,
  };
}

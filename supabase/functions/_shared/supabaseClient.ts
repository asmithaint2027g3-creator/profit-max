// ProfitMachines Edge Functions - Supabase Database Client Factory
// Workspace: D:\profit-vector--main\supabase\functions\_shared\supabaseClient.ts

import { createClient, SupabaseClient } from '@supabase/supabase-js';

function getEnv(key: string): string | undefined {
  if (typeof Deno !== 'undefined' && typeof Deno.env !== 'undefined') {
    return Deno.env.get(key);
  }
  if (typeof process !== 'undefined' && process.env) {
    return process.env[key];
  }
  return undefined;
}

export function getSupabaseServiceClient(): SupabaseClient {
  const supabaseUrl = getEnv('SUPABASE_URL');
  const serviceRoleKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      'Missing Supabase credentials: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in environment.'
    );
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function getSupabaseAnonClient(): SupabaseClient {
  const supabaseUrl = getEnv('SUPABASE_URL');
  const anonKey = getEnv('SUPABASE_ANON_KEY') || getEnv('SUPABASE_SERVICE_ROLE_KEY');

  if (!supabaseUrl || !anonKey) {
    throw new Error(
      'Missing Supabase credentials: SUPABASE_URL and SUPABASE_ANON_KEY must be set.'
    );
  }

  return createClient(supabaseUrl, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

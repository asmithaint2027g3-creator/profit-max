// ProfitMachines Edge Functions - Standard JSON Response Helpers
// Workspace: D:\profit-vector--main\supabase\functions\_shared\response.ts

import { corsHeaders } from './cors.ts';

export function jsonSuccess<T = unknown>(
  data: T,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders,
      ...extraHeaders,
    },
  });
}

export function jsonError(
  error: string,
  status = 400,
  details?: unknown,
  extraHeaders: Record<string, string> = {}
): Response {
  const body: Record<string, unknown> = {
    success: false,
    error,
  };
  if (details !== undefined) {
    body.details = details;
  }
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders,
      ...extraHeaders,
    },
  });
}

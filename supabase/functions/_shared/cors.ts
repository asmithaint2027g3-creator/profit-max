// ProfitMachines Edge Functions - Standard CORS Handler
// Workspace: D:\profit-vector--main\supabase\functions\_shared\cors.ts

export const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-profitmachines-timestamp, x-profitmachines-nonce, x-profitmachines-signature, x-worker-authorization',
  'Access-Control-Max-Age': '86400',
};

export function handleCors(req: Request): Response | null {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      status: 200,
      headers: corsHeaders,
    });
  }
  return null;
}

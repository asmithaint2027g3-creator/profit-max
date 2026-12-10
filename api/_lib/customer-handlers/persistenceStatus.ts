export interface PersistenceStatus {
  persistedToSupabase: boolean;
  persistenceError?: string;
  storageMode: 'SUPABASE' | 'MEMORY_FALLBACK';
}

export function sanitizePersistenceError(
  err: unknown,
  fallback = 'Database persistence failed.'
): string {
  const raw =
    typeof err === 'string'
      ? err
      : err instanceof Error
        ? err.message
        : fallback;
  const cleaned = raw
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/https?:\/\/\S+/gi, '[URL_REDACTED]')
    .replace(/\b(postgres|postgresql):\/\/\S+/gi, '[DB_URL_REDACTED]')
    .trim();
  return (cleaned || fallback).slice(0, 180);
}

export function toPersistenceStatus(
  ok: boolean,
  error?: unknown,
  fallbackMsg?: string
): PersistenceStatus {
  if (ok) {
    return { persistedToSupabase: true, storageMode: 'SUPABASE' };
  }
  return {
    persistedToSupabase: false,
    persistenceError: sanitizePersistenceError(error, fallbackMsg),
    storageMode: 'MEMORY_FALLBACK',
  };
}

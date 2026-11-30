// ProfitMachines Edge Functions - Request Validation Utility
// Workspace: D:\profit-vector--main\supabase\functions\_shared\validator.ts

const SUBMISSION_ID_REGEX = /^[A-Za-z0-9_-]{1,64}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[\d\s+\-().]{7,32}$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidSubmissionId(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  return trimmed.length >= 1 && trimmed.length <= 64 && SUBMISSION_ID_REGEX.test(trimmed);
}

export function isValidEmail(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  return trimmed.length >= 3 && trimmed.length <= 255 && EMAIL_REGEX.test(trimmed);
}

export function isValidPhone(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  return trimmed.length >= 7 && trimmed.length <= 32 && PHONE_REGEX.test(trimmed);
}

export function isValidUuid(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  return UUID_REGEX.test(val.trim());
}

export function sanitizeString(val: unknown, maxLen = 1000): string {
  if (val === null || val === undefined) return '';
  const s = String(val).trim();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

export function sanitizeOptionalString(val: unknown, maxLen = 1000): string | null {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  if (s.length === 0) return null;
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

export function validateMimeType(mime: string, allowedMimes: string[]): boolean {
  if (!mime || typeof mime !== 'string') return false;
  const normalized = mime.toLowerCase().trim();
  return allowedMimes.map((m) => m.toLowerCase()).includes(normalized);
}

export function generateSubmissionId(prefix = 'sub'): string {
  const ts = Date.now().toString(36);
  const rand = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  const candidate = `${prefix}_${ts}_${rand}`;
  return candidate.slice(0, 64);
}

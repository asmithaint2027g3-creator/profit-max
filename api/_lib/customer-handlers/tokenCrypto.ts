import crypto from 'node:crypto';

const PREFIX = 'enc:v1:';

function resolveEncryptionKey(): Buffer {
  const raw =
    process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY?.trim() ||
    process.env.TOKEN_ENCRYPTION_KEY?.trim() ||
    process.env.JWT_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!raw) {
    throw new Error(
      'Server encryption key is not configured (set INTEGRATION_TOKEN_ENCRYPTION_KEY).'
    );
  }

  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex');
  }

  return crypto.createHash('sha256').update(raw, 'utf8').digest();
}

export function encryptTokenPayload(payload: Record<string, any>): string {
  const key = resolveEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const plaintext = JSON.stringify(payload);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptTokenPayload<T = Record<string, any>>(ciphertext: string): T {
  if (!ciphertext || !ciphertext.startsWith(PREFIX)) {
    throw new Error('Invalid encrypted token format.');
  }
  const parts = ciphertext.slice(PREFIX.length).split(':');
  if (parts.length !== 3) {
    throw new Error('Malformed encrypted token payload.');
  }
  const [ivB64, tagB64, dataB64] = parts;
  const key = resolveEncryptionKey();
  const iv = Buffer.from(ivB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');
  const data = Buffer.from(dataB64, 'base64');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  return JSON.parse(decrypted) as T;
}

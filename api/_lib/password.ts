import crypto from 'node:crypto';

function scryptAsync(
  password: string,
  salt: string,
  keylen: number,
  options: crypto.ScryptOptions
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keylen, options, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;

/**
 * Hashes a plaintext password using scrypt with a 16-byte CSPRNG salt.
 * Never returns or logs plaintext passwords.
 */
export async function hashPasswordSecure(password: string): Promise<string> {
  if (!password || password.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = await scryptAsync(password, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });

  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${derivedKey.toString('hex')}`;
}

/**
 * Generates separate salt and hash hex strings for Google Sheets Admin_Users columns
 * (password_salt, password_hash) using scrypt.
 */
export async function hashPasswordWithSalt(password: string): Promise<{
  salt: string;
  hash: string;
}> {
  if (!password || password.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = await scryptAsync(password, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return { salt, hash: derivedKey.toString('hex') };
}

/**
 * Verifies a plaintext password against separate salt + hex hash (or encoded scrypt$ string).
 */
export async function verifyPasswordWithSalt(
  password: string,
  salt: string,
  storedHash: string
): Promise<boolean> {
  if (!password || !storedHash) return false;
  if (storedHash.startsWith('scrypt$')) {
    return verifyPasswordSecure(password, storedHash);
  }
  if (!salt) return false;
  try {
    const expectedBuf = Buffer.from(storedHash.trim(), 'hex');
    if (expectedBuf.length === 0) return false;
    const derivedKey = await scryptAsync(password, salt.trim(), expectedBuf.length, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
    });
    if (derivedKey.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derivedKey, expectedBuf);
  } catch {
    return false;
  }
}

/**
 * Verifies a plaintext password against a stored scrypt hash using timingSafeEqual.
 */
export async function verifyPasswordSecure(password: string, storedHash: string): Promise<boolean> {
  if (!password || !storedHash || !storedHash.startsWith('scrypt$')) {
    return false;
  }

  const parts = storedHash.split('$');
  if (parts.length !== 6) return false;

  const n = parseInt(parts[1], 10);
  const r = parseInt(parts[2], 10);
  const p = parseInt(parts[3], 10);
  const salt = parts[4];
  const expectedHex = parts[5];

  if (!n || !r || !p || !salt || !expectedHex) return false;

  try {
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const derivedKey = await scryptAsync(password, salt, expectedBuf.length, {
      N: n,
      r,
      p,
    });

    if (derivedKey.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derivedKey, expectedBuf);
  } catch {
    return false;
  }
}

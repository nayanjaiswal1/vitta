import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import { ValueTransformer } from 'typeorm';

const KEY_ENV = 'ENCRYPTION_KEY';

let _cachedKey: Buffer | null = null;

function getKey(): Buffer {
  if (_cachedKey) return _cachedKey;
  const raw = process.env[KEY_ENV];
  if (!raw || raw.length < 32) {
    throw new Error(
      `${KEY_ENV} must be set to a string >= 32 characters before the application starts`,
    );
  }
  _cachedKey = createHash('sha256').update(raw).digest();
  return _cachedKey;
}

const AAD = Buffer.from('fms-encrypted-column');

export const encryptedTransformer: ValueTransformer = {
  to(value: string | null | undefined): string | null {
    if (value === null || value === undefined) return null;
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', getKey(), iv);
    cipher.setAAD(AAD);
    const enc = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([iv, tag, enc]).toString('base64');
  },
  from(value: string | null | undefined): string | null {
    if (value === null || value === undefined) return null;
    const buf = Buffer.from(value, 'base64');
    if (buf.length < 12 + 16 + 1) return null;
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const enc = buf.subarray(28);
    const decipher = createDecipheriv('aes-256-gcm', getKey(), iv);
    decipher.setAAD(AAD);
    decipher.setAuthTag(tag);
    try {
      return Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8');
    } catch {
      // ponytail: written under a different ENCRYPTION_KEY — unreadable, so treat as unset
      // instead of failing every query that loads the row.
      return null;
    }
  },
};

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

export const hashedTokenTransformer: ValueTransformer = {
  to(value: string | null | undefined): string | null {
    if (value === null || value === undefined) return null;
    return sha256Hex(value);
  },
  from(value: string | null | undefined): string | null {
    return value ?? null;
  },
};

export const numericTransformer: ValueTransformer = {
  to(value: number | string | null | undefined): string | null | undefined {
    // undefined must stay undefined so TypeORM emits DEFAULT instead of an explicit NULL
    if (value === null || value === undefined) return value as null | undefined;
    return String(value);
  },
  from(value: string | null | undefined): number | null {
    if (value === null || value === undefined) return null;
    return Number(value);
  },
};

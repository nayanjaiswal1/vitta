import * as crypto from 'crypto';
import { Logger } from '@nestjs/common';
import * as dotenv from 'dotenv';

// Load env vars immediately so they are available when this module is evaluated
dotenv.config();

/**
 * Simple encryption utility for storing sensitive data like statement passwords
 * Uses AES-256-GCM for encryption
 */

const logger = new Logger('Encryption');

// Validate encryption key is set - required in all environments
if (!process.env.ENCRYPTION_KEY) {
  throw new Error(
    'ENCRYPTION_KEY environment variable is required. ' +
      'Generate a secure 32-byte key using: openssl rand -hex 32',
  );
}

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;

// Validate key length
if (ENCRYPTION_KEY.length !== 32) {
  throw new Error(
    `ENCRYPTION_KEY must be exactly 32 bytes (characters). Current length: ${ENCRYPTION_KEY.length}. ` +
      'Generate a secure key using: openssl rand -hex 32',
  );
}

/**
 * Encrypt a string value
 * @param text The text to encrypt
 * @returns Encrypted text in format: iv:authTag:encrypted, or null if input is null/empty
 */
export function encrypt(text: string): string | null {
  if (!text) return null;

  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(ENCRYPTION_KEY), iv);

  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  // Return in format: iv:authTag:encrypted
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

/**
 * Decrypt an encrypted string
 * @param encryptedText The encrypted text in format: iv:authTag:encrypted
 * @returns Decrypted text, or null if input is null/empty
 * @throws Error if decryption fails (e.g., wrong key, tampered data)
 */
export function decrypt(encryptedText: string): string | null {
  if (!encryptedText) return null;

  try {
    const parts = encryptedText.split(':');
    if (parts.length !== 3) {
      throw new Error('Invalid encrypted text format');
    }

    const [ivHex, authTagHex, encrypted] = parts;
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');

    const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(ENCRYPTION_KEY), iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  } catch (error) {
    // Log error with more context for debugging
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(
      `Decryption failed: ${errorMessage}. This may indicate wrong encryption key or corrupted data.`,
    );
  }
}

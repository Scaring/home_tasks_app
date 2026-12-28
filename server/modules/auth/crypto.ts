/**
 * Cryptographic helpers for password/PIN hashing, token hashing,
 * constant-time comparison, and input normalization.
 */

import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { HttpError } from '../../shared/errors.ts';

const BCRYPT_COST = 12;
const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Hashes a password or PIN with bcrypt (cost 12). */
export async function hashSecret(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_COST);
}

/** Verifies a plaintext password or PIN against a bcrypt hash. */
export async function verifySecret(plain: string, hash: string): Promise<boolean> {
  if (!plain || !hash) return false;
  return bcrypt.compare(plain, hash);
}

/** Returns a lowercase hex SHA-256 digest of a value (for invite codes & verification tokens). */
export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

/** Constant-time string comparison. */
export function constantTimeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/** Normalizes and validates an email address. */
export function normalizeEmail(raw: unknown): string {
  if (typeof raw !== 'string') {
    throw new HttpError(400, 'Email is required.');
  }
  const email = raw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'Please enter a valid email address.');
  }
  return email;
}

/**
 * Normalizes and validates a phone number to E.164 format (+[1-9]\d{6,14}).
 * Strips spaces, dashes, parentheses, and dots before validating.
 */
export function normalizePhoneE164(raw: unknown): string {
  if (typeof raw !== 'string') {
    throw new HttpError(400, 'Phone number is required.');
  }
  const cleaned = raw.trim().replace(/[\s\-().]/g, '');
  const withPlus = cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
  if (!/^\+[1-9]\d{6,14}$/.test(withPlus)) {
    throw new HttpError(
      400,
      'Phone number must be in international E.164 format (e.g. +14155552671).'
    );
  }
  return withPlus;
}

/** Validates a 6-digit child PIN. */
export function validateChildPin(raw: unknown): string {
  if (typeof raw !== 'string' || !/^\d{6}$/.test(raw.trim())) {
    throw new HttpError(400, 'Child PIN must be exactly 6 digits.');
  }
  return raw.trim();
}

/** Validates a parent password (minimum 8 characters). */
export function validatePassword(raw: unknown): string {
  if (typeof raw !== 'string' || raw.length < 8) {
    throw new HttpError(400, 'Password must be at least 8 characters long.');
  }
  return raw;
}

/** Generates an 8-character single-use invite code. */
export function generateInviteCode(): string {
  const bytes = crypto.randomBytes(8);
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += INVITE_ALPHABET[bytes[i] % INVITE_ALPHABET.length];
  }
  return code;
}

/** Generates a 32-byte hex email verification token. */
export function generateVerificationToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Brute-force protection for login and PIN endpoints.
 * Spec: 5 failed attempts -> 5-minute lockout per account and per IP.
 */

import { HttpError } from '../../shared/errors.ts';

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 5 * 60 * 1000; // 5 minutes

interface AttemptRecord {
  failures: number;
  lockedUntil: number | null;
}

const attempts = new Map<string, AttemptRecord>();

/** Checks whether any of the given keys (IP / account) is currently locked out. */
export function checkLockout(keys: string[]): void {
  const now = Date.now();
  for (const key of keys) {
    const record = attempts.get(key);
    if (!record) continue;
    if (record.lockedUntil !== null) {
      if (now < record.lockedUntil) {
        const remainingSec = Math.ceil((record.lockedUntil - now) / 1000);
        throw new HttpError(
          429,
          `Too many failed attempts. Please try again in ${remainingSec} seconds.`
        );
      }
      // Lockout expired — reset
      attempts.delete(key);
    }
  }
}

/** Records a failed authentication attempt for each key; locks out at 5 failures. */
export function recordFailure(keys: string[]): void {
  const now = Date.now();
  for (const key of keys) {
    const current = attempts.get(key) ?? { failures: 0, lockedUntil: null };
    const failures = current.failures + 1;
    const lockedUntil = failures >= MAX_ATTEMPTS ? now + LOCKOUT_MS : null;
    attempts.set(key, { failures, lockedUntil });
  }
}

/** Clears failure counters on successful authentication. */
export function clearFailures(keys: string[]): void {
  for (const key of keys) {
    attempts.delete(key);
  }
}

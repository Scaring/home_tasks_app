/**
 * JWT signing, verification, and HttpOnly cookie delivery.
 * - Algorithm pinned to HS256 (alg: none rejected).
 * - 7-day lifetime for both master and secondary tokens.
 * - Production refuses to start without a >= 256-bit JWT_SECRET.
 */

import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { Response } from 'express';
import type { JwtClaims } from '../../../shared/types.ts';

export const AUTH_COOKIE_NAME = 'qb_auth';
export const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

let cachedDevSecret: string | null = null;

/** Validates JWT_SECRET at startup (fails fast in production). */
export function ensureJwtSecret(): string {
  const envSecret = process.env.JWT_SECRET;
  const isProd = process.env.NODE_ENV === 'production';

  if (envSecret && Buffer.byteLength(envSecret, 'utf8') >= 32) {
    return envSecret;
  }

  if (isProd) {
    throw new Error(
      'JWT_SECRET environment variable must be set and at least 32 bytes (256 bits) in production.'
    );
  }

  if (envSecret && envSecret.length > 0) {
    console.warn(
      '[auth] JWT_SECRET is shorter than 32 bytes; use a >= 32-byte secret in production.'
    );
    return envSecret;
  }

  if (!cachedDevSecret) {
    cachedDevSecret = crypto.randomBytes(32).toString('hex');
    console.warn(
      '[auth] JWT_SECRET not set; using an ephemeral development secret for this process.'
    );
  }
  return cachedDevSecret;
}

/** Signs a 7-day HS256 JWT with the required claims. */
export function signAuthToken(claims: Omit<JwtClaims, 'iat' | 'exp'>): string {
  const secret = ensureJwtSecret();
  return jwt.sign(claims, secret, {
    algorithm: 'HS256',
    expiresIn: TOKEN_TTL_SECONDS,
  });
}

/** Verifies an HS256 JWT and returns its claims, or null if invalid/expired. */
export function verifyAuthToken(token: string): JwtClaims | null {
  try {
    const secret = ensureJwtSecret();
    const decoded = jwt.verify(token, secret, {
      algorithms: ['HS256'],
    });
    if (!decoded || typeof decoded !== 'object') return null;
    const claims = decoded as Partial<JwtClaims>;
    if (
      typeof claims.sub !== 'string' ||
      typeof claims.familyId !== 'string' ||
      (claims.role !== 'master' && claims.role !== 'secondary') ||
      (claims.memberType !== 'parent' && claims.memberType !== 'child') ||
      typeof claims.tv !== 'number'
    ) {
      return null;
    }
    return claims as JwtClaims;
  } catch {
    return null;
  }
}

/** Sets the HttpOnly auth cookie on the HTTP response. */
export function setAuthCookie(res: Response, token: string): void {
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: TOKEN_TTL_SECONDS * 1000,
    path: '/',
  });
}

/** Clears the HttpOnly auth cookie. */
export function clearAuthCookie(res: Response): void {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
  });
}

/**
 * Express authentication & authorization middleware.
 * - Verifies HS256 JWT from HttpOnly cookie.
 * - Checks per-member `tokenVersion` on every request for immediate revocation.
 * - Enforces tenant (`familyId`) membership and parent/child/master role checks.
 */

import type { NextFunction, Request, Response } from 'express';
import { store } from '../../shared/database/store.ts';
import { HttpError } from '../../shared/errors.ts';
import { setActor } from '../../shared/logger/logger.ts';
import type { Family, FamilyMember, JwtClaims, StoredChild } from '../../../shared/types.ts';
import { AUTH_COOKIE_NAME, verifyAuthToken } from './jwt.ts';

export interface AuthContext {
  claims: JwtClaims;
  family: Family;
  member: FamilyMember | StoredChild;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

/** Finds a member inside a family by ID. */
function findMemberInFamily(family: Family, memberId: string): AuthContext['member'] | null {
  return (
    family.parents.find((parent) => parent._id === memberId) ??
    family.children.find((child) => child._id === memberId) ??
    null
  );
}

/** Extracts client IP for rate limiting. */
export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

/** Requires a valid, non-revoked JWT cookie. */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof token !== 'string' || !token) {
    next(new HttpError(401, 'Authentication required.'));
    return;
  }

  const claims = verifyAuthToken(token);
  if (!claims) {
    next(new HttpError(401, 'Invalid or expired session.'));
    return;
  }

  const family = store.data.families.find((f) => f._id === claims.familyId);
  if (!family || family.active === false) {
    next(new HttpError(401, 'Invalid or expired session.'));
    return;
  }

  const member = findMemberInFamily(family, claims.sub);
  if (!member) {
    next(new HttpError(401, 'Invalid or expired session.'));
    return;
  }

  const currentVersion = member.tokenVersion ?? 1;
  if (claims.tv !== currentVersion) {
    next(new HttpError(401, 'Session has been revoked. Please sign in again.'));
    return;
  }

  req.auth = { claims, family, member };
  setActor(member.role);
  next();
}

/** Ensures the authenticated member belongs to the `:familyId` (or `:id`) route tenant. */
export function requireFamilyMember(req: Request, _res: Response, next: NextFunction): void {
  const targetFamilyId = req.params.familyId || req.params.id;
  if (!req.auth) {
    next(new HttpError(401, 'Authentication required.'));
    return;
  }
  if (!targetFamilyId || req.auth.family._id !== targetFamilyId) {
    next(new HttpError(403, 'Access denied for this family.'));
    return;
  }
  next();
}

/**
 * Child a request acts on. Parents may name any child of the family (validated by the
 * services); a child may only act as themselves.
 */
export function scopeChildId(req: Request, requested?: string): string | undefined {
  const { member } = req.auth!;
  if (member.role === 'parent') return requested;
  if (requested && requested !== member._id) {
    throw new HttpError(403, 'You can only do this for yourself.');
  }
  return member._id;
}

/** Ensures the authenticated member is a parent. */
export function requireParent(req: Request, _res: Response, next: NextFunction): void {
  if (!req.auth) {
    next(new HttpError(401, 'Authentication required.'));
    return;
  }
  if (req.auth.member.role !== 'parent') {
    next(new HttpError(403, 'Parent access required.'));
    return;
  }
  next();
}

/** Ensures the authenticated member holds a master token (registering parent). */
export function requireMaster(req: Request, _res: Response, next: NextFunction): void {
  if (!req.auth) {
    next(new HttpError(401, 'Authentication required.'));
    return;
  }
  if (req.auth.claims.role !== 'master') {
    next(new HttpError(403, 'Master account access required.'));
    return;
  }
  next();
}

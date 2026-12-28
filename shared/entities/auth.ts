/**
 * Authentication & registration shared types.
 */

import type { FamilySummary, MemberRole } from './family';

export type TokenRole = 'master' | 'secondary';

export interface JwtClaims {
  sub: string;
  familyId: string;
  role: TokenRole;
  memberType: MemberRole;
  tv: number;
  iat?: number;
  exp?: number;
}

export interface AuthMember {
  _id: string;
  familyId: string;
  name: string;
  role: MemberRole;
  tokenRole: TokenRole;
  avatar: string;
  email?: string;
  phoneNumber?: string;
  mustSetCredential?: boolean;
}

export interface AuthMeResponse {
  member: AuthMember;
  family: FamilySummary;
}

export interface ParentInvite {
  _id: string;
  familyId: string;
  codeHash: string;
  parentName?: string;
  phoneNumber?: string;
  createdByMemberId: string;
  expiresAt: string;
  usedAt?: string;
  createdAt: string;
}

export interface CreateInviteResponse {
  code: string;
  inviteUrl: string;
  expiresAt: string;
}

export interface RegisterResponse {
  message: string;
  familyId: string;
  emailVerificationRequired: boolean;
  /** Returned only in non-production environments to ease local development & testing. */
  verificationUrl?: string;
  verificationToken?: string;
}

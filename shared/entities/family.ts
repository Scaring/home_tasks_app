/**
 * Family entity types.
 * Represents a household group containing 1–2 parents, 1 child,
 * progression stats (points, XP, level), and hashed parent PIN protection.
 */

export type MemberRole = 'parent' | 'child';

export interface FamilyMember {
  _id: string;
  name: string;
  role: MemberRole;
  avatar: string;
  /** Normalized E.164 phone number, unique across all families. */
  phoneNumber?: string;
  /** Normalized lowercase email (parents only). */
  email?: string;
  /** Bcrypt hash of parent password. Never sent to clients. */
  passwordHash?: string;
  /** Bcrypt hash of child's 6-digit PIN. Never sent to clients. */
  pinHash?: string;
  /** 'master' for the registering parent, 'secondary' for all other members. */
  tokenRole?: 'master' | 'secondary';
  /** Monotonic version for JWT revocation. */
  tokenVersion?: number;
  /** Whether the registering parent has confirmed their email address. */
  emailVerified?: boolean;
  /** SHA-256 hash of the pending email verification token. */
  emailVerificationTokenHash?: string;
  /** ISO timestamp when the email verification token expires. */
  emailVerificationExpiresAt?: string;
  /** True when the member must set their password/PIN on first login. */
  mustSetCredential?: boolean;
}

/** Public-safe member representation sent to the client. */
export interface FamilyMemberSummary {
  _id: string;
  name: string;
  role: MemberRole;
  avatar: string;
  phoneNumber?: string;
  email?: string;
  tokenRole?: 'master' | 'secondary';
  hasPin?: boolean;
  mustSetCredential?: boolean;
}

export interface Family {
  _id: string;
  name: string;
  parents: FamilyMember[]; // 1 or 2 parents
  child: FamilyMember; // 1 child
  /** Legacy plaintext PIN (migrated to parentPinHash on startup if present). */
  parentPin?: string;
  /** Bcrypt hash of the optional parent PIN for sensitive actions. */
  parentPinHash?: string;
  /** Family becomes active once the registering parent verifies their email. */
  active?: boolean;
  childPoints: number; // Current spendable point balance
  totalPointsEarned: number; // Lifetime points earned
  level: number; // Current game level (1–4)
  experiencePoints: number; // Cumulative XP used for level progression
  createdAt: string;
}

/**
 * Public-safe family representation sent to the client.
 * Strips raw credentials and exposes only safe member summaries and `hasParentPin`.
 */
export type FamilySummary = Omit<
  Family,
  'parentPin' | 'parentPinHash' | 'parents' | 'child'
> & {
  parents: FamilyMemberSummary[];
  child: FamilyMemberSummary;
  hasParentPin: boolean;
};

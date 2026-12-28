/**
 * Family entity types.
 * Represents a household group containing 1–2 parents and 1–6 children.
 */

export type MemberRole = 'parent' | 'child';

/** Visual theme a child sees on their own board. The parent view is always `calm`. */
export type ChildTheme = 'playful' | 'calm' | 'warm';

/** Per-child age mode: Little (3–5), Junior (6–8), Explorer (9–12). */
export type AgeMode = 'little' | 'junior' | 'explorer';

export const CHILD_THEMES: readonly ChildTheme[] = ['playful', 'warm', 'calm'];
export const AGE_MODES: readonly AgeMode[] = ['little', 'junior', 'explorer'];
export const DEFAULT_AGE_MODE: AgeMode = 'junior';

/** Recommended theme for a newly created child, based on age mode. */
export function defaultThemeForAgeMode(ageMode: AgeMode): ChildTheme {
  if (ageMode === 'little') return 'playful';
  if (ageMode === 'explorer') return 'calm';
  return 'warm';
}

export function isChildTheme(value: unknown): value is ChildTheme {
  return typeof value === 'string' && (CHILD_THEMES as readonly string[]).includes(value);
}

export function isAgeMode(value: unknown): value is AgeMode {
  return typeof value === 'string' && (AGE_MODES as readonly string[]).includes(value);
}

export interface FamilyMember {
  _id: string;
  name: string;
  role: 'parent';
  avatar: string;
  /** Normalized E.164 phone number, unique across all families. */
  phoneNumber?: string;
  /** Normalized lowercase email (parents only). */
  email?: string;
  /** Bcrypt hash of parent password. Never sent to clients. */
  passwordHash?: string;
  /** 'master' for the registering parent, 'secondary' for the invited one. */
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

/** Public-safe parent representation sent to the client. */
export interface FamilyMemberSummary {
  _id: string;
  name: string;
  role: 'parent';
  avatar: string;
  phoneNumber?: string;
  email?: string;
  tokenRole?: 'master' | 'secondary';
  mustSetCredential?: boolean;
}

/** Public-safe child representation sent to the client. */
export interface ChildProfile {
  _id: string;
  name: string;
  role: 'child';
  avatar: string;
  phone?: string; // E.164, unique across all families; the child's login name
  childPoints: number;
  totalPointsEarned: number;
  level: number;
  experiencePoints: number;
  theme: ChildTheme;
  themeLocked: boolean; // set by a parent only; blocks child-side theme changes
  ageMode: AgeMode;
  hasPin?: boolean; // computed when sending to clients
  /** True when the child must choose their PIN on first login. */
  mustSetCredential?: boolean;
  createdAt: string;
}

/** Child as stored on the server, with credentials. Never send this to clients. */
export interface StoredChild extends ChildProfile {
  /** Bcrypt hash of the child's 6-digit PIN. */
  pinHash?: string;
  /** Monotonic version for JWT revocation. */
  tokenVersion?: number;
}

export interface Family {
  _id: string;
  name: string;
  parents: FamilyMember[]; // 1–2
  children: StoredChild[]; // 1–6
  /** Legacy plaintext PIN (migrated to parentPinHash on startup if present). */
  parentPin?: string;
  /** Bcrypt hash of the optional parent PIN for sensitive actions. */
  parentPinHash?: string;
  /** Family becomes active once the registering parent verifies their email. */
  active?: boolean;
  createdAt: string;
}

/**
 * Public-safe family representation sent to the client.
 * Strips raw credentials and exposes only safe member summaries and `hasParentPin`.
 */
export type FamilySummary = Omit<
  Family,
  'parentPin' | 'parentPinHash' | 'parents' | 'children'
> & {
  parents: FamilyMemberSummary[];
  children: ChildProfile[];
  hasParentPin: boolean;
};

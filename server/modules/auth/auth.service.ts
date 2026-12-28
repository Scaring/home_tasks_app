/**
 * Auth & Registration domain service.
 * Implements:
 * - Family + registering parent registration with email verification
 * - Parent email/password login (master or secondary JWT)
 * - Child phone + 6-digit PIN login (with first-login PIN setup)
 * - Logout with tokenVersion revocation
 * - Single-use 48h parent invite codes (second parent sets password on accept)
 * - Parent PIN verification & child PIN reset (with token revocation)
 * - Brute-force lockout (5 attempts -> 5-minute lockout per account and IP)
 */

import {
  createDefaultCategories,
  generateId,
  store,
} from '../../shared/database/store.ts';
import { HttpError } from '../../shared/errors.ts';
import { sanitizeFamily } from '../families/family.service.ts';
import type {
  AuthMember,
  AuthMeResponse,
  CreateInviteResponse,
  Family,
  FamilyMember,
  ParentInvite,
  RegisterResponse,
} from '../../../shared/types.ts';
import {
  constantTimeEqual,
  generateInviteCode,
  generateVerificationToken,
  hashSecret,
  normalizeEmail,
  normalizePhoneE164,
  sha256Hex,
  validateChildPin,
  validatePassword,
  verifySecret,
} from './crypto.ts';
import { signAuthToken } from './jwt.ts';
import { checkLockout, clearFailures, recordFailure } from './rateLimit.ts';

const INVITE_TTL_MS = 48 * 60 * 60 * 1000; // 48 hours
const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function toAuthMember(family: Family, member: FamilyMember): AuthMember {
  return {
    _id: member._id,
    familyId: family._id,
    name: member.name,
    role: member.role,
    tokenRole: member.tokenRole ?? 'secondary',
    avatar: member.avatar,
    email: member.email,
    phoneNumber: member.phoneNumber,
    mustSetCredential: member.mustSetCredential,
  };
}

function isEmailTaken(email: string): boolean {
  return store.data.families.some((family) =>
    (family.parents ?? []).some((parent) => parent?.email === email)
  );
}

function isPhoneTaken(phoneNumber: string): boolean {
  return store.data.families.some(
    (family) =>
      family.child?.phoneNumber === phoneNumber ||
      (family.parents ?? []).some((parent) => parent?.phoneNumber === phoneNumber)
  );
}

function issueTokenForMember(family: Family, member: FamilyMember): string {
  return signAuthToken({
    sub: member._id,
    familyId: family._id,
    role: member.tokenRole ?? 'secondary',
    memberType: member.role,
    tv: member.tokenVersion ?? 1,
  });
}

function getAppOrigin(): string {
  return (process.env.APP_ORIGIN || 'http://localhost:5173').replace(/\/$/, '');
}

export const authService = {
  /** Migrates any legacy plaintext `parentPin` to `parentPinHash` on startup. */
  async migrateLegacyPins(): Promise<void> {
    let changed = false;
    for (const family of store.data.families) {
      if (family.parentPin && !family.parentPinHash) {
        family.parentPinHash = await hashSecret(family.parentPin.trim());
        delete family.parentPin;
        changed = true;
      }
    }
    if (changed) {
      await store.save();
    }
  },

  /** Registers a new family, registering parent (master), and first child. */
  async register(input: {
    familyName?: string;
    parentName?: string;
    parentEmail?: string;
    parentPassword?: string;
    parentPhone?: string;
    parentAvatar?: string;
    parentPin?: string;
    childName?: string;
    childPhone?: string;
    childAvatar?: string;
    childPin?: string;
  }): Promise<RegisterResponse> {
    const familyName = input.familyName?.trim();
    const parentName = input.parentName?.trim();
    const childName = input.childName?.trim();

    if (!familyName) throw new HttpError(400, 'Family name is required.');
    if (!parentName) throw new HttpError(400, 'Parent name is required.');
    if (!childName) throw new HttpError(400, 'Child name is required.');

    const email = normalizeEmail(input.parentEmail);
    const password = validatePassword(input.parentPassword);
    const parentPhone = normalizePhoneE164(input.parentPhone);
    const childPhone = normalizePhoneE164(input.childPhone);

    if (parentPhone === childPhone) {
      throw new HttpError(400, 'Parent and child must have different phone numbers.');
    }
    if (isEmailTaken(email)) {
      throw new HttpError(409, 'An account with this email already exists.');
    }
    if (isPhoneTaken(parentPhone) || isPhoneTaken(childPhone)) {
      throw new HttpError(409, 'One of the phone numbers is already registered.');
    }

    const passwordHash = await hashSecret(password);
    const parentPinHash = input.parentPin?.trim()
      ? await hashSecret(input.parentPin.trim())
      : undefined;

    let childPinHash: string | undefined;
    let childMustSetCredential = true;
    if (input.childPin && input.childPin.trim().length > 0) {
      const validPin = validateChildPin(input.childPin);
      childPinHash = await hashSecret(validPin);
      childMustSetCredential = false;
    }

    const verificationToken = generateVerificationToken();
    const verificationTokenHash = sha256Hex(verificationToken);
    const verificationExpiresAt = new Date(Date.now() + EMAIL_VERIFY_TTL_MS).toISOString();

    const familyId = generateId();
    const registeringParent: FamilyMember = {
      _id: generateId(),
      name: parentName,
      role: 'parent',
      avatar: input.parentAvatar?.trim() || '🦸‍♀️',
      email,
      phoneNumber: parentPhone,
      passwordHash,
      tokenRole: 'master',
      tokenVersion: 1,
      emailVerified: false,
      emailVerificationTokenHash: verificationTokenHash,
      emailVerificationExpiresAt: verificationExpiresAt,
      mustSetCredential: false,
    };

    const childMember: FamilyMember = {
      _id: generateId(),
      name: childName,
      role: 'child',
      avatar: input.childAvatar?.trim() || '🦊',
      phoneNumber: childPhone,
      pinHash: childPinHash,
      tokenRole: 'secondary',
      tokenVersion: 1,
      mustSetCredential: childMustSetCredential,
    };

    const family: Family = {
      _id: familyId,
      name: familyName,
      parents: [registeringParent],
      child: childMember,
      parentPinHash,
      active: false,
      childPoints: 0,
      totalPointsEarned: 0,
      level: 1,
      experiencePoints: 0,
      createdAt: new Date().toISOString(),
    };

    const categories = createDefaultCategories(familyId);
    store.data.families.push(family);
    store.data.categories.push(...categories);
    await store.save();

    const verificationUrl = `${getAppOrigin()}/verify-email?token=${verificationToken}`;
    const isProd = process.env.NODE_ENV === 'production';

    if (!isProd) {
      // Never log passwords, PINs, or JWTs. In dev, print only the email verification URL.
      console.info(`[auth] Email verification link for ${email}: ${verificationUrl}`);
    }

    return {
      message: 'Registration successful. Please verify your email address to activate your family.',
      familyId,
      emailVerificationRequired: true,
      ...(isProd ? {} : { verificationUrl, verificationToken }),
    };
  },

  /** Confirms the registering parent's email and activates the family. */
  async verifyEmail(rawToken: unknown): Promise<{ token: string; auth: AuthMeResponse }> {
    if (typeof rawToken !== 'string' || !rawToken.trim()) {
      throw new HttpError(400, 'Verification token is required.');
    }

    const tokenHash = sha256Hex(rawToken.trim());
    const now = Date.now();

    for (const family of store.data.families) {
      for (const parent of family.parents) {
        if (
          parent.emailVerificationTokenHash &&
          constantTimeEqual(parent.emailVerificationTokenHash, tokenHash)
        ) {
          if (
            parent.emailVerificationExpiresAt &&
            new Date(parent.emailVerificationExpiresAt).getTime() < now
          ) {
            throw new HttpError(400, 'Verification link has expired.');
          }
          parent.emailVerified = true;
          delete parent.emailVerificationTokenHash;
          delete parent.emailVerificationExpiresAt;
          family.active = true;
          await store.save();

          const token = issueTokenForMember(family, parent);
          return {
            token,
            auth: {
              member: toAuthMember(family, parent),
              family: sanitizeFamily(family),
            },
          };
        }
      }
    }

    throw new HttpError(400, 'Invalid or already used verification link.');
  },

  /** Authenticates a parent with email + password. */
  async loginParent(
    rawEmail: unknown,
    rawPassword: unknown,
    ip: string
  ): Promise<{ token: string; auth: AuthMeResponse }> {
    const email = normalizeEmail(rawEmail);
    const password = typeof rawPassword === 'string' ? rawPassword : '';
    const lockKeys = [`ip:${ip}`, `email:${email}`];

    checkLockout(lockKeys);

    let matchedFamily: Family | null = null;
    let matchedParent: FamilyMember | null = null;

    for (const family of store.data.families) {
      const parent = family.parents.find((p) => p.email === email);
      if (parent) {
        matchedFamily = family;
        matchedParent = parent;
        break;
      }
    }

    if (!matchedFamily || !matchedParent || !matchedParent.passwordHash) {
      recordFailure(lockKeys);
      throw new HttpError(401, 'Invalid credentials.');
    }

    const valid = await verifySecret(password, matchedParent.passwordHash);
    if (!valid) {
      recordFailure(lockKeys);
      throw new HttpError(401, 'Invalid credentials.');
    }

    if (matchedParent.emailVerified === false || matchedFamily.active === false) {
      throw new HttpError(403, 'Please verify your email address before signing in.');
    }

    clearFailures(lockKeys);
    const token = issueTokenForMember(matchedFamily, matchedParent);
    return {
      token,
      auth: {
        member: toAuthMember(matchedFamily, matchedParent),
        family: sanitizeFamily(matchedFamily),
      },
    };
  },

  /**
   * Authenticates a child with normalized E.164 phone number + 6-digit PIN.
   * Per decision 9, if the child has not yet set a PIN (`mustSetCredential`),
   * submitting a valid 6-digit PIN sets it on first login.
   */
  async loginChild(
    rawPhone: unknown,
    rawPin: unknown,
    ip: string
  ): Promise<{ token: string; auth: AuthMeResponse; pinInitialized?: boolean }> {
    const phone = normalizePhoneE164(rawPhone);
    const pin = validateChildPin(rawPin);
    const lockKeys = [`ip:${ip}`, `phone:${phone}`];

    checkLockout(lockKeys);

    const family = store.data.families.find(
      (f) => f.child?.phoneNumber === phone && f.active !== false
    );

    if (!family) {
      recordFailure(lockKeys);
      throw new HttpError(401, 'Invalid credentials.');
    }

    const child = family.child;
    let pinInitialized = false;

    if (child.mustSetCredential || !child.pinHash) {
      child.pinHash = await hashSecret(pin);
      child.mustSetCredential = false;
      child.tokenVersion = child.tokenVersion ?? 1;
      await store.save();
      pinInitialized = true;
    } else {
      const valid = await verifySecret(pin, child.pinHash);
      if (!valid) {
        recordFailure(lockKeys);
        throw new HttpError(401, 'Invalid credentials.');
      }
    }

    clearFailures(lockKeys);
    const token = issueTokenForMember(family, child);
    return {
      token,
      pinInitialized,
      auth: {
        member: toAuthMember(family, child),
        family: sanitizeFamily(family),
      },
    };
  },

  /** Logs out the authenticated member by incrementing their tokenVersion. */
  async logout(member: FamilyMember): Promise<void> {
    member.tokenVersion = (member.tokenVersion ?? 1) + 1;
    await store.save();
  },

  /** Returns the current authenticated member and sanitized family. */
  getMe(family: Family, member: FamilyMember): AuthMeResponse {
    return {
      member: toAuthMember(family, member),
      family: sanitizeFamily(family),
    };
  },

  /** Creates a single-use 48-hour invite code for a second parent. */
  async createInvite(
    family: Family,
    createdByMemberId: string,
    input?: { parentName?: string; phoneNumber?: string }
  ): Promise<CreateInviteResponse> {
    if (family.parents.length >= 2) {
      throw new HttpError(400, 'This family already has 2 parents.');
    }

    const code = generateInviteCode();
    const now = Date.now();
    const expiresAt = new Date(now + INVITE_TTL_MS).toISOString();

    const invite: ParentInvite = {
      _id: generateId(),
      familyId: family._id,
      codeHash: sha256Hex(code),
      parentName: input?.parentName?.trim() || undefined,
      phoneNumber: input?.phoneNumber?.trim()
        ? normalizePhoneE164(input.phoneNumber)
        : undefined,
      createdByMemberId,
      expiresAt,
      createdAt: new Date(now).toISOString(),
    };

    store.data.invites.push(invite);
    await store.save();

    return {
      code,
      inviteUrl: `${getAppOrigin()}/accept-invite?code=${code}`,
      expiresAt,
    };
  },

  /** Accepts a parent invite code, creating the second parent with their chosen password. */
  async acceptInvite(
    input: {
      code?: string;
      name?: string;
      email?: string;
      password?: string;
      phoneNumber?: string;
      avatar?: string;
    },
    ip: string
  ): Promise<{ token: string; auth: AuthMeResponse }> {
    const lockKeys = [`ip:${ip}`];
    checkLockout(lockKeys);

    if (typeof input.code !== 'string' || !input.code.trim()) {
      recordFailure(lockKeys);
      throw new HttpError(400, 'Invite code is required.');
    }

    const normalizedCode = input.code.trim().toUpperCase();
    const codeHash = sha256Hex(normalizedCode);
    const invite = store.data.invites.find((item) =>
      constantTimeEqual(item.codeHash, codeHash)
    );

    if (
      !invite ||
      invite.usedAt ||
      new Date(invite.expiresAt).getTime() < Date.now()
    ) {
      recordFailure(lockKeys);
      throw new HttpError(400, 'Invalid or expired invite code.');
    }

    const family = store.data.families.find((f) => f._id === invite.familyId);
    if (!family || family.active === false) {
      throw new HttpError(404, 'Family not found.');
    }
    if (family.parents.length >= 2) {
      throw new HttpError(400, 'This family already has 2 parents.');
    }

    const name = input.name?.trim() || invite.parentName;
    if (!name) throw new HttpError(400, 'Parent name is required.');

    const email = normalizeEmail(input.email);
    const password = validatePassword(input.password);
    const phoneNumber = normalizePhoneE164(input.phoneNumber || invite.phoneNumber);

    if (isEmailTaken(email)) {
      throw new HttpError(409, 'An account with this email already exists.');
    }
    if (isPhoneTaken(phoneNumber)) {
      throw new HttpError(409, 'This phone number is already registered.');
    }

    const passwordHash = await hashSecret(password);
    const secondParent: FamilyMember = {
      _id: generateId(),
      name,
      role: 'parent',
      avatar: input.avatar?.trim() || '🦸‍♂️',
      email,
      phoneNumber,
      passwordHash,
      tokenRole: 'secondary',
      tokenVersion: 1,
      emailVerified: true,
      mustSetCredential: false,
    };

    family.parents.push(secondParent);
    invite.usedAt = new Date().toISOString();
    await store.save();

    clearFailures(lockKeys);
    const token = issueTokenForMember(family, secondParent);
    return {
      token,
      auth: {
        member: toAuthMember(family, secondParent),
        family: sanitizeFamily(family),
      },
    };
  },

  /** Sets or resets a child's 6-digit PIN (parent only) and revokes existing child tokens. */
  async setChildPin(
    family: Family,
    memberId: string,
    rawPin: unknown
  ): Promise<{ updated: true }> {
    if (family.child._id !== memberId) {
      throw new HttpError(404, 'Child member not found in this family.');
    }

    const pin = validateChildPin(rawPin);
    family.child.pinHash = await hashSecret(pin);
    family.child.mustSetCredential = false;
    family.child.tokenVersion = (family.child.tokenVersion ?? 1) + 1;
    await store.save();

    return { updated: true };
  },

  /** Verifies the hashed Parent PIN with brute-force lockout protection. */
  async verifyParentPin(
    family: Family,
    rawPin: unknown,
    ip: string,
    memberId: string
  ): Promise<{ valid: boolean }> {
    if (!family.parentPinHash) {
      return { valid: true };
    }

    const lockKeys = [`ip:${ip}`, `parent-pin:${memberId}`];
    checkLockout(lockKeys);

    const pin = typeof rawPin === 'string' ? rawPin.trim() : '';
    const valid = await verifySecret(pin, family.parentPinHash);
    if (!valid) {
      recordFailure(lockKeys);
      return { valid: false };
    }

    clearFailures(lockKeys);
    return { valid: true };
  },
};

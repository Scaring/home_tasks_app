/**
 * Family domain service.
 * Owns child profiles, dashboard aggregation,
 * XP-to-level progression rules, and manual point awards.
 */

import {
  generateId,
  getTodayDateKey,
  store,
} from '../../shared/database/store.ts';
import { HttpError } from '../../shared/errors.ts';
import { normalizePhoneE164 } from '../auth/crypto.ts';
import { isPhoneTaken } from '../auth/phones.ts';
import { logEvent } from '../../shared/logger/domain.ts';
import {
  DEFAULT_AGE_MODE,
  defaultThemeForAgeMode,
  isAgeMode,
  isChildTheme,
  type AgeMode,
  type ChildProfile,
  type DashboardData,
  type Family,
  type FamilyMember,
  type FamilyMemberSummary,
  type FamilySummary,
  type HistoryEntry,
  type StoredChild,
} from '../../../shared/types.ts';

/** Maps cumulative XP to the child's game level (1 through 4). */
export function levelForExperience(experiencePoints: number): number {
  if (experiencePoints >= 10000) return 4;
  if (experiencePoints >= 1500) return 3;
  if (experiencePoints >= 500) return 2;
  return 1;
}

/** Strips sensitive auth fields from a FamilyMember before returning to HTTP clients. */
export function sanitizeMember(member: FamilyMember): FamilyMemberSummary {
  return {
    _id: member._id,
    name: member.name,
    role: member.role,
    avatar: member.avatar,
    phoneNumber: member.phoneNumber,
    email: member.email,
    tokenRole: member.tokenRole,
    mustSetCredential: member.mustSetCredential,
  };
}

/** Strips the PIN hash and token version from a child before returning it to HTTP clients. */
export function sanitizeChild(child: StoredChild): ChildProfile {
  const { pinHash, tokenVersion, ...profile } = child;
  return { ...profile, hasPin: Boolean(pinHash) };
}

/** Strips sensitive credentials before returning a Family to HTTP clients. */
export function sanitizeFamily(family: Family): FamilySummary {
  const { parentPin, parentPinHash, parents, children, ...rest } = family;
  return {
    ...rest,
    parents: parents.map(sanitizeMember),
    children: children.map(sanitizeChild),
    hasParentPin: Boolean(
      (parentPinHash && parentPinHash.length > 0) ||
        (parentPin && parentPin.trim().length > 0)
    ),
  };
}

function getFamily(familyId: string): Family {
  const family = store.data.families.find((item) => item._id === familyId);
  if (!family) throw new HttpError(404, 'Family not found.');
  return family;
}

function getChild(family: Family, childId?: string): StoredChild {
  if (!childId) throw new HttpError(400, 'childId is required');
  const child = family.children.find((item) => item._id === childId);
  if (!child) throw new HttpError(404, 'Child not found in this family.');
  return child;
}

function assertChildNameAvailable(family: Family, name: string, excludedId?: string): void {
  const duplicate = family.children.some(
    (child) => child._id !== excludedId && child.name.toLocaleLowerCase() === name.toLocaleLowerCase()
  );
  if (duplicate) throw new HttpError(400, 'Child names must be unique within a family.');
}

export type ChildUpdateActor = 'parent' | 'child';

export interface ChildProfilePatch {
  name?: string;
  avatar?: string;
  phone?: string;
  theme?: unknown;
  ageMode?: unknown;
  themeLocked?: unknown;
}

function resolveNewChildAgeMode(ageMode: unknown): AgeMode {
  if (ageMode === undefined || ageMode === null || ageMode === '') return DEFAULT_AGE_MODE;
  if (!isAgeMode(ageMode)) throw new HttpError(400, 'Invalid age mode.');
  return ageMode;
}

/** Appearance defaults for a newly created child (spec 2.3). */
function newChildAppearance(ageMode: AgeMode): Pick<ChildProfile, 'ageMode' | 'theme' | 'themeLocked'> {
  return { ageMode, theme: defaultThemeForAgeMode(ageMode), themeLocked: false };
}

/** Validates a child's login phone and makes sure no other member uses it. */
function resolveChildPhone(raw: unknown, childId?: string): string {
  const phone = normalizePhoneE164(raw);
  if (isPhoneTaken(phone, childId)) {
    throw new HttpError(409, 'This phone number is already registered.');
  }
  return phone;
}

/** Validates 1–6 children for a new family and builds their profiles, without credentials. */
export function buildChildren(
  input: Array<{ name?: string; avatar?: string; ageMode?: unknown }> | undefined
): StoredChild[] {
  if (!Array.isArray(input) || input.length < 1) {
    throw new HttpError(400, 'Please add 1 to 6 children.');
  }
  if (input.length > 6) {
    throw new HttpError(400, 'A family can have at most 6 children.');
  }
  const names = input.map((child) => child?.name?.trim() ?? '');
  if (names.some((name) => !name)) {
    throw new HttpError(400, 'Child name is required.');
  }
  if (new Set(names.map((name) => name.toLocaleLowerCase())).size !== names.length) {
    throw new HttpError(400, 'Child names must be unique within a family.');
  }
  const createdAt = new Date().toISOString();
  return input.map((child, index) => ({
    _id: generateId(),
    name: names[index],
    role: 'child',
    avatar: child.avatar?.trim() || ['🦊', '🦄', '🐼', '🦁', '🚀', '🦖'][index % 6],
    childPoints: 0,
    totalPointsEarned: 0,
    level: 1,
    experiencePoints: 0,
    ...newChildAppearance(resolveNewChildAgeMode(child.ageMode)),
    createdAt,
  }));
}

export const familyService = {
  /**
   * Builds the full Dashboard read model for a family.
   * Ensures daily recurring tasks and yesterday's completed one-time tasks
   * are synchronized before returning the payload.
   */
  async getDashboard(familyId: string, childId?: string): Promise<DashboardData> {
    const family = getFamily(familyId);
    if (childId) getChild(family, childId);

    await store.syncTasksForFamily(familyId);

    const categories = store.data.categories.filter((c) => c.familyId === familyId);
    const allTasks = store.data.tasks.filter((t) => t.familyId === familyId);
    const scopedTasks = childId ? allTasks.filter((task) => task.childId === childId) : allTasks;
    const tasks = scopedTasks.filter((t) => !t.isSuggestion);
    const suggestions = scopedTasks.filter((t) => t.isSuggestion);
    const familyRewards = store.data.rewards.filter((r) => r.familyId === familyId);
    const rewards = familyRewards.filter(
      (reward) => !reward.isSuggestion && reward.status === 'available'
    );
    const rewardSuggestions = familyRewards.filter(
      (reward) =>
        reward.isSuggestion &&
        (!childId || reward.suggestedByChildId === childId)
    );
    const rewardClaims = store.data.rewardClaims.filter(
      (claim) =>
        claim.familyId === familyId &&
        claim.status === 'pending'
    );
    const history = store.data.history
      .filter((h) => h.familyId === familyId && (!childId || h.childId === childId))
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    return {
      family: sanitizeFamily(family),
      children: family.children.map(sanitizeChild),
      activeChildId: childId,
      categories,
      tasks,
      suggestions,
      rewards,
      rewardSuggestions,
      rewardClaims,
      history,
      todayDateKey: getTodayDateKey(),
    };
  },

  /**
   * Converts spendable balance points into experience points (1:1 ratio).
   * Automatically upgrades the child's level when XP crosses a threshold and logs history.
   */
  async spendPointsForExperience(familyId: string, childId?: string, points?: number) {
    const family = getFamily(familyId);
    const child = getChild(family, childId);
    if (!Number.isSafeInteger(points) || Number(points) <= 0) {
      throw new HttpError(400, 'Points must be a positive whole number.');
    }

    const amount = Number(points);
    if (amount > child.childPoints) {
      throw new HttpError(400, 'Cannot spend more points than are available.');
    }

    const previousLevel = child.level;
    child.childPoints -= amount;
    child.experiencePoints += amount;
    child.level = Math.max(child.level, levelForExperience(child.experiencePoints));

    const historyEntry: HistoryEntry = {
      _id: generateId(),
      familyId,
      childId: child._id,
      type: 'experience_purchased',
      title: 'Spent points for experience',
      experienceDelta: amount,
      pointsDelta: -amount,
      dateKey: getTodayDateKey(),
      timestamp: new Date().toISOString(),
    };
    store.data.history.push(historyEntry);

    if (child.level > previousLevel) {
      store.data.history.push({
        _id: generateId(),
        familyId,
        childId: child._id,
        type: 'level_up',
        level: child.level,
        title: `Level ${child.level}`,
        pointsDelta: 0,
        dateKey: getTodayDateKey(),
        timestamp: new Date().toISOString(),
      });
    }
    await store.save();
    logEvent('points.spent_xp', { familyId, childId: child._id, points: amount, level: child.level });
    if (child.level > previousLevel) {
      logEvent('level.up', { familyId, childId: child._id, level: child.level });
    }

    return {
      childId: child._id,
      level: child.level,
      childPoints: child.childPoints,
      experiencePoints: child.experiencePoints,
      spentPoints: amount,
      levelsGained: child.level - previousLevel,
    };
  },

  /** Allows a parent to manually grant bonus points directly to the child's balance. */
  async awardPoints(familyId: string, childId?: string, points?: number) {
    const family = getFamily(familyId);
    const child = getChild(family, childId);
    if (!Number.isSafeInteger(points) || Number(points) <= 0) {
      throw new HttpError(400, 'Points must be a positive whole number.');
    }

    const amount = Number(points);
    child.childPoints += amount;
    child.totalPointsEarned += amount;

    const historyEntry: HistoryEntry = {
      _id: generateId(),
      familyId,
      childId: child._id,
      type: 'points_awarded',
      title: 'Points added by parent',
      pointsDelta: amount,
      dateKey: getTodayDateKey(),
      timestamp: new Date().toISOString(),
    };
    store.data.history.push(historyEntry);
    await store.save();
    logEvent('points.awarded', {
      familyId,
      childId: child._id,
      points: amount,
      newBalance: child.childPoints,
    });

    return {
      childId: child._id,
      childPoints: child.childPoints,
      totalPointsEarned: child.totalPointsEarned,
    };
  },

  async addChild(
    familyId: string,
    input: { name?: string; avatar?: string; ageMode?: AgeMode; phone?: string }
  ): Promise<ChildProfile> {
    const family = getFamily(familyId);
    if (family.children.length >= 6) {
      throw new HttpError(400, 'A family can have at most 6 children.');
    }
    const name = input.name?.trim();
    if (!name) throw new HttpError(400, 'Child name is required.');
    assertChildNameAvailable(family, name);
    const ageMode = resolveNewChildAgeMode(input.ageMode);
    const phone = input.phone?.trim() ? resolveChildPhone(input.phone) : undefined;
    const child: StoredChild = {
      _id: generateId(),
      name,
      role: 'child',
      avatar: input.avatar || '🦊',
      phone,
      childPoints: 0,
      totalPointsEarned: 0,
      level: 1,
      experiencePoints: 0,
      ...newChildAppearance(ageMode),
      tokenVersion: 1,
      mustSetCredential: true,
      createdAt: new Date().toISOString(),
    };
    family.children.push(child);
    await store.save();
    logEvent('child.added', { familyId, childId: child._id });
    return sanitizeChild(child);
  },

  async updateChild(
    familyId: string,
    childId: string,
    input: ChildProfilePatch,
    actor: ChildUpdateActor = 'parent'
  ): Promise<ChildProfile> {
    const family = getFamily(familyId);
    const child = getChild(family, childId);

    if (actor === 'child') {
      const parentOnly = (['name', 'avatar', 'phone', 'ageMode', 'themeLocked'] as const).filter(
        (key) => input[key] !== undefined
      );
      if (parentOnly.length > 0) {
        throw new HttpError(403, 'Only a parent can change this setting.');
      }
    }
    if (input.theme !== undefined && !isChildTheme(input.theme)) {
      throw new HttpError(400, 'Invalid theme.');
    }
    if (input.ageMode !== undefined && !isAgeMode(input.ageMode)) {
      throw new HttpError(400, 'Invalid age mode.');
    }
    if (input.themeLocked !== undefined && typeof input.themeLocked !== 'boolean') {
      throw new HttpError(400, 'Invalid theme lock.');
    }
    if (actor === 'child' && input.theme !== undefined && child.themeLocked) {
      throw new HttpError(403, 'Theme is locked by a parent.');
    }

    const phone = input.phone?.trim() ? resolveChildPhone(input.phone, childId) : undefined;
    const before = { ...child };

    if (input.name !== undefined) {
      const name = input.name.trim();
      if (!name) throw new HttpError(400, 'Child name is required.');
      assertChildNameAvailable(family, name, childId);
      child.name = name;
    }
    if (input.avatar !== undefined) {
      if (!input.avatar.trim()) throw new HttpError(400, 'Child avatar is required.');
      child.avatar = input.avatar.trim();
    }
    if (input.phone !== undefined) {
      child.phone = phone;
    }
    if (isChildTheme(input.theme)) child.theme = input.theme;
    if (isAgeMode(input.ageMode)) child.ageMode = input.ageMode;
    if (typeof input.themeLocked === 'boolean') child.themeLocked = input.themeLocked;
    await store.save();

    const changedFields = (
      ['name', 'avatar', 'phone', 'theme', 'ageMode', 'themeLocked'] as const
    ).filter((key) => before[key] !== child[key]);
    if (changedFields.length > 0) {
      logEvent('child.updated', { familyId, childId, changedFields });
    }
    if (before.theme !== child.theme) {
      logEvent('child.theme_changed', {
        familyId,
        childId,
        from: before.theme,
        to: child.theme,
        actor,
      });
    }
    if (before.themeLocked !== child.themeLocked) {
      logEvent(child.themeLocked ? 'child.theme_locked' : 'child.theme_unlocked', {
        familyId,
        childId,
        actor,
      });
    }
    return sanitizeChild(child);
  },

  async removeChild(familyId: string, childId: string): Promise<{ deleted: boolean }> {
    const family = getFamily(familyId);
    const child = getChild(family, childId);
    if (family.children.length === 1) {
      throw new HttpError(400, 'A family must have at least 1 child.');
    }
    const hasOpenTasks = store.data.tasks.some(
      (task) =>
        task.familyId === familyId &&
        task.childId === child._id &&
        task.verificationStatus !== 'confirmed'
    );
    const hasPendingClaims = store.data.rewardClaims.some(
      (claim) =>
        claim.familyId === familyId &&
        claim.childId === child._id &&
        claim.status === 'pending'
    );
    if (hasOpenTasks || hasPendingClaims) {
      throw new HttpError(409, 'Child has open tasks or claims.');
    }

    family.children = family.children.filter((item) => item._id !== child._id);
    store.data.tasks = store.data.tasks.filter(
      (task) => !(task.familyId === familyId && task.childId === child._id)
    );
    store.data.rewardClaims = store.data.rewardClaims.filter(
      (claim) => !(claim.familyId === familyId && claim.childId === child._id)
    );
    await store.save();
    logEvent('child.removed', { familyId, childId: child._id });
    return { deleted: true };
  },
};

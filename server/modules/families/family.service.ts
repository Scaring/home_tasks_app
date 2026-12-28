/**
 * Family domain service.
 * Owns family group creation, PIN verification, dashboard aggregation,
 * XP-to-level progression rules, and manual point awards.
 */

import {
  createDefaultCategories,
  generateId,
  getTodayDateKey,
  store,
} from '../../shared/database/store.ts';
import { HttpError } from '../../shared/errors.ts';
import type {
  DashboardData,
  Family,
  FamilyMember,
  FamilyMemberSummary,
  FamilySummary,
  HistoryEntry,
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
    hasPin: Boolean(member.pinHash),
    mustSetCredential: member.mustSetCredential,
  };
}

/** Strips sensitive credentials before returning a Family to HTTP clients. */
export function sanitizeFamily(family: Family): FamilySummary {
  const { parentPin, parentPinHash, parents, child, ...rest } = family;
  return {
    ...rest,
    parents: parents.map(sanitizeMember),
    child: sanitizeMember(child),
    hasParentPin: Boolean(
      (parentPinHash && parentPinHash.length > 0) ||
        (parentPin && parentPin.trim().length > 0)
    ),
  };
}

export const familyService = {
  /** Lists all registered families with sensitive fields stripped. */
  listFamilies(): FamilySummary[] {
    return store.data.families.map(sanitizeFamily);
  },

  /** Creates a new family (1–2 parents + 1 child) and seeds its 4 core categories. */
  async createFamily(input: {
    name?: string;
    parents?: Array<{ name: string; avatar?: string }>;
    child?: { name: string; avatar?: string };
    parentPin?: string;
  }): Promise<FamilySummary> {
    if (!input.name?.trim()) {
      throw new HttpError(400, 'Family name is required.');
    }
    if (!Array.isArray(input.parents) || input.parents.length < 1 || input.parents.length > 2) {
      throw new HttpError(400, 'Please add 1 or 2 parents.');
    }
    if (!input.child?.name?.trim()) {
      throw new HttpError(400, 'Child name is required.');
    }

    const familyId = generateId();
    const parentMembers: FamilyMember[] = input.parents.map((p, idx) => ({
      _id: generateId(),
      name: p.name.trim(),
      role: 'parent',
      avatar: p.avatar || (idx === 0 ? '🦸‍♀️' : '🦸‍♂️'),
    }));

    const childMember: FamilyMember = {
      _id: generateId(),
      name: input.child.name.trim(),
      role: 'child',
      avatar: input.child.avatar || '🦊',
    };

    const family: Family = {
      _id: familyId,
      name: input.name.trim(),
      parents: parentMembers,
      child: childMember,
      parentPin: input.parentPin?.trim() || undefined,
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

    return sanitizeFamily(family);
  },

  /** Validates the optional parent PIN for a family. */
  verifyPin(familyId: string, pin?: string): { valid: boolean } {
    const family = store.data.families.find((f) => f._id === familyId);
    if (!family) {
      throw new HttpError(404, 'Family not found.');
    }
    if (!family.parentPin) {
      return { valid: true };
    }
    return { valid: String(pin ?? '').trim() === family.parentPin };
  },

  /**
   * Builds the full Dashboard read model for a family.
   * Ensures daily recurring tasks and yesterday's completed one-time tasks
   * are synchronized before returning the payload.
   */
  async getDashboard(familyId: string): Promise<DashboardData> {
    const family = store.data.families.find((f) => f._id === familyId);
    if (!family) {
      throw new HttpError(404, 'Family not found.');
    }

    await store.syncTasksForFamily(familyId);

    const categories = store.data.categories.filter((c) => c.familyId === familyId);
    const allTasks = store.data.tasks.filter((t) => t.familyId === familyId);
    const tasks = allTasks.filter((t) => !t.isSuggestion);
    const suggestions = allTasks.filter((t) => t.isSuggestion);
    const rewards = store.data.rewards.filter((r) => r.familyId === familyId);
    const rewardClaims = store.data.rewardClaims.filter(
      (claim) => claim.familyId === familyId && claim.status === 'pending'
    );
    const history = store.data.history
      .filter((h) => h.familyId === familyId)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    return {
      family: sanitizeFamily(family),
      categories,
      tasks,
      suggestions,
      rewards,
      rewardClaims,
      history,
      todayDateKey: getTodayDateKey(),
    };
  },

  /**
   * Converts spendable balance points into experience points (1:1 ratio).
   * Automatically upgrades the child's level when XP crosses a threshold and logs history.
   */
  async spendPointsForExperience(familyId: string, points?: number) {
    const family = store.data.families.find((item) => item._id === familyId);
    if (!family) {
      throw new HttpError(404, 'Family not found.');
    }
    if (!Number.isSafeInteger(points) || Number(points) <= 0) {
      throw new HttpError(400, 'Points must be a positive whole number.');
    }

    const amount = Number(points);
    if (amount > family.childPoints) {
      throw new HttpError(400, 'Cannot spend more points than are available.');
    }

    const previousLevel = family.level;
    family.childPoints -= amount;
    family.experiencePoints += amount;
    family.level = Math.max(family.level, levelForExperience(family.experiencePoints));

    const historyEntry: HistoryEntry = {
      _id: generateId(),
      familyId,
      type: 'experience_purchased',
      title: 'Spent points for experience',
      experienceDelta: amount,
      pointsDelta: -amount,
      dateKey: getTodayDateKey(),
      timestamp: new Date().toISOString(),
    };
    store.data.history.push(historyEntry);

    if (family.level > previousLevel) {
      store.data.history.push({
        _id: generateId(),
        familyId,
        type: 'level_up',
        level: family.level,
        title: `Level ${family.level}`,
        pointsDelta: 0,
        dateKey: getTodayDateKey(),
        timestamp: new Date().toISOString(),
      });
    }
    await store.save();

    return {
      level: family.level,
      childPoints: family.childPoints,
      experiencePoints: family.experiencePoints,
      spentPoints: amount,
      levelsGained: family.level - previousLevel,
    };
  },

  /** Allows a parent to manually grant bonus points directly to the child's balance. */
  async awardPoints(familyId: string, points?: number) {
    const family = store.data.families.find((item) => item._id === familyId);
    if (!family) {
      throw new HttpError(404, 'Family not found.');
    }
    if (!Number.isSafeInteger(points) || Number(points) <= 0) {
      throw new HttpError(400, 'Points must be a positive whole number.');
    }

    const amount = Number(points);
    family.childPoints += amount;
    family.totalPointsEarned += amount;

    const historyEntry: HistoryEntry = {
      _id: generateId(),
      familyId,
      type: 'points_awarded',
      title: 'Points added by parent',
      pointsDelta: amount,
      dateKey: getTodayDateKey(),
      timestamp: new Date().toISOString(),
    };
    store.data.history.push(historyEntry);
    await store.save();

    return {
      childPoints: family.childPoints,
      totalPointsEarned: family.totalPointsEarned,
    };
  },
};

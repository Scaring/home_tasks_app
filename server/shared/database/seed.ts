/**
 * Database seed & default category factory.
 * Generates initial demo data ("The Starlight Family") on first run so the app
 * can be explored immediately, and provides the 4 core categories for every new family.
 */

import crypto from 'node:crypto';
import type {
  Category,
  Family,
  HistoryEntry,
  ParentInvite,
  Reward,
  RewardClaim,
  Task,
} from '../../../shared/types.ts';

export interface DatabaseSchema {
  families: Family[];
  categories: Category[];
  tasks: Task[];
  rewards: Reward[];
  rewardClaims: RewardClaim[];
  history: HistoryEntry[];
  invites: ParentInvite[];
}

/** Generates a 24-char hex ID compatible with MongoDB ObjectId string format. */
export function generateId(): string {
  return crypto.randomBytes(12).toString('hex');
}

/** Formats a Date into a local YYYY-MM-DD key used for daily resets and history grouping. */
export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Returns a YYYY-MM-DD key offset by `daysOffset` days from today (e.g., -1 for yesterday). */
export function getOffsetDateKey(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return getTodayDateKey(d);
}

/** Creates the 4 starter categories required for every newly registered family. */
export function createDefaultCategories(familyId: string): Category[] {
  return [
    {
      _id: generateId(),
      familyId,
      name: 'School',
      icon: '📚',
      color: '#4f46e5',
      isDefault: true,
    },
    {
      _id: generateId(),
      familyId,
      name: 'Sports',
      icon: '⚽',
      color: '#059669',
      isDefault: true,
    },
    {
      _id: generateId(),
      familyId,
      name: 'Home Duties',
      icon: '🧹',
      color: '#d97706',
      isDefault: true,
    },
    {
      _id: generateId(),
      familyId,
      name: 'Other',
      icon: '✨',
      color: '#7c3aed',
      isDefault: true,
    },
  ];
}

/** Builds an initial demo dataset when `server/data/db.json` does not exist yet. */
export function buildSeedData(): DatabaseSchema {
  const familyId = generateId();
  const todayKey = getTodayDateKey();
  const yesterdayKey = getOffsetDateKey(-1);
  const twoDaysAgoKey = getOffsetDateKey(-2);
  const nowIso = new Date().toISOString();

  const tonightDeadline = new Date();
  tonightDeadline.setHours(20, 0, 0, 0);

  const tomorrowDeadline = new Date();
  tomorrowDeadline.setDate(tomorrowDeadline.getDate() + 1);
  tomorrowDeadline.setHours(18, 0, 0, 0);

  const family: Family = {
    _id: familyId,
    name: 'The Starlight Family',
    parents: [
      { _id: generateId(), name: 'Alex (Mom)', role: 'parent', avatar: '🦸‍♀️' },
      { _id: generateId(), name: 'Sam (Dad)', role: 'parent', avatar: '🦸‍♂️' },
    ],
    children: [
      {
        _id: generateId(),
        name: 'Leo',
        role: 'child',
        avatar: '🦊',
        childPoints: 65,
        totalPointsEarned: 145,
        level: 1,
        experiencePoints: 0,
        theme: 'warm',
        themeLocked: false,
        ageMode: 'junior',
        createdAt: nowIso,
      },
      {
        _id: generateId(),
        name: 'Mia',
        role: 'child',
        avatar: '🦄',
        childPoints: 0,
        totalPointsEarned: 0,
        level: 1,
        experiencePoints: 0,
        theme: 'playful',
        themeLocked: false,
        ageMode: 'little',
        createdAt: nowIso,
      },
    ],
    parentPin: '1234',
    createdAt: nowIso,
  };

  const categories = createDefaultCategories(familyId);
  const [school, sports, home, other] = categories;

  const tasks: Task[] = [
    {
      _id: generateId(),
      familyId,
      groupId: generateId(),
      childId: family.children[0]._id,
      title: 'Finish Math Worksheet',
      description: 'Complete pages 14–15 and double-check answers.',
      categoryId: school._id,
      points: 20,
      bonusPoints: 5,
      deadline: tonightDeadline.toISOString(),
      recurrence: 'one-time',
      status: 'backlog',
      verificationStatus: 'none',
      isSuggestion: false,
      createdByRole: 'parent',
      createdAt: nowIso,
    },
    {
      _id: generateId(),
      familyId,
      groupId: generateId(),
      childId: family.children[0]._id,
      title: 'Make Bed & Tidy Desk',
      description: 'Quick morning room reset before school.',
      categoryId: home._id,
      points: 10,
      bonusPoints: 3,
      recurrence: 'daily',
      status: 'in_progress',
      verificationStatus: 'none',
      isSuggestion: false,
      createdByRole: 'parent',
      lastResetDate: todayKey,
      createdAt: nowIso,
    },
    {
      _id: generateId(),
      familyId,
      groupId: generateId(),
      childId: family.children[0]._id,
      title: '20 Minutes Soccer Dribbling',
      description: 'Practice cone drills in the backyard or park.',
      categoryId: sports._id,
      points: 15,
      bonusPoints: 5,
      deadline: tomorrowDeadline.toISOString(),
      recurrence: 'daily',
      status: 'backlog',
      verificationStatus: 'none',
      isSuggestion: false,
      createdByRole: 'parent',
      lastResetDate: todayKey,
      createdAt: nowIso,
    },
    {
      _id: generateId(),
      familyId,
      groupId: generateId(),
      childId: family.children[0]._id,
      title: 'Read 15 Pages of Adventure Book',
      description: 'Read quietly after lunch.',
      categoryId: school._id,
      points: 15,
      bonusPoints: 5,
      deadline: tonightDeadline.toISOString(),
      recurrence: 'daily',
      status: 'done',
      verificationStatus: 'pending',
      isSuggestion: false,
      createdByRole: 'parent',
      completedAt: nowIso,
      lastResetDate: todayKey,
      createdAt: nowIso,
    },
    {
      _id: generateId(),
      familyId,
      groupId: generateId(),
      childId: family.children[0]._id,
      title: 'Help Wash the Car',
      description: 'I can soap the wheels and dry the windows!',
      categoryId: other._id,
      points: 0,
      bonusPoints: 0,
      recurrence: 'one-time',
      status: 'backlog',
      verificationStatus: 'none',
      isSuggestion: true,
      suggestedBy: 'Leo',
      suggestedByChildId: family.children[0]._id,
      createdByRole: 'child',
      createdAt: nowIso,
    },
  ];

  const rewards: Reward[] = [
    {
      _id: generateId(),
      familyId,
      title: '30 Min Extra Game Time',
      description: 'Play your favorite video game after homework.',
      costPoints: 50,
      icon: '🎮',
      type: 'common',
      targetChildIds: [],
      status: 'available',
      isSuggestion: false,
      createdAt: nowIso,
    },
    {
      _id: generateId(),
      familyId,
      title: 'Ice Cream Outing',
      description: 'Pick any 2 scoops at the corner gelateria.',
      costPoints: 100,
      icon: '🍦',
      type: 'personalized',
      targetChildIds: [family.children[0]._id],
      status: 'available',
      isSuggestion: false,
      createdAt: nowIso,
    },
    {
      _id: generateId(),
      familyId,
      title: 'Family Movie Night Pick',
      description: 'You choose the movie + popcorn toppings!',
      costPoints: 150,
      icon: '🍿',
      type: 'group',
      targetChildIds: family.children.map((child) => child._id),
      status: 'available',
      isSuggestion: false,
      createdAt: nowIso,
    },
  ];

  const history: HistoryEntry[] = [
    {
      _id: generateId(),
      familyId,
      childId: family.children[0]._id,
      type: 'task_completed',
      title: 'Feed the Dog',
      categoryName: home.name,
      categoryIcon: home.icon,
      pointsDelta: 10,
      bonusPoints: 2,
      dateKey: todayKey,
      timestamp: nowIso,
    },
    {
      _id: generateId(),
      familyId,
      childId: family.children[0]._id,
      type: 'task_completed',
      title: 'Practice Piano Scales',
      categoryName: other.name,
      categoryIcon: other.icon,
      pointsDelta: 20,
      bonusPoints: 5,
      dateKey: yesterdayKey,
      timestamp: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      _id: generateId(),
      familyId,
      childId: family.children[0]._id,
      type: 'task_completed',
      title: '30 Min Bike Ride',
      categoryName: sports.name,
      categoryIcon: sports.icon,
      pointsDelta: 25,
      bonusPoints: 0,
      dateKey: twoDaysAgoKey,
      timestamp: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
  ];

  return {
    families: [family],
    categories,
    tasks,
    rewards,
    rewardClaims: [],
    history,
    invites: [],
  };
}

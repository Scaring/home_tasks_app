import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  Category,
  Family,
  HistoryEntry,
  Reward,
  RewardClaim,
  Task,
} from '../../shared/types.ts';

export interface DatabaseSchema {
  families: Family[];
  categories: Category[];
  tasks: Task[];
  rewards: Reward[];
  rewardClaims: RewardClaim[];
  history: HistoryEntry[];
}

const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');

export function generateId(): string {
  return crypto.randomBytes(12).toString('hex');
}

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOffsetDateKey(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return getTodayDateKey(d);
}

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

function buildSeedData(): DatabaseSchema {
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
    child: { _id: generateId(), name: 'Leo', role: 'child', avatar: '🦊' },
    parentPin: '1234',
    childPoints: 65,
    totalPointsEarned: 145,
    level: 1,
    experiencePoints: 0,
    createdAt: nowIso,
  };

  const categories = createDefaultCategories(familyId);
  const [school, sports, home, other] = categories;

  const tasks: Task[] = [
    {
      _id: generateId(),
      familyId,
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
      createdAt: nowIso,
    },
    {
      _id: generateId(),
      familyId,
      title: 'Ice Cream Outing',
      description: 'Pick any 2 scoops at the corner gelateria.',
      costPoints: 100,
      icon: '🍦',
      createdAt: nowIso,
    },
    {
      _id: generateId(),
      familyId,
      title: 'Family Movie Night Pick',
      description: 'You choose the movie + popcorn toppings!',
      costPoints: 150,
      icon: '🍿',
      createdAt: nowIso,
    },
  ];

  const history: HistoryEntry[] = [
    {
      _id: generateId(),
      familyId,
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
  };
}

class InMemoryFileStore {
  private db: DatabaseSchema;

  constructor() {
    this.db = this.load();
  }

  private load(): DatabaseSchema {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const data = JSON.parse(raw) as DatabaseSchema;
        data.rewardClaims ??= [];
        for (const family of data.families) {
          if (!Number.isInteger(family.level) || family.level < 1 || family.level > 4) {
            family.level = Math.max(
              1,
              Math.min(4, Math.floor(family.totalPointsEarned / 100) + 1)
            );
          }
          if (!Number.isSafeInteger(family.experiencePoints) || family.experiencePoints < 0) {
            family.experiencePoints = data.history
              .filter(
                (entry) =>
                  entry.familyId === family._id && entry.type === 'task_completed'
              )
              .reduce((total, entry) => total + Math.floor(entry.pointsDelta / 10), 0);
          }
        }
        return data;
      }
    } catch (err) {
      console.error('Failed to load db.json, re-seeding:', err);
    }
    const seed = buildSeedData();
    this.db = seed;
    this.save();
    return seed;
  }

  public save(): void {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(this.db, null, 2), 'utf-8');
  }

  public get data(): DatabaseSchema {
    return this.db;
  }

  /**
   * Resets daily tasks and archives completed one-time tasks across day boundaries.
   */
  public syncTasksForFamily(familyId: string): void {
    const todayKey = getTodayDateKey();
    let changed = false;

    this.db.tasks = this.db.tasks.filter((task) => {
      const confirmedTime = task.confirmedAt ? new Date(task.confirmedAt) : undefined;
      if (
        task.familyId === familyId &&
        !task.isSuggestion &&
        task.recurrence === 'one-time' &&
        task.verificationStatus === 'confirmed' &&
        confirmedTime &&
        !Number.isNaN(confirmedTime.getTime()) &&
        getTodayDateKey(confirmedTime) !== todayKey
      ) {
        changed = true;
        return false;
      }

      if (
        task.familyId === familyId &&
        !task.isSuggestion &&
        task.recurrence === 'daily' &&
        task.lastResetDate !== todayKey
      ) {
        task.status = 'backlog';
        task.verificationStatus = 'none';
        task.completedAt = undefined;
        task.confirmedAt = undefined;
        task.bonusAwarded = undefined;
        task.lastResetDate = todayKey;
        changed = true;
      }
      return true;
    });

    if (changed) {
      this.save();
    }
  }
}

export const store = new InMemoryFileStore();

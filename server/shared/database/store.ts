/**
 * MongoDB-backed database store.
 * Domain services keep using the existing in-memory-shaped collections, while
 * mutations are persisted to MongoDB and read from MongoDB at startup.
 */

import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { MongoClient, type Db } from 'mongodb';
import { DEFAULT_AGE_MODE, defaultThemeForAgeMode, type Task } from '../../../shared/types.ts';
import { createLogger } from '../logger/logger.ts';
import { migrateChildAppearance } from './migrations.ts';
import {
  buildSeedData,
  generateId,
  getTodayDateKey,
  type DatabaseSchema,
} from './seed.ts';

export {
  createDefaultCategories,
  generateId,
  getOffsetDateKey,
  getTodayDateKey,
  type DatabaseSchema,
} from './seed.ts';

const log = createLogger('db');
const schedulerLog = createLogger('scheduler');

function logMigration(step: 'multi_child' | 'child_appearance', count: number): void {
  if (count > 0) log.info({ event: 'db.migration', step, count }, 'db.migration');
}

const DATA_FILE = path.join(process.cwd(), 'server', 'data', 'db.json');

type FamilyWithLegacyShape = DatabaseSchema['families'][number] & {
  child?: {
    _id: string;
    name: string;
    avatar: string;
    // Present on families registered before multi-child support was merged.
    phoneNumber?: string;
    pinHash?: string;
    tokenVersion?: number;
    mustSetCredential?: boolean;
  };
  childPoints?: number;
  totalPointsEarned?: number;
  level?: number;
  experiencePoints?: number;
};

function migratedLevelForExperience(experiencePoints: number): number {
  if (experiencePoints >= 10000) return 4;
  if (experiencePoints >= 1500) return 3;
  if (experiencePoints >= 500) return 2;
  return 1;
}

class MongoDatabaseStore {
  private db: DatabaseSchema;
  private client: MongoClient;
  private database: Db | null = null;
  private readonly databaseName: string;

  constructor() {
    const uri = process.env.MONGODB_URI;
    this.databaseName = process.env.MONGODB_DB_NAME?.replace(/^"|"$/g, '') || '';

    if (!uri) {
      log.warn({ event: 'db.config_missing', setting: 'MONGODB_URI' }, 'db.config_missing');
      throw new Error('MONGODB_URI is not configured.');
    }
    if (!this.databaseName) {
      log.warn({ event: 'db.config_missing', setting: 'MONGODB_DB_NAME' }, 'db.config_missing');
      throw new Error('MONGODB_DB_NAME is not configured.');
    }

    this.client = new MongoClient(uri);
    this.db = {
      families: [],
      categories: [],
      tasks: [],
      rewards: [],
      rewardClaims: [],
      history: [],
      invites: [],
    };
  }

  public async initialize(): Promise<void> {
    const startedAt = Date.now();
    await this.client.connect();
    this.database = this.client.db(this.databaseName);
    await this.database.command({ ping: 1 });
    log.info(
      { event: 'db.connected', database: this.databaseName, durationMs: Date.now() - startedAt },
      'db.connected'
    );

    await this.load();
  }

  public async close(): Promise<void> {
    await this.client.close();
  }

  private async load(): Promise<void> {
    if (!this.database) {
      throw new Error('MongoDB is not initialized.');
    }

    const [
      families,
      categories,
      tasks,
      rewards,
      rewardClaims,
      history,
      invites,
    ] = await Promise.all([
      this.database.collection('families').find().toArray(),
      this.database.collection('categories').find().toArray(),
      this.database.collection('tasks').find().toArray(),
      this.database.collection('rewards').find().toArray(),
      this.database.collection('reward_claims').find().toArray(),
      this.database.collection('history').find().toArray(),
      this.database.collection('invites').find().toArray(),
    ]);

    await this.database
      .collection('member_phones')
      .createIndex({ phoneNumber: 1 }, { unique: true });

    const validFamilies = families.filter((item) => typeof item.name === 'string');
    const validCategories = categories.filter((item) => typeof item.name === 'string');
    const validTasks = tasks.filter((item) => typeof item.title === 'string');
    const validRewards = rewards.filter((item) => typeof item.title === 'string');
    const validRewardClaims = rewardClaims.filter((item) => typeof item.rewardId === 'string');
    const validHistory = history.filter((item) => typeof item.type === 'string');
    const validInvites = invites.filter((item) => typeof item.codeHash === 'string');

    const hasMongoData =
      validFamilies.length > 0 ||
      validCategories.length > 0 ||
      validTasks.length > 0 ||
      validRewards.length > 0 ||
      validRewardClaims.length > 0 ||
      validHistory.length > 0 ||
      validInvites.length > 0;

    if (hasMongoData) {
      this.db = {
        families: validFamilies as unknown as DatabaseSchema['families'],
        categories: validCategories as unknown as DatabaseSchema['categories'],
        tasks: validTasks as unknown as DatabaseSchema['tasks'],
        rewards: validRewards as unknown as DatabaseSchema['rewards'],
        rewardClaims: validRewardClaims as unknown as DatabaseSchema['rewardClaims'],
        history: validHistory as unknown as DatabaseSchema['history'],
        invites: validInvites as unknown as DatabaseSchema['invites'],
      };
      const migrated = this.migrateLegacyMultiChildData();
      const appearanceMigrated = migrateChildAppearance(this.db.families);
      if (migrated > 0 || appearanceMigrated > 0) {
        await this.save();
      }
      logMigration('multi_child', migrated);
      logMigration('child_appearance', appearanceMigrated);
      return;
    }

    let seeded = false;
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const data = JSON.parse(raw) as DatabaseSchema;
        data.rewardClaims ??= [];
        data.invites ??= [];
        this.db = data;
        seeded = true;
      }
    } catch (err) {
      // Name only: a JSON parse message can quote file content, including PINs.
      log.error(
        { event: 'db.json_import_failed', reason: (err as Error).name },
        'Failed to migrate db.json; generating seed data'
      );
    }

    if (!seeded) {
      this.db = buildSeedData();
    }

    const migrated = this.migrateLegacyMultiChildData();
    const appearanceMigrated = migrateChildAppearance(this.db.families);
    await this.save();
    logMigration('multi_child', migrated);
    logMigration('child_appearance', appearanceMigrated);
    log.info(
      { event: 'db.seeded', source: seeded ? 'db.json' : 'seed data' },
      'db.seeded'
    );
  }

  private migrateLegacyMultiChildData(): number {
    let migratedDocuments = 0;
    const firstChildByFamily = new Map<string, string>();

    for (const family of this.db.families) {
      const legacy = family as FamilyWithLegacyShape;
      if (Array.isArray(legacy.children)) {
        if (legacy.children[0]) firstChildByFamily.set(family._id, legacy.children[0]._id);
        continue;
      }
      if (!legacy.child) continue;

      const childId = legacy.child._id;
      legacy.children = [{
        _id: childId,
        name: legacy.child.name,
        role: 'child',
        avatar: legacy.child.avatar,
        phone: legacy.child.phoneNumber,
        pinHash: legacy.child.pinHash,
        tokenVersion: legacy.child.tokenVersion,
        mustSetCredential: legacy.child.mustSetCredential,
        childPoints: legacy.childPoints ?? 0,
        totalPointsEarned: legacy.totalPointsEarned ?? 0,
        level: Math.max(legacy.level ?? 1, migratedLevelForExperience(legacy.experiencePoints ?? 0)),
        experiencePoints: legacy.experiencePoints ?? 0,
        theme: defaultThemeForAgeMode(DEFAULT_AGE_MODE),
        themeLocked: false,
        ageMode: DEFAULT_AGE_MODE,
        createdAt: family.createdAt,
      }];
      delete legacy.child;
      delete legacy.childPoints;
      delete legacy.totalPointsEarned;
      delete legacy.level;
      delete legacy.experiencePoints;
      firstChildByFamily.set(family._id, childId);
      migratedDocuments += 1;
    }

    const migratedTasks: DatabaseSchema['tasks'] = [];
    for (const task of this.db.tasks) {
      const legacyTask = task as Task & { childId?: string; groupId?: string };
      if (legacyTask.childId) {
        migratedTasks.push(task);
        continue;
      }
      const family = this.db.families.find((item) => item._id === task.familyId);
      const children = family?.children ?? [];
      const firstChildId = children[0]?._id ?? firstChildByFamily.get(task.familyId);
      if (!firstChildId) {
        migratedTasks.push(task);
        continue;
      }

      legacyTask.groupId ||= legacyTask._id;
      legacyTask.childId = firstChildId;
      if (legacyTask.isSuggestion) {
        legacyTask.suggestedByChildId ||= firstChildId;
      }
      migratedTasks.push(task);
      migratedDocuments += 1;

      if (!legacyTask.isSuggestion) {
        for (const child of children.slice(1)) {
          migratedTasks.push({
            ...task,
            _id: generateId(),
            childId: child._id,
            groupId: legacyTask.groupId,
            status: 'backlog',
            verificationStatus: 'none',
            completedAt: undefined,
            confirmedAt: undefined,
            bonusAwarded: undefined,
          });
          migratedDocuments += 1;
        }
      }
    }
    this.db.tasks = migratedTasks;

    for (const claim of this.db.rewardClaims) {
      if (!claim.childId) {
        const childId = firstChildByFamily.get(claim.familyId) ??
          this.db.families.find((family) => family._id === claim.familyId)?.children[0]?._id;
        if (childId) {
          claim.childId = childId;
          migratedDocuments += 1;
        }
      }
    }

    for (const reward of this.db.rewards) {
      const legacyReward = reward as typeof reward & {
        type?: 'common' | 'personalized' | 'group';
        targetChildIds?: string[];
        status?: 'available' | 'claimed';
        isSuggestion?: boolean;
      };
      if (!legacyReward.type) {
        legacyReward.type = 'common';
        legacyReward.targetChildIds = [];
        migratedDocuments += 1;
      }
      legacyReward.targetChildIds ??= [];
      if (!legacyReward.status) legacyReward.status = 'available';
      if (legacyReward.isSuggestion === undefined) legacyReward.isSuggestion = false;
    }

    for (const claim of this.db.rewardClaims) {
      const reward = this.db.rewards.find((item) => item._id === claim.rewardId);
      if (!claim.rewardType) {
        claim.rewardType = reward?.type ?? 'common';
        migratedDocuments += 1;
      }
    }

    const childEventTypes = new Set([
      'task_completed',
      'reward_claimed',
      'points_awarded',
      'level_up',
      'experience_purchased',
    ]);
    for (const entry of this.db.history) {
      if (!entry.childId && childEventTypes.has(entry.type)) {
        const childId = firstChildByFamily.get(entry.familyId) ??
          this.db.families.find((family) => family._id === entry.familyId)?.children[0]?._id;
        if (childId) {
          entry.childId = childId;
          migratedDocuments += 1;
        }
      }
    }

    return migratedDocuments;
  }

  /** Replaces each collection snapshot after a domain mutation. */
  public async save(): Promise<void> {
    if (!this.database) {
      throw new Error('MongoDB is not initialized.');
    }

    const startedAt = Date.now();
    const phoneDocs: Array<{ phoneNumber: string; familyId: string; memberId: string }> = [];
    for (const family of this.db.families) {
      const members = [
        ...(family.parents ?? []).map((parent) => ({ _id: parent._id, phone: parent.phoneNumber })),
        ...(family.children ?? []),
      ];
      for (const member of members) {
        if (member.phone) {
          phoneDocs.push({
            phoneNumber: member.phone,
            familyId: family._id,
            memberId: member._id,
          });
        }
      }
    }

    await Promise.all([
      this.replaceCollection('families', this.db.families),
      this.replaceCollection('categories', this.db.categories),
      this.replaceCollection('tasks', this.db.tasks),
      this.replaceCollection('rewards', this.db.rewards),
      this.replaceCollection('reward_claims', this.db.rewardClaims),
      this.replaceCollection('history', this.db.history),
      this.replaceCollection('invites', this.db.invites),
      this.replaceCollection('member_phones', phoneDocs),
    ]);
    log.debug(
      {
        event: 'db.save',
        counts: {
          families: this.db.families.length,
          categories: this.db.categories.length,
          tasks: this.db.tasks.length,
          rewards: this.db.rewards.length,
          reward_claims: this.db.rewardClaims.length,
          history: this.db.history.length,
          invites: this.db.invites.length,
        },
        durationMs: Date.now() - startedAt,
      },
      'db.save'
    );
  }

  private async replaceCollection(name: string, documents: unknown[]): Promise<void> {
    if (!this.database) {
      throw new Error('MongoDB is not initialized.');
    }
    const collection = this.database.collection(name);
    let step: 'delete' | 'insert' = 'delete';
    try {
      await collection.deleteMany({});
      step = 'insert';
      if (documents.length > 0) {
        await collection.insertMany(documents as object[]);
      }
    } catch (err) {
      // A failed insert after the delete leaves the collection incomplete.
      log.error(
        { event: 'db.save_failed', collection: name, step, documents: documents.length, err },
        'db.save_failed'
      );
      throw err;
    }
  }

  public get data(): DatabaseSchema {
    return this.db;
  }

  /**
   * Synchronizes tasks across day boundaries for a given family:
   * 1. Removes confirmed one-time tasks from previous days (they remain in `history`).
   * 2. Resets daily recurring tasks back to `backlog` when `lastResetDate !== today`.
   */
  public async syncTasksForFamily(familyId: string): Promise<void> {
    const todayKey = getTodayDateKey();
    let reset = 0;
    let archived = 0;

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
        archived += 1;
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
        reset += 1;
      }
      return true;
    });

    if (reset > 0 || archived > 0) {
      await this.save();
      schedulerLog.info(
        { event: 'scheduler.rollover', familyId, resetDaily: reset, archivedOneTime: archived },
        'scheduler.rollover'
      );
    }
  }
}

export const store = new MongoDatabaseStore();

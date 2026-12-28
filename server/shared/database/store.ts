/**
 * MongoDB-backed database store.
 * Domain services keep using the existing in-memory-shaped collections, while
 * mutations are persisted to MongoDB and read from MongoDB at startup.
 */

import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { MongoClient, type Db } from 'mongodb';
import {
  buildSeedData,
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

const DATA_FILE = path.join(process.cwd(), 'server', 'data', 'db.json');

class MongoDatabaseStore {
  private db: DatabaseSchema;
  private client: MongoClient;
  private database: Db | null = null;
  private readonly databaseName: string;

  constructor() {
    const uri = process.env.MONGODB_URI;
    this.databaseName = process.env.MONGODB_DB_NAME?.replace(/^"|"$/g, '') || '';

    if (!uri) {
      throw new Error('MONGODB_URI is not configured.');
    }
    if (!this.databaseName) {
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
    await this.client.connect();
    this.database = this.client.db(this.databaseName);
    await this.database.command({ ping: 1 });
    console.log(`MongoDB connected to database "${this.databaseName}".`);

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
      console.error('Failed to migrate db.json; generating seed data:', err);
    }

    if (!seeded) {
      this.db = buildSeedData();
    }

    await this.save();
    console.log('Initialized MongoDB with ' + (seeded ? 'migrated JSON data.' : 'seed data.'));
  }

  /** Replaces each collection snapshot after a domain mutation. */
  public async save(): Promise<void> {
    if (!this.database) {
      throw new Error('MongoDB is not initialized.');
    }

    const phoneDocs: Array<{ phoneNumber: string; familyId: string; memberId: string }> = [];
    for (const family of this.db.families) {
      for (const parent of family.parents ?? []) {
        if (parent?.phoneNumber) {
          phoneDocs.push({
            phoneNumber: parent.phoneNumber,
            familyId: family._id,
            memberId: parent._id,
          });
        }
      }
      if (family.child?.phoneNumber) {
        phoneDocs.push({
          phoneNumber: family.child.phoneNumber,
          familyId: family._id,
          memberId: family.child._id,
        });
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
  }

  private async replaceCollection(name: string, documents: unknown[]): Promise<void> {
    if (!this.database) {
      throw new Error('MongoDB is not initialized.');
    }
    const collection = this.database.collection(name);
    await collection.deleteMany({});
    if (documents.length > 0) {
      await collection.insertMany(documents as object[]);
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
      await this.save();
    }
  }
}

export const store = new MongoDatabaseStore();

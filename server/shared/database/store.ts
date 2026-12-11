/**
 * In-memory database backed by a JSON file (`server/data/db.json`).
 * Structured with MongoDB-style collections and `_id` identifiers so it can be
 * replaced by a MongoDB repository layer without changing domain services.
 */

import fs from 'node:fs';
import path from 'node:path';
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

const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');

class InMemoryFileStore {
  private db: DatabaseSchema;

  constructor() {
    this.db = this.load();
  }

  /**
   * Loads persisted JSON data from disk and backfills newer schema fields
   * (`rewardClaims`, `level`, `experiencePoints`) for older `db.json` files.
   * Falls back to seeded demo data if no file exists or parsing fails.
   */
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

  /** Flushes the current in-memory collections to `server/data/db.json`. */
  public save(): void {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(this.db, null, 2), 'utf-8');
  }

  public get data(): DatabaseSchema {
    return this.db;
  }

  /**
   * Synchronizes tasks across day boundaries for a given family:
   * 1. Removes confirmed one-time tasks from previous days (they remain in `history`).
   * 2. Resets daily recurring tasks back to `backlog` when `lastResetDate !== today`.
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

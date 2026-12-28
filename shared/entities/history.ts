/**
 * HistoryEntry entity type.
 * Immutable audit log of completed tasks, claimed rewards, parent point
 * awards, XP purchases, and level-up milestones grouped by `dateKey`.
 */

export type HistoryEntryType =
  | 'task_completed'
  | 'reward_claimed'
  | 'points_awarded'
  | 'level_up'
  | 'experience_purchased';

export interface HistoryEntry {
  _id: string;
  familyId: string;
  childId?: string;
  type: HistoryEntryType;
  title: string;
  level?: number;
  experienceDelta?: number;
  categoryName?: string;
  categoryIcon?: string;
  pointsDelta: number; // Positive for earned points, negative for spent points
  bonusPoints?: number;
  levelBonusPoints?: number;
  dateKey: string; // YYYY-MM-DD
  timestamp: string;
}

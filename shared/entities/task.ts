/**
 * Task entity types.
 * Covers both active board quests (one-time or daily recurring)
 * and child-suggested extra tasks awaiting parent estimation/approval.
 */

import type { MemberRole } from './family';

export type TaskStatus = 'backlog' | 'in_progress' | 'done';
export type TaskRecurrence = 'one-time' | 'daily';
export type VerificationStatus = 'none' | 'pending' | 'confirmed';

export interface Task {
  _id: string;
  familyId: string;
  groupId: string;
  childId: string;
  title: string;
  description: string;
  categoryId: string;
  points: number;
  bonusPoints: number;
  deadline?: string; // ISO datetime for one-time tasks, HH:mm for daily tasks
  recurrence: TaskRecurrence;
  status: TaskStatus;
  verificationStatus: VerificationStatus;
  isSuggestion: boolean; // True when proposed by the child and not yet approved
  suggestedBy?: string;
  suggestedByChildId?: string;
  createdByRole: MemberRole;
  completedAt?: string;
  confirmedAt?: string;
  bonusAwarded?: boolean;
  lastResetDate?: string; // YYYY-MM-DD marker for daily recurring resets
  createdAt: string;
}

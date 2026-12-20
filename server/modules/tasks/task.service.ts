/**
 * Task domain service.
 * Encapsulates task creation, deadline validation, child suggestions,
 * parent estimation/approval, board status transitions, and completion
 * confirmation (including early-bird bonus, level bonus, XP gain, and history).
 */

import { generateId, getTodayDateKey, store } from '../../shared/database/store.ts';
import { HttpError } from '../../shared/errors.ts';
import { levelForExperience } from '../families/family.service.ts';
import type {
  HistoryEntry,
  Task,
  TaskRecurrence,
  TaskStatus,
} from '../../../shared/types.ts';

/** Validates deadline format: `HH:mm` for daily tasks, ISO datetime for one-time tasks. */
function validTaskDeadline(
  deadline: string | undefined,
  recurrence: TaskRecurrence
): boolean {
  if (!deadline) return true;
  if (recurrence === 'daily') {
    return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(deadline);
  }
  return !Number.isNaN(new Date(deadline).getTime());
}

/**
 * Resolves a task's deadline into a concrete Date for comparison against `completedTime`.
 * For daily tasks using `HH:mm`, applies that time to the same calendar day as `completedTime`.
 */
function getTaskDeadline(task: Task, completedTime: Date): Date | undefined {
  if (!task.deadline) return undefined;
  if (task.recurrence !== 'daily') {
    const deadline = new Date(task.deadline);
    return Number.isNaN(deadline.getTime()) ? undefined : deadline;
  }

  const dailyTimeMatch = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(task.deadline);
  if (!dailyTimeMatch) {
    // Support legacy daily tasks that stored a full ISO timestamp.
    const legacyDeadline = new Date(task.deadline);
    return Number.isNaN(legacyDeadline.getTime()) ? undefined : legacyDeadline;
  }

  const deadline = new Date(completedTime);
  deadline.setHours(Number(dailyTimeMatch[1]), Number(dailyTimeMatch[2]), 0, 0);
  return deadline;
}

export const taskService = {
  /** Parent creates a new one-time or daily task in Backlog. */
  async createTask(
    familyId: string,
    input: {
      title?: string;
      description?: string;
      categoryId?: string;
      points?: number;
      bonusPoints?: number;
      deadline?: string;
      recurrence?: TaskRecurrence;
    }
  ): Promise<Task> {
    if (!input.title?.trim()) {
      throw new HttpError(400, 'Task title is required.');
    }

    const taskRecurrence: TaskRecurrence =
      input.recurrence === 'daily' ? 'daily' : 'one-time';
    if (!validTaskDeadline(input.deadline, taskRecurrence)) {
      throw new HttpError(
        400,
        taskRecurrence === 'daily'
          ? 'Daily task deadline must use HH:mm.'
          : 'Task deadline must be a valid date and time.'
      );
    }

    const task: Task = {
      _id: generateId(),
      familyId,
      title: input.title.trim(),
      description: input.description?.trim() || '',
      categoryId: input.categoryId || '',
      points: Math.max(1, Number(input.points) || 10),
      bonusPoints: input.deadline ? Math.max(0, Number(input.bonusPoints) || 0) : 0,
      deadline: input.deadline || undefined,
      recurrence: taskRecurrence,
      status: 'backlog',
      verificationStatus: 'none',
      isSuggestion: false,
      createdByRole: 'parent',
      lastResetDate: taskRecurrence === 'daily' ? getTodayDateKey() : undefined,
      createdAt: new Date().toISOString(),
    };

    store.data.tasks.push(task);
    await store.save();
    return task;
  },

  /** Child suggests an extra task for parent approval and point estimation. */
  async suggestTask(
    familyId: string,
    input: { title?: string; description?: string; categoryId?: string }
  ): Promise<Task> {
    const family = store.data.families.find((f) => f._id === familyId);
    if (!family) {
      throw new HttpError(404, 'Family not found.');
    }
    if (!input.title?.trim()) {
      throw new HttpError(400, 'Task title is required.');
    }

    const suggestion: Task = {
      _id: generateId(),
      familyId,
      title: input.title.trim(),
      description: input.description?.trim() || '',
      categoryId: input.categoryId || '',
      points: 0,
      bonusPoints: 0,
      recurrence: 'one-time',
      status: 'backlog',
      verificationStatus: 'none',
      isSuggestion: true,
      suggestedBy: family.child.name,
      createdByRole: 'child',
      createdAt: new Date().toISOString(),
    };

    store.data.tasks.push(suggestion);
    await store.save();
    return suggestion;
  },

  /** Parent approves a child's suggestion, assigns points/deadline, and moves it to Backlog. */
  async approveSuggestion(
    familyId: string,
    taskId: string,
    input: {
      points?: number;
      bonusPoints?: number;
      deadline?: string;
      recurrence?: TaskRecurrence;
      categoryId?: string;
    }
  ): Promise<Task> {
    const task = store.data.tasks.find(
      (t) => t._id === taskId && t.familyId === familyId && t.isSuggestion
    );
    if (!task) {
      throw new HttpError(404, 'Suggested task not found.');
    }

    const taskRecurrence: TaskRecurrence =
      input.recurrence === 'daily' ? 'daily' : 'one-time';
    if (!validTaskDeadline(input.deadline, taskRecurrence)) {
      throw new HttpError(
        400,
        taskRecurrence === 'daily'
          ? 'Daily task deadline must use HH:mm.'
          : 'Task deadline must be a valid date and time.'
      );
    }

    task.isSuggestion = false;
    task.points = Math.max(1, Number(input.points) || 10);
    task.bonusPoints = input.deadline ? Math.max(0, Number(input.bonusPoints) || 0) : 0;
    task.deadline = input.deadline || undefined;
    task.recurrence = taskRecurrence;
    if (input.categoryId) task.categoryId = input.categoryId;
    task.status = 'backlog';
    task.verificationStatus = 'none';
    if (task.recurrence === 'daily') {
      task.lastResetDate = getTodayDateKey();
    }

    await store.save();
    return task;
  },

  /** Moves a task between `backlog`, `in_progress`, and `done`. */
  async updateStatus(familyId: string, taskId: string, status?: TaskStatus): Promise<Task> {
    if (!status || !['backlog', 'in_progress', 'done'].includes(status)) {
      throw new HttpError(400, 'Invalid status.');
    }

    const task = store.data.tasks.find(
      (t) => t._id === taskId && t.familyId === familyId && !t.isSuggestion
    );
    if (!task) {
      throw new HttpError(404, 'Task not found.');
    }
    if (task.verificationStatus === 'confirmed') {
      throw new HttpError(400, 'Confirmed tasks cannot be moved.');
    }

    task.status = status;
    if (status === 'done') {
      task.completedAt = new Date().toISOString();
      task.verificationStatus = 'pending';
    } else {
      task.completedAt = undefined;
      task.verificationStatus = 'none';
    }

    await store.save();
    return task;
  },

  /**
   * Parent confirms or rejects a completed task:
   * - `reject`: sends the task back to `in_progress`.
   * - `confirm`: calculates early-bird bonus + level perk bonus + XP, updates the
   *   family's balance/level, and appends a `task_completed` entry to `history`.
   */
  async confirmTask(familyId: string, taskId: string, action?: 'confirm' | 'reject') {
    const family = store.data.families.find((f) => f._id === familyId);
    const task = store.data.tasks.find(
      (t) => t._id === taskId && t.familyId === familyId && !t.isSuggestion
    );

    if (!family || !task) {
      throw new HttpError(404, 'Family or task not found.');
    }

    if (action === 'reject') {
      task.status = 'in_progress';
      task.verificationStatus = 'none';
      task.completedAt = undefined;
      await store.save();
      return { task };
    }

    if (task.verificationStatus === 'confirmed') {
      throw new HttpError(400, 'Task already confirmed.');
    }

    const completedTime = task.completedAt ? new Date(task.completedAt) : new Date();
    const taskDeadline = getTaskDeadline(task, completedTime);
    const finishedBeforeDeadline =
      taskDeadline !== undefined &&
      task.bonusPoints > 0 &&
      completedTime.getTime() <= taskDeadline.getTime();

    const earnedBonus = finishedBeforeDeadline ? task.bonusPoints : 0;
    const levelBonus =
      family.level === 2 && task.points > 15
        ? 2
        : family.level === 3
          ? 1
          : 0;
    const totalEarned = task.points + earnedBonus + levelBonus;
    const earnedExperience = Math.floor(totalEarned / 10);

    task.status = 'done';
    task.verificationStatus = 'confirmed';
    task.confirmedAt = new Date().toISOString();
    task.bonusAwarded = finishedBeforeDeadline;

    family.childPoints += totalEarned;
    family.totalPointsEarned += totalEarned;
    family.experiencePoints += earnedExperience;
    family.level = Math.max(family.level, levelForExperience(family.experiencePoints));

    const category = store.data.categories.find((c) => c._id === task.categoryId);
    const historyEntry: HistoryEntry = {
      _id: generateId(),
      familyId,
      type: 'task_completed',
      title: task.title,
      categoryName: category?.name,
      categoryIcon: category?.icon,
      pointsDelta: totalEarned,
      bonusPoints: earnedBonus,
      levelBonusPoints: levelBonus,
      experienceDelta: earnedExperience,
      dateKey: getTodayDateKey(),
      timestamp: new Date().toISOString(),
    };

    store.data.history.push(historyEntry);
    await store.save();

    return {
      task,
      earnedBonus,
      levelBonus,
      earnedExperience,
      totalEarned,
      childPoints: family.childPoints,
    };
  },

  /** Deletes an active task or declines a child's suggestion. */
  async deleteTask(familyId: string, taskId: string): Promise<{ deleted: boolean }> {
    const idx = store.data.tasks.findIndex(
      (t) => t._id === taskId && t.familyId === familyId
    );
    if (idx === -1) {
      throw new HttpError(404, 'Task not found.');
    }
    store.data.tasks.splice(idx, 1);
    await store.save();
    return { deleted: true };
  },
};

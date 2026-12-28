/**
 * Task domain service.
 * Encapsulates task creation, deadline validation, child suggestions,
 * parent estimation/approval, board status transitions, and completion
 * confirmation (including early-bird bonus, level bonus, XP gain, and history).
 */

import { generateId, getTodayDateKey, store } from '../../shared/database/store.ts';
import { HttpError } from '../../shared/errors.ts';
import { logEvent } from '../../shared/logger/domain.ts';
import { levelForExperience } from '../families/family.service.ts';
import type {
  ChildProfile,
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

function getFamilyChildren(familyId: string): ChildProfile[] {
  const family = store.data.families.find((item) => item._id === familyId);
  if (!family) throw new HttpError(404, 'Family not found.');
  return family.children;
}

function resolveChildIds(familyId: string, requested?: string[], defaultToAll = true): string[] {
  const children = getFamilyChildren(familyId);
  if (requested !== undefined && (!Array.isArray(requested) || requested.length === 0)) {
    throw new HttpError(400, 'At least one childId is required.');
  }
  const ids = requested === undefined
    ? (defaultToAll ? children.map((child) => child._id) : [])
    : [...new Set(requested)];
  for (const childId of ids) {
    if (!children.some((child) => child._id === childId)) {
      throw new HttpError(404, 'Child not found in this family.');
    }
  }
  return ids;
}

function requireChild(familyId: string, childId?: string): ChildProfile {
  if (!childId) throw new HttpError(400, 'childId is required');
  return getFamilyChildren(familyId).find((child) => child._id === childId) ??
    (() => { throw new HttpError(404, 'Child not found in this family.'); })();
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
      childIds?: string[];
    }
  ): Promise<Task[]> {
    if (!input.title?.trim()) {
      throw new HttpError(400, 'Task title is required.');
    }
    const title = input.title.trim();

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

    const groupId = generateId();
    const childIds = resolveChildIds(familyId, input.childIds);
    const createdAt = new Date().toISOString();
    const tasks: Task[] = childIds.map((childId) => ({
      _id: generateId(),
      familyId,
      groupId,
      childId,
      title,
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
      createdAt,
    }));

    store.data.tasks.push(...tasks);
    await store.save();
    logEvent(
      'task.created',
      {
        familyId,
        taskId: tasks.map((task) => task._id),
        childIds,
        recurrence: taskRecurrence,
      },
      { title }
    );
    return tasks;
  },

  /** Child suggests an extra task for parent approval and point estimation. */
  async suggestTask(
    familyId: string,
    input: { title?: string; description?: string; categoryId?: string; childId?: string }
  ): Promise<Task> {
    const child = requireChild(familyId, input.childId);
    if (!input.title?.trim()) {
      throw new HttpError(400, 'Task title is required.');
    }

    const suggestion: Task = {
      _id: generateId(),
      familyId,
      groupId: generateId(),
      childId: child._id,
      title: input.title.trim(),
      description: input.description?.trim() || '',
      categoryId: input.categoryId || '',
      points: 0,
      bonusPoints: 0,
      recurrence: 'one-time',
      status: 'backlog',
      verificationStatus: 'none',
      isSuggestion: true,
      suggestedBy: child.name,
      suggestedByChildId: child._id,
      createdByRole: 'child',
      createdAt: new Date().toISOString(),
    };

    store.data.tasks.push(suggestion);
    await store.save();
    logEvent(
      'task.suggested',
      { familyId, taskId: suggestion._id, childId: child._id, recurrence: suggestion.recurrence },
      { title: suggestion.title }
    );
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
      childIds?: string[];
    }
  ): Promise<Task[]> {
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

    const childIds = input.childIds === undefined
      ? [task.childId]
      : resolveChildIds(familyId, input.childIds, false);
    const groupId = task.groupId || generateId();
    const approvedAt = new Date().toISOString();
    const approvedTasks = childIds.map((childId, index) => ({
      ...task,
      _id: index === 0 ? task._id : generateId(),
      groupId,
      childId,
      isSuggestion: false,
      points: Math.max(1, Number(input.points) || 10),
      bonusPoints: input.deadline ? Math.max(0, Number(input.bonusPoints) || 0) : 0,
      deadline: input.deadline || undefined,
      recurrence: taskRecurrence,
      categoryId: input.categoryId || task.categoryId,
      status: 'backlog' as const,
      verificationStatus: 'none' as const,
      lastResetDate: taskRecurrence === 'daily' ? getTodayDateKey() : undefined,
      completedAt: undefined,
      confirmedAt: undefined,
      bonusAwarded: undefined,
      createdAt: approvedAt,
    }));
    const taskIndex = store.data.tasks.findIndex((item) => item._id === task._id);
    store.data.tasks.splice(taskIndex, 1, ...approvedTasks);

    await store.save();
    logEvent(
      'task.approved',
      {
        familyId,
        taskId: approvedTasks.map((item) => item._id),
        childIds,
        recurrence: taskRecurrence,
      },
      { title: task.title }
    );
    return approvedTasks;
  },

  /**
   * Moves a task between `backlog`, `in_progress`, and `done`.
   * `onlyChildId` limits the caller to that child's own tasks.
   */
  async updateStatus(
    familyId: string,
    taskId: string,
    status?: TaskStatus,
    onlyChildId?: string
  ): Promise<Task> {
    if (!status || !['backlog', 'in_progress', 'done'].includes(status)) {
      throw new HttpError(400, 'Invalid status.');
    }

    const task = store.data.tasks.find(
      (t) => t._id === taskId && t.familyId === familyId && !t.isSuggestion
    );
    if (!task || (onlyChildId && task.childId !== onlyChildId)) {
      throw new HttpError(404, 'Task not found.');
    }
    if (task.verificationStatus === 'confirmed') {
      throw new HttpError(400, 'Confirmed tasks cannot be moved.');
    }

    const previousStatus = task.status;
    task.status = status;
    if (status === 'done') {
      task.completedAt = new Date().toISOString();
      task.verificationStatus = 'pending';
    } else {
      task.completedAt = undefined;
      task.verificationStatus = 'none';
    }

    await store.save();
    logEvent('task.status_changed', { familyId, taskId, from: previousStatus, to: status });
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
    const child = requireChild(familyId, task.childId);

    if (action === 'reject') {
      task.status = 'in_progress';
      task.verificationStatus = 'none';
      task.completedAt = undefined;
      await store.save();
      logEvent(
        'task.rejected',
        { familyId, taskId, childId: child._id, pointsEarned: 0, bonus: 0, levelBonus: 0 },
        { title: task.title }
      );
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
      child.level === 2 && task.points > 15
        ? 2
        : child.level === 3
          ? 1
          : 0;
    const totalEarned = task.points + earnedBonus + levelBonus;
    const earnedExperience = Math.floor(totalEarned / 10);

    task.status = 'done';
    task.verificationStatus = 'confirmed';
    task.confirmedAt = new Date().toISOString();
    task.bonusAwarded = finishedBeforeDeadline;

    child.childPoints += totalEarned;
    child.totalPointsEarned += totalEarned;
    child.experiencePoints += earnedExperience;
    const previousLevel = child.level;
    child.level = Math.max(child.level, levelForExperience(child.experiencePoints));

    const category = store.data.categories.find((c) => c._id === task.categoryId);
    const historyEntry: HistoryEntry = {
      _id: generateId(),
      familyId,
      childId: child._id,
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
    logEvent(
      'task.confirmed',
      {
        familyId,
        taskId,
        childId: child._id,
        pointsEarned: totalEarned,
        bonus: earnedBonus,
        levelBonus,
      },
      { title: task.title }
    );
    if (child.level > previousLevel) {
      logEvent('level.up', { familyId, childId: child._id, level: child.level });
    }

    return {
      task,
      earnedBonus,
      levelBonus,
      earnedExperience,
      totalEarned,
      childId: child._id,
      childPoints: child.childPoints,
    };
  },

  /** Deletes an active task or declines a child's suggestion. */
  async deleteTask(
    familyId: string,
    taskId: string,
    scope: string = 'child'
  ): Promise<{ deleted: boolean }> {
    if (scope !== 'group' && scope !== 'child') {
      throw new HttpError(400, 'Task deletion scope must be group or child.');
    }
    const task = store.data.tasks.find(
      (item) => item._id === taskId && item.familyId === familyId
    );
    if (!task) {
      throw new HttpError(404, 'Task not found.');
    }
    store.data.tasks = store.data.tasks.filter((item) =>
      item.familyId !== familyId ||
      (scope === 'group' ? item.groupId !== task.groupId : item._id !== taskId)
    );
    await store.save();
    logEvent('task.deleted', { familyId, taskId, scope }, { title: task.title });
    return { deleted: true };
  },
};

/**
 * Task module frontend API client.
 * Covers task creation, child suggestions, parent approval/estimation,
 * Kanban status transitions, parent confirmation, and deletion.
 */

import { request } from '../../shared/api/httpClient';
import type { Task, TaskRecurrence, TaskStatus } from '../../../shared/types';

export const taskApi = {
  createTask: (
    familyId: string,
    payload: {
      title: string;
      description: string;
      categoryId: string;
      points: number;
      bonusPoints: number;
      deadline?: string;
      recurrence: TaskRecurrence;
      childIds: string[];
    }
  ) =>
    request<Task[]>(`/api/families/${familyId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  suggestTask: (
    familyId: string,
    payload: { title: string; description: string; categoryId: string; childId: string }
  ) =>
    request<Task>(`/api/families/${familyId}/tasks/suggest`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  approveSuggestion: (
    familyId: string,
    taskId: string,
    payload: {
      points: number;
      bonusPoints: number;
      deadline?: string;
      recurrence: TaskRecurrence;
      categoryId?: string;
      childIds?: string[];
    }
  ) =>
    request<Task[]>(
      `/api/families/${familyId}/tasks/${taskId}/approve-suggestion`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    ),

  updateTaskStatus: (familyId: string, taskId: string, status: TaskStatus) =>
    request<Task>(`/api/families/${familyId}/tasks/${taskId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  confirmTask: (
    familyId: string,
    taskId: string,
    action: 'confirm' | 'reject'
  ) =>
    request<{
      task: Task;
      earnedBonus?: number;
      levelBonus?: number;
      earnedExperience?: number;
      totalEarned?: number;
      childId?: string;
      childPoints?: number;
    }>(`/api/families/${familyId}/tasks/${taskId}/confirm`, {
      method: 'PATCH',
      body: JSON.stringify({ action }),
    }),

  deleteTask: (familyId: string, taskId: string, scope: 'group' | 'child' = 'child') =>
    request<{ deleted: boolean }>(`/api/families/${familyId}/tasks/${taskId}`, {
      method: 'DELETE',
      body: JSON.stringify({ scope }),
    }),
};

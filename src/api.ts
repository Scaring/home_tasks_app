import type {
  Category,
  DashboardData,
  Family,
  RewardClaim,
  Reward,
  Task,
  TaskRecurrence,
  TaskStatus,
} from '../shared/types';

export type FamilySummary = Omit<Family, 'parentPin'> & { hasParentPin: boolean };

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new Error('Cannot reach the QuestBoard server. Start it with npm run dev or npm start.');
  }

  const body = await res.text();
  let data: unknown;
  if (body) {
    try {
      data = JSON.parse(body);
    } catch {
      throw new Error(
        `The server returned a non-JSON response (HTTP ${res.status}). Check that the API server is running.`
      );
    }
  }

  if (!res.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : `Request failed (HTTP ${res.status}).`;
    throw new Error(message);
  }
  if (data === undefined) {
    throw new Error(`The server returned an empty response (HTTP ${res.status}).`);
  }
  return data as T;
}

export const api = {
  getFamilies: () => request<FamilySummary[]>('/api/families'),

  createFamily: (payload: {
    name: string;
    parents: Array<{ name: string; avatar: string }>;
    child: { name: string; avatar: string };
    parentPin?: string;
  }) =>
    request<FamilySummary>('/api/families', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifyPin: (familyId: string, pin: string) =>
    request<{ valid: boolean }>(`/api/families/${familyId}/verify-pin`, {
      method: 'POST',
      body: JSON.stringify({ pin }),
    }),

  getDashboard: (familyId: string) =>
    request<DashboardData>(`/api/families/${familyId}/dashboard`),

  createCategory: (
    familyId: string,
    payload: { name: string; icon: string; color: string }
  ) =>
    request<Category>(`/api/families/${familyId}/categories`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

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
    }
  ) =>
    request<Task>(`/api/families/${familyId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  suggestTask: (
    familyId: string,
    payload: { title: string; description: string; categoryId: string }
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
    }
  ) =>
    request<Task>(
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
    }>(
      `/api/families/${familyId}/tasks/${taskId}/confirm`,
      {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      }
    ),

  levelUp: (familyId: string, points: number) =>
    request<{
      level: number;
      childPoints: number;
      experiencePoints: number;
      spentPoints: number;
      levelsGained: number;
    }>(
      `/api/families/${familyId}/level-up`,
      {
        method: 'POST',
        body: JSON.stringify({ points }),
      }
    ),

  awardPoints: (familyId: string, points: number) =>
    request<{ childPoints: number; totalPointsEarned: number }>(
      `/api/families/${familyId}/points/award`,
      {
        method: 'POST',
        body: JSON.stringify({ points }),
      }
    ),

  deleteTask: (familyId: string, taskId: string) =>
    request<{ deleted: boolean }>(`/api/families/${familyId}/tasks/${taskId}`, {
      method: 'DELETE',
    }),

  createReward: (
    familyId: string,
    payload: {
      title: string;
      description: string;
      costPoints: number;
      icon: string;
    }
  ) =>
    request<Reward>(`/api/families/${familyId}/rewards`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteReward: (familyId: string, rewardId: string) =>
    request<{ deleted: boolean }>(
      `/api/families/${familyId}/rewards/${rewardId}`,
      {
        method: 'DELETE',
      }
    ),

  claimReward: (familyId: string, rewardId: string) =>
    request<{ requested: boolean; claim: RewardClaim }>(
      `/api/families/${familyId}/rewards/${rewardId}/claim`,
      {
        method: 'POST',
      }
    ),

  decideRewardClaim: (
    familyId: string,
    claimId: string,
    action: 'approve' | 'reject'
  ) =>
    request<{ claim: RewardClaim; childPoints?: number }>(
      `/api/families/${familyId}/reward-claims/${claimId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      }
    ),

};

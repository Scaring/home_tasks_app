/**
 * Family module frontend API client.
 * Handles family registration/listing, PIN verification, dashboard fetching,
 * XP purchase (level-up), and manual parent point awards.
 */

import { request } from '../../shared/api/httpClient';
import type {
  ChildProfile,
  DashboardData,
  FamilySummary,
} from '../../../shared/types';

export const familyApi = {
  getFamilies: () => request<FamilySummary[]>('/api/families'),

  createFamily: (payload: {
    name: string;
    parents: Array<{ name: string; avatar: string }>;
    children: Array<{ name: string; avatar: string }>;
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

  getDashboard: (familyId: string, childId?: string) =>
    request<DashboardData>(
      `/api/families/${familyId}/dashboard${childId ? `?childId=${encodeURIComponent(childId)}` : ''}`
    ),

  addChild: (
    familyId: string,
    payload: { name: string; avatar?: string }
  ) =>
    request<ChildProfile>(`/api/families/${familyId}/children`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateChild: (
    familyId: string,
    childId: string,
    payload: { name?: string; avatar?: string; phone?: string }
  ) =>
    request<ChildProfile>(`/api/families/${familyId}/children/${childId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  removeChild: (familyId: string, childId: string) =>
    request<{ deleted: boolean }>(`/api/families/${familyId}/children/${childId}`, {
      method: 'DELETE',
    }),

  levelUp: (familyId: string, childId: string, points: number) =>
    request<{
      level: number;
      childPoints: number;
      experiencePoints: number;
      spentPoints: number;
      levelsGained: number;
    }>(`/api/families/${familyId}/children/${childId}/level-up`, {
      method: 'POST',
      body: JSON.stringify({ points }),
    }),

  awardPoints: (familyId: string, childId: string, points: number) =>
    request<{ childPoints: number; totalPointsEarned: number }>(
      `/api/families/${familyId}/children/${childId}/points/award`,
      {
        method: 'POST',
        body: JSON.stringify({ points }),
      }
    ),
};

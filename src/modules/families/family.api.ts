/**
 * Family module frontend API client.
 * Handles family registration/listing, PIN verification, dashboard fetching,
 * XP purchase (level-up), and manual parent point awards.
 */

import { request } from '../../shared/api/httpClient';
import type { DashboardData, FamilySummary } from '../../../shared/types';

export const familyApi = {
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
    request<{ valid: boolean }>(`/api/families/${familyId}/parent-pin/verify`, {
      method: 'POST',
      body: JSON.stringify({ pin }),
    }),

  getDashboard: (familyId: string) =>
    request<DashboardData>(`/api/families/${familyId}/dashboard`),

  levelUp: (familyId: string, points: number) =>
    request<{
      level: number;
      childPoints: number;
      experiencePoints: number;
      spentPoints: number;
      levelsGained: number;
    }>(`/api/families/${familyId}/level-up`, {
      method: 'POST',
      body: JSON.stringify({ points }),
    }),

  awardPoints: (familyId: string, points: number) =>
    request<{ childPoints: number; totalPointsEarned: number }>(
      `/api/families/${familyId}/points/award`,
      {
        method: 'POST',
        body: JSON.stringify({ points }),
      }
    ),
};

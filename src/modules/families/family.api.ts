/**
 * Family module frontend API client.
 * Handles family registration/listing, PIN verification, dashboard fetching,
 * XP purchase (level-up), and manual parent point awards.
 */

import { request } from '../../shared/api/httpClient';
import type {
  AgeMode,
  ChildProfile,
  ChildTheme,
  DashboardData,
  FamilySummary,
} from '../../../shared/types';

export interface ChildProfileUpdate {
  name?: string;
  avatar?: string;
  phone?: string;
  theme?: ChildTheme;
  ageMode?: AgeMode;
  themeLocked?: boolean;
}

/** Parent PIN as verified in this session ('' when the family has no PIN). */
export interface ParentAuth {
  pin: string;
}

export const familyApi = {
  getFamilies: () => request<FamilySummary[]>('/api/families'),

  createFamily: (payload: {
    name: string;
    parents: Array<{ name: string; avatar: string }>;
    children: Array<{ name: string; avatar: string; ageMode?: AgeMode }>;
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
    payload: { name: string; avatar?: string; ageMode?: AgeMode }
  ) =>
    request<ChildProfile>(`/api/families/${familyId}/children`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  /**
   * Updates a child profile. Without `parentAuth` the server treats the caller as
   * the child (theme only, and only while unlocked).
   */
  updateChild: (
    familyId: string,
    childId: string,
    payload: ChildProfileUpdate,
    parentAuth?: ParentAuth
  ) =>
    request<ChildProfile>(`/api/families/${familyId}/children/${childId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
      headers: parentAuth
        ? { 'X-Actor': 'parent', 'X-Parent-Pin': parentAuth.pin }
        : undefined,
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

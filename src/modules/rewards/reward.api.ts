/**
 * Reward module frontend API client.
 * Handles reward CRUD, child reward claim requests, and parent claim decisions.
 */

import { request } from '../../shared/api/httpClient';
import type { Reward, RewardClaim } from '../../../shared/types';

export const rewardApi = {
  createReward: (
    familyId: string,
    payload: {
      title: string;
      description: string;
      costPoints: number;
      icon: string;
      type: 'common' | 'personalized' | 'group';
      targetChildIds: string[];
    }
  ) =>
    request<Reward>(`/api/families/${familyId}/rewards`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  suggestReward: (
    familyId: string,
    payload: {
      childId: string;
      title: string;
      description: string;
      icon: string;
    }
  ) =>
    request<Reward>(`/api/families/${familyId}/reward-suggestions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  approveRewardSuggestion: (
    familyId: string,
    rewardId: string,
    payload: {
      title: string;
      description: string;
      costPoints: number;
      icon: string;
      type: 'common' | 'personalized' | 'group';
      targetChildIds: string[];
    }
  ) =>
    request<Reward>(
      `/api/families/${familyId}/rewards/${rewardId}/approve-suggestion`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    ),

  deleteReward: (familyId: string, rewardId: string) =>
    request<{ deleted: boolean }>(
      `/api/families/${familyId}/rewards/${rewardId}`,
      {
        method: 'DELETE',
      }
    ),

  claimReward: (familyId: string, rewardId: string, childId: string) =>
    request<{ requested: boolean; claim: RewardClaim; childPoints: number }>(
      `/api/families/${familyId}/rewards/${rewardId}/claim`,
      {
        method: 'POST',
        body: JSON.stringify({ childId }),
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

/**
 * Reward domain service.
 * Manages parent-defined rewards, child reward redemption requests,
 * and parent approval/rejection of pending reward claims.
 */

import { generateId, getTodayDateKey, store } from '../../shared/database/store.ts';
import { HttpError } from '../../shared/errors.ts';
import type { HistoryEntry, Reward, RewardClaim } from '../../../shared/types.ts';

export const rewardService = {
  /** Parent creates a new reward in the Rewards column. */
  async createReward(
    familyId: string,
    input: {
      title?: string;
      description?: string;
      costPoints?: number;
      icon?: string;
    }
  ): Promise<Reward> {
    if (!input.title?.trim()) {
      throw new HttpError(400, 'Reward title is required.');
    }

    const reward: Reward = {
      _id: generateId(),
      familyId,
      title: input.title.trim(),
      description: input.description?.trim() || '',
      costPoints: Math.max(1, Number(input.costPoints) || 50),
      icon: input.icon?.trim() || '🎁',
      createdAt: new Date().toISOString(),
    };

    store.data.rewards.push(reward);
    await store.save();
    return reward;
  },

  /** Parent deletes an existing reward. */
  async deleteReward(familyId: string, rewardId: string): Promise<{ deleted: boolean }> {
    const idx = store.data.rewards.findIndex(
      (r) => r._id === rewardId && r.familyId === familyId
    );
    if (idx === -1) {
      throw new HttpError(404, 'Reward not found.');
    }
    store.data.rewards.splice(idx, 1);
    await store.save();
    return { deleted: true };
  },

  /** Child requests to claim a reward (creates a pending RewardClaim for parent review). */
  async requestClaim(familyId: string, rewardId: string) {
    const family = store.data.families.find((f) => f._id === familyId);
    const reward = store.data.rewards.find(
      (r) => r._id === rewardId && r.familyId === familyId
    );

    if (!family || !reward) {
      throw new HttpError(404, 'Family or reward not found.');
    }
    if (family.childPoints < reward.costPoints) {
      throw new HttpError(400, 'Not enough points yet!');
    }

    const existingClaim = store.data.rewardClaims.find(
      (claim) =>
        claim.familyId === familyId &&
        claim.rewardId === rewardId &&
        claim.status === 'pending'
    );
    if (existingClaim) {
      throw new HttpError(409, 'This reward is already awaiting approval.');
    }

    const claim: RewardClaim = {
      _id: generateId(),
      familyId,
      rewardId,
      title: reward.title,
      icon: reward.icon,
      costPoints: reward.costPoints,
      requestedAt: new Date().toISOString(),
      status: 'pending',
    };

    store.data.rewardClaims.push(claim);
    await store.save();

    return { requested: true, claim };
  },

  /**
   * Parent approves or rejects a pending reward claim.
   * Approving deducts `costPoints` from the child's balance and logs a `reward_claimed` entry.
   */
  async decideClaim(
    familyId: string,
    claimId: string,
    action?: 'approve' | 'reject'
  ) {
    const family = store.data.families.find((f) => f._id === familyId);
    const claim = store.data.rewardClaims.find(
      (item) =>
        item._id === claimId &&
        item.familyId === familyId &&
        item.status === 'pending'
    );

    if (!family || !claim) {
      throw new HttpError(404, 'Family or pending reward request not found.');
    }
    if (action !== 'approve' && action !== 'reject') {
      throw new HttpError(400, 'Invalid reward request action.');
    }

    if (action === 'approve') {
      if (family.childPoints < claim.costPoints) {
        throw new HttpError(400, 'Not enough points to approve this reward.');
      }

      family.childPoints -= claim.costPoints;
      claim.status = 'approved';

      const historyEntry: HistoryEntry = {
        _id: generateId(),
        familyId,
        type: 'reward_claimed',
        title: `${claim.icon} ${claim.title}`,
        pointsDelta: -claim.costPoints,
        dateKey: getTodayDateKey(),
        timestamp: new Date().toISOString(),
      };
      store.data.history.push(historyEntry);
      await store.save();

      return { claim, childPoints: family.childPoints, historyEntry };
    }

    claim.status = 'rejected';
    await store.save();
    return { claim };
  },
};

import { generateId, getTodayDateKey, store } from '../../shared/database/store.ts';
import { HttpError } from '../../shared/errors.ts';
import { logEvent } from '../../shared/logger/domain.ts';
import type {
  HistoryEntry,
  Reward,
  RewardClaim,
  RewardType,
} from '../../../shared/types.ts';

type RewardInput = {
  title?: string;
  description?: string;
  costPoints?: number;
  icon?: string;
  type?: RewardType;
  targetChildIds?: string[];
};

function getFamily(familyId: string) {
  const family = store.data.families.find((item) => item._id === familyId);
  if (!family) throw new HttpError(404, 'Family not found.');
  return family;
}

function getReward(familyId: string, rewardId: string) {
  const reward = store.data.rewards.find(
    (item) => item._id === rewardId && item.familyId === familyId
  );
  if (!reward) throw new HttpError(404, 'Reward not found.');
  return reward;
}

function normalizeRewardInput(familyId: string, input: RewardInput) {
  const family = getFamily(familyId);
  const title = input.title?.trim();
  if (!title) throw new HttpError(400, 'Reward title is required.');

  const costPoints = Number(input.costPoints);
  if (!Number.isSafeInteger(costPoints) || costPoints < 1) {
    throw new HttpError(400, 'Reward cost must be a positive whole number.');
  }

  const type = input.type;
  if (type !== 'common' && type !== 'personalized' && type !== 'group') {
    throw new HttpError(400, 'Invalid reward type.');
  }

  let targetChildIds: string[] = [];
  if (type === 'personalized') {
    targetChildIds = input.targetChildIds ?? [];
    if (targetChildIds.length !== 1) {
      throw new HttpError(400, 'Personalized rewards require one child.');
    }
  } else if (type === 'group') {
    targetChildIds = family.children.map((child) => child._id);
  }

  if (
    targetChildIds.some(
      (childId) => !family.children.some((child) => child._id === childId)
    )
  ) {
    throw new HttpError(400, 'Reward includes a child outside this family.');
  }
  if (type === 'group' && costPoints % targetChildIds.length !== 0) {
    throw new HttpError(400, 'Group reward cost must divide equally between all children.');
  }

  return {
    title,
    description: input.description?.trim() || '',
    costPoints,
    icon: input.icon?.trim() || '🎁',
    type,
    targetChildIds,
  };
}

function logClaimUpdates(claims: RewardClaim[]): void {
  for (const claim of claims) {
    logEvent('reward.claim_updated', {
      familyId: claim.familyId,
      claimId: claim._id,
      childId: claim.childId,
      status: claim.status,
      costPoints: claim.costPoints,
    });
  }
}

export const rewardService = {
  async createReward(familyId: string, input: RewardInput): Promise<Reward> {
    const normalized = normalizeRewardInput(familyId, input);
    const reward: Reward = {
      _id: generateId(),
      familyId,
      ...normalized,
      status: 'available',
      isSuggestion: false,
      createdAt: new Date().toISOString(),
    };
    store.data.rewards.push(reward);
    await store.save();
    logEvent(
      'reward.created',
      { familyId, rewardId: reward._id, type: reward.type },
      { title: reward.title }
    );
    return reward;
  },

  async suggestReward(
    familyId: string,
    input: { childId?: string; title?: string; description?: string; icon?: string }
  ): Promise<Reward> {
    const family = getFamily(familyId);
    if (!input.title?.trim()) {
      throw new HttpError(400, 'Reward title is required.');
    }
    if (!family.children.some((child) => child._id === input.childId)) {
      throw new HttpError(404, 'Child not found in this family.');
    }

    const suggestion: Reward = {
      _id: generateId(),
      familyId,
      title: input.title.trim(),
      description: input.description?.trim() || '',
      costPoints: 1,
      icon: input.icon?.trim() || '🎁',
      type: 'common',
      targetChildIds: [],
      status: 'available',
      isSuggestion: true,
      suggestedByChildId: input.childId,
      createdAt: new Date().toISOString(),
    };
    store.data.rewards.push(suggestion);
    await store.save();
    logEvent(
      'reward.suggested',
      { familyId, rewardId: suggestion._id, childId: input.childId },
      { title: suggestion.title }
    );
    return suggestion;
  },

  async approveSuggestion(
    familyId: string,
    rewardId: string,
    input: RewardInput
  ): Promise<Reward> {
    const suggestion = getReward(familyId, rewardId);
    if (!suggestion.isSuggestion) {
      throw new HttpError(400, 'Reward is not a suggestion.');
    }
    Object.assign(
      suggestion,
      normalizeRewardInput(familyId, {
        ...input,
        title: input.title ?? suggestion.title,
        description: input.description ?? suggestion.description,
        icon: input.icon ?? suggestion.icon,
      }),
      { isSuggestion: false, status: 'available' as const }
    );
    await store.save();
    logEvent(
      'reward.approved',
      { familyId, rewardId, type: suggestion.type },
      { title: suggestion.title }
    );
    return suggestion;
  },

  async deleteReward(familyId: string, rewardId: string): Promise<{ deleted: boolean }> {
    const reward = getReward(familyId, rewardId);
    const hasPendingClaim = store.data.rewardClaims.some(
      (claim) =>
        claim.rewardId === rewardId &&
        claim.familyId === familyId &&
        claim.status === 'pending'
    );
    if (hasPendingClaim) {
      throw new HttpError(409, 'Cannot delete a reward with a pending request.');
    }
    store.data.rewards = store.data.rewards.filter(
      (item) => !(item._id === rewardId && item.familyId === familyId)
    );
    await store.save();
    logEvent('reward.deleted', { familyId, rewardId, type: reward.type }, { title: reward.title });
    return { deleted: true };
  },

  async requestClaim(familyId: string, rewardId: string, childId?: string) {
    const family = getFamily(familyId);
    const reward = getReward(familyId, rewardId);
    if (reward.isSuggestion || reward.status !== 'available') {
      throw new HttpError(409, 'This reward is not available.');
    }
    const child = family.children.find((item) => item._id === childId);
    if (!child) throw new HttpError(404, 'Child not found in this family.');

    if (
      reward.type === 'personalized' &&
      !reward.targetChildIds.includes(child._id)
    ) {
      throw new HttpError(403, 'This reward is for another child.');
    }
    const costPoints =
      reward.type === 'group'
        ? reward.costPoints / reward.targetChildIds.length
        : reward.costPoints;
    if (!Number.isInteger(costPoints)) {
      throw new HttpError(500, 'Group reward cost is not evenly divisible.');
    }
    if (child.childPoints < costPoints) {
      throw new HttpError(400, 'Not enough points yet!');
    }

    const existingClaims = store.data.rewardClaims.filter(
      (claim) =>
        claim.familyId === familyId &&
        claim.rewardId === rewardId &&
        claim.status === 'pending'
    );
    if (
      existingClaims.some(
        (claim) =>
          claim.childId === childId ||
          reward.type === 'common' ||
          (reward.type === 'group' && claim.childId === childId)
      )
    ) {
      throw new HttpError(
        409,
        reward.type === 'common'
          ? 'Another child already requested this reward.'
          : 'This reward is already awaiting approval.'
      );
    }
    if (reward.type === 'group' && !reward.targetChildIds.includes(child._id)) {
      throw new HttpError(403, 'This child is not part of the group reward.');
    }

    const claim: RewardClaim = {
      _id: generateId(),
      familyId,
      childId: child._id,
      rewardId,
      title: reward.title,
      icon: reward.icon,
      costPoints,
      rewardType: reward.type,
      requestedAt: new Date().toISOString(),
      status: 'pending',
    };
    store.data.rewardClaims.push(claim);
    await store.save();
    logEvent(
      'reward.claimed',
      { familyId, claimId: claim._id, childId: child._id, status: claim.status, costPoints },
      { title: reward.title }
    );
    return { requested: true, claim, childPoints: child.childPoints };
  },

  async decideClaim(
    familyId: string,
    claimId: string,
    action?: 'approve' | 'reject'
  ) {
    const family = getFamily(familyId);
    const claim = store.data.rewardClaims.find(
      (item) =>
        item._id === claimId &&
        item.familyId === familyId &&
        item.status === 'pending'
    );
    if (!claim) throw new HttpError(404, 'Pending reward request not found.');
    if (action !== 'approve' && action !== 'reject') {
      throw new HttpError(400, 'Invalid reward request action.');
    }

    const reward = getReward(familyId, claim.rewardId);
    const relatedClaims =
      reward.type === 'group'
        ? store.data.rewardClaims.filter(
            (item) =>
              item.familyId === familyId &&
              item.rewardId === reward._id &&
              item.status === 'pending'
          )
        : [claim];

    if (
      action === 'approve' &&
      reward.type === 'group' &&
      reward.targetChildIds.some(
        (targetId) => !relatedClaims.some((item) => item.childId === targetId)
      )
    ) {
      throw new HttpError(409, 'All children must contribute before approval.');
    }

    if (action === 'approve') {
      for (const relatedClaim of relatedClaims) {
        const child = family.children.find(
          (item) => item._id === relatedClaim.childId
        );
        if (!child || child.childPoints < relatedClaim.costPoints) {
          throw new HttpError(400, 'A child no longer has enough points.');
        }
      }

      const history: HistoryEntry[] = [];
      for (const relatedClaim of relatedClaims) {
        const child = family.children.find(
          (item) => item._id === relatedClaim.childId
        )!;
        child.childPoints -= relatedClaim.costPoints;
        relatedClaim.status = 'approved';
        const historyEntry: HistoryEntry = {
          _id: generateId(),
          familyId,
          childId: child._id,
          type: 'reward_claimed',
          title: `${reward.icon} ${reward.title}`,
          pointsDelta: -relatedClaim.costPoints,
          dateKey: getTodayDateKey(),
          timestamp: new Date().toISOString(),
        };
        history.push(historyEntry);
      }
      reward.status = 'claimed';
      store.data.history.push(...history);
      await store.save();
      logClaimUpdates(relatedClaims);
      return { claim, reward, history };
    }

    for (const relatedClaim of relatedClaims) relatedClaim.status = 'rejected';
    await store.save();
    logClaimUpdates(relatedClaims);
    return { claim, reward };
  },
};

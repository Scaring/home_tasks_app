/**
 * Reward & RewardClaim entity types.
 * Rewards define prizes the child can work toward; RewardClaims track
 * pending/approved/rejected redemption requests reviewed by parents.
 */

export interface Reward {
  _id: string;
  familyId: string;
  title: string;
  description: string;
  costPoints: number;
  icon: string;
  type: RewardType;
  targetChildIds: string[];
  status: 'available' | 'claimed';
  isSuggestion: boolean;
  suggestedByChildId?: string;
  createdAt: string;
}

export type RewardType = 'common' | 'personalized' | 'group';

export type RewardClaimStatus = 'pending' | 'approved' | 'rejected';

export interface RewardClaim {
  _id: string;
  familyId: string;
  childId: string;
  rewardId: string;
  title: string;
  icon: string;
  costPoints: number;
  rewardType: RewardType;
  requestedAt: string;
  status: RewardClaimStatus;
}

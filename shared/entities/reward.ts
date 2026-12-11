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
  createdAt: string;
}

export type RewardClaimStatus = 'pending' | 'approved' | 'rejected';

export interface RewardClaim {
  _id: string;
  familyId: string;
  rewardId: string;
  title: string;
  icon: string;
  costPoints: number;
  requestedAt: string;
  status: RewardClaimStatus;
}

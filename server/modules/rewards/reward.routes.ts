/**
 * Reward module HTTP routes.
 */

import { Router } from 'express';
import {
  requireAuth,
  requireFamilyMember,
  requireParent,
} from '../auth/auth.middleware.ts';
import { rewardService } from './reward.service.ts';

export const rewardRouter = Router();

// Parent creates a reward
rewardRouter.post(
  '/families/:familyId/rewards',
  requireAuth,
  requireFamilyMember,
  requireParent,
  async (req, res) => {
    const reward = await rewardService.createReward(req.auth!.family._id, req.body);
    res.status(201).json(reward);
  }
);

// Parent deletes a reward
rewardRouter.delete(
  '/families/:familyId/rewards/:rewardId',
  requireAuth,
  requireFamilyMember,
  requireParent,
  async (req, res) => {
    res.json(
      await rewardService.deleteReward(
        req.auth!.family._id,
        String(req.params.rewardId)
      )
    );
  }
);

// Child requests a reward
rewardRouter.post(
  '/families/:familyId/rewards/:rewardId/claim',
  requireAuth,
  requireFamilyMember,
  async (req, res) => {
    const result = await rewardService.requestClaim(
      req.auth!.family._id,
      String(req.params.rewardId)
    );
    res.status(201).json(result);
  }
);

// Parent approves or rejects a child's reward request
rewardRouter.patch(
  '/families/:familyId/reward-claims/:claimId',
  requireAuth,
  requireFamilyMember,
  requireParent,
  async (req, res) => {
    const result = await rewardService.decideClaim(
      req.auth!.family._id,
      String(req.params.claimId),
      req.body?.action
    );
    res.json(result);
  }
);

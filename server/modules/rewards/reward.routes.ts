/**
 * Reward module HTTP routes.
 */

import { Router } from 'express';
import { rewardService } from './reward.service.ts';

export const rewardRouter = Router();

// Parent creates a reward
rewardRouter.post('/families/:familyId/rewards', (req, res) => {
  const reward = rewardService.createReward(req.params.familyId, req.body);
  res.status(201).json(reward);
});

// Parent deletes a reward
rewardRouter.delete('/families/:familyId/rewards/:rewardId', (req, res) => {
  res.json(rewardService.deleteReward(req.params.familyId, req.params.rewardId));
});

// Child requests a reward
rewardRouter.post('/families/:familyId/rewards/:rewardId/claim', (req, res) => {
  const result = rewardService.requestClaim(
    req.params.familyId,
    req.params.rewardId
  );
  res.status(201).json(result);
});

// Parent approves or rejects a child's reward request
rewardRouter.patch('/families/:familyId/reward-claims/:claimId', (req, res) => {
  const result = rewardService.decideClaim(
    req.params.familyId,
    req.params.claimId,
    req.body?.action
  );
  res.json(result);
});

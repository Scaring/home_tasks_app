/**
 * Reward module HTTP routes.
 */

import { Router } from 'express';
import { rewardService } from './reward.service.ts';

export const rewardRouter = Router();

// Parent creates a reward
rewardRouter.post('/families/:familyId/rewards', async (req, res) => {
  const reward = await rewardService.createReward(req.params.familyId, req.body);
  res.status(201).json(reward);
});

rewardRouter.post('/families/:familyId/reward-suggestions', async (req, res) => {
  res.status(201).json(await rewardService.suggestReward(req.params.familyId, req.body));
});

rewardRouter.patch('/families/:familyId/rewards/:rewardId/approve-suggestion', async (req, res) => {
  res.json(
    await rewardService.approveSuggestion(
      req.params.familyId,
      req.params.rewardId,
      req.body
    )
  );
});

// Parent deletes a reward
rewardRouter.delete('/families/:familyId/rewards/:rewardId', async (req, res) => {
  res.json(await rewardService.deleteReward(req.params.familyId, req.params.rewardId));
});

// Child requests a reward
rewardRouter.post('/families/:familyId/rewards/:rewardId/claim', async (req, res) => {
  const result = await rewardService.requestClaim(
    req.params.familyId,
    req.params.rewardId,
    req.body?.childId
  );
  res.status(201).json(result);
});

// Parent approves or rejects a child's reward request
rewardRouter.patch('/families/:familyId/reward-claims/:claimId', async (req, res) => {
  const result = await rewardService.decideClaim(
    req.params.familyId,
    req.params.claimId,
    req.body?.action
  );
  res.json(result);
});

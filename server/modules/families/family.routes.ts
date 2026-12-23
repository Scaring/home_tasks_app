/**
 * Family module HTTP routes.
 * Maps REST endpoints for families, PIN verification, dashboard loading,
 * XP conversion, and manual point awards onto `familyService`.
 */

import { Router } from 'express';
import { setActor } from '../../shared/logger/logger.ts';
import { familyService } from './family.service.ts';

export const familyRouter = Router();

// List all family groups
familyRouter.get('/families', async (_req, res) => {
  res.json(familyService.listFamilies());
});

// Create a new family group (1 or 2 parents + 1 to 6 children)
familyRouter.post('/families', async (req, res) => {
  const family = await familyService.createFamily(req.body);
  res.status(201).json(family);
});

// Verify optional Parent PIN
familyRouter.post('/families/:familyId/verify-pin', async (req, res) => {
  const result = familyService.verifyPin(req.params.familyId, req.body?.pin);
  res.json(result);
});

// Get full dashboard aggregate for a family
familyRouter.get('/families/:familyId/dashboard', async (req, res) => {
  const dashboard = await familyService.getDashboard(
    req.params.familyId,
    typeof req.query.childId === 'string' ? req.query.childId : undefined
  );
  res.json(dashboard);
});

familyRouter.post('/families/:familyId/children', async (req, res) => {
  res.status(201).json(await familyService.addChild(req.params.familyId, req.body));
});

// Update a child profile. Parent-side changes send `X-Actor: parent` plus `X-Parent-Pin`;
// anything else is treated as the child, who may only change an unlocked theme.
familyRouter.patch('/families/:familyId/children/:childId', async (req, res) => {
  const actor = familyService.resolveActor(
    req.params.familyId,
    req.get('x-actor'),
    req.get('x-parent-pin')
  );
  setActor(actor);
  res.json(
    await familyService.updateChild(req.params.familyId, req.params.childId, req.body ?? {}, actor)
  );
});

familyRouter.delete('/families/:familyId/children/:childId', async (req, res) => {
  res.json(await familyService.removeChild(req.params.familyId, req.params.childId));
});

// Child spends balance points to purchase experience points
familyRouter.post('/families/:familyId/children/:childId/level-up', async (req, res) => {
  const result = await familyService.spendPointsForExperience(
    req.params.familyId,
    req.params.childId,
    req.body?.points
  );
  res.json(result);
});

// Parent manually awards bonus points to the child
familyRouter.post('/families/:familyId/children/:childId/points/award', async (req, res) => {
  const result = await familyService.awardPoints(
    req.params.familyId,
    req.params.childId,
    req.body?.points
  );
  res.json(result);
});

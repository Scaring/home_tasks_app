/**
 * Family module HTTP routes.
 * Maps REST endpoints for families, PIN verification, dashboard loading,
 * XP conversion, and manual point awards onto `familyService`.
 */

import { Router } from 'express';
import { familyService } from './family.service.ts';

export const familyRouter = Router();

// List all family groups
familyRouter.get('/families', async (_req, res) => {
  res.json(familyService.listFamilies());
});

// Create a new family group (1 or 2 parents + 1 child)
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
  const dashboard = await familyService.getDashboard(req.params.familyId);
  res.json(dashboard);
});

// Child spends balance points to purchase experience points
familyRouter.post('/families/:familyId/level-up', async (req, res) => {
  const result = await familyService.spendPointsForExperience(
    req.params.familyId,
    req.body?.points
  );
  res.json(result);
});

// Parent manually awards bonus points to the child
familyRouter.post('/families/:familyId/points/award', async (req, res) => {
  const result = await familyService.awardPoints(req.params.familyId, req.body?.points);
  res.json(result);
});

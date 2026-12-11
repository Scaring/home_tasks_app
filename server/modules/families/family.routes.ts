/**
 * Family module HTTP routes.
 * Maps REST endpoints for families, PIN verification, dashboard loading,
 * XP conversion, and manual point awards onto `familyService`.
 */

import { Router } from 'express';
import { familyService } from './family.service.ts';

export const familyRouter = Router();

// List all family groups
familyRouter.get('/families', (_req, res) => {
  res.json(familyService.listFamilies());
});

// Create a new family group (1 or 2 parents + 1 child)
familyRouter.post('/families', (req, res) => {
  const family = familyService.createFamily(req.body);
  res.status(201).json(family);
});

// Verify optional Parent PIN
familyRouter.post('/families/:familyId/verify-pin', (req, res) => {
  const result = familyService.verifyPin(req.params.familyId, req.body?.pin);
  res.json(result);
});

// Get full dashboard aggregate for a family
familyRouter.get('/families/:familyId/dashboard', (req, res) => {
  const dashboard = familyService.getDashboard(req.params.familyId);
  res.json(dashboard);
});

// Child spends balance points to purchase experience points
familyRouter.post('/families/:familyId/level-up', (req, res) => {
  const result = familyService.spendPointsForExperience(
    req.params.familyId,
    req.body?.points
  );
  res.json(result);
});

// Parent manually awards bonus points to the child
familyRouter.post('/families/:familyId/points/award', (req, res) => {
  const result = familyService.awardPoints(req.params.familyId, req.body?.points);
  res.json(result);
});

/**
 * Family module HTTP routes.
 * Maps REST endpoints for families, PIN verification, dashboard loading,
 * XP conversion, and manual point awards onto `familyService`.
 */

import { Router } from 'express';
import {
  getClientIp,
  requireAuth,
  requireFamilyMember,
  requireParent,
} from '../auth/auth.middleware.ts';
import { authService } from '../auth/auth.service.ts';
import { familyService, sanitizeFamily } from './family.service.ts';

export const familyRouter = Router();

// List only the authenticated member's own family
familyRouter.get('/families', requireAuth, (req, res) => {
  res.json([sanitizeFamily(req.auth!.family)]);
});

// Verify optional Parent PIN (legacy alias -> hashed verification)
familyRouter.post(
  '/families/:familyId/verify-pin',
  requireAuth,
  requireFamilyMember,
  requireParent,
  async (req, res) => {
    const result = await authService.verifyParentPin(
      req.auth!.family,
      req.body?.pin,
      getClientIp(req),
      req.auth!.member._id
    );
    res.json(result);
  }
);

// Get full dashboard aggregate for a family
familyRouter.get(
  '/families/:familyId/dashboard',
  requireAuth,
  requireFamilyMember,
  async (req, res) => {
    const dashboard = await familyService.getDashboard(req.auth!.family._id);
    res.json(dashboard);
  }
);

// Child spends balance points to purchase experience points
familyRouter.post(
  '/families/:familyId/level-up',
  requireAuth,
  requireFamilyMember,
  async (req, res) => {
    const result = await familyService.spendPointsForExperience(
      req.auth!.family._id,
      req.body?.points
    );
    res.json(result);
  }
);

// Parent manually awards bonus points to the child
familyRouter.post(
  '/families/:familyId/points/award',
  requireAuth,
  requireFamilyMember,
  requireParent,
  async (req, res) => {
    const result = await familyService.awardPoints(
      req.auth!.family._id,
      req.body?.points
    );
    res.json(result);
  }
);

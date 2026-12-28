/**
 * Family module HTTP routes.
 * Maps REST endpoints for families, child profiles, dashboard loading,
 * XP conversion, and manual point awards. Families are created by
 * `POST /auth/register`.
 */

import { Router, type RequestHandler } from 'express';
import { HttpError } from '../../shared/errors.ts';
import {
  getClientIp,
  requireAuth,
  requireFamilyMember,
  requireParent,
  scopeChildId,
} from '../auth/auth.middleware.ts';
import { authService } from '../auth/auth.service.ts';
import { familyService, sanitizeFamily, type ChildUpdateActor } from './family.service.ts';

export const familyRouter = Router();

const member: RequestHandler[] = [requireAuth, requireFamilyMember];
const parent: RequestHandler[] = [...member, requireParent];

// List only the authenticated member's own family
familyRouter.get('/families', requireAuth, (req, res) => {
  res.json([sanitizeFamily(req.auth!.family)]);
});

// Verify optional Parent PIN (legacy alias -> hashed verification)
familyRouter.post('/families/:familyId/verify-pin', ...parent, async (req, res) => {
  const result = await authService.verifyParentPin(
    req.auth!.family,
    req.body?.pin,
    getClientIp(req),
    req.auth!.member._id
  );
  res.json(result);
});

// Get full dashboard aggregate for a family. A child always gets their own view.
familyRouter.get('/families/:familyId/dashboard', ...member, async (req, res) => {
  const { family, member: viewer } = req.auth!;
  const requested = typeof req.query.childId === 'string' ? req.query.childId : undefined;
  const childId = viewer.role === 'child' ? viewer._id : requested;
  res.json(await familyService.getDashboard(family._id, childId));
});

familyRouter.post('/families/:familyId/children', ...parent, async (req, res) => {
  res.status(201).json(await familyService.addChild(req.auth!.family._id, req.body ?? {}));
});

// Update a child profile. Parent-side changes send `X-Actor: parent` plus `X-Parent-Pin`
// and need a parent session; anything else may only change an unlocked theme.
familyRouter.patch('/families/:familyId/children/:childId', ...member, async (req, res) => {
  const { family, member: caller } = req.auth!;
  const childId = scopeChildId(req, String(req.params.childId))!;

  let actor: ChildUpdateActor = 'child';
  if (caller.role === 'parent' && req.get('x-actor') === 'parent') {
    const { valid } = await authService.verifyParentPin(
      family,
      req.get('x-parent-pin'),
      getClientIp(req),
      caller._id
    );
    if (!valid) throw new HttpError(403, 'Parent PIN is incorrect.');
    actor = 'parent';
  }
  res.json(await familyService.updateChild(family._id, childId, req.body ?? {}, actor));
});

familyRouter.delete('/families/:familyId/children/:childId', ...parent, async (req, res) => {
  res.json(await familyService.removeChild(req.auth!.family._id, String(req.params.childId)));
});

// Child spends balance points to purchase experience points
familyRouter.post('/families/:familyId/children/:childId/level-up', ...member, async (req, res) => {
  const result = await familyService.spendPointsForExperience(
    req.auth!.family._id,
    scopeChildId(req, String(req.params.childId)),
    req.body?.points
  );
  res.json(result);
});

// Parent manually awards bonus points to the child
familyRouter.post('/families/:familyId/children/:childId/points/award', ...parent, async (req, res) => {
  const result = await familyService.awardPoints(
    req.auth!.family._id,
    String(req.params.childId),
    req.body?.points
  );
  res.json(result);
});

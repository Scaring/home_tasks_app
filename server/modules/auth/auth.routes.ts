/**
 * Auth & Registration HTTP routes.
 */

import { Router } from 'express';
import {
  getClientIp,
  requireAuth,
  requireFamilyMember,
  requireParent,
} from './auth.middleware.ts';
import { authService } from './auth.service.ts';
import { clearAuthCookie, setAuthCookie } from './jwt.ts';

export const authRouter = Router();

// Register parent + family + first child (triggers email verification)
authRouter.post('/auth/register', async (req, res) => {
  const result = await authService.register(req.body ?? {});
  res.status(201).json(result);
});

// Verify registering parent's email address
authRouter.post('/auth/verify-email', async (req, res) => {
  const { token, auth } = await authService.verifyEmail(req.body?.token);
  setAuthCookie(res, token);
  res.json(auth);
});

authRouter.get('/auth/verify-email', async (req, res) => {
  const { token, auth } = await authService.verifyEmail(req.query.token);
  setAuthCookie(res, token);
  res.json(auth);
});

// Parent login (email + password)
authRouter.post('/auth/login', async (req, res) => {
  const { token, auth } = await authService.loginParent(
    req.body?.email,
    req.body?.password,
    getClientIp(req)
  );
  setAuthCookie(res, token);
  res.json(auth);
});

// Child login (phone number + 6-digit PIN; sets PIN on first login)
authRouter.post('/auth/child-login', async (req, res) => {
  const { token, auth, pinInitialized } = await authService.loginChild(
    req.body?.phoneNumber,
    req.body?.pin,
    getClientIp(req)
  );
  setAuthCookie(res, token);
  res.json({ ...auth, pinInitialized });
});

// Logout (revokes current member's tokens via tokenVersion increment)
authRouter.post('/auth/logout', requireAuth, async (req, res) => {
  await authService.logout(req.auth!.member);
  clearAuthCookie(res);
  res.json({ ok: true });
});

// Get currently authenticated member + family
authRouter.get('/auth/me', requireAuth, (req, res) => {
  res.json(authService.getMe(req.auth!.family, req.auth!.member));
});

// Second parent accepts a single-use invite code and sets their password
authRouter.post('/auth/invites/accept', async (req, res) => {
  const { token, auth } = await authService.acceptInvite(
    req.body ?? {},
    getClientIp(req)
  );
  setAuthCookie(res, token);
  res.status(201).json(auth);
});

// Create second-parent invite (parent only)
authRouter.post(
  '/families/:familyId/invites',
  requireAuth,
  requireFamilyMember,
  requireParent,
  async (req, res) => {
    const invite = await authService.createInvite(
      req.auth!.family,
      req.auth!.member._id,
      req.body
    );
    res.status(201).json(invite);
  }
);

// Set or reset a child's 6-digit PIN (parent only)
authRouter.post(
  '/families/:familyId/members/:memberId/pin',
  requireAuth,
  requireFamilyMember,
  requireParent,
  async (req, res) => {
    const result = await authService.setChildPin(
      req.auth!.family,
      String(req.params.memberId),
      req.body?.pin
    );
    res.json(result);
  }
);

// Verify hashed Parent PIN (parent only)
authRouter.post(
  '/families/:familyId/parent-pin/verify',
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

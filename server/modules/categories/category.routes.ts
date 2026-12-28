/**
 * Category module HTTP routes.
 */

import { Router } from 'express';
import {
  requireAuth,
  requireFamilyMember,
  requireParent,
} from '../auth/auth.middleware.ts';
import { categoryService } from './category.service.ts';

export const categoryRouter = Router();

// Parent creates a custom task category
categoryRouter.post(
  '/families/:familyId/categories',
  requireAuth,
  requireFamilyMember,
  requireParent,
  async (req, res) => {
    const category = await categoryService.createCategory(
      req.auth!.family._id,
      req.body
    );
    res.status(201).json(category);
  }
);

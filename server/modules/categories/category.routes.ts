/**
 * Category module HTTP routes.
 */

import { Router } from 'express';
import { categoryService } from './category.service.ts';

export const categoryRouter = Router();

// Parent creates a custom task category
categoryRouter.post('/families/:familyId/categories', async (req, res) => {
  const category = await categoryService.createCategory(req.params.familyId, req.body);
  res.status(201).json(category);
});

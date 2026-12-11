/**
 * Category module HTTP routes.
 */

import { Router } from 'express';
import { categoryService } from './category.service.ts';

export const categoryRouter = Router();

// Parent creates a custom task category
categoryRouter.post('/families/:familyId/categories', (req, res) => {
  const category = categoryService.createCategory(req.params.familyId, req.body);
  res.status(201).json(category);
});

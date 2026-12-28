/**
 * Root API router for the Modular Monolith backend.
 * Mounts each independent domain module (`auth`, `families`, `categories`, `tasks`, `rewards`)
 * and attaches centralized `HttpError` handling.
 */

import { Router, type NextFunction, type Request, type Response } from 'express';
import { authRouter } from '../modules/auth/auth.routes.ts';
import { familyRouter } from '../modules/families/family.routes.ts';
import { categoryRouter } from '../modules/categories/category.routes.ts';
import { taskRouter } from '../modules/tasks/task.routes.ts';
import { rewardRouter } from '../modules/rewards/reward.routes.ts';
import { HttpError } from '../shared/errors.ts';

export const apiRouter = Router();

// Mount domain module routers
apiRouter.use(authRouter);
apiRouter.use(familyRouter);
apiRouter.use(categoryRouter);
apiRouter.use(taskRouter);
apiRouter.use(rewardRouter);

// Centralized API error handler converting domain HttpErrors to JSON responses
apiRouter.use(
  (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    console.error('Unhandled API error:', err instanceof Error ? err.message : 'Unknown error');
    res.status(500).json({ error: 'Internal server error.' });
  }
);

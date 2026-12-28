/**
 * Root API router for the Modular Monolith backend.
 * Mounts each independent domain module (`auth`, `families`, `categories`, `tasks`, `rewards`)
 * and attaches request logging, the `/api` 404 handler and error handling.
 */

import express, { Router } from 'express';
import { authRouter } from '../modules/auth/auth.routes.ts';
import { familyRouter } from '../modules/families/family.routes.ts';
import { categoryRouter } from '../modules/categories/category.routes.ts';
import { taskRouter } from '../modules/tasks/task.routes.ts';
import { rewardRouter } from '../modules/rewards/reward.routes.ts';
import { logsRouter } from '../modules/logs/logs.routes.ts';
import { apiErrorHandler, apiNotFound, logRequestBody } from '../shared/logger/errorHandler.ts';

export const apiRouter = Router();

// Parsed here so that parse errors reach the error handler below.
apiRouter.use(express.json());
apiRouter.use(logRequestBody);

// Mount domain module routers
apiRouter.use(authRouter);
apiRouter.use(familyRouter);
apiRouter.use(categoryRouter);
apiRouter.use(taskRouter);
apiRouter.use(rewardRouter);
apiRouter.use(logsRouter);

apiRouter.use(apiNotFound);
apiRouter.use(apiErrorHandler);

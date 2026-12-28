/**
 * Task module HTTP routes.
 * Exposes CRUD, suggestion, status transition, and parent confirmation endpoints.
 */

import { Router } from 'express';
import {
  requireAuth,
  requireFamilyMember,
  requireParent,
  scopeChildId,
} from '../auth/auth.middleware.ts';
import { taskService } from './task.service.ts';

export const taskRouter = Router();

// Parent creates a task
taskRouter.post(
  '/families/:familyId/tasks',
  requireAuth,
  requireFamilyMember,
  requireParent,
  async (req, res) => {
    const task = await taskService.createTask(req.auth!.family._id, req.body);
    res.status(201).json(task);
  }
);

// Child suggests an extra task for parent approval
taskRouter.post(
  '/families/:familyId/tasks/suggest',
  requireAuth,
  requireFamilyMember,
  async (req, res) => {
    const suggestion = await taskService.suggestTask(req.auth!.family._id, {
      ...req.body,
      childId: scopeChildId(req, req.body?.childId),
    });
    res.status(201).json(suggestion);
  }
);

// Parent approves and estimates a child's suggested task
taskRouter.patch(
  '/families/:familyId/tasks/:taskId/approve-suggestion',
  requireAuth,
  requireFamilyMember,
  requireParent,
  async (req, res) => {
    const task = await taskService.approveSuggestion(
      req.auth!.family._id,
      String(req.params.taskId),
      req.body
    );
    res.json(task);
  }
);

// Move task between backlog, in_progress, done
taskRouter.patch(
  '/families/:familyId/tasks/:taskId/status',
  requireAuth,
  requireFamilyMember,
  async (req, res) => {
    const task = await taskService.updateStatus(
      req.auth!.family._id,
      String(req.params.taskId),
      req.body?.status,
      req.auth!.member.role === 'child' ? req.auth!.member._id : undefined
    );
    res.json(task);
  }
);

// Parent confirms a Done task (awards points + bonuses + XP) or sends it back
taskRouter.patch(
  '/families/:familyId/tasks/:taskId/confirm',
  requireAuth,
  requireFamilyMember,
  requireParent,
  async (req, res) => {
    const result = await taskService.confirmTask(
      req.auth!.family._id,
      String(req.params.taskId),
      req.body?.action
    );
    res.json(result);
  }
);

// Delete a task or decline a suggestion (parent only)
taskRouter.delete(
  '/families/:familyId/tasks/:taskId',
  requireAuth,
  requireFamilyMember,
  requireParent,
  async (req, res) => {
    const scope = req.body?.scope ?? req.query.scope;
    res.json(
      await taskService.deleteTask(
        req.auth!.family._id,
        String(req.params.taskId),
        typeof scope === 'string' ? scope : 'child'
      )
    );
  }
);

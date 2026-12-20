/**
 * Task module HTTP routes.
 * Exposes CRUD, suggestion, status transition, and parent confirmation endpoints.
 */

import { Router } from 'express';
import { taskService } from './task.service.ts';

export const taskRouter = Router();

// Parent creates a task
taskRouter.post('/families/:familyId/tasks', async (req, res) => {
  const task = await taskService.createTask(req.params.familyId, req.body);
  res.status(201).json(task);
});

// Child suggests an extra task for parent approval
taskRouter.post('/families/:familyId/tasks/suggest', async (req, res) => {
  const suggestion = await taskService.suggestTask(req.params.familyId, req.body);
  res.status(201).json(suggestion);
});

// Parent approves and estimates a child's suggested task
taskRouter.patch('/families/:familyId/tasks/:taskId/approve-suggestion', async (req, res) => {
  const task = await taskService.approveSuggestion(
    req.params.familyId,
    req.params.taskId,
    req.body
  );
  res.json(task);
});

// Move task between backlog, in_progress, done
taskRouter.patch('/families/:familyId/tasks/:taskId/status', async (req, res) => {
  const task = await taskService.updateStatus(
    req.params.familyId,
    req.params.taskId,
    req.body?.status
  );
  res.json(task);
});

// Parent confirms a Done task (awards points + bonuses + XP) or sends it back
taskRouter.patch('/families/:familyId/tasks/:taskId/confirm', async (req, res) => {
  const result = await taskService.confirmTask(
    req.params.familyId,
    req.params.taskId,
    req.body?.action
  );
  res.json(result);
});

// Delete a task or decline a suggestion
taskRouter.delete('/families/:familyId/tasks/:taskId', async (req, res) => {
  const scope = req.body?.scope ?? req.query.scope;
  res.json(await taskService.deleteTask(
    req.params.familyId,
    req.params.taskId,
    typeof scope === 'string' ? scope : 'child'
  ));
});

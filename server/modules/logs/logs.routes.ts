/**
 * Log module HTTP routes: browser errors and warnings. Set `LOG_CLIENT_ENDPOINT=off` to disable.
 */

import { Router } from 'express';
import { logsService } from './logs.service.ts';

export const logsRouter = Router();

if (process.env.LOG_CLIENT_ENDPOINT !== 'off') {
  logsRouter.post('/client-logs', (req, res) => {
    res.json(logsService.record(req.ip ?? 'unknown', req.body));
  });
}

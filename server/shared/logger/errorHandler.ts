/**
 * Request body logging, the `/api` 404 handler and the central API error handler.
 */

import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../errors.ts';
import { createLogger, requestStorage } from './logger.ts';
import { redact } from './redact.ts';
import { describeRoute } from './requestContext.ts';

const log = createLogger('api');
const MAX_BODY_LENGTH = 2048;

/** Bodies are logged at `trace` only, redacted and truncated. */
export function logRequestBody(req: Request, _res: Response, next: NextFunction): void {
  if (req.body !== undefined && log.isLevelEnabled('trace')) {
    const body = JSON.stringify(redact(req.body)).slice(0, MAX_BODY_LENGTH);
    log.trace({ event: 'request.body', body }, 'request.body');
  }
  next();
}

/** Field names and types of the request body, never the values. */
function inputShape(body: unknown): Record<string, string> | undefined {
  if (!body || typeof body !== 'object') return undefined;
  return Object.fromEntries(
    Object.entries(body)
      .slice(0, 30)
      .map(([key, value]) => [
        key.slice(0, 40),
        Array.isArray(value)
          ? `array(${value.length})`
          : typeof value === 'string'
            ? `string(${value.length})`
            : value === null
              ? 'null'
              : typeof value,
      ])
  );
}

export function apiNotFound(req: Request, res: Response): void {
  log.warn(
    { event: 'route.not_found', method: req.method, path: req.originalUrl.split('?')[0] },
    'route.not_found'
  );
  res.status(404).json({ error: 'Not found.' });
}

export function apiErrorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  const reqId = requestStorage.getStore()?.reqId;
  const { path, params } = describeRoute(req);
  const bodyChildId = (req.body as { childId?: unknown } | undefined)?.childId;
  const context = {
    route: `${req.method} ${path}`,
    familyId: params.familyId,
    childId: params.childId ?? (typeof bodyChildId === 'string' ? bodyChildId : undefined),
    input: inputShape(req.body),
  };

  // Errors raised by `express.json()`. Their message can quote the body, so it is not logged.
  const parserError = err as { type?: unknown; status?: unknown };
  if (
    typeof parserError?.type === 'string' &&
    typeof parserError.status === 'number' &&
    parserError.status < 500
  ) {
    const message = 'Invalid request body.';
    log.warn(
      { event: 'request.invalid_body', status: parserError.status, reason: parserError.type, ...context },
      message
    );
    res.status(parserError.status).json({ error: message });
    return;
  }

  if (err instanceof HttpError && err.status < 500) {
    log.warn({ event: 'request.rejected', status: err.status, ...context }, err.message);
    res.status(err.status).json({ error: err.message });
    return;
  }

  const status = err instanceof HttpError ? err.status : 500;
  log.error(
    { event: 'request.failed', status, errorId: reqId, err, ...context },
    'request.failed'
  );
  res.status(status).json({
    error: err instanceof HttpError ? err.message : 'Internal server error.',
    requestId: reqId,
  });
}

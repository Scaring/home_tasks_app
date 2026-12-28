/**
 * Assigns a request ID, exposes it through AsyncLocalStorage and writes one
 * `request` line per API call.
 */

import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { createLogger, requestStorage, type RequestContext } from './logger.ts';

const log = createLogger('http');
const VALID_REQUEST_ID = /^[A-Za-z0-9-]{1,64}$/;

export function isValidRequestId(value: unknown): value is string {
  return typeof value === 'string' && VALID_REQUEST_ID.test(value);
}

/**
 * Route template plus the actual ids. Derived from the URL because Express
 * restores `req.params` once an error leaves the matched router.
 */
export function describeRoute(req: Request): {
  path: string;
  params: Record<string, string>;
} {
  const actual = req.originalUrl.split('?')[0];
  const template = req.route?.path ? `/api${req.route.path}` : actual;
  const actualParts = actual.split('/');
  const params: Record<string, string> = {};
  template.split('/').forEach((part, index) => {
    if (part.startsWith(':') && actualParts[index]) {
      params[part.slice(1)] = actualParts[index];
    }
  });
  return { path: template, params };
}

export function requestContext(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.get('x-request-id');
  const context: RequestContext = {
    reqId: isValidRequestId(incoming) ? incoming : crypto.randomUUID(),
    actor: 'anon',
  };
  res.setHeader('X-Request-Id', context.reqId);

  // Static files and SPA pages are not logged.
  if (req.path === '/api' || req.path.startsWith('/api/')) {
    const startedAt = process.hrtime.bigint();
    let logged = false;
    const writeLine = () => {
      if (logged) return;
      logged = true;

      const { path, params } = describeRoute(req);
      const childId = params.childId ?? req.query.childId;
      const status = res.statusCode;
      const level = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info';
      log[level](
        {
          event: 'request',
          reqId: context.reqId,
          method: req.method,
          path,
          params,
          status,
          durationMs: Math.round(Number(process.hrtime.bigint() - startedAt) / 1e6),
          familyId: params.familyId,
          childId: typeof childId === 'string' ? childId : undefined,
          actor: context.actor,
          aborted: res.writableFinished ? undefined : true,
        },
        'request'
      );
    };
    res.on('finish', writeLine);
    res.on('close', writeLine);
  }

  requestStorage.run(context, next);
}

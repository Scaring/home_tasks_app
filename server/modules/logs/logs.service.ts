/**
 * Validates browser log batches, rate limits them per IP and writes them to the
 * server log with `scope: 'client'`.
 */

import { HttpError } from '../../shared/errors.ts';
import { createLogger } from '../../shared/logger/logger.ts';
import { isValidRequestId } from '../../shared/logger/requestContext.ts';

const log = createLogger('client');

const MAX_ENTRIES = 20;
const MAX_MESSAGE = 500;
const MAX_DATA_BYTES = 2048;
const MAX_REQUESTS_PER_MINUTE = 60;
const WINDOW_MS = 60_000;

const LEVELS = ['debug', 'info', 'warn', 'error'] as const;
type ClientLevel = (typeof LEVELS)[number];

const FIELD_LIMITS = { event: 100, message: MAX_MESSAGE, route: 300, userAgent: 300, timestamp: 40 };

const requestsByIp = new Map<string, { count: number; resetAt: number }>();

function assertWithinRateLimit(ip: string): void {
  const now = Date.now();
  for (const [key, window] of requestsByIp) {
    if (window.resetAt <= now) requestsByIp.delete(key);
  }
  const window = requestsByIp.get(ip) ?? { count: 0, resetAt: now + WINDOW_MS };
  window.count += 1;
  requestsByIp.set(ip, window);
  if (window.count > MAX_REQUESTS_PER_MINUTE) {
    throw new HttpError(429, 'Too many log requests.');
  }
}

function parseEntry(raw: unknown) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new HttpError(400, 'Each log entry must be an object.');
  }
  const entry = raw as Record<string, unknown>;

  if (!LEVELS.includes(entry.level as ClientLevel)) {
    throw new HttpError(400, 'Invalid log level.');
  }
  if (typeof entry.event !== 'string' || !entry.event) {
    throw new HttpError(400, 'Log event is required.');
  }
  for (const [field, limit] of Object.entries(FIELD_LIMITS)) {
    const value = entry[field];
    if (value !== undefined && (typeof value !== 'string' || value.length > limit)) {
      throw new HttpError(400, `Invalid log field: ${field}.`);
    }
  }
  if (
    entry.data !== undefined &&
    Buffer.byteLength(JSON.stringify(entry.data)) > MAX_DATA_BYTES
  ) {
    throw new HttpError(400, 'Log data is too large.');
  }

  return entry as {
    level: ClientLevel;
    event: string;
    message?: string;
    route?: string;
    reqId?: unknown;
    userAgent?: string;
    timestamp?: string;
    data?: unknown;
  };
}

export const logsService = {
  record(ip: string, body: unknown): { accepted: number } {
    assertWithinRateLimit(ip);
    if (!Array.isArray(body) || body.length > MAX_ENTRIES) {
      throw new HttpError(400, `Expected an array of at most ${MAX_ENTRIES} log entries.`);
    }
    // Validate the whole batch before writing any of it.
    for (const entry of body.map(parseEntry)) {
      log[entry.level](
        {
          source: 'browser',
          event: entry.event,
          route: entry.route,
          // The failed request's ID, so one search finds both sides.
          ...(isValidRequestId(entry.reqId) ? { reqId: entry.reqId } : {}),
          userAgent: entry.userAgent,
          clientTime: entry.timestamp,
          data: entry.data,
        },
        entry.message || entry.event
      );
    }
    return { accepted: body.length };
  },
};

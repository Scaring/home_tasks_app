/**
 * Server logger (pino). Writes to stdout (`pretty` or `json`) and to a daily
 * JSON-lines file in `LOG_DIR`. Every object is redacted before it is written.
 */

import 'dotenv/config';
import { AsyncLocalStorage } from 'node:async_hooks';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import pino, { type Level, type Logger } from 'pino';
import { redact, redactText } from './redact.ts';

export type Actor = 'parent' | 'child' | 'anon';

export interface RequestContext {
  reqId: string;
  actor: Actor;
}

export const requestStorage = new AsyncLocalStorage<RequestContext>();

const LEVELS: Level[] = ['fatal', 'error', 'warn', 'info', 'debug', 'trace'];

const requestedLevel = process.env.LOG_LEVEL?.toLowerCase() as Level;
const level: Level = LEVELS.includes(requestedLevel) ? requestedLevel : 'info';
const format =
  process.env.LOG_FORMAT ?? (process.env.NODE_ENV === 'production' ? 'json' : 'pretty');
const logDir = path.resolve(process.env.LOG_DIR || 'logs');
const retention = Number(process.env.LOG_RETENTION_DAYS);
const retentionDays = Number.isInteger(retention) && retention > 0 ? retention : 7;

function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Deletes `app-YYYY-MM-DD.log` files older than the retention window. */
function removeOldLogs(): void {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - retentionDays);
  const cutoffKey = dateKey(cutoff);
  for (const file of fs.readdirSync(logDir)) {
    const match = /^app-(\d{4}-\d{2}-\d{2})\.log$/.exec(file);
    if (match && match[1] < cutoffKey) fs.rmSync(path.join(logDir, file), { force: true });
  }
}

/** One file per local day. Synchronous, so `fatal` lines survive `process.exit`. */
function dailyFileStream(): { write(line: string): void } {
  let currentDay = '';
  let file = '';

  function rollIfNeeded(): void {
    const today = dateKey(new Date());
    if (today === currentDay) return;
    currentDay = today;
    file = path.join(logDir, `app-${today}.log`);
    fs.mkdirSync(logDir, { recursive: true });
    removeOldLogs();
  }

  // Apply retention on startup, not only on the first write.
  rollIfNeeded();

  return {
    write(line: string): void {
      try {
        rollIfNeeded();
        fs.appendFileSync(file, line);
      } catch (err) {
        process.stderr.write(`Could not write log file: ${String(err)}\n`);
      }
    },
  };
}

/** `pino-pretty` is a dev dependency, so fall back to JSON when it is not installed. */
function consoleStream(): { write(line: string): void } {
  if (format !== 'pretty') return process.stdout;
  try {
    const pretty = createRequire(import.meta.url)('pino-pretty');
    return pretty({ sync: true, translateTime: 'SYS:HH:MM:ss', ignore: 'pid,hostname' });
  } catch {
    return process.stdout;
  }
}

export const logger: Logger = pino(
  {
    level,
    base: undefined,
    timestamp: pino.stdTimeFunctions.isoTime,
    // `redact()` already serializes errors; pino's default would overwrite `type`.
    serializers: { err: (err: unknown) => err },
    mixin: () => {
      const context = requestStorage.getStore();
      return context ? { reqId: context.reqId } : {};
    },
    formatters: {
      level: (label) => ({ level: label }),
      log: (object) => redact(object),
    },
    hooks: {
      // `formatters.log` does not see the message string.
      logMethod(args, method) {
        const safe = args.map((arg) => (typeof arg === 'string' ? redactText(arg) : arg));
        method.apply(this, safe as Parameters<typeof method>);
      },
    },
  },
  pino.multistream([
    { level: 'trace', stream: consoleStream() },
    { level: 'trace', stream: dailyFileStream() },
  ])
);

/** Child logger with a `scope` field. Picks up the request ID automatically. */
export function createLogger(scope: string): Logger {
  return logger.child({ scope });
}

/** Root logger; inside a request every line carries that request's `reqId`. */
export function getLogger(): Logger {
  return logger;
}

/** Records who is calling, for the request log line. */
export function setActor(actor: Actor): void {
  const context = requestStorage.getStore();
  if (context) context.actor = actor;
}

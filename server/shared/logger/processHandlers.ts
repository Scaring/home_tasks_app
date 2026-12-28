/**
 * Logs crashes before exiting. Import this first so that errors thrown while
 * other modules load (e.g. missing database config) are captured too.
 */

import { createLogger } from './logger.ts';

const log = createLogger('process');

function crash(event: string, err: unknown): void {
  log.fatal({ event, err }, event);
  process.exit(1);
}

process.on('uncaughtException', (err) => crash('process.uncaught_exception', err));
process.on('unhandledRejection', (reason) => crash('process.unhandled_rejection', reason));

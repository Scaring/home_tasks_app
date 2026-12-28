/**
 * One-line records of domain state changes. Pass ids only: titles and other free
 * text go in `detail`, which is written at `debug`.
 */

import { createLogger } from './logger.ts';

const log = createLogger('domain');

export function logEvent(
  event: string,
  fields: Record<string, unknown>,
  detail?: { title: string }
): void {
  log.info({ event, ...fields }, event);
  if (detail) log.debug({ event: `${event}.detail`, ...fields, ...detail }, `${event}.detail`);
}

export function logDebugEvent(event: string, fields: Record<string, unknown>): void {
  log.debug({ event, ...fields }, event);
}

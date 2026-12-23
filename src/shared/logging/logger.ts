/**
 * Browser logger. Keeps the last 200 entries for the debug panel and sends
 * errors and warnings to `POST /api/client-logs`. Never pass PINs or request
 * bodies to it; `redact()` is a second line of defence only.
 */

import { redact, redactText } from '../../../shared/redact';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  level: LogLevel;
  event: string;
  message?: string;
  route: string;
  reqId?: string;
  userAgent: string;
  timestamp: string;
  data?: Record<string, unknown>;
}

const DEBUG_KEY = 'qb_debug';
const BUFFER_SIZE = 200;
const BATCH_SIZE = 20;
const QUEUE_LIMIT = 100;
const FLUSH_MS = 5000;
const MAX_DATA_BYTES = 2048;
const ENDPOINT = '/api/client-logs';

function env(): { DEV?: boolean; VITE_CLIENT_LOG_ENDPOINT?: string } {
  try {
    return { DEV: import.meta.env.DEV, VITE_CLIENT_LOG_ENDPOINT: import.meta.env.VITE_CLIENT_LOG_ENDPOINT };
  } catch {
    return {}; // Outside Vite (unit tests).
  }
}

/** Read once at load, before router redirects can drop `?debug=1`. */
function detectDebugMode(): boolean {
  try {
    if (new URLSearchParams(window.location.search).get('debug') === '1') {
      localStorage.setItem(DEBUG_KEY, '1');
      return true;
    }
    if (localStorage.getItem(DEBUG_KEY) === '1') return true;
  } catch {
    // No window or blocked storage.
  }
  return Boolean(env().DEV);
}

export const debugMode = detectDebugMode();

let entries: readonly LogEntry[] = [];
let queue: LogEntry[] = [];
let lastFailedRequestId: string | undefined;
const listeners = new Set<() => void>();

export function getEntries(): readonly LogEntry[] {
  return entries;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getLastFailedRequestId(): string | undefined {
  return lastFailedRequestId;
}

/** The server rejects oversized entries, which would lose the whole batch. */
function limitData(data: Record<string, unknown>): Record<string, unknown> {
  const json = JSON.stringify(data);
  if (new TextEncoder().encode(json).length <= MAX_DATA_BYTES) return data;
  // 600 chars stays under 2 KB even when every char is 3 bytes or escaped.
  return { truncated: json.slice(0, 600) };
}

function write(level: LogLevel, event: string, data: Record<string, unknown> = {}): void {
  const important = level === 'warn' || level === 'error';
  if (!important && !debugMode) return;

  const { message, reqId, ...rest } = redact(data);
  const entry: LogEntry = {
    level,
    event,
    message: typeof message === 'string' ? message.slice(0, 500) : undefined,
    route: typeof window === 'undefined' ? '' : window.location.pathname.slice(0, 300),
    reqId: typeof reqId === 'string' ? reqId : undefined,
    userAgent: typeof navigator === 'undefined' ? '' : redactText(navigator.userAgent).slice(0, 160),
    timestamp: new Date().toISOString(),
    data: Object.keys(rest).length > 0 ? limitData(rest) : undefined,
  };

  console[level](`[${event}]`, entry.message ?? '', entry.data ?? '');
  entries = [...entries.slice(-(BUFFER_SIZE - 1)), entry];
  listeners.forEach((listener) => listener());

  if (important) {
    if (entry.reqId) lastFailedRequestId = entry.reqId;
    queue = [...queue, entry].slice(-QUEUE_LIMIT);
  }
}

export const log = {
  debug: (event: string, data?: Record<string, unknown>) => write('debug', event, data),
  info: (event: string, data?: Record<string, unknown>) => write('info', event, data),
  warn: (event: string, data?: Record<string, unknown>) => write('warn', event, data),
  error: (event: string, data?: Record<string, unknown>) => write('error', event, data),
};

/**
 * Sends one batch. Uses `fetch`/`sendBeacon` directly, not the logged HTTP
 * client, so that a failing log upload cannot log itself.
 */
export function flush(pageHiding = false): void {
  if (queue.length === 0 || env().VITE_CLIENT_LOG_ENDPOINT === 'off') return;

  const batch = queue.slice(0, BATCH_SIZE);
  queue = queue.slice(BATCH_SIZE);
  const body = JSON.stringify(batch);

  if (
    pageHiding &&
    navigator.sendBeacon?.(ENDPOINT, new Blob([body], { type: 'application/json' }))
  ) {
    return;
  }

  fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => {
    // Server unreachable: keep the entries for the next attempt.
    queue = [...batch, ...queue].slice(-QUEUE_LIMIT);
  });
}

/** Installs uncaught error capture and periodic sending. Call once at startup. */
export function initClientLogging(): void {
  window.addEventListener('error', (event) => {
    log.error('ui.uncaught', {
      message: event.message,
      stack: event.error?.stack?.slice(0, 1200),
    });
  });
  window.addEventListener('unhandledrejection', (event) => {
    const reason: unknown = event.reason;
    log.error('ui.uncaught', {
      message: reason instanceof Error ? reason.message : String(reason),
      stack: reason instanceof Error ? reason.stack?.slice(0, 1200) : undefined,
    });
  });
  window.addEventListener('pagehide', () => flush(true));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush(true);
  });
  window.setInterval(flush, FLUSH_MS);
}

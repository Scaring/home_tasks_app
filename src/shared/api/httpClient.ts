/**
 * Shared HTTP client for frontend domain API modules.
 * Wraps `fetch` with JSON headers, network error detection, safe JSON parsing,
 * and structured server error message extraction. Every call carries an
 * `X-Request-Id` that matches the server log line.
 */

import { log } from '../logging/logger';
import { createRequestId } from '../logging/requestId';

export async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const startedAt = Date.now();
  let reqId = createRequestId();
  const logResult = (status: number, error?: string) => {
    const data = {
      method: options?.method ?? 'GET',
      path: url,
      status,
      durationMs: Date.now() - startedAt,
      reqId,
    };
    if (error === undefined) log.debug('http.ok', data);
    else if (status >= 400 && status < 500) log.warn('http.failed', { ...data, message: error });
    else log.error('http.failed', { ...data, message: error });
  };

  let res: Response;
  try {
    res = await fetch(url, {
      credentials: 'include',
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-Request-Id': reqId,
        ...(options?.headers as Record<string, string> | undefined),
      },
    });
  } catch {
    logResult(0, 'Network request failed.');
    throw new Error(
      'Cannot reach the QuestBoard server. Start it with npm run dev or npm start.'
    );
  }

  reqId = res.headers.get('X-Request-Id') ?? reqId;
  const body = await res.text();
  let data: unknown;
  if (body) {
    try {
      data = JSON.parse(body);
    } catch {
      logResult(res.status, 'Non-JSON response.');
      throw new Error(
        `The server returned a non-JSON response (HTTP ${res.status}). Check that the API server is running.`
      );
    }
  }

  if (!res.ok) {
    const message =
      data &&
      typeof data === 'object' &&
      'error' in data &&
      typeof data.error === 'string'
        ? data.error
        : `Request failed (HTTP ${res.status}).`;
    logResult(res.status, message);
    throw new Error(message);
  }

  if (data === undefined) {
    logResult(res.status, 'Empty response.');
    throw new Error(`The server returned an empty response (HTTP ${res.status}).`);
  }

  logResult(res.status);
  return data as T;
}

/**
 * Shared HTTP client for frontend domain API modules.
 * Wraps `fetch` with JSON headers, network error detection, safe JSON parsing,
 * and structured server error message extraction.
 */

export async function request<T>(url: string, options?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers as Record<string, string> | undefined),
      },
    });
  } catch {
    throw new Error(
      'Cannot reach the QuestBoard server. Start it with npm run dev or npm start.'
    );
  }

  const body = await res.text();
  let data: unknown;
  if (body) {
    try {
      data = JSON.parse(body);
    } catch {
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
    throw new Error(message);
  }

  if (data === undefined) {
    throw new Error(`The server returned an empty response (HTTP ${res.status}).`);
  }

  return data as T;
}

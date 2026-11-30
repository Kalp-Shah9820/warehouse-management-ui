import type { ErrorBody } from './types';

export const API_BASE_URL = __API_BASE_URL__;

// --- Token ---------------------------------------------------------------------

export const TOKEN_KEY = 'wms.token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token: string) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

let onSessionEnded = () => {};

/** Called when the API no longer accepts the stored token. */
export function setSessionEndedHandler(handler: () => void) {
  onSessionEnded = handler;
}

// --- Errors --------------------------------------------------------------------

/** Every failed request throws this, including when the server cannot be reached. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string[]>;

  constructor(
    /** HTTP status, or 0 if there was no response. */
    status: number,
    code: string,
    message: string,
    fields: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

async function errorFrom(response: Response): Promise<ApiError> {
  try {
    const { error } = (await response.json()) as ErrorBody;
    return new ApiError(response.status, error.code, error.message, error.fields);
  } catch {
    // Not from our API: for example an HTML error page from the hosting proxy.
    return new ApiError(
      response.status,
      'UNEXPECTED_RESPONSE',
      `The server answered with an unexpected error (${response.status}).`,
    );
  }
}

// --- Requests ------------------------------------------------------------------

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH';
  body?: unknown;
  /** Lets TanStack Query cancel a request that is no longer needed. */
  signal?: AbortSignal;
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal } = options;
  const token = getToken();

  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Token ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(API_BASE_URL + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    // A cancelled request is not a failure, so let TanStack Query handle it.
    if (signal?.aborted) throw error;
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your connection.');
  }

  if (!response.ok) {
    // Only if this token is still the current one: a slow request sent before a new login
    // must not end the new session.
    if (response.status === 401 && token && token === getToken()) {
      clearToken();
      onSessionEnded();
    }
    throw await errorFrom(response);
  }

  // 204 No Content has no body to parse.
  return (response.status === 204 ? undefined : await response.json()) as T;
}

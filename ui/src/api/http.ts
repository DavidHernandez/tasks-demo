/** An API request that failed: an HTTP error with the API's error code, or a network failure. */
export class ApiError extends Error {
  /** HTTP status, or 0 when the server couldn't be reached. */
  readonly status: number;
  /** The `error` code of the API's response body, `network_error` or `unknown`. */
  readonly code: string;

  constructor(status: number, code: string) {
    super(`API request failed: ${status} ${code}`);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

/**
 * Calls the API with a JSON body and answers the parsed JSON response (`undefined` for 204).
 * Rejects with `ApiError` on an HTTP error or a network failure.
 */
export type HttpRequest = <T>(method: HttpMethod, path: string, body?: unknown) => Promise<T>;

export interface HttpRequestOptions {
  /** Prepended to every `/api/...` path, such as `http://localhost:3000`. Default `''`. */
  baseUrl?: string;
}

function errorCode(body: unknown): string {
  if (typeof body === 'object' && body !== null && 'error' in body) {
    const { error } = body as { error: unknown };
    if (typeof error === 'string' && error !== '') return error;
  }
  return 'unknown';
}

/** The request function of the REST API. */
export function createHttpRequest(options: HttpRequestOptions = {}): HttpRequest {
  const baseUrl = (options.baseUrl ?? '').replace(/\/+$/, '');

  return async function request<T>(method: HttpMethod, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    const init: RequestInit = { method, headers };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }

    let response: Response;
    try {
      response = await fetch(`${baseUrl}${path}`, init);
    } catch {
      throw new ApiError(0, 'network_error');
    }

    if (!response.ok) {
      const errorBody: unknown = await response.json().catch(() => null);
      throw new ApiError(response.status, errorCode(errorBody));
    }
    if (response.status === 204) return undefined as T;
    try {
      return (await response.json()) as T;
    } catch {
      throw new ApiError(response.status, 'unknown');
    }
  };
}

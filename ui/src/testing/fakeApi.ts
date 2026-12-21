import { onTestFinished, vi } from 'vitest';

/** A request the app made, as the fake API saw it. */
export interface RecordedRequest {
  method: string;
  path: string;
  /** The parsed JSON body, or `undefined` without one. */
  body: unknown;
}

export interface FakeResponse {
  status: number;
  body?: unknown;
}

/** A fixed answer, a function of the request, or `'network-error'` for a failed fetch. */
export type FakeRoute =
  FakeResponse | ((request: RecordedRequest) => FakeResponse) | 'network-error';

export interface FakeApi {
  /** Answers keyed by `METHOD /path`; can be changed during a test. */
  routes: Record<string, FakeRoute>;
  requests: RecordedRequest[];
  /** The requests made to `METHOD /path`. */
  calls(key: string): RecordedRequest[];
}

/**
 * Stubs `fetch` with a route table. A request with no route fails the test when it finishes
 * (the app would otherwise see it as a network error and carry on).
 */
export function fakeApi(routes: Record<string, FakeRoute> = {}): FakeApi {
  const api: FakeApi = {
    routes: { ...routes },
    requests: [],
    calls: (key) => api.requests.filter((request) => `${request.method} ${request.path}` === key),
  };
  const unmatched: string[] = [];

  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), 'http://localhost');
      const method = (init?.method ?? 'GET').toUpperCase();
      const request: RecordedRequest = {
        method,
        path: url.pathname,
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
      };
      api.requests.push(request);

      const key = `${method} ${url.pathname}`;
      const route = api.routes[key];
      if (route === undefined) {
        unmatched.push(key);
        throw new Error(`Unmatched request: ${key}`);
      }
      if (route === 'network-error') throw new TypeError('Failed to fetch');
      const { status, body } = typeof route === 'function' ? route(request) : route;
      return new Response(status === 204 || body === undefined ? null : JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
    }),
  );

  onTestFinished(() => {
    vi.unstubAllGlobals();
    if (unmatched.length > 0) throw new Error(`Unmatched API requests: ${unmatched.join(', ')}`);
  });
  return api;
}

import { vi } from 'vitest';
import type { TasksApi } from '../api/tasksApi';

/**
 * An in-memory `TasksApi`: the given methods (wrapped in `vi.fn`). Any other call rejects,
 * naming the method.
 */
export function memoryApi(methods: Partial<TasksApi> = {}): TasksApi {
  const implemented: Record<string, unknown> = {};
  for (const [name, method] of Object.entries(methods)) {
    implemented[name] = vi.fn(method as (...args: unknown[]) => unknown);
  }
  return new Proxy(implemented, {
    get(target, name: string) {
      if (name in target) return target[name];
      if (name === 'then') return undefined;
      return () => Promise.reject(new Error(`memoryApi: ${name} is not implemented`));
    },
  }) as unknown as TasksApi;
}

/** Stubs `fetch` so that any network request fails the test. */
export function forbidFetch() {
  const fetchMock = vi.fn(() => Promise.reject(new Error('fetch must not be called')));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

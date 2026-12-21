import { isHealthResponse, type HealthResponse } from '@tasks/shared';

export type HealthState = { kind: 'loading' } | { kind: 'up' } | { kind: 'unavailable' };

/**
 * Asks the backend for its health through the same origin (`/api` is proxied in development).
 * Any failure, including a 503 or a network error, counts as unavailable.
 */
export async function fetchHealth(fetchFn: typeof fetch = fetch): Promise<HealthState> {
  try {
    const response = await fetchFn('/api/health', { headers: { Accept: 'application/json' } });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok || !isHealthResponse(body)) return { kind: 'unavailable' };
    const health: HealthResponse = body;
    return health.status === 'ok' && health.database === 'ok'
      ? { kind: 'up' }
      : { kind: 'unavailable' };
  } catch {
    return { kind: 'unavailable' };
  }
}

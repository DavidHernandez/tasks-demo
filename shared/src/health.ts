export type HealthStatus = 'ok' | 'error';

/** Body of `GET /api/health`. */
export interface HealthResponse {
  status: HealthStatus;
  database: HealthStatus;
}

const statuses: readonly unknown[] = ['ok', 'error'] satisfies HealthStatus[];

export function isHealthResponse(value: unknown): value is HealthResponse {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return statuses.includes(record.status) && statuses.includes(record.database);
}

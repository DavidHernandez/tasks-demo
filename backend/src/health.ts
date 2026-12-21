import type { HealthResponse } from '@tasks/shared';
import { Router } from 'express';
import { sql, type Kysely } from 'kysely';
import type { Database } from './db/types.js';

export const DEFAULT_HEALTH_TIMEOUT_MS = 2000;

async function databaseIsUp(db: Kysely<Database>, timeoutMs: number): Promise<boolean> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Health check timed out')), timeoutMs);
  });
  try {
    await Promise.race([sql`select 1`.execute(db), timeout]);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export function healthRouter(db: Kysely<Database>, timeoutMs = DEFAULT_HEALTH_TIMEOUT_MS): Router {
  const router = Router();
  router.get('/health', async (_req, res) => {
    const up = await databaseIsUp(db, timeoutMs);
    const body: HealthResponse = up
      ? { status: 'ok', database: 'ok' }
      : { status: 'error', database: 'error' };
    res.status(up ? 200 : 503).json(body);
  });
  return router;
}

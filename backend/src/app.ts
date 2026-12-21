import express, { type Express } from 'express';
import type { Kysely } from 'kysely';
import type { Database } from './db/types.js';
import { healthRouter } from './health.js';
import { apiErrorHandler, apiNotFound } from './http/errors.js';
import { projectsRouter } from './projects/routes.js';
import { tasksRouter } from './tasks/routes.js';

export interface AppDependencies {
  db: Kysely<Database>;
  /** Maximum time the health check waits for the database, in milliseconds. */
  healthTimeoutMs?: number;
}

/** Builds the Express app without listening, so tests can drive it with supertest. */
export function createApp({ db, healthTimeoutMs }: AppDependencies): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', healthRouter(db, healthTimeoutMs));
  app.use('/api', projectsRouter(db));
  app.use('/api', tasksRouter(db));
  app.use('/api', apiNotFound);
  app.use(apiErrorHandler);
  return app;
}

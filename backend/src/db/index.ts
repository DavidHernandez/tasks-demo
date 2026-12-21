import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import type { Database } from './types.js';

export type * from './types.js';

// Postgres `date` (OID 1082): keep the `YYYY-MM-DD` text instead of node-pg's default of a
// JS Date at local midnight, which shifts the day in timezones west of UTC.
const DATE_OID = 1082;
const types = {
  getTypeParser: ((oid: number, format?: 'text' | 'binary') =>
    oid === DATE_OID && format !== 'binary'
      ? (value: string) => value
      : pg.types.getTypeParser(oid, format as 'text')) as typeof pg.types.getTypeParser,
};

export interface CreateDbOptions {
  /** Milliseconds to wait for a new connection before failing. */
  connectionTimeoutMillis?: number;
}

export function createDb(
  connectionString: string,
  options: CreateDbOptions = {},
): Kysely<Database> {
  const pool = new pg.Pool({
    connectionString,
    connectionTimeoutMillis: options.connectionTimeoutMillis ?? 5000,
    types,
  });
  // Without a listener, an idle client error (e.g. Postgres restarting) would crash the process.
  pool.on('error', (error) => {
    console.error('Postgres pool error:', error.message);
  });
  return new Kysely<Database>({ dialect: new PostgresDialect({ pool }) });
}

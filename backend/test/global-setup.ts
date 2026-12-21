import { createDb } from '../src/db/index.js';
import { migrateToLatest } from '../src/db/migrator.js';

/**
 * Prepares the test database before backend tests run: requires TEST_DATABASE_URL,
 * refuses to touch the development database, and applies all migrations.
 */
export default async function setup(): Promise<void> {
  const testUrl = process.env.TEST_DATABASE_URL;
  if (!testUrl) {
    throw new Error(
      'TEST_DATABASE_URL is not set. Copy .env.example to .env (or set it) before running tests.',
    );
  }
  if (testUrl === process.env.DATABASE_URL) {
    throw new Error('TEST_DATABASE_URL equals DATABASE_URL; refusing to run tests against it.');
  }

  const db = createDb(testUrl);
  try {
    await migrateToLatest(db);
  } catch (error) {
    throw new Error(
      `Could not prepare the test database at TEST_DATABASE_URL (is Postgres running? try "docker compose up -d postgres"): ${String(error)}`,
      { cause: error },
    );
  } finally {
    await db.destroy();
  }
}

import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { Kysely } from 'kysely';
import { FileMigrationProvider, Migrator, type MigrationResult } from 'kysely/migration';
import type { Database } from './types.js';

export const migrationFolder = path.join(import.meta.dirname, 'migrations');

export function createMigrator(db: Kysely<Database>): Migrator {
  return new Migrator({ db, provider: new FileMigrationProvider({ fs, path, migrationFolder }) });
}

/** Applies all pending migrations, throwing if any fails. Returns the migrations applied. */
export async function migrateToLatest(db: Kysely<Database>): Promise<MigrationResult[]> {
  const { error, results } = await createMigrator(db).migrateToLatest();
  if (error) {
    const failed = results?.find((result) => result.status === 'Error');
    const detail = failed ? ` (migration ${failed.migrationName})` : '';
    throw new Error(`Migration failed${detail}: ${String(error)}`, { cause: error });
  }
  return results ?? [];
}

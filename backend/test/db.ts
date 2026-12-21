import type { Kysely } from 'kysely';
import supertest from 'supertest';
import { afterAll } from 'vitest';
import { createApp } from '../src/app.js';
import { createDb, type Database } from '../src/db/index.js';

let shared: Kysely<Database> | undefined;

/**
 * Kysely instance on TEST_DATABASE_URL, shared by the tests of one file and destroyed
 * after them.
 */
export function testDb(): Kysely<Database> {
  if (!shared) {
    const url = process.env.TEST_DATABASE_URL;
    if (!url) throw new Error('TEST_DATABASE_URL is not set');
    const db = createDb(url);
    shared = db;
    afterAll(async () => {
      await db.destroy();
      if (shared === db) shared = undefined;
    });
  }
  return shared;
}

/** A supertest agent on the app, backed by the test database. */
export function testApi() {
  return supertest(createApp({ db: testDb() }));
}

/**
 * A random valid project key: a letter followed by four letters/digits. Keys are global and
 * test files run concurrently against one database, so every test uses fresh keys.
 */
export function uniqueKey(): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let key = letters[Math.floor(Math.random() * letters.length)]!;
  for (let i = 0; i < 4; i += 1) key += chars[Math.floor(Math.random() * chars.length)]!;
  return key;
}

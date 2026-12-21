import { ConfigError, loadConfig } from '../config.js';
import { loadDotEnv } from '../env.js';
import { createDb } from './index.js';
import { migrateToLatest } from './migrator.js';

loadDotEnv();
let config;
try {
  config = loadConfig();
} catch (error) {
  if (error instanceof ConfigError) {
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}
const db = createDb(config.databaseUrl);

try {
  const results = await migrateToLatest(db);
  if (results.length === 0) {
    console.log('No pending migrations; database is up to date.');
  } else {
    for (const result of results) console.log(`Applied migration ${result.migrationName}`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await db.destroy();
}

import { ConfigError, loadConfig } from '../config.js';
import { createDb } from '../db/index.js';
import { loadDotEnv } from '../env.js';
import { seedDev } from './seed.js';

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
  const added = await seedDev(db);
  console.log(
    added.length === 0
      ? 'Sample data is already there; nothing added.'
      : `Added sample projects: ${added.join(', ')}`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await db.destroy();
}

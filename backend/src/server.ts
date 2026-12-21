import { createApp } from './app.js';
import { ConfigError, loadConfig } from './config.js';
import { createDb } from './db/index.js';
import { loadDotEnv } from './env.js';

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
const server = createApp({ db }).listen(config.port, () => {
  console.log(`Backend listening on http://localhost:${config.port}`);
});

function shutdown(): void {
  server.close(() => {
    void db.destroy().finally(() => process.exit(0));
  });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

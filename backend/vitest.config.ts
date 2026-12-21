import { defineProject } from 'vitest/config';
import { loadDotEnv } from './src/env.js';

// Host runs read the root .env; inside Compose the container environment already has the values.
loadDotEnv();

export default defineProject({
  test: {
    name: 'backend',
    include: ['src/**/*.test.ts', 'test/**/*.test.ts'],
    environment: 'node',
    globalSetup: ['./test/global-setup.ts'],
    // These tests run against a real Postgres alongside the other packages' suites; under that
    // load the slower ones (the migration round trip, 20 concurrent creates) can pass 5s.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});

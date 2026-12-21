import { defineConfig } from 'vitest/config';

// `npm test` runs every package's Vitest project; each package has its own vitest.config.ts.
export default defineConfig({
  test: {
    projects: ['shared', 'backend', 'ui', 'frontend'],
  },
});

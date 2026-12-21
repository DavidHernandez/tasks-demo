/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig, loadEnv } from 'vite';

// The repository root holds the single .env shared with Compose and the backend.
const envDir = fileURLToPath(new URL('..', import.meta.url));
const uiSrc = (path: string) => fileURLToPath(new URL(`../ui/src/${path}`, import.meta.url));

export default defineConfig(({ mode }) => {
  // Values already in process.env (set by Compose) take precedence over .env files.
  const env = loadEnv(mode, envDir, ['VITE_', 'CHOKIDAR_']);
  const proxyTarget = env.VITE_API_PROXY_TARGET || 'http://localhost:3000';

  return {
    envDir,
    plugins: [vue()],
    resolve: {
      // The web app compiles @tasks/ui from its sources, so no ui/dist is needed for dev,
      // type checks, tests or the production build. Exact matches, so the subpaths don't
      // match the package name as a prefix.
      alias: [
        { find: /^@tasks\/ui\/style\.css$/, replacement: uiSrc('styles/index.css') },
        { find: /^@tasks\/ui\/testing$/, replacement: uiSrc('testing/index.ts') },
        { find: /^@tasks\/ui$/, replacement: uiSrc('index.ts') },
      ],
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': { target: proxyTarget, changeOrigin: true },
      },
      watch: { usePolling: env.CHOKIDAR_USEPOLLING === 'true' },
    },
    test: {
      name: 'frontend',
      environment: 'jsdom',
      include: ['src/**/*.test.ts'],
    },
  };
});

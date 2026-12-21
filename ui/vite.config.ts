/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

// `npm run build -w ui` builds the installable package into dist/: tasks-ui.js (ES module),
// index.d.ts (one file, @tasks/shared's types inlined) and style.css. Vue and markdown-it stay
// external; @tasks/shared is bundled, so consumers never install it.
export default defineConfig({
  plugins: [
    vue(),
    dts({
      tsconfigPath: path('tsconfig.build.json'),
      bundleTypes: true,
    }),
  ],
  build: {
    lib: {
      entry: path('src/lib.ts'),
      formats: ['es'],
      fileName: () => 'tasks-ui.js',
      cssFileName: 'style',
    },
    rollupOptions: {
      external: ['vue', /^markdown-it/],
    },
    sourcemap: true,
  },
  test: {
    name: 'ui',
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
  },
});

import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  root: fileURLToPath(new URL('..', import.meta.url)),
  plugins: [vue()],
  resolve: {
    alias: {
      '@qin-ui/pro-components-core': fileURLToPath(
        new URL('../packages/core/src/index.ts', import.meta.url)
      ),
    },
  },
  server: {
    warmup: {
      clientFiles: ['e2e/fixtures/*.html', 'e2e/fixtures/*.ts'],
    },
  },
  optimizeDeps: {
    entries: ['e2e/fixtures/*.html'],
  },
});

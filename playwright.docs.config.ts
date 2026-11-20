import { defineConfig, devices } from '@playwright/test';

/** 文档 demo 冒烟：独立构建 + preview，避免污染主 E2E 的 fixture 服务 */
export default defineConfig({
  testDir: './docs/e2e',
  fullyParallel: false,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4174',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command:
      'pnpm --dir docs exec vitepress build && pnpm --dir docs exec vitepress preview --port 4174',
    url: 'http://127.0.0.1:4174/vant-pro/components/pro-form/demos/extension-containers/',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});

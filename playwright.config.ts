import { defineConfig, devices } from '@playwright/test';

/** `E2E_BROWSERS=all` 时追加 WebKit / Firefox（nightly 使用），PR 门禁仅跑 Chromium */
const allBrowsers = process.env.E2E_BROWSERS === 'all';

/** 触摸上下文专属用例：Firefox 不支持 isMobile，跨浏览器任务中排除 */
const TOUCH_SPEC = /(vant-form-popup-touch|antdv-next-mobile-popup-touch)/;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  // `E2E_LIVE=1` 时挂载实时看板；默认输出 HTML 报告
  reporter: process.env.E2E_LIVE
    ? [['list'], ['./scripts/playwright-live-reporter.mjs']]
    : [
        ['list'],
        ['html', { outputFolder: 'playwright-report', open: 'never' }],
        ['junit', { outputFile: 'test-results/e2e-junit.xml' }],
        ['json', { outputFile: 'test-results/e2e-results.json' }],
      ],
  use: {
    baseURL: 'http://127.0.0.1:5199',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: { slowMo: Number(process.env.E2E_SLOWMO) || 0 },
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    ...(allBrowsers
      ? [
          {
            name: 'webkit',
            use: { ...devices['Desktop Safari'] },
            testIgnore: TOUCH_SPEC,
          },
          {
            name: 'firefox',
            use: { ...devices['Desktop Firefox'] },
            testIgnore: TOUCH_SPEC,
          },
        ]
      : []),
  ],
  webServer: {
    command:
      'pnpm exec vite --config e2e/vite.config.ts --host 127.0.0.1 --port 5199 --strictPort',
    url: 'http://127.0.0.1:5199/e2e/fixtures/search-form-lab.html',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});

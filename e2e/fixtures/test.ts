import { test as base, expect } from '@playwright/test';

/**
 * E2E 基础测试：在 page 生命周期内收集浏览器控制台错误与未捕获异常，
 * 用例结束时统一断言，避免 Vue warning / prop 错误 / 运行时异常被“绿色”掩盖。
 */
const IGNORED_ERRORS = [
  // 浏览器/宿主在布局抖动时可能产生的噪声，不代表组件缺陷
  /ResizeObserver loop (limit exceeded|completed with undelivered notifications)/,
  // 网络 5xx 由 response 监听以带 URL 的形式记录，避免同一条错误重复出现
  /Failed to load resource: the server responded with a status of [45]\d\d/,
];

export const test = base.extend({
  page: async ({ page }, use, testInfo) => {
    const errors: string[] = [];
    const record = (message: string) => {
      if (IGNORED_ERRORS.some(pattern => pattern.test(message))) return;
      if (!errors.includes(message)) errors.push(message);
    };

    page.on('console', message => {
      if (message.type() === 'error') {
        record(`[console.error] ${message.text()}`);
      }
    });
    page.on('pageerror', error => {
      record(`[pageerror] ${error.message}`);
    });
    page.on('response', response => {
      if (response.status() >= 400) {
        record(`[http ${response.status()}] ${response.url()}`);
      }
    });

    await use(page);

    if (errors.length) {
      await testInfo.attach('console-errors', {
        body: errors.join('\n'),
        contentType: 'text/plain',
      });
      expect(errors, errors.join('\n')).toEqual([]);
    }
  },
});

export { expect };
export type { Locator, Page, TestInfo } from '@playwright/test';

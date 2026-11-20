import { expect, test, type Page, type TestInfo } from './fixtures/test';

/**
 * 视觉回归（opt-in）
 *
 * 基线依赖运行环境的字体与渲染，默认不进入 PR 门禁；
 * 在目标环境（建议 CI 容器）执行 `pnpm test:e2e:visual` 生成并提交基线。
 */
test.describe('视觉回归', () => {
  test.skip(!process.env.E2E_VISUAL, '设置 E2E_VISUAL=1 启用视觉回归');

  const open = async (page: Page, url: string) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(url);
    await page.waitForFunction(() => (window as any).__LAB_READY__ === true);
    await expect(page.locator('[data-lab-error]')).toHaveCount(0);
  };

  const capture = async (page: Page, testInfo: TestInfo, name: string) => {
    await testInfo.attach(name, {
      body: await page.screenshot({ fullPage: true }),
      contentType: 'image/png',
    });
  };

  test('ProForm 字段契约页面', async ({ page }, testInfo) => {
    await test.step('打开 ProForm 字段契约 lab', async () => {
      await open(page, '/e2e/fixtures/pro-form-field-lab.html?lib=antd');
      await capture(page, testInfo, '初始页面');
    });

    await test.step('对比基线截图', async () => {
      await expect(page).toHaveScreenshot('pro-form-field.png', {
        fullPage: true,
        animations: 'disabled',
      });
    });
  });

  test('ProTable 列表页面', async ({ page }, testInfo) => {
    await test.step('打开 ProTable 列表 lab', async () => {
      await open(page, '/e2e/fixtures/pro-table-lab.html?lib=antd');
      await capture(page, testInfo, '初始页面');
    });

    await test.step('对比基线截图', async () => {
      await expect(page).toHaveScreenshot('pro-table.png', {
        fullPage: true,
        animations: 'disabled',
      });
    });
  });

  test('移动端弹层页面', async ({ page }, testInfo) => {
    await test.step('打开移动端弹层 lab 并展开弹层', async () => {
      await page.setViewportSize({ width: 390, height: 700 });
      await page.goto('/e2e/fixtures/antdv-next-mobile-popup-lab.html');
      await page.waitForFunction(() => (window as any).__LAB_READY__ === true);
      await expect(page.locator('[data-lab-error]')).toHaveCount(0);
      await page.locator('.am-form-item').filter({ hasText: '爱好' }).click();
      await expect(page.locator('.pro-field-popup-header')).toBeVisible();
      await testInfo.attach('弹层展开', {
        body: await page.screenshot(),
        contentType: 'image/png',
      });
    });

    await test.step('对比基线截图', async () => {
      await expect(page).toHaveScreenshot('antdv-next-mobile-popup.png', {
        animations: 'disabled',
      });
    });
  });
});

import { expect, test, type Page } from './fixtures/test';

/**
 * 移动端触摸链路：在真实触摸上下文（hasTouch + isMobile）中验证 Vant 弹层表单。
 */
test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});

const openLab = async (page: Page) => {
  await page.goto('/e2e/fixtures/vant-form-popup-lab.html');
  await page.waitForFunction(() => (window as any).__LAB_READY__ === true);
  await expect(page.locator('[data-lab-error]')).toHaveCount(0);
  await expect(page.locator('.pro-form')).toBeVisible();
};

const lab = (page: Page, method: string, ...args: unknown[]) =>
  page.evaluate(
    ({ method: name, args: params }) =>
      (window as any).__LAB__[name](...params),
    { method, args }
  );

const fieldByLabel = (page: Page, label: string) =>
  page.locator('.van-field').filter({ hasText: label }).first();

const popup = (page: Page) => page.locator('.van-popup:visible').first();

test.describe('Vant ProForm 触摸交互', () => {
  test.beforeEach(async ({ page }) => {
    await openLab(page);
  });

  test('E2E-VT1: 触摸打开弹层、点选选项并确认回写', async ({ page }) => {
    await fieldByLabel(page, '学历').tap();
    await expect(popup(page)).toBeVisible();

    await popup(page)
      .locator('.van-picker-column__item')
      .filter({ hasText: '本科' })
      .first()
      .tap();
    await page.locator('.pro-field-popup-confirm').tap();

    await expect(popup(page)).toHaveCount(0);
    await expect
      .poll(() => lab(page, 'getValue', 'education'))
      .toEqual(['bachelor']);
  });

  test('E2E-VT2: 触摸日期弹层确认回写', async ({ page }) => {
    await fieldByLabel(page, '出生日期').tap();
    await expect(popup(page)).toBeVisible();
    await expect(popup(page).locator('.van-picker-column')).toHaveCount(3);
    await page.locator('.pro-field-popup-confirm').tap();

    await expect(popup(page)).toHaveCount(0);
    await expect
      .poll(async () => {
        const value = (await lab(page, 'getValue', 'birthday')) as string[];
        return Array.isArray(value) ? value.length : 0;
      })
      .toBe(3);
  });
});

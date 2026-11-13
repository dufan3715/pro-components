import { expect, test, type Page } from './fixtures/test';

const openLab = async (page: Page) => {
  await page.setViewportSize({ width: 390, height: 844 });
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

test.describe('Vant ProForm 弹层表单', () => {
  test.beforeEach(async ({ page }) => {
    await openLab(page);
  });

  test('E2E-VP1: 点击只读字段打开弹层', async ({ page }) => {
    await expect(popup(page)).toHaveCount(0);
    await fieldByLabel(page, '学历').click();
    await expect(popup(page)).toBeVisible();
    await expect(page.locator('.van-picker')).toBeVisible();
  });

  test('E2E-VP2: 确认回写选中值并关闭弹层', async ({ page }) => {
    await fieldByLabel(page, '学历').click();
    await expect(popup(page)).toBeVisible();
    await page.locator('.van-picker__confirm').click();

    await expect(popup(page)).toHaveCount(0);
    await expect
      .poll(() => lab(page, 'getValue', 'education'))
      .toEqual(['high_school']);
  });

  test('E2E-VP3: 取消关闭且不写值', async ({ page }) => {
    await fieldByLabel(page, '学历').click();
    await expect(popup(page)).toBeVisible();
    await page.locator('.van-picker__cancel').click();

    await expect(popup(page)).toHaveCount(0);
    await expect.poll(() => lab(page, 'getValue', 'education')).toEqual([]);
  });

  test('E2E-VP4: 日期弹层确认回写日期数组', async ({ page }) => {
    await fieldByLabel(page, '出生日期').click();
    await expect(popup(page)).toBeVisible();
    // 日期选择器由年 / 月 / 日三列组成
    await expect(popup(page).locator('.van-picker-column')).toHaveCount(3);
    await page.locator('.van-picker__confirm').click();

    await expect(popup(page)).toHaveCount(0);
    await expect
      .poll(async () => {
        const value = (await lab(page, 'getValue', 'birthday')) as string[];
        return Array.isArray(value) ? value.length : 0;
      })
      .toBe(3);
  });
});

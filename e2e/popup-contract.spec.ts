import { expect, test, type Page } from './fixtures/test';

const LIBS = ['vant', 'antdv-next-mobile'] as const;
type Lib = (typeof LIBS)[number];

const rowSelector = (lib: Lib) =>
  lib === 'vant' ? '.van-field' : '.am-form-item';
const errorSelector = (lib: Lib) =>
  lib === 'vant' ? '.van-field__error-message' : '.am-form-item-explain-error';

const openLab = async (page: Page, lib: Lib) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/e2e/fixtures/popup-contract-lab.html?lib=${lib}`);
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

const row = (page: Page, lib: Lib, label: string) =>
  page.locator(rowSelector(lib)).filter({ hasText: label }).first();

const header = (page: Page) => page.locator('.pro-field-popup-header');

for (const lib of LIBS) {
  test.describe(`弹层契约 - ${lib}`, () => {
    test.beforeEach(async ({ page }) => {
      await openLab(page, lib);
    });

    test('打开、取消丢弃草稿且不写值', async ({ page }) => {
      await expect(header(page)).toBeHidden();
      await row(page, lib, '选择').click();
      await expect(header(page)).toBeVisible();
      await expect(page.locator('.pro-field-popup-title')).toHaveText('选择');

      await lab(page, 'setDraft', ['A']);
      await page.locator('.pro-field-popup-cancel').click();
      await expect(header(page)).toBeHidden();
      await expect.poll(() => lab(page, 'getValue', 'choices')).toEqual([]);
    });

    test('确认写回草稿并关闭', async ({ page }) => {
      await row(page, lib, '选择').click();
      await expect(header(page)).toBeVisible();
      await lab(page, 'setDraft', ['B']);
      await page.locator('.pro-field-popup-confirm').click();

      await expect(header(page)).toBeHidden();
      await expect.poll(() => lab(page, 'getValue', 'choices')).toEqual(['B']);
    });

    test('取消不校验，确认后按 change 校验', async ({ page }) => {
      await row(page, lib, '受控').click();
      await expect(header(page)).toBeVisible();
      await page.locator('.pro-field-popup-cancel').click();
      await expect(page.locator(errorSelector(lib))).toHaveCount(0);

      await row(page, lib, '受控').click();
      await expect(header(page)).toBeVisible();
      await page.locator('.pro-field-popup-confirm').click();
      await expect(page.locator(errorSelector(lib))).toHaveText('请选择受控');
    });

    test('displayRender 渲染自定义内容并在确认后更新', async ({ page }) => {
      const item = row(page, lib, '渲染');
      await expect(item.locator('.contract-chip')).toHaveCount(0);

      await item.click();
      await expect(header(page)).toBeVisible();
      await lab(page, 'setDraft', ['A']);
      await page.locator('.pro-field-popup-confirm').click();

      await expect(item.locator('.contract-chip')).toHaveText(['A']);
    });
    test('未显式 popup 的 picker 默认打开弹层', async ({ page }) => {
      test.skip(
        lib === 'antdv-next-mobile',
        'mobile picker 默认内联，不适用默认弹层断言'
      );
      await row(page, lib, '默认').click();
      await expect(header(page)).toBeVisible();
      await page.locator('.pro-field-popup-cancel').click();
      await expect(header(page)).toBeHidden();
    });

    test('禁用且可清空的弹层字段不显示清空按钮', async ({ page }) => {
      const item = row(page, lib, '禁用清空');
      await expect(item.locator('.pro-field-display-clear')).toHaveCount(0);
      await item.click();
      await expect(header(page)).toBeHidden();
    });

    test('真实点击遮罩取消弹层', async ({ page }) => {
      await row(page, lib, '选择').click();
      await expect(header(page)).toBeVisible();
      const mask = page.locator(lib === 'vant' ? '.van-overlay' : '.am-mask');
      await expect(mask).toBeVisible();
      await mask.click({ position: { x: 8, y: 8 } });
      await expect(header(page)).toBeHidden();
      await expect.poll(() => lab(page, 'phase')).toBe('idle');
      await expect.poll(() => lab(page, 'getValue', 'choices')).toEqual([]);
    });

    test('真实点击选项完成草稿到确认链路', async ({ page }) => {
      await row(page, lib, '选择').click();
      await expect(header(page)).toBeVisible();
      if (lib === 'antdv-next-mobile') {
        await page.getByRole('dialog').getByRole('combobox').click();
        await page.locator('.am-picker-view-item').first().click();
        await page.locator('.am-picker-popup-confirm').click();
      } else {
        await page.locator('.van-picker-column__item').first().click();
      }
      await page.locator('.pro-field-popup-confirm').click();
      await expect(header(page)).toBeHidden();
      await expect.poll(() => lab(page, 'getValue', 'choices')).toEqual(['A']);
    });
  });
}

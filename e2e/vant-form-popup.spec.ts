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
    await page.locator('.pro-field-popup-confirm').click();

    await expect(popup(page)).toHaveCount(0);
    await expect
      .poll(() => lab(page, 'getValue', 'education'))
      .toEqual(['high_school']);
  });

  test('E2E-VP3: 取消关闭且不写值', async ({ page }) => {
    await fieldByLabel(page, '学历').click();
    await expect(popup(page)).toBeVisible();
    await page.locator('.pro-field-popup-cancel').click();

    await expect(popup(page)).toHaveCount(0);
    await expect.poll(() => lab(page, 'getValue', 'education')).toEqual([]);
  });

  test('E2E-VP4: 日期弹层确认回写日期数组', async ({ page }) => {
    await fieldByLabel(page, '出生日期').click();
    await expect(popup(page)).toBeVisible();
    // 日期选择器由年 / 月 / 日三列组成
    await expect(popup(page).locator('.van-picker-column')).toHaveCount(3);
    await page.locator('.pro-field-popup-confirm').click();

    await expect(popup(page)).toHaveCount(0);
    await expect
      .poll(async () => {
        const value = (await lab(page, 'getValue', 'birthday')) as string[];
        return Array.isArray(value) ? value.length : 0;
      })
      .toBe(3);
  });

  test('E2E-VP5: 头部展示「取消 · 标题 · 确定」，控件工具栏默认隐藏', async ({
    page,
  }) => {
    await fieldByLabel(page, '学历').click();
    await expect(popup(page)).toBeVisible();
    await expect(popup(page).locator('.pro-field-popup-title')).toHaveText(
      '学历'
    );
    await expect(popup(page).locator('.pro-field-popup-confirm')).toHaveText(
      '确认'
    );
    await expect(popup(page).locator('.pro-field-popup-cancel')).toHaveText(
      '取消'
    );
    await expect(popup(page).locator('.van-picker__toolbar')).toHaveCount(0);
    await popup(page).locator('.pro-field-popup-cancel').click();
    await expect(popup(page)).toHaveCount(0);
  });

  test('E2E-VP6: 字段级 showToolbar=true 恢复控件自带工具栏', async ({
    page,
  }) => {
    await fieldByLabel(page, '工具栏城市').click();
    await expect(popup(page)).toBeVisible();
    await expect(popup(page).locator('.van-picker__toolbar')).toBeVisible();
    await popup(page).locator('.pro-field-popup-cancel').click();
    await expect(popup(page)).toHaveCount(0);
  });

  test('E2E-VP7: displayRender 渲染自定义内容并在确认后更新', async ({
    page,
  }) => {
    const cityItem = fieldByLabel(page, '城市');
    await cityItem.click();
    await expect(popup(page)).toBeVisible();
    await popup(page)
      .locator('.van-picker-column__item')
      .filter({ hasText: '杭州' })
      .click();
    await popup(page).locator('.pro-field-popup-confirm').click();

    await expect(cityItem.locator('.lab-city-chip')).toHaveText(['Hangzhou']);
    await expect
      .poll(() => lab(page, 'getValue', 'city'))
      .toEqual(['Hangzhou']);
  });

  test('E2E-VP8: 取消不校验，确认后按 onChange 规则校验', async ({ page }) => {
    const controlled = fieldByLabel(page, '受控');
    await controlled.click();
    await expect(popup(page)).toBeVisible();
    await popup(page).locator('.pro-field-popup-cancel').click();
    await expect(controlled.locator('.van-field__error-message')).toHaveCount(
      0
    );

    await controlled.click();
    await expect(popup(page)).toBeVisible();
    await popup(page).locator('.pro-field-popup-confirm').click();
    await expect(controlled.locator('.van-field__error-message')).toHaveText(
      '请选择受控'
    );
  });

  test('E2E-VP9: dispose 静默关闭不触发 onBlur 校验', async ({ page }) => {
    await fieldByLabel(page, '受控').click();
    await expect(popup(page)).toBeVisible();
    await lab(page, 'dispose');
    await expect(popup(page)).toHaveCount(0);
    await expect(
      fieldByLabel(page, '受控').locator('.van-field__error-message')
    ).toHaveCount(0);
  });
});

test.describe('Vant ProForm 弹层 Provider 默认值', () => {
  test('E2E-VP10: componentVars 的 pro-field-popup 文案生效', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/e2e/fixtures/vant-form-popup-provider-lab.html');
    await page.waitForFunction(() => (window as any).__LAB_READY__ === true);
    await expect(page.locator('[data-lab-error]')).toHaveCount(0);

    await fieldByLabel(page, '城市').click();
    await expect(popup(page)).toBeVisible();
    await expect(popup(page).locator('.pro-field-popup-confirm')).toHaveText(
      '完成'
    );
    await expect(popup(page).locator('.pro-field-popup-cancel')).toHaveText(
      '返回'
    );
  });
});

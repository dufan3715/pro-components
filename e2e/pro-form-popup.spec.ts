import { expect, test, type Page } from './fixtures/test';

type Lib = 'antd' | 'antdv-next' | 'element';

const LIBS: Lib[] = ['antd', 'antdv-next', 'element'];

const openLab = async (page: Page, lib: Lib) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`/e2e/fixtures/pro-form-popup-lab.html?lib=${lib}`);
  await page.waitForFunction(() => (window as any).__LAB_READY__ === true);
  await expect(page.locator('[data-lab-error]')).toHaveCount(0);
  await expect(page.getByTestId('scroll-box')).toBeVisible();
};

const lab = (page: Page, method: string, ...args: unknown[]) =>
  page.evaluate(
    ({ method: name, args: params }) =>
      (window as any).__LAB__[name](...params),
    { method, args }
  );

const selectTrigger = (page: Page) =>
  page.getByTestId('control-category').first();

const selectDropdown = (page: Page, lib: Lib) =>
  page.locator(
    lib === 'element' ? '.el-select-dropdown' : '.ant-select-dropdown'
  );

const dateDropdown = (page: Page, lib: Lib) =>
  page.locator(lib === 'element' ? '.el-picker-panel' : '.ant-picker-dropdown');

/** 日期控件入口：DatePicker 不透传 data-testid，按宿主根类名定位 */
const dateTrigger = (page: Page, lib: Lib) =>
  page.locator(lib === 'element' ? '.el-date-editor' : '.ant-picker').first();

for (const lib of LIBS) {
  test.describe(`ProForm 弹层 - ${lib}`, () => {
    test.beforeEach(async ({ page }) => {
      await openLab(page, lib);
    });

    test('E2E-PU1: 选择器打开并回写选项值', async ({ page }) => {
      await selectTrigger(page).click();
      await expect(selectDropdown(page, lib).first()).toBeVisible();

      const option = selectDropdown(page, lib)
        .locator(
          lib === 'element'
            ? '.el-select-dropdown__item'
            : '.ant-select-item-option'
        )
        .filter({ hasText: '选项A' })
        .first();
      await option.click();

      await expect.poll(() => lab(page, 'getValue', 'category')).toBe('a');
      await expect(selectDropdown(page, lib).first()).toBeHidden();
    });

    test('E2E-PU2: 日期选择器打开并回写日期', async ({ page }) => {
      await dateTrigger(page, lib).click();
      await expect(dateDropdown(page, lib).first()).toBeVisible();

      if (lib === 'element') {
        await dateDropdown(page, lib)
          .locator('.el-date-table td.available')
          .filter({ hasText: /^15$/ })
          .first()
          .click();
      } else {
        await dateDropdown(page, lib)
          .locator('.ant-picker-cell-in-view')
          .filter({ hasText: /^15$/ })
          .first()
          .click();
      }

      await expect
        .poll(async () => Boolean(await lab(page, 'getValue', 'date')))
        .toBe(true);
    });

    test('E2E-PU5: Esc 关闭选择器弹层', async ({ page }) => {
      await selectTrigger(page).click();
      await expect(selectDropdown(page, lib).first()).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(selectDropdown(page, lib).first()).toBeHidden();
    });

    test('E2E-PU3: 点击弹层外部关闭选择器', async ({ page }) => {
      await selectTrigger(page).click();
      await expect(selectDropdown(page, lib).first()).toBeVisible();
      await page.mouse.click(4, 4);
      await expect(selectDropdown(page, lib).first()).toBeHidden();
    });
  });
}

for (const lib of ['antd', 'antdv-next'] as Lib[]) {
  test.describe(`ProForm 弹层挂载点 - ${lib}`, () => {
    test('E2E-PU4: 默认挂载到最近的表单容器', async ({ page }) => {
      await openLab(page, lib);
      await selectTrigger(page).click();
      const dropdown = selectDropdown(page, lib).first();
      await expect(dropdown).toBeVisible();
      expect(
        await dropdown.evaluate(el => Boolean(el.closest('form.pro-form')))
      ).toBe(true);
    });
  });
}

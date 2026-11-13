import { expect, test, type Page } from './fixtures/test';

type Lib = 'antd' | 'antdv-next' | 'element';

const LIBS: Lib[] = ['antd', 'antdv-next', 'element'];

const openLab = async (page: Page, lib: Lib, mode: string) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/e2e/fixtures/provider-lab.html?lib=${lib}&case=${mode}`);
  await page.waitForFunction(() => (window as any).__LAB_READY__ === true);
  await expect(page.locator('[data-lab-error]')).toHaveCount(0);
};

const lab = (page: Page, method: string, ...args: unknown[]) =>
  page.evaluate(
    ({ method: name, args: params }) =>
      (window as any).__LAB__[name](...params),
    { method, args }
  );

const inputOf = (page: Page, testId: string) =>
  page
    .locator(`input[data-testid="${testId}"], [data-testid="${testId}"] input`)
    .first();

for (const lib of LIBS) {
  test.describe(`ProComponentProvider - ${lib}`, () => {
    test('E2E-PV1: componentVars 下发组件默认值', async ({ page }) => {
      await openLab(page, lib, 'defaults');
      const input = inputOf(page, 'control-title');
      await expect(input).toHaveAttribute('placeholder', 'VAR默认');
      await expect(input).toHaveAttribute('maxlength', '12');
    });

    test('E2E-PV2: 嵌套 Provider 按组件键逐属性合并', async ({ page }) => {
      await openLab(page, lib, 'nested');
      const input = inputOf(page, 'control-title');
      // 内层覆盖 placeholder，外层 maxlength 继续生效
      await expect(input).toHaveAttribute('placeholder', 'inner');
      await expect(input).toHaveAttribute('maxlength', '20');
    });

    test('E2E-PV3: componentMap 覆盖内置组件并保持值绑定', async ({ page }) => {
      await openLab(page, lib, 'override');
      const custom = page.getByTestId('custom-map-input');
      await expect(custom).toBeVisible();
      await custom.fill('mapped');
      await expect.poll(() => lab(page, 'getValue', 'title')).toBe('mapped');
    });

    test('E2E-PV4: locale 覆盖表单占位符与表格按钮文案', async ({ page }) => {
      await openLab(page, lib, 'locale');
      const input = inputOf(page, 'control-title');
      const searchButton = page.locator('.pro-table_search-form_search-button');

      await expect(input).toHaveAttribute('placeholder', 'Please input');
      await expect(searchButton).toHaveText('Search');

      await page.getByTestId('locale-tw').click();
      await expect(input).toHaveAttribute('placeholder', '請輸入');
      await expect(searchButton).toHaveText(/查\s*詢/);

      await page.getByTestId('locale-cn').click();
      await expect(input).toHaveAttribute('placeholder', '请输入');
      await expect(searchButton).toHaveText(/查\s*询/);
    });
  });
}

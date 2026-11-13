import { expect, test, type Page } from './fixtures/test';

type Lib = 'antd' | 'antdv-next' | 'element';

const LIBS: Lib[] = ['antd', 'antdv-next', 'element'];

const openLab = async (page: Page, lib: Lib) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/e2e/fixtures/pro-form-runtime-lab.html?lib=${lib}`);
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

const fieldError = (page: Page, lib: Lib) =>
  page.locator(
    lib === 'element' ? '.el-form-item__error' : '.ant-form-item-explain-error'
  );

for (const lib of LIBS) {
  test.describe(`ProForm 运行时变更 - ${lib}`, () => {
    test.beforeEach(async ({ page }) => {
      await openLab(page, lib);
    });

    test('E2E-RT1: 切换 :form 实例后子树重挂载并展示新实例数据', async ({
      page,
    }) => {
      const title = inputOf(page, 'control-title');
      await expect(title).toHaveValue('A');
      await title.fill('A2');
      await expect.poll(() => lab(page, 'getValue', 'title')).toBe('A2');

      await page.getByTestId('swap-form').click();
      await expect.poll(() => lab(page, 'getActive')).toBe('B');
      await expect(inputOf(page, 'control-title')).toHaveValue('B');

      await page.getByTestId('swap-form').click();
      await expect.poll(() => lab(page, 'getActive')).toBe('A');
      await expect(inputOf(page, 'control-title')).toHaveValue('A2');
    });

    test('E2E-RT2: 切换 :form 实例后宿主校验状态重置', async ({ page }) => {
      await lab(page, 'submit');
      await expect(fieldError(page, lib).first()).toHaveText('必填项');

      await page.getByTestId('swap-form').click();
      await expect.poll(() => lab(page, 'getActive')).toBe('B');
      await expect(fieldError(page, lib)).toHaveCount(0);

      await page.getByTestId('swap-form').click();
      await expect.poll(() => lab(page, 'getActive')).toBe('A');
      await expect(fieldError(page, lib)).toHaveCount(0);
    });

    test('E2E-RT3: appendField / deleteField 动态增删字段并保持绑定', async ({
      page,
    }) => {
      const dynamic = inputOf(page, 'control-dynamic');
      await expect(dynamic).toHaveCount(0);

      await page.getByTestId('add-field').click();
      await expect(dynamic).toBeVisible();
      await dynamic.fill('dyn');
      await expect.poll(() => lab(page, 'getValue', 'dynamic')).toBe('dyn');

      await page.getByTestId('delete-field').click();
      await expect(inputOf(page, 'control-dynamic')).toHaveCount(0);
    });

    test('E2E-RT4: setField 运行期更新字段标题', async ({ page }) => {
      await expect(
        page.getByText('标题', { exact: true }).first()
      ).toBeVisible();
      await page.getByTestId('rename-title').click();
      await expect(
        page.getByText('新标题', { exact: true }).first()
      ).toBeVisible();
    });
  });
}

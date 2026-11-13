import { expect, test, type Page } from './fixtures/test';

type Lib = 'antd' | 'antdv-next' | 'element';

const LIBS: Lib[] = ['antd', 'antdv-next', 'element'];

const openLab = async (page: Page, lib: Lib) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/e2e/fixtures/pro-form-structure-lab.html?lib=${lib}`);
  await page.waitForFunction(() => (window as any).__LAB_READY__ === true);
  await expect(page.locator('[data-lab-error]')).toHaveCount(0);
};

const lab = (page: Page, method: string, ...args: unknown[]) =>
  page.evaluate(
    ({ method: name, args: params }) =>
      (window as any).__LAB__[name](...params),
    { method, args }
  );

/** 控件输入框：兼容 testid 落在 input 本身或宿主控件根节点两种形态 */
const inputOf = (page: Page, testId: string) =>
  page
    .locator(`input[data-testid="${testId}"], [data-testid="${testId}"] input`)
    .first();

for (const lib of LIBS) {
  test.describe(`ProForm 结构 - ${lib}`, () => {
    test.beforeEach(async ({ page }) => {
      await openLab(page, lib);
    });

    test('E2E-S1: 嵌套字段渲染并绑定完整路径', async ({ page }) => {
      await expect(
        page.getByText('用户信息', { exact: true }).first()
      ).toBeVisible();
      const nameInput = inputOf(page, 'control-user-name');
      const emailInput = inputOf(page, 'control-user-email');
      await expect(nameInput).toBeVisible();
      await expect(emailInput).toBeVisible();

      await nameInput.fill('alice');
      await emailInput.fill('alice@example.com');
      await expect.poll(() => lab(page, 'getValue', 'user.name')).toBe('alice');
      await expect
        .poll(() => lab(page, 'getValue', 'user.email'))
        .toBe('alice@example.com');
    });

    test('E2E-S2: formItemContainer / componentContainer 包裹并透传 path', async ({
      page,
    }) => {
      const itemBox = page.getByTestId('form-item-box');
      await expect(itemBox).toBeVisible();
      await expect(itemBox).toHaveAttribute('data-path', 'boxed');
      await expect(
        itemBox.locator(lib === 'element' ? '.el-form-item' : '.ant-form-item')
      ).toHaveCount(1);

      const componentBox = page.getByTestId('component-box');
      await expect(componentBox).toBeVisible();
      await expect(componentBox).toHaveAttribute('data-path', 'boxed');
      await expect(componentBox.locator('input').first()).toBeVisible();
    });

    test('E2E-S3: 表单禁用传播，字段级 disabled=false 覆盖', async ({
      page,
    }) => {
      const titleInput = inputOf(page, 'control-title');
      const alwaysEnabled = inputOf(page, 'control-always-enabled');
      await expect(titleInput).toBeEnabled();
      await expect(alwaysEnabled).toBeEnabled();

      await page.getByTestId('toggle-disabled').click();
      await expect(titleInput).toBeDisabled();
      await expect(alwaysEnabled).toBeEnabled();

      await page.getByTestId('toggle-disabled').click();
      await expect(titleInput).toBeEnabled();
    });

    test('E2E-S4: hidden Ref 切换字段显隐', async ({ page }) => {
      const hiddenInput = inputOf(page, 'control-hidden');
      await expect(hiddenInput).toHaveCount(0);

      await page.getByTestId('toggle-hidden').click();
      await expect(hiddenInput).toBeVisible();

      await page.getByTestId('toggle-hidden').click();
      await expect(hiddenInput).toHaveCount(0);
    });
  });
}

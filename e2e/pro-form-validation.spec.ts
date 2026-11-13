import { expect, test, type Page } from './fixtures/test';

type Lib = 'antd' | 'antdv-next' | 'element';

const LIBS: Lib[] = ['antd', 'antdv-next', 'element'];
const ANT_LIBS: Lib[] = ['antd', 'antdv-next'];

const openLab = async (page: Page, lib: Lib) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/e2e/fixtures/pro-form-validation-lab.html?lib=${lib}`);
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

const errorText = (page: Page, lib: Lib) =>
  page.locator(
    lib === 'element' ? '.el-form-item__error' : '.ant-form-item-explain-error'
  );

/** 按字段标题定位对应 FormItem 内的错误提示 */
const fieldError = (page: Page, lib: Lib, label: string) =>
  page
    .locator(lib === 'element' ? '.el-form-item' : '.ant-form-item')
    .filter({ hasText: label })
    .first()
    .locator(
      lib === 'element'
        ? '.el-form-item__error'
        : '.ant-form-item-explain-error'
    );

for (const lib of ANT_LIBS) {
  test.describe(`ProForm 校验与插槽 - ${lib}`, () => {
    test.beforeEach(async ({ page }) => {
      await openLab(page, lib);
    });

    test('E2E-PF1: FormItem label / extra / help 插槽渲染', async ({
      page,
    }) => {
      await expect(page.getByTestId('slot-label')).toBeVisible();
      await expect(page.getByTestId('slot-extra')).toBeVisible();
      await expect(page.getByTestId('slot-help')).toBeVisible();
    });

    test('E2E-PF2: autoLink=false 时值变更不自动校验，提交时校验', async ({
      page,
    }) => {
      test.skip(lib !== 'antd', 'autoLink 为 antd-vue 4 FormItem 专属属性');
      const input = inputOf(page, 'control-autoLinkField');
      await input.fill('x');
      await input.blur();
      await expect(errorText(page, lib)).toHaveCount(0);

      await lab(page, 'submit');
      await expect(fieldError(page, lib, '自动校验').first()).toHaveText(
        '至少 3 个字符'
      );
    });

    test('E2E-PF3: validateTrigger=blur 时输入不校验、失焦校验', async ({
      page,
    }) => {
      const input = inputOf(page, 'control-blurField');
      await input.focus();
      await expect(errorText(page, lib)).toHaveCount(0);

      await input.blur();
      await expect(errorText(page, lib).first()).toHaveText('失焦必填');
    });

    test('E2E-PF4: validateFirst 仅展示首条规则错误', async ({ page }) => {
      await lab(page, 'submit');
      const errors = fieldError(page, lib, '首条规则');
      await expect(errors).toHaveCount(1);
      await expect(errors.first()).toHaveText('REQ');
    });

    test('E2E-PF5: 输入框回车触发表单校验', async ({ page }) => {
      await inputOf(page, 'control-title').focus();
      await page.keyboard.press('Enter');
      await expect(fieldError(page, lib, '标题').first()).toHaveText(
        '标题必填'
      );
    });
  });
}

for (const lib of LIBS) {
  test.describe(`ProForm 键盘导航 - ${lib}`, () => {
    test('E2E-PF6: Tab 按渲染顺序移动焦点', async ({ page }) => {
      await openLab(page, lib);
      const title = inputOf(page, 'control-title');
      await title.focus();
      await page.keyboard.press('Tab');
      await expect
        .poll(() => lab(page, 'activeTestId'))
        .toBe('control-slotField');
    });
  });
}

import { expect, test, type Page } from './fixtures/test';

type Lib = 'antd' | 'antdv-next' | 'element' | 'vant';

const DESKTOP_LIBS: Lib[] = ['antd', 'antdv-next', 'element'];
const MOBILE_LIBS: Lib[] = ['vant'];
const ALL_LIBS: Lib[] = [...DESKTOP_LIBS, ...MOBILE_LIBS];

/** 各组件库错误提示选择器 */
const ERROR_SELECTOR: Record<Lib, string> = {
  antd: '.ant-form-item-explain-error',
  'antdv-next': '.ant-form-item-explain-error',
  element: '.el-form-item__error',
  vant: '.van-field__error-message',
};

const openLab = async (page: Page, lib: Lib) => {
  const mobile = lib === 'vant';
  await page.setViewportSize(
    mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 }
  );
  await page.goto(`/e2e/fixtures/pro-form-field-lab.html?lib=${lib}`);
  await page.waitForFunction(() => (window as any).__LAB_READY__ === true);
  await expect(page.locator('[data-lab-error]')).toHaveCount(0);
  await expect(page.getByTestId('scroll-box')).toBeVisible();
};

/** 调用 lab 暴露的测试操作 */
const lab = (page: Page, method: string, ...args: unknown[]) =>
  page.evaluate(
    ({ method: name, args: params }) =>
      (window as any).__LAB__[name](...params),
    { method, args }
  );

const scrollTop = (page: Page) =>
  page.getByTestId('scroll-box').evaluate(el => el.scrollTop);

/** 目标控件完整落在滚动容器可视区内 */
const controlVisibleInBox = (page: Page, testId: string) =>
  page.evaluate(
    ({ testId: id }) => {
      const box = document
        .querySelector('[data-testid="scroll-box"]')!
        .getBoundingClientRect();
      const el = document
        .querySelector(`[data-testid="${id}"]`)!
        .getBoundingClientRect();
      return el.top >= box.top - 1 && el.bottom <= box.bottom + 1;
    },
    { testId }
  );

const fillControl = async (page: Page, path: string, value: string) => {
  const control = page.getByTestId(`control-${path}`);
  const tag = await control.evaluate(el => el.tagName);
  if (tag === 'INPUT' || tag === 'TEXTAREA') {
    await control.fill(value);
    return;
  }
  await control.locator('input, textarea').first().fill(value);
};

for (const lib of ALL_LIBS) {
  test.describe(`ProForm 字段契约 - ${lib}`, () => {
    test.beforeEach(async ({ page }) => {
      await openLab(page, lib);
    });

    test('E2E-F1: 内置/自定义/插槽控件输入写回 formData', async ({ page }) => {
      await fillControl(page, 'title', 'hello');
      await expect.poll(() => lab(page, 'getValue', 'title')).toBe('hello');

      await fillControl(page, 'custom', 'custom-value');
      await expect
        .poll(() => lab(page, 'getValue', 'custom'))
        .toBe('custom-value');

      await fillControl(page, 'slot', 'slot-value');
      await expect.poll(() => lab(page, 'getValue', 'slot')).toBe('slot-value');
    });

    test('E2E-F2: scrollToField 将内置字段滚动到可视区', async ({ page }) => {
      await lab(page, 'resetScroll');
      expect(await scrollTop(page)).toBe(0);

      await lab(page, 'scrollToField', 'tail');
      await expect.poll(() => scrollTop(page)).toBeGreaterThan(0);
      expect(await controlVisibleInBox(page, 'control-tail')).toBe(true);
    });

    if (lib !== 'vant') {
      test('E2E-F3: scrollToField 将自定义/插槽字段滚动到可视区', async ({
        page,
      }) => {
        await lab(page, 'resetScroll');
        await lab(page, 'scrollToField', 'custom');
        await expect.poll(() => scrollTop(page)).toBeGreaterThan(0);
        expect(await controlVisibleInBox(page, 'control-custom')).toBe(true);

        await lab(page, 'resetScroll');
        await lab(page, 'scrollToField', 'slot');
        await expect.poll(() => scrollTop(page)).toBeGreaterThan(0);
        expect(await controlVisibleInBox(page, 'control-slot')).toBe(true);
      });
    }

    test('E2E-F4: 提交校验失败滚动到首个错误字段', async ({ page }) => {
      await lab(page, 'resetScroll');
      await lab(page, 'submit');
      await expect(page.locator(ERROR_SELECTOR[lib]).first()).toBeVisible();
      await expect.poll(() => scrollTop(page)).toBeGreaterThan(0);
      expect(await controlVisibleInBox(page, 'control-tail')).toBe(true);
    });
  });
}

for (const lib of DESKTOP_LIBS) {
  test.describe(`ProForm 标签关联 - ${lib}`, () => {
    test.beforeEach(async ({ page }) => {
      await openLab(page, lib);
    });

    test('E2E-F5: label[for] 指向真实控件且点击后聚焦', async ({ page }) => {
      const label = page.locator('label').filter({ hasText: '标题' }).first();
      const htmlFor = await label.getAttribute('for');
      expect(htmlFor).toBeTruthy();
      await expect(page.locator(`#${htmlFor}`)).toHaveCount(1);

      await label.click();
      await expect.poll(() => lab(page, 'isFocused', 'title')).toBe(true);
    });
  });
}

for (const lib of ['antd', 'antdv-next'] as Lib[]) {
  test.describe(`ProForm 控件 id 透传 - ${lib}`, () => {
    test.beforeEach(async ({ page }) => {
      await openLab(page, lib);
    });

    test('E2E-F6: 自定义控件与插槽控件继承 FormItem id', async ({ page }) => {
      const cases = [
        { path: 'custom', label: '自定义' },
        { path: 'slot', label: '插槽' },
      ];
      for (const item of cases) {
        const label = page
          .locator('label')
          .filter({ hasText: item.label })
          .first();
        const htmlFor = await label.getAttribute('for');
        expect(htmlFor).toBeTruthy();
        await expect(page.getByTestId(`control-${item.path}`)).toHaveAttribute(
          'id',
          htmlFor!
        );
        expect(
          await page.evaluate(id => !!document.getElementById(id), htmlFor!)
        ).toBe(true);
      }
    });
  });
}

test.describe('ProForm 错误态 aria - antdv-next', () => {
  test('E2E-F7: aria-describedby 指向真实 help 节点且 aria-invalid 置位', async ({
    page,
  }) => {
    await openLab(page, 'antdv-next');
    await lab(page, 'submit');

    const input = page.getByTestId('control-tail');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    const describedBy = await input.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(
      await page.evaluate(id => !!document.getElementById(id), describedBy!)
    ).toBe(true);
  });
});

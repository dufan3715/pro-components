import { expect, test, type Page } from './fixtures/test';

type Lib = 'antd' | 'antdv-next';

const LIBS: Lib[] = ['antd', 'antdv-next'];

const openLab = async (page: Page, lib: Lib) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto(`/e2e/fixtures/pro-form-parity-lab.html?lib=${lib}`);
  await page.waitForFunction(() => (window as any).__LAB_READY__ === true);
  await expect(page.locator('[data-lab-error]')).toHaveCount(0);
  await expect(page.getByTestId('native-root')).toBeVisible();
  await expect(page.getByTestId('pro-root')).toBeVisible();
};

const lab = (page: Page, method: string, ...args: unknown[]) =>
  page.evaluate(
    ({ method: name, args: params }) =>
      (window as any).__LAB__[name](...params),
    { method, args }
  );

/**
 * 读取 lab 归一化后的元素树快照
 *
 * @description 属性顺序与注释节点不参与比较；CSS-in-JS 哈希类、transition 瞬时类与
 * `path` 内部标记在 lab 侧已归一/剔除。
 */
const snapshot = async (page: Page, method: string, index = 0) => {
  const tree = await lab(page, method, index);
  expect(tree).not.toBeNull();
  return JSON.stringify(tree);
};

for (const lib of LIBS) {
  test.describe(`ProForm DOM 对齐 - ${lib}`, () => {
    test.beforeEach(async ({ page }) => {
      await openLab(page, lib);
    });

    test('E2E-DP1: 初始态 input/select 的 DOM 与原生组合一致', async ({
      page,
    }) => {
      expect(await snapshot(page, 'proSnapshot', 0)).toBe(
        await snapshot(page, 'nativeSnapshot', 0)
      );
      expect(await snapshot(page, 'proSnapshot', 1)).toBe(
        await snapshot(page, 'nativeSnapshot', 1)
      );

      const nativeBox = await lab(page, 'nativeInputBox');
      const proBox = await lab(page, 'proInputBox');
      expect(proBox).not.toBeNull();
      expect(
        Math.abs((proBox as any).width - (nativeBox as any).width)
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs((proBox as any).height - (nativeBox as any).height)
      ).toBeLessThanOrEqual(1);
    });

    test('E2E-DP2: 错误态 DOM 与原生组合一致', async ({ page }) => {
      await lab(page, 'validate');
      await expect(
        page.locator('[data-testid="native-root"] .ant-form-item-explain-error')
      ).toHaveCount(2);
      await expect(
        page.locator('[data-testid="pro-root"] .ant-form-item-explain-error')
      ).toHaveCount(2);
      // 错误提示的高度/动画在真实浏览器中按帧收敛，轮询到两侧完全一致
      for (const index of [0, 1]) {
        await expect
          .poll(
            async () => {
              const native = await snapshot(page, 'nativeSnapshot', index);
              const pro = await snapshot(page, 'proSnapshot', index);
              return native === pro;
            },
            { timeout: 5000 }
          )
          .toBe(true);
      }
    });

    test('E2E-DP3: 禁用态 DOM 与原生组合一致', async ({ page }) => {
      await lab(page, 'setDisabled', true);
      await expect(
        page.locator('[data-testid="pro-root"] .ant-form-item input').first()
      ).toBeDisabled();
      await expect(
        page.locator('[data-testid="native-root"] .ant-form-item input').first()
      ).toBeDisabled();

      expect(await snapshot(page, 'proSnapshot', 0)).toBe(
        await snapshot(page, 'nativeSnapshot', 0)
      );
      expect(await snapshot(page, 'proSnapshot', 1)).toBe(
        await snapshot(page, 'nativeSnapshot', 1)
      );
    });
  });
}

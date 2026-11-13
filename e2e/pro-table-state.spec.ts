import { expect, test, type Page } from './fixtures/test';

type Lib = 'antd' | 'antdv-next' | 'element';

const LIBS: Lib[] = ['antd', 'antdv-next', 'element'];

const SEARCH_BUTTON = '.pro-table_search-form_search-button';
const RESET_BUTTON = '.pro-table_search-form_reset-button';

const openLab = async (page: Page, lib: Lib, mode: string) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`/e2e/fixtures/pro-table-lab.html?lib=${lib}&mode=${mode}`);
  await page.waitForFunction(() => (window as any).__LAB_READY__ === true);
  await expect(page.locator('[data-lab-error]')).toHaveCount(0);
};

const lab = (page: Page, method: string, ...args: unknown[]) =>
  page.evaluate(
    ({ method: name, args: params }) =>
      (window as any).__LAB__[name](...params),
    { method, args }
  );

const fillKeyword = async (page: Page, value: string) => {
  const control = page.getByTestId('control-keyword');
  const tag = await control.evaluate(el => el.tagName);
  if (tag === 'INPUT') {
    await control.fill(value);
    return;
  }
  await control.locator('input').first().fill(value);
};

const spinner = (page: Page, lib: Lib) =>
  page.locator(lib === 'element' ? '.el-loading-mask' : '.ant-spin-spinning');

const emptyState = (page: Page, lib: Lib) =>
  page.locator(lib === 'element' ? '.el-table__empty-text' : '.ant-empty');

/** 数据行（排除宿主空态占位行） */
const dataRow = (page: Page, lib: Lib) =>
  page.locator(
    lib === 'element' ? 'tbody tr.el-table__row' : 'tbody tr.ant-table-row'
  );

for (const lib of LIBS) {
  test.describe(`ProTable 状态与插槽 - ${lib}`, () => {
    test('E2E-PS1: 分组列表头渲染', async ({ page }) => {
      await openLab(page, lib, 'grouped');
      const head = page.locator('thead');
      await expect(head).toContainText('用户');
      await expect(head).toContainText('ID');
      await expect(head).toContainText('名称');
    });

    test('E2E-PS2: hidden 列不渲染且可经 setColumn 恢复', async ({ page }) => {
      await openLab(page, lib, 'hidden-column');
      const head = page.locator('thead');
      await expect(head.getByText('名称', { exact: true })).toHaveCount(0);

      await lab(page, 'showColumn', 'name');
      await expect(head.getByText('名称', { exact: true })).toBeVisible();
    });

    test('E2E-PS3: 空数据渲染空态', async ({ page }) => {
      await openLab(page, lib, 'empty');
      await expect.poll(() => dataRow(page, lib).count()).toBe(0);
      await expect(emptyState(page, lib).first()).toBeVisible();
    });

    test('E2E-PS4: 查询期间展示 loading，完成后收起', async ({ page }) => {
      await openLab(page, lib, 'loading');
      await page.locator(SEARCH_BUTTON).click();
      await expect(spinner(page, lib).first()).toBeVisible();

      await lab(page, 'resolveNext');
      await expect(spinner(page, lib).first()).toBeHidden();
    });

    test('E2E-PS5: 并发查询仅最新请求结束 loading', async ({ page }) => {
      await openLab(page, lib, 'race');
      await fillKeyword(page, '名称 2');
      await page.locator(SEARCH_BUTTON).click();
      await fillKeyword(page, '名称 3');
      await page.locator(SEARCH_BUTTON).click();

      await expect.poll(() => lab(page, 'pending')).toBe(2);
      await lab(page, 'resolveNext');
      await page.waitForTimeout(100);
      // 首个（过期）请求结束不收起 loading
      await expect(spinner(page, lib).first()).toBeVisible();

      await lab(page, 'resolveNext');
      await expect(spinner(page, lib).first()).toBeHidden();
      const calls = (await lab(page, 'calls')) as Array<{ keyword: string }>;
      expect(calls.map(call => call.keyword)).toEqual(['名称 2', '名称 3']);
    });

    test('E2E-PS6: immediateSearch=false 时挂载不查询', async ({ page }) => {
      await openLab(page, lib, 'no-immediate');
      expect(((await lab(page, 'calls')) as unknown[]).length).toBe(0);

      await page.locator(SEARCH_BUTTON).click();
      await expect
        .poll(async () => ((await lab(page, 'calls')) as unknown[]).length)
        .toBe(1);
    });

    test('E2E-PS7: tableContainer 包裹表格区域', async ({ page }) => {
      await openLab(page, lib, 'container');
      const container = page.getByTestId('table-container');
      await expect(container).toBeVisible();
      await expect(
        container.locator(lib === 'element' ? '.el-table' : '.ant-table')
      ).toHaveCount(1);
    });

    test('E2E-PS8: button-bar / toolbar / table 具名插槽渲染', async ({
      page,
    }) => {
      await openLab(page, lib, 'slots');
      await expect(page.getByTestId('slot-button-bar')).toBeVisible();
      await expect(page.getByTestId('slot-toolbar')).toBeVisible();
      await expect(page.getByTestId('slot-table')).toBeVisible();
      await expect(page.locator('tbody tr')).toHaveCount(0);
    });

    test('E2E-PS9: search-form 插槽替换默认搜索表单', async ({ page }) => {
      await openLab(page, lib, 'search-slot');
      await expect(page.getByTestId('slot-search-form')).toBeVisible();
      await expect(page.locator('.pro-table_search-form')).toHaveCount(0);
      await expect(page.locator('tbody tr').first()).toBeVisible();
    });

    test('E2E-PS10: inline 布局应用宿主行内表单类', async ({ page }) => {
      await openLab(page, lib, 'inline');
      await expect(
        page.locator(
          lib === 'element' ? '.el-form--inline' : '.ant-form-inline'
        )
      ).toHaveCount(1);
    });

    test('E2E-PS11: hidden 搜索表单不渲染', async ({ page }) => {
      await openLab(page, lib, 'hidden-search');
      await expect(page.locator('.pro-table_search-form')).toHaveCount(0);
      await expect(page.locator('tbody tr').first()).toBeVisible();
    });

    test('E2E-PS12: 自定义查询/重置按钮替换默认按钮', async ({ page }) => {
      await openLab(page, lib, 'custom-buttons');
      await expect(page.getByTestId('custom-search-button')).toBeVisible();
      await expect(page.getByTestId('custom-reset-button')).toBeVisible();
      await expect(page.locator(SEARCH_BUTTON)).toHaveCount(0);
      await expect(page.locator(RESET_BUTTON)).toHaveCount(0);
    });

    test('E2E-PS13: 关闭查询/重置按钮', async ({ page }) => {
      await openLab(page, lib, 'no-buttons');
      await expect(page.locator(SEARCH_BUTTON)).toHaveCount(0);
      await expect(page.locator(RESET_BUTTON)).toHaveCount(0);
      await expect(page.locator('tbody tr').first()).toBeVisible();
    });

    test('E2E-PS14: addIndexColumn 默认渲染序号列，false 时移除', async ({
      page,
    }) => {
      await openLab(page, lib, '');
      await expect(
        page.locator('thead').getByText('序号', { exact: true })
      ).toBeVisible();

      await openLab(page, lib, 'no-index');
      await expect(
        page.locator('thead').getByText('序号', { exact: true })
      ).toHaveCount(0);
    });
  });
}

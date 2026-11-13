import { expect, test, type Page } from './fixtures/test';

type Lib = 'antd' | 'antdv-next' | 'element';

const LIBS: Lib[] = ['antd', 'antdv-next', 'element'];

const SEARCH_BUTTON = '.pro-table_search-form_search-button';
const RESET_BUTTON = '.pro-table_search-form_reset-button';
const COLUMN_BUTTON = '.pro-table_column-control_button';
const SIZE_BUTTON = '.pro-table_size-control_button';

const openLab = async (page: Page, lib: Lib, query = '') => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`/e2e/fixtures/pro-table-lab.html?lib=${lib}${query}`);
  await page.waitForFunction(() => (window as any).__LAB_READY__ === true);
  await expect(page.locator('[data-lab-error]')).toHaveCount(0);
  await expect(page.locator('.pro-table_search-form')).toBeVisible();
  await expect(page.locator('tbody tr').first()).toBeVisible();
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

const rowCount = (page: Page) => page.locator('tbody tr').count();

const nextPage = async (page: Page, lib: Lib) => {
  if (lib === 'element') {
    await page.locator('.el-pagination .btn-next').click();
    return;
  }
  await page.locator('.ant-pagination-next button').click();
};

const visibleMenu = (page: Page, lib: Lib) =>
  page
    .locator(
      lib === 'element'
        ? '.el-dropdown-menu:visible'
        : '.ant-dropdown-menu:visible'
    )
    .first();

const openDropdown = async (page: Page, lib: Lib, button: string) => {
  const trigger = page.locator(button);
  if (lib === 'element') await trigger.click();
  else await trigger.hover();
  await expect(visibleMenu(page, lib)).toBeVisible();
};

const menuItem = (page: Page, lib: Lib, text: string | RegExp) =>
  visibleMenu(page, lib)
    .locator(
      lib === 'element' ? '.el-dropdown-menu__item' : '.ant-dropdown-menu-item'
    )
    .filter({ hasText: text });

for (const lib of LIBS) {
  test.describe(`ProTable 基础链路 - ${lib}`, () => {
    test.beforeEach(async ({ page }) => {
      await openLab(page, lib);
    });

    test('E2E-PT1: 搜索提交按关键词过滤并记录查询参数', async ({ page }) => {
      await fillKeyword(page, '名称 2');
      await page.locator(SEARCH_BUTTON).click();

      await expect
        .poll(async () => (await lab(page, 'calls')).length)
        .toBeGreaterThan(0);
      const calls = (await lab(page, 'calls')) as Array<{
        page: number;
        keyword: string;
      }>;
      expect(calls.at(-1)).toEqual({
        page: 1,
        pageSize: 10,
        keyword: '名称 2',
      });
      expect(await lab(page, 'getPage')).toBe(1);

      await expect(page.getByText('名称 2', { exact: true })).toBeVisible();
      await expect(page.getByText('名称 1', { exact: true })).toHaveCount(0);
    });

    test('E2E-PT2: 重置恢复查询条件与首页数据', async ({ page }) => {
      await fillKeyword(page, '名称 2');
      await page.locator(SEARCH_BUTTON).click();
      await expect(page.getByText('名称 1', { exact: true })).toHaveCount(0);

      await page.locator(RESET_BUTTON).click();
      await expect.poll(() => lab(page, 'getKeyword')).toBe('');
      await expect.poll(() => lab(page, 'getPage')).toBe(1);
      await expect.poll(() => rowCount(page)).toBe(10);
      await expect(page.getByText('名称 1', { exact: true })).toBeVisible();
    });

    test('E2E-PT3: 翻页请求第二页并渲染第 11 条', async ({ page }) => {
      const before = ((await lab(page, 'calls')) as unknown[]).length;
      await nextPage(page, lib);

      await expect
        .poll(async () => ((await lab(page, 'calls')) as unknown[]).length)
        .toBeGreaterThan(before);
      const calls = (await lab(page, 'calls')) as Array<{ page: number }>;
      expect(calls.at(-1)?.page).toBe(2);
      expect(await lab(page, 'getPage')).toBe(2);
      await expect(page.getByText('名称 11', { exact: true })).toBeVisible();
      await expect(page.getByText('名称 1', { exact: true })).toHaveCount(0);
    });
  });
}

for (const lib of LIBS) {
  test.describe(`ProTable 控制项 - ${lib}`, () => {
    test.beforeEach(async ({ page }) => {
      await openLab(page, lib);
    });

    test('E2E-PT5: 列控制隐藏并恢复列', async ({ page }) => {
      await openDropdown(page, lib, COLUMN_BUTTON);
      await expect(menuItem(page, lib, '名称').first()).toBeVisible();

      await menuItem(page, lib, '名称').first().click();
      await expect(
        page.locator('thead').getByText('名称', { exact: true })
      ).toHaveCount(0);

      // 下拉在点击后可能保持打开；按需重新打开再恢复列
      if (
        !(await visibleMenu(page, lib)
          .isVisible()
          .catch(() => false))
      ) {
        await openDropdown(page, lib, COLUMN_BUTTON);
      }
      await menuItem(page, lib, '名称').first().click();
      await expect(
        page.locator('thead').getByText('名称', { exact: true })
      ).toBeVisible();
    });

    test('E2E-PT6: 列控配置 labels/excludedKeys/disabledKeys/disableCheckAll 生效', async ({
      page,
    }) => {
      await openLab(page, lib, '&control=config');
      await openDropdown(page, lib, COLUMN_BUTTON);

      const menu = visibleMenu(page, lib);
      await expect(menu).toBeVisible();
      // labels 覆盖列名
      await expect(menuItem(page, lib, '名称列').first()).toBeVisible();
      // excludedKeys 不出现在下拉中
      await expect(menuItem(page, lib, '描述')).toHaveCount(0);
      // disableCheckAll 隐藏全选
      await expect(menu.getByText('全选')).toHaveCount(0);

      // disabledKeys 对应的列始终勾选且不可取消
      const idItem = menuItem(page, lib, 'ID').first();
      await expect(idItem).toBeVisible();
      if (lib === 'element') {
        await expect(idItem.locator('.el-checkbox.is-disabled')).toHaveCount(1);
      } else {
        await expect(idItem.locator('.ant-checkbox-disabled')).toHaveCount(1);
      }
    });

    test('E2E-PT7: 尺寸控制切换紧凑尺寸', async ({ page }) => {
      await openDropdown(page, lib, SIZE_BUTTON);
      await menuItem(page, lib, '紧凑').first().click();

      if (lib === 'element') {
        await expect(page.locator('.el-table--small')).toHaveCount(1);
      } else {
        await expect(page.locator('.ant-table-small')).toHaveCount(1);
      }
    });
  });
}

for (const lib of LIBS) {
  test.describe(`ProTable 分页扩展 - ${lib}`, () => {
    test('E2E-PT8: 切换 pageSize 到 20 并重新查询', async ({ page }) => {
      await openLab(page, lib);

      if (lib === 'element') {
        await page.locator('.el-pagination .el-select').first().click();
        await page
          .locator('.el-select-dropdown__item')
          .filter({ hasText: /20\s*(?:条\s*\/\s*页|\/\s*page)/i })
          .first()
          .click();
      } else {
        await page.locator('.ant-pagination-options .ant-select').click();
        await page
          .locator('.ant-select-item-option')
          .filter({ hasText: /20\s*(?:条\s*\/\s*页|\/\s*page)/i })
          .first()
          .click();
      }

      await expect.poll(() => lab(page, 'getPageSize')).toBe(20);
      const calls = (await lab(page, 'calls')) as Array<{ pageSize: number }>;
      expect(calls.at(-1)?.pageSize).toBe(20);
      await expect.poll(() => rowCount(page)).toBe(20);
    });

    test('E2E-PT9: 快速跳转请求指定页', async ({ page }) => {
      await openLab(page, lib);
      const jumper =
        lib === 'element'
          ? page.locator('.el-pagination__jump input')
          : page.locator('.ant-pagination-options-quick-jumper input');
      await expect(jumper).toBeVisible();
      await jumper.fill('3');
      await jumper.press('Enter');

      await expect.poll(() => lab(page, 'getPage')).toBe(3);
      await expect(page.getByText('名称 21', { exact: true })).toBeVisible();
    });

    test('E2E-PT10: pagination=false 时不渲染分页且加载全量数据', async ({
      page,
    }) => {
      await openLab(page, lib, '&pagination=false');
      const pagination =
        lib === 'element' ? '.el-pagination' : '.ant-pagination';
      await expect(page.locator(pagination)).toHaveCount(0);
      await expect.poll(() => rowCount(page)).toBe(25);
      const calls = (await lab(page, 'calls')) as unknown[];
      expect(calls).toHaveLength(1);
    });
  });
}

for (const lib of ['antd', 'antdv-next'] as Lib[]) {
  test.describe(`ProTable 排序与筛选 - ${lib}`, () => {
    test.beforeEach(async ({ page }) => {
      await openLab(page, lib);
    });

    test('E2E-PT11: 点击排序触发重新查询并回传 sorter', async ({ page }) => {
      const before = ((await lab(page, 'calls')) as unknown[]).length;
      await page.locator('.ant-table-column-sorters').first().click();

      await expect
        .poll(async () => ((await lab(page, 'calls')) as unknown[]).length)
        .toBeGreaterThan(before);
      const change = (await lab(page, 'getLastChange')) as any;
      expect(change.sorter?.field).toBe('id');
      expect(change.sorter?.order).toBe('ascend');
    });

    test('E2E-PT12: 筛选确认触发重新查询并回传 filters', async ({ page }) => {
      const before = ((await lab(page, 'calls')) as unknown[]).length;
      await page.locator('.ant-table-filter-trigger').first().click();
      await expect(page.locator('.ant-table-filter-dropdown')).toBeVisible();
      await page
        .locator('.ant-table-filter-dropdown .ant-dropdown-menu-item')
        .filter({ hasText: '启用' })
        .first()
        .click();
      await page
        .locator('.ant-table-filter-dropdown-btns .ant-btn-primary')
        .click();

      await expect
        .poll(async () => ((await lab(page, 'calls')) as unknown[]).length)
        .toBeGreaterThan(before);
      const change = (await lab(page, 'getLastChange')) as any;
      expect(change.filters?.status).toEqual(['on']);
    });
  });
}

for (const lib of ['antd', 'antdv-next'] as Lib[]) {
  test.describe(`ProTable 省略 Tooltip - ${lib}`, () => {
    test('E2E-PT4: 悬停溢出单元格展示完整文本', async ({ page }) => {
      await openLab(page, lib);
      // 悬停实际溢出的描述单元格（首行 ID / 名称单元格不溢出）
      const cell = page
        .locator('td[data-pro-table-ellipsis]')
        .filter({ hasText: '第 1 行' })
        .first();
      await expect(cell).toBeVisible();
      await cell.hover();

      const tooltip = page.locator('.ant-tooltip').first();
      await expect(tooltip).toBeVisible();
      await expect(tooltip).toContainText('这是一段用于验证省略提示的长文本');
    });
  });
}

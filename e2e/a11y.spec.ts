import { expect, test, type Page } from './fixtures/test';

type Lib = 'antd' | 'antdv-next' | 'element';

const LIBS: Lib[] = ['antd', 'antdv-next', 'element'];

const openFieldLab = async (page: Page, lib: Lib) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/e2e/fixtures/pro-form-field-lab.html?lib=${lib}`);
  await page.waitForFunction(() => (window as any).__LAB_READY__ === true);
  await expect(page.locator('[data-lab-error]')).toHaveCount(0);
};

const openTableLab = async (page: Page, lib: Lib) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`/e2e/fixtures/pro-table-lab.html?lib=${lib}`);
  await page.waitForFunction(() => (window as any).__LAB_READY__ === true);
  await expect(page.locator('[data-lab-error]')).toHaveCount(0);
};

/** 页面内重复 id 清单（无障碍树与 label 关联的常见破坏源） */
const duplicateIds = (page: Page) =>
  page.evaluate(() => {
    const seen = new Map<string, number>();
    document.querySelectorAll('[id]').forEach(el => {
      const id = el.getAttribute('id')!;
      seen.set(id, (seen.get(id) ?? 0) + 1);
    });
    return [...seen.entries()]
      .filter(([, count]) => count > 1)
      .map(([id]) => id);
  });

for (const lib of LIBS) {
  test.describe(`可访问性 - ${lib}`, () => {
    test('E2E-A11Y1: 表单控件具备可访问名称且页面无重复 id', async ({
      page,
    }) => {
      await openFieldLab(page, lib);

      await expect(page.getByRole('textbox', { name: '标题' })).toBeVisible();
      expect(await duplicateIds(page)).toEqual([]);

      const snapshot = await page.locator('form.pro-form').ariaSnapshot();
      // antd 系会在可访问名称后追加冒号，按前缀断言
      expect(snapshot).toContain('textbox "标题');
    });

    test('E2E-A11Y2: 表格与查询按钮具备可访问角色/名称', async ({ page }) => {
      await openTableLab(page, lib);

      // element 的表格拆分为 header / body 两个 table 元素
      expect(await page.getByRole('table').count()).toBeGreaterThan(0);
      expect(await page.getByRole('row').count()).toBeGreaterThan(0);
      await expect(
        page.getByRole('button', { name: /查\s*询|Search/ }).first()
      ).toBeVisible();
      expect(await duplicateIds(page)).toEqual([]);
    });
  });
}

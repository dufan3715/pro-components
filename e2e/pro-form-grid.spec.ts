import { expect, test, type Page } from './fixtures/test';

type Lib = 'antd' | 'antdv-next' | 'element';

const LIBS: Lib[] = ['antd', 'antdv-next', 'element'];

const openLab = async (page: Page, lib: Lib, width: number) => {
  await page.setViewportSize({ width, height: 800 });
  await page.goto(`/e2e/fixtures/pro-form-grid-lab.html?lib=${lib}`);
  await page.waitForFunction(() => (window as any).__LAB_READY__ === true);
  await expect(page.locator('[data-lab-error]')).toHaveCount(0);
};

/** 按表单项 top 坐标分组，得到行数与每行项数 */
const layout = (page: Page) =>
  page.evaluate(() => {
    const items = [
      ...document.querySelectorAll('.ant-form-item, .el-form-item'),
    ];
    const rows = new Map<number, number>();
    for (const item of items) {
      const top = Math.round(item.getBoundingClientRect().top);
      rows.set(top, (rows.get(top) ?? 0) + 1);
    }
    const counts = [...rows.values()].sort((a, b) => a - b);
    return { rows: counts.length, counts, items: items.length };
  });

for (const lib of LIBS) {
  test.describe(`ProForm 栅格断点 - ${lib}`, () => {
    test('E2E-G1: lg 断点每行 3 项，xs 断点每行 1 项', async ({ page }) => {
      await openLab(page, lib, 1280);
      await expect.poll(async () => (await layout(page)).items).toBe(6);
      const wide = await layout(page);
      expect(wide.rows).toBe(2);
      expect(wide.counts).toEqual([3, 3]);

      await page.setViewportSize({ width: 600, height: 800 });
      await expect.poll(async () => (await layout(page)).rows).toBe(6);
      const narrow = await layout(page);
      expect(narrow.counts).toEqual([1, 1, 1, 1, 1, 1]);
    });
  });
}

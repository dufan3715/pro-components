import { expect, test, type Page } from './fixtures/test';

type Lib = 'antd' | 'antdv-next';

const LIBS: Lib[] = ['antd', 'antdv-next'];

const openLab = async (page: Page, lib: Lib) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(
    `/e2e/fixtures/pro-table-lab.html?lib=${lib}&mode=slot-columns`
  );
  await page.waitForFunction(() => (window as any).__LAB_READY__ === true);
  await expect(page.locator('[data-lab-error]')).toHaveCount(0);
};

for (const lib of LIBS) {
  test.describe(`ProTable 插槽列 - ${lib}`, () => {
    test.beforeEach(async ({ page }) => {
      await openLab(page, lib);
    });

    test('E2E-SC1: 默认插槽声明宿主列并与序号列共存', async ({ page }) => {
      const head = page.locator('thead');
      await expect(head.getByText('SlotID', { exact: true })).toBeVisible();
      await expect(head.getByText('SlotName', { exact: true })).toBeVisible();
      await expect(head.getByText('序号', { exact: true })).toBeVisible();

      const rows = page.locator('tbody tr.ant-table-row');
      await expect(rows).toHaveCount(3);
      await expect(rows.first()).toContainText('名称 1');
    });

    test('E2E-SC2: 运行期增删默认插槽时插槽列跟随切换', async ({ page }) => {
      const head = page.locator('thead');
      await expect(head.getByText('SlotID', { exact: true })).toBeVisible();

      await page.getByTestId('toggle-slot').click();
      await expect(head.getByText('SlotID', { exact: true })).toHaveCount(0);
      await expect(head.getByText('SlotName', { exact: true })).toHaveCount(0);

      await page.getByTestId('toggle-slot').click();
      await expect(head.getByText('SlotID', { exact: true })).toBeVisible();
      await expect(head.getByText('SlotName', { exact: true })).toBeVisible();
    });
  });
}

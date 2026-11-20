import { expect, test, type Page } from './fixtures/test';

/**
 * 移动端触摸链路：在真实触摸上下文（hasTouch + isMobile）中验证弹层交互与下拉关闭。
 */
test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});

const openLab = async (page: Page) => {
  await page.goto('/e2e/fixtures/antdv-next-mobile-popup-lab.html');
  await page.waitForFunction(() => (window as any).__LAB_READY__ === true);
  await expect(page.locator('[data-lab-error]')).toHaveCount(0);
  await expect(page.locator('.pro-form')).toBeVisible();
};

const lab = (page: Page, method: string, ...args: unknown[]) =>
  page.evaluate(
    ({ method: name, args: params }) =>
      (window as any).__LAB__[name](...params),
    { method, args }
  );

const itemByLabel = (page: Page, label: string) =>
  page.locator('.am-form-item').filter({ hasText: label }).first();

const header = (page: Page) => page.locator('.pro-field-popup-header');

test.describe('antdv-next mobile 触摸交互', () => {
  test.beforeEach(async ({ page }) => {
    await openLab(page);
  });

  test('E2E-MT1: 触摸打开弹层、点选选项并确认回写', async ({ page }) => {
    await itemByLabel(page, '爱好').tap();
    await expect(header(page)).toBeVisible();

    await page
      .locator('.am-drawer .am-checkbox')
      .filter({ hasText: '阅读' })
      .tap();
    await page.locator('.pro-field-popup-confirm').tap();

    await expect(header(page)).toBeHidden();
    await expect.poll(() => lab(page, 'getValue', 'hobbies')).toEqual(['阅读']);
  });

  test('E2E-MT2: 下拉手势关闭弹层并丢弃草稿，无手势字段不渲染把手', async ({
    page,
  }) => {
    // 默认弹层不开启下拉关闭，不渲染拖拽把手
    await itemByLabel(page, '爱好').tap();
    await expect(header(page)).toBeVisible();
    await expect(page.locator('.am-drawer-handle')).toHaveCount(0);
    await page.locator('.pro-field-popup-cancel').tap();
    await expect(header(page)).toBeHidden();

    // swipeToClose 字段：点选后下拉关闭，草稿不写回
    await itemByLabel(page, '手势').tap();
    await expect(header(page)).toBeVisible();
    await expect(page.locator('.am-drawer-handle')).toBeVisible();
    await page
      .locator('.am-drawer .am-checkbox')
      .filter({ hasText: 'X' })
      .tap();

    const handle = page.locator('.am-drawer-handle');
    const box = await handle.boundingBox();
    expect(box).toBeTruthy();
    const centerX = box!.x + box!.width / 2;
    const centerY = box!.y + box!.height / 2;
    await page.mouse.move(centerX, centerY);
    await page.mouse.down();
    await page.mouse.move(centerX, centerY + 180, { steps: 6 });
    await page.mouse.up();

    await expect(header(page)).toBeHidden();
    await expect.poll(() => lab(page, 'getValue', 'swipey')).toEqual([]);
  });
});

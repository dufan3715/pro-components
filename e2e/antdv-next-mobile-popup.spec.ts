import { expect, test, type Page } from './fixtures/test';

const openLab = async (page: Page) => {
  await page.setViewportSize({ width: 390, height: 844 });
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

const openField = async (page: Page, label: string) => {
  await itemByLabel(page, label).click();
  await expect(header(page)).toBeVisible();
};

const pickOption = async (page: Page, text: string) => {
  await page
    .locator('.am-drawer .am-checkbox')
    .filter({ hasText: text })
    .click();
};

test.describe('antdv-next mobile ProForm 弹层', () => {
  test.beforeEach(async ({ page }) => {
    await openLab(page);
  });

  test('E2E-MP1: 点击整行打开共享弹层，标题取字段 label 且只有一例外壳', async ({
    page,
  }) => {
    await expect(header(page)).toHaveCount(0);
    await openField(page, '爱好');

    await expect(page.locator('.pro-field-popup-title')).toHaveText('爱好');
    await expect(header(page)).toHaveCount(1);
    // 其余弹层字段不会提前渲染外壳
    await expect(page.locator('.am-drawer')).toHaveCount(1);
    await expect.poll(() => lab(page, 'visible')).toBe(true);
  });

  test('E2E-MP2: 确认后草稿写回并关闭弹层', async ({ page }) => {
    await openField(page, '爱好');
    await pickOption(page, '阅读');
    await page.locator('.pro-field-popup-confirm').click();

    await expect(header(page)).toHaveCount(0);
    await expect.poll(() => lab(page, 'getValue', 'hobbies')).toEqual(['阅读']);
    await expect(
      itemByLabel(page, '爱好').locator('input').first()
    ).toHaveValue('阅读');
  });

  test('E2E-MP3: 取消丢弃草稿且不写值', async ({ page }) => {
    await openField(page, '爱好');
    await pickOption(page, '音乐');
    await page.locator('.pro-field-popup-cancel').click();

    await expect(header(page)).toHaveCount(0);
    await expect.poll(() => lab(page, 'getValue', 'hobbies')).toEqual([]);
  });

  test('E2E-MP4: 清空按钮清空值且不打开弹层', async ({ page }) => {
    await lab(page, 'setValue', 'hobbies', ['阅读']);
    await expect(
      itemByLabel(page, '爱好').locator('.pro-field-display-clear')
    ).toBeVisible();

    await itemByLabel(page, '爱好').locator('.pro-field-display-clear').click();

    await expect(header(page)).toHaveCount(0);
    await expect.poll(() => lab(page, 'getValue', 'hobbies')).toEqual([]);
  });

  test('E2E-MP5: displayRender 渲染自定义内容并支持清空', async ({ page }) => {
    await lab(page, 'setValue', 'skills', ['前端']);
    const skillsItem = itemByLabel(page, '技能');
    await expect(skillsItem.locator('.lab-skill-chip')).toHaveText(['前端']);

    await openField(page, '技能');
    await expect(page.locator('.pro-field-popup-title')).toHaveText('选择技能');
    await pickOption(page, '设计');
    await page.locator('.pro-field-popup-confirm').click();

    await expect(skillsItem.locator('.lab-skill-chip')).toHaveText([
      '前端',
      '设计',
    ]);
    await skillsItem.locator('.pro-field-display-clear').click();
    await expect(skillsItem.locator('.lab-skill-chip')).toHaveCount(0);
    await expect(header(page)).toHaveCount(0);
  });

  test('E2E-MP6: 草稿选择过程中不触发必填校验，确认后无错误', async ({
    page,
  }) => {
    await openField(page, '爱好');
    await pickOption(page, '阅读');
    await expect(page.locator('.am-form-item-explain-error')).toHaveCount(0);

    await page.locator('.pro-field-popup-confirm').click();
    await expect(page.locator('.am-form-item-explain-error')).toHaveCount(0);
  });

  test('E2E-MP7: 禁用字段整行点击不打开弹层', async ({ page }) => {
    await itemByLabel(page, '城市').click();
    await expect(header(page)).toHaveCount(0);
    await expect.poll(() => lab(page, 'visible')).toBe(false);
  });

  test('E2E-MP8: dispose/cancel 不校验，确认后按 change 校验', async ({
    page,
  }) => {
    await openField(page, '受控');
    await lab(page, 'dispose');
    await expect(header(page)).toHaveCount(0);
    await expect(page.locator('.am-form-item-explain-error')).toHaveCount(0);

    await openField(page, '受控');
    await page.locator('.pro-field-popup-cancel').click();
    await expect(page.locator('.am-form-item-explain-error')).toHaveCount(0);

    await openField(page, '受控');
    await page.locator('.pro-field-popup-confirm').click();
    await expect(page.locator('.am-form-item-explain-error')).toHaveText(
      '请选择受控'
    );
  });

  test('E2E-MP9: 点击 label 与触发行均能打开弹层', async ({ page }) => {
    await itemByLabel(page, '技能')
      .locator('.am-form-item-label label')
      .click();
    await expect(header(page)).toBeVisible();
    await page.locator('.pro-field-popup-cancel').click();

    await itemByLabel(page, '爱好').locator('.pro-field-display').click();
    await expect(header(page)).toBeVisible();
  });

  test('E2E-MP10: 弹层具备 dialog 语义，label 关联行内可标注元素', async ({
    page,
  }) => {
    const label = itemByLabel(page, '爱好').locator(
      '.am-form-item-label label'
    );
    const targetId = await label.getAttribute('for');
    expect(targetId).toBeTruthy();
    // label for 指向行内实际存在的可标注元素
    await expect(page.locator(`#${targetId}`)).toHaveCount(1);

    await lab(page, 'setValue', 'hobbies', ['阅读']);
    await expect(
      itemByLabel(page, '爱好')
        .locator('.pro-field-display-clear')
        .getAttribute('aria-label')
    ).resolves.toBeTruthy();

    await openField(page, '爱好');
    await expect(page.locator('.am-drawer[role="dialog"]')).toBeVisible();
  });
});

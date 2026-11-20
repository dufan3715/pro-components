import { expect, test } from '@playwright/test';

const extensionPages = [
  '/vant-pro/components/pro-form/demos/extension-containers/',
  '/antd-vue-pro/components/pro-form/demos/extension-attrs-styles/',
  '/element-plus-pro/components/pro-form/demos/extension-nested-fields/',
  '/antdv-next-mobile-pro/components/pro-form/demos/extension-display-render/',
];

test.describe('docs 扩展 demo 快速校验', () => {
  for (const path of extensionPages) {
    test(`${path} 无页面异常`, async ({ page }) => {
      const errors: Error[] = [];
      page.on('pageerror', error => errors.push(error));

      await page.goto(path);
      await expect(page.locator('.vp-doc h1')).toBeVisible();
      expect(errors).toEqual([]);
    });
  }

  test('嵌套字段可动态增删，容器 demo 渲染扩展节点', async ({ page }) => {
    await page.goto(
      '/vant-pro/components/pro-form/demos/extension-nested-fields/'
    );
    await expect(page.locator('.ext-card')).toHaveCount(1);
    await expect(page.locator('input')).toHaveCount(1);

    await page.getByRole('button', { name: '添加邮箱字段' }).click();
    await expect(page.locator('input')).toHaveCount(2);
    await expect(page.locator('.ext-card')).toHaveCount(1);

    await page.getByRole('button', { name: '移除邮箱字段' }).click();
    await expect(page.locator('input')).toHaveCount(1);
  });

  test('属性 demo 将 data-* 落到 FormItem 与控件', async ({ page }) => {
    await page.goto(
      '/antd-vue-pro/components/pro-form/demos/extension-attrs-styles/'
    );
    await expect(page.locator('[data-row="account"]')).toHaveCount(1);
    await expect(page.locator('[data-component="account"]')).toHaveCount(1);
  });

  test('mobile displayRender 渲染自定义徽标', async ({ page }) => {
    await page.goto(
      '/antdv-next-mobile-pro/components/pro-form/demos/extension-display-render/'
    );
    await expect(page.locator('.ext-badge')).toHaveText('VIP 会员');
    await expect(page.locator('.mobile-demo-frame')).toBeVisible();
  });
});

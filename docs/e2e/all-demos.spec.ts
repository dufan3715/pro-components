import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const docsRoot = join(process.cwd(), 'docs');

/** 收集全部带 index.md 的 demo 页面路径 */
const collectDemoPaths = () => {
  const paths: string[] = [];
  for (const pkg of readdirSync(docsRoot)) {
    const componentsDir = join(docsRoot, pkg, 'components');
    let components: string[];
    try {
      components = readdirSync(componentsDir);
    } catch {
      continue;
    }
    for (const component of components) {
      const demosDir = join(componentsDir, component, 'demos');
      let demos: string[];
      try {
        demos = readdirSync(demosDir);
      } catch {
        continue;
      }
      for (const demo of demos) {
        try {
          if (readdirSync(join(demosDir, demo)).includes('index.md')) {
            paths.push(`/${pkg}/components/${component}/demos/${demo}/`);
          }
        } catch {
          // 非 demo 目录忽略
        }
      }
    }
  }
  return paths.sort();
};

test.describe('docs 全部 demo 快速校验', () => {
  test('所有 demo 页面可渲染且无页面异常', async ({ page }) => {
    test.setTimeout(180_000);
    const paths = collectDemoPaths();
    expect(paths.length).toBeGreaterThan(0);

    const errors: Error[] = [];
    page.on('pageerror', error => errors.push(error));

    for (const path of paths) {
      errors.length = 0;
      await page.goto(path);
      await expect(page.locator('.vp-doc h1')).toBeVisible();
      expect(errors, path).toEqual([]);
    }
  });
});

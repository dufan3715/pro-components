/**
 * 文档契约回归 —— 保证 README / 组件文档与弹层 API 同步
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => readFileSync(resolve(__dirname, path), 'utf-8');

const readme = read('../README.md');
const proFormDoc = read(
  '../../../docs/antdv-next-mobile-pro/components/pro-form/index.md'
);

describe('文档契约 · antdv-next-mobile-pro', () => {
  it('DOC-01: README 记录 dispose / cancel 的语义区分与 displayRender', () => {
    expect(readme).toContain('dispose()');
    expect(readme).toContain('`cancel()` 为“用户取消”');
    expect(readme).toContain('displayRender');
  });

  it('DOC-02: ProForm 文档记录校验隔离与自定义展示区', () => {
    expect(proFormDoc).toContain('校验隔离');
    expect(proFormDoc).toContain('displayRender');
    expect(proFormDoc).toContain('dispose()');
  });

  it('DOC-03: 文档不再承诺已移除的 close()', () => {
    expect(readme).not.toContain('formPopup.close');
    expect(proFormDoc).not.toContain('`close()`');
  });
});

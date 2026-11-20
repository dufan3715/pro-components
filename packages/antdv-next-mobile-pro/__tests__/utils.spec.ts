import { describe, it, expect } from 'vitest';
import { reactive } from 'vue';
import {
  getFieldDataKey,
  getFieldKey,
} from '../src/components/form/utils/fieldKey';
import { formatDisplayValue } from '../src/components/form/utils/display';
import {
  normalizeDisabled,
  resolveDisabled,
  resolveEffectiveDisabled,
} from '../src/components/form/utils/disabled';

describe('字段工具函数', () => {
  // UT-01 [判别]: 字段渲染 key 与对象身份绑定
  it('UT-01 [判别]: getFieldKey 对同一对象稳定，对字面量按值生成，响应式代理归一', () => {
    const field = { path: 'name' };
    expect(getFieldKey(field)).toBe(getFieldKey(field));
    expect(getFieldKey(field)).not.toBe(getFieldKey({ path: 'name' }));

    expect(getFieldKey('raw')).toBe('raw_raw');
    expect(getFieldKey(1)).toBe('raw_1');
    expect(getFieldKey(null)).toBe('raw_null');
    expect(getFieldKey(undefined)).toBe('raw_undefined');

    const state = reactive({ path: 'age' });
    expect(getFieldKey(state)).toBe(getFieldKey(state));
  });

  // UT-02 [判别]: 数据行 key 沿路径解析并保持行身份
  it('UT-02 [判别]: getFieldDataKey 命中数组行时按行身份生成，行重排后 key 不变', () => {
    const rowA = { name: 'a' };
    const rowB = { name: 'b' };
    const data = { list: [rowA, rowB] };
    const field = { path: 'list.0.name' };

    const keyA = getFieldDataKey(field, data);
    expect(String(keyA)).toContain(':name');

    // 行对象换位后同一行身份不变
    const reordered = { list: [rowB, rowA] };
    const movedField = { path: 'list.1.name' };
    expect(getFieldDataKey(movedField, reordered)).toBe(keyA);
  });

  // UT-03 [判别]: 数据行 key 的回退分支
  it('UT-03 [判别]: 路径缺失、数据缺失、非数组路径或行元素为原始值时回退字段身份', () => {
    const field = { path: 'list.0.name' };
    expect(getFieldDataKey(field, null)).toBe(getFieldKey(field));
    expect(getFieldDataKey(field, undefined)).toBe(getFieldKey(field));
    const noPath = {};
    expect(getFieldDataKey(noPath, { list: [{ name: 'a' }] })).toBe(
      getFieldKey(noPath)
    );

    // 路径不经过数组行
    expect(getFieldDataKey(field, { list: { name: 'a' } })).toBe(
      getFieldKey(field)
    );
    // 行元素为原始值
    expect(getFieldDataKey(field, { list: [1] })).toBe(getFieldKey(field));
    // 数组段不是下标
    const arrayPath = { path: 'list.name' };
    expect(getFieldDataKey(arrayPath, { list: [] })).toBe(
      getFieldKey(arrayPath)
    );
    // 行身份为对象但字段名使用 name 标识
    const named = { name: 'list.0.name' };
    expect(String(getFieldDataKey(named, { list: [{ name: 'a' }] }))).toContain(
      ':name'
    );
  });

  // UT-04 [判别]: 展示值格式化分支
  it('UT-04 [判别]: formatDisplayValue 覆盖空值、数组、对象与原始值', () => {
    expect(formatDisplayValue(null)).toBe('');
    expect(formatDisplayValue(undefined)).toBe('');
    expect(formatDisplayValue('')).toBe('');
    expect(formatDisplayValue(['a', null, 'b'])).toBe('["a",null,"b"]');
    expect(formatDisplayValue([])).toBe('');
    expect(formatDisplayValue([['a'], 'b'])).toBe('[["a"],"b"]');
    expect(formatDisplayValue({ label: '标签' })).toBe('{"label":"标签"}');
    expect(formatDisplayValue({ value: '值' })).toBe('{"value":"值"}');
    expect(formatDisplayValue({ label: null, value: null })).toBe(
      '{"label":null,"value":null}'
    );
    expect(formatDisplayValue({} as any)).toBe('');
    expect(formatDisplayValue(0)).toBe('0');
    expect(formatDisplayValue(false)).toBe('false');
  });

  // UT-05 [判别]: 禁用值归一化
  it('UT-05 [判别]: normalizeDisabled / resolveDisabled / resolveEffectiveDisabled 分支', () => {
    expect(normalizeDisabled('')).toBe(true);
    expect(normalizeDisabled('disabled')).toBe(true);
    expect(normalizeDisabled('false')).toBe(true);
    expect(normalizeDisabled(0)).toBe(false);
    expect(normalizeDisabled(false)).toBe(false);

    expect(resolveDisabled(undefined)).toBeUndefined();
    expect(resolveDisabled(null)).toBeUndefined();
    expect(resolveDisabled(false)).toBe(false);
    expect(resolveDisabled('disabled')).toBe(true);

    // 显式声明优先（含 false）
    expect(resolveEffectiveDisabled(false, true, true)).toBe(false);
    // 未声明时继承外层
    expect(resolveEffectiveDisabled(undefined, true, false)).toBe(true);
    // 外层未禁用时回退 Provider 默认
    expect(resolveEffectiveDisabled(undefined, false, 'disabled')).toBe(true);
    expect(resolveEffectiveDisabled(undefined, undefined, undefined)).toBe(
      false
    );
  });
});

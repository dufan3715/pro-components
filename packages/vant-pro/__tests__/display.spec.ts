import { describe, expect, it } from 'vitest';
import { formatDisplayValue } from '../src/components/form/utils/display';

describe('弹层展示值格式化', () => {
  // VP-F70 [判别]: 数组/对象默认 JSON 并保留类型
  it('VP-F70 [判别]: 数组与对象默认 JSON 展示', () => {
    expect(formatDisplayValue(null)).toBe('');
    expect(formatDisplayValue(undefined)).toBe('');
    expect(formatDisplayValue('')).toBe('');
    expect(formatDisplayValue(['a', null, 'b'])).toBe('["a",null,"b"]');
    expect(formatDisplayValue([])).toBe('');
    expect(formatDisplayValue({ a: 1 })).toBe('{"a":1}');
    expect(formatDisplayValue({})).toBe('');
    expect(formatDisplayValue(0)).toBe('0');
    expect(formatDisplayValue(false)).toBe('false');

    const circular: Record<string, any> = {};
    circular.self = circular;
    expect(formatDisplayValue(circular)).toBe('[object Object]');
  });
});

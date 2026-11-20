import { isPlainObject } from '../../../shared/core';

/** 安全 JSON 序列化，失败时回退字符串 */
const stringifyValue = (val: unknown): string => {
  try {
    const text = JSON.stringify(val);
    return text === undefined ? String(val) : text;
  } catch {
    return String(val);
  }
};

/**
 * 字段展示值格式化
 *
 * @description 将字段值转换为展示文本：空值、空数组与空对象返回空串；
 * 非空数组与普通对象使用 JSON，保留数据类型；其余值按字符串输出。
 *
 * @param val - 字段值
 * @returns 展示文本
 */
export const formatDisplayValue = (val: unknown): string => {
  if (val === null || val === undefined || val === '') return '';
  if (Array.isArray(val) || isPlainObject(val)) {
    if (Object.keys(val).length === 0) return '';
    return stringifyValue(val);
  }
  return String(val);
};

import { toValue } from 'vue';
import { isPlainObject } from '../../../shared/core';

type OptionLike = Record<string, any> | string | number;

const readText = (option: OptionLike): string => {
  if (typeof option === 'string' || typeof option === 'number') {
    return String(option);
  }
  const text = option.text ?? option.label ?? option.value;
  return text === null || text === undefined ? '' : String(text);
};

const readValue = (option: OptionLike): unknown =>
  typeof option === 'string' || typeof option === 'number'
    ? option
    : option.value;

const findOptionText = (
  options: unknown,
  target: unknown
): string | undefined => {
  if (!Array.isArray(options)) return undefined;
  for (const option of options) {
    if (Array.isArray(option)) {
      const found = findOptionText(option, target);
      if (found !== undefined) return found;
      continue;
    }
    if (typeof option === 'string' || typeof option === 'number') {
      if (option === target) return String(option);
      continue;
    }
    if (!isPlainObject(option)) continue;
    if (String(readValue(option)) === String(target)) {
      return readText(option);
    }
    const found = findOptionText(option.children, target);
    if (found !== undefined) return found;
  }
  return undefined;
};

const formatDate = (value: unknown): string | undefined => {
  if (!Array.isArray(value) || value.length === 0) return undefined;
  return value.filter(item => item !== null && item !== undefined).join('-');
};

const formatTime = (value: unknown): string | undefined => {
  if (!Array.isArray(value) || value.length === 0) return undefined;
  return value.filter(item => item !== null && item !== undefined).join(':');
};

const formatPicker = (value: unknown, columns: unknown): string | undefined => {
  if (!Array.isArray(value) || value.length === 0) return undefined;
  const labels = value.map(item => findOptionText(columns, item));
  return labels.every(Boolean) ? labels.join(' / ') : undefined;
};

const formatCascader = (
  value: unknown,
  options: unknown
): string | undefined => {
  if (!Array.isArray(value) || value.length === 0) return undefined;
  let nodes = options;
  const labels: string[] = [];
  for (const item of value) {
    if (!Array.isArray(nodes)) return undefined;
    const matched = nodes.find(option => {
      if (!isPlainObject(option)) return false;
      return String(readValue(option)) === String(item);
    });
    if (!isPlainObject(matched)) return undefined;
    labels.push(readText(matched));
    nodes = matched.children;
  }
  return labels.join(' / ');
};

const AREA_KEYS = ['province_list', 'city_list', 'county_list'] as const;

const formatArea = (value: unknown, areaList: unknown): string | undefined => {
  if (!Array.isArray(value) || value.length === 0) return undefined;
  if (!isPlainObject(areaList)) return undefined;
  const labels = value.map((item, index) => {
    const map = areaList[AREA_KEYS[index]];
    return isPlainObject(map) ? map[item as string] : undefined;
  });
  return labels.every(Boolean) ? labels.join(' / ') : undefined;
};

/**
 * 组件感知的默认展示文本
 *
 * @description 仅处理已知选择类组件的值形状；无法解析时返回 undefined，由调用方回退通用格式化。
 *
 * @param component - 字段组件名
 * @param value - 字段值
 * @param attrs - 字段配置属性
 * @returns 展示文本或 undefined
 */
export const defaultDisplayValue = (
  component: unknown,
  value: unknown,
  attrs: Record<string, any> = {}
): string | undefined => {
  switch (component) {
    case 'date-picker':
      return formatDate(value);
    case 'time-picker':
      return formatTime(value);
    case 'picker':
      return formatPicker(value, toValue(attrs.columns));
    case 'cascader':
      return formatCascader(value, toValue(attrs.options));
    case 'area':
      return formatArea(value, toValue(attrs.areaList));
    default:
      return undefined;
  }
};

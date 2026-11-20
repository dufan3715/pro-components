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

const findCascaderLabels = (
  options: unknown,
  target: unknown,
  labels: string[] = []
): string[] | undefined => {
  if (!Array.isArray(options)) return undefined;
  for (const option of options) {
    if (typeof option === 'string' || typeof option === 'number') {
      if (String(option) === String(target)) {
        return [...labels, String(option)];
      }
      continue;
    }
    if (!isPlainObject(option)) continue;
    const optionLabels = [...labels, readText(option)];
    if (String(readValue(option)) === String(target)) {
      return optionLabels;
    }
    const found = findCascaderLabels(option.children, target, optionLabels);
    if (found !== undefined) return found;
  }
  return undefined;
};

const formatCascader = (
  value: unknown,
  options: unknown
): string | undefined => {
  if (!Array.isArray(value)) {
    if (value === undefined || value === null || value === '') return undefined;
    const labels = findCascaderLabels(options, value);
    return labels?.join(' / ');
  }
  if (value.length === 0) return undefined;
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

/** 按行政层级取上级区划编码（省级补 0000，市级补 00） */
const getAreaAncestorCode = (code: string, level: number): string => {
  if (level === 0) return `${code.slice(0, 2)}0000`;
  if (level === 1) return `${code.slice(0, 4)}00`;
  return code;
};

/**
 * 解析单个区划编码的完整层级
 *
 * @description 先定位编码所属层级，再按编码前缀补齐省 / 市 / 区县标签；
 * 上级标签缺失时仅返回已解析出的层级。
 *
 * @param areaList - Vant Area 的 `areaList` 配置
 * @param target - 区划编码
 * @returns 从省到区县的标签数组；无法匹配时返回 undefined
 */
const resolveAreaCodeLabels = (
  areaList: Record<string, any>,
  target: unknown
): string[] | undefined => {
  if (target === undefined || target === null || target === '')
    return undefined;
  const code = String(target);
  for (let level = 0; level < AREA_KEYS.length; level++) {
    const map = areaList[AREA_KEYS[level]];
    if (!isPlainObject(map) || map[code] === undefined) continue;
    const labels: string[] = [];
    for (let index = 0; index <= level; index++) {
      const itemMap = areaList[AREA_KEYS[index]];
      const itemCode =
        index === level ? code : getAreaAncestorCode(code, index);
      const label = isPlainObject(itemMap) ? itemMap[itemCode] : undefined;
      if (label !== undefined) labels.push(String(label));
    }
    return labels.length > 0 ? labels : undefined;
  }
  return undefined;
};

const formatArea = (value: unknown, areaList: unknown): string | undefined => {
  if (!isPlainObject(areaList)) return undefined;
  if (!Array.isArray(value)) {
    return resolveAreaCodeLabels(areaList, value)?.join(' / ');
  }
  if (value.length === 0) return undefined;
  if (value.length === 1) {
    return resolveAreaCodeLabels(areaList, value[0])?.join(' / ');
  }
  const labels = value.map((item, index) => {
    const map = areaList[AREA_KEYS[index]];
    return isPlainObject(map) ? map[item as string] : undefined;
  });
  return labels.every(Boolean)
    ? labels.join(' / ')
    : resolveAreaCodeLabels(areaList, value[value.length - 1])?.join(' / ');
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

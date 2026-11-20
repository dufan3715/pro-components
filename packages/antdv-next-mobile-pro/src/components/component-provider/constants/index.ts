import type { RequiredComponentVars } from '../types';
import { defaultDisplayValue } from '../../form/utils/defaultDisplay';
import type { InjectionKey, Component } from 'vue';
import { type ComputedRef } from 'vue';

/** 全量 componentVars 注入通道：运行期新增的自定义组件键由此读取（按组件名取配置） */
export const INJECT_COMPONENT_VARS: InjectionKey<
  ComputedRef<Record<string, any> | undefined> | Record<string, any>
> = Symbol('COMPONENT_VARS');

/** 单个组件名的注入配置：注入 key、默认值与不接受 Provider 注入的键 */
export type InjectConfigEntry<T = any> = {
  injectionKey: InjectionKey<T>;
  default: T;
  /** 不接受 Provider 注入的键，注入层静默剔除 */
  ignoreProps?: readonly string[];
};

/** 内置组件名的注入配置表：每个组件名对应一份默认值，Provider 注入值与之合并 */
export const INJECT_CONFIG: {
  [key in keyof RequiredComponentVars]: InjectConfigEntry<
    RequiredComponentVars[key]
  >;
} = {
  'pro-form': {
    injectionKey: Symbol(''),
    // 表单实例由 `:form` 显式传入，`model` 取自表单实例的 formData
    ignoreProps: ['form', 'model'],
    default: { scrollToFirstError: true, contentAlign: 'end' },
  },
  'pro-form-item': {
    injectionKey: Symbol(''),
    // 字段标识逐字段解析
    ignoreProps: ['name'],
    default: { validateFirst: true },
  },
  'pro-field-popup': {
    injectionKey: Symbol(''),
    // 底部区域属于字段级内容
    ignoreProps: ['footer'],
    default: {
      placement: 'bottom',
      round: true,
      safeArea: true,
      destroyOnHidden: true,
    },
  },
  input: {
    injectionKey: Symbol(''),
    default: {
      maxlength: 100,
      allowClear: true,
      _localPlaceholderKey: 'input.placeholder',
    },
  },
  textarea: {
    injectionKey: Symbol(''),
    default: {
      maxlength: 200,
      showCount: true,
      allowClear: true,
      _localPlaceholderKey: 'input.placeholder',
    },
  },
  'input-password': {
    injectionKey: Symbol(''),
    default: {
      maxlength: 100,
      allowClear: true,
      _localPlaceholderKey: 'input.placeholder',
    },
  },
  'input-search': {
    injectionKey: Symbol(''),
    default: {
      allowClear: true,
    },
  },
  'input-number': {
    injectionKey: Symbol(''),
    default: {
      _localPlaceholderKey: 'input.placeholder',
    },
  },
  'input-otp': {
    injectionKey: Symbol(''),
    default: {},
  },
  select: {
    injectionKey: Symbol(''),
    default: {
      allowClear: true,
    },
  },
  cascader: {
    injectionKey: Symbol(''),
    default: {
      allowClear: true,
      displayFormatter: (value, context) =>
        defaultDisplayValue('cascader', value, context?.attrs),
    },
  },
  picker: {
    injectionKey: Symbol(''),
    default: {
      allowClear: true,
      displayFormatter: (value, context) =>
        defaultDisplayValue('picker', value, context?.attrs),
    },
  },
  'date-picker': {
    injectionKey: Symbol(''),
    default: {
      allowClear: true,
      displayFormatter: value => defaultDisplayValue('date-picker', value),
    },
  },
  'time-picker': {
    injectionKey: Symbol(''),
    default: {
      allowClear: true,
      _localPlaceholderKey: 'timePicker.placeholder',
      displayFormatter: value => defaultDisplayValue('time-picker', value),
    },
  },
  calendar: {
    injectionKey: Symbol(''),
    default: { poppable: true, trigger: true, allowClear: true },
  },
  'checkbox-group': {
    injectionKey: Symbol(''),
    default: {},
  },
  checkbox: {
    injectionKey: Symbol(''),
    default: { modelProp: 'checked' },
  },
  'radio-group': {
    injectionKey: Symbol(''),
    default: {},
  },
  switch: {
    injectionKey: Symbol(''),
    default: { modelProp: 'checked' },
  },
  slider: {
    injectionKey: Symbol(''),
    default: {},
  },
  rate: {
    injectionKey: Symbol(''),
    default: { allowClear: true },
  },
  selector: {
    injectionKey: Symbol(''),
    default: {},
  },
  segmented: {
    injectionKey: Symbol(''),
    default: {},
  },
  upload: {
    injectionKey: Symbol(''),
    default: { modelProp: 'fileList' },
  },
  signature: {
    injectionKey: Symbol(''),
    // 签名组件无 v-model，签名图经 `confirm` 事件载荷回写字段值
    default: {
      modelProp: '',
      popupConfirmEventName: 'onConfirm',
      popupCancelEventName: 'onClear',
      popupConfirmPayload: (args: any[]) => args[0]?.image,
    },
  },
};

/** 自定义组件映射的注入 key：ProComponentProvider 注入，BaseField 解析组件时优先取用 */
export const INJECT_COMPONENTS: InjectionKey<
  | ComputedRef<Partial<Record<string, Component>> | undefined>
  | Partial<Record<string, Component>>
> = Symbol('INJECT_COMPONENTS');

/** 内置集合之外的组件名经此登记的注入通道，无原型链 */
const DYNAMIC_INJECT_CONFIG: Record<string, InjectConfigEntry> =
  Object.create(null);

/**
 * 按组件名取注入配置
 *
 * @description 先查内置配置表，再查动态登记的通道；未登记时返回 `undefined`。
 *
 * @param key - 组件名
 * @returns 对应的注入配置；未登记时为 `undefined`
 */
export const getInjectConfig = (key: string): InjectConfigEntry | undefined => {
  return (
    (INJECT_CONFIG as Record<string, InjectConfigEntry>)[key] ||
    DYNAMIC_INJECT_CONFIG[key]
  );
};

/**
 * 按组件名取注入配置，未登记时补建
 *
 * @description 补建的通道使用独立的 Symbol 注入 key 与空默认值，同一组件名重复调用返回同一配置。
 *
 * @param key - 组件名
 * @returns 已存在或新建的注入配置
 */
export const ensureInjectConfig = (key: string): InjectConfigEntry => {
  const existing = getInjectConfig(key);
  if (existing) return existing;
  const created: InjectConfigEntry = {
    injectionKey: Symbol(`dynamic:${key}`),
    default: {},
  };
  DYNAMIC_INJECT_CONFIG[key] = created;
  return created;
};

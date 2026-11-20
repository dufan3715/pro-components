import {
  computed,
  inject,
  mergeProps,
  toValue,
  type ComputedRef,
  type MaybeRefOrGetter,
} from 'vue';
import { formItemProps, type FormItemProps } from '../../../shared/ui';
import { isPlainObject, resolveFieldIdentity } from '../../../shared/core';
import { INJECT_CONFIG } from '../../component-provider/constants';
import { FORM_ITEM_SLOT_KEYS } from '../constants';
import type { Base, Field } from '../types';

const formItemPropKeySet = new Set<string>(Object.keys(formItemProps()));
const formItemSlotKeySet = new Set<string>(FORM_ITEM_SLOT_KEYS);

/** 单个字段拆解后的渲染分组 */
export interface GroupedField {
  /** 解析后的字段标识（`name` 优先于 `path`） */
  path: string;
  /** 透传给 FormItem 的属性 */
  formItemProps: FormItemProps;
  /** 归属 FormItem 的插槽 */
  formItemSlots: Record<string, any>;
  /** 透传给输入组件的属性（含组件插槽） */
  componentProps: Record<string, any>;
  /** 该字段的外层包裹容器 */
  formItemContainer?: Base['formItemContainer'];
  /** 字段原始对象，供实例登记与访问器挂载使用 */
  rawField: Field;
}

/** 将单个字段配置拆分为 formItem / component / slots 分组 */
const groupField = (
  field: Field,
  rawInject: Record<string, any>
): GroupedField => {
  let itemProps: Record<string, any> = {};
  const componentProps: Record<string, any> = { slots: {} };
  const formItemSlots: Record<string, any> = {};

  if (isPlainObject(field)) {
    // prettier-ignore
    const { path: _path, name: _name, fields, formItemClass, formItemStyle, hidden, slots = {}, formItemDataAttrs = {}, componentDataAttrs = {}, extraProps, formItemContainer, ...rest } = field as any;

    // prettier-ignore
    const { class: injectClassName, style: injectStyle, formItemContainer: injectFormItemContainer, ...injectRest } = rawInject;

    itemProps = mergeProps(
      injectRest as any,
      { class: injectClassName, style: injectStyle },
      { class: toValue(formItemClass), style: toValue(formItemStyle) },
      formItemDataAttrs
    );

    // 字段级容器优先，回退注入级配置
    const container = formItemContainer ?? injectFormItemContainer;

    Object.keys(rest).forEach(k => {
      if (formItemPropKeySet.has(k)) {
        itemProps[k] = rest[k];
      } else {
        componentProps[k] = rest[k];
      }
    });

    // 弹层字段默认整行可点并展示行尾箭头，字段显式指定时以字段配置为准
    if (componentProps.popup) {
      if (itemProps.clickable === undefined) {
        itemProps.clickable = true;
      }
      if (itemProps.arrow === undefined) {
        itemProps.arrow = true;
      }
    }

    Object.assign(componentProps, componentDataAttrs);
    Object.keys(slots).forEach(k => {
      if (formItemSlotKeySet.has(k)) {
        formItemSlots[k] = slots[k];
      } else {
        componentProps.slots[k] = slots[k];
      }
    });

    return {
      path: resolveFieldIdentity(field),
      formItemProps: itemProps as FormItemProps,
      formItemSlots,
      componentProps,
      formItemContainer: container,
      rawField: field,
    };
  }

  return {
    path: resolveFieldIdentity(field),
    formItemProps: itemProps as FormItemProps,
    formItemSlots,
    componentProps,
    rawField: field,
  };
};

/**
 * 将 fields 配置数组逐个拆分为 formItem / component / slots 分组
 *
 * @description
 * 1. 响应式集成 ProComponentProvider 的 `pro-form-item` 全局变量配置；
 * 2. 剥离 `extraProps`（用户自定义字段标识袋）：保留在字段原始对象上供业务层存取，不落入 componentProps 透传；
 * 3. 宿主 FormItem 声明过的属性键归 FormItem，其余键归控件。
 *
 * @param {ComputedRef<Field[]>} validFields - 已过滤隐藏字段的字段配置数组
 * @returns 字段渲染分组数组
 */
export function useGroupFieldAttrs(validFields: ComputedRef<Field[]>) {
  const config = INJECT_CONFIG['pro-form-item'];
  const injectFormItemProps = inject(config.injectionKey, config.default);

  return computed<GroupedField[]>(() => {
    const rawInject = toValue(injectFormItemProps) || {};
    return validFields.value.map(field => groupField(field, rawInject));
  });
}

/**
 * 将单个字段配置拆分为 formItem / component / slots 分组
 *
 * @description 拆分规则与 `useGroupFieldAttrs` 一致，结果依赖该字段自身配置与 Provider 的 `pro-form-item` 默认值。
 *
 * @param {MaybeRefOrGetter<Field>} field - 待拆分的字段配置
 * @returns {ComputedRef<GroupedField>} 单字段渲染分组
 */
export function useGroupedField(field: MaybeRefOrGetter<Field>) {
  const config = INJECT_CONFIG['pro-form-item'];
  const injectFormItemProps = inject(config.injectionKey, config.default);

  return computed<GroupedField>(() =>
    groupField(toValue(field), toValue(injectFormItemProps) || {})
  );
}

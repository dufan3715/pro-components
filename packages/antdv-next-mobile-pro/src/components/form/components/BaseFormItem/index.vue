<script lang="ts" setup>
/**
 * 单字段行渲染组件
 *
 * @component BaseFormItem
 *
 * 将单个字段配置渲染为 FormItem 与控件，支持：
 * - 字段属性分流（formItem / component / slots）
 * - 嵌套字段递归渲染（交由 BaseFormItems）
 * - FormItem / 控件实例登记
 *
 * @param {Field} field - 字段配置
 * @param {boolean} [disabled] - 上层下发的禁用状态
 * @param {Function} [setFormItemRef] - FormItem 实例登记回调
 * @param {Function} [setComponentRef] - 控件实例登记回调
 *
 * @internal
 */
import { computed, ref, toValue, watch } from 'vue';
import { toPath } from '../../../../shared/core';
import { FormItem } from '../../../../shared/ui';
import type { Field, SlotComponentType } from '../../types';
import BaseField from '../BaseField/index.vue';
import BaseFormItems from '../BaseFormItems/index.vue';
import ContainerFragment from '../ContainerFragment/index.vue';
import SlotComponent from '../SlotComponent/index.vue';
import { useGroupedField } from '../../hooks/useGroupFieldAttrs';
import { resolveDisabled } from '../../utils/disabled';

defineOptions({ name: 'BaseFormItem', inheritAttrs: false });

type Props = {
  /** 字段配置 */
  field: Field;
  /** 上层下发的禁用状态 */
  disabled?: boolean;
  /** FormItem 实例登记回调 */
  setFormItemRef?: (field: Field, el: any, getFormItemProps: () => any) => void;
  /** 控件实例登记回调 */
  setComponentRef?: (field: Field, el: any) => void;
};

const props = withDefaults(defineProps<Props>(), {
  disabled: undefined,
  setFormItemRef: undefined,
  setComponentRef: undefined,
});

const grouped = useGroupedField(() => props.field);

/** 宿主 FormItem 的字段标识：无字段标识时不注册表单域 */
const fieldName = computed(() =>
  grouped.value.path ? toPath(grouped.value.path) : undefined
);

/** 生效的禁用状态：字段级声明（含 `false`）优先，未声明时沿用上层 */
const effectiveDisabled = computed(
  () =>
    resolveDisabled(toValue((props.field as any).disabled)) ?? props.disabled
);

/** 弹层标题缺省值：FormItem 层的字段标签 */
const popupLabel = computed(
  () => grouped.value.formItemProps.label as SlotComponentType | undefined
);

/** 控件级配置身份：字符串组件名；组件对象无 Provider 配置，使用固定值 */
const componentKey = computed(() => {
  const component = toValue((props.field as any).component);
  return typeof component === 'string'
    ? `string:${component}`
    : 'component-object';
});

/** 弹层字段固定 change 校验触发，避免 Form/字段级 blur 配置影响确认校验 */
const effectiveFormItemProps = computed(() => {
  const base = grouped.value.formItemProps;
  return (
    toValue((props.field as any).popup)
      ? { ...base, validateTrigger: 'change' }
      : base
  ) as typeof base;
});

const setItemRef = (el: any) => {
  props.setFormItemRef?.(props.field, el, () => effectiveFormItemProps.value);
};

const fieldRef = ref<any>();

const setFieldRef = (el: any) => {
  fieldRef.value = el;
  props.setComponentRef?.(props.field, el);
};

/**
 * 整行点击：弹层字段由此打开弹层（非弹层字段的 openPopup 为空操作）。
 * 字段显式 `clickable: false` 时不响应整行点击，仅保留触发行自身点击。
 */
const onItemClick = () => {
  if (toValue(grouped.value.formItemProps.clickable) === false) return;
  fieldRef.value?.openPopup?.();
};

// 字段对象变化后，实例访问器归属当前字段
watch(
  () => props.field,
  (next, prev) => {
    if (!prev || prev === next) return;
    props.setFormItemRef?.(prev, null, () => grouped.value.formItemProps);
    props.setComponentRef?.(prev, null);
  },
  { flush: 'pre' }
);
</script>

<template>
  <ContainerFragment
    :component="grouped.formItemContainer"
    :path="grouped.path"
  >
    <FormItem
      v-bind="effectiveFormItemProps"
      :ref="setItemRef"
      :name="fieldName"
      @click="onItemClick"
    >
      <template
        v-for="(slot, name) in grouped.formItemSlots"
        :key="name"
        #[name]="scoped"
      >
        <SlotComponent
          :path="grouped.path"
          v-bind="scoped || {}"
          :component="slot"
        />
      </template>
      <BaseFormItems
        v-if="props.field.fields"
        :fields="props.field.fields"
        :disabled="effectiveDisabled"
      />
      <BaseField
        v-else
        :key="componentKey"
        :ref="setFieldRef"
        v-bind="grouped.componentProps"
        :path="grouped.path"
        :disabled="effectiveDisabled"
        :label="popupLabel"
      />
    </FormItem>
  </ContainerFragment>
</template>

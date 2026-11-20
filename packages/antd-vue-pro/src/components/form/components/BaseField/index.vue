<script lang="ts" setup>
/**
 * 字段级渲染组件，负责将 field 配置渲染为实际的输入组件
 *
 * @component BaseField
 *
 * ## 核心职责
 *
 * 1. **组件解析**：按优先级解析要渲染的组件（teleport 插槽 > 自定义组件 > 内置组件映射 > 原始值）
 * 2. **v-model 双向绑定**：通过 computed getter/setter 将组件值与 formData 的深层路径绑定
 * 3. **valueFormatter 处理**：支持 get/set 格式化函数，用于数据转换（如日期格式化）
 * 4. **属性合并**：将注入的默认 props、组件传入的 attrs 合并为最终属性
 *
 * ## 组件解析优先级
 *
 * ```
 * teleport 组件（ProForm 插槽注入）
 *   ↓ 未匹配
 * 自定义组件（ProComponentProvider 的 componentMap）
 *   ↓ 未匹配
 * 内置组件映射（componentMap: input → Input, select → Select ...）
 *   ↓ 未匹配
 * 原始 component 值（可能是字符串或 Vue 组件对象）
 * ```
 *
 * @param {string | Component} [component] - 组件名或组件对象
 * @param {string} [path] - 字段路径，用于绑定表单数据
 *
 * @slot default - 默认插槽（透传给组件）
 */
import {
  type Component,
  computed,
  inject,
  mergeProps,
  onBeforeUnmount,
  ref,
  toValue,
} from 'vue';
import {
  cloneDeep,
  getObject,
  omitBy,
  useReactiveAttrs,
} from '../../../../shared/core';
import {
  useInjectDisabled,
  useInjectFormItemContext,
  useProvideFormItemContext,
} from '../../../../shared/ui';
import type { Field } from '../../types';
import ContainerFragment from '../ContainerFragment/index.vue';
import SlotComponent from '../SlotComponent/index.vue';
import { componentMap, InjectionFormSlotsKey } from '../../constants';
import {
  INJECT_COMPONENT_VARS,
  INJECT_COMPONENTS,
  getInjectConfig,
} from '../../../component-provider/constants';
import { useForm } from '../../hooks/useForm';
import { getInitProps, warnUnknownComponent } from './utils';

const cloneDeepIfObject = (val: unknown) =>
  // 原始值直接传递，引用值克隆快照
  typeof val === 'object' && val !== null ? cloneDeep(val) : val;

/** SameValueZero 同值判定（`0` / `-0`、`NaN` / `NaN` 视为同值） */
const isSameValue = (a: unknown, b: unknown) => a === b || (a !== a && b !== b);

defineOptions({ name: 'BaseField', inheritAttrs: false });

type Props = {
  /** 组件名或组件对象 */
  component?: string | Component;
  /** 字段路径，用于绑定表单数据 */
  path?: string;
};
const props = withDefaults(defineProps<Props>(), {
  component: undefined,
  path: '',
});

const form = useForm(false);

const componentRef = ref<any>();

const emit = defineEmits<{
  (e: 'field-value-change', value: unknown): void;
}>();

/*
 * 派生 FormItem 校验上下文：保留父级 id、clearValidate 与 blur 通路，变更回调置空。
 * 控件（含包装组件内部与插槽内的宿主控件）的值变更统一经字段事件回传一次。
 */
const formItemContext = useInjectFormItemContext();
useProvideFormItemContext({
  id: formItemContext.id,
  onFieldBlur: formItemContext.onFieldBlur,
  onFieldChange: () => {},
  clearValidate: formItemContext.clearValidate,
});

// 宿主 FormItem 下发的字段 id，作为控件 id 的默认值
const formItemId = computed(() => toValue(formItemContext.id));

/*
 * 值变更通知按微任务合并：同一 tick 多次写入只回传最后一次；
 * 组件卸载时未发送的通知不再发出
 */
let pendingChange = false;
let pendingChangeValue: unknown;
const triggerFormItemChange = (value: unknown) => {
  pendingChangeValue = value;
  if (pendingChange) return;
  pendingChange = true;
  queueMicrotask(() => {
    if (!pendingChange) return;
    pendingChange = false;
    emit('field-value-change', pendingChangeValue);
  });
};
onBeforeUnmount(() => {
  pendingChange = false;
});

const attrs: any = useReactiveAttrs();

/**
 * 全局默认配置注入：按组件名与 picker 修饰段分别解析注入通道，inject 须在 setup 同步期调用。
 * 组件名与 `picker` 仅取 setup 期初始值——运行期变更不会切换 Provider 的默认值预设
 * （`date-picker.month` 等子类型预设需在初始渲染前确定）。
 * `date-picker` 的 picker 缺省时按 `date` 段解析子类型预设。
 */
const pickerVal = attrs.picker;
const baseConfigKey =
  typeof props.component === 'string' ? props.component : '';
const pickerConfigKey =
  pickerVal || (baseConfigKey === 'date-picker' ? 'date' : '');
const subtypeConfigKey =
  baseConfigKey && pickerConfigKey ? `${baseConfigKey}.${pickerConfigKey}` : '';
const baseInjectConfig = baseConfigKey
  ? getInjectConfig(baseConfigKey)
  : undefined;
const subtypeInjectConfig = subtypeConfigKey
  ? getInjectConfig(subtypeConfigKey)
  : undefined;

const baseInjectProps = baseInjectConfig
  ? inject(baseInjectConfig.injectionKey as any, baseInjectConfig.default)
  : undefined;
const subtypeInjectProps = subtypeInjectConfig
  ? inject(subtypeInjectConfig.injectionKey as any, subtypeInjectConfig.default)
  : undefined;
// 全量 componentVars：运行期新增的自定义组件键由此兜底读取
const componentVars = inject(INJECT_COMPONENT_VARS, undefined);

// setter: 向 formData 写入值，支持 valueFormatter / valueFormatter.set 转换
const value = computed({
  get() {
    let val = form.getFormData?.(props.path);
    const { valueFormatter } = groupedAttrs.value;
    if (
      typeof valueFormatter === 'object' &&
      typeof valueFormatter.get === 'function'
    ) {
      val = valueFormatter.get(val);
    }
    return val;
  },
  set(val) {
    let newVal = val;
    const { valueFormatter } = groupedAttrs.value;
    const setFormatter =
      typeof valueFormatter === 'function'
        ? valueFormatter
        : typeof valueFormatter === 'object' &&
            typeof valueFormatter?.set === 'function'
          ? valueFormatter.set
          : undefined;
    const oldVal = form.getFormData?.(props.path);

    if (setFormatter) {
      // 旧值仅在 set 转换函数声明双形参时注入
      newVal = setFormatter(
        val,
        setFormatter.length > 1 ? cloneDeepIfObject(oldVal) : undefined
      );
    }
    if (!isSameValue(newVal, oldVal)) {
      form.setFormData?.(props.path, newVal);
      triggerFormItemChange(newVal);
    }
    // 字段配置/attrs 传入的 onUpdate:* 监听器与内部写值组合回放，参数为组件原始 emit 值
    const { onUpdateValue } = groupedAttrs.value;
    if (typeof onUpdateValue === 'function') {
      onUpdateValue(val);
    } else if (Array.isArray(onUpdateValue)) {
      onUpdateValue.forEach(listener => listener(val));
    }
  },
});

const parentDisabled = useInjectDisabled();

/*
 * 将注入的默认 props、外部传入的 attrs、field 配置合并为最终属性
 * 属性分为三类：绑定属性（v-model）、组件属性（传递给组件）、插槽（动态渲染）
 */
const groupedAttrs = computed(() => {
  // 库内置默认（基础键 → 子类型键）之后再铺项目配置，项目配置始终覆盖库默认
  const currentInjectProps = {
    ...getObject(toValue(baseInjectProps)),
    ...getObject(toValue(subtypeInjectProps)),
    ...getObject(toValue(componentVars)?.[baseConfigKey]),
    ...getObject(toValue(componentVars)?.[subtypeConfigKey]),
  };
  const initProps = getInitProps(
    { component: props.component, picker: attrs.picker } as Field,
    currentInjectProps
  );
  const effectiveModelProp = attrs.modelProp ?? initProps.modelProp ?? 'value';
  // 未赋值（undefined）的键不作为显式值下发，保留注入默认值与占位符兜底
  const definedAttrs = omitBy(attrs, value => value === undefined);
  const mergedProps = mergeProps(
    formItemId.value ? { id: formItemId.value } : {},
    initProps,
    definedAttrs,
    { class: attrs.componentClass, style: attrs.componentStyle },
    { disabled: attrs.disabled ?? parentDisabled.value ?? initProps.disabled },
    { modelProp: effectiveModelProp }
  ) as Required<Field>;

  // prettier-ignore
  const { valueFormatter, modelProp, slots, componentClass, componentStyle, componentContainer, [effectiveModelProp]: _modelVal, [`onUpdate:${effectiveModelProp}`]: onUpdateValue, ...bindAttrs } = mergedProps as any;

  return {
    attrs: bindAttrs,
    slots,
    componentContainer,
    modelProp,
    valueFormatter,
    onUpdateValue,
  };
});

// 从 ProForm 插槽注入的 slots 集合（优先级最高）
const injectedFormSlots = inject(InjectionFormSlotsKey, undefined);

// 从 ProComponentProvider 注入的自定义组件映射
const customComponents = inject(INJECT_COMPONENTS, {});

/*
 * 按优先级解析最终要渲染的组件：
 * ProForm 插槽 → 自定义组件映射 → 内置组件映射 → 原始 component 值
 */
const is = computed(() => {
  const teleportSlot = props.path && injectedFormSlots?.value?.[props.path];
  if (teleportSlot) return teleportSlot;
  if (typeof props.component === 'string') {
    const resolved =
      toValue(customComponents as any)?.[props.component] ||
      (componentMap as any)[props.component];
    if (resolved) return resolved;
    warnUnknownComponent(props.component);
    return props.component;
  }
  return props.component;
});

defineExpose({
  getComponentRef: () => componentRef.value,
  getComponentComputedProps: () => groupedAttrs.value.attrs as any,
});
</script>

<template>
  <ContainerFragment
    :component="groupedAttrs.componentContainer"
    :path="props.path"
  >
    <component
      :is="is"
      v-if="is"
      v-bind="groupedAttrs.attrs"
      ref="componentRef"
      v-model:[`${groupedAttrs.modelProp}`]="value"
      :path="props.path"
    >
      <template
        v-for="(slot, name) in groupedAttrs.slots"
        :key="name"
        #[name]="scoped"
      >
        <SlotComponent :path="props.path" v-bind="scoped" :component="slot" />
      </template>
    </component>
  </ContainerFragment>
</template>

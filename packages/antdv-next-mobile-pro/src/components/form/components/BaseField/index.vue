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
 * @param {boolean} [disabled] - 上层下发的禁用状态
 *
 * @slot default - 默认插槽（透传给组件）
 */

import {
  type Component,
  computed,
  getCurrentInstance,
  inject,
  mergeProps,
  onBeforeUnmount,
  ref,
  toValue,
} from 'vue';
import {
  callListeners,
  cloneDeep,
  isPlainObject,
  getObject,
  omitBy,
  useReactiveAttrs,
} from '../../../../shared/core';
import type { Field as FieldType, SlotComponentType } from '../../types';
import ContainerFragment from '../ContainerFragment/index.vue';
import FieldDisplay from '../FieldDisplay/index.vue';
import SlotComponent from '../SlotComponent/index.vue';
import { componentMap, InjectionFormSlotsKey } from '../../constants';
import {
  INJECT_COMPONENT_VARS,
  INJECT_COMPONENTS,
  INJECT_CONFIG,
  getInjectConfig,
} from '../../../component-provider/constants';
import { useForm } from '../../hooks/useForm';
import { formatDisplayValue } from '../../utils/display';
import { provideDisplayFormItemInputContext } from '../../utils/formItemContext';
import { getInitProps, warnUnknownComponent } from './utils';
import { resolveDisabled } from '../../utils/disabled';
import {
  useFormItemInputContext,
  useHostDisabled,
} from '../../../../shared/ui';
import type { DisplayRenderContext, FieldPopupConfig } from '../../types';
import type { FormPopupInternal } from '../../hooks/useFormPopup';

const cloneDeepIfObject = (val: unknown) =>
  // 原始值直接传递，引用值克隆快照
  typeof val === 'object' && val !== null ? cloneDeep(val) : val;

/** 合并 Provider 与字段级 popup：对象逐键合并，布尔表示开关 */
const mergePopupConfig = (base: unknown, override: unknown): unknown => {
  if (override === undefined) return base;
  if (override === true) return isPlainObject(base) ? base : true;
  if (override === false) return false;
  if (isPlainObject(base) && isPlainObject(override)) {
    return { ...base, ...override };
  }
  return override;
};

defineOptions({ name: 'BaseField', inheritAttrs: false });

type Props = {
  /** 组件名或组件对象 */
  component?: string | Component;
  /** 字段路径，用于绑定表单数据 */
  path?: string;
  /** 上层下发的禁用状态 */
  disabled?: boolean;
  /** 字段标签，作为弹层标题的缺省值 */
  label?: SlotComponentType;
};
const props = withDefaults(defineProps<Props>(), {
  component: undefined,
  path: '',
  disabled: undefined,
  label: undefined,
});

const form = useForm(false);

const componentRef = ref<any>();

const attrs: any = useReactiveAttrs();

/**
 * 全局默认配置注入：按组件名解析注入通道，inject 须在 setup 同步期调用。
 * 组件名仅取 setup 期初始值——运行期变更不会切换 Provider 的默认值预设。
 */
const configKey = typeof props.component === 'string' ? props.component : '';
const injectConfig = configKey ? getInjectConfig(configKey) : undefined;
const rawInjectComponentProps = injectConfig
  ? inject(injectConfig.injectionKey, injectConfig.default)
  : ref({});
// 全量 componentVars：运行期新增的自定义组件键由此兜底读取
const componentVars = inject(INJECT_COMPONENT_VARS, undefined);

// 从 ProForm 插槽注入的 slots 集合（优先级最高）
const injectedFormSlots = inject(InjectionFormSlotsKey, undefined);

// 从 ProComponentProvider 注入的自定义组件映射
const customComponents = inject(INJECT_COMPONENTS, {});

// 宿主 FormItem 上下文：触发行复用其 id，弹层关闭时触发 blur 校验
const formItem = useFormItemInputContext();
const formItemId = computed(() => formItem.id.value);
// 宿主禁用上下文（Form / ConfigProvider）：未在字段上声明禁用时沿用它
const formDisabled = useHostDisabled(() => undefined);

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
    return undefined;
  }
  return props.component;
});

/*
 * 控件目标类型：
 * - builtin：componentMap 内置组件，字段路径不注入控件属性
 * - custom：自定义组件对象、componentMap 覆盖项与 ProForm 插槽，额外接收字段路径
 */
const controlKind = computed<'builtin' | 'custom'>(() => {
  if (props.path && injectedFormSlots?.value?.[props.path]) return 'custom';
  if (typeof props.component !== 'string') return 'custom';
  const customMap = toValue(customComponents) as any;
  if (customMap?.[props.component]) return 'custom';
  return 'builtin';
});

// v-model 双向绑定到 formData 的深层路径：读取经 valueFormatter.get，写入经 valueFormatter / valueFormatter.set
const value = computed({
  get() {
    let val = form?.getFormData?.(props.path);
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

    if (setFormatter) {
      // 仅当 set 转换函数需要旧值参数时，才获取旧值上下文
      const oldVal =
        setFormatter.length > 1
          ? cloneDeepIfObject(form?.getFormData?.(props.path))
          : undefined;
      newVal = setFormatter(val, oldVal);
    }
    form?.setFormData?.(props.path, newVal);
    /*
     * 字段配置/attrs 传入的 onUpdate:* 监听器与内部写值组合回放，参数为组件原始 emit 值；
     * 内层控件事件经控件绑定对象直连此 setter
     */
    callListeners(groupedAttrs.value.onUpdateValue, val);
  },
});

/*
 * 将注入的默认 props、外部传入的 attrs、field 配置合并为最终属性
 * 属性分为三类：绑定属性（v-model）、组件属性（传递给组件）、插槽（动态渲染）
 */
const groupedAttrs = computed(() => {
  const currentInjectProps = {
    ...getObject(toValue(rawInjectComponentProps)),
    ...(configKey ? getObject(toValue(componentVars)?.[configKey]) : {}),
  };
  const initProps = getInitProps(
    { component: props.component } as FieldType,
    currentInjectProps
  );
  const effectiveModelProp = String(
    attrs.modelProp ?? initProps.modelProp ?? 'value'
  );
  /*
   * 禁用取值：字段/上级下发值优先，未声明（undefined/null）时取 Provider 注入默认值；
   * 两者都未声明时不下发该键，控件回退宿主 Form / ConfigProvider 的禁用上下文
   */
  const effectiveDisabled =
    resolveDisabled(props.disabled) ?? resolveDisabled(initProps.disabled);
  const disabledProps =
    effectiveDisabled === undefined ? {} : { disabled: effectiveDisabled };

  const mergedProps = mergeProps(
    initProps,
    // 未赋值（undefined）的键不作为显式值下发，保留注入默认值与占位符兜底
    omitBy(attrs, (value: unknown) => value === undefined),
    { class: attrs.componentClass, style: attrs.componentStyle },
    disabledProps
  ) as Record<string, any>;
  const resolvedPopup = mergePopupConfig(currentInjectProps.popup, attrs.popup);

  // prettier-ignore
  const { valueFormatter, displayFormatter, displayRender, popupConfirmEventName, popupCancelEventName, popupConfirmPayload, popup: _popup, modelProp: _modelProp, slots, componentClass: _componentClass, componentStyle: _componentStyle, componentContainer, [effectiveModelProp]: _modelVal, [`onUpdate:${effectiveModelProp}`]: onUpdateValue, ...bindAttrs } = mergedProps;
  const popup = resolvedPopup;

  /*
   * 弹层提交语义：确认事件可先经载荷适配写入草稿，再关闭弹层；
   * 取消事件直接关闭，字段与 Provider 的同名监听器继续回放
   */
  const normalizedAttrs = { ...bindAttrs };
  if (popup && popupConfirmEventName) {
    const confirmEvent = normalizedAttrs[popupConfirmEventName];
    normalizedAttrs[popupConfirmEventName] = (...args: any[]) => {
      const next = popupConfirmPayload?.(args);
      if (next !== undefined) formPopup.value?.updateValue(next);
      formPopup.value?.confirm();
      callListeners(confirmEvent, ...args);
    };
  }
  if (popup && popupCancelEventName) {
    const cancelEvent = normalizedAttrs[popupCancelEventName];
    normalizedAttrs[popupCancelEventName] = (...args: any[]) => {
      formPopup.value?.cancel();
      callListeners(cancelEvent, ...args);
    };
  }

  /*
   * 弹层模式：清空能力由触发行提供，`allowClear` 从控件绑定中剥离，
   * 避免下发给不支持该属性的控件
   */
  let clearable: boolean | undefined;
  if (popup) {
    clearable =
      normalizedAttrs.allowClear === undefined
        ? true
        : Boolean(normalizedAttrs.allowClear);
    delete normalizedAttrs.allowClear;
  }

  return {
    attrs: normalizedAttrs,
    slots,
    componentContainer,
    modelProp: effectiveModelProp,
    valueFormatter,
    displayFormatter,
    displayRender,
    popup,
    clearable,
    disabled: effectiveDisabled,
    onUpdateValue,
  };
});

/** 控件绑定属性：组件属性 + v-model 通道（自定义控件与插槽额外接收字段路径） */
const controlAttrs = computed(() => {
  const grouped = groupedAttrs.value;
  const bindings: Record<string, any> = { ...grouped.attrs };
  if (controlKind.value === 'custom') {
    bindings.path = props.path;
  }
  if (grouped.modelProp) {
    bindings[grouped.modelProp] = value.value;
    bindings[`onUpdate:${grouped.modelProp}`] = (val: any) => {
      value.value = val;
    };
  }
  return bindings;
});

/** 弹层字段：单元格触发 → 表单共享弹层内渲染真实控件，确认写回、取消丢弃；`popup` 在首次渲染时确定，运行期切换不补装展示态 FormItem 上下文 */

/** 是否为弹层字段 */
const popupEnabled = computed(() => !!groupedAttrs.value.popup);

// 弹层字段的展示区与草稿控件不参与 FormItem 的 change / blur 校验触发
if (popupEnabled.value) {
  provideDisplayFormItemInputContext();
}

/** 字段级弹层配置：Provider 默认值由 FieldPopup 注入层处理 */
const popupConfig = computed<FieldPopupConfig>(() => {
  const raw = groupedAttrs.value.popup;
  return (raw === true ? {} : raw || {}) as FieldPopupConfig;
});

/** 弹层清空图标：字段 popup.clearIcon > Provider pro-field-popup.clearIcon */
const popupInjectConfig = INJECT_CONFIG['pro-field-popup'];
const popupDefaults = inject(
  popupInjectConfig.injectionKey,
  popupInjectConfig.default
);
const clearIcon = computed<SlotComponentType | undefined>(() => {
  const fieldIcon =
    typeof groupedAttrs.value.popup === 'object'
      ? (groupedAttrs.value.popup as FieldPopupConfig | null)?.clearIcon
      : undefined;
  return (
    fieldIcon ??
    (toValue(popupDefaults) as FieldPopupConfig | undefined)?.clearIcon
  );
});

/** 弹层标题：字段级配置优先，缺省取 Provider 或字段 label */
const popupTitle = computed(
  () =>
    popupConfig.value.title ??
    (toValue(popupDefaults) as FieldPopupConfig | undefined)?.title ??
    props.label
);

/** 单元格展示文本：displayFormatter 优先，缺省按字段值推导 */
const displayText = computed(() => {
  const formatter = groupedAttrs.value.displayFormatter;
  const current = value.value;
  const formatted =
    typeof formatter === 'function'
      ? formatter(current, {
          component: props.component as string,
          attrs: groupedAttrs.value.attrs,
        })
      : undefined;
  return formatDisplayValue(formatted ?? current);
});

/** 字段实例唯一标识：用于共享弹层的字段归属匹配 */
const fieldInstanceId = getCurrentInstance()!.uid;

/** 表单共享弹层：经表单实例读取，运行期替换 :form 后自动路由到新实例 */
const formPopup = computed(
  () => (form as any)?.formPopup as FormPopupInternal | undefined
);

/** 当前字段是否为弹层内容的渲染方（关闭动画期间保持为真） */
const isPopupContentOwner = computed(
  () =>
    !!formPopup.value &&
    !!formPopup.value._popupFieldPath.value &&
    (formPopup.value._activeFieldId.value == null ||
      formPopup.value._activeFieldId.value === fieldInstanceId)
);

/** 弹层内容容器元素：由 ProForm 的外壳注册 */
const popupTarget = computed(() => formPopup.value?._contentEl.value);

/** 触发器是否禁用：字段级 / 上层 / 宿主上下文任一禁用即为真 */
const fieldDisabled = computed(
  () => groupedAttrs.value.disabled === true || formDisabled.value
);

/** 是否允许清空：具体可见性由展示区按模式判定 */
const showClear = computed(
  () => !!groupedAttrs.value.clearable && !fieldDisabled.value
);

/** 字段是否有值：数组按长度判定，其余按非空判定 */
const hasValue = computed(() => {
  const current = value.value;
  if (Array.isArray(current)) return current.length > 0;
  return current !== undefined && current !== null && current !== '';
});

/** 打开弹层：把当前值快照与写回回调交给共享弹层 */
const openPopup = () => {
  const popup = formPopup.value;
  if (!popup || !popupEnabled.value || fieldDisabled.value || !is.value) return;
  if (popup.visible.value) return;
  popup._openField({
    path: props.path,
    value: cloneDeepIfObject(value.value),
    config: { ...popupConfig.value, title: popupTitle.value },
    fieldId: fieldInstanceId,
    onConfirm: draft => {
      value.value = draft;
      formItem.onFieldChange();
    },
  });
};

/** 清空：数组置空数组，其余置 undefined */
const clearValue = () => {
  value.value = Array.isArray(value.value) ? [] : undefined;
};

/** 自定义展示区渲染上下文 */
const displayContext = computed<DisplayRenderContext>(() => ({
  value: value.value,
  text: displayText.value,
  hasValue: hasValue.value,
  disabled: fieldDisabled.value,
  clearable: !!groupedAttrs.value.clearable,
  id: formItemId.value,
  open: openPopup,
  clear: clearValue,
}));

/** 弹层内控件的绑定属性：共享草稿值 + 独立 id，避免与触发行重复 */
const popupControlAttrs = computed(() => {
  const popup = formPopup.value;
  const grouped = groupedAttrs.value;
  const bindings: Record<string, any> = { ...grouped.attrs };
  if (controlKind.value === 'custom') {
    bindings.path = props.path;
  }
  if (formItemId.value) {
    bindings.id = `${formItemId.value}-popup`;
  }
  if (grouped.modelProp && popup) {
    bindings[grouped.modelProp] = popup._value.value;
    bindings[`onUpdate:${grouped.modelProp}`] = (val: any) => {
      popup._value.value = val;
    };
  }
  return bindings;
});

// 字段卸载时静默关闭自身开启的弹层，不触发校验
onBeforeUnmount(() => {
  const popup = formPopup.value;
  if (popup?._activeFieldId.value === fieldInstanceId) {
    popup.dispose();
  }
});

defineExpose({
  openPopup,
  getComponentRef: () => componentRef.value ?? undefined,
  getComponentComputedProps: () => groupedAttrs.value.attrs as any,
});
</script>

<template>
  <ContainerFragment
    :component="groupedAttrs.componentContainer"
    :path="props.path"
  >
    <template v-if="popupEnabled">
      <FieldDisplay
        :id="formItemId"
        :text="displayText"
        :placeholder="groupedAttrs.attrs.placeholder"
        :disabled="fieldDisabled"
        :clearable="showClear"
        :has-value="hasValue"
        :clear-icon="clearIcon"
        :render="groupedAttrs.displayRender"
        :render-context="displayContext"
        @open="openPopup"
        @clear="clearValue"
      />
      <Teleport
        v-if="isPopupContentOwner && popupTarget"
        :to="popupTarget"
        defer
      >
        <component
          :is="is"
          v-if="is"
          ref="componentRef"
          v-bind="popupControlAttrs"
        >
          <template
            v-for="(slot, name) in groupedAttrs.slots || {}"
            :key="name"
            #[name]="scoped"
          >
            <SlotComponent
              :path="props.path"
              v-bind="scoped || {}"
              :component="slot"
            />
          </template>
        </component>
      </Teleport>
    </template>
    <component :is="is" v-else-if="is" ref="componentRef" v-bind="controlAttrs">
      <template
        v-for="(slot, name) in groupedAttrs.slots || {}"
        :key="name"
        #[name]="scoped"
      >
        <SlotComponent
          :path="props.path"
          v-bind="scoped || {}"
          :component="slot"
        />
      </template>
    </component>
  </ContainerFragment>
</template>

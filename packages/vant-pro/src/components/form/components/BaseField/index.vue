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
 * 内置组件映射（componentMap: field → Field, picker → Picker ...）
 *   ↓ 未匹配
 * 原始 component 值（可能是字符串或 Vue 组件对象）
 * ```
 *
 * @param {string | Component} [component] - 组件名或组件对象
 * @param {string} [path] - 字段路径，用于绑定表单数据
 * @param {boolean} [disabled] - 表单/字段禁用状态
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
  Teleport,
  toValue,
} from 'vue';
import {
  callListeners,
  cloneDeep,
  getObject,
  isPlainObject,
  omitBy,
  useReactiveAttrs,
} from '../../../../shared/core';
import type {
  DisplayRenderContext,
  Field as FieldType,
  FieldPopupConfig,
  SlotComponentType,
} from '../../types';
import ContainerFragment from '../ContainerFragment/index.vue';
import SlotComponent from '../SlotComponent/index.vue';
import { componentMap, InjectionFormSlotsKey } from '../../constants';
import {
  INJECT_COMPONENT_VARS,
  INJECT_COMPONENTS,
  INJECT_CONFIG,
  getInjectConfig,
} from '../../../component-provider/constants';
import { useForm } from '../../hooks/useForm';
import type { FormPopupInternal } from '../../hooks/useFormPopup';
import { getInitProps, warnUnknownComponent } from './utils';
import FieldDisplay from '../FieldDisplay/index.vue';
import { formatDisplayValue } from '../../utils/display';
import { Field as VanField } from '../../../../shared/ui';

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

const hostFieldPropKeys = new Set(Object.keys(VanField.props || {}));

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
const formPopup = computed(
  () => form?.formPopup as FormPopupInternal | undefined
);
/**
 * 全局默认配置：按组件名解析注入描述符；
 * 组件名仅取 setup 期初始值，运行期变更不切换 Provider 的默认值预设。
 */
const config = getInjectConfig(props.component);
const rawInjectComponentProps = inject(config.injectionKey, config.default);
// 全量 componentVars：运行期新增的自定义组件键由此兜底读取
const componentVars = inject(INJECT_COMPONENT_VARS, undefined);

const componentRef = ref<any>();
const fieldRef = ref<any>();

const attrs: any = useReactiveAttrs();

// 双向绑定：读取经 valueFormatter.get，写入经 valueFormatter（或 .set）转换后落 formData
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
    if (valueFormatter) {
      const setter =
        typeof valueFormatter === 'function'
          ? valueFormatter
          : typeof valueFormatter.set === 'function'
            ? valueFormatter.set
            : undefined;
      if (setter) {
        newVal =
          setter.length > 1
            ? setter(newVal, cloneDeepIfObject(form?.getFormData?.(props.path)))
            : setter(newVal);
      }
    }
    form?.setFormData?.(props.path, newVal);
    /*
     * 字段配置/attrs 传入的 onUpdate:* 监听器与内部写值组合回放，参数为组件原始 emit 值
     * popup 字段在 confirm 提交时经此 setter 触发，滚动选择过程的中间值不会误触监听器
     */
    callListeners(groupedAttrs.value.onUpdateValue, val);
  },
});

// 字段实例唯一标识：复用组件实例 uid，用于弹层开启时的字段归属匹配
const fieldInstanceId = getCurrentInstance()!.uid;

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
    const customMap = toValue(customComponents) as any;
    const resolved =
      customMap?.[props.component] || (componentMap as any)[props.component];
    if (resolved) return resolved;
    warnUnknownComponent(props.component);
    return undefined;
  }
  return props.component;
});

/*
 * 内层控件声明的 props 键：对象式与数组式声明均取声明面
 */
const getControlPropsKeys = (component: unknown): Set<string> => {
  const declaredProps = (component as { props?: unknown } | undefined)?.props;
  return new Set(
    Array.isArray(declaredProps)
      ? (declaredProps as string[])
      : Object.keys((declaredProps as Record<string, unknown>) || {})
  );
};

/*
 * 控件目标类型：
 * - builtin：componentMap 内置组件，按声明面剔除未声明的 Field 层键
 * - custom：自定义组件对象、componentMap 覆盖项与 ProForm 插槽，Field 层属性整体透传
 * - unknown：未注册字符串组件，不渲染控件
 */
const controlKind = computed<'builtin' | 'custom' | 'unknown'>(() => {
  if (props.path && injectedFormSlots?.value?.[props.path]) return 'custom';
  if (typeof props.component !== 'string') return 'custom';
  const customMap = toValue(customComponents) as any;
  if (customMap?.[props.component]) return 'custom';
  return (componentMap as any)[props.component] ? 'builtin' : 'unknown';
});

/*
 * 将注入的默认 props、外部传入的 attrs、field 配置合并为最终属性
 * 属性分为多类：组件绑定属性、Field UI 属性等
 */
const groupedAttrs = computed(() => {
  /* field 默认值作用于所有字段的外层属性；maxlength 仅属于输入类字段 */
  const { maxlength: _fieldMaxlength, ...globalFieldProps } = {
    ...(INJECT_CONFIG.field.default as Record<string, any>),
    ...getObject(toValue(componentVars)?.['field']),
  };
  const currentInjectProps = {
    ...globalFieldProps,
    ...(toValue(rawInjectComponentProps) || {}),
    ...(typeof props.component === 'string'
      ? getObject(toValue(componentVars)?.[props.component])
      : {}),
  };
  const initProps = getInitProps(
    {
      component: props.component,
      type: attrs.type,
    } as unknown as FieldType,
    currentInjectProps
  );
  // modelProp 取值：字段属性 > Provider 注入 > 默认 modelValue
  const modelPropName = attrs.modelProp ?? initProps.modelProp ?? 'modelValue';
  /*
   * 禁用取值：字段/表单下发的 attrs 优先，未提供（undefined/null）时取 Provider 注入默认值；
   * 字符串形态与宿主 Boolean prop 一致——`''` 与同名属性形态为 true，其余取真值
   */
  const normalizeDisabled = (value: unknown) =>
    value === '' || value === 'disabled' ? true : Boolean(value);
  const effectiveDisabled =
    attrs.disabled !== undefined && attrs.disabled !== null
      ? normalizeDisabled(attrs.disabled)
      : normalizeDisabled(initProps.disabled);
  const mergedProps = mergeProps(
    initProps,
    // 未赋值（undefined）的键不作为显式值下发，保留注入默认值与占位符兜底
    omitBy(attrs, value => value === undefined),
    { disabled: effectiveDisabled },
    { class: attrs.componentClass, style: attrs.componentStyle },
    { modelProp: modelPropName }
  ) as Record<string, any>;
  const resolvedPopup = mergePopupConfig(currentInjectProps.popup, attrs.popup);

  // prettier-ignore
  const { valueFormatter, displayFormatter, displayRender, popupConfirmEventName, popupCancelEventName, popupConfirmPayload, modelProp, slots, fieldClass, fieldStyle, componentClass, componentStyle, componentContainer, popup: _popup, [modelPropName]: _modelVal, [`onUpdate:${modelPropName}`]: onUpdateValue, ...bindAttrs } = mergedProps as Record<string, any>;
  const popup = resolvedPopup;
  /*
   * 弹层提交语义：confirm 事件把草稿值经 value setter 写入 formData 后关闭弹层
   * cancel 直接关闭不写值；confirm/cancel 事件名按组件映射并合并字段/attrs 上的同名监听器
   */
  const normalizedAttrs = { ...bindAttrs };
  if (popup) {
    const confirmEventName = popupConfirmEventName || 'onConfirm';
    const cancelEventName = popupCancelEventName || 'onCancel';
    const { [confirmEventName]: confirmEvent, [cancelEventName]: cancelEvent } =
      normalizedAttrs as any;
    Object.assign(normalizedAttrs, {
      [confirmEventName]: (...args: any[]) => {
        const next = popupConfirmPayload?.(args);
        if (next !== undefined) formPopup.value?.updateValue(next);
        formPopup.value?.confirm();
        callListeners(confirmEvent, ...args);
      },
      [cancelEventName]: (...args: any[]) => {
        formPopup.value?.cancel();
        callListeners(cancelEvent, ...args);
      },
    });
  }

  const fieldAttrs = Object.keys(normalizedAttrs).reduce(
    (acc, key) => {
      // 事件仅绑内层控件（经归一化属性），不进外层 VanField；冒泡类事件不会在外层重复触发
      if (hostFieldPropKeys.has(key) && key !== 'type' && key !== 'name') {
        acc[key] = (normalizedAttrs as any)[key];
      }
      return acc;
    },
    { class: fieldClass, style: fieldStyle } as Record<string, any>
  );
  /* 弹层触发字段只读展示，不承载输入长度限制 */
  if (popup) delete fieldAttrs.maxlength;

  /*
   * 内置控件按声明面剔除未声明的 Field 层键；
   * 自定义控件与插槽按 attrs 透传契约整体下发，label / rules 等由控件自行渲染
   */
  if (controlKind.value !== 'custom') {
    const controlPropsKeys = getControlPropsKeys(is.value);
    Object.keys(normalizedAttrs).forEach(key => {
      if (hostFieldPropKeys.has(key) && !controlPropsKeys.has(key)) {
        delete normalizedAttrs[key];
      }
    });
  }

  return {
    attrs: normalizedAttrs,
    fieldAttrs,
    slots,
    componentContainer,
    modelProp,
    valueFormatter,
    displayFormatter,
    displayRender,
    popup,
    onUpdateValue,
  };
});

/* 自定义控件与插槽额外接收字段路径；内置控件不注入 */
const customPathAttrs = computed(() =>
  controlKind.value === 'custom' ? { path: props.path } : {}
);
const controlAttrs = computed(() => ({
  ...groupedAttrs.value.attrs,
  ...customPathAttrs.value,
}));

// popup 字段的弹层可用性与挂载容器
const popupEnabled = computed(() => !!groupedAttrs.value.popup && !!is.value);

/** 字段级弹层配置：Provider 默认值由 FieldPopup 注入层处理 */
const popupConfig = computed<FieldPopupConfig>(() => {
  const raw = groupedAttrs.value.popup;
  return (
    raw === true ? {} : (raw as FieldPopupConfig) || {}
  ) as FieldPopupConfig;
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
const resolvedPopupTitle = computed(
  () =>
    popupConfig.value.title ??
    (toValue(popupDefaults) as FieldPopupConfig | undefined)?.title ??
    (groupedAttrs.value.fieldAttrs?.label as any)
);

/** 自定义展示区渲染器 */
const displayRender = computed(
  () => groupedAttrs.value.displayRender as SlotComponentType | undefined
);

/** 字段是否有值：数组按长度判定，其余按非空判定 */
const hasValue = computed(() => {
  const current = value.value;
  if (Array.isArray(current)) return current.length > 0;
  return current !== undefined && current !== null && current !== '';
});

/** 清空：数组置空数组，其余置 undefined */
const clearValue = () => {
  value.value = Array.isArray(value.value) ? [] : undefined;
};

/** 弹层确认写回后的字段校验：popup 字段只执行 onChange 规则，未声明 trigger 视为 onChange */
const toTriggerArray = (trigger: unknown): string[] => {
  if (Array.isArray(trigger)) return trigger as string[];
  return trigger === undefined || trigger === null ? [] : [String(trigger)];
};

const validateOnPopupConfirm = () => {
  const rules = groupedAttrs.value.fieldAttrs?.rules as any[] | undefined;
  if (!Array.isArray(rules)) return;

  const changeRules = rules.filter(rule => {
    const trigger = rule?.trigger;
    return trigger === undefined || trigger === null
      ? true
      : toTriggerArray(trigger).includes('onChange');
  });
  if (changeRules.length) {
    fieldRef.value?.validate?.(changeRules);
  }
};

// 内联控件值：保持原始字段值
const displayValue = computed(() => value.value);

/** 弹层展示输入的占位符与禁用态（取自字段配置） */
const displayPlaceholder = computed(() =>
  toValue(
    groupedAttrs.value.fieldAttrs?.placeholder ??
      groupedAttrs.value.attrs?.placeholder
  )
);
// 弹层展示文本：displayFormatter 优先，未提供或返回 undefined 时回退原始值
const summaryValue = computed(() => {
  const { displayFormatter } = groupedAttrs.value;
  if (!popupEnabled.value || typeof displayFormatter !== 'function') {
    return value.value;
  }
  return (
    displayFormatter(value.value, {
      component: props.component as string,
      attrs: groupedAttrs.value.attrs,
    }) ?? value.value
  );
});
const displayText = computed(() => formatDisplayValue(summaryValue.value));

// 弹层草稿：渲染态供关闭动画使用，写入时同步草稿值供 confirm 读取
const draftValue = computed({
  get: () => formPopup.value?._value?.value,
  set: (draft: any) => {
    formPopup.value?.updateValue(draft);
  },
});

const onFieldClick = () => {
  const { disabled, readonly } = groupedAttrs.value.fieldAttrs as any;
  if (!popupEnabled.value || disabled || readonly) return;
  if (formPopup.value?.visible.value) return;

  // 弹层初值与内联分支同为控件侧取值（已应用 valueFormatter.get）
  formPopup.value?._openField({
    path: props.path,
    value: cloneDeepIfObject(value.value),
    config: { ...popupConfig.value, title: resolvedPopupTitle.value },
    fieldId: fieldInstanceId,
    onConfirm: draft => {
      value.value = draft;
      validateOnPopupConfirm();
    },
  });
};

// 字段被隐藏或删除导致组件卸载时，关闭其自身开启的弹层
onBeforeUnmount(() => {
  const popup = formPopup.value;
  if (popup?._activeFieldId.value === fieldInstanceId) {
    popup.dispose();
  }
});

/** 自定义展示区渲染上下文 */
const displayContext = computed<DisplayRenderContext>(() => ({
  value: value.value,
  text: formatDisplayValue(summaryValue.value),
  hasValue: hasValue.value,
  disabled: !!toValue(groupedAttrs.value.fieldAttrs?.disabled),
  clearable: !!toValue(groupedAttrs.value.fieldAttrs?.clearable),
  open: onFieldClick,
  clear: clearValue,
}));

const teleportTarget = computed(() => formPopup.value?._contentEl.value);

defineExpose({
  getComponentRef: () =>
    popupEnabled.value
      ? (componentRef.value ?? undefined)
      : (componentRef.value ?? fieldRef.value ?? undefined),
  getComponentComputedProps: () => groupedAttrs.value.attrs as any,
});
</script>

<template>
  <ContainerFragment
    :component="groupedAttrs.componentContainer"
    :path="props.path"
  >
    <template v-if="popupEnabled">
      <!-- name 使 vant Form 能按 name 寻址到本字段 -->
      <VanField
        ref="fieldRef"
        v-bind="{
          readonly: true,
          clickable: true,
          isLink: true,
          ...groupedAttrs.fieldAttrs,
        }"
        :model-value="value"
        :name="props.path"
        aria-haspopup="dialog"
        @click="onFieldClick"
        @keydown.enter.prevent="onFieldClick"
        @keydown.space.prevent="onFieldClick"
      >
        <template #input>
          <FieldDisplay
            :text="displayText"
            :placeholder="displayPlaceholder"
            :clear-icon="clearIcon"
            :render="displayRender"
            :render-context="displayContext"
            :clearable="!!toValue(groupedAttrs.fieldAttrs?.clearable)"
            :has-value="hasValue"
            :disabled="!!toValue(groupedAttrs.fieldAttrs?.disabled)"
            @open="onFieldClick"
            @clear="clearValue"
          />
        </template>
      </VanField>
      <ContainerFragment
        v-if="
          formPopup?._popupFieldPath.value === props.path &&
          (formPopup?._activeFieldId.value == null ||
            formPopup?._activeFieldId.value === fieldInstanceId) &&
          teleportTarget
        "
        :component="Teleport"
        :to="teleportTarget"
        defer
      >
        <component
          :is="is"
          v-if="is"
          ref="componentRef"
          v-bind="controlAttrs"
          v-model:[`${groupedAttrs.modelProp}`]="draftValue"
        >
          <template
            v-for="(slot, name) in groupedAttrs.slots"
            :key="name"
            #[name]="scoped"
          >
            <SlotComponent
              :path="props.path"
              v-bind="scoped"
              :component="slot"
            />
          </template>
        </component>
      </ContainerFragment>
    </template>

    <template v-else-if="typeof props.component === 'string'">
      <component
        :is="is"
        v-if="props.component === 'field'"
        v-bind="controlAttrs"
        ref="componentRef"
        v-model:[`${groupedAttrs.modelProp}`]="value"
        :class="groupedAttrs.fieldAttrs.class"
        :style="groupedAttrs.fieldAttrs.style"
        :name="props.path"
      >
        <template
          v-for="(slot, name) in groupedAttrs.slots"
          :key="name"
          #[name]="scoped"
        >
          <SlotComponent :path="props.path" v-bind="scoped" :component="slot" />
        </template>
      </component>

      <VanField
        v-else-if="is"
        ref="fieldRef"
        v-bind="groupedAttrs.fieldAttrs"
        :model-value="displayValue"
        :name="props.path"
      >
        <template #input>
          <component
            :is="is"
            v-bind="controlAttrs"
            ref="componentRef"
            v-model:[`${groupedAttrs.modelProp}`]="value"
          >
            <template
              v-for="(slot, name) in groupedAttrs.slots"
              :key="name"
              #[name]="scoped"
            >
              <SlotComponent
                :path="props.path"
                v-bind="scoped"
                :component="slot"
              />
            </template>
          </component>
        </template>
      </VanField>
    </template>

    <template v-else>
      <component
        :is="is"
        v-if="is"
        v-bind="controlAttrs"
        ref="componentRef"
        v-model:[`${groupedAttrs.modelProp}`]="value"
      >
        <template
          v-for="(slot, name) in groupedAttrs.slots"
          :key="name"
          #[name]="scoped"
        >
          <SlotComponent :path="props.path" v-bind="scoped" :component="slot" />
        </template>
      </component>
    </template>
  </ContainerFragment>
</template>

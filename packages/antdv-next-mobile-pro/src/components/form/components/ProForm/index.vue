<script lang="ts" setup generic="F extends Form<any> = Form">
/**
 * 配置驱动表单组件（移动端）
 *
 * @component ProForm
 *
 * 架构设计说明 (Architecture Overview)
 *
 * [ 数据层 (Core) ]  =>  [ 绑定层 (ProForm) ]  =>  [ 渲染层 (BaseFormItems / BaseFormItem / BaseField) ]
 *
 * 1. 数据隔离：ProForm 本身不负责存储和管理表单状态，所有核心状态（formData, fields, 校验规则）
 *    均交由底层的 `useForm`（@qin-ui/pro-components-core）驱动。
 * 2. 上下文透传：通过 `provide` 将核心状态下发给子组件。
 * 3. 递归渲染：具体字段的解析交由 `<BaseFormItems>` 递归完成。
 *
 * @public
 *
 * 通过配置驱动的方式快速构建移动端表单，支持：
 * - 字段联动（通过 setField、watch 等实现）
 * - 嵌套字段（通过 fields 递归配置）
 * - 自定义组件（通过 component 属性和 custom 类型）
 * - 动态插槽（以字段 path 命名的插槽）
 * - 全局配置注入（通过 ProComponentProvider）
 *
 * @template F - 表单实例类型
 *
 * @param {F} [form] - useForm 返回的表单实例
 * @param {...FormProps} ...attrs - 宿主 Form 组件的其他属性（`header` / `footer` / `mode` / `layout` 等）
 *
 * @slot default - 默认插槽，可用于添加额外内容
 * @slot [path] - 以字段 path 命名的动态插槽，优先于 component 渲染；作用域含字段值 value、回写通道 onUpdate:value、disabled、path 与合并后的控件属性，可直接 v-bind 给控件
 *
 * @example
 * ```vue
 * <template>
 *   <ProForm :form="form" mode="card" @finish="handleFinish">
 *     <template #name="scoped">
 *       <am-input v-bind="scoped" />
 *     </template>
 *   </ProForm>
 * </template>
 * ```
 */
import type { FormProps as AFormProps } from '../../../../shared/ui';
import { Form as AForm } from '../../../../shared/ui';
import {
  computed,
  inject,
  mergeProps,
  onUpdated,
  provide,
  shallowRef,
  toValue,
  triggerRef,
  watch,
  type Slot,
} from 'vue';
import { INJECT_CONFIG } from '../../../component-provider/constants';
import BaseFormItems from '../BaseFormItems/index.vue';
import FieldPopup from '../FieldPopup/index.vue';
import { InjectionFormKey, InjectionFormSlotsKey } from '../../constants';
import type { VModelProps, PathProps } from '../../types';
import type { Path } from '../../../../shared/core';
import {
  camelizeProperties,
  createFormProxy,
  omitBy,
  useReactiveAttrs,
} from '../../../../shared/core';
import { useForm, type Form } from '../../hooks/useForm';
import type { FormPopupInternal } from '../../hooks/useFormPopup';
import { resolveDisabled } from '../../utils/disabled';

defineOptions({ name: 'ProForm', inheritAttrs: false });

type MyFormProps = Partial<Omit<AFormProps, 'model'>>;

type Props = { form?: F } & /* @vue-ignore */ MyFormProps;
const props = withDefaults(defineProps<Props>(), {
  form: undefined,
});

const attrs: any = useReactiveAttrs();

// 兜底表单实例：setup 同步期创建，未传 :form（含运行期置空）时经 currentForm 生效
const fallbackForm = useForm() as unknown as F;
const currentForm = computed(() => props.form ?? fallbackForm);

/**
 * 表单实例代理：操作全部转发至 currentForm 当前实例；
 * 下游持有本代理即可，:form 运行期替换无需重绑；方法具有引用记忆化。
 */
const formProxy = createFormProxy(() => currentForm.value);

provide(InjectionFormKey, formProxy);

const fields = computed(() => {
  const f = currentForm.value?.fields;
  return (Array.isArray(f) ? f : f?.value) ?? [];
});
const formData = computed(() => currentForm.value?.formData);
/*
 * ref 回调按渲染期实例路由：卸载回调（null）写回该子树所属表单，
 * 运行期替换 :form 后旧实例的 formRef 同步清空
 */
const formRefSetter = computed(() => {
  const form = currentForm.value;
  return (el: any) => form?.setFormRef?.(el);
});

/*
 * formKey 子树重挂载契约：以 WeakMap 为每个 form 实例生成自增 key，绑定到宿主 Form 的 :key
 * :form 运行期替换为全新实例时强制整棵表单子树重新挂载，重置宿主校验状态与深层字段非受控状态
 */
let formInstanceCounter = 0;
const formInstanceKeyMap = new WeakMap<object, number>();
const getFormKey = (f: object) => {
  if (f == null) return 0;
  if (!formInstanceKeyMap.has(f)) {
    formInstanceKeyMap.set(f, ++formInstanceCounter);
  }
  return formInstanceKeyMap.get(f)!;
};
const formKey = computed(() => getFormKey(currentForm.value as any));

const config = INJECT_CONFIG['pro-form'];
const injectFormConfig = inject(config.injectionKey, config.default);

/** 从 ProComponentProvider 注入的表单全局配置，随注入值变更响应式更新 */
const injectAttrs = computed(() => toValue(injectFormConfig) || {});

type ExtractPath<T> = T extends Form<infer D> ? Path<D> : string;
type FieldSlotProps = VModelProps &
  PathProps & { disabled?: boolean; [x: string]: any };
type FieldSlots = Record<ExtractPath<F>, Slot<FieldSlotProps>>;

const slots = defineSlots<Partial<FieldSlots & { default: Slot }>>();

/*
 * 动态插槽映射中心 (Slot Teleporting)：
 * 向深层 BaseField 提供 ProForm 的具名插槽，父级运行期增删插槽后下游可感知
 */
const formSlotsRef = shallowRef<Record<string, any>>(slots);
onUpdated(() => {
  triggerRef(formSlotsRef);
});
provide(InjectionFormSlotsKey, formSlotsRef);

const formAttrs = computed(() => {
  return mergeProps(
    injectAttrs.value,
    omitBy(camelizeProperties(attrs), (value: unknown) => value === undefined)
  );
});

/*
 * 表单级禁用状态：取实际下发给宿主 Form 的合并值（Provider 注入与显式属性），
 * 按宿主 Boolean prop 的转换规则判定——`''` 与同名属性形态为 true，其余取真值
 * （`disabled="false"` 等字符串与宿主一致地视为真）；
 * 未提供时不下发，字段层回退自身配置与 Provider 注入值
 */
const formDisabled = computed(() => resolveDisabled(formAttrs.value.disabled));

/*
 * 共享弹层：每个表单实例持有一个 FieldPopup 外壳，字段经 Teleport 注入内容；
 * 运行期替换 :form 时静默关闭旧实例的弹层，避免残留状态
 */
const formPopup = computed(
  () => (currentForm.value as any)?.formPopup as FormPopupInternal | undefined
);
/** 弹层外壳属性：当前有效配置 */
const popupProps = computed(() => {
  const popup = formPopup.value;
  if (!popup) return {};
  return popup.config.value;
});
const popupOpen = computed(() => formPopup.value?.visible.value ?? false);
/** 内容容器元素登记：Teleport 以元素为目标，避免依赖全局选择器 */
const setPopupContentEl = (el: any) => {
  formPopup.value?._setContentEl(el instanceof HTMLElement ? el : undefined);
};

watch(currentForm, (next, prev) => {
  if (prev && prev !== next) {
    (prev as any)?.formPopup?.dispose?.();
  }
});
</script>

<template>
  <AForm
    :key="formKey"
    :ref="formRefSetter"
    v-bind="formAttrs"
    :model="formData"
    class="pro-form"
  >
    <BaseFormItems :fields="fields" :disabled="formDisabled" />
    <FieldPopup
      v-if="formPopup"
      v-bind="popupProps"
      :open="popupOpen"
      @confirm="formPopup.confirm()"
      @cancel="formPopup.cancel()"
      @closed="formPopup._finishClose()"
    >
      <div :ref="setPopupContentEl" class="pro-form-popup-content"></div>
    </FieldPopup>
    <slot />
  </AForm>
</template>

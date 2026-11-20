import {
  computed,
  type ComputedRef,
  type InjectionKey,
  inject,
  provide,
  type Ref,
  ref,
  shallowRef,
  getCurrentInstance,
} from 'vue';
import type { Popup } from '../../../shared/ui';
import type { ComponentProps } from 'vue-component-type-helpers';
import type { FieldPopupConfig } from '../types';

/**
 * Vant Popup 组件属性类型
 *
 * @description 配置表单弹出层的宿主属性。
 *
 * @public
 */
export type PopupProps = ComponentProps<typeof Popup>;

/** 表单弹层阶段 */
export type FormPopupPhase = 'idle' | 'open' | 'closing';

/** 弹层确认时把草稿写回字段 */
export type FormPopupConfirm = (value: any) => void;

/** 打开弹层的入参：字段身份、草稿初值、弹层配置与回调 */
export type FormPopupOpenOptions = {
  /** 字段路径 */
  path: string;
  /** 打开时的草稿初值（控件侧取值） */
  value?: any;
  /** 本次打开的弹层配置 */
  config?: FieldPopupConfig;
  /** 确认写回回调 */
  onConfirm?: FormPopupConfirm;
  /** 关闭开始（确认或取消后、动画前）的回调 */
  onClose?: () => void;
};

/**
 * 打开弹层的内部入参
 *
 * @internal
 */
export type FormPopupOpenFieldOptions = FormPopupOpenOptions & {
  /** 字段实例唯一 ID，用于同 path 多实例隔离 */
  fieldId?: number | string;
};

/**
 * 表单弹出层管理对象
 *
 * @description 维护弹层显隐、当前配置与草稿值。
 *
 * @public
 */
export type FormPopup = {
  /** 当前有效弹层配置（只读） */
  config: Readonly<Ref<FieldPopupConfig>>;
  /** 弹出层是否可见 */
  visible: ComputedRef<boolean>;
  /** 当前弹层草稿值（只读） */
  value: Readonly<Ref<any | undefined>>;
  /** 打开指定路径字段的弹出层 */
  open: (options: FormPopupOpenOptions) => void;
  /** 确认：把草稿写回字段后关闭，并触发关闭回调 */
  confirm: () => void;
  /** 取消：丢弃草稿并关闭弹出层，触发关闭回调（不校验） */
  cancel: () => void;
  /** 静默清理：丢弃草稿并关闭弹出层，不触发写回与关闭回调，供字段卸载、切换表单等生命周期场景使用 */
  dispose: () => void;
  /** 更新当前打开配置；关闭后失效 */
  updateConfig: (config: FieldPopupConfig) => void;
  /** 更新当前弹层草稿值；仅当前打开期间生效 */
  updateValue: (value: any) => void;
};

/**
 * 表单弹出层内部管理对象
 *
 * @internal
 */
export type FormPopupInternal = FormPopup & {
  /** 打开指定字段实例的弹出层 */
  _openField: (options: FormPopupOpenFieldOptions) => void;
  /** 弹层阶段：idle / open / closing */
  _phase: Ref<FormPopupPhase>;
  /** 关闭动画结束后清理内容状态 */
  _finishClose: () => void;
  /** 当前弹出层对应的字段路径 */
  _popupFieldPath: Ref<string | undefined>;
  /** 当前激活的字段实例唯一 ID */
  _activeFieldId: Ref<number | string | undefined>;
  /** 当前弹层草稿值（可写） */
  _value: Ref<any | undefined>;
  /** 内容容器元素 */
  _contentEl: Ref<HTMLElement | undefined>;
  /** 注册内容容器元素 */
  _setContentEl: (el: HTMLElement | undefined) => void;
};

/** 弹出层注入 key */
export const InjectionPopupKey: InjectionKey<FormPopupInternal | undefined> =
  Symbol('form-popup');

/**
 * 表单弹出层管理 Hook
 *
 * @description 维护表单弹层状态，并在组件上下文内将同一实例提供给子组件。
 *
 * @param root - 是否创建独立弹层；为 `true` 时创建独立实例并向下提供；
 * 为 `false` 或未提供时优先注入父级弹层实例，无可用实例时回退为独立弹层并输出告警。
 * @returns {FormPopup} 弹出层管理对象
 *
 * @example
 * ```ts
 * const formPopup = useFormPopup(true)
 * formPopup.open({ path: 'address', value: ['110000', '110100'] })
 * formPopup.updateValue(['110000'])
 * formPopup.dispose()
 * formPopup.updateConfig({ position: 'top' })
 * ```
 *
 * @public
 */
export function useFormPopup(root?: boolean): FormPopup;

export function useFormPopup(initRoot?: boolean): FormPopup {
  if (!initRoot) {
    if (getCurrentInstance()) {
      const injectStore = inject<FormPopup | undefined>(
        InjectionPopupKey,
        undefined
      );
      if (injectStore) return injectStore;
    }
    console.warn(
      '[useFormPopup] root=false 但未找到注入的父弹层实例（当前不在 ProForm 组件上下文中），已回退为创建独立弹层。'
    );
  }

  const _phase = ref<FormPopupPhase>('idle');
  const _popupFieldPath = ref<string>();
  const _contentEl = ref<HTMLElement>();
  const _activeFieldId = ref<number | string>();
  const _value = ref<any>();
  const value = computed<any>(() => _value.value);
  function updateValue(next: any) {
    if (_phase.value !== 'open') return;
    _value.value = next;
  }

  /** 当前打开字段的写回与关闭回调 */
  let confirmHandler: FormPopupConfirm | undefined;
  let closeHandler: (() => void) | undefined;

  /** 当前打开配置：open 时写入，关闭动画结束后清空 */
  const config = shallowRef<FieldPopupConfig>({});

  /**
   * 打开指定路径字段的弹层
   *
   * @description 每次打开先清空单次覆盖属性再应用配置；初值无条件写入，不沿用其他字段的取值；可同时登记写回与关闭回调。
   *
   * @param options - 字段路径、草稿初值、弹层配置与回调
   */
  /** 打开弹层并写入字段实例标识 */
  function _openField(options: FormPopupOpenFieldOptions) {
    config.value = { ...(options.config ?? {}) };
    _popupFieldPath.value = options.path;
    _activeFieldId.value = options.fieldId;
    _value.value = options.value;
    confirmHandler = options.onConfirm;
    closeHandler = options.onClose;
    _phase.value = 'open';
  }

  /** 打开指定路径字段的弹出层 */
  function open(options: FormPopupOpenOptions) {
    _openField(options);
  }

  /** 注册内容容器元素 */
  function _setContentEl(el: HTMLElement | undefined) {
    _contentEl.value = el;
  }

  /** 开始关闭：保留内容供关闭动画 */
  function beginClose() {
    if (_phase.value !== 'open') return;
    _phase.value = 'closing';
    confirmHandler = undefined;
    closeHandler = undefined;
  }

  /** 清空当前弹层内容 */
  function clearContent() {
    _popupFieldPath.value = undefined;
    _activeFieldId.value = undefined;
    _value.value = undefined;
  }

  /** 关闭动画结束后清理内容状态 */
  function _finishClose() {
    if (_phase.value !== 'closing') return;
    clearContent();
    config.value = {};
    _phase.value = 'idle';
  }

  /** 关闭弹层并清空全部状态（不触发回调） */
  function dispose() {
    confirmHandler = undefined;
    closeHandler = undefined;
    clearContent();
    config.value = {};
    _phase.value = 'idle';
  }

  /** 取消：丢弃草稿并关闭弹出层，触发关闭回调 */
  function cancel() {
    if (_phase.value !== 'open') return;
    const onClose = closeHandler;
    beginClose();
    onClose?.();
  }

  /** 确认：把草稿写回字段后关闭，并触发关闭回调 */
  function confirm() {
    if (_phase.value !== 'open') return;
    const onConfirm = confirmHandler;
    const onClose = closeHandler;
    const draft = _value.value;
    onConfirm?.(draft);
    beginClose();
    onClose?.();
  }

  const visible = computed(() => _phase.value === 'open');

  /** 写入持久配置，后续每次打开均沿用 */
  function updateConfig(next: FieldPopupConfig) {
    if (_phase.value !== 'open') return;
    config.value = { ...config.value, ...next };
  }

  const store: FormPopupInternal = {
    config,
    open,
    _openField,
    confirm,
    cancel,
    dispose,
    updateConfig,
    updateValue,
    visible,
    value,
    _phase,
    _finishClose,
    _popupFieldPath,
    _activeFieldId,
    _value,
    _contentEl,
    _setContentEl,
  };
  if (getCurrentInstance()) {
    provide(InjectionPopupKey, store);
  }
  return store;
}

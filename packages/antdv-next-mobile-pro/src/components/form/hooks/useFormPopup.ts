import {
  computed,
  getCurrentInstance,
  inject,
  provide,
  ref,
  shallowRef,
  type ComputedRef,
  type InjectionKey,
  type Ref,
} from 'vue';
import type { FieldPopupConfig } from '../types';

/** 表单弹层阶段 */
export type FormPopupPhase = 'idle' | 'open' | 'closing';

/** 弹层确认时把草稿写回字段 */
export type FormPopupConfirm = (value: any) => void;

/** 打开弹层的入参：字段身份、草稿初值、弹层配置与回调 */
export type FormPopupOpenOptions = {
  /** 字段路径，用于弹层状态标识 */
  path: string;
  /** 打开时的草稿初值（控件侧取值），未提供时为空草稿 */
  value?: any;
  /** 本次打开的弹层配置，未提供时使用空配置 */
  config?: FieldPopupConfig;
  /** 确认写回回调；未提供时确认仅关闭弹层 */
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
 * 表单共享弹层管理对象
 *
 * @description 每个表单实例持有一个弹层状态，同一时刻至多一个字段的弹层可见；
 * 字段通过 `open` 提交草稿初值与写回回调，确认时写回、取消时丢弃。
 *
 * @public
 */
export type FormPopup = {
  /** 弹层是否可见 */
  visible: ComputedRef<boolean>;
  /** 当前有效弹层配置（只读） */
  config: Readonly<Ref<FieldPopupConfig>>;
  /** 当前弹层草稿值（只读） */
  value: Readonly<Ref<any>>;
  /** 打开指定字段的弹层 */
  open: (options: FormPopupOpenOptions) => void;
  /** 确认：调用字段写回回调后关闭 */
  confirm: () => void;
  /** 取消：丢弃草稿并关闭弹层，不触发校验 */
  cancel: () => void;
  /** 静默清理：丢弃草稿并关闭弹层，不触发写回与关闭回调，供字段卸载、切换表单等生命周期场景使用 */
  dispose: () => void;
  /** 更新当前打开配置；关闭后失效 */
  updateConfig: (config: FieldPopupConfig) => void;
  /** 更新当前弹层草稿值；仅当前打开期间生效 */
  updateValue: (value: any) => void;
};

/**
 * 表单共享弹层内部管理对象
 *
 * @internal
 */
export type FormPopupInternal = FormPopup & {
  /** 弹层阶段：idle / open / closing */
  _phase: Ref<FormPopupPhase>;
  /** 关闭动画结束后清理内容状态 */
  _finishClose: () => void;
  /** 当前弹层对应的字段路径 */
  _popupFieldPath: Ref<string | undefined>;
  /** 当前激活的字段实例唯一 ID */
  _activeFieldId: Ref<number | string | undefined>;
  /** 当前弹层草稿值（可写） */
  _value: Ref<any>;
  /** 内容容器元素 */
  _contentEl: Ref<HTMLElement | undefined>;
  /** 注册内容容器元素 */
  _setContentEl: (el: HTMLElement | undefined) => void;
  /** 打开指定字段实例的弹层 */
  _openField: (options: FormPopupOpenFieldOptions) => void;
};

/** 弹层状态的注入 key */
export const InjectionPopupKey: InjectionKey<FormPopupInternal | undefined> =
  Symbol('pro-form-popup');

/**
 * 表单共享弹层 Hook
 *
 * @description 维护弹层显隐、当前字段、草稿值与配置；
 * 在组件上下文内将同一实例提供给子组件。
 *
 * @param root - 是否创建独立弹层；为 `false` 且存在父级弹层时复用父级实例
 * @returns {FormPopup} 弹层管理对象
 *
 * @example
 * ```ts
 * const formPopup = useFormPopup(true)
 * formPopup.open({ path: 'city', value: [], config: {} })
 * formPopup.updateValue([])
 * formPopup.confirm()
 * ```
 *
 * @public
 */
export function useFormPopup(root?: boolean): FormPopup {
  if (!root && getCurrentInstance()) {
    const injected = inject(InjectionPopupKey, undefined);
    if (injected) return injected;
  }

  const _phase = ref<FormPopupPhase>('idle');
  const _popupFieldPath = ref<string>();
  const _activeFieldId = ref<number | string>();
  const _value = ref<any>();
  const value = computed<any>(() => _value.value);
  function updateValue(next: any) {
    if (_phase.value !== 'open') return;
    _value.value = next;
  }
  const _contentEl = ref<HTMLElement>();

  /** 当前打开配置：open 时写入，关闭动画结束后清空 */
  const config = shallowRef<FieldPopupConfig>({});

  /** 当前打开字段的写回与关闭回调 */
  let confirmHandler: FormPopupConfirm | undefined;
  let closeHandler: (() => void) | undefined;

  const visible = computed(() => _phase.value === 'open');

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

  /** 打开指定字段的弹层 */
  function open(options: FormPopupOpenOptions) {
    _openField(options);
  }

  function _setContentEl(el: HTMLElement | undefined) {
    _contentEl.value = el;
  }

  /** 取消：丢弃草稿并关闭弹层，触发关闭回调 */
  function cancel() {
    if (_phase.value !== 'open') return;
    const onClose = closeHandler;
    beginClose();
    onClose?.();
  }

  /** 静默清理：丢弃草稿并关闭弹层，不触发写回与关闭回调 */
  function dispose() {
    confirmHandler = undefined;
    closeHandler = undefined;
    clearContent();
    config.value = {};
    _phase.value = 'idle';
  }

  function confirm() {
    if (_phase.value !== 'open') return;
    const onConfirm = confirmHandler;
    const onClose = closeHandler;
    const draft = _value.value;
    onConfirm?.(draft);
    beginClose();
    onClose?.();
  }

  function updateConfig(next: FieldPopupConfig) {
    if (_phase.value !== 'open') return;
    config.value = { ...config.value, ...next };
  }

  const store: FormPopupInternal = {
    visible,
    _phase,
    _finishClose,
    _popupFieldPath,
    _activeFieldId,
    _value,
    value,
    updateValue,
    config,
    _contentEl,
    _setContentEl,
    open,
    _openField,
    confirm,
    cancel,
    dispose,
    updateConfig,
  };

  if (getCurrentInstance()) {
    provide(InjectionPopupKey, store);
  }
  return store;
}

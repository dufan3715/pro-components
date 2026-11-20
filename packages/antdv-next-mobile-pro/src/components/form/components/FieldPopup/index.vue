<script lang="ts" setup>
/**
 * 字段弹层外壳：基于宿主 Drawer 呈现，顶部可选「取消 · 标题 · 确定」操作栏，内容区滚动，底部可选自定义区域。
 *
 * @component FieldPopup
 * @internal
 *
 * @param {boolean} [open] - 是否打开；关闭动画结束后按 `destroyOnHidden` 卸载内容
 * @param {boolean} [showHeader=true] - 是否渲染头部
 * @param {SlotComponentType} [title] - 标题内容
 * @param {SlotComponentType} [confirmText] - 确认按钮内容
 * @param {SlotComponentType} [cancelText] - 取消按钮内容
 * @param {SlotComponentType} [footer] - 内容区下方的自定义区域
 *
 * @slot default - 弹层内容
 * @slot footer - 底部自定义区域
 */
import {
  computed,
  inject,
  mergeProps,
  nextTick,
  ref,
  toValue,
  useAttrs,
  useId,
  watch,
} from 'vue';
import { Drawer, type DrawerProps } from '../../../../shared/ui';
import { INJECT_CONFIG } from '../../../component-provider/constants';
import { useLocale } from '../../../../locale';
import {
  FIELD_POPUP_SEMANTIC_KEYS,
  FIELD_POPUP_TRIGGER_KEYS,
  type FieldPopupProps,
} from '../../types';
import SlotComponent from '../SlotComponent/index.vue';

defineOptions({ name: 'FieldPopup', inheritAttrs: false });

const titleId = useId();
const drawerRef = ref<{ nativeElement?: HTMLElement } | null>(null);

const props = withDefaults(defineProps<FieldPopupProps>(), {
  open: false,
  showHeader: undefined,
  title: undefined,
  confirmText: undefined,
  cancelText: undefined,
  footer: undefined,
});

const emit = defineEmits<{
  /** 点击确认 */
  confirm: [];
  /** 点击取消、遮罩、返回键或下拉关闭 */
  cancel: [];
  /** 宿主关闭动画结束 */
  closed: [];
}>();

const attrs = useAttrs();
const { t } = useLocale();

const popupInjectConfig = INJECT_CONFIG['pro-field-popup'];
const popupDefaults = inject(
  popupInjectConfig.injectionKey,
  popupInjectConfig.default
);

const providerDefaults = computed(
  () => (toValue(popupDefaults) || {}) as Record<string, any>
);

const showHeader = computed(
  () => props.showHeader ?? providerDefaults.value.showHeader ?? true
);
const title = computed(() => props.title ?? providerDefaults.value.title);
const confirmText = computed(
  () =>
    props.confirmText ??
    providerDefaults.value.confirmText ??
    t('field.popup.confirm')
);
const cancelText = computed(
  () =>
    props.cancelText ??
    providerDefaults.value.cancelText ??
    t('field.popup.cancel')
);
const titleLabel = computed(() =>
  typeof title.value === 'string' && title.value.trim()
    ? title.value
    : undefined
);

/** 将标题 id 同步到宿主 Drawer 的 dialog 根节点 */
watch(
  [() => props.open, titleLabel, showHeader],
  async ([open]) => {
    if (!open) return;
    await nextTick();
    const section = drawerRef.value?.nativeElement;
    const dialog = section?.closest('[role="dialog"]');
    const target = dialog ?? section;
    if (!target) return;
    if (showHeader.value) {
      target.setAttribute('aria-labelledby', titleId);
      target.removeAttribute('aria-label');
    } else if (titleLabel.value) {
      target.removeAttribute('aria-labelledby');
      target.setAttribute('aria-label', titleLabel.value);
    }
  },
  { immediate: true }
);

/** Provider 中真正属于宿主 Drawer 的属性 */
const providerDrawerAttrs = computed(() => {
  const result = { ...((toValue(popupDefaults) || {}) as Record<string, any>) };
  FIELD_POPUP_SEMANTIC_KEYS.forEach(key => {
    delete result[key];
  });
  FIELD_POPUP_TRIGGER_KEYS.forEach(key => {
    delete result[key];
  });
  return result;
});

/** 宿主 Drawer 属性：注入默认值 → 字段配置 → 受控 open 与固定的 header 形态 */
const drawerProps = computed<DrawerProps>(() => {
  const fieldAttrs = { ...(attrs as Record<string, any>) };
  FIELD_POPUP_TRIGGER_KEYS.forEach(key => {
    delete fieldAttrs[key];
  });
  return mergeProps(providerDrawerAttrs.value, fieldAttrs, {
    open: props.open,
    // 操作栏由 title 插槽承载，关闭能力由取消按钮与遮罩提供
    closable: false,
  }) as DrawerProps;
});
</script>

<template>
  <Drawer
    ref="drawerRef"
    v-bind="drawerProps"
    :aria-label="titleLabel"
    aria-modal="true"
    @close="emit('cancel')"
    @after-open-change="open => !open && emit('closed')"
  >
    <template v-if="showHeader" #title>
      <div class="pro-field-popup-header">
        <button
          type="button"
          class="pro-field-popup-action pro-field-popup-cancel"
          @click="emit('cancel')"
        >
          <SlotComponent :component="cancelText" />
        </button>
        <div :id="titleId" class="pro-field-popup-title">
          <SlotComponent :component="title" />
        </div>
        <button
          type="button"
          class="pro-field-popup-action pro-field-popup-confirm"
          @click="emit('confirm')"
        >
          <SlotComponent :component="confirmText" />
        </button>
      </div>
    </template>
    <slot />
    <template v-if="props.footer !== undefined || $slots.footer" #footer>
      <SlotComponent :component="props.footer" />
      <slot name="footer" />
    </template>
  </Drawer>
</template>

<style scoped>
.pro-field-popup-header {
  display: flex;
  gap: var(--am-padding-sm);
  align-items: center;
  width: 100%;
  white-space: nowrap;
}

.pro-field-popup-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-weight: 500;
  text-align: center;
  text-overflow: ellipsis;
}

.pro-field-popup-action {
  flex: none;
  min-width: 44px;
  padding: 0;
  color: var(--am-color-text-secondary);
  font-weight: 400;
  font-size: var(--am-font-size-lg);
  font-family: inherit;
  line-height: var(--am-line-height-lg);
  background: transparent;
  border: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.pro-field-popup-action:active {
  opacity: 0.6;
}

.pro-field-popup-confirm {
  color: var(--am-color-primary);
  font-weight: 500;
  text-align: end;
}

.pro-field-popup-cancel {
  text-align: start;
}
</style>

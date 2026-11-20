<script lang="ts" setup>
/**
 * 字段弹层外壳：基于 Vant Popup 呈现，顶部可选「取消 · 标题 · 确定」操作栏，内容区滚动，底部可选自定义区域。
 *
 * @component FieldPopup
 * @internal
 *
 * @param {boolean} [open] - 是否打开
 * @param {boolean} [showHeader=true] - 是否渲染头部
 * @param {SlotComponentType} [title] - 标题内容
 * @param {SlotComponentType} [confirmText] - 确认按钮内容
 * @param {SlotComponentType} [cancelText] - 取消按钮内容
 * @param {SlotComponentType} [footer] - 内容区下方的自定义区域
 *
 * @slot default - 弹层内容
 * @slot footer - 底部自定义区域
 */
import { computed, inject, mergeProps, toValue, useAttrs, useId } from 'vue';
import { Popup } from '../../../../shared/ui';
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
  /** 点击取消或遮罩 */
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
const titleLabel = computed(() =>
  typeof title.value === 'string' && title.value.trim()
    ? title.value
    : undefined
);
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

/** Provider 中真正属于宿主 Popup 的属性 */
const providerPopupAttrs = computed(() => {
  const result = { ...providerDefaults.value };
  FIELD_POPUP_SEMANTIC_KEYS.forEach(key => {
    delete result[key];
  });
  FIELD_POPUP_TRIGGER_KEYS.forEach(key => {
    delete result[key];
  });
  return result;
});

/** 宿主 Popup 属性：注入默认值 → 字段配置 → 受控 show */
const popupProps = computed(() => {
  const fieldAttrs = { ...(attrs as Record<string, any>) };
  FIELD_POPUP_TRIGGER_KEYS.forEach(key => {
    delete fieldAttrs[key];
  });
  return mergeProps(providerPopupAttrs.value, fieldAttrs, {
    show: props.open,
  });
});
</script>

<template>
  <Popup
    v-bind="popupProps"
    :aria-labelledby="showHeader ? titleId : undefined"
    :aria-label="showHeader ? undefined : titleLabel"
    aria-modal="true"
    @close="emit('cancel')"
    @closed="emit('closed')"
  >
    <div class="pro-field-popup">
      <div v-if="showHeader" class="pro-field-popup-header">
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
      <div class="pro-field-popup-body">
        <slot />
      </div>
      <div
        v-if="props.footer !== undefined || $slots.footer"
        class="pro-field-popup-footer"
      >
        <SlotComponent :component="props.footer" />
        <slot name="footer" />
      </div>
    </div>
  </Popup>
</template>

<style scoped>
.pro-field-popup {
  display: flex;
  flex-direction: column;
  max-height: 80vh;
  color: var(--van-text-color, #323233);
  background: var(--van-popup-background, var(--van-background-2, #fff));
}

.pro-field-popup-header {
  display: flex;
  flex: none;
  gap: var(--van-padding-sm, 12px);
  align-items: center;
  min-height: 44px;
  padding: var(--van-padding-sm, 12px) var(--van-padding-md, 16px);
  border-bottom: var(--van-border-width, 1px) solid
    var(--van-border-color, #ebedf0);
}

.pro-field-popup-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-weight: 500;
  font-size: var(--van-font-size-lg, 16px);
  white-space: nowrap;
  text-align: center;
  text-overflow: ellipsis;
}

.pro-field-popup-action {
  flex: none;
  min-width: 44px;
  padding: 0;
  color: var(--van-text-color-2, #646566);
  font-weight: 400;
  font-size: var(--van-font-size-lg, 16px);
  font-family: inherit;
  line-height: var(--van-line-height-lg, 1.5);
  background: transparent;
  border: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.pro-field-popup-action:active {
  opacity: 0.6;
}

.pro-field-popup-confirm {
  color: var(--van-primary-color, #1989fa);
  font-weight: 500;
  text-align: end;
}

.pro-field-popup-cancel {
  text-align: start;
}

.pro-field-popup-body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
}

.pro-field-popup-footer {
  flex: none;
  padding: var(--van-padding-sm, 12px) var(--van-padding-md, 16px);
  border-top: var(--van-border-width, 1px) solid
    var(--van-border-color, #ebedf0);
}
</style>

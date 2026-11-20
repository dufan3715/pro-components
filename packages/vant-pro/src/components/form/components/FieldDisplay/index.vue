<script lang="ts" setup>
/**
 * 字段展示区：展示格式化文本或 `displayRender` 自定义内容，点击打开弹层、点击清空按钮清除字段值。
 *
 * @component FieldDisplay
 * @internal
 *
 * @param {string} [text] - 已格式化的展示文本
 * @param {string} [placeholder] - 空值占位文案
 * @param {SlotComponentType} [render] - 自定义展示内容
 * @param {SlotComponentType} [clearIcon] - 自定义清空按钮内容
 * @param {DisplayRenderContext} [renderContext] - 自定义展示内容的渲染上下文
 * @param {boolean} [clearable] - 是否允许清空
 * @param {boolean} [hasValue] - 字段是否有值
 * @param {boolean} [disabled] - 是否禁用
 *
 * @slot default - 自定义展示内容（优先级高于 `render`）
 */
import type { DisplayRenderContext, SlotComponentType } from '../../types';
import FieldClear from '../FieldClear/index.vue';
import SlotComponent from '../SlotComponent/index.vue';

defineOptions({ name: 'FieldDisplay', inheritAttrs: false });

type Props = {
  /** 已格式化的展示文本 */
  text?: string;
  /** 空值占位文案 */
  placeholder?: string;
  /** 自定义展示内容 */
  render?: SlotComponentType;
  /** 自定义清空按钮内容 */
  clearIcon?: SlotComponentType;
  /** 自定义展示内容的渲染上下文 */
  renderContext?: DisplayRenderContext;
  /** 是否允许清空 */
  clearable?: boolean;
  /** 字段是否有值 */
  hasValue?: boolean;
  /** 是否禁用 */
  disabled?: boolean;
};

const props = withDefaults(defineProps<Props>(), {
  text: '',
  placeholder: undefined,
  render: undefined,
  clearIcon: undefined,
  renderContext: undefined,
  clearable: false,
  hasValue: false,
  disabled: undefined,
});

const emit = defineEmits<{
  /** 点击展示区 */
  open: [];
  /** 点击清空按钮 */
  clear: [];
}>();
</script>

<template>
  <div class="pro-field-display">
    <div
      class="pro-field-display-button"
      :class="{ 'pro-field-display-button--disabled': props.disabled }"
      @click.stop="!props.disabled && emit('open')"
    >
      <span
        v-if="!props.render"
        class="pro-field-popup-display"
        :class="{ 'pro-field-popup-display--placeholder': !props.text }"
      >
        {{ props.text || props.placeholder }}
      </span>
      <SlotComponent
        v-else
        :component="props.render"
        v-bind="props.renderContext || {}"
      />
    </div>
    <FieldClear
      v-if="props.clearable && props.hasValue && !props.disabled"
      :icon="props.clearIcon"
      @clear="emit('clear')"
    />
  </div>
</template>

<style scoped>
.pro-field-display {
  display: flex;
  gap: var(--van-padding-xs, 8px);
  align-items: center;
  width: 100%;
}

.pro-field-display-button {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: var(--van-padding-xs, 8px);
  align-items: center;
  justify-content: flex-end;
  min-width: 0;
  padding: 0;
  color: inherit;
  font: inherit;
  text-align: inherit;
  background: transparent;
  border: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.pro-field-display-button--disabled {
  color: var(--van-text-color-3, #c8c9cc);
  cursor: not-allowed;
}

.pro-field-popup-display {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: inherit;
  font: inherit;
  white-space: nowrap;
  text-align: inherit;
  text-overflow: ellipsis;
}

.pro-field-popup-display--placeholder {
  color: var(--van-field-placeholder-text-color, #c8c9cc);
}
</style>

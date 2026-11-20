<script lang="ts" setup>
/**
 * 字段展示区：以只读输入框展示字段值，或按 `displayRender` 渲染自定义内容；点击打开弹层、点击清空按钮清除字段值。
 *
 * @component FieldDisplay
 * @internal
 *
 * @param {string} [id] - 与 FormItem 标签 `for` 关联的字段 id
 * @param {string} [text] - 已格式化的展示文本
 * @param {string} [placeholder] - 空值占位文案
 * @param {boolean} [disabled] - 是否禁用
 * @param {boolean} [clearable] - 是否允许清空
 * @param {boolean} [hasValue] - 字段是否有值，自定义展示区按此判定清空按钮
 * @param {SlotComponentType} [render] - 自定义展示内容，传入时替换默认只读输入框
 * @param {SlotComponentType} [clearIcon] - 自定义清空按钮内容
 * @param {DisplayRenderContext} [renderContext] - 自定义展示内容的渲染上下文
 *
 * @slot default - 自定义展示内容（优先级高于 `render`）
 */
import { Input } from '../../../../shared/ui';
import type { DisplayRenderContext, SlotComponentType } from '../../types';
import SlotComponent from '../SlotComponent/index.vue';
import FieldClear from '../FieldClear/index.vue';

defineOptions({ name: 'FieldDisplay', inheritAttrs: false });

type Props = {
  /** 控件 id，与 FormItem 标签的 `for` 关联 */
  id?: string;
  /** 已格式化的展示文本 */
  text?: string;
  /** 空值占位文案 */
  placeholder?: string;
  /** 是否禁用 */
  disabled?: boolean;
  /** 是否允许清空 */
  clearable?: boolean;
  /** 字段是否有值 */
  hasValue?: boolean;
  /** 自定义展示内容 */
  render?: SlotComponentType;
  /** 自定义清空按钮内容 */
  clearIcon?: SlotComponentType;
  /** 自定义展示内容的渲染上下文 */
  renderContext?: DisplayRenderContext;
};

const props = withDefaults(defineProps<Props>(), {
  id: undefined,
  text: '',
  placeholder: undefined,
  disabled: undefined,
  clearable: false,
  hasValue: false,
  render: undefined,
  clearIcon: undefined,
  renderContext: undefined,
});

const emit = defineEmits<{
  /** 点击展示区 */
  open: [];
  /** 点击清空按钮 */
  clear: [];
}>();
</script>

<template>
  <div v-if="props.render" class="pro-field-display-custom">
    <button
      :id="props.id"
      type="button"
      class="pro-field-display-button"
      :disabled="props.disabled"
      aria-haspopup="dialog"
      @click="emit('open')"
    >
      <SlotComponent
        :component="props.render"
        v-bind="props.renderContext || {}"
      />
    </button>
    <FieldClear
      v-if="props.clearable && props.hasValue && !props.disabled"
      :icon="props.clearIcon"
      @clear="emit('clear')"
    />
  </div>

  <Input
    v-else
    :id="props.id"
    :value="props.text"
    :placeholder="props.placeholder"
    :disabled="props.disabled"
    readonly
    aria-haspopup="dialog"
    class="pro-field-display"
    @click="emit('open')"
    @keydown.enter.prevent="emit('open')"
    @keydown.space.prevent="emit('open')"
  >
    <template #suffix>
      <FieldClear
        v-if="props.clearable && props.hasValue && !props.disabled"
        :icon="props.clearIcon"
        @clear="emit('clear')"
      />
    </template>
  </Input>
</template>

<style scoped>
.pro-field-display {
  width: 100%;
}

.pro-field-display-custom {
  display: flex;
  gap: var(--am-padding-xs);
  align-items: center;
  width: 100%;
}

.pro-field-display-button {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: var(--am-padding-xs);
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

.pro-field-display-button:disabled {
  color: var(--am-color-text-disabled);
  cursor: not-allowed;
}
</style>

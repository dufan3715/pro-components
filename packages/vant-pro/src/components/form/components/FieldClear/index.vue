<script lang="ts" setup>
/**
 * 字段清空按钮
 *
 * @component FieldClear
 * @description 在字段展示区渲染统一的清空入口，显隐由父组件控制。
 *
 * @param {SlotComponentType} [icon] - 自定义清空内容，缺省渲染宿主清空图标
 *
 * @slot default - 自定义清空内容（默认宿主清空图标）
 */
import { computed } from 'vue';
import { useLocale } from '../../../../locale';
import type { SlotComponentType } from '../../types';
import SlotComponent from '../SlotComponent/index.vue';
import { Icon } from '../../../../shared/ui';

defineOptions({ name: 'FieldClear', inheritAttrs: false });

type Props = {
  /** 自定义清空内容，缺省渲染宿主清空图标 */
  icon?: SlotComponentType;
};

const props = withDefaults(defineProps<Props>(), {
  icon: undefined,
});

const emit = defineEmits<{
  /** 点击清空 */
  clear: [];
}>();

const { t } = useLocale();
const clearLabel = computed(() => t('field.clear'));
</script>

<template>
  <button
    type="button"
    class="pro-field-display-clear"
    :aria-label="clearLabel"
    @click.stop="emit('clear')"
    @keydown.enter.stop
    @keydown.space.stop
  >
    <SlotComponent v-if="props.icon" :component="props.icon" />
    <slot v-else>
      <Icon name="clear" class="pro-field-clear-icon" />
    </slot>
  </button>
</template>

<style scoped>
.pro-field-display-clear {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 1.4em;
  height: 1.4em;
  padding: 0;
  color: var(--van-text-color-3, #c8c9cc);
  font-size: 1.1em;
  font-family: inherit;
  line-height: 1;
  background: transparent;
  border: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.pro-field-clear-icon {
  font-size: 1.1em;
}

.pro-field-display-clear:active {
  color: var(--van-text-color-2, #646566);
}
</style>

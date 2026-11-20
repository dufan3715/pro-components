<script setup lang="ts">
import { computed } from 'vue';
import { Input } from '@antdv-next/mobile';

const props = defineProps<{
  /** 字段值（由 BaseField 通过 v-model 注入） */
  value?: string;
  /** 字段路径（自定义组件会额外收到该属性） */
  path?: string;
  placeholder?: string;
}>();

// 声明 update:value 后，该监听器不会出现在 $attrs 中，避免重复回写
const emit = defineEmits(['update:value']);

const innerValue = computed({
  get: () => props.value,
  set: val => emit('update:value', val),
});
</script>

<template>
  <Input
    v-model:value="innerValue"
    v-bind="$attrs"
    :placeholder="placeholder ?? '（自定义输入框）'"
  />
</template>

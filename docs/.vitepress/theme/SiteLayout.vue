<script setup lang="ts">
import DefaultTheme from 'vitepress/theme';

defineProps<{
  currentLib: string;
}>();
</script>

<template>
  <DefaultTheme.Layout>
    <template #nav-bar-title-after>
      <span
        v-if="currentLib"
        class="current-lib"
        :title="`当前组件库：${currentLib}`"
      >
        {{ currentLib }}
      </span>
    </template>
    <template #sidebar-nav-before>
      <p
        v-if="currentLib"
        class="current-lib-sidebar"
        :title="`当前组件库：${currentLib}`"
      >
        当前组件库
        <span class="current-lib-sidebar-value">{{ currentLib }}</span>
      </p>
    </template>
  </DefaultTheme.Layout>
</template>

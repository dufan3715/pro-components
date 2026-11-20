<script lang="ts" setup>
import { useData } from 'vitepress';
import { ConfigProvider, theme } from '@antdv-next/mobile';
import zhCN from '@antdv-next/mobile/locale/zh_CN';

const { isDark } = useData();
</script>

<template>
  <ConfigProvider
    :locale="zhCN"
    :theme="{
      algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    }"
  >
    <slot />
  </ConfigProvider>
</template>

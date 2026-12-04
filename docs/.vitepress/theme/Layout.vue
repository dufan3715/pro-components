<script setup lang="ts">
import { computed, nextTick, provide } from 'vue';
import { useData } from 'vitepress';
import AntdvNextLayout from './AntdvNextLayout.vue';
import AntdvNextMobileLayout from './AntdvNextMobileLayout.vue';
import AntdvLayout from './AntdvLayout.vue';
import ElLayout from './ElLayout.vue';
import SiteLayout from './SiteLayout.vue';
import VantLayout from './VantLayout.vue';
import { ProComponentProvider as VantProvider } from '@qin-ui/vant-pro';
import { ProComponentProvider as AntdvProvider } from '@qin-ui/antd-vue-pro';
import { ProComponentProvider as AntdvNextProvider } from '@qin-ui/antdv-next-pro';
import { ProComponentProvider as ElementProvider } from '@qin-ui/element-plus-pro';
import { ProComponentProvider as MobileProvider } from '@qin-ui/antdv-next-mobile-pro';

const { isDark, page } = useData();

const lib = computed(() => page.value.relativePath.split('/')[0]);

// 五个适配包各自的文档目录名，用于在导航栏标识当前组件库
const LIB_NAMES = [
  'antdv-next-pro',
  'antd-vue-pro',
  'element-plus-pro',
  'vant-pro',
  'antdv-next-mobile-pro',
];

const currentLib = computed(() =>
  LIB_NAMES.includes(lib.value) ? lib.value : ''
);

const hostLayout = computed(() => {
  switch (lib.value) {
    case 'vant-pro':
      return VantLayout;
    case 'antd-vue-pro':
      return AntdvLayout;
    case 'antdv-next-pro':
      return AntdvNextLayout;
    case 'element-plus-pro':
      return ElLayout;
    case 'antdv-next-mobile-pro':
      return AntdvNextMobileLayout;
    default:
      return undefined;
  }
});

const proProvider = computed(() => {
  switch (lib.value) {
    case 'vant-pro':
      return VantProvider;
    case 'antd-vue-pro':
      return AntdvProvider;
    case 'antdv-next-pro':
      return AntdvNextProvider;
    case 'element-plus-pro':
      return ElementProvider;
    case 'antdv-next-mobile-pro':
      return MobileProvider;
    default:
      return undefined;
  }
});

// 移动端字段弹层就地渲染，弹层与遮罩落在文档的手机壳屏幕内
const proProviderVars = computed(() =>
  lib.value === 'antdv-next-mobile-pro'
    ? { 'pro-field-popup': { getContainer: false } }
    : undefined
);

const enableTransitions = () =>
  'startViewTransition' in document &&
  window.matchMedia('(prefers-reduced-motion: no-preference)').matches;

provide('toggle-appearance', async ({ clientX: x, clientY: y }: MouseEvent) => {
  if (!enableTransitions()) {
    isDark.value = !isDark.value;
    return;
  }

  const clipPath = [
    `circle(0px at ${x}px ${y}px)`,
    `circle(${Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y)
    )}px at ${x}px ${y}px)`,
  ];

  await document.startViewTransition(async () => {
    isDark.value = !isDark.value;
    await nextTick();
  }).ready;

  document.documentElement.animate(
    { clipPath: isDark.value ? clipPath.reverse() : clipPath },
    {
      duration: 300,
      easing: 'ease-in',
      fill: 'forwards',
      pseudoElement: `::view-transition-${isDark.value ? 'old' : 'new'}(root)`,
    }
  );
});
</script>

<template>
  <component :is="hostLayout" v-if="hostLayout">
    <component
      :is="proProvider"
      v-if="proProvider"
      :component-vars="proProviderVars"
    >
      <SiteLayout :current-lib="currentLib" />
    </component>
    <SiteLayout v-else :current-lib="currentLib" />
  </component>
  <SiteLayout v-else :current-lib="currentLib" />
</template>

<style>
::view-transition-old(root),
::view-transition-new(root) {
  mix-blend-mode: normal;
  animation: none;
}

::view-transition-old(root),
.dark::view-transition-new(root) {
  z-index: 1;
}

::view-transition-new(root),
.dark::view-transition-old(root) {
  z-index: 9999;
}

.VPSwitchAppearance {
  width: 22px !important;
}

.VPSwitchAppearance .check {
  transform: none !important;
}
</style>

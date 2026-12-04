<script setup lang="ts">
/**
 * 移动端 demo 手机壳
 *
 * @description 以深色边框 + 刘海包裹演示内容，屏幕固定高度并在内部滚动；
 * 屏幕建立包含块并裁剪，fixed 定位的弹层 / 遮罩呈现于屏幕内。
 *
 * @slot default - 演示组件
 */
defineOptions({ name: 'MobileDemoFrame' });
</script>

<template>
  <div class="mobile-demo-frame">
    <div class="mobile-demo-screen">
      <div class="mobile-demo-statusbar" aria-hidden="true" />
      <slot />
    </div>
    <span class="mobile-demo-notch" aria-hidden="true" />
    <span class="mobile-demo-home-indicator" aria-hidden="true" />
  </div>
</template>

# 高级：拓展、覆盖组件

当自定义组件需要在多个表单中复用时，可以在 `ProComponentProvider` 中注册 `componentMap`，并通过 TypeScript 的**模块扩充**（Module Augmentation）获得与内置组件一致的类型提示。

<script setup>
import Demo from './demo.vue'
</script>

## 运行时渲染演示

<br />
<ClientOnly>
  <MobileDemoFrame class="vp-raw">
    <Demo />
  </MobileDemoFrame>
</ClientOnly>

## 1. 扩充类型定义

在你的项目中（例如 `src/typings/antdv-next-mobile-pro.d.ts` 或 `env.d.ts`）对 `ComponentMap` 接口进行声明合并：

```ts
// env.d.ts
import MyNumberPad from '@/components/MyNumberPad.vue';

declare module '@qin-ui/antdv-next-mobile-pro' {
  // 扩充 ComponentMap
  interface ComponentMap {
    'my-number-pad': typeof MyNumberPad;
  }
}
```

扩充后，字段配置即可使用 `component: 'my-number-pad'` 并获得该组件的 Props 类型提示。

## 2. 注册与覆盖

在运行时使用 `ProComponentProvider` 注入实际的组件实例；也可以直接覆盖内置组件（如下例覆盖 `input`）：

<<< ./demo.vue

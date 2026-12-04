# 使用自定义组件

当内置的组件类型不满足需求时，可以：

1. 在字段配置中通过 `component` 直接传入组件对象（推荐 `markRaw` 包裹，避免被 Vue 深度代理）；
2. 使用以字段 `path` 命名的 `ProForm` 插槽，插槽优先于 `component` 渲染。

自定义控件只需支持 `value` / `update:value`（或通过 `modelProp` 指定其他通道）。

<script setup>
import Demo from './demo.vue'
</script>

## 表单展示

<br />
<ClientOnly>
  <MobileDemoFrame class="vp-raw">
    <Demo />
  </MobileDemoFrame>
</ClientOnly>

## 代码实现

<<< ./demo.vue

## CustomInput 代码实现

<<< ./CustomInput.vue

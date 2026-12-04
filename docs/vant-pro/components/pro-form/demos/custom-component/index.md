# 使用自定义组件

当内置的组件类型不满足需求时，你可以使用 `component: 'custom'`，然后传入一个自定义渲染函数，或者传入外部组件。

<script setup>
import Demo from './demo.vue'
</script>

## 表单展示

<br />
<MobileDemoFrame class="vp-raw">
  <Demo />
</MobileDemoFrame>

## 代码实现

<<< ./demo.vue

## CustomInput 代码实现

<<< ./CustomInput.vue

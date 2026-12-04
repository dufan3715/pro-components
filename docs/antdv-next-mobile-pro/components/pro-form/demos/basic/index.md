# 基础表单

通过 `useForm` 声明字段配置，`ProForm` 接收表单实例即可渲染。示例包含文本、数字、选择、日期与开关，提交时由宿主 `Form` 完成校验并触发 `finish`。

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

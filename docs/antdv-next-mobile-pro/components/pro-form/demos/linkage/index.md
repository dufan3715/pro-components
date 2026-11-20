# 处理逻辑联动

在复杂表单中，经常需要字段之间联动，例如「选择已婚时才显示配偶信息」。`useForm` 暴露了响应式的 `formData` 与 `setField`，可以用 `computed`、`ref` 或 `watch` 三种方式实现联动。

<script setup>
import Demo from './demo.vue'
</script>

## 表单展示

<br />
<ClientOnly>
  <div class="mobile-demo-frame vp-raw">
    <Demo />
  </div>
</ClientOnly>

## 代码实现

<<< ./demo.vue

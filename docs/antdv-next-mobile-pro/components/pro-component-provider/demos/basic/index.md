---
aside: false
---

# 基础使用

使用 `ProComponentProvider` 包裹应用根组件，统一配置表单与控件的默认属性。下例把表单统一改为纵向布局，并调整输入框的默认最大长度。

<script setup>
import Demo from './demo.vue'
</script>

### 组件展示

<br />
<ClientOnly>
  <MobileDemoFrame class="vp-raw">
    <Demo />
  </MobileDemoFrame>
</ClientOnly>

### 代码实现

<<< ./demo.vue

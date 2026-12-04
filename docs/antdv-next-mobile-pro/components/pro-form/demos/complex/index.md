# 复杂表单

演示嵌套字段、分组容器与多种内置控件。选择类组件（`select` / `cascader` / `picker` / `date-picker`）在宿主中自带底部弹层，直接透传 `title` 等属性即可。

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

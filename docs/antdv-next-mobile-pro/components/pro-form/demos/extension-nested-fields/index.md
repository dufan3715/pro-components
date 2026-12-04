# 嵌套字段与动态增减

用 `fields` 表达父字段下的子字段，并通过 `setField` 动态增删。

<script setup>
import Demo from './demo.vue'
</script>

## 效果

<MobileDemoFrame class="vp-raw">
  <Demo />
</MobileDemoFrame>

## 关键点

- 父字段只提供 `fields`，不配置 `component`；
- 子字段使用完整 `path`；
- 动态增减时替换父字段的 `fields` 数组；
- 父字段可配合 `formItemContainer` 做分组容器。

## 代码

<<< ./demo.vue

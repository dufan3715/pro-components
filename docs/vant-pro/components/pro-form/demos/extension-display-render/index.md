# 自定义展示区

`displayFormatter` 只生成只读文本；`displayRender` 接管整个展示区，可渲染任意 Vue 内容。

<script setup>
import Demo from './demo.vue'
</script>

## 效果

<MobileDemoFrame class="vp-raw">
  <Demo />
</MobileDemoFrame>

## 对比

| 配置               | 输出         | 适用场景               |
| :----------------- | :----------- | :--------------------- |
| `displayFormatter` | 字符串       | 简单文本摘要           |
| `displayRender`    | VNode / 组件 | 标签、缩略图、多行摘要 |

本示例同时配置了两者，弹层触发行最终由 `displayRender` 渲染。

## 代码

<<< ./demo.vue

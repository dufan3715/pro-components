# 弹层字段

`popup` 字段在单元格只展示摘要文本，点击后在共享弹层内渲染真实控件。弹层顶部固定「取消 · 标题 · 确定」操作栏，确认写回、取消丢弃；控件自带的工具栏默认隐藏。

`picker` / `date-picker` / `time-picker` / `cascader` / `area` 默认即弹层，示例只保留需要自定义配置的 `popup` 对象。

本示例覆盖：默认操作栏、恢复控件工具栏、自定义标题 / 文案 / 底部区域、`displayRender` 自定义展示区。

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

# 字段插槽与样式

通过 `slots` 注入控件内部内容，通过 `componentClass` / `fieldClass` / `fieldStyle` 标记样式层级。

<script setup>
import Demo from './demo.vue'
</script>

## 效果

<MobileDemoFrame class="vp-raw">
  <Demo />
</MobileDemoFrame>

## 层级

- `slots['left-icon']`：控件内部前置内容；
- `slots.button`：控件内部后缀操作；
- `componentClass`：内部控件根类名；
- `fieldClass`：外层 `van-field` 类名；
- `fieldStyle`：外层字段 CSS 变量与样式。

## 代码

<<< ./demo.vue

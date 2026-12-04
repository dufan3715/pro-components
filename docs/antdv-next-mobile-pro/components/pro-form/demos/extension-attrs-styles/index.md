# 属性与样式标记

用 `componentDataAttrs` / `formItemDataAttrs` / `componentClass` / `formItemClass` 标记控件与 FormItem 层级。

<script setup>
import Demo from './demo.vue'
</script>

## 效果

<MobileDemoFrame class="vp-raw">
  <Demo />
</MobileDemoFrame>

## 层级

- `componentDataAttrs`：落到内部控件根节点；
- `formItemDataAttrs`：落到 FormItem 根节点；
- `componentClass`：内部控件类名；
- `formItemClass` / `formItemStyle`：FormItem 行类名与样式。

## 代码

<<< ./demo.vue

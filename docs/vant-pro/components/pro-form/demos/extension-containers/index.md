# 容器扩展

`componentContainer` 包裹内部控件；`fieldContainer` 包裹嵌套字段容器。Vant 适配层不提供 `formItemContainer`。

<script setup>
import Demo from './demo.vue'
</script>

## 效果

<MobileDemoFrame class="vp-raw">
  <Demo />
</MobileDemoFrame>

## 渲染层级

```text
FormItem
  └─ componentContainer
       └─ component
```

- `componentContainer` 适合给单个控件增加布局或操作区；
- 嵌套字段的分组容器使用 `fieldContainer`，见“扩展：嵌套字段”；
- 桌面三包与 mobile 额外支持 `formItemContainer`。

## 代码

<<< ./demo.vue

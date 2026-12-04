# 容器扩展

`formItemContainer` 包裹整个 FormItem 行，`componentContainer` 只包裹内部控件。

<script setup>
import Demo from './demo.vue'
</script>

## 效果

<MobileDemoFrame class="vp-raw">
  <Demo />
</MobileDemoFrame>

## 渲染层级

```text
formItemContainer
  └─ FormItem
       └─ componentContainer
            └─ component
```

- `formItemContainer` 适合分组卡片、区块容器；
- `componentContainer` 适合给单个控件增加布局或操作区；
- 两者可同时使用，作用层级不同。

## 代码

<<< ./demo.vue

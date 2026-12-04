# 弹层进阶

在「弹层字段」基础上，`popup` 配置还支持操作栏定制与底部自定义区域：

- `title` / `confirmText` / `cancelText`：覆盖标题与确认/取消按钮内容；
- `footer`：在内容区下方渲染自定义区域，可放置说明或自定义按钮；
- `disabled`：字段禁用时整行与触发行都不可打开。

本示例的「操作栏」字段在 `footer` 中提供「保存」按钮调用 `form.formPopup.confirm()` 完成写回。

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

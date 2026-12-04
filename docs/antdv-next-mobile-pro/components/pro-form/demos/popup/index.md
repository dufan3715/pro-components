# 弹层字段

移动端常见交互：单元格只展示摘要文本，点击后在底部弹层里渲染真正的控件，确认后才写回字段值。给字段配置 `popup` 即可，`displayFormatter` 控制单元格摘要文本。

没有弹层形态的控件（如 `checkbox-group`、自定义列表）最适合用这种方式；自带弹层的选择类组件（`select` / `picker` / `date-picker` / `cascader` / `calendar`）不需要再包一层。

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

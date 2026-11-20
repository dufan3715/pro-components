# ProForm 配置式表单

基于 `@qin-ui/pro-components-core` 的 `useForm` Hook 与 Vant 组件封装的高级表单。它通过 Schema 驱动数据流，使用 `path` 和 `component` 配置每个表单项。

> **演示环境**：本页示例运行在对应包的 `ProComponentProvider` 下，因此会展示内置默认占位符与组件默认值。复制示例到项目时，请同样使用 `ProComponentProvider` 包裹 `ProForm`；未使用 Provider 时不会注入这些默认文案。

## 基础用法

```vue
<script setup lang="ts">
import { ProForm, useForm } from '@qin-ui/vant-pro';

type FormData = { name: string; age: number };

const form = useForm<FormData>({}, [
  {
    path: 'name',
    label: '姓名',
    component: 'field',
    rules: [{ required: true, message: '请填写姓名' }],
  },
  {
    path: 'age',
    label: '年龄',
    component: 'stepper',
  },
]);
</script>

<template>
  <ProForm :form="form" />
</template>
```

## API

### `useForm(initData?, initFields?, root?)` 参数

| 参数         | 类型             | 说明                                                                                         |
| ------------ | ---------------- | -------------------------------------------------------------------------------------------- |
| `initData`   | `DeepPartial<D>` | 表单初始数据                                                                                 |
| `initFields` | `Field<D>[]`     | 表单字段初始配置                                                                             |
| `root`       | `boolean`        | 是否为根 form 实例（用于嵌套 form 场景），默认 `true`。也可作为唯一参数调用 `useForm(root?)` |

> `useForm` 支持两种调用方式：`useForm(initData?, initFields?, root?)` 或 `useForm(root?)`。

### `useForm` 返回的实例对象 (`form`)

| 属性/方法                             | 类型                             | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `formData`                            | `Reactive<D>`                    | 响应式表单数据对象，可直接读写                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `getFormData(path?)`                  | `(path?) => any`                 | 读取字段值，不传 path 返回全部数据                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `setFormData(path, value)`            | `-`                              | 设置字段值，value 支持函数形式 `(prev) => next`；也可传对象批量覆盖整个表单                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `fields`                              | `Ref<Field<D>[]>`                | 响应式字段配置数组                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `getField(path, options?)`            | `-`                              | 获取字段配置，支持路径字符串或查找函数；`options.all` 返回所有匹配                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `setField(path, patch, options?)`     | `-`                              | 更新字段配置，默认合并模式；`options.updateType: 'rewrite'` 覆盖，`options.all` 批量更新                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `deleteField(path, options?)`         | `-`                              | 删除字段配置，`options.all` 批量删除                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `appendField(path, field, options?)`  | `-`                              | 在指定字段后追加，传 `undefined` 在末尾追加                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `prependField(path, field, options?)` | `-`                              | 在指定字段前插入，传 `undefined` 在开头插入                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `getParentField(path, options?)`      | `-`                              | 获取字段父级，一级字段返回虚拟根容器                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `formRef`                             | `Ref<FormInstance \| undefined>` | 底层 Vant Form 实例的引用，可调用 `validate()`、`resetValidation()` 等方法                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `formPopup`                           | `FormPopup`                      | 共享弹层管理对象，提供 `open({ path, value, config, onConfirm, onClose })`、`confirm()`、`cancel()`、`dispose()`、`updateConfig(config)`、`visible`、`config`、`value`、`updateValue(value)`。`config` 是当前打开配置（宿主 Popup 属性 + `title` / `confirmText` / `cancelText` / `footer` / `clearIcon` 语义配置）；`updateConfig(config)` 只修改当前打开的配置；`open` 的 `config` 仅对本次打开生效；关闭后配置清空，Provider/DEFAULT 由 FieldPopup 继续生效；`value` 与内联分支同为控件侧取值（已应用字段 `valueFormatter.get`） |

`cancel()` / `confirm()` 后 `visible` 立即为 `false`；字段路径、草稿与 `config` 保留到宿主关闭动画结束，再由外壳内部清理。关闭期间再次 `open()` 会直接替换内容并重新显示。

### `ProForm` Props

| 属性   | 类型      | 默认值 | 说明                                                 |
| ------ | --------- | ------ | ---------------------------------------------------- |
| `form` | `Form<D>` | -      | `useForm` 返回的实例，可选，不传时自动创建根表单实例 |

### 字段配置（`Field`）

#### 公共属性

| 属性                 | 类型                                                          | 说明                                                            |
| -------------------- | ------------------------------------------------------------- | --------------------------------------------------------------- |
| `path`               | `Path<D>`                                                     | 字段标识，对应 `formData` 中的 key                              |
| `label`              | `SlotComponentType`                                           | 字段标签，支持字符串、组件、VNode、函数等                       |
| `component`          | 见下方组件表                                                  | 使用的内置组件名或自定义组件                                    |
| `hidden`             | `MaybeRef<boolean>`（支持 `boolean` / `Ref` / `ComputedRef`） | 是否隐藏                                                        |
| `disabled`           | `WithRef<boolean>`（支持 `boolean` / `Ref` / `ComputedRef`）  | 是否禁用                                                        |
| `rules`              | `FormItemRule[]`                                              | Vant 表单校验规则                                               |
| `slots`              | `Slots`                                                       | 字段插槽配置                                                    |
| `fields`             | `Fields<D>`                                                   | 嵌套子字段配置                                                  |
| `fieldStyle`         | `StyleValue`                                                  | 外层 `van-field` 样式属性                                       |
| `fieldClass`         | `ClassValue`                                                  | 外层 `van-field` 样式类名                                       |
| `fieldContainer`     | `Component`                                                   | 嵌套字段容器包裹组件                                            |
| `componentStyle`     | `StyleValue`                                                  | 内部组件样式                                                    |
| `componentClass`     | `ClassValue`                                                  | 内部组件类名                                                    |
| `componentContainer` | `Component`                                                   | 组件外层包裹容器                                                |
| `valueFormatter`     | `ValueFormatter`                                              | 值转换函数（支持 `get`/`set` 形式）；双参声明才注入旧值快照     |
| `displayFormatter`   | `DisplayFormatter`                                            | 针对 Popup 展现形式的组件，将选中值转化为输入框展示文字         |
| `displayRender`      | `DisplayRender`                                               | 自定义展示区渲染器（组件或渲染函数），替换默认只读文本          |
| `modelProp`          | `string`                                                      | v-model 绑定属性名                                              |
| `popup`              | `boolean \| FieldPopupConfig`                                 | 是否通过共享弹层展示该组件（含三段式操作栏）；选择类默认 `true` |
| `extraProps`         | `Record<string, any>`                                         | 额外的自定义属性，不会被当作组件参数传递                        |

> **响应式支持**：除了 `component`、`fields`、`slots`、`modelProp` 等属性之外，很多属性均支持 `Ref` 或 `ComputedRef` 以实现动态表单。

> **校验触发时机是 Form 级配置**（vant 默认 `onBlur`）：Form 级经 `<ProForm validateTrigger="onChange">` 或 `componentVars['pro-form'].validateTrigger` 下发；字段级写在 `rules` 的 `trigger`（如 `{ required: true, trigger: 'onChange' }`）。字段配置顶层写 `validateTrigger` 不生效，且会作为 DOM 属性落到 `van-field` 根节点。

#### 字段弹层（`popup`）

#### 两包默认值差异

| 组件                                                           | vant-pro           | antdv-next-mobile-pro |
| :------------------------------------------------------------- | :----------------- | :-------------------- |
| `picker` / `date-picker` / `time-picker` / `cascader` / `area` | 默认 `popup: true` | 默认内联              |
| 其他内置组件                                                   | 默认内联           | 默认内联              |
| `signature`                                                    | 默认内联           | 默认内联              |

需要跨包一致时请显式配置 `popup: true` 或 `popup: false`。

`picker` / `date-picker` / `time-picker` / `cascader` / `area` 默认 `popup: true`：单元格只展示 `displayFormatter` 摘要，点击后在**表单共享弹层**内渲染真实控件；显式 `popup: false` 可恢复内联控件。其他字段配置 `popup: true` 或传入 `FieldPopupConfig` 后同样走弹层。`signature` 默认内联；显式配置 `popup: true` 时，签名组件自带「确定」会经 `submit` 载荷自动写回签名图并关闭弹层，「清除」按取消处理。默认顶部操作栏「取消 · 标题 · 确定」，确认写回；取消按钮或遮罩关闭丢弃（默认 `closeOnClickOverlay: true`）。返回键由宿主容器处理，组件不额外监听。

| 配置项        | 类型                | 默认值       | 说明                                                                                    |
| ------------- | ------------------- | ------------ | --------------------------------------------------------------------------------------- |
| `showHeader`  | `boolean`           | `true`       | 是否渲染头部操作栏；picker/date/time/area 设为 `false` 时需同时显式 `showToolbar: true` |
| `title`       | `SlotComponentType` | 字段 `label` | 头部标题内容                                                                            |
| `confirmText` | `SlotComponentType` | 跟随宿主语言 | 确认按钮内容                                                                            |
| `cancelText`  | `SlotComponentType` | 跟随宿主语言 | 取消按钮内容                                                                            |
| `footer`      | `SlotComponentType` | -            | 内容区下方的自定义区域                                                                  |
| `clearIcon`   | `SlotComponentType` | 宿主清空图标 | 弹层触发区清空按钮内容；仅替换内容，按钮语义与清空事件不变                              |
| 其余键        | `PopupProps`        | -            | 透传 Vant Popup（`position` / `teleport` / `closeOnClickOverlay` ...）                  |

- 弹层打开时 `field.getComponentRef()` 返回弹层内真实控件实例，关闭/卸载后返回 `undefined`；内联模式返回字段控件；
- 操作栏内容默认跟随宿主 Vant 语言（`Locale.use`），可通过 `ProComponentProvider` 的 `locale` 或字段 `popup.confirmText` / `popup.cancelText` 覆盖；
- `picker` / `date-picker` / `time-picker` 默认关闭控件自带 toolbar；`area` 无 `showToolbar` 属性；`cascader` 隐藏共享弹层头部，使用宿主 Cascader header（标题由 Provider locale 注入）；
- 校验使用字段原始值，`displayFormatter` 仅影响展示；
- **弹层事件名**：Provider 组件配置支持 `popupConfirmEventName` / `popupCancelEventName`，缺省 `onConfirm` / `onCancel`；Cascader 默认映射为 `onFinish` / `onClose`，BaseField 不再按组件名分支。
- **默认展示**：`displayFormatter` 由 `INJECT_CONFIG` 各组件 `default` 提供，可通过 `ProComponentProvider` 的 `componentVars` 覆盖；formatter 接收 `(value, { component, attrs })`，未提供或返回 `undefined` 时回退 JSON。picker/date/time 默认解析 label 或连接日期/时间；cascader/area 的标量 code 会解析完整层级（area 输出「省 / 市 / 区县」），数组按层级展示；其他数组与普通对象按 JSON 展示（空集合按空值处理，回退占位符）；
- 数组/对象字段绑定原始值会在 dev 触发 Vant `Field.modelValue` 类型警告，属于宿主 prop 类型限制，不影响校验；
- 确认写回后执行 `trigger` 为 `onChange` 的规则，未声明 `trigger` 视为 `onChange`；取消/遮罩不校验，显式 `onBlur` 规则不在 popup 中执行；

  > `picker` / `date-picker` / `time-picker` / `area` 默认关闭宿主 toolbar；`showHeader: false` 时必须显式 `showToolbar: true`，否则没有确认入口。

- 全局默认：`componentVars['pro-field-popup']` 可配置 `showHeader` / `title` / `confirmText` / `cancelText` / `clearIcon` 默认值（`footer` 除外），字段级优先。

完整用法（默认操作栏 / 恢复控件工具栏 / 自定义文案与底部区域 / `displayRender`）见 [弹层字段示例](./demos/popup/)。

##### 自定义展示区（`displayRender`）

`displayFormatter` 只产出文本；需要渲染 Vue 组件（标签、缩略图）时用 `displayRender`：

```ts
{
  path: 'city',
  label: '城市',
  component: 'picker',
  displayRender: ctx =>
    h('div', { class: 'chips' }, ctx.value.map(v => h('span', {}, v))),
}
```

`displayRender` 接收 `DisplayRenderContext`：`value` / `text` / `hasValue` / `disabled` / `clearable` / `open` / `clear`。

- 自定义内容渲染在 VanField 的 `#input` 插槽内，`label` / 箭头 / 点击态仍由 VanField 承载；
- 清空按钮在 `clearable` 且 `hasValue` 时由框架渲染；内容可用 `popup.clearIcon` 或 Provider `componentVars['pro-field-popup'].clearIcon` 替换，缺省使用宿主清空图标，按钮语义与清空事件不变；
- 内容默认视为展示型；内部可交互元素请 `event.stopPropagation()` 并调用 `ctx.clear()` / `ctx.open()`；
- `displayRender` 不支持 `ref` / `computed` 包装。

#### 内置组件（`component` 取值）

支持了 Vant 的绝大部分数据录入组件：

- `field` (文本框)
- `switch` (开关)
- `stepper` (步进器)
- `rate` (评分)
- `slider` (滑块)
- `uploader` (上传)
- `checkbox-group` (复选框组)
- `radio-group` (单选框组)
- `picker` (选择器)
- `date-picker` (日期选择器)
- `time-picker` (时间选择器)
- `cascader` (级联选择器)
- `area` (省市区选择器)
- `signature` (签名)
- `button` (按钮)
- `custom` (完全自定义)

> 未注册的字符串组件会输出告警并跳过控件渲染；不再降级为原生元素。自定义控件请通过 `componentMap` / `ProComponentProvider` 注册，或直接传入组件对象。

## 插槽

以字段 `path` 命名的插槽优先于 `component` 渲染，作用域为字段当前的绑定值与合并后的控件属性。

| 作用域参数            | 说明                                                                        |
| --------------------- | --------------------------------------------------------------------------- |
| `modelValue`          | 字段当前值（已应用 `valueFormatter.get`）                                   |
| `onUpdate:modelValue` | 回写字段值；校验时机由 Form 级 `validateTrigger` 决定（vant 默认 `onBlur`） |
| `disabled`            | 合并后的禁用状态（字段 > 表单 > Provider）                                  |
| `path`                | 字段标识                                                                    |
| 其余键                | 合并后的控件属性（Provider 注入的 `clearable` / `placeholder` 等）          |

作用域对象可直接 `v-bind` 给控件，控件自身的 v-model 事件即完成回写：

```vue
<template>
  <ProForm :form="form" @submit="handleSubmit">
    <template #name="scoped">
      <van-field v-bind="scoped" />
    </template>
  </ProForm>
</template>
```

> 插槽替换的是整行控件，字段配置为 `component: 'field'`（或不配置 `component`）时使用本写法。

> `scoped` 同时携带 `path` 等上下文键，`v-bind` 会一并下发；只读展示场景可直接取 `modelValue` 渲染。
>
> 键名随字段 `modelProp` 变化（默认 `modelValue` / `onUpdate:modelValue`）；Provider 注入的控件属性按字段的字符串 `component` 解析，仅用插槽而未配置 `component` 时仅字段级属性生效。

## 使用示例

- [基础表单](./demos/basic/)
- [复杂表单](./demos/complex/)
- [使用自定义组件](./demos/custom-component/)
- [处理逻辑联动](./demos/linkage/)
- [弹层字段](./demos/popup/)
- [全部组件](./demos/all-components/)
- [高级：拓展、覆盖组件](./demos/advanced-component-typing/)
- [容器扩展](./demos/extension-containers/)
- [嵌套字段](./demos/extension-nested-fields/)
- [自定义展示区](./demos/extension-display-render/)
- [字段插槽](./demos/extension-field-slots/)

# ProForm 配置式表单

基于 `@qin-ui/pro-components-core` 的 `useForm` Hook 与 [antdv-next mobile](https://m.antdv-next.com) 的 `Form` / `FormItem` 封装的高级表单。它通过 Schema 驱动数据流，使用 `path` 和 `component` 配置每个表单项。

> **演示环境**：本页示例运行在对应包的 `ProComponentProvider` 下，因此会展示内置默认占位符与组件默认值。复制示例到项目时，请同样使用 `ProComponentProvider` 包裹 `ProForm`；未使用 Provider 时不会注入这些默认文案。

## 基础用法

```vue
<script setup lang="ts">
import { ProForm, useForm } from '@qin-ui/antdv-next-mobile-pro';

type FormData = { name: string; age: number; agree: boolean };

const form = useForm<FormData>({ name: '', age: 18, agree: false }, [
  {
    path: 'name',
    label: '姓名',
    component: 'input',
    rules: [{ required: true, message: '请填写姓名' }],
  },
  {
    path: 'age',
    label: '年龄',
    component: 'input-number',
  },
  {
    path: 'agree',
    label: '同意条款',
    component: 'switch',
  },
]);
</script>

<template>
  <ProForm :form="form" @finish="values => console.log(values)" />
</template>
```

## 属性分层透传（核心规则）

ProForm 是渲染引擎，真实 UI 全部来自宿主 `FormItem` 与控件。字段配置上的属性按宿主 `FormItem` 的声明面**两层分流**，写错层就会失效：

```text
<am-form-item label="城市" :rules="[...]" arrow>   ← FormItem 层（单元格）
  <am-picker :columns="[...]" :title="..." />      ← 控件层（输入组件）
</am-form-item>
```

| 属性                                                                                                                                                                                                                                                                                                                     | 落到哪一层                       | 说明                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------- | ------------------------ |
| `label` / `rules` / `required` / `help` / `extra` / `arrow` / `clickable` / `hasFeedback` / `validateStatus` / `validateTrigger` / `validateFirst` / `validateDebounce` / `messageVariables` / `noStyle` / `layout` / `labelAlign` / `labelWidth` / `colon` / `contentAlign` / `id` / `rootClass` / `classes` / `styles` | `FormItem`                       | 宿主 FormItem 声明过的键 |
| 其余全部（`placeholder` / `options` / `columns` / `title` / `allowClear` / `min` / `max` / `mode` / `disabled` / ...）                                                                                                                                                                                                   | 内部控件                         | 以宿主组件 Props 为准    |
| `component` / `path` / `name` / `fields` / `hidden` / `slots` / `modelProp` / `valueFormatter` / `componentClass` / `componentStyle` / `componentContainer` / `componentDataAttrs` / `formItemClass` / `formItemStyle` / `formItemContainer` / `formItemDataAttrs` / `extraProps`                                        | ProForm 逻辑消费，**不绑到 DOM** | 框架级                   |

::: tip 键名冲突
`classes` / `styles` / `id` / `validateStatus` 在 FormItem 与部分控件上都存在。本库按「FormItem 优先」分流；如需设置控件层的根类名/样式，请使用 `componentClass` / `componentStyle`。
:::

## API

### `useForm(initData?, initFields?, root?)` 参数

| 参数         | 类型             | 说明                                                                                         |
| ------------ | ---------------- | -------------------------------------------------------------------------------------------- |
| `initData`   | `DeepPartial<D>` | 表单初始数据                                                                                 |
| `initFields` | `Field<D>[]`     | 表单字段初始配置                                                                             |
| `root`       | `boolean`        | 是否为根 form 实例（用于嵌套 form 场景），默认 `true`。也可作为唯一参数调用 `useForm(root?)` |

> `useForm` 支持两种调用方式：`useForm(initData?, initFields?, root?)` 或 `useForm(root?)`。

### `useForm` 返回的实例对象 (`form`)

| 属性/方法                             | 类型                             | 说明                                                                                                                                                       |
| ------------------------------------- | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `formData`                            | `Reactive<D>`                    | 响应式表单数据对象，可直接读写（不带 `.value`）                                                                                                            |
| `getFormData(path?)`                  | `(path?) => any`                 | 读取字段值，支持 `'user.address.city'` 深层路径                                                                                                            |
| `setFormData(path, value)`            | `-`                              | 设置字段值，value 支持函数形式 `(prev) => next`；也可传对象批量覆盖整个表单                                                                                |
| `fields`                              | `Ref<Field<D>[]>`                | 响应式字段配置数组                                                                                                                                         |
| `getField(path, options?)`            | `-`                              | 获取字段配置，支持路径字符串或查找函数；`options.all` 返回所有匹配                                                                                         |
| `setField(path, patch, options?)`     | `-`                              | 更新字段配置，默认合并模式；`options.updateType: 'rewrite'` 覆盖，`options.all` 批量更新                                                                   |
| `deleteField(path, options?)`         | `-`                              | 删除字段配置，`options.all` 批量删除                                                                                                                       |
| `appendField(path, field, options?)`  | `-`                              | 在指定字段后追加，传 `undefined` 在末尾追加，入参可为字段数组                                                                                              |
| `prependField(path, field, options?)` | `-`                              | 在指定字段前插入，传 `undefined` 在开头插入                                                                                                                |
| `getParentField(path, options?)`      | `-`                              | 获取字段父级，一级字段返回虚拟根容器                                                                                                                       |
| `formRef`                             | `Ref<FormInstance \| undefined>` | 底层宿主 Form 实例引用，可调用 `validate()`、`resetFields()`、`setFieldsValue()`、`scrollToField()` 等方法                                                 |
| `formPopup`                           | `FormPopup`                      | 共享弹层管理对象：`open(...)` / `confirm()` / `cancel()` / `dispose()` / `visible` / `config`（只读）/ `value`（只读）/ `updateValue()` / `updateConfig()` |

`cancel()` / `confirm()` 后 `visible` 立即为 `false`；字段路径、草稿与 `config` 保留到宿主关闭动画结束，再由外壳内部清理。关闭期间再次 `open()` 会直接替换内容并重新显示。

字段对象上还会挂载实例访问器（不可枚举属性）：

| 访问器                        | 说明                                                                       |
| ----------------------------- | -------------------------------------------------------------------------- |
| `getFormItemRef()`            | 宿主 `FormItem` 组件实例（`validate` / `clearValidate` / `nativeElement`） |
| `getFormItemComputedProps()`  | 实际下发给 FormItem 的属性快照                                             |
| `getComponentRef()`           | 控件组件实例；弹层关闭/卸载后为 `undefined`                                |
| `getComponentComputedProps()` | 实际下发给控件的属性快照                                                   |

### `ProForm` Props

除 `form` 外，其余属性全部透传给宿主 `Form`：

| 属性                                                       | 类型                                                    | 默认值         | 说明                                                                                  |
| ---------------------------------------------------------- | ------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------- |
| `form`                                                     | `Form<D>`                                               | -              | `useForm` 返回的实例，可选，不传时自动创建根表单实例                                  |
| `model`                                                    | `Record<string, any>`                                   | -              | **由 `form.formData` 自动注入**，无需手动传入                                         |
| `layout`                                                   | `'horizontal' \| 'vertical'`                            | `'horizontal'` | 表单布局                                                                              |
| `labelAlign`                                               | `'start' \| 'end'`                                      | `'start'`      | 水平布局下标签对齐                                                                    |
| `labelWidth`                                               | `number \| string`                                      | `5.6em`        | 水平布局下标签宽度                                                                    |
| `labelWrap` / `colon` / `contentAlign`                     | `-`                                                     | -              | 标签换行、冒号、控件对齐                                                              |
| `mode`                                                     | `'default' \| 'card'`                                   | `'default'`    | `card` 为带圆角的内嵌卡片                                                             |
| `disabled`                                                 | `boolean`                                               | -              | 表单级禁用，控件跟随宿主上下文                                                        |
| `size` / `variant`                                         | `'small' \| 'middle' \| 'large'` / 形态变体             | -              | 表单内控件尺寸与形态（Form 内控件默认 `borderless`）                                  |
| `rules`                                                    | `FormRulesMap`                                          | -              | 表单级校验规则，与字段 `rules` 合并                                                   |
| `validateTrigger`                                          | `'change' \| 'blur' \| ('change' \| 'blur')[] \| false` | `'change'`     | 统一校验触发时机                                                                      |
| `validateMessages` / `requiredMark` / `scrollToFirstError` | `-`                                                     | -              | 校验文案、必填标记、提交失败滚动                                                      |
| `header` / `footer`                                        | `VueNode`                                               | -              | 表单项上方标题 / 下方区域（注意：**Props 形式**，不要使用同名插槽，插槽名保留给字段） |
| `class` / `style` / `data-*`                               | -                                                       | -              | 经 attrs 透传给宿主 `<form>` 根节点                                                   |

### `ProForm` 事件

以下事件由宿主 `Form` 触发，经 attrs 透传：

| 事件           | 说明                   | 类型                                         |
| -------------- | ---------------------- | -------------------------------------------- |
| `finish`       | 提交且校验通过         | `(values: Record<string, any>) => void`      |
| `finishFailed` | 提交且校验失败         | `({ values, errorFields, message }) => void` |
| `submit`       | 提交时触发（校验前）   | `(event: Event) => void`                     |
| `reset`        | 原生重置后触发         | `(event: Event) => void`                     |
| `validate`     | 任一字段校验结束       | `(name, status, errors) => void`             |
| `valuesChange` | 用户操作导致字段值变化 | `(changedValues, values) => void`            |

### 字段配置（`Field`）

#### 框架级属性

| 属性                                | 类型                        | 说明                                                                                   |
| ----------------------------------- | --------------------------- | -------------------------------------------------------------------------------------- |
| `path` / `name`                     | `Path<D>`                   | 字段标识（`name` 优先），对应 `formData` 中的路径                                      |
| `component`                         | 见下方组件表                | 内置组件名，或直接传入自定义组件；未注册的字符串组件告警后跳过渲染                     |
| `label`                             | `SlotComponentType`         | 字段标签，支持字符串、组件、VNode、函数（落到 FormItem）                               |
| `fields`                            | `Fields<D>`                 | 嵌套子字段配置                                                                         |
| `hidden`                            | `MaybeRef<boolean>`         | 是否隐藏；**隐藏即过滤**（不渲染、不参与校验）                                         |
| `disabled`                          | `WithRef<boolean>`          | 是否禁用；字段级优先，未声明时继承表单级                                               |
| `rules`                             | `FormRule[]`                | 校验规则（落到 FormItem）                                                              |
| `slots`                             | `Slots`                     | 字段插槽配置，FormItem 插槽（`label`/`help`/`extra`/`arrow`）与控件插槽自动分流        |
| `modelProp`                         | `string`                    | v-model 通道，默认 `value`（`checkbox`/`switch` 为 `checked`，`upload` 为 `fileList`） |
| `valueFormatter`                    | `ValueFormatter`            | 值转换（`get` 读 / `set` 写），双参声明才注入旧值快照                                  |
| `displayFormatter`                  | `DisplayFormatter`          | 弹层/展示区的文本格式化                                                                |
| `displayRender`                     | `DisplayRender`             | 自定义展示区渲染器（组件或渲染函数），见「字段级弹层」                                 |
| `formItemClass` / `formItemStyle`   | `ClassValue` / `StyleValue` | FormItem 根节点类名 / 样式                                                             |
| `formItemContainer`                 | `Component`                 | FormItem 的包裹容器                                                                    |
| `formItemDataAttrs`                 | `Record<string, string>`    | 附加到 FormItem DOM 节点的属性                                                         |
| `componentClass` / `componentStyle` | `ClassValue` / `StyleValue` | 控件根节点类名 / 样式                                                                  |
| `componentContainer`                | `Component`                 | 控件的包裹容器                                                                         |
| `componentDataAttrs`                | `Record<string, string>`    | 附加到控件 DOM 节点的属性                                                              |
| `extraProps`                        | `Record<string, any>`       | 业务自定义属性，不会被当作组件参数                                                     |

> **响应式支持**：除 `component`、`fields`、`slots`、`modelProp`、`valueFormatter`、`displayRender`、`*Container` 等属性外，其余属性均支持 `Ref` / `ComputedRef`，可实现动态表单。

#### FormItem 层属性（节选）

| 属性                                                              | 类型                     | 说明                                        |
| ----------------------------------------------------------------- | ------------------------ | ------------------------------------------- |
| `rules` / `required`                                              | `FormRule[]` / `boolean` | 校验规则与必填标记                          |
| `help` / `extra`                                                  | `VueNode`                | 提示信息 / 额外说明                         |
| `arrow` / `clickable`                                             | `boolean \| VueNode`     | 行尾箭头 / 整行可点击                       |
| `validateStatus` / `hasFeedback`                                  | `-`                      | 手动校验状态 / 状态图标                     |
| `validateTrigger` / `validateFirst` / `validateDebounce`          | `-`                      | 字段级校验时机、规则短路、防抖              |
| `noStyle`                                                         | `boolean`                | 只渲染控件，不渲染单元格                    |
| `layout` / `labelAlign` / `labelWidth` / `colon` / `contentAlign` | `-`                      | 覆盖表单级布局（`contentAlign` 默认 `end`） |
| `id`                                                              | `string`                 | 控件 id，默认由字段路径生成                 |
| `rootClass` / `classes` / `styles`                                | `-`                      | 语义化类名 / 样式                           |

#### 内置组件（`component` 取值）

| `component`      | 宿主组件          | 默认 v-model 通道                                             |
| ---------------- | ----------------- | ------------------------------------------------------------- |
| `input`          | `AmInput`         | `value`                                                       |
| `textarea`       | `AmTextArea`      | `value`                                                       |
| `input-password` | `AmInputPassword` | `value`                                                       |
| `input-search`   | `AmInputSearch`   | `value`                                                       |
| `input-number`   | `AmInputNumber`   | `value`                                                       |
| `input-otp`      | `AmInputOTP`      | `value`                                                       |
| `select`         | `AmSelect`        | `value`                                                       |
| `cascader`       | `AmCascader`      | `value`                                                       |
| `picker`         | `AmPicker`        | `value`                                                       |
| `date-picker`    | `AmDatePicker`    | `value`                                                       |
| `time-picker`    | `AmTimePicker`    | `value`                                                       |
| `calendar`       | `AmCalendar`      | `value`                                                       |
| `checkbox-group` | `AmCheckboxGroup` | `value`                                                       |
| `checkbox`       | `AmCheckbox`      | `checked`                                                     |
| `radio-group`    | `AmRadioGroup`    | `value`                                                       |
| `switch`         | `AmSwitch`        | `checked`                                                     |
| `slider`         | `AmSlider`        | `value`                                                       |
| `rate`           | `AmRate`          | `value`                                                       |
| `selector`       | `AmSelector`      | `value`                                                       |
| `segmented`      | `AmSegmented`     | `value`                                                       |
| `upload`         | `AmUpload`        | `fileList`                                                    |
| `signature`      | `AmSignature`     | 无 v-model；内联由用户监听 `confirm` 写值，popup 模式自动写回 |
| `custom`         | 用户传入组件      | `value`（可用 `modelProp` 指定）                              |

::: warning 选择类组件无需 `popup`
`select` / `cascader` / `picker` / `date-picker` / `time-picker` / `calendar` 在宿主中**自带底部弹层**（`trigger` + 独立弹层），与 `vant-pro` 的 `popup: true` 写法不同。需要自定义弹层行为时直接透传宿主的 `title` / `okText` / `cancelText` / `getContainer` / `trigger` 等属性。

`popup` 面向**没有弹层形态**的控件（`checkbox-group`、自定义列表等），配置在自带弹层的组件上会叠加两层弹层。
:::

::: tip 行尾箭头
选择类控件自带后缀箭头，若同时又给 FormItem 设置了 `arrow: true`，行尾会出现两个箭头。二者择一即可：给控件传 `:suffix-icon="null"`（由 FormItem 的 `arrow` 统一渲染），或去掉 `arrow`（由控件渲染）。
:::

### valueFormatter 值转换

控制表单值与组件值之间的转换，**在表单数据写入前执行**：

```ts
// 函数形态：仅 set（写入）方向生效
{ path: 'name', valueFormatter: (val, oldVal) => val?.trim() }

// 对象形态：get 读出时转换 + set 写入时转换（双向）
{
  path: 'tags',
  component: 'picker',
  valueFormatter: {
    get: (val) => (Array.isArray(val) ? val.join(',') : val),
    set: (val) => (typeof val === 'string' ? val.split(',') : val),
  },
}
```

- `set` 显式声明两个形参（`(val, oldVal) => ...`）时才注入旧值快照（只读深拷贝）；使用默认参数或剩余参数声明时按单形参处理。
- `get` 仅影响控件侧取值，`formData` 始终保存数据值。

### 字段级弹层（popup）

移动端常见交互：单元格只展示摘要文本，点击后在底部弹层里渲染真正的控件（复选框组、自定义列表等），确认后才写回字段值。每个表单实例只渲染一个弹层外壳（宿主 Drawer），字段内容经 Teleport 注入。

#### 两包默认值差异

| 组件                                                           | vant-pro           | antdv-next-mobile-pro |
| :------------------------------------------------------------- | :----------------- | :-------------------- |
| `picker` / `date-picker` / `time-picker` / `cascader` / `area` | 默认 `popup: true` | 默认内联              |
| 其他内置组件                                                   | 默认内联           | 默认内联              |
| `signature`                                                    | 默认内联           | 默认内联              |

需要跨包一致时请显式配置 `popup: true` 或 `popup: false`。

```vue
<script setup lang="ts">
import { ProForm, useForm } from '@qin-ui/antdv-next-mobile-pro';

const form = useForm({ hobbies: [] as string[] }, [
  {
    path: 'hobbies',
    label: '爱好',
    component: 'checkbox-group',
    options: ['阅读', '运动', '音乐'],
    // 开启弹层
    popup: true,
    // 触发行清空按钮（数组字段清空为 []）
    allowClear: true,
    // 单元格摘要文本
    displayFormatter: vals => (vals ?? []).join('、'),
    rules: [{ type: 'array', required: true, message: '请选择爱好' }],
  },
]);
</script>

<template>
  <ProForm :form="form" />
</template>
```

**交互语义**

| 行为      | 说明                                                                                                          |
| --------- | ------------------------------------------------------------------------------------------------------------- |
| 打开      | 点击触发行（只读输入框）打开共享弹层；打开时以当前值快照作为草稿                                              |
| 确认      | 点击操作栏「确定」把草稿写回 `formData`，并触发 `change` 校验                                                 |
| 取消      | 点击「取消」、遮罩或返回键丢弃草稿，不触发校验                                                                |
| signature | 无 v-model；内联模式监听 `confirm` 自行写值；显式 `popup` 时 `confirm` 载荷自动写回并关闭，`clear` 按取消处理 |
| 清空      | `allowClear` 为真且当前有值时，触发行展示清空按钮：数组置 `[]`，其余置 `undefined`                            |
| 行尾箭头  | `popup` 字段默认渲染 FormItem 箭头，显式 `arrow: false` 可关闭                                                |
| 整行可点  | `popup` 字段默认开启 FormItem `clickable`，点击单元格空白区域同样打开弹层；`clickable: false` 时仅触发行可点  |
| 禁用      | 字段级 / 表单级禁用时不打开弹层                                                                               |
| 校验隔离  | 展示区与弹层内草稿控件不触发 FormItem 校验；仅在确认写回（`change`）时校验                                    |

> 命令式 `formPopup.open({ path })` 要求同 path 字段唯一；同一表单存在多个同 path 字段时会同时渲染多个控件；请保证 path 唯一。

**`popup` 配置项**

`popup: true` 使用默认配置，或传入 `FieldPopupConfig`：

| 属性                                                                                                   | 类型                                                 | 说明                                                                         |
| ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- | ---------------------------------------------------------------------------- |
| `title`                                                                                                | `SlotComponentType`                                  | 头部标题，缺省取字段 `label`                                                 |
| `confirmText`                                                                                          | `SlotComponentType`                                  | 确认按钮内容，缺省跟随宿主语言 / Provider locale                             |
| `cancelText`                                                                                           | `SlotComponentType`                                  | 取消按钮内容，缺省跟随宿主语言 / Provider locale                             |
| `placement`                                                                                            | `'bottom' \| 'top' \| 'left' \| 'right' \| 'center'` | 弹层位置，默认 `'bottom'`                                                    |
| `maskClosable`                                                                                         | `boolean`                                            | 点击遮罩是否关闭（等同取消），默认 `true`                                    |
| `footer`                                                                                               | `SlotComponentType`                                  | 内容区下方的自定义区域                                                       |
| `clearIcon`                                                                                            | `SlotComponentType`                                  | 触发行清空按钮内容，缺省使用宿主清空图标；仅替换内容，按钮语义与清空事件不变 |
| `swipeToClose`                                                                                         | `boolean`                                            | 底部方向开启下拉关闭手势，默认 `false`                                       |
| `getContainer` / `zIndex` / `destroyOnHidden` / `size` / `height` / `rootClass` / `classes` / `styles` | -                                                    | 其余宿主 `Drawer` 属性透传                                                   |

> 弹层内容默认 `placement: 'bottom'` + `round` + `safeArea` + `destroyOnHidden`（关闭后卸载，再次打开重新挂载）。
> `componentVars['pro-field-popup']` 可统一配置弹层默认属性（`footer` 除外）；`showHeader` / `title` / `confirmText` / `cancelText` / `clearIcon` 可设全局默认值，字段级优先。
> 共享外壳由 `form.formPopup` 驱动：`open(...)` / `confirm()` / `cancel()` / `dispose()` / `visible` / `config` / `updateConfig()`。
>
> `confirm()` = 写回草稿并关闭（`change` 校验）；`cancel()` = 丢弃草稿并关闭（不校验）；`dispose()` = 生命周期静默清理（不写回、不校验、不触发回调），供字段卸载、切换表单等场景使用，业务通常无需调用。

#### 自定义展示区（`displayRender`）

`displayFormatter` 只产出文本；需要渲染 Vue 组件（标签、缩略图、多行摘要）时，用 `displayRender` 替换整个展示区：

```ts
{
  path: 'skills',
  label: '技能',
  component: 'checkbox-group',
  options: ['前端', '后端', '设计'],
  popup: { title: '选择技能' },
  allowClear: true,
  // 组件对象或渲染函数，参数为渲染上下文
  displayRender: ctx =>
    h('div', { class: 'chips' }, ctx.value.map(v => h('span', {}, v))),
}
```

`displayRender` 接收 `DisplayRenderContext`：

| 字段        | 类型                  | 说明                                          |
| ----------- | --------------------- | --------------------------------------------- |
| `value`     | `any`                 | 字段值（控件侧，已应用 `valueFormatter.get`） |
| `text`      | `string`              | `displayFormatter` 结果，可作为兜底文本       |
| `hasValue`  | `boolean`             | 是否有值（自定义模式下清空按钮按此判定）      |
| `disabled`  | `boolean`             | 是否禁用                                      |
| `clearable` | `boolean`             | 是否允许清空                                  |
| `id`        | `string \| undefined` | 字段 id，可用于关联标签                       |
| `open`      | `() => void`          | 打开弹层                                      |
| `clear`     | `() => void`          | 清空字段值                                    |

- **渲染外壳**：自定义内容渲染在可聚焦的 `<button>` 内（保留 `<label for>` 关联与键盘激活），清空按钮位于按钮外；
- **默认展示**：`displayFormatter(value, { component, attrs })` 优先；`INJECT_CONFIG` 为 picker/date-picker/time-picker/cascader 提供默认展示，可通过 Provider `componentVars` 覆盖；其他数组/普通对象按 JSON 展示，空集合回退占位符；
- **优先级**：`displayRender` > `displayFormatter` > 默认值推导；三者的文本兜底都可用 `ctx.text` 取到；
- **交互内容**：内容默认视为展示型；若内部有可交互元素（如可删除标签），请在其点击事件中 `event.stopPropagation()` 并调用 `ctx.clear()`，避免冒泡打开弹层；
- **响应式**：`displayRender` 与 `displayFormatter` 一样不支持 `ref` / `computed` 包装，运行期改字段配置即可替换。

> 展示区与弹层内容是两条链路：`displayRender` 只决定单元格展示；`<template #skills>` 决定弹层内容，两者可同时使用。

操作栏定制（`title` / `confirmText` / `cancelText`、`footer` 自定义按钮）与禁用态见 [弹层进阶](./demos/popup-advanced/)。

**与 valueFormatter 的分工**

- `valueFormatter` 作用于「控件值 ↔ formData」，弹层开启后仍然生效（草稿值即控件侧取值）；
- `displayFormatter` 只影响单元格摘要文本，不改变控件收到的值。

::: tip 插槽同样可用
以字段 `path` 命名的插槽会被渲染到弹层内，作用域的 `value` / `onUpdate:value` 指向弹层草稿，可直接实现自定义选择器：

```vue
<ProForm :form="form">
  <template #tags="scoped">
    <div class="tag-list">
      <button
        v-for="tag in allTags"
        :key="tag"
        type="button"
        @click="toggle(scoped, tag)"
      >
        {{ tag }}
      </button>
    </div>
  </template>
</ProForm>
```

:::

### 嵌套字段

```ts
{
  path: 'user',
  label: '用户信息',
  fields: [
    { path: 'user.name', label: '姓名', component: 'input' },
    { path: 'user.address.city', label: '城市', component: 'input' },
  ],
}
```

- 嵌套字段的 `path` 是**完整路径**，不与父级拼接；
- 分组字段同样渲染为 FormItem 单元格，可用 `formItemContainer`（如 `AmCard`）包裹；不需要单元格时给分组字段设置 `noStyle: true`；
- 分组字段的 `disabled` 会向子字段继承。

## 插槽

| 插槽      | 说明                                                  |
| --------- | ----------------------------------------------------- |
| `default` | 表单底部区域，可用于放置提交按钮等额外内容            |
| `[path]`  | 以字段 `path` 命名的动态插槽，优先于 `component` 渲染 |

动态插槽的作用域为字段当前的绑定值与合并后的控件属性：

| 作用域参数       | 说明                                                                                                 |
| ---------------- | ---------------------------------------------------------------------------------------------------- |
| `value`          | 字段当前值（已应用 `valueFormatter.get`）；键名随字段 `modelProp` 变化（如 `checkbox` 为 `checked`） |
| `onUpdate:value` | 回写字段值并触发 `change` 校验；键名同上随 `modelProp` 变化                                          |
| `disabled`       | 合并后的禁用状态（字段 > 表单 > Provider）；未声明任何禁用时不注入该键                               |
| `path`           | 字段标识                                                                                             |
| 其余键           | 合并后的控件属性（Provider 注入的 `allowClear` / `placeholder` 等）                                  |

```vue
<template>
  <ProForm :form="form">
    <template #name="scoped">
      <am-input v-bind="scoped" />
    </template>
  </ProForm>
</template>
```

> 插槽作用域对象可直接 `v-bind` 给自定义控件；只读展示场景可直接取 `value` 渲染。
>
> 注意：`ProForm` 的具名插槽全部视为**字段插槽**，因此 `header` / `footer` 请使用 Props 形式传入。

## 表单方法

通过 `form.formRef` 调用宿主 Form 实例方法：

```ts
// 校验（失败时 reject errorInfo）
await form.formRef.value?.validate();
await form.formRef.value?.validateFields(['name']);

// 重置与清除校验
form.formRef.value?.resetFields();
form.formRef.value?.clearValidate();

// 赋值与读取
form.formRef.value?.setFieldsValue({ name: '张三' });
form.formRef.value?.getFieldsValue();

// 滚动到字段
form.formRef.value?.scrollToField(['user', 'name']);
```

## 与其它实现的差异

| 能力                        | 本包 | 说明                                                                  |
| --------------------------- | ---- | --------------------------------------------------------------------- |
| 弹层字段（`popup`）         | ✅   | 表单级共享弹层（宿主 Drawer）+ 三段式操作栏，确认写回、取消丢弃       |
| 栅格布局（`grid` / `span`） | ❌   | 移动端使用 `layout` + `labelWidth`，或 `formItemContainer` 自定义分组 |
| `hidden` 字段               | 过滤 | 不渲染且不参与校验；需「隐藏但校验」请用 `noStyle` 或自定义渲染       |
| 动态插槽                    | ✅   | 插槽名 = 字段 `path`，优先级高于 `component`                          |
| `:form` 运行期替换          | ✅   | 代理路由 + `formKey` 子树重挂载，重置宿主校验与控件状态               |

## 使用示例

- [基础表单](./demos/basic/)
- [复杂表单](./demos/complex/)
- [使用自定义组件](./demos/custom-component/)
- [处理逻辑联动](./demos/linkage/)
- [弹层字段](./demos/popup/)
- [弹层进阶](./demos/popup-advanced/)
- [全部组件](./demos/all-components/)
- [高级：拓展、覆盖组件](./demos/advanced-component-typing/)
- [容器扩展](./demos/extension-containers/)
- [嵌套字段](./demos/extension-nested-fields/)
- [自定义展示区](./demos/extension-display-render/)
- [属性与样式标记](./demos/extension-attrs-styles/)

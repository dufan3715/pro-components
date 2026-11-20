# @qin-ui/antdv-next-mobile-pro

> 基于 **antdv-next mobile**（`@antdv-next/mobile`）与 **Vue 3.5+** 二次封装的移动端高级表单组件库，用配置对象描述表单，助您快速构建 Schema 驱动的移动端表单。

<p align="center">
  <img src="https://img.shields.io/badge/antdv--next%20mobile-0.2.x-blue" alt="antdv-next mobile" />
  <img src="https://img.shields.io/badge/Vue-3.5%2B-brightgreen" alt="Vue 3.5+" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-blue" alt="TypeScript" />
  <img src="https://img.shields.io/badge/License-MIT-green" alt="MIT" />
</p>

## 📝 使用示例和文档

- 宿主组件 API 与示例：[https://m.antdv-next.com](https://m.antdv-next.com)
- 本库文档站点：[https://dufan3715.github.io/pro-components/](https://dufan3715.github.io/pro-components/)

---

## ✨ 特性

- 🛡️ 基于 **antdv-next mobile** 封装，支持 Vue 3.5+
- 🔥 提供 **ProForm** 高级表单组件，通过配置即可快速生成移动端表单
- 📱 复用宿主的移动端形态：单元格布局、`borderless` 输入、底部弹层选择器
- 🪟 字段级弹层：任意控件可配置 `popup`，单元格触发、弹层内渲染真实控件，确认写回 / 取消丢弃
- ⚙️ 通过 JSON 配置动态生成表单字段，支持字段联动与嵌套分组
- 🧩 支持自定义组件扩展与声明合并类型推导
- 🎨 提供 **ProComponentProvider** 统一管理组件全局默认属性与文案
- 📐 完善的 TypeScript 类型推导，`component` 取值直接映射宿主组件 Props

> 本包是移动端表单库，**仅提供 ProForm + ProComponentProvider**，不含 ProTable。

---

## 📦 安装

确保已安装 `@antdv-next/mobile`（0.2.x）和 `vue`（3.5+）：

```bash
npm i @qin-ui/antdv-next-mobile-pro
# 或
pnpm add @qin-ui/antdv-next-mobile-pro
```

> `@antdv-next/mobile` 与 `vue` 均为 peerDependencies，需自行安装；样式请按宿主文档引入。
> `@antdv-next/mobile` 0.1.x 不再支持，请升级到 0.2.x。

---

## 🚀 快速开始

### 按需引入（推荐）

```vue
<script setup lang="ts">
import { useForm, ProForm } from '@qin-ui/antdv-next-mobile-pro';

type FormData = {
  name: string;
  age: number;
  city: string[];
  agree: boolean;
};

const form = useForm<FormData>({ name: '', age: 18, city: [], agree: false }, [
  {
    path: 'name',
    label: '姓名',
    component: 'input',
    rules: [{ required: true, message: '请输入姓名' }],
  },
  { path: 'age', label: '年龄', component: 'input-number' },
  {
    path: 'city',
    label: '城市',
    component: 'picker',
    columns: [
      [
        { label: '杭州', value: 'hz' },
        { label: '宁波', value: 'nb' },
      ],
    ],
  },
  { path: 'agree', label: '同意条款', component: 'switch' },
]);

const handleFinish = (values: FormData) => console.log('提交', values);
</script>

<template>
  <ProForm :form="form" @finish="handleFinish" />
</template>
```

### 全局注册

```ts
import { createApp } from 'vue';
import ProComponents from '@qin-ui/antdv-next-mobile-pro';
import App from './App.vue';

const app = createApp(App);
app.use(ProComponents); // 全局注册 ProForm、ProComponentProvider
app.mount('#app');
```

---

## 🧱 属性分层透传（核心规则）

ProForm 是渲染引擎，真实 UI 全部来自 antdv-next mobile。宿主结构是「`FormItem` 单元格 + 内部控件」**两层**，字段配置上的属性按宿主 `FormItem` 的声明面分流：

```
<am-form-item label="城市" :rules="[...]">   ← FormItem 层：label / rules / help / arrow ...
  <am-picker :columns="[...]" />            ← 控件层：columns / placeholder / title ...
</am-form-item>
```

| 属性                                                                                                                                                                                                                                                                                                                                            | 落到哪一层                       | 说明                     |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------- | :----------------------- |
| `label` / `rules` / `required` / `help` / `extra` / `arrow` / `clickable` / `hasFeedback` / `validateStatus` / `validateTrigger` / `validateFirst` / `validateDebounce` / `messageVariables` / `noStyle` / `layout` / `labelAlign` / `labelWidth` / `colon` / `contentAlign` / `id` / `rootClass` / `classes` / `styles`                        | `<am-form-item>`                 | 宿主 FormItem 声明过的键 |
| 其余全部（`placeholder` / `options` / `columns` / `title` / `allowClear` / `min` / `max` / `mode` / ...）                                                                                                                                                                                                                                       | 内部控件                         | 以宿主组件 Props 为准    |
| `component` / `path` / `name` / `fields` / `hidden` / `disabled` / `slots` / `modelProp` / `valueFormatter` / `displayFormatter` / `displayRender` / `popup` / `componentClass` / `componentStyle` / `componentContainer` / `componentDataAttrs` / `formItemClass` / `formItemStyle` / `formItemContainer` / `formItemDataAttrs` / `extraProps` | ProForm 逻辑消费，**不绑到 DOM** | 框架级                   |

> `formItemClass` / `formItemStyle` 绑到 FormItem 根节点，`componentClass` / `componentStyle` 绑到控件根节点。
> 键名在两层都存在时（如 `classes` / `styles` / `id` / `validateStatus`）以 FormItem 层为准，控件层语义请通过自定义插槽或自定义组件接入。

---

## 🧩 内置组件映射

`Field.component` 字符串取值与宿主组件的映射：

| component        | 宿主组件          | 默认 v-model 通道                                             |
| :--------------- | :---------------- | :------------------------------------------------------------ |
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

> 选择类组件（`picker` / `date-picker` / `time-picker` / `cascader` / `select` / `calendar`）自带底部弹层，**不需要**再配置 `popup`（否则会叠加两层弹层）；需要自定义弹层行为时直接透传宿主的 `title` / `okText` / `cancelText` / `getContainer` / `trigger` 等属性。
> 写控件属性前，属性名与类型**以宿主文档为准**：https://m.antdv-next.com

### 字段级弹层（popup）

移动端常见交互：单元格只展示摘要文本，点击后在底部弹层里渲染真正的控件（复选框组、自定义列表等），确认后才写回字段值。给字段配置 `popup` 即可：

```ts
{
  path: 'hobbies',
  label: '爱好',
  component: 'checkbox-group',
  options: ['阅读', '运动', '音乐'],
  popup: true,                                   // 开启弹层
  displayFormatter: vals => vals?.join('、') ?? '', // 单元格摘要文本
  allowClear: true,                              // 触发行展示清空按钮
}
```

#### 两包默认值差异

| 组件                                                           | vant-pro           | antdv-next-mobile-pro |
| :------------------------------------------------------------- | :----------------- | :-------------------- |
| `picker` / `date-picker` / `time-picker` / `cascader` / `area` | 默认 `popup: true` | 默认内联              |
| 其他内置组件                                                   | 默认内联           | 默认内联              |
| `signature`                                                    | 默认内联           | 默认内联              |

需要跨包一致时请显式配置 `popup: true` 或 `popup: false`。

- **共享单例**：每个表单实例只渲染一个弹层外壳（宿主 Drawer），字段内容经 Teleport 注入，同一时刻至多一个字段可见
- **确认 / 取消**：弹层内改动只写入草稿，点「确定」写回字段值并触发 `change` 校验，点「取消」（或遮罩、返回键、下拉手势）丢弃且不校验；操作栏文案跟随宿主语言，可由 Provider `locale` 覆盖；`signature` 无 v-model；内联模式需监听 `confirm` 自行写值，显式 `popup` 时自动写回签名图并关闭，`clear` 按取消处理
- **校验隔离**：展示区与弹层内草稿控件不参与 FormItem 的 `change` / `blur` 校验触发，避免草稿阶段按已提交值闪出必填错误
- **摘要文本**：`displayFormatter(value, { component, attrs })` 优先；`INJECT_CONFIG` 为 picker/date-picker/time-picker/cascader 提供默认 label/日期时间展示，可通过 Provider `componentVars` 覆盖；其他数组/对象按 JSON 展示，空集合回退占位符
- **自定义展示区**：`displayRender(ctx)` 可渲染任意 Vue 组件内容（标签、缩略图），ctx 提供 `value` / `text` / `hasValue` / `disabled` / `clearable` / `open` / `clear`；内容渲染在可聚焦按钮内，清空按钮按 `hasValue` 展示
- **触发行**：只读输入框，复用宿主 FormItem 的 `id` / 校验状态 / 占位符；`popup` 字段默认整行可点（宿主 `clickable`）并渲染行尾箭头；`clickable: false` 关闭整行点击（仍可点触发行打开），`arrow: false` 关闭箭头
- **配置项**：`popup: true | FieldPopupConfig`，可透传宿主 Drawer 属性（`placement` / `maskClosable` / `getContainer` / `zIndex` / `size` / `swipeToClose` ...），并扩展 `showHeader` / `title` / `confirmText` / `cancelText` / `footer` / `clearIcon`
- **全局默认**：`componentVars['pro-field-popup']` 可统一配置弹层属性（`footer` 除外）；`showHeader` / `title` / `confirmText` / `cancelText` / `clearIcon` 可设全局默认值，字段级优先
- **命令式 API**：`form.formPopup` 提供 `open({ path, value?, config?, onConfirm?, onClose? })` / `confirm()` / `cancel()` / `dispose()` / `visible` / `config`（只读）/ `value`（只读）/ `updateValue()` / `updateConfig()`（`open` 除 `path` 外均可选）；`cancel()` 为“用户取消”（丢弃草稿，不校验），`dispose()` 为生命周期静默清理（不触发回调）
- **clear**：支持 `allowClear` 的组件默认启用（显式 `false` 可关闭）；触发行展示清空按钮，数组字段清空为 `[]`，其余为 `undefined`；`popup.clearIcon` / Provider `pro-field-popup.clearIcon` 可替换按钮内容，缺省使用宿主清空图标

> 弹层字段的 `popup` / `displayFormatter` / `displayRender` 不会下发给控件；`valueFormatter` 仍作用于「控件值 ↔ formData」，`displayFormatter` 只影响单元格摘要文本。

---

## ⚙️ 隐式默认值（INJECT_CONFIG）

由 `ProComponentProvider` 注入，优先级低于字段配置。表单层默认值：

| componentVars key                                                | 默认预设                                                                                                                              |
| :--------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------ |
| `pro-form`                                                       | `{ scrollToFirstError: true, contentAlign: 'end' }`（`form` / `model` 不接受注入）                                                    |
| `pro-form-item`                                                  | `{ validateFirst: true }`（`name` 不接受注入）                                                                                        |
| `pro-field-popup`                                                | `{ placement: 'bottom', round: true, safeArea: true, destroyOnHidden: true }`                                                         |
| `input`                                                          | `{ maxlength: 100, allowClear: true }`                                                                                                |
| `textarea`                                                       | `{ maxlength: 200, showCount: true, allowClear: true }`                                                                               |
| `input-password`                                                 | `{ maxlength: 100, allowClear: true }`                                                                                                |
| `input-search`                                                   | `{ allowClear: true }`                                                                                                                |
| `select` / `cascader` / `picker` / `date-picker` / `time-picker` | `{ allowClear: true }`                                                                                                                |
| `calendar`                                                       | `{ poppable: true, trigger: true, allowClear: true }`                                                                                 |
| `checkbox` / `switch`                                            | `{ modelProp: 'checked' }`                                                                                                            |
| `upload`                                                         | `{ modelProp: 'fileList' }`                                                                                                           |
| `signature`                                                      | `{ modelProp: '', popupConfirmEventName: 'onConfirm', popupCancelEventName: 'onClear', popupConfirmPayload: args => args[0]?.image }` |
| 其余内置组件                                                     | `{}`                                                                                                                                  |

`popupConfirmEventName` / `popupCancelEventName` 指定控件确认/取消事件名；`popupConfirmPayload(args)` 把事件参数转换为写回值，`signature` 默认取 `args[0].image`。

**占位符来源**：`input` / `textarea` / `input-password` / `input-number` / `time-picker` 的默认值由 Provider `_localPlaceholderKey` 注入；`input-search` / `select` / `cascader` / `picker` / `date-picker` 未设置时使用宿主 locale 默认值。

---

## 🎛 ProComponentProvider

```vue
<script setup lang="ts">
import { ProComponentProvider } from '@qin-ui/antdv-next-mobile-pro';
</script>

<template>
  <ProComponentProvider
    :component-vars="{
      'pro-form': { layout: 'vertical' },
      'pro-form-item': { arrow: true },
      input: { maxlength: 20 },
      select: { placeholder: '请选择' },
    }"
    :component-map="{ input: MyInput }"
    :locale="{ 'input.placeholder': '请填写' }"
  >
    <router-view />
  </ProComponentProvider>
</template>
```

| 属性            | 说明                                                       |
| :-------------- | :--------------------------------------------------------- |
| `componentVars` | 组件默认属性，按组件名组织；支持嵌套 Provider 逐属性浅合并 |
| `componentMap`  | 自定义组件映射，覆盖同名内置组件（解析优先级高于内置映射） |
| `locale`        | 内置文案覆盖，未覆盖的文案跟随宿主 ConfigProvider 语言     |

嵌套多级 Provider 时，同名组件的配置**逐属性浅合并**（内层覆盖外层），非对象键整体覆盖。

---

## 🧬 字段配置要点

### 自定义组件四种接入方式

```ts
import { markRaw } from 'vue';

// 方式 1：直接传组件对象（SFC 需 markRaw）
{ path: 'name', component: markRaw(MyInput) }

// 方式 2：render 函数（需动态拼装 props）
{ path: 'name', component: (props, ctx) => h('div', ctx.attrs) }

// 方式 3：ProComponentProvider 注册 componentMap（全局复用 / 覆盖内置）
declare module '@qin-ui/antdv-next-mobile-pro' {
  interface ComponentMap {
    'my-input': typeof MyInput;
  }
}
{ path: 'name', component: 'my-input' }

// 方式 4：模板具名插槽（插槽名 = 字段 path，优先级最高）
```

```vue
<ProForm :form="form">
  <template #name="scoped">
    <am-input v-bind="scoped" />
  </template>
</ProForm>
```

插槽作用域包含字段值 `value`、回写通道 `onUpdate:value`、`disabled`、`path` 与合并后的控件属性，可直接 `v-bind` 给控件。

### valueFormatter — 字段值转换

```ts
// 函数形态：写入时转换（仅 set 方向）
{ path: 'name', valueFormatter: (val) => val?.trim() }

// 对象形态：get 读出转换 + set 写入转换（双向）
{
  path: 'tags',
  component: 'picker',
  valueFormatter: {
    get: (val) => (Array.isArray(val) ? val.join(',') : val),
    set: (val) => (typeof val === 'string' ? val.split(',') : val),
  },
}
```

`set` 声明两个形参时可获取写入前旧值快照（深拷贝）。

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

嵌套字段的 `path` 是**完整路径**，不与父级拼接；需要嵌套单元格样式时用 `formItemContainer` 包裹（如 `AmCard`）。

---

## 📚 useForm 实例速查

```ts
const form = useForm<FormData>(initialData, fields);
```

| 成员                                                                                             | 说明                                                                                                                                                      |
| :----------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `form.formData`                                                                                  | 响应式数据（reactive，不带 `.value`）                                                                                                                     |
| `form.getFormData(path)` / `setFormData(path, value)`                                            | 路径读写，支持函数式更新与批量覆盖                                                                                                                        |
| `form.fields`                                                                                    | 字段配置数组（Ref）                                                                                                                                       |
| `form.getField` / `setField` / `deleteField` / `appendField` / `prependField` / `getParentField` | 字段配置增删改查（支持 `{ all: true }`）                                                                                                                  |
| `form.formRef`                                                                                   | 宿主 Form 实例引用：`validate()` / `resetFields()` / `setFieldsValue()` / `scrollToField()` 等                                                            |
| `form.setFormRef(inst)`                                                                          | 由 ProForm 内部自动绑定                                                                                                                                   |
| `form.formPopup`                                                                                 | 共享弹层管理：`open(...)` / `confirm()` / `cancel()` / `dispose()` / `visible` / `config` / `updateConfig()`；`config` 同时包含宿主 Drawer 属性与语义配置 |

字段对象上还可读取实例访问器：`field.getFormItemRef?.()`、`field.getFormItemComputedProps?.()`、`field.getComponentRef?.()`、`field.getComponentComputedProps?.()`。弹层关闭/卸载后 `getComponentRef()` 返回 `undefined`。

---

## ⚠️ 反模式

- ❌ 在 `<ProForm>` 内手写 `<am-form-item>` — ProForm 会按字段配置自动渲染。
- ❌ 猜透传属性名 — 先查宿主文档（https://m.antdv-next.com）。
- ❌ 使用 `modelValue` / `onUpdate:modelValue` — 宿主统一为 `value` / `v-model:value`（`switch` / `checkbox` 为 `checked`，`upload` 为 `fileList`）。
- ❌ 给选择类字段（`select` / `picker` / `date-picker` / `cascader` / `calendar`）配 `popup` — 它们自带弹层，再包一层会叠加两层弹层；`popup` 用于没有弹层形态的控件（如 `checkbox-group`、自定义列表）。
- ❌ 用 `valueFormatter` 把数组转成展示字符串 — 单元格摘要请用 `displayFormatter`，`valueFormatter` 会改变控件实际收到的值。
- ❌ 传 SFC 给 `component` 不用 `markRaw` — 会被 Vue 深度代理并触发性能告警。
- ❌ 在字段顶层写 `validateTrigger` 却期望落到控件 — 它是 FormItem 层属性（`change` / `blur` 触发校验）。
- ❌ 依赖 `hidden` 保留校验 — 本库的 `hidden` 会直接过滤该字段（不渲染、不参与校验）；需要「隐藏但参与校验」请在 FormItem 上使用 `noStyle` 或自定义渲染。

---

## License

MIT

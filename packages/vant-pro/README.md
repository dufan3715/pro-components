# @qin-ui/vant-pro

> 基于 **Vant 4** 和 **Vue 3.x** 二次封装的移动端高级表单组件库，专门针对移动端 H5 精细化打造，助您极速构建交互流畅、配置驱动的移动端表单应用。

<p align="center">
  <img src="https://img.shields.io/badge/Vant-4.x-blue" alt="Vant 4.x" />
  <img src="https://img.shields.io/badge/Vue-3.5%2B-brightgreen" alt="Vue 3.5+" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-blue" alt="TypeScript" />
  <img src="https://img.shields.io/badge/License-MIT-green" alt="MIT" />
</p>

## 📝 [使用示例和文档详细内容](https://dufan3715.github.io/pro-components/)

---

## ✨ 特性

- 🛡️ 基于 **Vant 4+** 封装，支持 Vue 3.5+
- 🔥 提供 **ProForm** 高级表单组件，通过配置即可快速生成移动端表单
- 📱 移动端优先，内置 **Popup 弹窗表单**支持（Picker、DatePicker、Area 等），弹层统一提供「取消 · 标题 · 确定」操作栏
- ⚙️ 通过 JSON 配置动态生成表单字段，支持字段联动与嵌套分组
- 🧩 支持自定义组件扩展，灵活应对复杂业务场景
- 🎨 提供 **ProComponentProvider** 统一管理组件全局默认属性
- 📐 完善的 TypeScript 类型推导，提供极致开发体验

> 本包是移动端表单库，**仅提供 ProForm + ProComponentProvider**，不含 ProTable。

---

## 📦 安装

确保已安装 `vant` (v4+) 和 `vue` (v3.5+)：

```bash
npm i @qin-ui/vant-pro
# 或
pnpm add @qin-ui/vant-pro
```

> 注意：`@qin-ui/vant-pro` 将 `vant` 和 `vue` 作为 peerDependencies，需自行安装。
>
> 样式：宿主组件样式需引入 `vant/lib/index.css`；本包的弹层外壳等样式随包入口自动引入（`es/vant-pro.css`）。

---

## 🤖 AI 辅助开发

本项目内置 AI 上下文初始化工具。安装后在项目根目录执行：

```bash
npx @qin-ui/vant-pro init-ai
```

将在项目中生成双载体 AI 上下文，使 Cursor / Claude Code / Codex 等 AI 工具深度理解本库的 Schema 驱动用法与属性透传规则：

- `AGENTS.md` - 核心使用规则（跨工具开放约定，会话时自动注入，AI 默认加载）
- `.agents/skills/vant-pro/SKILL.md` — skills 入口（速查 + 参考导航）
- `.agents/skills/vant-pro/references/` — 完整使用文档与结构化 API 元数据

> 生成的 `AGENTS.md` 使用标记区块写入，重复执行 `init-ai` 可安全更新，不影响项目内其他库的指令。建议将生成的文件提交到 Git 仓库，团队共享 AI 上下文。

---

## 🚀 快速开始

### 全局注册

```typescript
import { createApp } from 'vue';
import Vant from 'vant';
import 'vant/lib/index.css';
import VantPro from '@qin-ui/vant-pro';
import App from './App.vue';

const app = createApp(App);
app.use(Vant);
app.use(VantPro); // 全局注册 ProForm、ProComponentProvider
app.mount('#app');
```

### 按需引入（推荐）

```vue
<script setup lang="ts">
import { useForm, ProForm } from '@qin-ui/vant-pro';

type FormData = { name: string; age: number };

const form = useForm<FormData>({ name: '', age: 18 }, [
  {
    path: 'name',
    label: '姓名',
    component: 'field',
    placeholder: '请输入姓名',
    clearable: true,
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

---

## 🧱 属性分层透传（核心规则）

ProForm 是渲染引擎，所有真实 UI 来自 vant。vant 的结构是「`van-field` 容器 + 内部控件」**两层**（移动端没有桌面端的 Grid Col 层）。**Field 上的属性会被"剥离到这两层"，写错层就失效**：

```
<van-field label="城市" placeholder="选择">   ← van-field 容器层
  <van-picker :columns="[...]" />            ← 内部控件层
</van-field>
```

| 属性                                                                                                                                                                                                                                                                                          | 落到哪一层                          | 说明           |
| :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------- | :------------- |
| `label` / `rules` / `required` / `clearable` / `inputAlign` / `errorMessageAlign` / `colon` / `readonly` / `clickable` / `isLink` / `labelWidth` / `labelAlign` / `labelClass` / `error` / `center` / `border` / `autosize` / `type` / `maxlength` / `placeholder` / `rows` + 所有 `on*` 事件 | `<van-field>` 容器层                | 表单项相关属性 |
| `columns` / `options` / `activeValue` / `min` / `max` / `step` / `count` / `size` / `direction` / `disabled` + 该控件其余 vant 原生属性                                                                                                                                                       | 内部输入控件本身（`van-picker` 等） | 其余全部       |
| `component` / `hidden` / `modelProp` / `valueFormatter` / `displayFormatter` / `displayRender` / `fields` / `slots` / `popup` / `fieldContainer` / `componentContainer` / `extraProps`                                                                                                        | ProForm 逻辑消费，**不绑到 DOM**    | 框架级属性     |

> **规则**：`label`/`rules`/`placeholder` 等表单项属性给 `van-field`，控件特有属性（如 picker 的 `columns`）给内部控件。`fieldClass`/`fieldStyle` 绑到 `van-field`，`componentClass`/`componentStyle` 绑到内部控件。
> 输入控件的具体属性名/类型请以 [vant 官方文档](https://vant-ui.com/) 为准（vant 用 `clearable` 不是 `allowClear`）。

---

## 📚 组件文档

### 1. ProComponentProvider

用于全局配置 Vant Pro 各组件的默认属性，通过 `componentVars` prop 传递，内部通过 `provide` / `inject` 下发配置给所有子组件。

#### 使用示例

```vue
<script setup>
import { ProComponentProvider } from '@qin-ui/vant-pro';
</script>

<template>
  <ProComponentProvider
    :componentVars="{
      field: { clearable: true, placeholder: '请选择' },
      'pro-form': { inputAlign: 'center', required: 'auto' },
    }"
  >
    <ProForm :form="form" />
  </ProComponentProvider>
</template>
```

#### Props

| 参数名        | 说明                        | 类型          | 默认值 |
| ------------- | --------------------------- | ------------- | ------ |
| componentVars | 需要 provide 到子组件的配置 | ComponentVars | -      |

#### 内置默认预设（INJECT_CONFIG）

ProComponentProvider 内置了一套默认属性预设，**即使不配置 `componentVars` 也会生效**。Field 配置优先级最高，会覆盖这些预设。默认值集中在表单布局、清空与弹层体验；表单右对齐、首错校验与失败滚动属移动端体验默认，可在 Field 或 `componentVars` 中覆盖：

| component                                | 默认预设                                                                                                                                                                                          |
| :--------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pro-form`                               | `{ inputAlign: 'right', errorMessageAlign: 'right', required: 'auto', validateFirst: true, scrollToError: true, scrollToErrorPosition: 'nearest' }` -- 右对齐、首错校验、失败滚动                 |
| `field`                                  | `{ clearable: true, maxlength: 100 }`                                                                                                                                                             |
| `picker` / `date-picker` / `time-picker` | `{ popup: true, showToolbar: false, placeholder: locale, displayFormatter }` -- 默认单元格 + 共享弹层；内联用 `popup: false`                                                                      |
| `area`                                   | `{ popup: true, placeholder: locale, displayFormatter }` -- Area 无 `showToolbar` 属性                                                                                                            |
| `cascader`                               | `{ popup: { showHeader: false }, placeholder: locale, title: locale, popupConfirmEventName: 'onFinish', popupCancelEventName: 'onClose', displayFormatter }` -- 使用宿主 header，隐藏共享弹层头部 |

> Provider `field.clearable` 默认 `true`，作为所有字段的外层默认；显式 `clearable: false` 可关闭。
> `popupConfirmEventName` / `popupCancelEventName` 是弹层确认/取消的**事件处理器属性名**，缺省 `onConfirm` / `onCancel`；Cascader 在 Provider 中覆盖为 `onFinish` / `onClose`。
> `modelProp` 默认 `'modelValue'`（vant 统一约定，即 `v-model:modelValue`）。
> `placeholder` 由 `INJECT_CONFIG` 的 `_localPlaceholderKey` 声明 locale key，并由 ProComponentProvider 解析；未使用 Provider 时不会自动生成。

`ComponentVars` 支持为以下组件类型配置默认属性：`pro-form` / `field` / `switch` / `stepper` / `rate` / `slider` / `uploader` / `checkbox-group` / `radio-group` / `picker` / `date-picker` / `time-picker` / `cascader` / `area` / `signature` / `button`。

#### 与 AI 编码工具协作

> `pro-form` 的 `form` 不参与 `componentVars` 注入：表单实例由显式 `:form` 传入；传入时在注入层静默忽略（类型面已限制，不输出告警）。

属性优先级为 **Field 配置 > Provider 注入（含项目在 `componentVars` / `componentMap` / `locale` 上的覆盖）> 内置默认**。包内 AI 上下文（`AI-CONTEXT.md`）已要求 AI 在生成任何 Field 代码前，先搜索并读取项目 `ProComponentProvider` 的实际配置。执行一次 `npx @qin-ui/vant-pro init-ai` 即可让该规则进入项目 `AGENTS.md`，此后项目配置变更无需任何操作，AI 每次会话都读取最新源码。

---

### 2. ProForm

ProForm 是基于 Vant Form 高级封装的移动端表单组件，通过配置式 `fields` 字段描述即可快速生成表单，无需编写大量模板代码。

#### 何时使用

- 需要通过 JSON 配置生成表单，而非编写大量模板代码
- 需要表单字段的嵌套分组与动态联动
- 需要移动端 Popup 弹窗式的字段选择（Picker、DatePicker、Area 等）
- 需要统一表单布局和样式

#### useForm Hook

`useForm` 是 ProForm 的核心 Hook，用于创建表单实例，管理表单数据与字段配置。

```typescript
import { useForm } from '@qin-ui/vant-pro';

const form = useForm<FormDataType>(initialData, fields, root?)
```

| 参数         | 说明             | 类型                        | 默认值 |
| ------------ | ---------------- | --------------------------- | ------ |
| `initData`   | 表单初始数据     | `DeepPartial<D>`            | -      |
| `initFields` | 表单字段配置     | `Field<ComponentName, D>[]` | -      |
| `root`       | 是否为根表单实例 | `boolean`                   | `true` |

**返回值 (Form 实例)**（`formData` 是 reactive 对象，不用 `.value`）：

| 属性/方法                          | 说明                                                                                                                                                                  | 类型                             |
| :--------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------- |
| `formData`                         | 响应式表单数据对象，可直接读写，支持深层路径                                                                                                                          | `Reactive<D>`                    |
| `fields`                           | 响应式表单字段配置数组引用                                                                                                                                            | `Ref<Field[]>`                   |
| `formRef`                          | 底层 Vant Form 组件实例引用                                                                                                                                           | `Ref<FormInstance \| undefined>` |
| `getFormData(path)`                | 安全获取指定字段路径（支持深层 'a.b'）的数据值                                                                                                                        | `(path?) => any`                 |
| `setFormData(path, val)`           | 安全更新指定路径的值；`(path, val)` 单值、`(path, prev=>new)` 函数式更新、`({...})` 批量覆盖整个表单（先清空再写入）、`(prev=>({...prev, name:'新'}))` 函数式批量更新 | `(path?, val?) => void`          |
| `getField(path, opts?)`            | 获取字段配置；支持路径字符串或查找函数 `getField(f => f.label==='姓名')`；`{ all: true }` 选项返回所有匹配数组                                                        | `(path, opts) => Field\|Field[]` |
| `setField(path, patch, opts?)`     | 更新字段配置（默认合并）；`{ updateType: 'rewrite' }` 覆盖；支持函数式 `setField(path, prev=>({...}))`；`{ all: true }` 批量更新所有匹配                              | `(path, patch, opts) => void`    |
| `deleteField(path, opts?)`         | 删除字段配置；`{ all: true }` 删除所有匹配字段                                                                                                                        | `(path, opts?) => void`          |
| `appendField(path, field, opts?)`  | 在指定字段后追加新字段（入参可为数组）；`undefined` 在末尾追加；`{all:true}` 所有匹配后追加                                                                           | `(path, field, opts?) => void`   |
| `prependField(path, field, opts?)` | 在指定字段前插入新字段（入参可为数组）；`undefined` 在开头插入；`{all:true}` 所有匹配前插入                                                                           | `(path, field, opts?) => void`   |
| `getParentField(path, opts?)`      | 查找父级字段配置；`{all:true}` 返回所有匹配的父级字段                                                                                                                 | `(path, opts?) => Field`         |
| `formPopup`                        | **vant 独有**：弹窗管理对象，`open(options)` / `confirm()` / `cancel()` / `dispose()` / `updateConfig()` / `visible` / `config`（当前打开配置）                       | `FormPopup`                      |

> 校验与重置通过 `formRef` 调用 vant 原生方法：`form.formRef.value?.validate()`、`form.formRef.value?.resetValidation()`。

> ⚠️ **校验触发时机是 Form 级配置**（vant 默认 `onBlur`）：Form 级经 `<ProForm validateTrigger="onChange">` 或 `componentVars['pro-form'].validateTrigger` 下发；按字段控制写在 `rules` 的 `trigger`（如 `{ required: true, trigger: 'onChange' }`）。字段配置顶层写 `validateTrigger` 不生效（vant 的 `Field` 没有该 prop），并会作为 DOM 属性落到 `van-field` 根节点。

#### useFormPopup

`useForm` 内部已集成 `useFormPopup`（即 `form.formPopup`），用于控制 Popup 弹窗的开关与配置。也可独立使用：

```typescript
import { useFormPopup } from '@qin-ui/vant-pro';

const formPopup = useFormPopup(true);
// 打开弹窗：可传控件侧初始值（已应用字段 valueFormatter.get）与本次配置覆盖项
formPopup.open({
  path: 'fieldName',
  value: ['110000', '110100'],
  config: { position: 'top' },
});
formPopup.cancel(); // 用户取消：丢弃草稿并触发 onClose
formPopup.dispose(); // 生命周期静默清理：不触发校验与回调
formPopup.updateConfig({ position: 'top' }); // 修改当前打开的弹层配置

// 可同时登记确认写回与关闭开始回调
formPopup.open({
  path: 'fieldName',
  value: ['110000'],
  config: { title: '选择地区', confirmText: '完成' },
  onConfirm: draft => form.setFormData('fieldName', draft),
  onClose: () => form.formRef.value?.validate?.(),
});
```

#### 字段弹层（popup）

#### 两包默认值差异

| 组件                                                           | vant-pro           | antdv-next-mobile-pro |
| :------------------------------------------------------------- | :----------------- | :-------------------- |
| `picker` / `date-picker` / `time-picker` / `cascader` / `area` | 默认 `popup: true` | 默认内联              |
| 其他内置组件                                                   | 默认内联           | 默认内联              |
| `signature`                                                    | 默认内联           | 默认内联              |

需要跨包一致时请显式配置 `popup: true` 或 `popup: false`。

`picker` / `date-picker` / `time-picker` / `cascader` / `area` 默认 `popup: true`：单元格只展示只读摘要，点击后在共享弹层内渲染真实控件；显式 `popup: false` 可恢复内联。其他字段配置 `popup: true` 或传入 `FieldPopupConfig` 后同样走弹层。`signature` 默认内联；显式 `popup: true` 时签名组件「确定」经 `popupConfirmPayload` 自动写回签名图并关闭，「清除」按取消处理。无 v-model 控件可通过 `popupConfirmEventName` / `popupCancelEventName` / `popupConfirmPayload` 接入。默认顶部操作栏「取消 · 标题 · 确定」；`showHeader: false` 且宿主 toolbar 关闭时没有确认入口，确认写回、取消丢弃。

| 配置项        | 类型                | 默认值       | 说明                                                                                |
| ------------- | ------------------- | ------------ | ----------------------------------------------------------------------------------- |
| `showHeader`  | `boolean`           | `true`       | 是否渲染头部操作栏；picker/date/time/area 设为 `false` 时需显式 `showToolbar: true` |
| `title`       | `SlotComponentType` | 字段 `label` | 头部标题内容                                                                        |
| `confirmText` | `SlotComponentType` | 跟随宿主语言 | 确认按钮内容                                                                        |
| `cancelText`  | `SlotComponentType` | 跟随宿主语言 | 取消按钮内容                                                                        |
| `footer`      | `SlotComponentType` | -            | 内容区下方的自定义区域                                                              |
| `clearIcon`   | `SlotComponentType` | 宿主清空图标 | 弹层触发区清空按钮内容                                                              |
| 其余键        | `PopupProps`        | -            | 透传 Vant Popup（`position` / `teleport` / `closeOnClickOverlay` / `zIndex` ...）   |

- **共享单例**：每个表单实例只渲染一个弹层外壳，字段内容经 Teleport 注入，同一时刻仅一个字段可见；
- **草稿语义**：打开时以控件侧取值（已应用 `valueFormatter.get`）为草稿，确认写回、取消丢弃；
- **自定义展示区**：`displayRender(ctx)` 渲染任意组件内容（标签/缩略图），ctx 提供 `value` / `text` / `hasValue` / `disabled` / `clearable` / `open` / `clear`；
- **实例访问**：弹层打开时 `field.getComponentRef()` 返回弹层内真实控件实例，关闭/卸载后返回 `undefined`；内联模式返回字段控件；
- **宿主操作栏**：`picker` / `date-picker` / `time-picker` 默认关闭控件自带 toolbar；`area` 无 `showToolbar`；`cascader` 使用自身 header（标题由 Provider locale 注入），并隐藏共享弹层头部；
- **校验取值**：弹层校验使用原始字段值，`displayFormatter` 只影响展示；
- **默认展示**：`displayFormatter` 由 `INJECT_CONFIG` 各组件 `default` 提供，可通过 `ProComponentProvider` 的 `componentVars` 覆盖；formatter 接收 `(value, { component, attrs })`，未提供或返回 `undefined` 时回退 JSON。picker/date/time 默认解析 label 或连接日期/时间；cascader/area 的标量 code 会解析完整层级（area 输出「省 / 市 / 区县」），数组按层级展示；其他数组与普通对象按 JSON 展示（空集合按空值处理，回退占位符）；
- **dev 警告**：数组/对象弹层字段绑定原始值会触发 Vant `Field.modelValue` 的 dev 类型警告，属于宿主 prop 类型限制，不影响校验与生产行为；
- **popup 校验**：确认写回后执行 `trigger` 为 `onChange` 的规则，未声明 `trigger` 的规则按 `onChange` 处理；取消、遮罩关闭不校验，显式 `onBlur` 规则不在 popup 中执行；
- **全局默认**：`componentVars['pro-field-popup']` 统一配置弹层属性（`footer` 除外）；`header`、`clearIcon` 可由 Provider 提供默认值，字段级优先。
- **清空图标**：`popup.clearIcon` 支持组件/渲染函数，缺省使用宿主清空图标；按钮、`aria-label` 与清空事件仍由组件负责。

| 属性/方法              | 说明                                                                                                                                                                   |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config`               | 当前打开配置（只读 Ref）；open 时写入，Provider/DEFAULT 由 FieldPopup 注入                                                                                             |
| `visible`              | 弹窗是否可见（computed）                                                                                                                                               |
| `value`                | 当前弹层草稿值（只读 ref）                                                                                                                                             |
| `updateValue(value)`   | 更新当前弹层草稿值                                                                                                                                                     |
| `open(options)`        | 打开指定路径字段的弹层；`value` 为控件侧取值（已应用字段 `valueFormatter.get`）；`config` 仅对本次打开生效；支持 `onConfirm` / `onClose`；同 path 多实例由字段内部处理 |
| `cancel()`             | 用户取消：丢弃草稿、关闭弹层，不触发校验                                                                                                                               |
| `dispose()`            | 生命周期静默清理：丢弃草稿、关闭弹层，不写回、不触发关闭回调；供字段卸载、切换表单等场景使用                                                                           |
| `updateConfig(config)` | 修改当前打开的弹层配置；关闭后失效，不写回 Provider/DEFAULT                                                                                                            |

#### Props

| 参数名 | 说明                     | 类型 | 默认值 |
| ------ | ------------------------ | ---- | ------ |
| `form` | `useForm` 返回的表单实例 | Form | -      |

同时继承 Vant [Form Props](https://vant-ui.com/) 的所有属性。不传递 `form` prop 时，ProForm 内部会自行创建一个表单实例。

#### 字段配置（Field）

每个字段支持的配置项如下：

| 属性名               | 说明                               | 类型                          | 默认值                       |
| -------------------- | ---------------------------------- | ----------------------------- | ---------------------------- |
| `path`               | 字段路径，对应表单数据中的属性名   | `Path<D>`                     | -                            |
| `label`              | 字段标签，支持字符串或插槽组件     | `SlotComponentType`           | -                            |
| `component`          | 字段组件类型，见下方支持列表       | `ComponentName`               | `'field'`                    |
| `hidden`             | 是否隐藏字段，支持响应式           | `MaybeRef<boolean>`           | `false`                      |
| `disabled`           | 是否禁用字段，支持响应式           | `WithRef<boolean>`            | `false`                      |
| `required`           | 是否必填                           | `boolean`                     | -                            |
| `placeholder`        | 占位提示文字                       | `string`                      | -                            |
| `clearable`          | 是否可清空                         | `boolean`                     | -                            |
| `fields`             | 嵌套子字段（用于分组）             | `Field[]`                     | -                            |
| `valueFormatter`     | 值格式化器（输入转换）             | `ValueFormatter`              | -                            |
| `displayFormatter`   | 展示格式化器（Popup 字段回显文字） | `DisplayFormatter`            | -                            |
| `displayRender`      | 自定义展示区渲染器                 | `DisplayRender`               | -                            |
| `componentContainer` | 字段组件外层包裹容器               | `ContainerComponent`          | -                            |
| `fieldContainer`     | 嵌套字段的外层包裹容器             | `ContainerComponent`          | -                            |
| `componentStyle`     | 字段组件样式                       | `StyleValue`                  | -                            |
| `componentClass`     | 字段组件类名                       | `ClassValue`                  | -                            |
| `fieldStyle`         | 字段外层样式                       | `StyleValue`                  | -                            |
| `fieldClass`         | 字段外层类名                       | `ClassValue`                  | -                            |
| `modelProp`          | 自定义组件 v-model 绑定的属性名    | `string`                      | -                            |
| `popup`              | 是否以弹层形式展示该字段           | `boolean \| FieldPopupConfig` | `false`（选择类默认 `true`） |
| `slots`              | 字段插槽配置                       | `Slots`                       | -                            |

##### `valueFormatter` 字段值转换

控制表单值与组件值之间的转换（如 Picker 的数组与字符串互转）。在表单数据写入前（computed setter 中，于 `onUpdate:modelValue` 写回前）执行，支持两种形态。**函数形态仅 set（写入）方向生效，读取时不转换；对象形态 get/set 双向生效：**

```ts
// 函数形态：(新值, 旧值) => 转换后的值，写回 formData
{ path: 'name', component: 'field', valueFormatter: (val, oldVal) => val?.trim() }

// 对象形态：get 读出时转换，set 写入时转换
{
  path: 'tags',
  component: 'picker',
  valueFormatter: {
    get: (val) => (val ? val.split(',') : []),       // formData -> 组件显示
    set: (val) => (val as string[])?.join(','),       // 组件 -> formData
  },
}
```

> 📌 **旧值（oldVal）注入契约**：仅当转换函数显式声明两个形参 `(val, oldVal) => ...` 时，底层才读取并传入写入前的旧值快照；声明单形参则不读取旧值（零克隆开销）。请勿使用默认参数或剩余参数声明（否则 `fn.length` 无法识别）。`oldVal` 为只读快照副本，不得依赖原地修改写回。
>
> ⚠️ `valueFormatter` 不支持响应式（不能包 `ref`/`computed`），与 `component` / `fields` / `slots` / `modelProp` / `displayFormatter` / `displayRender` / `popup` 等同属不支持响应式的属性。

##### 🔄 响应式联动

控制类属性（`disabled` / `hidden` / `rules` 等）支持三种响应式模式，按场景选最简的：

```ts
// A. computed() 声明式 -- 初始化时已知的联动（首选）
disabled: computed(() => !form.formData.enabled),

// B. ref() -- 外部共享状态
const isDisabled = ref(false);
disabled: isDisabled,

// C. setField() 命令式 -- 事件驱动的运行时变更
form.setField('limitCount', { disabled: true });
```

> **规则**：初始化时已知的联动用 `computed()`，运行时事件触发的用 `setField()`，外部共享状态用 `ref()`。能用 `computed()` 解决就不要用 `setField()`。

###### 不支持响应式的属性

以下属性不能包 `ref`/`computed`（会失效或引发渲染异常），只能传静态值：

| 属性                                                    | 原因                                                |
| :------------------------------------------------------ | :-------------------------------------------------- |
| `component`                                             | 组件对象/函数，响应式代理会破坏渲染（需 `markRaw`） |
| `valueFormatter` / `displayFormatter` / `displayRender` | 纯转换 / 渲染函数，无需响应式                       |
| `fields`                                                | 嵌套字段数组结构，响应式代理会干扰内部解析          |
| `slots`                                                 | 插槽内容，响应式代理会破坏渲染                      |
| `modelProp` / `popup`                                   | 字符串/布尔标识，无需响应式                         |
| `componentContainer` / `fieldContainer`                 | 容器组件，需 `markRaw`                              |

> 动态切换 `component` 或 `slots` 时，用 `setField()` 命令式更新，而非包 `computed`。

---

### 内置组件映射（`component` 可选值）

| 内置键名           | 对应 Vant 组件 | 说明                                                           |
| :----------------- | :------------- | :------------------------------------------------------------- |
| `'field'`          | Field          | 文本/密码/数字输入（特殊：无内部控件包裹，直接渲染 van-field） |
| `'switch'`         | Switch         | 开关                                                           |
| `'stepper'`        | Stepper        | 步进器                                                         |
| `'rate'`           | Rate           | 评分                                                           |
| `'slider'`         | Slider         | 滑块                                                           |
| `'uploader'`       | Uploader       | 文件上传                                                       |
| `'checkbox-group'` | CheckboxGroup  | 复选框组                                                       |
| `'radio-group'`    | RadioGroup     | 单选按钮组                                                     |
| `'picker'`         | Picker         | 选择器（默认弹层，可用 `popup: false` 内联）                   |
| `'date-picker'`    | DatePicker     | 日期选择（默认弹层，可用 `popup: false` 内联）                 |
| `'time-picker'`    | TimePicker     | 时间选择（默认弹层，可用 `popup: false` 内联）                 |
| `'cascader'`       | Cascader       | 级联选择（默认弹层，可用 `popup: false` 内联）                 |
| `'area'`           | Area           | 省市区选择（默认弹层，可用 `popup: false` 内联）               |
| `'signature'`      | Signature      | 签名板（默认内联；显式 popup 时自动写回签名图）                |
| `'button'`         | Button         | 按钮                                                           |
| `'custom'`         | 自定义组件     | 完全渲染自定义组件                                             |

---

### 🧩 自定义组件（4 种方式）

`Field.component` 的解析优先级（高 -> 低）：

`teleport 插槽注入` > `ProComponentProvider.componentMap` > `内置 componentMap` > `原始 component 值`

#### 方式 1：传入 SFC 单文件组件对象（推荐，单字段最常用）

`component` 直接传组件对象，**必须用 `markRaw` 包裹**：

```ts
import { markRaw } from 'vue';
import MyInput from './MyInput.vue';

const fields = [{ path: 'code', label: '验证码', component: markRaw(MyInput) }];
```

> ⚠️ **必须 `markRaw`**：不包会被 Vue 当成响应式对象深度代理，触发性能警告甚至渲染异常。类型上 `component` 接受 `RenderComponentType | Raw<RenderComponentType>`，`Raw<T>` 即 markRaw 的类型标记。此字段不支持响应式（不能包 `ref`/`computed`）。

#### 方式 2：传入 render 函数（单字段，需动态拼装 props 时）

`component` 传 `(props, ctx) => VNode`。`props` 含 v-model 绑定值与 path，`ctx.attrs` 含透传属性：

```ts
import { h } from 'vue';
import MyInput from './MyInput.vue';

const fields = [
  {
    path: 'code',
    label: '验证码',
    component: (p, ctx) => h(MyInput, { ...p, ...ctx.attrs }),
  },
];
```

#### 方式 3：ProComponentProvider 注入 componentMap（全局复用，推荐多字段场景）

在根用 `componentMap` 注册，Field 里用字符串引用。**可覆盖内置组件**。

```vue
<script setup lang="ts">
import { ProComponentProvider } from '@qin-ui/vant-pro';
import MyIdCardScanner from './components/MyIdCardScanner.vue';

const componentMap = {
  'id-scanner': MyIdCardScanner,
};
</script>

<template>
  <ProComponentProvider :component-map="componentMap">
    <AppLayout />
  </ProComponentProvider>
</template>
```

追加 TypeScript 全局声明获取强类型补全（项目任意 `.d.ts`）：

```ts
declare module '@qin-ui/vant-pro' {
  interface ComponentMap {
    'id-scanner': typeof MyIdCardScanner;
  }
}
```

之后 `component: 'id-scanner'` 即获精准属性类型联想与校验。

#### 方式 4：模板 scoped slot（声明式，简单替换）

插槽名 = 字段 `path`，绑定参数通过 `v-bind="scoped"` 转发（teleport 机制，优先级最高）：

```vue
<ProForm :form="form">
  <template #agreement="scoped">
    <van-checkbox v-bind="scoped">同意协议</van-checkbox>
  </template>
</ProForm>
```

#### 选择建议

| 场景                         | 推荐方式                          |
| :--------------------------- | :-------------------------------- |
| 单字段复用一个 SFC           | 方式 1（`markRaw(SFC)`）          |
| 单字段、需动态拼装 props     | 方式 2（render 函数）             |
| 多处复用 / 替换内置组件      | 方式 3（componentMap + 声明扩充） |
| 简单声明式替换、不想写 `h()` | 方式 4（scoped slot）             |

#### 自定义组件需遵守的约定

- **v-model**：默认绑 `modelValue`（`v-model:modelValue`，vant 统一约定）。若组件用别的 prop，通过字段 `modelProp` 指定。
- **接收 path**：组件会收到 `path` prop（字段路径），可用于透传或标识。
- **属性透传**：Field 上除框架级属性外（`component` / `hidden` / `modelProp` / `valueFormatter` / `displayFormatter` / `fields` / `slots` / `popup` / `fieldContainer` / `componentContainer` / `extraProps` 等），其余作为 attrs 透传给自定义组件；`label` / `rules` / `required` 等 Field 层属性同样透传，由自定义组件自行渲染（ProForm 不额外包裹 `van-field`）。

---

### 使用 Popup 弹窗

Picker、DatePicker、Area 等选择类字段默认即弹窗模式；需要内联渲染时显式设置 `popup: false`。表单项以只读 `van-field` 展示，点击后底部弹出 Popup，内部控件在 Popup 中渲染；确认则提交值，取消则丢弃修改。

```vue
<script setup lang="ts">
// DatePicker / Area 的 v-model 为列值数组（如 ['2026', '09', '04']），初始值与回显均按数组处理
const form = useForm<{ date: string[]; area: string[] }>(
  { date: [], area: [] },
  [
    {
      path: 'date',
      label: '日期',
      component: 'date-picker',
      displayFormatter: (val: string[]) => val?.join('-') || '请选择日期',
    },
    {
      path: 'area',
      label: '地区',
      component: 'area',
      title: '请选择所在地区',
      displayFormatter: (val: string[]) => val?.join(' ') || '请选择地区',
    },
  ]
);
</script>
```

> `displayFormatter` 是 vant 独有属性，控制弹窗字段在只读 `van-field` 上的回显文本。

### 嵌套分组字段

使用 `fields` 属性可以实现字段的嵌套分组（分组节点只配 `label` + `fields`，无 `path`/`component`）：

```vue
<script setup lang="ts">
const form = useForm({}, [
  {
    label: '基本信息',
    fields: [
      { path: 'name', label: '姓名', component: 'field' },
      { path: 'age', label: '年龄', component: 'stepper' },
    ],
  },
  {
    label: '联系信息',
    fields: [
      { path: 'phone', label: '手机号', component: 'field' },
      { path: 'email', label: '邮箱', component: 'field' },
    ],
  },
]);
</script>
```

#### Slots

| 插槽名    | 说明                                         |
| --------- | -------------------------------------------- |
| `default` | 表单底部自定义内容                           |
| `{path}`  | 按字段 path 命名的插槽，可覆盖指定字段的渲染 |

---

### 3. useFields

独立使用字段管理 Hook，当需要单独管理字段配置时可以使用：

```typescript
import { useFields } from '@qin-ui/vant-pro';

const { fields, handleFieldUpdate, handleFieldValues } = useFields([
  { path: 'name', label: '姓名', component: 'field' },
]);
```

### 4. useFormRef

获取 Vant Form 实例 ref：

```typescript
import { useFormRef } from '@qin-ui/vant-pro';

const { formRef, setFormRef } = useFormRef();

// 可直接调用 Vant Form 实例方法
// formRef.value?.validate()
```

---

## ❌ 反模式

- ❌ 在 `<ProForm>` 内手写 `<van-field>` -- ProForm 从 Field 配置自动渲染。
- ❌ 猜透传属性名 -- 先查 vant-ui.com（vant 用 `clearable` 不是 `allowClear`，不用 `mode:'multiple'`）。
- ❌ 把 `columns`（picker 数据）当 van-field 属性 -- 它属于内部控件层。
- ❌ 传 SFC 给 `component` 不用 `markRaw`。
- ❌ 以为选择类字段（picker/date-picker/area 等）还要手写 `popup: true` -- 默认已是弹层；需要内联时才写 `popup: false`。

---

## Peer Dependencies

| 依赖包名称 | 推荐版本要求 |
| :--------- | :----------- |
| `vue`      | `^3.5.0`     |
| `vant`     | `^4.0.0`     |

---

## 🤝 贡献

欢迎通过 [GitHub Issues](https://github.com/dufan3715/pro-components/issues) 提交反馈或建议。

## 📄 许可证

基于 [MIT](LICENSE) 开源许可证。

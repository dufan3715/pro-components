# @qin-ui/antdv-next-mobile-pro

基于 antdv-next mobile（`am-` 前缀，移动端）封装的 Schema 驱动表单组件库。
用 JS 配置对象描述 UI，不写 `<am-*>` 模板堆叠。ProForm 是渲染引擎，所有真实 UI 来自 `@antdv-next/mobile`。

## 安装与使用

```bash
pnpm add @qin-ui/antdv-next-mobile-pro   # peerDeps: @antdv-next/mobile ^0.2.0, vue ^3.5；0.1.x 不再支持
```

```ts
import {
  ProForm,
  ProComponentProvider,
  useForm,
} from '@qin-ui/antdv-next-mobile-pro';
```

> 本包是移动端表单库，**仅提供 ProForm + ProComponentProvider**，不含 ProTable。

## 核心心智模型

**1. 配置驱动**：`useForm(数据, Field[])` 生成实例，ProForm 接收实例。

**2. 属性分层透传**（最关键）：宿主结构是「`am-form-item` 单元格 + 内部控件」**两层**。字段配置属性按宿主 FormItem 声明面分流，写错层就失效：

| 属性                                                                                                                                                                                                                                                                         | 落到哪一层                       | 说明             |
| :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------- | :--------------- |
| `label`/`rules`/`required`/`help`/`extra`/`arrow`/`clickable`/`hasFeedback`/`validateStatus`/`validateTrigger`/`validateFirst`/`validateDebounce`/`messageVariables`/`noStyle`/`layout`/`labelAlign`/`labelWidth`/`colon`/`contentAlign`/`id`/`rootClass`/`classes`/`styles` | `<am-form-item>`                 | 表单项（单元格） |
| `placeholder`/`options`/`columns`/`title`/`allowClear`/`min`/`max`/`mode`/`disabled` + 控件其余原生属性                                                                                                                                                                      | 内部输入控件                     | 其余全部         |
| `component`/`path`/`name`/`fields`/`hidden`/`slots`/`modelProp`/`valueFormatter`/`componentClass`/`componentStyle`/`componentContainer`/`componentDataAttrs`/`formItemClass`/`formItemStyle`/`formItemContainer`/`formItemDataAttrs`/`extraProps`                            | ProForm 逻辑消费，**不绑到 DOM** | 框架级           |

> 规则：`label`/`rules` 给 FormItem，控件特有属性（如 picker 的 `columns`）给内部控件。
> `formItemClass`/`formItemStyle` 绑 FormItem 根节点；`componentClass`/`componentStyle` 绑控件根节点。

## 速查

### component 映射（Field.component 字符串 -> 宿主组件）

`input` · `textarea` · `input-password` · `input-search` · `input-number` · `input-otp` · `select` · `cascader` ·
`picker` · `date-picker` · `time-picker` · `calendar` · `checkbox-group` · `checkbox` · `radio-group` · `switch` ·
`slider` · `rate` · `selector` · `segmented` · `upload` · `signature` · `custom`

> 选择类组件（`select`/`cascader`/`picker`/`date-picker`/`time-picker`/`calendar`）**自带底部弹层**，不要再用 `popup`（会叠加两层弹层）；透传 `title`/`okText`/`cancelText`/`getContainer`/`trigger` 即可。
> 没有弹层形态的控件（`checkbox-group` / 自定义列表等）用 `popup: true` + `displayFormatter`（文本）/ `displayRender`（任意组件内容）做「单元格 → 底部弹层」。
> 写 Field 中控件属性前，**属性名/类型以 https://m.antdv-next.com 官方文档为准**。

### 默认 v-model 通道

`value`（多数控件） · `checked`（`switch` / `checkbox`） · `fileList`（`upload`） · 无（`signature`；内联由用户监听 `confirm`，popup 自动写回）

### 隐式默认行为（INJECT_CONFIG，易踩坑）

由 `ProComponentProvider` 注入，优先级低于 Field 配置。下表为**库内置默认**，项目 Provider 可能已按 key 覆盖部分值，最终以现场读取的实际配置为准（见「项目级覆盖层」）：

| component                                                | 默认预设                                                                         |
| :------------------------------------------------------- | :------------------------------------------------------------------------------- |
| `pro-form`                                               | `{ scrollToFirstError: true, contentAlign: 'end' }`（`form`/`model` 不接受注入） |
| `pro-form-item`                                          | `{ validateFirst: true }`（`name` 不接受注入）                                   |
| `pro-field-popup`                                        | `{ placement: 'bottom', round: true, safeArea: true, destroyOnHidden: true }`    |
| `input`                                                  | `{ maxlength: 100, allowClear: true }`                                           |
| `textarea`                                               | `{ maxlength: 200, showCount: true, allowClear: true }`                          |
| `input-password`                                         | `{ maxlength: 100, allowClear: true }`                                           |
| `input-search`                                           | `{ allowClear: true }`                                                           |
| `select`/`cascader`/`picker`/`date-picker`/`time-picker` | `{ allowClear: true }`                                                           |
| `calendar`                                               | `{ poppable: true, trigger: true, allowClear: true }`                            |
| `checkbox`/`switch`                                      | `{ modelProp: 'checked' }`                                                       |
| `upload`                                                 | `{ modelProp: 'fileList' }`                                                      |
| `signature`                                              | `{ modelProp: '' }`                                                              |
| 其余内置组件                                             | `{}`                                                                             |

> **占位符来源**：`input` / `textarea` / `input-password` / `input-number` / `time-picker` 由 Provider `_localPlaceholderKey` 注入；`input-search` / `select` / `cascader` / `picker` / `date-picker` 使用宿主 locale 默认值。

### 项目级覆盖层（写码前必查，实时生效）

项目 `ProComponentProvider`（通常挂载在 App.vue 或布局组件）的配置介于 Field 属性与上表内置默认之间，优先级为 **Field 属性 > 项目 Provider > 内置默认**。

**硬规则：生成任何 Field / ProForm 代码前，先全局搜索项目源码（排除 node_modules），读取 Provider 实际配置：**

```
搜索: <ProComponentProvider   挂载点（通常在 App.vue / 布局 / Provider 包装组件）
搜索: componentVars            项目覆盖的默认属性
搜索: componentMap             注册的自定义组件 / 接管的内置组件
搜索: :locale=                 覆盖的内置文案（占位符等）
```

- 配置值若抽离到独立文件（如 `:component-vars="providerVars"`），沿 import / 定义语句追到源头读取；
- `componentMap` 注册的 key 是合法的 `Field.component` 取值，应优先使用项目已注册组件；
- 内置文案以项目 `locale` 覆盖为准，不硬编码默认文案；
- 全项目搜不到挂载点时，按上表内置默认工作。

### 内置文案（locale）

- `useLocale()` 返回 `{ t, lang }`：`t(key, params?)` 翻译函数、`lang` 当前语言（`'zh-CN'` / `'zh-TW'` / `'en-US'`）
- 包导出 `zhCN` / `zhTW` / `enUS` 三套兜底语言包（类型 `ProLocale`）
- 宿主自带 locale 的占位符（`input-search` / `select` / `cascader` / `picker` / `date-picker`）由宿主语言包决定；其余内置文案可由 `ProComponentProvider` 的 `locale` prop 覆盖
- 仅在组件 setup 内调用 `useLocale()`

### 字段级弹层（popup）

单元格展示摘要文本，点击后在**表单共享弹层**（每表单一个宿主 Drawer 外壳）渲染真实控件，**确认才写回**字段值（取消 / 遮罩 / 返回键丢弃草稿）。

```ts
{ path: 'hobbies', label: '爱好', component: 'checkbox-group',
  options: ['阅读', '运动'],
  popup: true,                                  // 或 { title, confirmText, cancelText, ...PopupProps }
  displayFormatter: vals => vals?.join('、') ?? '',  // 单元格摘要文本
  allowClear: true }                            // 触发行清空按钮：数组 → []，其余 → undefined
```

- 默认展示：`displayFormatter(value, { component, attrs })` 优先，picker/date/time/cascader 有 INJECT_CONFIG 默认展示且可由 Provider componentVars 覆盖；其他数组/对象 JSON，空集合回退占位符；取消/关闭不校验；确认写回触发 `change` 校验；操作栏文案走 ProLocale，可由 Provider locale 覆盖；显式 signature popup 通过 `confirm` / `clear` 声明式事件自动写回/取消；
- 展示区与弹层内草稿控件不触发 FormItem 校验（框架已提供展示态输入上下文），避免草稿阶段误报必填；
- 共享外壳：字段经 Teleport 注入内容，弹层清空按钮内容由 `popup.clearIcon` 或 Provider `componentVars['pro-field-popup'].clearIcon` 配置，仅 popup 模式生效；按钮/aria/事件由 FieldClear 保留。

`form.formPopup` 提供 `open(...)` / `confirm()` / `cancel()` / `dispose()` / `visible` / `config`（只读）/ `value`（只读）/ `updateValue()` / `updateConfig()`（`cancel` = 用户取消（不校验），`dispose` = 生命周期静默清理）；

- `displayFormatter` 只影响单元格文本，`displayRender` 可渲染任意组件内容（ctx：`value`/`text`/`hasValue`/`disabled`/`clearable`/`open`/`clear`）；`valueFormatter` 仍作用于「控件值 ↔ formData」；
- `popup` 字段默认整行可点（宿主 `clickable`）并渲染行尾箭头；`clickable: false` 关闭整行点击（触发行仍可点开），`arrow: false` 关闭箭头；弹层默认 `placement: bottom` + `round` + `destroyOnHidden`；
- 全局默认：`componentVars['pro-field-popup']`（`footer` 除外，`header` 可设默认）；
- 支持 `allowClear` 的组件默认 true（显式 false 可关闭）；
- 操作栏可控：`showHeader` / `title` / `confirmText` / `cancelText` / `footer`；
- 不要给自带弹层的选择类组件配置 `popup`。

### 不支持响应式的属性（不能包 ref/computed）

`component` / `formItemContainer` / `componentContainer` / `valueFormatter` / `fields` / `slots` / `modelProp` / `popup`。

### 联动字段的循环类型推断（computed 需标注返回类型）

`useForm(initData, fields)` 的内联字段配置中，`computed` 的 getter 读取该表单自身的数据（`formData` / `form.formData`）会形成循环类型推断，`vue-tsc` 报 `TS7022` / `TS7024`，且同一字段数组内其它属性一并失去类型检查。

- 推荐 1（逐字段）：`hidden: computed((): boolean => formData.maritalStatus !== 'married')`
- 推荐 2（整体）：`const form: ReturnType<typeof useForm<FormData>> = useForm<FormData>({}, [...])`

`computed<boolean>(() => ...)`、在 getter 体内用 `as` 断言、把 `computed` 抽到参数外均不能断环。

## 实例成员速查

### useForm -- 表单实例

```ts
useForm(initFormData, Field[], root = true)   // 重载一（常用）：初始数据 + 字段配置
useForm(true | false)                          // 重载二：仅拿实例（root）
```

返回 `Form` 实例（`formData` 是 reactive 对象，不用 `.value`）：

| 成员                                                                                             | 说明                                                                                               |
| :----------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------- |
| `form.formData`                                                                                  | 响应式数据，支持深层路径 `formData.address.city`                                                   |
| `form.getFormData(path)` / `setFormData(path, value)`                                            | 路径读写，支持函数式更新                                                                           |
| `form.setFormData({...})`                                                                        | 批量覆盖整个表单，支持函数式                                                                       |
| `form.fields`                                                                                    | 字段配置数组（Ref）                                                                                |
| `form.getField` / `setField` / `deleteField` / `appendField` / `prependField` / `getParentField` | 字段增删改查，均支持 `{ all: true }`                                                               |
| `form.formRef`                                                                                   | 宿主 Form 实例引用（Ref）：`validate()` / `resetFields()` / `setFieldsValue()` / `scrollToField()` |
| `form.setFormRef`                                                                                | 由 ProForm 内部自动绑定                                                                            |

字段对象上的实例访问器：`getFormItemRef` / `getFormItemComputedProps` / `getComponentRef` / `getComponentComputedProps`（由 BaseFormItems 在挂载期挂载为不可枚举属性）。

### useFields / useFormRef / useFormData -- 辅助 Hook

- **`useFields(fields?)`**：独立管理字段配置。
- **`useFormRef()`**：返回 `{ formRef, setFormRef }`，`formRef.value?.validate()` 调用宿主方法。
- **`useFormData(data)`**：独立管理表单数据。

## 关键约定

### 自定义组件

`Field.component` 解析优先级（高 -> 低）：`ProForm 具名插槽` > `ProComponentProvider.componentMap` > `内置 componentMap` > `原始 component 值`。

四种接入方式：

- **方式 1** `markRaw(SFC)`：单字段复用 SFC（**必须 markRaw**）
- **方式 2** render 函数 `(props, ctx) => VNode`
- **方式 3** `ProComponentProvider` 注入 `componentMap`：全局复用 / 覆盖内置组件，可追加 `declare module` 声明获强类型
- **方式 4** 模板 scoped slot：插槽名 = 字段 `path`，`v-bind="scoped"` 转发（优先级最高）。ProForm 还支持 `default` 插槽渲染表单底部内容

约定：默认 v-model 绑 `value`（`switch`/`checkbox` 为 `checked`，`upload` 为 `fileList`），其他通道用 `modelProp` 指定；自定义组件会收到 `path` prop。

### valueFormatter -- 字段值转换

**在表单数据写入前执行**，支持两种形态：

```ts
// 函数形态：仅 set（写入）方向生效
{ path: 'name', valueFormatter: (val, oldVal) => val?.trim() }

// 对象形态：get 读出 + set 写入（双向）
{ path: 'tags', component: 'picker',
  valueFormatter: { get: v => (Array.isArray(v) ? v.join(',') : v), set: v => (typeof v === 'string' ? v.split(',') : v) } }
```

### 嵌套字段

```ts
{ path: 'user', label: '用户信息', fields: [
  { path: 'user.name', label: '姓名', component: 'input' },
]}
```

嵌套字段 `path` 为**完整路径**；`formItemContainer` 可包裹嵌套单元格（如 `AmCard`），分组不想要单元格时给分组字段设置 `noStyle: true`。

### 表单级禁用与尺寸

表单级 `disabled` / `size` / `variant` 直接透传给宿主 `AmForm`，控件跟随宿主上下文；字段级 `disabled` 覆盖表单级。

## 反模式

- ❌ 在 `<ProForm>` 内手写 `<am-form-item>` -- ProForm 从 Field 配置自动渲染。
- ❌ 猜透传属性名 -- 先查 https://m.antdv-next.com（移动端宿主统一 `value`/`v-model:value`，不是 `modelValue`）。
- ❌ 给选择类字段配 `popup` -- 弹层由宿主组件自带。
- ❌ 传 SFC 给 `component` 不用 `markRaw`。
- ❌ 在字段顶层写 `validateTrigger` 期望作用到控件 -- 它是 FormItem 层属性。
- ❌ 依赖 `hidden` 保留校验 -- 本库 `hidden` 会直接过滤字段；需要隐藏但校验请用 `noStyle` 或自定义渲染。
- ❌ 不读项目 `ProComponentProvider` 实际配置就写 Field 属性。

## 按需深查

- `node_modules/@qin-ui/antdv-next-mobile-pro/README.md` — 完整用法与进阶示例
- `node_modules/@qin-ui/antdv-next-mobile-pro/api.json` — 结构化 API 元数据
- 宿主组件属性：https://m.antdv-next.com
- 项目注册了自定义 `componentMap` key 时，推荐补 `declare module` 环境类型声明，使 `Field.component` 联合类型包含项目注册的 key

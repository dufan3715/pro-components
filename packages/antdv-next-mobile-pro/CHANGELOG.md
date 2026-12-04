# @qin-ui/antdv-next-mobile-pro

## 0.1.1

### Patch Changes

- 3d6319a: docs: 补充内联字段配置的循环类型推断断环说明

  在 `useForm(initData, fields)` 的内联字段配置中，`computed` 的 getter 读取该表单自身的数据（`formData` / `form.formData`）会形成循环类型推断，`vue-tsc` 报 `TS7022` / `TS7024`，同一字段数组内其它属性一并失去类型检查。

  推荐两种断环方式：
  - 逐字段给 getter 标注返回类型：`computed((): boolean => ...)`；
  - 整体给表单实例标注类型：`const form: ReturnType<typeof useForm<D>> = useForm<D>({}, [...])`。

  `computed<boolean>(() => ...)`、在 getter 体内用 `as` 断言、把 `computed` 抽到参数外均不能断环。

  变更位置：
  - 五个包的 `AI-CONTEXT.md`（经 `init-ai` 生成消费方 `AGENTS.md` 与 `.agents/skills/.../SKILL.md`）新增该条目；
  - 五个包的 `pro-form/demos/linkage` 文档页补充说明；
  - `antdv-next-mobile-pro` 的联动示例按该规则补齐 getter 返回类型。

## 0.1.0

### Minor Changes

- ### ✨ 新特性 (Features)
  - **新增 `@qin-ui/antdv-next-mobile-pro` 移动端适配包**：基于 [`@antdv-next/mobile`](https://m.antdv-next.com) 与 `@qin-ui/pro-components-core` 封装，仅提供 `ProForm` + `ProComponentProvider`（不含 ProTable）。
  - **ProForm**：
    - Schema 驱动渲染：`useForm(数据, Field[])` + `<ProForm :form="form" />`，字段按宿主 `FormItem` 单元格渲染；
    - 完整继承 core 能力：`formData` 深层路径读写、字段增删改查、`valueFormatter` 双向转换、`:form` 运行期替换动态代理与 `formKey` 子树重挂载；
    - 动态插槽：以字段 `path` 命名的插槽优先于 `component` 渲染，作用域含 `value` / `onUpdate:value` / `disabled` / `path`；
    - 嵌套 `fields` 递归渲染，字段级 `disabled` 覆盖表单级；
    - 字段对象上可读取 `getFormItemRef` / `getComponentRef` 等实例访问器。
  - **ProComponentProvider**：
    - `componentVars` 按组件名注入默认属性（内置 22 个组件映射），支持嵌套 Provider 逐属性浅合并；
    - `componentMap` 覆盖/扩展内置组件，支持 `declare module` 声明合并获得强类型；
    - `locale` 覆盖内置文案（占位符等），未覆盖时跟随宿主 `ConfigProvider` 语言。
  - **字段级弹层（popup）**：
    - 字段配置 `popup: true | FieldPopupConfig`：单元格渲染只读摘要文本，点击后在**表单级共享弹层**（宿主 Drawer，每个表单实例一个外壳）内渲染真实控件，确认写回、取消丢弃；
    - 弹层顶部统一为「取消 · 标题 · 确定」，通过 `showHeader` / `title` / `confirmText` / `cancelText` / `footer` 定制；
    - `displayFormatter(value, { component, attrs })` 自定义摘要；picker/date/time/cascader 由 `INJECT_CONFIG` 提供默认展示，可被 Provider `componentVars` 覆盖；其他数组/对象按 JSON，空集合回退占位符；
    - `displayRender(ctx)` 自定义展示区：可渲染任意 Vue 组件内容（标签 / 缩略图 / 多行摘要），上下文提供 `value` / `text` / `hasValue` / `disabled` / `clearable` / `open` / `clear`；
    - 弹层透传宿主 `Drawer` 属性（`placement` / `maskClosable` / `getContainer` / `size` / `swipeToClose` ...），并扩展 `showHeader` / `title` / `confirmText` / `cancelText` / `footer` / `clearIcon`；
    - 支持 `allowClear` 的组件默认开启，并在触发行展示清空按钮，`componentVars['pro-field-popup']` 提供全局弹层默认值；
    - 弹层字段默认整行可点（宿主 `clickable`）并启用行尾箭头，点击单元格空白区域同样打开弹层；字段显式 `clickable: false` 时仅触发行可点；
    - 取消/关闭不校验，确认写回触发 `change` 校验；
    - 关闭动画期间保留弹层内容，避免退出动画中内容被提前卸载造成的跳变；
    - 清空按钮的图标 / 尺寸 / 点击热区与宿主 `am-picker-trigger-clear` 对齐；展示区与弹层内草稿控件不触发 FormItem 校验，避免草稿阶段按已提交值误报必填；
    - `form.formPopup` 暴露共享弹层管理能力：`open(options)` / `confirm()` / `cancel()` / `dispose()` / `visible` / `config`；`cancel()` 为用户取消（丢弃草稿，不校验），`dispose()` 为生命周期静默清理（不触发回调）。
  - **内置组件映射**：`input` / `textarea` / `input-password` / `input-search` / `input-number` / `input-otp` / `select` / `cascader` / `picker` / `date-picker` / `time-picker` / `calendar` / `checkbox-group` / `checkbox` / `radio-group` / `switch` / `slider` / `rate` / `selector` / `segmented` / `upload` / `signature`。

  ### 默认值
  - `calendar` 默认补 `poppable: true` / `trigger: true` / `allowClear: true`，作为表单字段可直接渲染触发器
  - `pro-form` 默认 `scrollToFirstError: true`，提交失败时滚动到第一个错误字段；默认 `contentAlign: 'end'`，与 vant-pro 的右对齐保持一致
  - `pro-field-popup` 默认值补齐 `placement` / `round` / `safeArea` / `destroyOnHidden`，与 FieldPopup 兜底一致

  ### 📌 行为说明 (Notes)
  - 默认值策略保持与 vant 的文档化差异：vant 选择类默认 popup，mobile 默认内联；跨包一致需显式配置
  - `form.formPopup` 删除独立 `props`，统一为单一 `config`；`updateProps()` / `resetProps()` 重命名为 `updateConfig()`（仅当前打开）；入口补导出 `FormPopupConfirm` / `FormPopupOpenOptions`，不再导出内部 `BaseField` / `BaseFormItem` / `BaseFormItems`
  - `form.formPopup` 内部按 `idle` / `open` / `closing` 管理；关闭期间保留内容，宿主关闭动画结束后清理
  - `form.formPopup` 对齐 vant：单一 `config` 同时承载宿主 Drawer 属性与 `showHeader` / `title` / `confirmText` / `cancelText` / `footer` / `clearIcon` 语义配置；提供 `updateConfig()`（仅当前打开）
  - `confirm()` 后仅执行 `onChange` 校验，取消/关闭不校验
  - 显式 `signature` popup 通过 `confirm` 载荷自动写回签名图并关闭，`clear` 按取消处理；内联模式由用户监听 `confirm` 写值
  - 弹层操作栏文案统一走 ProLocale（`field.popup.confirm/cancel`），支持 Provider `locale` 覆盖
  - Provider 的 `pro-field-popup` 语义键不会透传为宿主 Drawer 的 DOM 属性
  - `confirm()` 先提交草稿再清理状态，与 `vant-pro` 对齐；确认校验走宿主 `FormItem.onFieldChange()`，关闭不校验
  - `open` 回调重命名为 `onConfirm` / `onClose`，`FormPopupCommit` 改为 `FormPopupConfirm`；公开 `open` 删除 `fieldId`
  - 默认展示对齐 vant：picker/date-picker/time-picker/cascader 由 INJECT_CONFIG 提供默认 displayFormatter，可通过 Provider componentVars 覆盖；DisplayFormatter 增加 (value, { component, attrs }) 上下文
  - 默认 v-model 通道跟随宿主：`value`（多数控件）、`checked`（`switch` / `checkbox`）、`fileList`（`upload`）、无（`signature`，显式 popup 时 `confirm` 载荷自动写回；内联由用户监听 `confirm` 写值）；
  - 选择类组件（`picker` / `date-picker` / `time-picker` / `cascader` / `select` / `calendar`）自带底部弹层，**不需要** `popup` 配置（与 `@qin-ui/vant-pro` 的弹窗模式不同）；`popup` 面向没有弹层形态的控件（如 `checkbox-group`、自定义列表）；
  - 未显式设置 `placeholder` 时按组件名兜底宿主语言包文案；
  - 字段配置中的 `hidden` 会直接过滤该字段（不渲染、不参与校验）；需「隐藏但校验」请在 FormItem 上使用 `noStyle`。

- 升级宿主 `@antdv-next/mobile` 至 `^0.2.0`。

  Breaking Notes：不再支持 0.1.x；`labelWidth` 按宿主 0.2 API 传入带单位的字符串。

- - 新增 Provider 声明式弹层事件配置 `popupConfirmEventName` / `popupCancelEventName` / `popupConfirmPayload`；
  - `signature` 显式 popup 时通过 `confirm` 载荷自动写回签名图并关闭，`clear` 按取消处理；内联模式保持用户自行监听。
  - mobile Provider 同步解析 `INJECT_CONFIG._localPlaceholderKey`。

### Patch Changes

- - element-plus-pro：`select` / `cascader` / `tree-select` 使用宿主 locale 默认 placeholder，不再由 Provider 注入 `select.placeholder`；
  - antdv-next-mobile-pro：`input-search` / `select` / `cascader` / `picker` / `date-picker` 使用宿主 locale 默认 placeholder；`input-number` 保留 Provider 默认占位符。
- - FieldClear 默认内容由文本 `×` 改为各宿主清空图标：Vant 使用 `van-icon name="clear"`，移动端使用 `@antdv-next/icons` 的 `CloseCircleFilled`；
  - `popup.clearIcon` / Provider `clearIcon` 仍可完全替换默认图标。
- 移除对 `@antdv-next/mobile/dist/form/context.js` 的深引，FormItem 输入上下文完全通过 provides 形态识别，避免宿主 dist 结构调整导致构建失败。
- 未注册的字符串组件名改为告警后跳过渲染，与 vant-pro 对齐；不再降级为原生元素。
- - `useSearchFormExpand` 仅在组件 setup 内建立观察与测量，并补充 DOM 渲染约定边界说明；
  - antd-vue-pro `resizeColumn` 监听器支持数组形态，逐一回放并统一还原原始列；
  - element-plus-pro 列控写回保留原始列 key，括号路径 key 可正确命中 `setColumn`；
  - 移除 antdv-next-mobile-pro FieldDisplay 中与 FieldClear 冲突的死样式。
- - 共享弹层头部隐藏时，Vant 弹层根节点补充 `aria-label`，保留可访问名称；
  - `FieldPopupConfig` 不再从类型上剔除未被框架管理的 `container`；
  - 移除 Vant `area` 无意义的 `showToolbar` 默认值；
  - demo 文档二级标题层级统一，避免 h1 直接跳 h3。
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @qin-ui/pro-components-core@2.2.2

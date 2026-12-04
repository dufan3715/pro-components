# Google Antigravity & Agent 协作协议规范：@qin-ui/pro-components

本文档作为本仓库面向 AI Agent 与核心开发者协同演进的**最高指导规范与架构契约**。所有代码贡献、功能重构、缺陷修复必须严格遵循本文档定义的原则与工程纪律。

---

## 一、项目定位与架构分层

`@qin-ui/pro-components` 是面向企业级中后台场景的配置驱动高阶组件库 Monorepo，采用 Vue 3.5+ 与 TypeScript 开发。

```
packages/
├── core                  # 纯逻辑核心层（无任何 UI 库依赖，纯 Vue 响应式状态机与工具函数）
├── antd-vue-pro          # Ant Design Vue 4.x 适配层
├── antdv-next-pro        # Ant Design Vue Next 适配层
├── element-plus-pro      # Element Plus 2.x 适配层
├── vant-pro              # Vant 4.x 移动端适配层
└── antdv-next-mobile-pro # Ant Design Vue Mobile 移动端适配层
```

### 1.1 分层职责边界

1. **Core 纯逻辑层 (`@qin-ui/pro-components-core`)**：
   - 承载 `useForm`、`useFields`、`useFormData`、`useFormRef`、`useTable`、`useSearchFormExpand` 等纯逻辑 Hook；
   - 承载 `get`、`set`、`toPath`、`normalizePathKey`、`createFormProxy`、`cloneDeep`、`pick` 等核心算法与工具；
   - **严禁**在 core 中引入任何第三方组件库（如 antd、element-plus、vant）或 DOM 操作强耦合（除通用的 Observer/scrollHeight 跨平台抽象外）。
   - `useSearchFormExpand` 允许依赖宿主表单行 `*-form-item` 类名与 `[path]` 属性作为跨包测量契约；变更宿主 DOM 约定需同步该 Hook。
2. **UI 适配层 (`*-pro`)**：
   - 负责与宿主 UI 库的基础组件对接与布局编排（如 `ProForm`、`ProTable`、`BaseField`、`BaseFormItem`、`SearchForm` 等）；
   - 负责处理不同 UI 库在 Props、Slots、Events、样式层级上的语法差异。
3. **`shared/core` 统一导入契约**：
   - 各 UI 包内部**严禁**直接散列 `import { ... } from '@qin-ui/pro-components-core'`；
   - 必须由各包的 `src/shared/core/index.ts` 集中 re-export，包内源码一律从 `../../shared/core` 相对路径引用，确保未来依赖治理与版本升级收敛。

---

## 二、注释与文档规范 (Code Comment Guidelines)

### 2.1 职责标注原则（只写“做什么”，不写“怎么做 / 为什么”）

- **只标注当前代码的职责与行为**：说明这段逻辑做什么，以及其行为边界与适用场景；
- **不标注实现方式**：代码与命名已能自明的机制、步骤与内部实现细节（“怎么做”）不写入注释；
- **不标注设计理由**：“为了避免……”、“保证……”、“防止……”等动机性与取舍性说明（“为什么”）不写入注释，设计背景与动机一律下沉至 Git Commit Message 与 Changeset；
- **严禁在源码注释中记录改动过程**：诸如“从 X 改为 Y”、“修复了 Z 缺陷”、“解决 5.8 痛点”、“随 T29 下沉”等改动历史属于 Git Commit Message 与 Changeset 的职责，严禁残留在源码注释中；
- 示例：✅ `// 初始展开状态与 expand 配置对齐（默认折叠）`；⛔ `// 初始展开状态与 expand 配置对齐：避免首帧按展开渲染、测量完成后收缩的状态偏差`。

### 2.2 同构命名词表

以下名称在五个 UI 包中保持同构，不作为公开 API 重命名；新增组件/Hook 应沿用同一语义：

| 名称                                         | 职责                                               |
| :------------------------------------------- | :------------------------------------------------- |
| `BaseField`                                  | 字段渲染引擎：解析组件、绑定值、合并属性、渲染控件 |
| `BaseFormItem`                               | 字段行包装：连接宿主 FormItem 与字段控件           |
| `BaseFormItems`                              | 字段列表：遍历 fields、分组并渲染字段行            |
| `ContainerFragment`                          | 动态容器：承载字段容器 / Teleport / 组件包装       |
| `SlotComponent`                              | 槽内容渲染器：将插槽配置渲染为组件或函数式内容     |
| `ProForm`                                    | 表单编排组件                                       |
| `useGroupFieldAttrs`                         | 字段配置拆分为渲染分组                             |
| `useGroupedField`                            | 单字段配置拆分为渲染分组                           |
| `FieldPopup` / `FieldDisplay` / `FieldClear` | 移动端弹层外壳 / 展示触发区 / 清空按钮             |

命名约束：

- 共享组件与 Hook 的改名必须五个包同步，禁止只改 vant/mobile；
- 公开 API 名称（`FormPopup`、`value`、`updateValue`、`onConfirm`、`onClose`）保持稳定；
- 局部实现变量使用语义名，明显拼写错误（如 `popupAble`）应直接修正，无需兼容别名。

### 2.3 格式与 JSDoc 规范

1. **行内注释**：
   - 仅用于解释非显而易见的局部逻辑，使用 `//` 且保持在 1 行为限，置于被说明代码上方；
   - 超过 1 行的注释必须采用 `/* */` 多行块注释（续行以 ` *` 起始，风格对齐既有块注释），严禁使用连续多行 `//` 拼接长说明；`// prettier-ignore`、`// eslint-disable-next-line` 等工具指令不适用本规则；
   - 严禁残留调试注释、被注释的死代码、TODO/FIXME（未在 backlog 登记的临时标记）。
2. **函数 / 类 / 模块 JSDoc**：
   - 统一使用 `/** */` 块注释；
   - 结构为：“首行摘要” + “`@description` 详细行为说明” + “`@param` / `@returns` / `@template`”；
   - “首行摘要”必须是**自由文本**（不得以 `@` 开头）：首行若只有标签（如 `/** @description … */`），编辑器悬浮主体为空、消费方取不到文档；
   - 存在降级机制或适用范围限制的 API，必须在 JSDoc 中以行为陈述方式标明边界（如“未提供时回退模块级兜底种子”、“仅在组件 setup 内调用时生效”），不阐述取舍动机。
3. **同构组件文案一致性**：
   - 五个 UI 适配包中同构组件与 Hook（如 `ProForm`、`SearchForm`、`BaseField`）的注释文案与结构必须保持一致；
4. **配置项命名规范**：
   - `componentVars` / `componentMap` 等配置在注释示例中统一使用驼峰形式（如 `:componentVars="..."`）。

---

## 三、核心设计决策与行为契约 (Architectural Invariants)

### 3.1 表单代理与动态路由 (`createFormProxy` / `formKey`)

- **顶层注入代理**：顶层 `ProForm` 向下游 Vue 上下文 provide 的是 `createFormProxy(() => currentForm.value)`；
- **动态路由**：外部 `:form` prop 发生运行期替换时，下游组件无需重新获取注入，所有属性读写与调用实时路由至新实例；
- **方法引用记忆化**：内部通过 `methodCache` 按键缓存方法包装，确保函数引用恒等（`formProxy.setFormData === formProxy.setFormData`），支持直接用作事件处理器或 Watcher 依赖源；
- **`:key="formKey"` 子树重挂载契约**：
  - **设计意图**：通过 `WeakMap` 为每个传入的 `form` 实例生成自增 ID 绑至底层原生 Form 组件的 `:key="formKey"`。当外部运行期传入全新 `form` 实例时，强制触发整棵表单子树**重新挂载 (Remount)**，彻底重置宿主 UI 库的原生校验状态与深层字段非受控状态，杜绝脏状态残留；
  - **行为边界与取舍**：`:form` 实例切换引发的 Remount 会导致输入焦点、容器滚动位及展开中的下拉菜单/浮层复位。业务若仅需更新表单数据或字段配置，应调用 `form.setFormData()` 或 `form.setFields()`，而非频繁切换 `:form` 实例。

### 3.2 搜索表单自适应与高度管理 (`useSearchFormExpand`)

- **自然高度测量**：使用 `scrollHeight` 测量自然展开高度，突破容器固定高度与 `overflow: hidden` 约束；
- **尺寸动态监听**：使用 `ResizeObserver` 监听容器变化，驱动高度更新；
- **交互锁定机制**：一旦用户手动点击展开/收起，置位 `isManualToggle`，防止后续自动测量覆盖用户意图；
- **初值自动展开**：使用 `IntersectionObserver` 检测隐藏区域内是否有非空搜索值，若有初值则自动展开。

### 3.3 表格与分页数据流 (`useTable`)

- **分页白名单保护**：`setPageParam` 严格使用 `pageParamProperty` 进行白名单浅拷贝赋值，防止未知字段污染；
- **重置语义**：`resetQueryParams` 对 `pageParam` 按初始化深拷贝快照合并写（仅恢复快照中存在的键，运行期新增分页键保留），对 `searchParam` 按初始化深拷贝快照批量覆盖；
- **列索引与响应式**：`normalizeColumn` 确保每个列具备唯一 `key`，`setColumn` 维护列属性合并与替换；读取 `columns` ref 时幂等补齐缺失 `key`（`__col_N`），首次读取分配、后续读取保持稳定。

### 3.4 高性能路径算法 (`shared/path.ts`)

- **收窄语法**：仅支持点分（`a.b`）、数字段（`list.0`）、简单括号（`a[0]`），不为 lodash 复杂边界付费；
- **告警与兜底**：非法语法输出带去重保护的 `console.warn`；该告警属于异常路径诊断，运行时始终输出，不按构建环境裁剪；
- **响应式安全**：`set` 遇到相同值（SameValueZero，对齐 lodash `assignValue` 的同值判定，`0` 与 `-0` 视为相同值）时跳过写入，避免触发无效的 Vue 依赖更新。

### 3.5 实例注册与 WeakMap (`BaseFormItem`)

- 字段实例的收集必须使用 `WeakMap<object, 组件实例引用>`（值可为组件公开实例或适配层访问器包装），以字段对象的原始引用（`toRaw(field)`）为 Key；
- **严禁**使用数字下标或数组索引管理实例，彻底杜绝字段 `splice`、动态过滤或重排导致的实例错位。

### 3.6 深拷贝与降级处理 (`cloneDeep`)

- 优先使用平台原生 `structuredClone`；
- 遇到不可结构化克隆的数据时降级为 JSON 序列化/反序列化，并在异常路径输出规范说明告警；该告警属于异常路径诊断，运行时始终输出，不按构建环境裁剪。

### 3.7 包装组件与宿主属性 (`@vue-ignore` 透传边界)

- 包装组件（`ProForm` / `ProTable` / `SearchForm` 等）以 `inheritAttrs: false` + `mergeProps(注入属性, camelizeProperties(attrs))` 将宿主 UI 组件属性**整体透传**；布尔转换、默认值与类型校验一律由宿主组件在接收端完成；
- `/* @vue-ignore */` 交叉的类型成员**只提供类型提示，不产生运行时 props**（SFC 编译器无法解析第三方宿主类型），其值只能以 `attrs` 形态读取，因而**未经宿主 Boolean prop 转换**；
- 包装组件需要**读取/判定**某个宿主属性时，必须从 `@vue-ignore` 交叉类型中 `Omit` 出来显式声明为 prop（由 Vue 完成转换与默认值），并在 `mergeProps` 中把显式值转发回宿主；未显式指定时**不得下发该键**，避免冲掉 Provider 注入值（`mergeProps` 对普通键不保留 `undefined` 短路）；
- 坚持在包装层自行归一布尔属性时，归一结果必须与宿主接收端的**解析真值逐形态一致**：`''` 与同名属性形态（`hyphenate(key)`）为 `true`，其余取真值（`disabled="false"`、`disabled="0"` 等字符串与宿主一致地视为真），禁止按形态白名单收窄；
- 反向约束：`@vue-ignore` 交叉内的宿主属性**只允许出现在透传路径**，不得作为业务判定依据直接读取。

### 3.8 内联字段配置的循环类型推断断环 (`useForm` 自引用)

- **触发条件**：字段配置内联作为 `useForm(initData, fields)` / `useFields(...)` 的实参，且其中 `computed` 的 getter 读取**该表单实例自身的数据**（`form.formData` / `form.getFormData()`，或从其解构出的 `formData`）；该类数据是字段联动的唯一实时来源——`useFormData` 对入参做顶层浅拷贝，外部对象不随表单更新；
- **现象**：`vue-tsc` 报 `TS7022`（表单实例变量隐式 `any`）与 `TS7024`（getter 隐式返回 `any`），同一字段数组内其它属性（`path` / `hidden` / `options`）连带失去上下文类型；编辑器只在 getter 上画波浪线，易被误判为字段属性类型错误；
- **推荐断环方式**（任选其一）：
  1. 逐字段：给 getter 显式标注返回类型 —— `hidden: computed((): boolean => formData.maritalStatus !== 'married')`；
  2. 整体：给表单实例变量标注类型 —— `const form: ReturnType<typeof useForm<D>> = useForm<D>({}, [...])`；
- **备选**：字段较多时可将数组提到参数外部并显式标注 `const fields: Field<ComponentName, D>[] = [...]` 再传入；该写法要求字段配置离开内联位置，非必要不采用；
- **无效手段**：`computed<boolean>(() => ...)`（泛型参数不参与 getter 返回类型推断）、在 getter 体内对数据源做 `as` 断言、把 `computed` 抽到参数外部（环位于表单实例与字段数组之间）；
- 参数内**不加 `computed`** 直接读取表单数据时，除类型报错外，运行时还会因块级作用域 TDZ 崩溃。

---

## 四、多包同构防漂移纪律 (Anti-drift Protocols)

在向 Monorepo 引入变更时，必须遵循以下防漂移规则：

1. **同构特性五包对齐**：
   - 修复桌面端缺陷时，必须同步评估 `antd-vue-pro`、`antdv-next-pro`、`element-plus-pro`；
   - 修复移动端通用表单缺陷时，必须同步覆盖 `vant-pro` 与 `antdv-next-mobile-pro`。
2. **测试基建同步维护**：
   - 新增特性或修复缺陷必须在 `__tests__/` 下补充对应的单元测试；
   - 判别性测试命名遵循已有体系（如 `PF-` / `BI-` / `BF-` / `PT-` / `SF-` / `SC-` / `CC-` / `PC-` / `IT-` 等编号）。
3. **质量验证门禁**：
   ```bash
   pnpm --filter "@qin-ui/pro-components-core" build  # 产物构建
   pnpm -r test                                      # 六包测试全绿（core + 5 个 UI 包）
   pnpm --filter "./packages/*" exec vue-tsc --noEmit # 类型检查 0 错误
   npx prettier --check "packages/**/*.{ts,vue,json}" # 代码风格 100% 通过
   ```
4. **发版规范**：
   - 变更记录必须由 Changeset 驱动，在 `.changeset/` 目录下编写清晰的用户侧影响与 Breaking Notes 说明。

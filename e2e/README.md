# E2E 测试

本目录是独立的 `@qin-ui/e2e` workspace 包，承载 `@qin-ui/pro-components` 的**真实浏览器**端到端测试，
使用 Playwright + Chromium。labs 是测试夹具，Vite root 指向仓库根，页面 URL 保持 `/e2e/fixtures/*.html`；
宿主库依赖由本包 `package.json` 管理，不再依赖 `examples/node_modules`。

与 `packages/*/__tests__` 的 vitest + happy-dom 单测分层互补：

| 能力                                      | 单测（happy-dom） | E2E（本目录） |
| ----------------------------------------- | ----------------- | ------------- |
| DOM 结构 / 属性契约                       | ✅                | ✅            |
| 真实布局 / 尺寸 / 溢出                    | ❌                | ✅            |
| 真实滚动 / `scrollTop`                    | ❌                | ✅            |
| 焦点管理（label → 控件）                  | 部分              | ✅            |
| CSS / 断点 / 浮层定位                     | ❌                | ✅            |
| `IntersectionObserver` / `ResizeObserver` | mock              | ✅            |

## 目录结构

```
e2e/
├── package.json                   # 独立 workspace 包与宿主依赖
├── tsconfig.json                  # E2E 类型检查配置
├── env.d.ts                       # CSS 模块声明
├── vite.config.ts                 # 仅服务 lab 页面的 Vite 配置
├── fixtures/
│   ├── lab.ts                     # 公共 lab 工厂：组件库加载 / 就绪信号 / 错误兜底
│   ├── test.ts                    # 控制台错误守卫 + expect 统一出口
│   ├── search-form-lab.html|ts    # SearchForm 展开状态机
│   ├── pro-form-field-lab.html|ts # ProForm 字段契约（滚动 / 聚焦 / 校验 / aria）
│   ├── pro-form-parity-lab.html|ts# 原生组合 vs ProForm 的 DOM 对齐
│   ├── pro-form-grid-lab.html|ts  # ProForm 栅格断点
│   ├── pro-form-structure-lab.html|ts # 嵌套字段 / 容器 / 禁用 / hidden
│   ├── pro-form-popup-lab.html|ts # Select / DatePicker 弹层
│   ├── pro-form-validation-lab.html|ts # FormItem 插槽 / 校验时机 / 键盘
│   ├── pro-form-runtime-lab.html|ts # :form 切换 / setField / appendField
│   ├── provider-lab.html|ts       # componentVars / componentMap / locale
│   ├── vant-form-popup-lab.html|ts# Vant formPopup 弹层表单
│   ├── vant-form-popup-provider-lab.html|ts # Vant 弹层 Provider 默认文案
│   ├── antdv-next-mobile-popup-lab.html|ts  # antdv-next mobile 弹层 / displayRender
│   ├── popup-contract-lab.html|ts          # 两移动包弹层契约（?lib=）
│   └── pro-table-lab.html|ts      # ProTable 搜索 / 分页 / 控制项 / 排序筛选
├── search-form-expand.spec.ts
├── pro-form-field-contract.spec.ts
├── pro-form-dom-parity.spec.ts
├── pro-form-grid.spec.ts
├── pro-form-structure.spec.ts
├── pro-form-popup.spec.ts
├── pro-form-validation.spec.ts
├── pro-table-state.spec.ts
├── pro-table-slot-columns.spec.ts
├── pro-form-runtime.spec.ts
├── a11y.spec.ts
├── visual.spec.ts
├── provider.spec.ts
├── vant-form-popup.spec.ts
├── vant-form-popup-touch.spec.ts
├── antdv-next-mobile-popup.spec.ts
├── antdv-next-mobile-popup-touch.spec.ts
├── popup-contract.spec.ts
└── pro-table.spec.ts
```

## 覆盖矩阵

| Spec                            | antd | antdv-next | element    | vant | antdv-next mobile |
| ------------------------------- | ---- | ---------- | ---------- | ---- | ----------------- |
| `search-form-expand`            | ✅   | ✅         | ✅         | -    | -                 |
| `pro-form-field-contract`       | ✅   | ✅         | ✅         | ✅   | -                 |
| `pro-form-dom-parity`           | ✅   | ✅         | -          | -    | -                 |
| `pro-form-grid`                 | ✅   | ✅         | ✅         | -    | -                 |
| `pro-form-structure`            | ✅   | ✅         | ✅         | -    | -                 |
| `pro-form-popup`                | ✅   | ✅         | ✅         | -    | -                 |
| `pro-form-validation`           | ✅   | ✅         | ✅（键盘） | -    | -                 |
| `pro-table-state`               | ✅   | ✅         | ✅         | -    | -                 |
| `pro-table-slot-columns`        | ✅   | ✅         | -          | -    | -                 |
| `pro-form-runtime`              | ✅   | ✅         | ✅         | -    | -                 |
| `a11y`                          | ✅   | ✅         | ✅         | -    | -                 |
| `visual`（opt-in）              | ✅   | ✅         | ✅         | -    | -                 |
| `provider`                      | ✅   | ✅         | ✅         | -    | -                 |
| `vant-form-popup`               | -    | -          | -          | ✅   | -                 |
| `antdv-next-mobile-popup`       | -    | -          | -          | -    | ✅                |
| `antdv-next-mobile-popup-touch` | -    | -          | -          | -    | ✅                |
| `popup-contract`                | -    | -          | -          | ✅   | ✅                |
| `pro-table`                     | ✅   | ✅         | ✅         | -    | -                 |

- `pro-form-dom-parity` 只覆盖基于 `FormItemContext` 下发 id 的两个 Ant 包；element / vant 的
  `scrollToField` 走 FormItem 实例或字段 ref，不存在同一类 id 透传契约。
- `vant-pro` 无 ProTable 导出，移动端覆盖 ProForm 字段契约与 `formPopup`（含头部操作栏 / 工具栏接管 / displayRender / Provider 文案 / 触摸）。
- `antdv-next-mobile-pro` 覆盖共享弹层（整行点击 / 单例外壳 / 确认取消 / dispose / displayRender / 清空 / 校验隔离 / 禁用 / label 关联）。
- `popup-contract` 用同一套 lab 步骤跑 vant 与 antdv-next mobile，锁住两包弹层语义（打开 / 取消丢弃 / 确认写回 / dispose 静默 / onBlur 校验 / displayRender）。
- `antd-vue 4` 的 Select 未实现「祖先滚动关闭」，`pro-form-popup` 以点击外部关闭作为弹层关闭契约；
  `antdv-next` 同样按该契约覆盖。
- `getPopupContainer` 默认挂载到最近表单容器仅覆盖两个 Ant 包；element 默认挂载 body。
- `autoLink` 为 antd-vue 4 `FormItem` 专属属性，`pro-form-validation` 中该用例在 antdv-next 跳过；
  FormItem 插槽与 `validateTrigger` / `validateFirst` 在两个 Ant 包均覆盖，键盘 Tab 顺序覆盖三库。
- `pro-table-state` 覆盖分组列 / hidden 列 / 空态 / loading / 并发查询 / 插槽 / inline / hidden 搜索 /
  自定义按钮 / 序号列，均为三桌面库。
- element ProTable 的 default 插槽保留给列渲染器并忽略用户内容，`pro-table-slot-columns` 仅覆盖两个 Ant 包。
- `a11y` 使用 Playwright ARIA 树与角色查询（可访问名称 / 重复 id / 表格角色），未引入 axe 依赖。
- `visual` 默认跳过；在目标环境（建议 CI 容器）执行 `pnpm test:e2e:visual` 生成并提交基线，避免跨 OS 字体差异。
  当前仓库仅提交了移动端弹层基线（`antdv-next-mobile-popup-chromium-darwin.png`），桌面基线需在目标环境生成。
- 移动端触摸用例（`antdv-next-mobile-popup-touch`）覆盖触摸点击与 `swipeToClose` 下拉关闭；与 vant 触摸用例一样通过 `TOUCH_SPEC` 在非 Chromium 项目中排除。
- 跨浏览器：`E2E_BROWSERS=all pnpm test:e2e` 追加 WebKit / Firefox；`e2e-nightly.yml` 每日执行，
  Firefox 不支持 `isMobile`，vant 与 mobile 的触摸用例在非 Chromium 项目中被排除。

## 运行

```bash
pnpm test:e2e                 # 全量（headless）
pnpm exec playwright test e2e/pro-form-field-contract.spec.ts
pnpm exec playwright test -g "E2E-F2"
pnpm exec playwright show-report
```

CI 在 `pnpm test:coverage` 与全量构建之后执行 `pnpm test:e2e`（Chromium），
并通过 JUnit 在 PR 中标注逐条用例结果、上传覆盖率与 Playwright 报告。

## 质量门禁

```bash
pnpm test:coverage        # 五包单测 + v8 覆盖率 + JUnit
pnpm test:e2e:typecheck   # E2E 代码类型检查（vue-tsc）
```

覆盖率阈值：lines 95% / statements 92% / functions 88% / branches 84%（按包校验）。
当前基线：lines 97%+、statements 94%+、branches 86%+、functions 90%+。

E2E 统一从 `fixtures/test` 导入 `test`：每个用例结束会断言浏览器
`console.error`、未捕获异常与 5xx 响应为空，并把错误附加到测试报告；
`fixtures/test` 是唯一需要引用的测试入口，不要直接使用 `@playwright/test`。

## 过程可见

默认 headless 运行只输出用例级结果。需要观察执行过程时：

```bash
pnpm test:e2e:ui              # Playwright UI Mode：实时页面 + 时间轴 + DOM 快照
pnpm test:e2e:headed          # headed + 单 worker，直接看浏览器
E2E_SLOWMO=300 pnpm test:e2e:headed
pnpm test:e2e:debug           # Inspector 逐步暂停
pnpm test:e2e:trace           # 打开最近一次失败的 trace
pnpm test:e2e:live            # 实时看板：http://127.0.0.1:5198
PW_LIVE_KEEP=300 pnpm test:e2e:live  # 结束后保留看板 5 分钟
pnpm test:e2e:visual:ui       # 视觉回归的 UI Mode
pnpm test:e2e:visual:live     # 视觉回归的实时看板
```

`test:e2e:live` 由 `scripts/playwright-live-reporter.mjs` 启动本地 SSE 看板，
实时展示用例开始/结束、`test.step` 步骤与耗时、失败信息、截图/视频等附件；
端口可用 `PW_LIVE_PORT` 覆盖。看板只用于执行期观察，结束后请查看
`playwright-report/` 的 HTML 报告。

默认配置在失败时保留 trace / video / screenshot，并生成 HTML / JUnit / JSON 报告；
CI 始终上传 `test-results`、`playwright-report`、单测 JUnit 与覆盖率目录作为 artifact。

## 新增一个 E2E 用例

1. 在 `fixtures/` 下新增 `xxx-lab.html` + `xxx-lab.ts`；
2. lab 脚本统一从 `./lab` 引入 `loadProPackage` / `mountLab` / `readLib` / `runLab`：

```ts
import { loadProPackage, mountLab, readLib, runLab } from './lab';

const lib = readLib('antd');

runLab(async () => {
  const { ProForm, useForm } = await loadProPackage(lib);
  const form = useForm({ name: '' }, [
    { path: 'name', label: '姓名', component: 'input' },
  ]);
  await mountLab(
    { setup: () => () => h(ProForm, { form }) },
    { getValue: (path: string) => form.getFormData(path) }
  );
});
```

3. lab 放在 `fixtures/` 下会被 `vite.config.ts` 的 `optimizeDeps.entries` / `server.warmup` glob 自动纳入；
   若新增子目录，需同步调整这两个 glob；
4. 新增 `xxx.spec.ts`，从 `./fixtures/test` 导入 `test`，通过 `?lib=` 参数循环覆盖目标组件库。

## 约定

- **就绪信号**：lab 必须调用 `mountLab`（内部完成字体加载 + 双 rAF），Playwright 侧统一等待
  `window.__LAB_READY__ === true`。
- **错误兜底**：`runLab` 捕获初始化异常并写入 `[data-lab-error]`，用例先断言该标记不存在。
- **测试操作**：需要触发内部 API（如 `scrollToField`、`form.submit`）时，挂到 `window.__LAB__`，
  用例统一通过 `lab(page, 'method', ...args)` 调用。
- **稳定选择器**：优先 `data-testid`（Playwright 默认 `testIdAttribute`）；复用宿主类名时锁定
  `.pro-table_search-form_*` 等对外稳定类名。
- **动画**：lab HTML 内统一 `transition/animation: none`，几何断言使用 `expect.poll`。
- **已知 DOM 差异**：ProForm 的 `componentVars` 默认值、`pro-form` 类名、FormItem 上的 `path`
  内部标记属于预期差异；DOM 对齐用例通过「两边传入相同显式 props + lab 侧归一化」处理。
- **组件库覆盖**：桌面 `antd` / `antdv-next` / `element`，移动端 `vant`；新增组件库时在
  `fixtures/lab.ts` 的 `Lib`、`ALL_LIBS` 与 `loadProPackage` 中登记。

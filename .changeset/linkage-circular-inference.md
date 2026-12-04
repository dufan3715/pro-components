---
'@qin-ui/antd-vue-pro': patch
'@qin-ui/antdv-next-pro': patch
'@qin-ui/element-plus-pro': patch
'@qin-ui/vant-pro': patch
'@qin-ui/antdv-next-mobile-pro': patch
---

docs: 补充内联字段配置的循环类型推断断环说明

在 `useForm(initData, fields)` 的内联字段配置中，`computed` 的 getter 读取该表单自身的数据（`formData` / `form.formData`）会形成循环类型推断，`vue-tsc` 报 `TS7022` / `TS7024`，同一字段数组内其它属性一并失去类型检查。

推荐两种断环方式：

- 逐字段给 getter 标注返回类型：`computed((): boolean => ...)`；
- 整体给表单实例标注类型：`const form: ReturnType<typeof useForm<D>> = useForm<D>({}, [...])`。

`computed<boolean>(() => ...)`、在 getter 体内用 `as` 断言、把 `computed` 抽到参数外均不能断环。

变更位置：

- 五个包的 `AI-CONTEXT.md`（经 `init-ai` 生成消费方 `AGENTS.md` 与 `.agents/skills/.../SKILL.md`）新增该条目；
- 五个包的 `pro-form/demos/linkage` 文档页补充说明；
- `antdv-next-mobile-pro` 的联动示例按该规则补齐 getter 返回类型。

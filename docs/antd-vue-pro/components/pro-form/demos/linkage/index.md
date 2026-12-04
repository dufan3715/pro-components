# 联动逻辑

示例展示了ProForm中字段联动逻辑的处理方式。

<script setup>
import Demo from './demo.vue'
</script>

::: info 联动逻辑的处理方式

方式1. 使用 **vue computed** 进行依赖关联

方式2. 使用 **vue ref** 进行依赖关联

方式3. 使用 **vue watch** 动态调整字段配置

:::

## 表单展示

<br />
<div class="demo-scroll vp-raw">
  <Demo />
</div>

## 代码实现

<<< ./demo.vue

## 关于 `computed` 的返回类型

字段配置内联写在 `useForm(initData, fields)` 中时，`computed` 的 getter 读取的 `formData` 正是该调用正在初始化的表单实例，类型推断形成闭环，`vue-tsc` 报 `TS7022` / `TS7024`（表单实例变量隐式 `any`），同一字段数组内其它属性也一并失去类型检查。

断环方式（任选其一）：

1. 逐字段给 getter 标注返回类型：`hidden: computed((): boolean => formData.maritalStatus !== 'married')`
2. 整体给表单实例标注类型：`const form: ReturnType<typeof useForm<FormData>> = useForm<FormData>({}, [...])`

`computed<boolean>(() => ...)`、在 getter 体内用 `as` 断言、把 `computed` 抽到参数外均不能断环。

# 处理逻辑联动

在复杂表单中，经常需要字段之间联动，例如「选择已婚时才显示配偶信息」。`useForm` 暴露了响应式的 `formData` 与 `setField`，可以用 `computed`、`ref` 或 `watch` 三种方式实现联动。

<script setup>
import Demo from './demo.vue'
</script>

## 表单展示

<br />
<ClientOnly>
  <MobileDemoFrame class="vp-raw">
    <Demo />
  </MobileDemoFrame>
</ClientOnly>

## 代码实现

<<< ./demo.vue

## 关于 `computed` 的返回类型

字段配置内联写在 `useForm(initData, fields)` 中时，`computed` 的 getter 读取的 `formData` 正是该调用正在初始化的表单实例，类型推断形成闭环，`vue-tsc` 报 `TS7022` / `TS7024`（表单实例变量隐式 `any`），同一字段数组内其它属性也一并失去类型检查。

断环方式（任选其一）：

1. 逐字段给 getter 标注返回类型：`hidden: computed((): boolean => formData.maritalStatus !== 'married')`
2. 整体给表单实例标注类型：`const form: ReturnType<typeof useForm<FormData>> = useForm<FormData>({}, [...])`

`computed<boolean>(() => ...)`、在 getter 体内用 `as` 断言、把 `computed` 抽到参数外均不能断环。

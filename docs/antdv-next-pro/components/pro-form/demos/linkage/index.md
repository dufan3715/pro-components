# 联动逻辑处理

使用 computed、ref、watch 三种方式实现表单字段联动。

<script setup>
import Demo from './demo.vue'
</script>

::: info 三种联动方式

1. **vue computed**：字段的 `hidden/disabled` 等属性直接使用 `computed` 创建响应式计算属性
2. **vue ref**：使用 `ref` 变量绑定字段属性，并在事件回调中修改
3. **setField**：在 `watch` 中调用 `setField` 动态更新字段配置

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

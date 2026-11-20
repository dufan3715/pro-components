# ProComponentProvider

`ProComponentProvider` 用于为子组件树提供全局默认属性、自定义组件映射与内置文案覆盖。它把「项目级覆盖层」集中到一处，避免在每个字段上重复书写相同的默认值。

## API

### Props

| 属性            | 说明                                                                                            | 类型                 | 默认值 |
| --------------- | ----------------------------------------------------------------------------------------------- | -------------------- | ------ |
| `componentVars` | 各组件的默认全局属性配置，按组件名组织（如统一 `pro-form` 的 `layout`、`input` 的 `maxlength`） | `ComponentVars`      | `{}`   |
| `componentMap`  | 向作用域内部注册全局自定义组件，注册后可在 `ProForm` 中通过字符串直接引用，也可覆盖同名内置组件 | `ComponentMap`       | -      |
| `locale`        | 按 key 覆盖内置文案（如占位符等）                                                               | `Partial<ProLocale>` | -      |

### Slots

| 插槽名称 | 说明 |
| -------- | ---- |
| default  | 内容 |

## 优先级链

```text
Field 字段配置  >  ProComponentProvider 注入  >  库内置默认值
```

嵌套多级 Provider 时，同名组件的配置**逐属性浅合并**（内层覆盖外层），非对象键整体覆盖；`locale` 与 `componentMap` 同样逐层合并。

## componentVars

`componentVars` 的 key 为组件的 `component` 取值，特殊 key 为 `pro-form`、`pro-form-item` 与 `pro-field-popup`：

```vue
<template>
  <ProComponentProvider
    :component-vars="{
      'pro-form': { layout: 'vertical' },
      'pro-form-item': { arrow: true },
      'pro-field-popup': { confirmText: '完成' },
      input: { maxlength: 20 },
      select: { placeholder: '请选择' },
    }"
  >
    <RouterView />
  </ProComponentProvider>
</template>
```

库内置默认值如下（项目配置可逐项覆盖）：

| componentVars key                                                | 默认预设                                                                                                                                                                 |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pro-form`                                                       | `{ scrollToFirstError: true, contentAlign: 'end' }`（`form` / `model` 不接受注入）                                                                                       |
| `pro-form-item`                                                  | `{ validateFirst: true }`（`name` 不接受注入）                                                                                                                           |
| `pro-field-popup`                                                | `{ placement: 'bottom', round: true, safeArea: true, destroyOnHidden: true }`；可额外设置 `showHeader` / `title` / `confirmText` / `cancelText` / `clearIcon` 作为默认值 |
| `input`                                                          | `{ maxlength: 100, allowClear: true }`                                                                                                                                   |
| `textarea`                                                       | `{ maxlength: 200, showCount: true, allowClear: true }`                                                                                                                  |
| `input-password`                                                 | `{ maxlength: 100, allowClear: true }`                                                                                                                                   |
| `input-search`                                                   | `{ allowClear: true }`                                                                                                                                                   |
| `select` / `cascader` / `picker` / `date-picker` / `time-picker` | `{ allowClear: true }`                                                                                                                                                   |
| `calendar`                                                       | `{ poppable: true, trigger: true, allowClear: true }`                                                                                                                    |
| `checkbox` / `switch`                                            | `{ modelProp: 'checked' }`                                                                                                                                               |
| `upload`                                                         | `{ modelProp: 'fileList' }`                                                                                                                                              |
| `signature`                                                      | `{ modelProp: '', popupConfirmEventName: 'onConfirm', popupCancelEventName: 'onClear', popupConfirmPayload: args => args[0]?.image }`                                    |
| 其余内置组件                                                     | `{}`                                                                                                                                                                     |

> `input-search` / `select` / `cascader` / `picker` / `date-picker` 的 placeholder 由宿主 locale 提供；其余控件的 Provider 默认值仍由 `_localPlaceholderKey` 解析。

> `popupConfirmEventName` / `popupCancelEventName` 指定控件确认/取消事件名；`popupConfirmPayload(args)` 把事件参数转换为写回值。`signature` 默认取 `args[0].image`，无 v-model 控件可通过这三个键接入共享弹层。

> 除内置组件外，`componentVars` 也支持任意自定义组件 key（配合 `componentMap` 使用），运行期新增的 key 同样会被子组件读取。

## componentMap

`componentMap` 用于向作用域注册自定义组件，或覆盖内置组件的渲染行为：

```vue
<script setup lang="ts">
import { ProComponentProvider } from '@qin-ui/antdv-next-mobile-pro';
import MyInput from './MyInput.vue';
import MagicPicker from './MagicPicker.vue';

const customMap = {
  // 1. 扩充新的自定义组件标识
  'my-input': MyInput,
  // 2. 覆盖并接管内置的 input 渲染
  input: MagicPicker,
};
</script>

<template>
  <ProComponentProvider :component-map="customMap">
    <RouterView />
  </ProComponentProvider>
</template>
```

> **注意**：注册组件解决的是**运行时渲染**问题；如果需要**开发时 TypeScript 类型提示**（配置 `component: 'my-input'` 后自动带出 Props 校验），请参考 [高级：拓展、覆盖组件](./../pro-form/demos/advanced-component-typing/) 进行模块声明合并。

## 内置文案与语言切换（locale）

组件内置文案（占位符等）默认跟随宿主 `ConfigProvider` 的 `locale` 自动切换，无需额外配置：

- `input` / `textarea` / `input-password` / `input-search` / `input-number` / `input-otp` → `Input.placeholder`
- `select` / `picker` → `Select.placeholder` / `Picker.placeholder`
- `cascader` → `Cascader.placeholder`
- `date-picker` → `DatePicker.placeholder`
- `time-picker` → `TimePicker.placeholder`

如需覆盖个别文案，可通过 `locale` prop 按 key 覆盖（未覆盖的 key 仍跟随宿主语言）：

```vue
<template>
  <ProComponentProvider :locale="{ 'input.placeholder': 'Type here' }">
    <RouterView />
  </ProComponentProvider>
</template>
```

`useLocale()` 返回 `{ t, lang }`，可用于读取当前语言包：

```ts
import { useLocale } from '@qin-ui/antdv-next-mobile-pro';

const { t, lang } = useLocale();
t('input.placeholder'); // '请输入' / '請輸入' / 'Please enter'
lang.value; // 'zh-CN' | 'zh-TW' | 'en-US'
```

> `useLocale()` 仅在组件 `setup` 内调用时生效；`t` 在 computed / 模板中调用会随宿主语言切换自动更新。

## 使用示例

- [基础使用](./demos/basic/)
- [内置文案语言切换](./demos/locale/)

## AI 编码工具适配

本组件承载的 `componentVars` / `componentMap` / `locale` 属于**项目级覆盖层**，优先级介于 Field 属性与库内置默认之间。包内 AI 上下文已要求 AI 编码工具在生成任何字段配置代码前，先搜索并读取项目源码中本组件的实际配置（机制说明见 [AI 编码助手接入指南](/ai-integration-guide.html)），因此项目修改配置后无需任何额外操作。

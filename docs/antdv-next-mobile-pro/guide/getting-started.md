# 快速开始

## 安装

首先确保你已经安装了宿主组件库 `@antdv-next/mobile`（^0.2.0）与 `vue`（3.5+）。

> `@antdv-next/mobile` 0.1.x 不再支持，请先升级到 0.2.x。

```bash
npm install @antdv-next/mobile @qin-ui/antdv-next-mobile-pro
# 或者
yarn add @antdv-next/mobile @qin-ui/antdv-next-mobile-pro
# 或者
pnpm add @antdv-next/mobile @qin-ui/antdv-next-mobile-pro
```

## 引入宿主样式

宿主组件的样式需由应用自行引入；本包的组件样式（弹层操作栏、触发行等）随包入口自动引入：

```typescript
import '@antdv-next/mobile/style.css';
```

## 全局注册

在 `main.ts` 中注册插件，`ProForm` 与 `ProComponentProvider` 会作为全局组件可用：

```typescript
import { createApp } from 'vue';
import App from './App.vue';
import '@antdv-next/mobile/style.css';
import ProComponents from '@qin-ui/antdv-next-mobile-pro';

const app = createApp(App);

app.use(ProComponents);
app.mount('#app');
```

## 按需引入（推荐）

直接在需要的地方导入 `@qin-ui/antdv-next-mobile-pro` 暴露出的钩子和组件，通过 `useForm` 进行表单开发。

```vue
<template>
  <ProForm :form="form" @finish="handleFinish" />
</template>

<script setup lang="ts">
import { ProForm, useForm } from '@qin-ui/antdv-next-mobile-pro';

type FormData = { name: string; age: number };

const form = useForm<FormData>({ name: '', age: 18 }, [
  {
    path: 'name',
    label: '姓名',
    component: 'input',
    placeholder: '请输入姓名',
    rules: [{ required: true, message: '请输入姓名' }],
  },
  {
    path: 'age',
    label: '年龄',
    component: 'input-number',
  },
]);

const handleFinish = (values: FormData) => {
  console.log('表单数据', values);
};
</script>
```

## 下一步

- 了解 [ProForm 的字段配置与属性分层](./../components/pro-form/index.md)
- 了解 [ProComponentProvider 的全局配置](./../components/pro-component-provider/index.md)

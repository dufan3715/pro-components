<script setup lang="ts">
import { h } from 'vue';
import { ProForm, useForm } from '@qin-ui/antdv-next-mobile-pro';

const form = useForm({ name: '', email: '' }, [
  {
    path: 'name',
    label: '姓名',
    component: 'input',
    placeholder: '请输入姓名',
    formItemContainer: (_, ctx) =>
      h('section', { class: 'ext-card' }, [
        h('h4', { class: 'ext-card-title' }, 'formItemContainer'),
        h('div', { class: 'ext-card-body' }, ctx.slots),
      ]),
    componentContainer: (_, ctx) =>
      h('div', { class: 'ext-component-box' }, ctx.slots),
  },
  {
    path: 'email',
    label: '邮箱',
    component: 'input',
    placeholder: '请输入邮箱',
    componentContainer: (_, ctx) =>
      h('div', { class: 'ext-component-box' }, ctx.slots),
  },
]);
</script>

<template>
  <ProForm :form="form" />
</template>

<style>
.ext-card {
  margin-bottom: 12px;
  padding: 12px;
  border: 1px dashed var(--vp-c-brand-1);
  border-radius: 8px;
}

.ext-card-title {
  margin: 0 0 8px;
  color: var(--vp-c-brand-1);
  font-size: 13px;
}

.ext-card-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ext-component-box {
  padding: 4px 8px;
  background: var(--vp-c-bg-soft);
  border-radius: 6px;
}
</style>

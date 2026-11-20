<script setup lang="ts">
import { ProForm, useForm } from '@qin-ui/antdv-next-mobile-pro';

const form = useForm({ account: '' }, [
  {
    path: 'account',
    label: '账号',
    component: 'input',
    componentClass: 'ext-input',
    formItemClass: 'ext-row',
    componentDataAttrs: { 'data-component': 'account' },
    formItemDataAttrs: { 'data-row': 'account' },
    formItemStyle: { '--ext-accent': '#1989fa' },
  },
]);
</script>

<template>
  <ProForm :form="form" />
</template>

<style>
.ext-row {
  padding-left: 8px;
  border-left: 3px solid var(--ext-accent, #1989fa);
}

.ext-input {
  font-weight: 600;
}
</style>

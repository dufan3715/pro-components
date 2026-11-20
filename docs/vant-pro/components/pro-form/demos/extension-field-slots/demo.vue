<script setup lang="ts">
import { h } from 'vue';
import { ProForm, useForm } from '@qin-ui/vant-pro';

const form = useForm({ account: '' }, [
  {
    path: 'account',
    label: '账号',
    component: 'field',
    componentClass: 'ext-input',
    fieldClass: 'ext-field',
    fieldStyle: { '--ext-accent': '#1989fa' },
    slots: {
      'left-icon': () => h('span', { class: 'ext-prefix' }, '★'),
      button: () =>
        h(
          'button',
          {
            type: 'button',
            class: 'ext-suffix-button',
            onClick: () => {
              form.setFormData('account', 'demo-user');
            },
          },
          '填充'
        ),
    },
  },
]);
</script>

<template>
  <ProForm :form="form" />
</template>

<style>
.ext-field {
  border-left: 3px solid var(--ext-accent, #1989fa);
}

.ext-prefix {
  margin-right: 6px;
  color: var(--ext-accent, #1989fa);
}

.ext-suffix-button {
  padding: 2px 8px;
  color: var(--ext-accent, #1989fa);
  background: transparent;
  border: 1px solid currentcolor;
  border-radius: 4px;
  cursor: pointer;
}

.ext-input {
  font-weight: 600;
}
</style>

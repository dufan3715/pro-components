<script setup lang="ts">
import { h, ref } from 'vue';
import { ProForm, useForm } from '@qin-ui/antdv-next-mobile-pro';

const form = useForm({ contact: { name: '', email: '' } }, [
  {
    path: 'contact',
    label: '联系人',
    formItemContainer: (_, ctx) =>
      h('section', { class: 'ext-card' }, [
        h('h4', { class: 'ext-card-title' }, 'fields 嵌套字段'),
        h('div', { class: 'ext-card-body' }, ctx.slots),
      ]),
    fields: [{ path: 'contact.name', label: '姓名', component: 'input' }],
  },
]);

const hasEmail = ref(false);

const toggleEmail = () => {
  hasEmail.value = !hasEmail.value;
  const fields = [
    { path: 'contact.name', label: '姓名', component: 'input' },
    ...(hasEmail.value
      ? [{ path: 'contact.email', label: '邮箱', component: 'input' }]
      : []),
  ];
  form.setField('contact', { fields } as any);
};
</script>

<template>
  <div>
    <ProForm :form="form" />
    <button type="button" class="ext-action" @click="toggleEmail">
      {{ hasEmail ? '移除邮箱字段' : '添加邮箱字段' }}
    </button>
  </div>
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

.ext-action {
  padding: 6px 12px;
  color: var(--vp-c-brand-1);
  background: transparent;
  border: 1px solid var(--vp-c-brand-1);
  border-radius: 6px;
  cursor: pointer;
}
</style>

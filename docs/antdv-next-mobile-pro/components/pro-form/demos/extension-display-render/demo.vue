<script setup lang="ts">
import { h } from 'vue';
import { ProForm, useForm } from '@qin-ui/antdv-next-mobile-pro';

const form = useForm({ level: 'vip' }, [
  {
    path: 'level',
    label: '会员等级',
    component: 'input',
    popup: { title: '选择会员等级' },
    displayFormatter: value => `等级：${String(value ?? '')}`,
    displayRender: ctx =>
      h(
        'span',
        {
          class: [
            'ext-badge',
            ctx.value === 'vip' ? 'ext-badge-vip' : 'ext-badge-normal',
          ],
        },
        ctx.value === 'vip' ? 'VIP 会员' : '普通会员'
      ),
  },
]);
</script>

<template>
  <ProForm :form="form" />
</template>

<style>
.ext-badge {
  display: inline-flex;
  padding: 2px 8px;
  font-size: 12px;
  border-radius: 999px;
}

.ext-badge-vip {
  color: #9a6700;
  background: #fff8c5;
}

.ext-badge-normal {
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg-soft);
}
</style>

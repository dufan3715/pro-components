<template>
  <ProComponentProvider :component-vars="config">
    <div class="demo-wrapper">
      <ProForm :form="form" />
    </div>
  </ProComponentProvider>
</template>

<script setup lang="ts">
import {
  ProComponentProvider,
  ProForm,
  useForm,
} from '@qin-ui/antdv-next-mobile-pro';

const config = {
  'pro-form': {
    // 统一改为纵向布局；contentAlign 默认 'end'，如需左对齐可显式覆盖
    layout: 'vertical',
  },
  input: {
    // 统一输入框默认最大长度
    maxlength: 20,
    // 统一关闭清空按钮
    allowClear: false,
  },
};

const form = useForm({ name: '', phone: '' }, [
  { path: 'name', label: '姓名', component: 'input' },
  {
    path: 'phone',
    label: '手机号',
    component: 'input',
    type: 'tel',
    inputmode: 'tel',
  },
]);
</script>

<style scoped>
.demo-wrapper {
  max-width: 430px;
  padding: 16px;
  background: #f7f8fa;
  border-radius: 8px;
}
</style>

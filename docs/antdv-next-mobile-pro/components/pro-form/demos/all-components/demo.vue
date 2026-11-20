<script setup lang="ts">
import { ref } from 'vue';
import { Button, Space } from '@antdv-next/mobile';
import type { Field } from '@qin-ui/antdv-next-mobile-pro';
import { ProForm, useForm } from '@qin-ui/antdv-next-mobile-pro';

const result = ref('');

const selectOptions = [
  { label: '选项 A', value: 'a' },
  { label: '选项 B', value: 'b' },
];

const fields: Field[] = [
  {
    path: 'input',
    label: '单行输入',
    component: 'input',
    placeholder: '请输入',
  },
  {
    path: 'textarea',
    label: '多行输入',
    component: 'textarea',
    placeholder: '请输入',
  },
  { path: 'password', label: '密码', component: 'input-password' },
  { path: 'search', label: '搜索', component: 'input-search' },
  { path: 'number', label: '数字', component: 'input-number' },
  { path: 'otp', label: '验证码', component: 'input-otp' },
  {
    path: 'select',
    label: '下拉选择',
    component: 'select',
    options: selectOptions,
  },
  {
    path: 'cascader',
    label: '级联选择',
    component: 'cascader',
    options: [
      {
        label: '浙江',
        value: 'zj',
        children: [{ label: '杭州', value: 'hz' }],
      },
    ],
  },
  {
    path: 'picker',
    label: '滚轮选择',
    component: 'picker',
    columns: [
      [
        { label: '选项 A', value: 'a' },
        { label: '选项 B', value: 'b' },
      ],
    ],
  },
  {
    path: 'date',
    label: '日期选择',
    component: 'date-picker',
  },
  {
    path: 'time',
    label: '时间选择',
    component: 'time-picker',
  },
  {
    path: 'calendar',
    label: '日历',
    component: 'calendar',
  },
  {
    path: 'checkboxGroup',
    label: '复选框组',
    component: 'checkbox-group',
    options: ['阅读', '运动', '音乐'],
  },
  { path: 'checkbox', label: '单个复选', component: 'checkbox' },
  {
    path: 'radioGroup',
    label: '单选框组',
    component: 'radio-group',
    options: ['选项 A', '选项 B'],
  },
  { path: 'switch', label: '开关', component: 'switch' },
  { path: 'slider', label: '滑块', component: 'slider' },
  { path: 'rate', label: '评分', component: 'rate' },
  {
    path: 'selector',
    label: '选择器组',
    component: 'selector',
    options: selectOptions,
  },
  {
    path: 'segmented',
    label: '分段控制',
    component: 'segmented',
    options: ['日', '周', '月'],
  },
  {
    path: 'upload',
    label: '上传',
    component: 'upload',
    action: 'https://example.com/upload',
    maxCount: 2,
  },
  { path: 'signature', label: '签名', component: 'signature' },
];

const form = useForm<Record<string, any>>(
  {
    input: '',
    textarea: '',
    password: '',
    search: '',
    number: 1,
    otp: '',
    select: undefined,
    cascader: [],
    picker: [],
    date: '',
    time: '',
    calendar: '',
    checkboxGroup: [],
    checkbox: false,
    radioGroup: '',
    switch: false,
    slider: 0,
    rate: 0,
    selector: undefined,
    segmented: '',
    upload: [],
    signature: '',
  },
  fields
);

const { formData, formRef } = form;

const submit = async () => {
  try {
    await formRef.value?.validate();
    result.value = `提交成功：${JSON.stringify(formData)}`;
  } catch {
    result.value = '';
  }
};

const reset = () => {
  form.setFormData({
    input: '',
    textarea: '',
    password: '',
    search: '',
    number: 1,
    otp: '',
    select: undefined,
    cascader: [],
    picker: [],
    date: '',
    time: '',
    calendar: '',
    checkboxGroup: [],
    checkbox: false,
    radioGroup: '',
    switch: false,
    slider: 0,
    rate: 0,
    selector: undefined,
    segmented: '',
    upload: [],
    signature: '',
  });
  formRef.value?.resetFields();
  result.value = '';
};
</script>

<template>
  <div class="demo-wrapper">
    <ProForm :form="form">
      <div class="demo-actions">
        <Space>
          <Button @click="reset">重置</Button>
          <Button type="primary" @click="submit">提交</Button>
        </Space>
      </div>
    </ProForm>
    <div class="demo-result">表单数据：{{ formData }}</div>
    <div v-if="result" class="demo-result">{{ result }}</div>
  </div>
</template>

<style scoped>
.demo-wrapper {
  max-width: 430px;
  padding: 16px;
  overflow: hidden;
  background: #f7f8fa;
  border-radius: 8px;
}

.demo-actions {
  padding: 16px;
}

.demo-result {
  padding: 8px 16px;
  color: #666;
  font-size: 12px;
  word-break: break-all;
}
</style>

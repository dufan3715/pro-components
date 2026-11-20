<script setup lang="ts">
import { ref } from 'vue';
import { Button, Space } from 'antdv-next';
import type { Field } from '@qin-ui/antdv-next-pro';
import { ProForm, useForm } from '@qin-ui/antdv-next-pro';

const result = ref('');

const options = [
  { label: '选项 A', value: 'a' },
  { label: '选项 B', value: 'b' },
];

const treeData = [
  {
    title: '浙江',
    value: 'zj',
    children: [{ title: '杭州', value: 'hz' }],
  },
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
  { path: 'search', label: '搜索', component: 'input-search' },
  { path: 'password', label: '密码', component: 'input-password' },
  { path: 'number', label: '数字', component: 'input-number' },
  { path: 'otp', label: '验证码', component: 'input-otp' },
  {
    path: 'autoComplete',
    label: '自动补全',
    component: 'auto-complete',
    options: [{ value: '选项 A' }, { value: '选项 B' }],
  },
  { path: 'select', label: '下拉选择', component: 'select', options },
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
  { path: 'date', label: '日期', component: 'date-picker' },
  { path: 'range', label: '日期区间', component: 'range-picker' },
  { path: 'time', label: '时间', component: 'time-picker' },
  {
    path: 'timeRange',
    label: '时间区间',
    component: 'time-range-picker',
  },
  {
    path: 'checkboxGroup',
    label: '复选框组',
    component: 'checkbox-group',
    options,
  },
  {
    path: 'radioGroup',
    label: '单选框组',
    component: 'radio-group',
    options,
  },
  { path: 'switch', label: '开关', component: 'switch' },
  { path: 'slider', label: '滑块', component: 'slider' },
  {
    path: 'treeSelect',
    label: '树选择',
    component: 'tree-select',
    treeData,
  },
  {
    path: 'transfer',
    label: '穿梭框',
    component: 'transfer',
    modelProp: 'targetKeys',
    dataSource: [
      { key: 'a', title: '选项 A' },
      { key: 'b', title: '选项 B' },
    ],
  },
];

const initialData = {
  input: '',
  textarea: '',
  search: '',
  password: '',
  number: 1,
  otp: '',
  autoComplete: '',
  select: undefined,
  cascader: [],
  date: undefined,
  range: undefined,
  time: undefined,
  timeRange: undefined,
  checkboxGroup: [],
  radioGroup: '',
  switch: false,
  slider: 0,
  treeSelect: undefined,
  transfer: [],
};

const form = useForm<Record<string, any>>(initialData, fields);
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
  form.setFormData({ ...initialData });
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
  max-width: 640px;
  padding: 16px;
  background: #fff;
  border-radius: 8px;
}

.demo-actions {
  padding: 16px 0;
}

.demo-result {
  padding: 8px 0;
  color: #666;
  font-size: 12px;
  word-break: break-all;
}
</style>

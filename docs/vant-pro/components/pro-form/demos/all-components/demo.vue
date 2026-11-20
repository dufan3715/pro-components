<script setup lang="ts">
import { h, ref } from 'vue';
import { Button, Checkbox, Radio, Space } from 'vant';
import type { Field } from '@qin-ui/vant-pro';
import { ProForm, useForm } from '@qin-ui/vant-pro';

const result = ref('');

const columns = [
  { text: '选项 A', value: 'a' },
  { text: '选项 B', value: 'b' },
];

const toText = (val: unknown) =>
  columns.find(item => item.value === (Array.isArray(val) ? val[0] : val))
    ?.text ?? '';

const fields: Field[] = [
  {
    path: 'field',
    label: '单行输入',
    component: 'field',
    placeholder: '请输入',
  },
  { path: 'switch', label: '开关', component: 'switch' },
  { path: 'stepper', label: '步进器', component: 'stepper' },
  { path: 'rate', label: '评分', component: 'rate' },
  { path: 'slider', label: '滑块', component: 'slider' },
  {
    path: 'uploader',
    label: '上传',
    component: 'uploader',
    maxCount: 2,
  },
  {
    path: 'checkboxGroup',
    label: '复选框组',
    component: 'checkbox-group',
    direction: 'horizontal',
    slots: {
      default: () => [
        h(Checkbox, { name: 'read' }, () => '阅读'),
        h(Checkbox, { name: 'sport' }, () => '运动'),
        h(Checkbox, { name: 'music' }, () => '音乐'),
      ],
    },
  },
  {
    path: 'radioGroup',
    label: '单选框组',
    component: 'radio-group',
    direction: 'horizontal',
    slots: {
      default: () => [
        h(Radio, { name: 'a' }, () => '选项 A'),
        h(Radio, { name: 'b' }, () => '选项 B'),
      ],
    },
  },
  {
    path: 'picker',
    label: '滚轮选择',
    component: 'picker',
    columns,
    displayFormatter: toText,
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
    path: 'cascader',
    label: '级联选择',
    component: 'cascader',
    options: [
      {
        text: '浙江',
        value: 'zj',
        children: [{ text: '杭州', value: 'hz' }],
      },
    ],
  },
  {
    path: 'area',
    label: '省市区',
    component: 'area',
    areaList: {
      province_list: { 110000: '北京市' },
      city_list: { 110100: '北京市' },
      county_list: { 110101: '东城区' },
    },
  },
  {
    path: 'signature',
    label: '签名',
    component: 'signature',
  },
  {
    path: 'button',
    label: '按钮',
    component: 'button',
    slots: { default: () => '按钮' },
  },
];

const form = useForm<Record<string, any>>(
  {
    field: '',
    switch: false,
    stepper: 1,
    rate: 0,
    slider: 0,
    uploader: [],
    checkboxGroup: [],
    radioGroup: '',
    picker: [],
    date: [],
    time: [],
    cascader: 'hz',
    area: [],
    signature: '',
    button: '',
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
    field: '',
    switch: false,
    stepper: 1,
    rate: 0,
    slider: 0,
    uploader: [],
    checkboxGroup: [],
    radioGroup: '',
    picker: [],
    date: [],
    time: [],
    cascader: [],
    area: [],
    signature: '',
    button: '',
  });
  formRef.value?.resetValidation();
  result.value = '';
};
</script>

<template>
  <div class="demo-wrapper">
    <ProForm :form="form" label-align="top" input-align="left">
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

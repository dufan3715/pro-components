<script setup lang="ts">
import { ref } from 'vue';
import { ElButton, ElSpace } from 'element-plus';
import type { Field } from '@qin-ui/element-plus-pro';
import { ProForm, useForm } from '@qin-ui/element-plus-pro';

const result = ref('');

const options = [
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
  { path: 'number', label: '数字', component: 'input-number' },
  {
    path: 'autocomplete',
    label: '自动补全',
    component: 'autocomplete',
    placeholder: '请输入',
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
  {
    path: 'date',
    label: '日期',
    component: 'date-picker',
  },
  { path: 'time', label: '时间', component: 'time-picker' },
  { path: 'timeSelect', label: '时间下拉', component: 'time-select' },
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
    data: [
      {
        label: '浙江',
        value: 'zj',
        children: [{ label: '杭州', value: 'hz' }],
      },
    ],
  },
  {
    path: 'transfer',
    label: '穿梭框',
    component: 'transfer',
    data: [
      { key: 'a', label: '选项 A' },
      { key: 'b', label: '选项 B' },
    ],
  },
];

const initialData = {
  input: '',
  number: 1,
  autocomplete: '',
  select: undefined,
  cascader: [],
  date: undefined,
  time: undefined,
  timeSelect: '',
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
        <ElSpace>
          <ElButton @click="reset">重置</ElButton>
          <ElButton type="primary" @click="submit">提交</ElButton>
        </ElSpace>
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

.demo-wrapper :deep(.el-select),
.demo-wrapper :deep(.el-cascader) {
  width: 100%;
}

.demo-wrapper :deep(.el-transfer) {
  display: flex;
  align-items: center;
  width: 100%;
}

.demo-wrapper :deep(.el-transfer-panel) {
  flex: 1;
  width: auto;
}
</style>

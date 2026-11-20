<script setup lang="ts">
import { ref } from 'vue';
import {
  Button,
  Space,
  type FormValidateErrorEntity,
} from '@antdv-next/mobile';
import { ProForm, useForm } from '@qin-ui/antdv-next-mobile-pro';

type FormData = {
  name: string;
  age: number;
  gender?: string;
  birthday?: string;
  agree: boolean;
};

const result = ref('');

const genderOptions = [
  { label: '男', value: 'male' },
  { label: '女', value: 'female' },
];

// [!code highlight]
// 1. 定义表单数据类型（可选，定义后字段 path 会获得提示）
// 2. 使用 useForm 创建表单实例
const form = useForm<FormData>(
  { name: '', age: 18, gender: undefined, birthday: undefined, agree: false },
  [
    {
      path: 'name',
      label: '姓名',
      component: 'input',
      placeholder: '请输入姓名',
      rules: [{ required: true, message: '请输入姓名' }],
    },
    { path: 'age', label: '年龄', component: 'input-number', min: 1, max: 120 },
    {
      path: 'gender',
      label: '性别',
      component: 'select',
      options: genderOptions,
      title: '选择性别',
      arrow: true,
      // 控件自带箭头，置空后由 FormItem 的 arrow 统一渲染
      suffixIcon: null,
    },
    {
      path: 'birthday',
      label: '出生日期',
      component: 'date-picker',
      valueFormat: 'YYYY-MM-DD',
      title: '选择出生日期',
      arrow: true,
      suffixIcon: null,
    },
    { path: 'agree', label: '同意条款', component: 'switch' },
  ]
);

const { formData, formRef } = form;

const onFinish = (values: FormData) => {
  result.value = `提交成功：${JSON.stringify(values)}`;
};

const onFinishFailed = ({ errorFields }: FormValidateErrorEntity) => {
  result.value = `校验失败：${errorFields.map(field => field.errors[0]).join('；')}`;
};

const reset = () => {
  formRef.value?.resetFields();
  result.value = '';
};
</script>

<template>
  <div class="demo-wrapper">
    <ProForm
      :form="form"
      mode="card"
      @finish="onFinish"
      @finish-failed="onFinishFailed"
    >
      <div class="demo-actions">
        <Space>
          <Button @click="reset">重置</Button>
          <Button type="primary" html-type="submit">提交</Button>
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

<script setup lang="ts">
import { h, ref } from 'vue';
import {
  Button,
  Card,
  Space,
  type CascaderOption,
  type PickerOption,
} from '@antdv-next/mobile';
import { ProForm, useForm } from '@qin-ui/antdv-next-mobile-pro';

type FormData = {
  profile: { name: string; phone: string };
  city: string[];
  region: string[];
  tags: string[];
  score: number;
  budget: number;
  bio: string;
};

const result = ref('');

const cityColumns: PickerOption[][] = [
  [
    { label: '杭州', value: 'hangzhou' },
    { label: '宁波', value: 'ningbo' },
    { label: '温州', value: 'wenzhou' },
  ],
];

const regionOptions: CascaderOption[] = [
  {
    label: '浙江省',
    value: 'zhejiang',
    children: [
      { label: '杭州市', value: 'hangzhou' },
      { label: '宁波市', value: 'ningbo' },
    ],
  },
  {
    label: '江苏省',
    value: 'jiangsu',
    children: [{ label: '南京市', value: 'nanjing' }],
  },
];

const tagOptions = ['前端', '后端', '设计', '产品'];

const educationOptions = [
  { label: '本科', value: 'bachelor' },
  { label: '硕士', value: 'master' },
  { label: '博士', value: 'doctor' },
];

const form = useForm<FormData>(
  {
    profile: { name: '', phone: '' },
    city: [],
    region: [],
    tags: [],
    score: 3,
    budget: 30,
    bio: '',
  },
  [
    // [!code highlight]
    // 分组：noStyle 不渲染单元格，formItemContainer 用 Card 包裹整组
    {
      path: 'profile',
      noStyle: true,
      formItemContainer: (_props, ctx) =>
        h(Card, { title: '个人信息', size: 'small' }, ctx.slots),
      fields: [
        {
          path: 'profile.name',
          label: '姓名',
          component: 'input',
          placeholder: '请输入姓名',
          rules: [{ required: true, message: '请输入姓名' }],
        },
        {
          path: 'profile.phone',
          label: '手机号',
          component: 'input',
          type: 'tel',
          inputmode: 'tel',
          placeholder: '请输入手机号',
        },
        {
          path: 'profile.education',
          label: '学历',
          component: 'radio-group',
          options: educationOptions,
        },
      ],
    },
    {
      path: 'city',
      label: '所在城市',
      component: 'picker',
      columns: cityColumns,
      title: '选择城市',
      arrow: true,
      suffixIcon: null,
    },
    {
      path: 'region',
      label: '所属地区',
      component: 'cascader',
      options: regionOptions,
      title: '选择地区',
      arrow: true,
      suffixIcon: null,
    },
    {
      path: 'tags',
      label: '技术栈',
      component: 'checkbox-group',
      options: tagOptions,
      shape: 'square',
    },
    { path: 'score', label: '自评分', component: 'rate' },
    {
      path: 'budget',
      label: '预算（万）',
      component: 'slider',
      min: 0,
      max: 100,
      step: 5,
    },
    {
      path: 'bio',
      label: '个人简介',
      component: 'textarea',
      placeholder: '请输入个人简介',
      rows: 3,
    },
  ]
);

const { formData, formRef } = form;

const onFinish = (values: FormData) => {
  result.value = `提交成功：${JSON.stringify(values)}`;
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
      :label-width="88"
      content-align="end"
      @finish="onFinish"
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

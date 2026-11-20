<script setup lang="ts">
import { h, ref } from 'vue';
import { Button, Space } from '@antdv-next/mobile';
import { ProForm, useForm } from '@qin-ui/antdv-next-mobile-pro';

type FormData = {
  actions: string[];
  okOnly: string[];
  locked: string[];
};

const result = ref('');
const hobbies = ['阅读', '运动', '音乐'];

const joinLabels = (vals: unknown) =>
  Array.isArray(vals) ? vals.join('、') : '';

// footer 中的按钮在渲染期调用，form 已完成初始化
let formApi: any;

const form = useForm<FormData>({ actions: [], okOnly: [], locked: [] }, [
  {
    path: 'actions',
    label: '操作栏',
    component: 'checkbox-group',
    options: hobbies,
    allowClear: true,
    displayFormatter: joinLabels,
    popup: {
      title: '请选择爱好',
      // 底部自定义区域：用「保存」按钮触发命令式确认
      footer: () =>
        h(
          Button,
          {
            type: 'primary',
            block: true,
            onClick: () => formApi?.formPopup.confirm(),
          },
          () => '保存'
        ),
    },
  },
  {
    path: 'okOnly',
    label: '自定义文案',
    component: 'checkbox-group',
    options: hobbies,
    allowClear: true,
    displayFormatter: joinLabels,
    popup: {
      title: '选择喜欢的运动',
      confirmText: '选好了',
    },
  },
  {
    path: 'locked',
    label: '禁用字段',
    component: 'checkbox-group',
    options: hobbies,
    popup: true,
    disabled: true,
  },
]);

formApi = form;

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
  form.setFormData({ actions: [], okOnly: [], locked: [] });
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

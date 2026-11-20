<script setup lang="ts">
import { markRaw, ref } from 'vue';
import { Button, Space } from '@antdv-next/mobile';
import { ProForm, useForm } from '@qin-ui/antdv-next-mobile-pro';
import CustomInput from './CustomInput.vue';

type FormData = {
  firstName: string;
  lastName: string;
};

const result = ref('');

const form = useForm<FormData>({}, [
  {
    path: 'firstName',
    label: '姓氏',
    // [!code highlight]
    // 方式 1：component 直接传入组件对象（markRaw 避免深度代理）
    component: markRaw(CustomInput),
    componentStyle: { color: 'green' },
    placeholder: '请输入姓氏',
    rules: [{ required: true, message: '请输入姓氏' }],
  },
  {
    path: 'lastName',
    label: '名字',
    componentStyle: { color: 'blue' },
    placeholder: '请输入名字',
  },
]);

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
    <ProForm :form="form" mode="card" @finish="onFinish">
      <!-- [!code highlight] -->
      <!-- 方式 2：以字段 path 命名的插槽，作用域可直接 v-bind -->
      <template #lastName="scoped">
        <CustomInput v-bind="scoped" />
      </template>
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

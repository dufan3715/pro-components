<script setup lang="ts">
import { ref } from 'vue';
import { Button, Space } from '@antdv-next/mobile';
import {
  ProComponentProvider,
  ProForm,
  useForm,
} from '@qin-ui/antdv-next-mobile-pro';
import CustomInput from '../custom-component/CustomInput.vue';

type FormData = {
  name: string;
  nickname: string;
};

const result = ref('');

const form = useForm<FormData>({}, [
  {
    path: 'name',
    label: '姓名',
    // 内置 input 已被 componentMap 覆盖
    component: 'input',
    placeholder: '请输入姓名',
  },
  {
    path: 'nickname',
    label: '昵称',
    // [!code highlight]
    // 通过 componentMap 注册的自定义组件 key
    component: 'my-input',
    placeholder: '请输入昵称',
  },
]);

const componentMap = {
  // [!code highlight]
  // 1. 覆盖并接管内置的 input 渲染
  input: CustomInput,
  // 2. 扩充新的自定义组件标识
  'my-input': CustomInput,
};

const componentVars = {
  // 为自定义组件注入全局默认属性
  'my-input': { maxlength: 10 },
  input: { allowClear: false },
};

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
  <ProComponentProvider
    :component-map="componentMap"
    :component-vars="componentVars"
  >
    <div class="demo-wrapper">
      <ProForm :form="form" mode="card" @finish="onFinish">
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
  </ProComponentProvider>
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
